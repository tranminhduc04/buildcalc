# BuildCalc – Công cụ tính toán xây dựng

Website tĩnh (HTML/CSS/JavaScript thuần) gồm **13 công cụ** chia 4 nhóm, chạy hoàn toàn trên trình duyệt, triển khai miễn phí qua GitHub Pages.

| Nhóm | Công cụ |
|---|---|
| 1. Khối lượng & Quy đổi | Thể tích bê tông, khối lượng cốt thép, thể tích đào đất, khối lượng xây tường, quy đổi đơn vị |
| 2. Tải trọng | Tĩnh tải sàn, hoạt tải sàn, tải trọng gió, tổ hợp tải trọng |
| 3. Kết cấu BTCT | Tính thép dầm & sàn, sơ bộ cột & tra vật liệu |
| 4. Lịch sử & Báo cáo | Lưu lịch sử (localStorage), sao chép, xuất Excel, in PDF |

## Cấu trúc
```
index.html          giao diện chính
css/style.css       giao diện, responsive, định dạng in
js/data.js          bảng tra: đơn vị, vật liệu, hoạt tải, địa hình gió
js/common.js        kiểm tra nhập liệu, giao diện, lịch sử
js/calculators.js   công thức của 13 công cụ
js/export.js        hiển thị lịch sử, xuất Excel/PDF
```

## Chạy thử & triển khai
1. Mở `index.html` bằng trình duyệt (xuất Excel cần mạng để tải SheetJS từ CDN).
2. Đưa toàn bộ thư mục lên một repository GitHub.
3. Vào **Settings → Pages → Deploy from a branch → main / (root)**; đường dẫn website sẽ xuất hiện sau ít phút.

## Giới hạn áp dụng
- Phục vụ học tập, kiểm tra nhanh, ước tính sơ bộ; **không thay thế hồ sơ thiết kế được thẩm tra**.
- Thép: d²/162, chưa xét nối chồng/hao hụt. Đào đất: hố thành đứng, chưa xét taluy/tơi xốp.
- Tải gió: chỉ thành phần tĩnh, W₀ do người dùng nhập; k(z) xấp xỉ.
- Dầm/sàn: cốt đơn, chỉ tính mô men. Cột: nén đúng tâm, φ gần đúng.
- Số liệu trong `data.js` mang tính tham khảo; cần đối chiếu TCVN 5574, TCVN 2737 hiện hành khi sử dụng chính thức.

## Kiểm thử gợi ý (đối chiếu Excel)
- Bê tông 5 × 0,3 × 0,5 × 1 → 0,75 m³ · Thép Φ16, 6 m, 10 thanh → 94,815 kg · Tường 10 × 3,3 − 3,6 lỗ, dày 0,2 → 5,88 m³.
- Lỗi: để trống, nhập chữ, số âm, Sₒ ≥ D×H, quy đổi khác nhóm, thiếu W₀.
