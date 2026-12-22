// Fastest Phone Normalizer — one pass over the input bytes, no strings.
// Reads the single /input/<id>.in file (MAKEFUN_INPUT_DIR) and writes
// /output/<id>.out (MAKEFUN_OUTPUT_DIR). Implements the seven steps of
// "The task" in the competition rules exactly, over a table of 46 codes.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const IN_DIR = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Entry = bitmask of allowed national lengths (bit n = length n, 6..11)
//   | 4096 trunk prefix 0 | 8192 leading 0 allowed (Italy) | 16384 first digit 2-9 (NANP)
const T = 4096, Z = 8192, N = 16384;
const L2 = new Uint16Array(100);
const L3 = new Uint16Array(1000);
const M = (ls) => { let x = 0; for (let i = 0; i < ls.length; i++) x |= 1 << ls[i]; return x; };
for (const [c, ls, t] of [
  [20, [8, 9, 10], 1], [27, [9], 1], [30, [10], 0], [31, [9], 1], [32, [8, 9], 1],
  [33, [9], 1], [34, [9], 0], [39, [6, 7, 8, 9, 10, 11], 0], [40, [9], 1],
  [41, [9], 1], [44, [9, 10], 1], [45, [8], 0], [46, [7, 8, 9], 1], [47, [8], 0],
  [48, [9], 0], [49, [6, 7, 8, 9, 10, 11], 1], [51, [8, 9], 1], [52, [10], 0],
  [55, [10, 11], 1], [56, [9], 0], [60, [8, 9, 10], 1], [61, [9], 1], [64, [8, 9, 10], 1],
  [65, [8], 0], [66, [8, 9], 1], [81, [9, 10], 1], [82, [8, 9, 10], 1], [84, [9, 10], 1],
  [86, [10, 11], 1], [90, [10], 1], [91, [10], 1], [92, [9, 10], 1], [94, [9], 1],
]) L2[c] = M(ls) | (t ? T : 0) | (c === 39 ? Z : 0);
for (const [c, ls, t] of [
  [212, [9], 1], [234, [8, 10], 1], [254, [9], 1], [351, [9], 0], [353, [7, 8, 9], 1],
  [380, [9], 1], [420, [9], 0], [852, [8], 0], [886, [8, 9], 1], [966, [9], 1],
  [971, [8, 9], 1], [972, [8, 9], 1],
]) L3[c] = M(ls) | (t ? T : 0);
const ENT1 = M([10]) | N; // +1: 10 digits, first 2-9

const files = readdirSync(IN_DIR);
let name = "";
for (const f of files) if (f.endsWith(".in")) { name = f; break; }
if (!name) name = files[0] ?? "";
if (!name) process.exit(0);
const inp = readFileSync(join(IN_DIR, name));
const id = name.slice(0, -3);
mkdirSync(OUT_DIR, { recursive: true });

const INVALID = Buffer.from("INVALID\n");
let out = Buffer.allocUnsafe(Math.max(inp.length * 2, 4096) + 64);
let op = 0;
const d = new Uint8Array(64); // digit bytes (ASCII codes), reused per line

function ensure(n) {
  if (op + n > out.length) {
    const nb = Buffer.allocUnsafe(Math.max(out.length * 2, op + n));
    nb.set(out.subarray(0, op));
    out = nb;
  }
}
function invalid() {
  ensure(8);
  out.set(INVALID, op);
  op += 8;
}

// Tail from index t to line end e must be exactly: marker, blanks, 1-6
// digits, blanks, end. Markers: x, ext, ext., extension, # (letters any case).
function validTail(t, e) {
  const b = inp[t];
  let m;
  if (b === 35 || b === 120 || b === 88) m = 1; // '#' or x/X
  else if (b === 101 || b === 69) { // e/E
    if (t + 9 <= e &&
      (inp[t + 1] | 32) === 120 && (inp[t + 2] | 32) === 116 && (inp[t + 3] | 32) === 101 &&
      (inp[t + 4] | 32) === 110 && (inp[t + 5] | 32) === 115 && (inp[t + 6] | 32) === 105 &&
      (inp[t + 7] | 32) === 111 && (inp[t + 8] | 32) === 110) m = 9; // extension
    else if (t + 4 <= e && (inp[t + 1] | 32) === 120 && (inp[t + 2] | 32) === 116 && inp[t + 3] === 46) m = 4; // ext.
    else if (t + 3 <= e && (inp[t + 1] | 32) === 120 && (inp[t + 2] | 32) === 116) m = 3; // ext
    else return false;
  } else return false;
  let j = t + m, c = 0;
  while (j < e && (inp[j] === 32 || inp[j] === 9)) j++;
  while (j < e && inp[j] >= 48 && inp[j] <= 57) { c++; j++; }
  if (c < 1 || c > 6) return false;
  while (j < e && (inp[j] === 32 || inp[j] === 9)) j++;
  return j === e;
}

