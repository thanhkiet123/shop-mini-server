import { Router } from "express";
import * as productController from "../controllers/products.controller.js";

const router = Router();

router.get("/", productController.getAll);
router.get("/:id", productController.getById);
router.post("/", productController.create);
router.put("/:id", productController.update);
router.patch("/:id/stock", productController.updateStock);
router.delete("/:id", productController.remove);

export default router;