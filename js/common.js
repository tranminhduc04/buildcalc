"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---- Lịch sử (localStorage) ----
const Store = {
  key: "buildcalc_history_v1",
  get() { try { return JSON.parse(localStorage.getItem(this.key)) || []; } catch (e) { return []; } },
  set(a) { try { localStorage.setItem(this.key, JSON.stringify(a)); } catch (e) { /* trình duyệt chặn lưu trữ */ } },
  add(r) { const a = this.get(); a.unshift(r); this.set(a.slice(0, 200)); },
  clear() { this.set([]); }
};

// ---- Kiểm tra dữ liệu nhập ----
function readForm(tool, form) {
  const v = {}, errs = [];
  tool.fields.forEach(fd => {
    const raw = form.elements[fd.k].value.trim();
    if (fd.type === "select") { v[fd.k] = raw; return; }
    if (raw === "") return errs.push(`${fd.label}: không được để trống.`);
    const n = Number(raw.replace(",", "."));
    if (!isFinite(n)) return errs.push(`${fd.label}: phải là số hợp lệ.`);
    if (n < 0) return errs.push(`${fd.label}: không được âm.`);
    if (n === 0 && !fd.allowZero) return errs.push(`${fd.label}: phải lớn hơn 0.`);
    if (fd.int && !Number.isInteger(n)) return errs.push(`${fd.label}: phải là số nguyên.`);
    v[fd.k] = n;
  });
  return { v, errs };
}

// ---- Hiển thị kết quả ----
function renderResult(tool, r) {
  let h = `<h2>${esc(tool.name)} – Kết quả</h2>`;
  h += `<table class="big"><tbody>${r.rows.map(x => `<tr><td>${esc(x[0])}</td><td class="num">${esc(x[1])}</td><td>${esc(x[2])}</td></tr>`).join("")}</tbody></table>`;
  if (r.table) h += `<div class="tblwrap"><table><thead><tr>${r.table.head.map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${r.table.body.map(row => `<tr>${row.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  if (r.formula) h += `<div class="formula">${r.formula.map(esc).join("<br>")}</div>`;
  if (r.notes) h += `<ul class="notes">${r.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul>`;
  $("#result").innerHTML = h;
}

// ---- Giao diện ----
let curGroup = "g1", curTool = null;

function showGroup(id) {
  curGroup = id;
  $("#groups").innerHTML = GROUPS.map(g => `<button class="${g.id === id ? "on" : ""}" data-g="${g.id}">${esc(g.name)}</button>`).join("");
  const hist = id === "g4";
  $("#toolsView").hidden = hist; $("#historyView").hidden = !hist;
  if (hist) renderHistory(); else showTool(TOOLS.find(t => t.group === id).id);
}

function showTool(id) {
  curTool = TOOLS.find(t => t.id === id);
  $("#tools").innerHTML = TOOLS.filter(t => t.group === curGroup).map(t => `<button class="${t.id === id ? "on" : ""}" data-t="${t.id}">${esc(t.name)}</button>`).join("");
  $("#toolTitle").textContent = curTool.name;
  $("#form").innerHTML = curTool.fields.map(fd => fd.type === "select"
    ? `<label>${esc(fd.label)}<select name="${fd.k}">${fd.opts.map(o => `<option value="${esc(o[0])}"${o[0] === fd.def ? " selected" : ""}>${esc(o[1])}</option>`).join("")}</select></label>`
    : `<label>${esc(fd.label)} <small>${esc(fd.unit)}</small><input name="${fd.k}" type="text" inputmode="decimal" value="${fd.def}" autocomplete="off"></label>`).join("");
  $("#errors").textContent = "";
  $("#result").innerHTML = '<p class="muted">Nhập thông số rồi bấm “Tính toán”.</p>';
}

function calculate(e) {
  e.preventDefault();
  const { v, errs } = readForm(curTool, $("#form"));
  if (errs.length) { $("#errors").innerHTML = errs.map(esc).join("<br>"); return; }
  const r = curTool.run(v);
  if (r.error) { $("#errors").textContent = r.error; return; }
  $("#errors").textContent = "";
  renderResult(curTool, r);
  const inputs = curTool.fields.map(fd => `${fd.k}=${v[fd.k]}${fd.unit ? " " + fd.unit : ""}`).join("; ");
  Store.add({ t: new Date().toLocaleString("vi-VN"), tool: curTool.name, inputs, results: r.rows.map(x => `${x[0]}: ${x[1]} ${x[2]}`.trim()).join("; ") });
}

document.addEventListener("DOMContentLoaded", () => {
  $("#groups").addEventListener("click", e => { const b = e.target.closest("button"); if (b) showGroup(b.dataset.g); });
  $("#tools").addEventListener("click", e => { const b = e.target.closest("button"); if (b) showTool(b.dataset.t); });
  $("#form").addEventListener("submit", calculate);
  $("#btnReset").addEventListener("click", () => showTool(curTool.id));
  initExport();
  showGroup("g1");
});
