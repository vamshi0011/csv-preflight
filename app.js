"use strict";
const $ = id => document.getElementById(id);
const example = `order_id,product,quantity,city
A101,Notebook,2,Hyderabad
A102,"Ink, blue",,Pune
A103,Desk lamp,1, Chennai
A101,Notebook,2,Hyderabad
A104,Keyboard,2
A105,Mouse,2,Mumbai`;
let input = "", nameOfFile = "", report, filtered = [], offset = 0, request = 0;
const pageSize = 25;

function reset() {
  request++;
  input = nameOfFile = "";
  report = null;
  filtered = [];
  $("report").hidden = true;
  $("error").textContent = $("text").value = $("file").value = "";
  $("title").textContent = "";
  $("items").replaceChildren();
}
function render() {
  const page = filtered.slice(offset, offset + pageSize);
  $("items").replaceChildren();
  for (const item of page) {
    const tr = $("items").insertRow();
    for (const field of [item.line, item.column ?? "—", item.type, item.detail]) {
      tr.insertCell().textContent = field;
    }
  }
  $("page").textContent = page.length ? (offset+1)+"–"+(offset+page.length)+" of "+filtered.length : "";
  $("empty").textContent = page.length ? "" : "No issues found by these checks. Verify your import schema separately.";
  $("prev").disabled = offset === 0;
  $("next").disabled = offset + pageSize >= filtered.length;
  $("nav").hidden = filtered.length <= pageSize;
}
function filter() {
  const key = $("filter").value;
  filtered = report.issues.filter(x => !key || key === x.type);
  offset = 0;
  render();
}
function check(raw, title) {
  request++;
  input = raw;
  nameOfFile = title;
  $("report").hidden = true;
  $("error").textContent = "";
  try {
    const sep = $("delimiter").value;
    report = audit(raw, sep === "tab" ? "\t" : sep);
    $("title").textContent = title;
    for (const key of ["rows","columns","affected"]) $(key).textContent = report[key].toLocaleString();
    $("count").textContent = report.issues.length.toLocaleString();
    $("filter").replaceChildren(new Option("All findings",""));
    const counts = new Map();
    for (const x of report.issues) counts.set(x.type, (counts.get(x.type) || 0) + 1);
    for (const [type,n] of counts) $("filter").add(new Option(type+" ("+n+")",type));
    filter();
    $("report").hidden = false;
    if (report.columns === 1) $("error").textContent = "One column detected. Check the separator if you expected more.";
  } catch (e) { $("error").textContent = e.message; }
}
async function openFile(file) {
  if (!file) return;
  reset();
  const ticket = request;
  if (file.size > 5*1024*1024) { $("error").textContent = "File exceeds 5 MiB."; return; }
  try {
    const raw = new TextDecoder("utf-8", {fatal:true}).decode(await file.arrayBuffer());
    if (ticket === request) check(raw, file.name);
  } catch {
    if (ticket === request) $("error").textContent = "Cannot read this file. Save a UTF-8 copy and try again.";
  }
}
$("file").onchange = e => openFile(e.target.files[0]);
$("drop").ondragover = e => { e.preventDefault(); $("drop").classList.add("active"); };
$("drop").ondragleave = () => $("drop").classList.remove("active");
$("drop").ondrop = e => {
  e.preventDefault();
  $("drop").classList.remove("active");
  openFile(e.dataTransfer.files[0]);
};
$("filter").onchange = filter;
$("prev").onclick = () => { offset -= pageSize; render(); };
$("next").onclick = () => { offset += pageSize; render(); };
$("run").onclick = () => check($("text").value, "Pasted text");
$("sample").onclick = () => { reset(); $("delimiter").value = ","; check(example, "Sample orders"); };
$("delimiter").onchange = () => { if (nameOfFile) check(input,nameOfFile); };
$("clear").onclick = reset;
$("save").onclick = () => {
  const a = document.createElement("a");
  const url = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)], {type:"application/json"}));
  a.href = url;
  a.download = "csv-preflight-report.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};
