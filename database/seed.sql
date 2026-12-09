USE shopmini;

INSERT INTO categories (name) VALUES
  ('Thời trang'), ('Điện tử'), ('Gia dụng'), ('Phụ kiện');

INSERT INTO products (name, price, image_url, description, stock, category_id) VALUES
  ('Áo thun basic',          150000, 'https://placehold.co/400x300?text=Ao+thun',       'Áo thun cotton 100%, form regular, thấm hút mồ hôi tốt.', 12, 1),
  ('Quần jean slim',         420000, 'https://placehold.co/400x300?text=Quan+jean',     'Quần jean co giãn nhẹ, ống đứng ôm vừa.',                  5, 1),
  ('Tai nghe Bluetooth',     690000, 'https://placehold.co/400x300?text=Tai+nghe',      'Tai nghe không dây, pin 20 giờ, Bluetooth 5.3.',            0, 2),
  ('Bình giữ nhiệt 500ml',   185000, 'https://placehold.co/400x300?text=Binh+giu+nhiet','Chất liệu inox 304, giữ nhiệt nóng lạnh 12h.',            20, 3),
  ('Balo laptop 15 inch',    550000, 'https://placehold.co/400x300?text=Balo+laptop',   'Chống thấm nước nhẹ, có ngăn chống sốc riêng.',            8, 4),
  ('Chuột không dây',        245000, 'https://placehold.co/400x300?text=Chuot+khong+day','Kết nối 2.4GHz, độ nhạy 1600 DPI, pin AA.',               15, 2),
  ('Áo khoác hoodie nỉ',     350000, 'https://placehold.co/400x300?text=Ao+hoodie',     'Chất nỉ bông dày dặn, mũ 2 lớp ấm áp.',                    10, 1),
  ('Bàn phím cơ không dây',  890000, 'https://placehold.co/400x300?text=Ban+phim+co',   'Switch êm ái, đèn LED nền, hỗ trợ đa thiết bị.',            6, 2),
  ('Đèn bàn học chống cận',  210000, 'https://placehold.co/400x300?text=Den+ban',       '3 chế độ ánh sáng, điều chỉnh độ sáng cảm ứng.',           14, 3),
  ('Nồi chiên không dầu 5L',1250000, 'https://placehold.co/400x300?text=Noi+chien',     'Công suất 1500W, lòng nồi chống dính dễ vệ sinh.',          4, 3),
  ('Kính mát thời trang',    195000, 'https://placehold.co/400x300?text=Kinh+mat',      'Tròng kính chống tia UV400, gọng nhẹ.',                    18, 4),
  ('Ví da nam',              280000, 'https://placehold.co/400x300?text=Vi+da',         'Ví da bò thật, nhiều ngăn đựng thẻ.',                       9, 4);