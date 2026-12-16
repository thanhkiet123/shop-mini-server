import nodemailer from "nodemailer";

const PAYMENT_METHOD_LABELS = {
  cod: "Thanh toán khi nhận hàng (COD)",
  vietqr: "Chuyển khoản ngân hàng (VietQR)",
  vnpay: "Cổng thanh toán Online (ATM / Ví điện tử)",
};

const PAYMENT_STATUS_LABELS = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  refunded: "Đã hoàn tiền",
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatCurrency(amount) {
  return `${Number(amount || 0).toLocaleString("vi-VN")} ₫`;
}

function createTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function buildOrderEmailHtml(order, { isPaymentReceipt = false } = {}) {
  const headline = isPaymentReceipt
    ? `Xác nhận thanh toán thành công - Đơn hàng #${order.id}`
    : `Xác nhận đặt hàng thành công - Đơn hàng #${order.id}`;

  const intro = isPaymentReceipt
    ? "Giao dịch thanh toán trực tuyến của bạn đã được hệ thống ghi nhận thành công. Đơn hàng đang được chuẩn bị để giao tới bạn."
    : "Cảm ơn bạn đã tin tưởng mua sắm tại ShopMini. Dưới đây là thông tin chi tiết đơn hàng của bạn:";

  const itemRows = (order.items || [])
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">
          ${escapeHtml(item.name)}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:center;color:#334155;">
          ${item.quantity}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;color:#334155;">
          ${formatCurrency(item.unitPrice)}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;color:#0f172a;">
          ${formatCurrency(item.unitPrice * item.quantity)}
        </td>
      </tr>`
    )
    .join("");

  const methodLabel =
    PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod || "COD";
  const payStatusLabel =
    PAYMENT_STATUS_LABELS[order.paymentStatus] ||
    order.paymentStatus ||
    "Chưa thanh toán";

  const paymentBadgeColor =
    order.paymentStatus === "paid" ? "#16a34a" : "#d97706";

  return `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#0f172a;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
    <div style="background:#0b0f19;padding:22px 28px;color:#ffffff;">
      <div style="font-size:22px;font-weight:800;letter-spacing:-0.3px;">
        Shop<span style="color:#38bdf8;">Mini</span>
      </div>
      <div style="margin-top:6px;font-size:15px;color:#cbd5e1;">${headline}</div>
    </div>

    <div style="padding:26px 28px;">
      <p style="margin:0 0 12px;font-size:15px;">Xin chào <strong>${escapeHtml(order.customerName)}</strong>,</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">${intro}</p>

      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin-bottom:20px;font-size:13px;line-height:1.7;">
        <div><strong>Mã đơn hàng:</strong> #${order.id}</div>
        <div><strong>Người nhận:</strong> ${escapeHtml(order.customerName)} · ${escapeHtml(order.phone)}</div>
        <div><strong>Địa chỉ giao hàng:</strong> ${escapeHtml(order.address)}</div>
        <div><strong>Phương thức thanh toán:</strong> ${escapeHtml(methodLabel)}</div>
        <div>
          <strong>Trạng thái thanh toán:</strong>
          <span style="font-weight:700;color:${paymentBadgeColor};">${escapeHtml(payStatusLabel)}</span>
        </div>
      </div>

      <table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
        <thead>
          <tr style="background:#f8fafc;">
            <th style="padding:10px 12px;text-align:left;border-bottom:1px solid #e2e8f0;color:#475569;">Sản phẩm</th>
            <th style="padding:10px 12px;text-align:center;border-bottom:1px solid #e2e8f0;color:#475569;">SL</th>
            <th style="padding:10px 12px;text-align:right;border-bottom:1px solid #e2e8f0;color:#475569;">Đơn giá</th>
            <th style="padding:10px 12px;text-align:right;border-bottom:1px solid #e2e8f0;color:#475569;">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
      </table>

      <div style="margin-top:18px;text-align:right;font-size:16px;">
        <span style="color:#475569;">Tổng thanh toán: </span>
        <strong style="color:#0284c7;font-size:20px;">${formatCurrency(order.total)}</strong>
      </div>
    </div>

    <div style="background:#f8fafc;padding:16px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">
      Email này được gửi tự động từ hệ thống ShopMini. Hotline hỗ trợ: 1900 0000.
    </div>
  </div>
</body>
</html>`;
}

async function sendEmailSafely(toEmail, subject, html, orderId) {
  if (!toEmail) return;

  const transporter = createTransporter();
  if (!transporter) {
    console.info(
      `[Mail] Chưa cấu hình SMTP_USER/SMTP_PASS — bỏ qua gửi email "${subject}" tới ${toEmail} (đơn #${orderId}).`
    );
    return;
  }

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM || `"ShopMini" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject,
      html,
    });
    console.info(`[Mail] Đã gửi "${subject}" tới ${toEmail}`);
  } catch (err) {
    console.error(
      `[Mail] Không thể gửi email đơn #${orderId} tới ${toEmail}:`,
      err?.message || err
    );
  }
}

export async function sendOrderConfirmationEmail(toEmail, order) {
  const subject = `[ShopMini] Xác nhận đơn hàng #${order.id}`;
  const html = buildOrderEmailHtml(order, { isPaymentReceipt: false });
  return sendEmailSafely(toEmail, subject, html, order.id);
}

export async function sendPaymentReceiptEmail(toEmail, order) {
  const subject = `[ShopMini] Biên nhận thanh toán đơn hàng #${order.id}`;
  const html = buildOrderEmailHtml(order, { isPaymentReceipt: true });
  return sendEmailSafely(toEmail, subject, html, order.id);
}
