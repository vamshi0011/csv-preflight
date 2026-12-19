"use strict";

// Parse records without splitting quoted line breaks. Locations are physical lines.
function parseCSV(source, delimiter = ",") {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (![",", ";", "\t", "|"].includes(delimiter)) throw Error("Unsupported delimiter.");
  const rows = [];
  let row = [], field = "", quoted = false, closed = false;
  let line = 1, start = 1, cells = 0;
  function endField() {
    if (++cells > 300000 || row.length >= 500) throw Error("Use at most 300,000 cells and 500 columns.");
    row.push(field);
    field = "";
    closed = false;
  }
  function endRow() {
    endField();
    if (rows.length > 50000) throw Error("Use at most 50,000 data rows.");
    rows.push({ line: start, values: row });
    row = [];
    start = line + 1;
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else { quoted = false; closed = true; }
      } else {
        field += c;
        if (c === "\n") line++;
      }
    } else if (c === delimiter) endField();
    else if (c === "\n") { endRow(); line++; }
    else if (closed) throw Error("Unexpected text after a closing quote on line " + line + ".");
    else if (c === '"') {
      if (field) throw Error("Unexpected quote on line " + line + ".");
      quoted = true;
    } else field += c;
  }
  if (quoted) throw Error("Unclosed quote in the record starting on line " + start + ".");
  if (row.length || field || closed) endRow();
  if (!rows.length || !rows[0].values.some(v => v.trim())) throw Error("Add a header row first.");
  return rows;
}

function audit(source, delimiter) {
  if (source.length > 5 * 1024 * 1024) throw Error("Choose a smaller file.");
  const [header, ...rows] = parseCSV(source, delimiter);
  const issues = [], names = new Set(), seen = new Map(), affected = new Set();
  const width = header.values.length;
  function add(line, column, type, detail) {
    issues.push({ line, column, type, detail });
    if (line !== 1) affected.add(line);
  }
  header.values.forEach((value, i) => {
    const key = value.trim().toLowerCase();
    if (!key) add(1, i + 1, "Header", "Give this column a name.");
    else if (names.has(key)) add(1, i + 1, "Header", "Choose a unique column name.");
    names.add(key);
  });
  if (!rows.length) add(1, null, "Structure", "Only a header was found.");
  for (const { line, values } of rows) {
    if (values.length !== width) {
      add(line, null, "Structure", "Expected " + width + " fields, found " + values.length + ".");
    }
    const key = JSON.stringify(values);
    if (seen.has(key)) add(line, null, "Duplicate", "Matches line " + seen.get(key) + " exactly.");
    else seen.set(key, line);
    values.forEach((v, i) => {
      if (!v.trim()) add(line, i + 1, "Blank", "Check whether this field is required.");
      else if (v.trim() !== v) add(line, i + 1, "Spacing", "Review leading or trailing whitespace.");
    });
  }
  return { rows: rows.length, columns: width, affected: affected.size, issues };
}

if (typeof module !== "undefined") module.exports = { audit, parseCSV };
