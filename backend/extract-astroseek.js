/**
 * Extract text from AstroSeek PDF via FlateDecode + Tj/TJ operators.
 * Run: node backend/extract-astroseek.js [path]
 */
const fs = require('fs');
const zlib = require('zlib');

const pdfPath = process.argv[2] || 'C:/Users/Admin/Downloads/Sidereal Birth Chart Calculator (1).pdf';
const buf = fs.readFileSync(pdfPath);

function unescapePdf(str) {
  return str
    .replace(/\\([nrtbf()\\])/g, (_, c) => ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' }[c] || c))
    .replace(/\\([0-7]{1,3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)));
}

function extractFromContent(content) {
  const re = /\((?:\\.|[^\\)])*\)\s*Tj|\[(?:[^\]]*)\]\s*TJ/g;
  let m;
  const lines = [];
  while ((m = re.exec(content)) !== null) {
    const strs = m[0].match(/\((?:\\.|[^\\)])*\)/g) || [];
    let line = '';
    for (const t of strs) line += unescapePdf(t.slice(1, -1));
    if (line.trim()) lines.push(line);
  }
  return lines;
}

// 1) Raw scan
let all = extractFromContent(buf.toString('latin1'));

// 2) FlateDecode streams
const s = buf.toString('latin1');
const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
let sm;
let ok = 0, fail = 0;
while ((sm = streamRe.exec(s)) !== null) {
  const raw = Buffer.from(sm[1], 'latin1');
  try {
    const dec = zlib.inflateSync(raw);
    const text = dec.toString('latin1');
    const lines = extractFromContent(text);
    if (lines.length) {
      all = all.concat(lines);
      ok++;
    }
  } catch (e) {
    fail++;
  }
}

console.log(all.join('\n'));
console.log('---');
console.log('lines:', all.length, 'streams ok:', ok, 'fail:', fail);
