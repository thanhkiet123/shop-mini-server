import { products, generateId } from "../data/products.js";

// GET /api/products?keyword=thun&category=Thời trang
export function getAll(req, res) {
    const { keyword = "", category } = req.query;
    const kw = keyword.toLowerCase();
    const result = products.filter(
        (p) => p.name.toLowerCase().includes(kw) && (!category || p.category === category)
    );
    res.json(result);
}

// GET /api/products/:id
export function getById(req, res) {
    const product = products.find((p) => p.id === Number(req.params.id));
    if (!product) {
        return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }
    res.json(product);
}

// POST /api/products
export function create(req, res) {
    const { name, price, category, stock = 0 } = req.body;
    if (!name || typeof price !== "number" || price < 0 || !category) {
        return res.status(400).json({ message: "Thiếu name, category hoặc price không hợp lệ" });
    }
    const product = { id: generateId(), name, price, category, stock };
    products.push(product);
    res.status(201).json(product);
}

// PUT /api/products/:id
export function update(req, res) {
    const index = products.findIndex((p) => p.id === Number(req.params.id));
    if (index === -1) {
        return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }
    const { price } = req.body;
    if (price !== undefined && (typeof price !== "number" || price < 0)) {
        return res.status(400).json({ message: "Price không hợp lệ" });
    }
    products[index] = { ...products[index], ...req.body, id: products[index].id };
    res.json(products[index]);
}

// PATCH /api/products/:id/stock (Bài tập về nhà)
export function updateStock(req, res) {
    const index = products.findIndex((p) => p.id === Number(req.params.id));
    if (index === -1) {
        return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }
    const { stock } = req.body;
    if (typeof stock !== "number" || stock < 0) {
        return res.status(400).json({ message: "Số lượng tồn kho không hợp lệ" });
    }
    products[index].stock = stock;
    res.json(products[index]);
}

// DELETE /api/products/:id
export function remove(req, res) {
    const index = products.findIndex((p) => p.id === Number(req.params.id));
    if (index === -1) {
        return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }
    products.splice(index, 1);
    res.status(204).end();
}

// GET /api/categories (Bài tập về nhà)
export function getCategories(req, res) {
    const categories = [...new Set(products.map((p) => p.category))];
    res.json(categories);
}