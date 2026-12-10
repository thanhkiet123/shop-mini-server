import { Router } from "express";
import * as orderController from "../controllers/order.controller.js";
import { validate } from "../middlewares/validate.js";
import { orderQuerySchema, orderSchema, orderStatusSchema } from "../validators/order.schema.js";
import { idParamSchema } from "../validators/product.schema.js";

const router = Router();

router.get("/", validate(orderQuerySchema, "query"), orderController.getAll);
router.post("/", validate(orderSchema), orderController.create);
router.get("/:id", validate(idParamSchema, "params"), orderController.getById);
router.patch("/:id/status", validate(idParamSchema, "params"), validate(orderStatusSchema), orderController.updateStatus);

export default router;