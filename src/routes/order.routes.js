import { Router } from "express";
import * as orderController from "../controllers/order.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  orderQuerySchema,
  orderSchema,
  orderStatusSchema,
} from "../validators/order.schema.js";
import { idParamSchema } from "../validators/product.schema.js";

const router = Router();
const adminOnly = [requireRole("admin")];

// Mọi thao tác với đơn hàng đều bắt buộc đăng nhập
router.use(requireAuth);

// --- Route dành cho khách hàng (và cả admin) ---
router.post("/", validate(orderSchema), orderController.create);
router.get("/my", orderController.getMine); // Phải đặt trước /:id
router.get("/:id", validate(idParamSchema, "params"), orderController.getById);
router.post("/:id/pay", validate(idParamSchema, "params"), orderController.pay);

// --- Route chỉ dành cho Admin ---
router.get(
  "/",
  ...adminOnly,
  validate(orderQuerySchema, "query"),
  orderController.getAll
);
router.patch(
  "/:id/status",
  ...adminOnly,
  validate(idParamSchema, "params"),
  validate(orderStatusSchema),
  orderController.updateStatus
);

export default router;
