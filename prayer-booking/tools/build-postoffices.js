// Builds postoffices.json from the India Post CSV (columns: PIN-POST OFFICE, PIN Code, Post Office Name,
// Office Type, Delivery, District, State). Usage: node tools/build-postoffices.js path/to/file.csv
const fs = require('fs');
const path = require('path');

function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some((v) => v.trim())) rows.push(row); row = []; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const src = process.argv[2];
if (!src) { console.error('Usage: node tools/build-postoffices.js file.csv'); process.exit(1); }
const rows = parseCsv(fs.readFileSync(src, 'utf8').replace(/^\uFEFF/, ''));
const head = rows.shift().map((h) => h.trim().toLowerCase());
const col = (n) => head.indexOf(n);
const [iPin, iName, iType, iDist, iState] = ['pin code', 'post office name', 'office type', 'district', 'state'].map(col);
if ([iPin, iName, iType, iDist, iState].includes(-1)) { console.error('Unexpected columns:', head); process.exit(1); }

const clean = (s) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
const out = []; const seen = new Set();
for (const r of rows) {
  const pin = clean(r[iPin]), name = clean(r[iName]);
  if (!/^\d{6}$/.test(pin) || !name) continue;
  const key = `${pin}|${name.toLowerCase()}`;
  if (seen.has(key)) continue; seen.add(key);
  out.push([name, pin, clean(r[iDist]), clean(r[iState]), clean(r[iType])]);
}
out.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
const file = path.join(__dirname, '..', 'postoffices.json');
fs.writeFileSync(file, JSON.stringify(out));
console.log(`${out.length} post offices written to ${file} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
