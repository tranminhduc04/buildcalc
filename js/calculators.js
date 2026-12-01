"use strict";
const f = (n, d = 3) => Number(n).toLocaleString("vi-VN", { maximumFractionDigits: d });
const num = (k, label, unit, def, o = {}) => ({ k, label, unit, def, ...o });
const sel = (k, label, opts, def) => ({ k, label, type: "select", opts, def });
const concOpts = () => Object.keys(DATA.concrete).map(x => [x, x]);
const steelOpts = () => Object.keys(DATA.steel).map(x => [x, x]);
const unitOpts = Object.entries(DATA.units).flatMap(([g, o]) => Object.keys(o.u).map(u => [g + ":" + u, o.label + " – " + u]));

const GROUPS = [
  { id: "g1", name: "1. Khối lượng & Quy đổi" },
  { id: "g2", name: "2. Tải trọng công trình" },
  { id: "g3", name: "3. Kết cấu BTCT" },
  { id: "g4", name: "4. Lịch sử & Báo cáo" }
];

// Mỗi công cụ: fields (nhập liệu) + run(v) → { rows, formula, table, notes } hoặc { error }
const TOOLS = [
  // ---------- NHÓM 1 ----------
  { id: "bt", group: "g1", name: "Thể tích bê tông",
    fields: [num("D", "Chiều dài D", "m", 5), num("R", "Chiều rộng R", "m", 0.3), num("h", "Dày/cao h", "m", 0.5), num("n", "Số cấu kiện n", "cái", 1, { int: true })],
    run: v => ({ rows: [["Diện tích mặt bằng", f(v.D * v.R), "m²"], ["Thể tích bê tông", f(v.D * v.R * v.h * v.n), "m³"]],
      formula: ["V = D × R × h × n", "S = D × R"] }) },

  { id: "ct", group: "g1", name: "Khối lượng cốt thép",
    fields: [num("d", "Đường kính d", "mm", 16), num("L", "Chiều dài mỗi thanh L", "m", 6), num("n", "Số thanh n", "thanh", 10, { int: true })],
    run: v => { const kgm = v.d * v.d / 162;
      return { rows: [["Khối lượng đơn vị", f(kgm, 4), "kg/m"], ["Tổng chiều dài", f(v.L * v.n), "m"], ["Khối lượng cốt thép", f(kgm * v.L * v.n), "kg"]],
        formula: ["kg/m = d² / 162", "m = (d²/162) × L × n"], notes: ["Chưa xét nối chồng, uốn móc, hao hụt."] }; } },

  { id: "dd", group: "g1", name: "Thể tích đào đất",
    fields: [num("D", "Dài đáy D", "m", 2), num("R", "Rộng đáy R", "m", 2), num("H", "Sâu đào H", "m", 1.5)],
    run: v => ({ rows: [["Diện tích đáy", f(v.D * v.R), "m²"], ["Thể tích đào", f(v.D * v.R * v.H), "m³"]],
      formula: ["V = D × R × H"], notes: ["Hố đào thành đứng; chưa xét taluy và hệ số tơi xốp của đất."] }) },

  { id: "tg", group: "g1", name: "Khối lượng xây tường",
    fields: [num("D", "Chiều dài D", "m", 10), num("H", "Chiều cao H", "m", 3.3), num("t", "Chiều dày t", "m", 0.2), num("So", "Diện tích lỗ mở Sₒ", "m²", 3.6, { allowZero: true })],
    run: v => { const S = v.D * v.H;
      if (v.So >= S) return { error: `Diện tích lỗ mở (${f(v.So)} m²) phải nhỏ hơn diện tích tường D × H (${f(S)} m²).` };
      return { rows: [["Diện tích tường (trừ lỗ)", f(S - v.So), "m²"], ["Thể tích xây", f((S - v.So) * v.t), "m³"]],
        formula: ["V = (D × H − Sₒ) × t"] }; } },

  { id: "qd", group: "g1", name: "Quy đổi đơn vị",
    fields: [num("x", "Giá trị", "", 1, { allowZero: true }), sel("a", "Từ đơn vị", unitOpts, "length:m"), sel("b", "Sang đơn vị", unitOpts, "length:cm")],
    run: v => { const [ga, ua] = v.a.split(":"), [gb, ub] = v.b.split(":");
      if (ga !== gb) return { error: "Chỉ quy đổi giữa các đơn vị cùng nhóm đại lượng (dài – dài, diện tích – diện tích, thể tích – thể tích)." };
      const U = DATA.units[ga].u, r = v.x * U[ua] / U[ub];
      return { rows: [["Kết quả", f(r, 6), ub]], formula: [`${f(v.x, 6)} ${ua} = ${f(r, 6)} ${ub}`, `Hệ số: 1 ${ua} = ${f(U[ua] / U[ub], 8)} ${ub}`] }; } },

  // ---------- NHÓM 2 ----------
  { id: "tt", group: "g2", name: "Tĩnh tải sàn",
    fields: [num("ts", "Dày sàn BTCT", "mm", 100), num("t1", "Dày lớp vữa lót/cán nền", "mm", 30), num("t2", "Dày lớp gạch lát", "mm", 10), num("t3", "Dày lớp vữa trát trần", "mm", 15),
      num("ex", "Tải thêm (đường ống, trần…)", "kN/m²", 0.5, { allowZero: true }), num("B", "Bề rộng truyền tải B", "m", 1)],
    run: v => { const L = [["Sàn BTCT", v.ts, 25, 1.1], ["Vữa lót/cán nền", v.t1, 18, 1.3], ["Gạch lát", v.t2, 20, 1.1], ["Vữa trát trần", v.t3, 18, 1.3]];
      let gt = 0, gtt = 0; const body = L.map(([n, t, g, k]) => { const a = t / 1000 * g; gt += a; gtt += a * k; return [n, f(t, 1), f(g, 1), f(a), k, f(a * k)]; });
      gt += v.ex; gtt += v.ex * 1.2; body.push(["Tải thêm", "–", "–", f(v.ex), 1.2, f(v.ex * 1.2)]);
      return { rows: [["Tĩnh tải tiêu chuẩn", f(gt), "kN/m²"], ["Tĩnh tải tính toán", f(gtt), "kN/m²"], ["Tải phân bố tính toán", f(gtt * v.B), "kN/m"]],
        table: { head: ["Thành phần", "δ (mm)", "γ (kN/m³)", "gtc (kN/m²)", "n", "gtt (kN/m²)"], body },
        formula: ["gtc = δ/1000 × γ ;  gtt = n × gtc", "q = gtt × B"], notes: ["Hệ số n: BTCT 1,1; lớp hoàn thiện 1,3; tải thêm 1,2 (giả thiết – đối chiếu TCVN 2737)."] }; } },

  { id: "ht", group: "g2", name: "Hoạt tải sàn",
    fields: [sel("c", "Công năng sử dụng", Object.keys(DATA.live).map(x => [x, x]), "Văn phòng"), num("A", "Diện tích phân tải A", "m²", 20)],
    run: v => { const [p, red] = DATA.live[v.c]; let psi = 1, notes = ["Giá trị tham khảo theo TCVN 2737 – kiểm tra phiên bản và công năng cụ thể."];
      if (red && v.A > 9) { psi = 0.4 + 0.6 / Math.sqrt(v.A / 9); notes.push(`Giảm hoạt tải theo diện tích (A > 9 m²): ψ = 0,4 + 0,6/√(A/9) = ${f(psi, 3)}.`); }
      const ptc = p * psi, n = p < 2 ? 1.3 : 1.2, ptt = ptc * n;
      return { rows: [["Hoạt tải tiêu chuẩn", f(p), "kN/m²"], ["Hệ số giảm ψ", f(psi), ""], ["Hệ số vượt tải n", f(n, 1), ""], ["Hoạt tải tính toán", f(ptt), "kN/m²"], ["Tổng lực trên diện A", f(ptt * v.A), "kN"]],
        formula: ["ptt = n × ψ × ptc"], notes }; } },

  { id: "gio", group: "g2", name: "Tải trọng gió",
    fields: [num("W0", "Áp lực gió tiêu chuẩn W₀ (tự lấy theo vùng gió)", "kN/m²", 0.95), sel("tr", "Dạng địa hình", Object.entries(DATA.terrain).map(([k, o]) => [k, o.label]), "B"),
      num("H", "Tổng chiều cao đón gió", "m", 30), num("h", "Chiều cao tầng", "m", 3.3), num("c", "Hệ số khí động c (đón + hút)", "", 1.4),
      num("Bx", "Bề rộng nhà theo phương X", "m", 20), num("By", "Bề rộng nhà theo phương Y", "m", 12)],
    run: v => { if (v.h > v.H) return { error: "Chiều cao tầng không được lớn hơn tổng chiều cao." };
      const T = DATA.terrain[v.tr], zs = []; for (let z = v.h; z < v.H + 1e-9 && zs.length < 100; z += v.h) zs.push(z);
      let Fx = 0, Fy = 0; const body = zs.map((z, i) => { const k = T.k10 * Math.pow(Math.max(z, 5) / 10, 2 * T.a), W = 1.2 * v.W0 * k * v.c;
        const fx = W * v.By * v.h, fy = W * v.Bx * v.h; Fx += fx; Fy += fy; return [i + 1, f(z, 2), f(k), f(W), f(fx, 2), f(fy, 2)]; });
      return { rows: [["Số tầng/mức tính", zs.length, ""], ["Tổng lực gió phương X", f(Fx, 2), "kN"], ["Tổng lực gió phương Y", f(Fy, 2), "kN"]],
        table: { head: ["Mức", "z (m)", "k(z)", "W (kN/m²)", "Fx (kN)", "Fy (kN)"], body },
        formula: ["W = n × W₀ × k(z) × c   (n = 1,2)", "Fx = W × By × h ;  Fy = W × Bx × h"],
        notes: ["Chỉ tính thành phần tĩnh; chưa xét thành phần động.", "W₀ do người dùng khai báo – hệ thống không tự suy đoán vùng gió.", "k(z) xấp xỉ theo luật mũ, cần đối chiếu bảng tiêu chuẩn khi dùng chính thức."] }; } },

  { id: "th", group: "g2", name: "Tổ hợp tải trọng",
    fields: [num("G", "Tĩnh tải G (tính toán)", "kN", 100, { allowZero: true }), num("Q", "Hoạt tải Q (tính toán)", "kN", 40, { allowZero: true }),
      num("W", "Tải gió W (tính toán)", "kN", 25, { allowZero: true }), num("psi", "Hệ số tổ hợp ψ", "", 0.9)],
    run: v => { const T = [["TH1", "G + Q", v.G + v.Q], ["TH2", "G + W", v.G + v.W], ["TH3", "G + ψ·Q + ψ·W", v.G + v.psi * v.Q + v.psi * v.W]];
      const m = Math.max(...T.map(t => t[2]));
      return { rows: [["Tổ hợp bất lợi nhất", T.find(t => t[2] === m)[0], ""], ["Giá trị", f(m), "kN"]],
        table: { head: ["Tổ hợp", "Biểu thức", "Giá trị (kN)"], body: T.map(t => [t[0], t[1], f(t[2])]) },
        formula: ["Tổ hợp cơ bản: tĩnh tải + hoạt tải/gió; ψ = 0,9 khi có từ 2 tải ngắn hạn"],
        notes: ["Các tải nhập vào là giá trị tính toán (đã nhân hệ số vượt tải)."] }; } },

  // ---------- NHÓM 3 ----------
  { id: "dam", group: "g3", name: "Tính thép dầm & sàn",
    fields: [sel("loai", "Cấu kiện", [["dam", "Dầm (b nhập bên dưới)"], ["san", "Sàn (lấy dải b = 1000 mm)"]], "dam"),
      num("b", "Bề rộng b", "mm", 220), num("h", "Chiều cao h (dầm) / dày hs (sàn)", "mm", 400), num("a", "Khoảng cách a từ mép đến trọng tâm thép", "mm", 35),
      sel("bt", "Mác bê tông", concOpts(), "B25"), sel("th", "Nhóm thép chịu kéo", steelOpts(), "CB400-V"), num("M", "Mô men uốn M", "kN·m", 80)],
    run: v => { const slab = v.loai === "san", b = slab ? 1000 : v.b, Rb = DATA.concrete[v.bt].Rb, Rs = DATA.steel[v.th], h0 = v.h - v.a;
      if (h0 <= 0) return { error: "a phải nhỏ hơn h." };
      const xiR = 0.8 / (1 + Rs / 700), aR = xiR * (1 - 0.5 * xiR), am = v.M * 1e6 / (Rb * b * h0 * h0);
      if (am > aR) return { error: `αm = ${f(am)} > αR = ${f(aR)}: tiết diện không đủ chịu lực, cần tăng b/h hoặc dùng cốt kép.` };
      const xi = 1 - Math.sqrt(1 - 2 * am), As = xi * Rb * b * h0 / Rs, mu = As / (b * h0) * 100, notes = ["Tiết diện chữ nhật, cốt đơn, tính theo mô men – chưa kiểm tra cắt, võng, nứt."];
      if (mu < 0.1) notes.push("μ < 0,1%: nên đặt thép theo cấu tạo (μmin).");
      if (mu > 2.5) notes.push("μ khá lớn: cân nhắc tăng tiết diện.");
      const ds = slab ? [8, 10, 12, 14] : [12, 14, 16, 18, 20, 22, 25];
      const body = ds.map(d => { const A = Math.PI * d * d / 4;
        if (slab) { const s = Math.min(200, Math.floor(1000 * A / As / 10) * 10); return s < 70 ? ["Φ" + d, "—", "—"] : ["Φ" + d, "a = " + s + " mm", f(1000 * A / s, 0)]; }
        const n = Math.max(2, Math.ceil(As / A)); return n > 8 ? ["Φ" + d, "—", "—"] : ["Φ" + d, n + " thanh", f(n * A, 0)]; });
      return { rows: [["b × h₀", `${b} × ${h0}`, "mm"], ["Rb / Rs", `${Rb} / ${Rs}`, "MPa"], ["αm / αR", `${f(am)} / ${f(aR)}`, ""], ["ξ", f(xi), ""], ["Diện tích thép yêu cầu As", f(As, 1), "mm²"], ["Hàm lượng μ", f(mu, 2), "%"]],
        table: { head: ["Đường kính", slab ? "Khoảng cách" : "Số thanh", "As chọn (mm²" + (slab ? "/m)" : ")")], body },
        formula: ["h₀ = h − a ;  αm = M / (Rb·b·h₀²)", "ξ = 1 − √(1 − 2αm) ;  As = ξ·Rb·b·h₀ / Rs", "ξR ≈ 0,8 / (1 + Rs/700)"], notes }; } },

  { id: "cot", group: "g3", name: "Sơ bộ cột & Tra vật liệu",
    fields: [num("b", "Cạnh b", "mm", 300), num("h", "Cạnh h", "mm", 400), num("l0", "Chiều dài tính toán l₀", "m", 3.3), num("N", "Lực nén N", "kN", 1500),
      sel("bt", "Mác bê tông", concOpts(), "B25"), sel("th", "Nhóm thép dọc", steelOpts(), "CB400-V")],
    run: v => { const Rb = DATA.concrete[v.bt].Rb, Rbt = DATA.concrete[v.bt].Rbt, Rs = DATA.steel[v.th], Ab = v.b * v.h, lam = v.l0 * 1000 / Math.min(v.b, v.h);
      if (lam > 28) return { error: `Độ mảnh λ = ${f(lam, 1)} > 28: vượt phạm vi tính sơ bộ, cần tính uốn dọc chi tiết.` };
      const phi = 1.028 - 0.0000288 * lam * lam - 0.0016 * lam, Ast0 = (v.N * 1000 / phi - Rb * Ab) / Rs, Ast = Math.max(Ast0, 0.001 * Ab), mu = Ast / Ab * 100, notes = ["Nén đúng tâm, φ gần đúng, Rsc lấy bằng Rs; chưa xét mô men."];
      if (Ast0 < 0) notes.push("Bê tông đã đủ chịu N: đặt thép theo cấu tạo (μmin = 0,1%).");
      if (mu > 3) notes.push("μ > 3%: nên tăng tiết diện hoặc mác bê tông.");
      return { rows: [["Diện tích tiết diện Ab", f(Ab, 0), "mm²"], ["Độ mảnh λ = l₀/b_min", f(lam, 1), ""], ["Hệ số uốn dọc φ", f(phi), ""], ["Thép dọc yêu cầu Ast", f(Ast, 0), "mm²"], ["Hàm lượng μ", f(mu, 2), "%"]],
        table: { head: ["Vật liệu", "Rb (MPa)", "Rbt (MPa)", "Rs (MPa)"], body: [[v.bt + " / " + v.th, Rb, Rbt, Rs]] },
        formula: ["φ = 1,028 − 0,0000288·λ² − 0,0016·λ", "N ≤ φ·(Rb·Ab + Rs·Ast)  ⇒  Ast = (N/φ − Rb·Ab)/Rs"], notes }; } }
];
