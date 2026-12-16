import pool from "../config/db.js";
import { HttpError } from "../utils/HttpError.js";

const VALID_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipping", "cancelled"],
  shipping: ["done", "cancelled"],
  done: [],
  cancelled: [],
};

const STATUS_LABELS = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  done: "Hoàn thành",
  cancelled: "Đã hủy",
};

export async function create({
  customerName,
  phone,
  address,
  items,
  paymentMethod = "cod",
  userId = null,
}) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let total = 0;
    const lines = [];

    for (const { productId, quantity } of items) {
      const [rows] = await conn.query(
        "SELECT id, name, price, stock FROM products WHERE id = ? FOR UPDATE",
        [productId]
      );
      const product = rows[0];
      if (!product) {
        throw new HttpError(400, `Sản phẩm #${productId} không tồn tại`);
      }
      if (product.stock < quantity) {
        throw new HttpError(
          409,
          `"${product.name}" chỉ còn ${product.stock} sản phẩm`
        );
      }
      total += product.price * quantity;
      lines.push({ ...product, quantity });
    }

    const [result] = await conn.query(
      `INSERT INTO orders (user_id, customer_name, phone, address, total, payment_method, payment_status)
       VALUES (?, ?, ?, ?, ?, ?, 'unpaid')`,
      [userId, customerName, phone, address, total, paymentMethod]
    );
    const orderId = result.insertId;

    for (const line of lines) {
      await conn.query(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
        [orderId, line.id, line.quantity, line.price]
      );
      await conn.query("UPDATE products SET stock = stock - ? WHERE id = ?", [
        line.quantity,
        line.id,
      ]);
    }

    await conn.commit();
    return findById(orderId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function findById(id) {
  const [orders] = await pool.query(
    `SELECT id, user_id AS userId, customer_name AS customerName, phone, address,
            total, status, payment_method AS paymentMethod, payment_status AS paymentStatus,
            created_at AS createdAt
     FROM orders WHERE id = ?`,
    [id]
  );
  const order = orders[0];
  if (!order) return undefined;

  const [items] = await pool.query(
    `SELECT oi.product_id AS productId, p.name, oi.quantity, oi.unit_price AS unitPrice,
            p.image_url AS imageUrl
     FROM order_items oi JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ?`,
    [id]
  );
  return { ...order, items };
}

export async function findByUser(userId) {
  const [rows] = await pool.query(
    `SELECT id, total, status, payment_method AS paymentMethod,
            payment_status AS paymentStatus, created_at AS createdAt
     FROM orders WHERE user_id = ? ORDER BY id DESC`,
    [userId]
  );
  return rows;
}

export async function findAll({ status, keyword } = {}) {
  const conditions = [];
  const params = [];

  if (status) {
    conditions.push("status = ?");
    params.push(status);
  }

  if (keyword) {
    const cleaned = keyword.replace(/^#/, "").trim();
    const likeTerm = `%${cleaned.toLowerCase()}%`;
    conditions.push(
      "(CAST(id AS CHAR) LIKE ? OR LOWER(customer_name) LIKE ? OR phone LIKE ?)"
    );
    params.push(likeTerm, likeTerm, `%${cleaned}%`);
  }

  const whereSql =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await pool.query(
    `SELECT id, user_id AS userId, customer_name AS customerName, phone, address,
            total, status, payment_method AS paymentMethod, payment_status AS paymentStatus,
            created_at AS createdAt
     FROM orders ${whereSql} ORDER BY id DESC`,
    params
  );
  return rows;
}

export async function updateStatus(id, newStatus) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT id, status, payment_method AS paymentMethod, payment_status AS paymentStatus FROM orders WHERE id = ? FOR UPDATE",
      [id]
    );
    const order = rows[0];
    if (!order) throw new HttpError(404, "Không tìm thấy đơn hàng");

    if (order.status === newStatus) {
      await conn.commit();
      return findById(id);
    }

    const allowedNext = VALID_TRANSITIONS[order.status] ?? [];
    if (!allowedNext.includes(newStatus)) {
      throw new HttpError(
        400,
        `Không thể chuyển trạng thái từ "${STATUS_LABELS[order.status] ?? order.status}" sang "${STATUS_LABELS[newStatus] ?? newStatus}"`
      );
    }

    let nextPaymentStatus = order.paymentStatus;

    if (newStatus === "cancelled") {
      const [orderItems] = await conn.query(
        "SELECT product_id, quantity FROM order_items WHERE order_id = ?",
        [id]
      );
      for (const item of orderItems) {
        await conn.query("UPDATE products SET stock = stock + ? WHERE id = ?", [
          item.quantity,
          item.product_id,
        ]);
      }
      if (order.paymentStatus === "paid") {
        nextPaymentStatus = "refunded";
      }
    } else if (
      newStatus === "done" &&
      order.paymentMethod === "cod" &&
      order.paymentStatus === "unpaid"
    ) {
      nextPaymentStatus = "paid";
    }

    await conn.query(
      "UPDATE orders SET status = ?, payment_status = ? WHERE id = ?",
      [newStatus, nextPaymentStatus, id]
    );
    await conn.commit();
    return findById(id);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function markAsPaid(id, { userId, role }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT id, user_id AS userId, status, payment_method AS paymentMethod, payment_status AS paymentStatus FROM orders WHERE id = ? FOR UPDATE",
      [id]
    );
    const order = rows[0];
    if (!order) throw new HttpError(404, "Không tìm thấy đơn hàng");

    if (order.userId !== userId && role !== "admin") {
      throw new HttpError(403, "Bạn không có quyền thanh toán đơn hàng này");
    }

    if (order.status === "cancelled") {
      throw new HttpError(400, "Đơn hàng đã bị hủy, không thể thanh toán");
    }

    if (order.paymentStatus === "paid") {
      throw new HttpError(400, "Đơn hàng này đã được thanh toán trước đó");
    }

    const nextStatus = order.status === "pending" ? "confirmed" : order.status;

    await conn.query(
      "UPDATE orders SET payment_status = 'paid', status = ? WHERE id = ?",
      [nextStatus, id]
    );
    await conn.commit();
    return findById(id);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
