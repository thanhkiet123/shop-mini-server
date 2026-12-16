import { Router } from "express";
import * as productController from "../controllers/product.controller.js";
import { validate } from "../middlewares/validate.js";
import { idParamSchema, productQuerySchema, productSchema } from "../validators/product.schema.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";

const router = Router();
const adminOnly = [requireAuth, requireRole("admin")];

// Ai cũng xem được danh sách và chi tiết
router.get("/", validate(productQuerySchema, "query"), productController.getAll);
router.get("/:id", validate(idParamSchema, "params"), productController.getById);

// Chỉ admin mới được thêm, sửa, xóa
router.post("/", ...adminOnly, validate(productSchema), productController.create);
router.put("/:id", ...adminOnly, validate(idParamSchema, "params"), validate(productSchema), productController.update);
router.delete("/:id", ...adminOnly, validate(idParamSchema, "params"), productController.remove);

export default router;