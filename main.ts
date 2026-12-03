// Nonogram solver: exact DP line solving + probing + depth-first search.
// Grid: 0 unknown, 1 filled, 2 empty. Deterministic; work counted, never the clock.
// Work is capped per puzzle and globally so the whole set stays inside the wall.
import { readFileSync as R, writeFileSync as P, mkdirSync as M, readdirSync as D } from 'node:fs';
import { join as J } from 'node:path';

const I = process.env.MAKEFUN_INPUT_DIR || '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR || '/output';
let work = 0;
const PB = 200000; // line solves per puzzle
const GB = 400000; // line solves for the whole set
const rb = new Int8Array(70), ro = new Int8Array(70);
const cb = new Int8Array(70), co = new Int8Array(70);
// solveLine scratch, reused (max line 70, max blocks 40)
const sE = new Int32Array(71), sF = new Int32Array(71);
const sFwd = new Uint8Array(41 * 71), sBwd = new Uint8Array(41 * 72);
const sCe = new Uint8Array(70), sFm = new Int32Array(71);

// Solve one line exactly: l cells, c clue, out gets forced cells. 1 ok, 0 contradiction.
function solveLine(l, c, o) {
  const n = l.length, k = c.length;
  const E = sE, F = sF, f = sFwd, b = sBwd, ce = sCe, fm = sFm;
  E.fill(0); F.fill(0); f.fill(0); b.fill(0); ce.fill(0); fm.fill(0);
  for (let i = 0; i < n; i++) { E[i + 1] = E[i] + (l[i] === 2 ? 1 : 0); F[i + 1] = F[i] + (l[i] === 1 ? 1 : 0); }
  const ne = (a, b2) => E[b2] - E[a] === 0;
  const nf = (a, b2) => F[b2] - F[a] === 0;
  for (let i = 0; i <= n; i++) f[i] = nf(0, i) ? 1 : 0;
  for (let j = 1; j <= k; j++) {
    const len = c[j - 1];
    for (let i = 1; i <= n; i++) {
      let ok = f[j * (n + 1) + i - 1] === 1 && l[i - 1] !== 1;
      const s = i - len;
      if (!ok && s >= 0 && ne(s, i)) {
        ok = j === 1 ? f[s] === 1 : s >= 1 && l[s - 1] !== 1 && f[(j - 1) * (n + 1) + s - 1] === 1;
      }
      f[j * (n + 1) + i] = ok ? 1 : 0;
    }
  }
  if (f[k * (n + 1) + n] !== 1) return 0;
  for (let i = 0; i <= n; i++) b[k * (n + 2) + i] = nf(i, n) ? 1 : 0;
  for (let j = k - 1; j >= 0; j--) {
    const len = c[j];
    for (let i = n - 1; i >= 0; i--) {
      let ok = l[i] !== 1 && b[j * (n + 2) + i + 1] === 1;
      const e = i + len;
      if (!ok && e <= n && ne(i, e)) {
        ok = j === k - 1 ? b[k * (n + 2) + e] === 1 : e < n && l[e] !== 1 && b[(j + 1) * (n + 2) + e + 1] === 1;
      }
      b[j * (n + 2) + i] = ok ? 1 : 0;
    }
  }
  for (let x = 0; x < n; x++) {
    if (l[x] === 1) continue;
    for (let j = 0; j <= k; j++) if (f[j * (n + 1) + x] === 1 && b[j * (n + 2) + x + 1] === 1) { ce[x] = 1; break; }
  }
  for (let j = 0; j < k; j++) {
    const len = c[j];
    for (let s = 0; s + len <= n; s++) {
      if (!ne(s, s + len)) continue;
      const lf = j === 0 ? f[s] === 1 : s >= 1 && l[s - 1] !== 1 && f[j * (n + 1) + s - 1] === 1;
      if (!lf) continue;
      const e = s + len;
      const rt = j === k - 1 ? b[k * (n + 2) + e] === 1 : e < n && l[e] !== 1 && b[(j + 1) * (n + 2) + e + 1] === 1;
      if (!rt) continue;
      fm[s]++; fm[e]--;
    }
  }
  let r = 0;
  for (let x = 0; x < n; x++) {
    r += fm[x];
    const fi = r > 0, em = ce[x] === 1;
    if (!fi && !em) return 0;
    o[x] = fi && em ? 0 : fi ? 1 : 2;
  }
  return 1;
}

let pw0 = 0; // work at the current puzzle's start
function over() { return work > GB || work - pw0 > PB; }

