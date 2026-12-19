const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { audit, parseCSV } = require("./audit.js");

test("sample flags four different records", () => {
  const r = audit(readFileSync("examples/orders.csv","utf8"));
  assert.deepEqual([r.rows,r.columns,r.affected],[6,4,4]);
  assert.deepEqual(r.issues.map(x => x.type),["Blank","Spacing","Duplicate","Structure"]);
});
test("quoted comma, escaped quote, CRLF and multiline cells", () => {
  const r = parseCSV('\uFEFFa,b\r\n"x, ""y""\r\nz",2\r\nq,r\r\n');
  assert.equal(r[1].values[0],'x, "y"\nz');
  assert.equal(r[2].line,4);
});
test("trailing empty field and header checks", () => {
  assert.deepEqual(audit("ID,id,\n1,2,").issues.map(x=>x.column),[2,3,3]);
});
test("malformed quotes give clear errors", () => {
  for(const raw of ['a\n"x','a\n"x"z','a\nx"y']) assert.throws(()=>audit(raw),/quote/);
});
test("supports tabs, pipes and semicolons", () => {
  for (const s of ["\t","|",";"]) assert.deepEqual(audit("a"+s+"b\n1"+s+"2",s).issues,[]);
});
test("reported data contains no input names or values", () => {
  const r = audit("private_name\nsecret\nsecret");
  assert.doesNotMatch(JSON.stringify(r),/private_name|secret/);
});
test("leading zeroes are retained for exact comparisons", () => {
  assert.equal(audit("id\n01\n1").issues.length,0);
});
test("empty input, header only and limits", () => {
  assert.throws(()=>audit(""),/header/);
  assert.equal(audit("a,b").issues[0].type,"Structure");
  assert.throws(()=>audit(",".repeat(501)),/columns/);
});
