import pool from "../config/db.js";
import { HttpError } from "../utils/HttpError.js";

export async function create({ customerName, phone, address, items, userId = null }) {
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
            if (!product) throw new HttpError(400, `Sản phẩm #${productId} không tồn tại`);
            if (product.stock < quantity) {
                throw new HttpError(409, `"${product.name}" chỉ còn ${product.stock} sản phẩm`);
            }
            total += product.price * quantity;
            lines.push({ ...product, quantity });
        }

        const [result] = await conn.query(
            `INSERT INTO orders (user_id, customer_name, phone, address, total)
       VALUES (?, ?, ?, ?, ?)`,
            [userId, customerName, phone, address, total]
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
            total, status, created_at AS createdAt
     FROM orders WHERE id = ?`,
        [id]
    );
    const order = orders[0];
    if (!order) return undefined;

    const [items] = await pool.query(
        `SELECT oi.product_id AS productId, p.name, oi.quantity, oi.unit_price AS unitPrice
     FROM order_items oi JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ?`,
        [id]
    );
    return { ...order, items };
}

// Bài tập về nhà: Lấy danh sách đơn hàng theo trạng thái
export async function findAll({ status } = {}) {
    const whereSql = status ? "WHERE status = ?" : "";
    const params = status ? [status] : [];
    const [rows] = await pool.query(
        `SELECT id, user_id AS userId, customer_name AS customerName, phone, address,
            total, status, created_at AS createdAt
     FROM orders ${whereSql} ORDER BY id DESC`,
        params
    );
    return rows;
}

// Bài tập về nhà: Đổi trạng thái đơn & hoàn trả tồn kho nếu cancelled
export async function updateStatus(id, newStatus) {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const [rows] = await conn.query("SELECT id, status FROM orders WHERE id = ? FOR UPDATE", [id]);
        const order = rows[0];
        if (!order) throw new HttpError(404, "Không tìm thấy đơn hàng");

        if (order.status === "cancelled") {
            throw new HttpError(400, "Đơn hàng đã hủy trước đó, không thể thay đổi trạng thái");
        }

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
        }

        await conn.query("UPDATE orders SET status = ? WHERE id = ?", [newStatus, id]);
        await conn.commit();
        return findById(id);
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}