// Line solving to a fixpoint on grid g. dr/dc: dirty rows/cols (null = all).
// Returns 1 solved, 0 stuck, -1 contradiction.
function lineSolve(g, W, H, R, C, dr, dc) {
  const rd = dr || new Uint8Array(H).fill(1);
  const cd = dc || new Uint8Array(W).fill(1);
  for (let more = true; more;) {
    more = false;
    for (let y = 0; y < H; y++) {
      if (!rd[y]) continue;
      rd[y] = 0;
      let unk = 0;
      for (let x = 0; x < W; x++) { rb[x] = g[y * W + x]; if (!rb[x]) unk++; }
      if (!unk) continue;
      if (++work, over()) return 0;
      if (!solveLine(rb.subarray(0, W), R[y], ro.subarray(0, W))) return -1;
      for (let x = 0; x < W; x++) if (ro[x] !== rb[x]) { g[y * W + x] = ro[x]; cd[x] = 1; more = true; }
    }
    for (let x = 0; x < W; x++) {
      if (!cd[x]) continue;
      cd[x] = 0;
      let unk = 0;
      for (let y = 0; y < H; y++) { cb[y] = g[y * W + x]; if (!cb[y]) unk++; }
      if (!unk) continue;
      if (++work, over()) return 0;
      if (!solveLine(cb.subarray(0, H), C[x], co.subarray(0, H))) return -1;
      for (let y = 0; y < H; y++) if (co[y] !== cb[y]) { g[y * W + x] = co[y]; rd[y] = 1; more = true; }
    }
  }
  for (let i = 0; i < g.length; i++) if (!g[i]) return 0;
  return 1;
}

// One trial: copy grid, set cell, line-solve from that row/col only.
function trial(g, W, H, R, C, cell, v) {
  const h = g.slice();
  h[cell] = v;
  const dr = new Uint8Array(H), dc = new Uint8Array(W);
  dr[(cell / W) | 0] = 1;
  dc[cell % W] = 1;
  return { g: h, s: lineSolve(h, W, H, R, C, dr, dc) };
}

// Probing: line-solve, then try every unknown cell both ways.
function probe(g, W, H, R, C) {
  let s = lineSolve(g, W, H, R, C);
  if (s !== 0) return s;
  for (let moved = true; moved;) {
    moved = false;
    for (let cell = 0; cell < g.length; cell++) {
      if (g[cell]) continue;
      const a = trial(g, W, H, R, C, cell, 1);
      if (a.s === 1) { g.set(a.g); return 1; }
      const b = trial(g, W, H, R, C, cell, 2);
      if (over()) return 0;
      if (b.s === 1 && a.s === -1) { g.set(b.g); return 1; }
      if (a.s === -1 && b.s === -1) return -1;
      let changed = false;
      if (a.s === -1) { g.set(b.g); changed = true; }
      else if (b.s === -1) { g.set(a.g); changed = true; }
      else {
        for (let i = 0; i < g.length; i++) {
          if (!g[i] && a.g[i] && a.g[i] === b.g[i]) { g[i] = a.g[i]; changed = true; }
        }
        if (changed) {
          s = lineSolve(g, W, H, R, C);
          if (s !== 0) return s;
        }
      }
      if (changed) moved = true;
    }
  }
  return 0;
}

// Branch cell: first unknown cell of the row/col with fewest unknowns.
function branchCell(g, W, H) {
  let best = -1, bn = 1e9;
  for (let y = 0; y < H; y++) {
    let n = 0, f = -1;
    for (let x = 0; x < W; x++) if (!g[y * W + x]) { n++; if (f < 0) f = y * W + x; }
    if (n && n < bn) { bn = n; best = f; }
  }
  for (let x = 0; x < W; x++) {
    let n = 0, f = -1;
    for (let y = 0; y < H; y++) if (!g[y * W + x]) { n++; if (f < 0) f = y * W + x; }
    if (n && n < bn) { bn = n; best = f; }
  }
  return best;
}

// DFS with probing at every node. Returns true when g holds a solution.
function search(g, W, H, R, C) {
  if (over()) return false;
  const s = probe(g, W, H, R, C);
  if (s !== 0) return s === 1;
  const cell = branchCell(g, W, H);
  for (const v of [1, 2]) {
    const h = g.slice();
    h[cell] = v;
    if (search(h, W, H, R, C)) { g.set(h); return true; }
    if (over()) return false;
  }
  return false;
}

for (const id of D(I).sort()) {
  const lines = R(J(I, id, 'puzzle.txt'), 'utf8').trim().split('\n');
  const [W, H] = lines[0].split(' ').map(Number);
  const clue = (s) => s === '0' ? [] : s.split(' ').map(Number);
  const Rws = [], Cls = [];
  for (let y = 0; y < H; y++) Rws.push(clue(lines[1 + y]));
  for (let x = 0; x < W; x++) Cls.push(clue(lines[1 + H + x]));
  const g = new Int8Array(W * H);
  pw0 = work;
  const w0 = work;
  const ok = search(g, W, H, Rws, Cls);
  let out = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) out += g[y * W + x] === 1 ? '#' : '.';
    out += '\n';
  }
  M(J(O, id), { recursive: true });
  P(J(O, id, 'solution.txt'), out);
  if (process.env.MAKEFUN_DEBUG) console.error(id, ok ? 'solved' : 'UNSOLVED', 'work=' + (work - w0));
}
if (process.env.MAKEFUN_DEBUG) console.error('total work=' + work);
