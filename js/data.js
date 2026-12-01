"use strict";
// Dữ liệu tra cứu chuẩn hóa. Giá trị mang tính tham khảo học tập – đối chiếu tiêu chuẩn hiện hành khi áp dụng.
const DATA = {
  // Hệ số quy đổi về đơn vị cơ sở (m, m², m³)
  units: {
    length: { label: "Chiều dài", u: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048 } },
    area:   { label: "Diện tích", u: { "mm²": 1e-6, "cm²": 1e-4, "m²": 1, ha: 1e4, "ft²": 0.09290304 } },
    volume: { label: "Thể tích",  u: { "cm³": 1e-6, "lít": 1e-3, "m³": 1, "ft³": 0.028316847 } }
  },
  // Cường độ tính toán bê tông (MPa) – TCVN 5574:2018, γb = 1
  concrete: {
    B15: { Rb: 8.5, Rbt: 0.75 }, B20: { Rb: 11.5, Rbt: 0.90 }, B25: { Rb: 14.5, Rbt: 1.05 },
    B30: { Rb: 17, Rbt: 1.15 },  B35: { Rb: 19.5, Rbt: 1.30 }
  },
  // Cường độ tính toán cốt thép Rs (MPa)
  steel: { "CB240-T": 210, "CB300-V": 260, "CB400-V": 350, "CB500-V": 435 },
  // Hoạt tải tiêu chuẩn (kN/m²) – [giá trị, được giảm tải theo diện tích?] – tham khảo TCVN 2737
  live: {
    "Phòng ở, phòng ngủ": [1.5, true], "Văn phòng": [2.0, true], "Phòng học": [2.0, true],
    "Ban công, lô gia": [2.0, false], "Hành lang, cầu thang": [3.0, false],
    "Sảnh, phòng khách công cộng": [4.0, false], "Mái bằng không sử dụng": [0.75, false], "Mái bằng có sử dụng": [1.5, false]
  },
  // Dạng địa hình gió: k10 = hệ số tại z = 10 m; a = số mũ (k ≈ k10·(z/10)^(2a)) – xấp xỉ, cần đối chiếu bảng tiêu chuẩn
  terrain: {
    A: { label: "A – thoáng, trống trải", k10: 1.18, a: 0.07 },
    B: { label: "B – có vật cản thưa (≤ 10 m)", k10: 1.00, a: 0.15 },
    C: { label: "C – đô thị, vật cản dày đặc", k10: 0.68, a: 0.20 }
  }
};
