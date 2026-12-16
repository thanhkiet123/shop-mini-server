import * as Order from "../models/order.model.js";
import {
  sendOrderConfirmationEmail,
  sendPaymentReceiptEmail,
} from "../services/mail.service.js";
import { HttpError } from "../utils/HttpError.js";

export async function create(req, res) {
  const order = await Order.create({ ...req.valid.body, userId: req.user.id });

  // Gửi email bất đồng bộ không chặn luồng trả response cho khách hàng
  void sendOrderConfirmationEmail(req.user?.email, order).catch((err) => {
    console.error("[Mail] Lỗi gửi email xác nhận đơn hàng:", err?.message || err);
  });

  res.status(201).json(order);
}

export async function getMine(req, res) {
  res.json(await Order.findByUser(req.user.id));
}

export async function getById(req, res) {
  const order = await Order.findById(req.valid.params.id);
  if (!order || (order.userId !== req.user.id && req.user.role !== "admin")) {
    throw new HttpError(404, "Không tìm thấy đơn hàng");
  }
  res.json(order);
}

export async function pay(req, res) {
  const order = await Order.markAsPaid(req.valid.params.id, {
    userId: req.user.id,
    role: req.user.role,
  });

  // Gửi email biên nhận thanh toán (non-blocking)
  void sendPaymentReceiptEmail(req.user?.email, order).catch((err) => {
    console.error("[Mail] Lỗi gửi email biên nhận thanh toán:", err?.message || err);
  });

  res.json(order);
}

export async function getAll(req, res) {
  res.json(await Order.findAll(req.valid.query));
}

export async function updateStatus(req, res) {
  const order = await Order.updateStatus(
    req.valid.params.id,
    req.valid.body.status
  );
  res.json(order);
}
