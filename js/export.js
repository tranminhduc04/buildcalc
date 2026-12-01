"use strict";
// Lịch sử, sao chép, xuất Excel, in PDF
function renderHistory() {
  const a = Store.get();
  $("#historyTable").innerHTML = a.length
    ? `<div class="tblwrap"><table><thead><tr><th>#</th><th>Thời gian</th><th>Công cụ</th><th>Thông số</th><th>Kết quả</th></tr></thead><tbody>${a.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.t)}</td><td>${esc(r.tool)}</td><td>${esc(r.inputs)}</td><td>${esc(r.results)}</td></tr>`).join("")}</tbody></table></div>`
    : '<p class="muted">Chưa có phép tính nào. Hãy thực hiện tính toán ở các nhóm 1–3.</p>';
}
const historyRows = () => [["Thời gian", "Công cụ", "Thông số", "Kết quả"], ...Store.get().map(r => [r.t, r.tool, r.inputs, r.results])];

function initExport() {
  $("#btnCopy").addEventListener("click", async () => {
    const txt = historyRows().map(r => r.join("\t")).join("\n");
    try { await navigator.clipboard.writeText(txt); alert("Đã sao chép bảng kết quả. Có thể dán vào Word/Excel."); }
    catch (e) { alert("Trình duyệt không cho phép sao chép tự động."); }
  });
  $("#btnXlsx").addEventListener("click", () => {
    if (!Store.get().length) return alert("Chưa có dữ liệu để xuất.");
    if (typeof XLSX === "undefined") return alert("Chưa tải được thư viện SheetJS (cần kết nối mạng).");
    const ws = XLSX.utils.aoa_to_sheet(historyRows()); ws["!cols"] = [{ wch: 20 }, { wch: 24 }, { wch: 50 }, { wch: 70 }];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "BuildCalc");
    XLSX.writeFile(wb, "BuildCalc_ketqua.xlsx");
  });
  $("#btnPdf").addEventListener("click", () => window.print());
  $("#btnClear").addEventListener("click", () => { if (confirm("Xóa toàn bộ lịch sử tính toán?")) { Store.clear(); renderHistory(); } });
}
