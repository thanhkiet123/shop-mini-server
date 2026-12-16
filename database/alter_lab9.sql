-- Migration bổ sung cột thanh toán cho bảng orders (Lab 9 / Tính năng Thanh toán Online)
USE shopmini;

ALTER TABLE orders
  ADD COLUMN payment_method ENUM('cod', 'vietqr', 'vnpay') NOT NULL DEFAULT 'cod' AFTER status,
  ADD COLUMN payment_status ENUM('unpaid', 'paid', 'refunded') NOT NULL DEFAULT 'unpaid' AFTER payment_method;
