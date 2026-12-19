import bcrypt from "bcryptjs";
import pool from "../config/db.js";

const SEED_CATEGORIES = ["Thời trang", "Điện tử", "Gia dụng", "Phụ kiện"];

const SEED_PRODUCTS = [
  ["Áo thun basic", 150000, "https://placehold.co/400x300?text=Ao+thun", "Áo thun cotton 100%, form regular, thấm hút mồ hôi tốt.", 12, "Thời trang"],
  ["Quần jean slim", 420000, "https://placehold.co/400x300?text=Quan+jean", "Quần jean co giãn nhẹ, ống đứng ôm vừa.", 5, "Thời trang"],
  ["Tai nghe Bluetooth", 690000, "https://placehold.co/400x300?text=Tai+nghe", "Tai nghe không dây, pin 20 giờ, Bluetooth 5.3.", 0, "Điện tử"],
  ["Bình giữ nhiệt 500ml", 185000, "https://placehold.co/400x300?text=Binh+giu+nhiet", "Chất liệu inox 304, giữ nhiệt nóng lạnh 12h.", 20, "Gia dụng"],
  ["Balo laptop 15 inch", 550000, "https://placehold.co/400x300?text=Balo+laptop", "Chống thấm nước nhẹ, có ngăn chống sốc riêng.", 8, "Phụ kiện"],
  ["Chuột không dây", 245000, "https://placehold.co/400x300?text=Chuot+khong+day", "Kết nối 2.4GHz, độ nhạy 1600 DPI, pin AA.", 15, "Điện tử"],
  ["Áo khoác hoodie nỉ", 350000, "https://placehold.co/400x300?text=Ao+hoodie", "Chất nỉ bông dày dặn, mũ 2 lớp ấm áp.", 10, "Thời trang"],
  ["Bàn phím cơ không dây", 890000, "https://placehold.co/400x300?text=Ban+phim+co", "Switch êm ái, đèn LED nền, hỗ trợ đa thiết bị.", 6, "Điện tử"],
  ["Đèn bàn học chống cận", 210000, "https://placehold.co/400x300?text=Den+ban", "3 chế độ ánh sáng, điều chỉnh độ sáng cảm ứng.", 14, "Gia dụng"],
  ["Nồi chiên không dầu 5L", 1250000, "https://placehold.co/400x300?text=Noi+chien", "Công suất 1500W, lòng nồi chống dính dễ vệ sinh.", 4, "Gia dụng"],
  ["Kính mát thời trang", 195000, "https://placehold.co/400x300?text=Kinh+mat", "Tròng kính chống tia UV400, gọng nhẹ.", 18, "Phụ kiện"],
  ["Ví da nam", 280000, "https://placehold.co/400x300?text=Vi+da", "Ví da bò thật, nhiều ngăn đựng thẻ.", 9, "Phụ kiện"],
];

async function main() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id   INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL UNIQUE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      name        VARCHAR(200) NOT NULL,
      price       INT UNSIGNED NOT NULL,
      image_url   VARCHAR(500),
      description TEXT,
      stock       INT UNSIGNED NOT NULL DEFAULT 0,
      category_id INT NOT NULL,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            INT AUTO_INCREMENT PRIMARY KEY,
      full_name     VARCHAR(100) NOT NULL,
      email         VARCHAR(150) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role          ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
      created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id             INT AUTO_INCREMENT PRIMARY KEY,
      user_id        INT NULL,
      customer_name  VARCHAR(100) NOT NULL,
      phone          VARCHAR(20) NOT NULL,
      address        VARCHAR(255) NOT NULL,
      total          INT UNSIGNED NOT NULL,
      status         ENUM('pending', 'confirmed', 'shipping', 'done', 'cancelled') NOT NULL DEFAULT 'pending',
      payment_method ENUM('cod', 'vietqr', 'vnpay') NOT NULL DEFAULT 'cod',
      payment_status ENUM('unpaid', 'paid', 'refunded') NOT NULL DEFAULT 'unpaid',
      created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id         INT AUTO_INCREMENT PRIMARY KEY,
      order_id   INT NOT NULL,
      product_id INT NOT NULL,
      quantity   INT UNSIGNED NOT NULL,
      unit_price INT UNSIGNED NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Đảm bảo bảng orders cũ có đủ cột thanh toán (nếu chạy trên DB đã tạo từ Lab trước)
  const [paymentCols] = await pool.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
       AND COLUMN_NAME IN ('payment_method', 'payment_status')`
  );
  const existingCols = new Set(paymentCols.map((c) => c.COLUMN_NAME));
  if (!existingCols.has("payment_method")) {
    await pool.query(
      "ALTER TABLE orders ADD COLUMN payment_method ENUM('cod', 'vietqr', 'vnpay') NOT NULL DEFAULT 'cod' AFTER status"
    );
  }
  if (!existingCols.has("payment_status")) {
    await pool.query(
      "ALTER TABLE orders ADD COLUMN payment_status ENUM('unpaid', 'paid', 'refunded') NOT NULL DEFAULT 'unpaid' AFTER payment_method"
    );
  }

  for (const name of SEED_CATEGORIES) {
    await pool.query("INSERT IGNORE INTO categories (name) VALUES (?)", [name]);
  }

  const [[{ count: productCount }]] = await pool.query(
    "SELECT COUNT(*) AS count FROM products"
  );
  if (productCount === 0) {
    const [cats] = await pool.query("SELECT id, name FROM categories");
    const catMap = new Map(cats.map((c) => [c.name, c.id]));
    for (const [name, price, imageUrl, description, stock, catName] of SEED_PRODUCTS) {
      const categoryId = catMap.get(catName);
      if (categoryId) {
        await pool.query(
          `INSERT INTO products (name, price, image_url, description, stock, category_id)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [name, price, imageUrl, description, stock, categoryId]
        );
      }
    }
    console.log(`Đã seed ${SEED_PRODUCTS.length} sản phẩm mẫu.`);
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, 'admin')
       ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'admin'`,
      ["Quản trị viên", adminEmail.toLowerCase(), passwordHash]
    );
    console.log(`Đã tạo/cập nhật tài khoản admin: ${adminEmail}`);
  }

  console.log("Khởi tạo cơ sở dữ liệu ShopMini thành công!");
}

main()
  .catch((err) => {
    console.error("Lỗi khởi tạo DB:", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
