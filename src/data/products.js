export const products = [
    { id: 1, name: "Áo thun basic", price: 150000, category: "Thời trang", stock: 12 },
    { id: 2, name: "Quần jean slim", price: 420000, category: "Thời trang", stock: 5 },
    { id: 3, name: "Tai nghe Bluetooth", price: 690000, category: "Điện tử", stock: 0 },
    { id: 4, name: "Bình giữ nhiệt 500ml", price: 185000, category: "Gia dụng", stock: 20 },
    { id: 5, name: "Balo laptop 15 inch", price: 550000, category: "Phụ kiện", stock: 8 },
    { id: 6, name: "Chuột không dây", price: 245000, category: "Điện tử", stock: 15 },
];

let nextId = products.length + 1;
export const generateId = () => nextId++;