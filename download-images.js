import fs from "fs";
import path from "path";

const imgDir = path.resolve("img");
if (!fs.existsSync(imgDir)) fs.mkdirSync(imgDir);

// Từ khóa tìm kiếm cho 12 sản phẩm công nghệ
const items = [
  { file: "sp1.jpg", query: "macbook laptop" },
  { file: "sp2.jpg", query: "gaming laptop" },
  { file: "sp3.jpg", query: "computer monitor" },
  { file: "sp4.jpg", query: "mechanical keyboard" },
  { file: "sp5.jpg", query: "computer mouse" },
  { file: "sp6.jpg", query: "game controller" },
  { file: "sp7.jpg", query: "wireless headphones" },
  { file: "sp8.jpg", query: "bluetooth speaker" },
  { file: "sp9.jpg", query: "smartwatch" },
  { file: "sp10.jpg", query: "portable ssd hard drive" },
  { file: "sp11.jpg", query: "usb charger cable" },
  { file: "sp12.jpg", query: "usb hub adapter" },
];

for (const item of items) {
  try {
    // Gọi API tìm kiếm công khai của Unsplash để lấy URL ảnh thật
    const searchUrl = `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(item.query)}&per_page=1`;
    const searchRes = await fetch(searchUrl, {
      headers: { "User-Agent": "Mozilla/5.0" }
    });
    const data = await searchRes.json();
    const rawUrl = data.results?.[0]?.urls?.small;

    if (!rawUrl) {
      console.log(`Không tìm thấy ảnh cho: ${item.file}`);
      continue;
    }

    // Tải ảnh với kích thước chuẩn 400x300
    const imgUrl = `${rawUrl}&w=400&h=300&fit=crop`;
    const imgRes = await fetch(imgUrl);
    const contentType = imgRes.headers.get("content-type") || "";

    if (!contentType.startsWith("image/")) {
      console.log(`Lỗi định dạng với ${item.file}: ${contentType}`);
      continue;
    }

    const buffer = Buffer.from(await imgRes.arrayBuffer());
    fs.writeFileSync(path.join(imgDir, item.file), buffer);
    console.log(`OK (${Math.round(buffer.length / 1024)} KB): img/${item.file}`);
  } catch (err) {
    console.error(`Lỗi tải ${item.file}:`, err.message);
  }
}
console.log("Hoàn tất!");