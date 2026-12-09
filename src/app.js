import express from "express";
import cors from "cors";
import productRoutes from "./routes/product.routes.js";
import { getCategories } from "./controllers/products.controller.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
});

app.get("/api/categories", getCategories);
app.use("/api/products", productRoutes);

app.use((req, res) => {
    res.status(404).json({ message: `Không tìm thấy ${req.method} ${req.originalUrl}` });
});

export default app;