function processLine(s, e) {
  let nd = 0, plus = false;
  let i = s;
  for (; i < e; i++) {
    const b = inp[i];
    if (b >= 48 && b <= 57) d[nd++] = b; // digit
    else if (b === 43) { // '+': only one, before any digit
      if (plus || nd > 0) return invalid();
      plus = true;
    } else if (b === 32 || b === 9 || b === 45 || b === 46 || b === 47 || b === 40 || b === 41) {
      // noise: space, tab, '-', '.', '/', '(', ')'
    } else if ((b >= 65 && b <= 90) || (b >= 97 && b <= 122) || b === 35) {
      if (!validTail(i, e)) return invalid(); // extension tail, dropped
      break;
    } else return invalid();
  }
  if (nd === 0) return invalid();
  // Step 3: international prefix
  let ccs;
  if (plus) ccs = 0;
  else if (nd >= 2 && d[0] === 48 && d[1] === 48) ccs = 2; // 00
  else if (nd >= 3 && d[0] === 48 && d[1] === 49 && d[2] === 49) ccs = 3; // 011
  else if (d[0] === 48) return invalid(); // trunk 0, no country
  else if (nd === 10 && d[0] >= 50 && d[0] <= 57) { // NANP national number
    ensure(13);
    out[op++] = 43;
    out[op++] = 49; // the '1' of +1
    out.set(d.subarray(0, 10), op);
    op += 10;
    out[op++] = 10;
    return;
  } else ccs = 0;
  if (ccs >= nd) return invalid();
  // Step 4: calling code (no code begins with another)
  let ent, ccLen;
  if (d[ccs] === 49) { ent = ENT1; ccLen = 1; } // 1
  else {
    if (ccs + 1 >= nd) return invalid();
    const v2 = (d[ccs] - 48) * 10 + (d[ccs + 1] - 48);
    ent = L2[v2];
    if (ent) ccLen = 2;
    else {
      if (ccs + 2 >= nd) return invalid();
      ent = L3[v2 * 10 + (d[ccs + 2] - 48)];
      if (!ent) return invalid();
      ccLen = 3;
    }
  }
  // Step 5: trunk prefix
  let ns = ccs + ccLen, nl = nd - ns;
  if (ent & T) { if (nl > 0 && d[ns] === 48) { ns++; nl--; } }
  // Step 6: national number length and leading digit
  if (nl < 6 || nl > 11 || !((ent >> nl) & 1)) return invalid();
  if (!(ent & Z) && d[ns] === 48) return invalid();
  if ((ent & N) && (d[ns] < 50 || d[ns] > 57)) return invalid();
  // Step 7: answer
  ensure(1 + ccLen + nl + 1);
  out[op++] = 43;
  out.set(d.subarray(ccs, ccs + ccLen), op);
  op += ccLen;
  out.set(d.subarray(ns, nd), op);
  op += nl;
  out[op++] = 10;
}

let pos = 0;
const n = inp.length;
if (n >= 3 && inp[0] === 0xEF && inp[1] === 0xBB && inp[2] === 0xBF) pos = 3; // BOM
while (pos < n) {
  let e = inp.indexOf(10, pos);
  if (e < 0) e = n;
  let le = e;
  if (le > pos && inp[le - 1] === 13) le--; // CR of a CR LF line end
  processLine(pos, le);
  pos = e + 1;
}

writeFileSync(join(OUT_DIR, `${id}.out`), out.subarray(0, op));
