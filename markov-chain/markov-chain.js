/* Markov chain simulator */
(function () {
"use strict";
const TC = (n, f) => (window.CSLTheme ? window.CSLTheme.color(n, f) : f);
const TS = (c) => (window.CSLTheme && CSLTheme.series) ? CSLTheme.series(c) : c;
const $ = (id) => document.getElementById(id);
const COLORS = ["#4fd1c5", "#f6c453", "#f87171", "#a78bfa", "#60a5fa", "#fb923c", "#f472b6", "#a3e635"];
const MAX_STATES = 8;

/* ---------------- presets ---------------- */
const PRESETS = {
  weather: { names: ["Sunny", "Cloudy", "Rainy"], layout: "circle", start: 0,
    P: [[0.70, 0.20, 0.10], [0.30, 0.40, 0.30], [0.20, 0.30, 0.50]] },
  two: { names: ["A", "B"], layout: "circle", start: 0,
    P: [[0.80, 0.20], [0.50, 0.50]] },
  ruin: { names: ["0", "1", "2", "3", "4"], layout: "line", start: 2,
    P: [[1, 0, 0, 0, 0],
        [0.5, 0, 0.5, 0, 0],
        [0, 0.5, 0, 0.5, 0],
        [0, 0, 0.5, 0, 0.5],
        [0, 0, 0, 0, 1]] },
  web: { names: ["Page A", "Page B", "Page C", "Page D"], layout: "circle", start: 3,
    P: [[0.0375, 0.4625, 0.4625, 0.0375],
        [0.0375, 0.0375, 0.8875, 0.0375],
        [0.8875, 0.0375, 0.0375, 0.0375],
        [0.0375, 0.0375, 0.8875, 0.0375]] }
};

/* ---------------- linear algebra ---------------- */
function matVec(mu, P) { // row vector times P
  const k = P.length, out = new Array(k).fill(0);
  for (let i = 0; i < k; i++) { const m = mu[i]; if (!m) continue; for (let j = 0; j < k; j++) out[j] += m * P[i][j]; }
  return out;
}
function solve(A, b) { // Gaussian elimination with partial pivoting; A is n x n
  const n = b.length;
  const M = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) < 1e-14) return null;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      if (!f) continue;
      for (let cc = c; cc <= n; cc++) M[r][cc] -= f * M[c][cc];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}
function stationaryFrom(P, mu0) {
  // limiting distribution of the Cesaro averages, computed by power iteration on the averaged chain (P+I)/2
  // which removes periodicity. For chains with several closed classes it depends on the start.
  let v = mu0.slice(), acc = mu0.slice();
  const k = P.length;
  for (let it = 1; it <= 20000; it++) {
    const pv = matVec(v, P);
    v = pv.map((x, i) => 0.5 * x + 0.5 * v[i]);
    for (let i = 0; i < k; i++) acc[i] += v[i];
    if (it % 50 === 0) {
      let d = 0; for (let i = 0; i < k; i++) d += Math.abs(pv[i] - v[i] * 0 - (0.5 * pv[i] + 0.5 * v[i]));
      // convergence check on successive iterates
      let dd = 0; const nx = pv.map((x, i) => 0.5 * x + 0.5 * v[i]);
      for (let i = 0; i < k; i++) dd += Math.abs(nx[i] - v[i]);
      if (dd < 1e-15) break;
    }
  }
  // average over the tail to smooth any remaining oscillation
  let w = v.slice(), avg = v.slice();
  for (let t = 0; t < 200; t++) { w = matVec(w, P); for (let i = 0; i < k; i++) avg[i] += w[i]; }
  const s = avg.reduce((a, b) => a + b, 0);
  return avg.map(x => Math.max(0, x / s));
}
function absorbingStates(P) {
  const out = [];
  for (let i = 0; i < P.length; i++) if (P[i][i] > 1 - 1e-12) out.push(i);
  return out;
}
function absorptionProbs(P, start, absorbing) {
  // returns array over absorbing states; null if some walkers can escape to a non-absorbing closed class
  const k = P.length;
  const trans = []; for (let i = 0; i < k; i++) if (!absorbing.includes(i)) trans.push(i);
  const res = absorbing.map(() => 0);
  if (absorbing.includes(start)) { res[absorbing.indexOf(start)] = 1; return res; }
  const t = trans.length;
  // Solve (I - Q) x = 1 for expected visits, check absorption: total absorption prob = 1
  const IQ = trans.map((i, a) => trans.map((j, b) => (a === b ? 1 : 0) - P[i][j]));
  for (let ai = 0; ai < absorbing.length; ai++) {
    const a = absorbing[ai];
    const rhs = trans.map(i => P[i][a]);
    const x = solve(IQ.map(r => r.slice()), rhs);
    if (!x) return null;
    res[ai] = x[trans.indexOf(start)];
  }
  const tot = res.reduce((a, b) => a + b, 0);
  if (Math.abs(tot - 1) > 1e-6) return null;
  return res.map(x => Math.min(1, Math.max(0, x)));
}
function tv(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / 2; }

/* ---------------- state ---------------- */
const S = {
  preset: "weather", names: [], P: [], layout: "circle", start: 0,
  k: 0, absorbing: [], isAbsorbing: false,
  walkers: 1, pos: [],            // current state of each walker
  step: 0, visits: [],            // visits per state (all walkers, including step 0)
  absorbedCount: [],              // per absorbing state
  lastFrom: -1, lastTo: -1,       // highlighted transition (single walker)
  running: false, speed: 1.5,
  anim: null,                     // {t0, dur, moves: [{from,to,idx}]}
  pi: [], mu: [], muHist: [],      // exact distribution over time
  limitDist: [],
  seedRng: Math.random,
  seedText: "",
  dirtyDiagram: true, dirtyCharts: true, raf: 0, lastT: 0, acc: 0
};

/* ---------------- setup ---------------- */
function clone(P) { return P.map(r => r.slice()); }

function loadPreset(key) {
  const p = PRESETS[key];
  S.preset = key; S.names = p.names.slice(); S.P = clone(p.P); S.layout = p.layout; S.start = p.start;
  S.k = S.names.length;
  buildStartSelect();
  buildMatrix();
  analyze();
  layout();
  reset();
}
function buildStartSelect() {
  const sel = $("mk-start");
  sel.innerHTML = "";
  S.names.forEach((nm, i) => { const o = document.createElement("option"); o.value = i; o.textContent = nm; sel.appendChild(o); });
  sel.value = String(S.start);
}
function analyze() {
  S.absorbing = absorbingStates(S.P);
  S.isAbsorbing = S.absorbing.length > 0;
  const e = new Array(S.k).fill(0); e[S.start] = 1;
  S.limitDist = stationaryFrom(S.P, e);
  S.pi = S.limitDist;
  renderStationaryTable();
}
function renderStationaryTable() {
  const t = $("mk-stationary");
  let html = "<tr><th class='corner'>state</th>" + S.names.map((n, i) => "<th><span class='swatch' style='background:" + CSLTheme.seriesVar(COLORS[i % COLORS.length]) + "'></span>" + esc(n) + "</th>").join("") + "</tr>";
  html += "<tr><th>π</th>" + S.pi.map(x => "<td class='val'>" + x.toFixed(4) + "</td>").join("") + "</tr>";
  t.innerHTML = html;
  let title = "Stationary distribution (long-run limit from the start state)";
  if (S.isAbsorbing) title = "Long-run distribution (absorbing chain: mass ends up in the absorbing states)";
  $("mk-stationary-title").textContent = title;
}
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

/* Optional seed: blank = Math.random (default, unchanged); otherwise a seeded mulberry32 generator. */
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function applySeed() {
  S.seedRng = S.seedText === "" ? Math.random : mulberry32(hashSeed(S.seedText));
}

function reset() {
  applySeed();
  S.running = false; S.step = 0; S.anim = null; S.acc = 0;
  S.pos = new Array(S.walkers).fill(S.start);
  S.visits = new Array(S.k).fill(0); S.visits[S.start] = S.walkers;
  S.absorbedCount = S.absorbing.map(a => a === S.start ? S.walkers : 0);
  S.lastFrom = -1; S.lastTo = -1;
  const e = new Array(S.k).fill(0); e[S.start] = 1;
  S.mu = e; S.muHist = [e];
  S.dirtyDiagram = true; S.dirtyCharts = true;
  updateUI(); schedule();
}

/* ---------------- dynamics ---------------- */
function chooseNext(i) {
  const r = S.seedRng(); let c = 0;
  const row = S.P[i];
  for (let j = 0; j < S.k; j++) { c += row[j]; if (r < c) return j; }
  // numerical fallback
  for (let j = S.k - 1; j >= 0; j--) if (row[j] > 0) return j;
  return i;
}
function stepOnce(animate) {
  const moves = [];
  for (let w = 0; w < S.walkers; w++) {
    const from = S.pos[w];
    const to = chooseNext(from);
    moves.push({ from, to, w });
  }
  if (animate) {
    S.anim = { t0: performance.now(), dur: stepInterval() * 0.7, moves, applied: false };
  } else {
    applyMoves(moves);
  }
}
function applyMoves(moves) {
  for (const m of moves) {
    S.pos[m.w] = m.to;
    S.visits[m.to]++;
  }
  S.step++;
  if (S.walkers === 1) { S.lastFrom = moves[0].from; S.lastTo = moves[0].to; }
  if (S.isAbsorbing) {
    S.absorbedCount = S.absorbing.map(a => S.pos.filter(p => p === a).length);
  }
  S.mu = matVec(S.mu, S.P);
  S.muHist.push(S.mu);
  if (S.muHist.length > 400) S.muHist.shift();
  S.dirtyDiagram = true; S.dirtyCharts = true;
}
function allAbsorbed() {
  if (!S.isAbsorbing) return false;
  return S.pos.every(p => S.absorbing.includes(p));
}
function stepInterval() { return 1000 / S.speed; } // ms per step

/* ---------------- main loop ---------------- */
function schedule() { if (!S.raf) S.raf = requestAnimationFrame(loop); }
function loop(ts) {
  S.raf = 0;
  let busy = false;
  if (S.anim) {
    busy = true;
    const f = (ts - S.anim.t0) / S.anim.dur;
    if (f >= 1) {
      applyMoves(S.anim.moves); S.anim = null;
      S.afterStepPause = stepInterval() * 0.3;
      S.pauseUntil = ts + S.afterStepPause;
    }
    S.dirtyDiagram = true;
  } else if (S.running) {
    busy = true;
    if (!S.pauseUntil || ts >= S.pauseUntil) {
      if (S.speed >= 12) {
        // fast mode: several steps per frame, no hop animation
        const n = Math.max(1, Math.round(S.speed / 60));
        for (let i = 0; i < n; i++) { stepOnce(false); }
      } else {
        stepOnce(true);
      }
    }
  }
  if (S.dirtyDiagram) { drawDiagram(ts); S.dirtyDiagram = false; }
  if (S.dirtyCharts) { drawBars(); drawLines(); S.dirtyCharts = false; }
  if (!S.running || ts - (S.lastUI || 0) > 100) { updateUI(); S.lastUI = ts; }
  if (busy || S.running || S.anim) schedule();
}

/* ---------------- canvas helpers ---------------- */
function fitCanvas(canvas, cssW, cssH) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(cssW * dpr)), h = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
const diagram = $("mk-diagram"), bars = $("mk-bars"), lines = $("mk-lines");
let G = null; // geometry
function layout() {
  const box = diagram.parentElement.getBoundingClientRect().width - 16;
  const w = Math.max(240, Math.min(box, 560));
  const h = Math.round(S.layout === "line" ? w * 0.62 : w * 0.86);
  diagram.style.width = w + "px"; diagram.style.height = h + "px"; diagram.style.margin = "0 auto";
  for (const c of [bars, lines]) {
    const b = c.parentElement.getBoundingClientRect().width - 16;
    c.style.width = b + "px"; c.style.height = Math.max(200, Math.min(b * 0.6, 280)) + "px";
  }
  computeGeometry(w, h);
}
function computeGeometry(w, h) {
  const k = S.k;
  const nodes = [];
  let R;
  if (S.layout === "line") {
    R = Math.max(14, Math.min(26, w / (k * 3.2)));
    const m = R + 16;
    for (let i = 0; i < k; i++) nodes.push({ x: m + (w - 2 * m) * (k === 1 ? 0.5 : i / (k - 1)), y: h * 0.66 });
  } else if (k === 2) {
    R = Math.max(22, Math.min(40, w * 0.085));
    nodes.push({ x: w * 0.24, y: h * 0.55 }, { x: w * 0.76, y: h * 0.55 });
  } else {
    R = Math.max(20, Math.min(38, w * 0.075));
    const rad = Math.min(w, h) * 0.5 - R - 34;
    for (let i = 0; i < k; i++) {
      const a = -Math.PI / 2 + 2 * Math.PI * i / k;
      nodes.push({ x: w / 2 + rad * Math.cos(a), y: h / 2 + rad * Math.sin(a) + 4 });
    }
  }
  G = { w, h, R, nodes };
}

/* arrows: returns a path object with point(t) */
function edgePath(i, j) {
  const a = G.nodes[i], b = G.nodes[j], R = G.R;
  if (i === j) {
    // self loop: circle bulging outward (up for line layout, away from centre otherwise)
    let ang;
    if (S.layout === "line") ang = -Math.PI / 2;
    else ang = Math.atan2(a.y - G.h / 2, a.x - G.w / 2);
    if (S.layout !== "line" && S.k === 2) ang = -Math.PI / 2;
    const lr = R * 0.62;
    const cx = a.x + Math.cos(ang) * (R + lr * 0.75), cy = a.y + Math.sin(ang) * (R + lr * 0.75);
    const start = ang + Math.PI + 0.55, end = ang + Math.PI - 0.55;
    return {
      self: true, cx, cy, lr, start, end, ang,
      point(t) { const th = start + (end - start + 2 * Math.PI) * t; return [cx + lr * Math.cos(th), cy + lr * Math.sin(th)]; },
      tangent(t) { const th = start + (end - start + 2 * Math.PI) * t; return [Math.sin(th), -Math.cos(th)]; },
      label() { return [cx + Math.cos(ang) * (lr + 12), cy + Math.sin(ang) * (lr + 12)]; }
    };
  }
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L;
  // curve to the right of the direction of travel, so i->j and j->i separate
  let bend = Math.min(40, L * 0.18);
  if (S.layout === "line") bend = Math.min(70, L * 0.32);
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  // normal pointing "up" on screen for left-to-right travel, so forward arcs go above the line
  let nx = -uy, ny = ux;
  const cx = mx + nx * bend * (S.layout === "line" ? 1 : 1), cy = my + ny * bend;
  // trim to node borders
  const bez = (t) => { const u = 1 - t; return [u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y]; };
  let t0 = 0, t1 = 1;
  for (let t = 0; t < 0.5; t += 0.005) { const p = bez(t); if (Math.hypot(p[0] - a.x, p[1] - a.y) >= R + 2) { t0 = t; break; } }
  for (let t = 1; t > 0.5; t -= 0.005) { const p = bez(t); if (Math.hypot(p[0] - b.x, p[1] - b.y) >= R + 4) { t1 = t; break; } }
  return {
    self: false, a, b, cx, cy, t0, t1, bez,
    point(t) { return bez(t0 + (t1 - t0) * t); },
    tangent(t) { const tt = t0 + (t1 - t0) * t; const u = 1 - tt; return [2 * u * (cx - a.x) + 2 * tt * (b.x - cx), 2 * u * (cy - a.y) + 2 * tt * (b.y - cy)]; },
    label() { const p = bez(0.5); const tx = bez(0.5); return [p[0] + nx * 9 * Math.sign(bend || 1), p[1] + ny * 9]; }
  };
}
function arrowHead(ctx, x, y, tx, ty, size, color) {
  const L = Math.hypot(tx, ty) || 1; const ux = tx / L, uy = ty / L;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - ux * size - uy * size * 0.55, y - uy * size + ux * size * 0.55);
  ctx.lineTo(x - ux * size + uy * size * 0.55, y - uy * size - ux * size * 0.55);
  ctx.closePath(); ctx.fill();
}

function drawDiagram(ts) {
  if (!G) return;
  const ctx = fitCanvas(diagram, G.w, G.h);
  ctx.clearRect(0, 0, G.w, G.h);
  ctx.fillStyle = TC("--canvas-bg", "#0d1528"); ctx.fillRect(0, 0, G.w, G.h);
  const fs = G.w < 380 ? 11 : 12;

  // edges
  const hl = S.walkers === 1 && S.lastFrom >= 0 ? [S.lastFrom, S.lastTo] : null;
  for (let i = 0; i < S.k; i++) {
    for (let j = 0; j < S.k; j++) {
      const p = S.P[i][j];
      if (p < 0.0005) continue;
      const e = edgePath(i, j);
      const active = hl && hl[0] === i && hl[1] === j;
      const col = active ? TS("#f6c453") : "rgba(142,163,204,0.75)";
      ctx.strokeStyle = col;
      ctx.lineWidth = 1 + 6 * p + (active ? 1.5 : 0);
      ctx.lineCap = "round";
      ctx.beginPath();
      if (e.self) {
        ctx.arc(e.cx, e.cy, e.lr, e.start, e.end, false);
      } else {
        const p0 = e.point(0);
        ctx.moveTo(p0[0], p0[1]);
        const N = 24;
        for (let s = 1; s <= N; s++) { const q = e.point(s / N); ctx.lineTo(q[0], q[1]); }
      }
      ctx.stroke();
      const end = e.point(1), tg = e.tangent(1);
      arrowHead(ctx, end[0], end[1], tg[0], tg[1], 7 + 5 * p, col);
      // label
      const lp = e.label();
      const txt = p >= 0.9995 ? "1" : (p < 0.1 ? p.toFixed(3) : p.toFixed(2));
      ctx.font = (active ? "bold " : "") + fs + "px system-ui, sans-serif";
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = TC("--canvas-label-bg", "rgba(13,21,40,0.85)");
      ctx.fillRect(lp[0] - tw / 2 - 3, lp[1] - fs / 2 - 2, tw + 6, fs + 4);
      ctx.fillStyle = active ? TS("#f6c453") : TC("--canvas-rod", "#c9d4ea");
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(txt, lp[0], lp[1]);
    }
  }

  // nodes
  const countLabels = [];
  const counts = new Array(S.k).fill(0);
  for (const p of S.pos) counts[p]++;
  for (let i = 0; i < S.k; i++) {
    const n = G.nodes[i];
    const isCur = S.walkers === 1 && S.pos[0] === i && !S.anim;
    ctx.beginPath(); ctx.arc(n.x, n.y, G.R, 0, Math.PI * 2);
    ctx.fillStyle = isCur ? "#4fd1c5" : TC("--canvas-node", "#1b2847");
    ctx.fill();
    ctx.lineWidth = S.absorbing.includes(i) ? 3.5 : 2;
    ctx.strokeStyle = S.absorbing.includes(i) ? TS("#f87171") : (i === S.start ? TC("--canvas-line", "#8ea3cc") : TC("--canvas-axis", "#3a4c78"));
    if (isCur) ctx.strokeStyle = TC("--canvas-cur-ring", "#e6fffb");
    ctx.stroke();
    ctx.fillStyle = isCur ? TS("#06101f") : TC("--canvas-ink", "#e8edf7");
    ctx.font = "600 " + (G.R > 26 ? 13 : 11) + "px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const nm = S.names[i];
    ctx.fillText(nm.length > 7 ? nm.replace("Page ", "") : nm, n.x, n.y);
    if (S.walkers > 1) {
      const below = n.y + G.R + (S.layout === "line" ? 14 : 12);
      countLabels.push([counts[i] + " here", n.x, Math.min(G.h - 8, below), TS(COLORS[i % COLORS.length])]);
    }
  }
  if (S.absorbing.length) {
    ctx.fillStyle = TS("#f87171"); ctx.font = fs + "px system-ui, sans-serif";
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("◎ absorbing state", 8, 6);
  }

  // tokens
  const prog = S.anim ? Math.min(1, Math.max(0, (ts - S.anim.t0) / S.anim.dur)) : 1;
  const ease = prog < 0.5 ? 2 * prog * prog : 1 - Math.pow(-2 * prog + 2, 2) / 2;
  if (S.walkers === 1) {
    let x, y;
    if (S.anim) {
      const m = S.anim.moves[0];
      if (m.from === m.to && S.P[m.from][m.to] >= 0.999 && S.absorbing.includes(m.from)) {
        const n = G.nodes[m.from]; x = n.x; y = n.y + G.R * 0.58;
      } else {
        const e = edgePath(m.from, m.to); [x, y] = e.point(ease);
      }
    } else { const n = G.nodes[S.pos[0]]; x = n.x; y = n.y + G.R * 0.58; }
    const r = Math.max(5, G.R * 0.22);
    ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.fillStyle = TC("--canvas-token-ring", "#0b1020"); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = TC("--canvas-token", "#ffffff"); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = TS("#f6c453"); ctx.stroke();
  } else if (S.walkers <= 200) {
    const r = S.walkers <= 50 ? 4 : 3;
    const draw = (x, y) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    ctx.fillStyle = TC("--canvas-walker", "rgba(255,255,255,0.85)");
    if (S.anim) {
      for (const m of S.anim.moves) {
        let x, y;
        if (m.from === m.to) {
          const n = G.nodes[m.from];
          const off = jitter(m.w);
          x = n.x + off[0] * G.R * 0.6; y = n.y + off[1] * G.R * 0.6;
        } else {
          const e = edgePath(m.from, m.to); [x, y] = e.point(ease);
          const off = jitter(m.w); x += off[0] * 5; y += off[1] * 5;
        }
        draw(x, y);
      }
    } else {
      for (let w = 0; w < S.walkers; w++) {
        const n = G.nodes[S.pos[w]]; const off = jitter(w);
        draw(n.x + off[0] * G.R * 0.62, n.y + off[1] * G.R * 0.62);
      }
    }
  }
  // redraw labels on top of walker dots
  for (let i = 0; i < S.k; i++) {
    const n = G.nodes[i];
    const isCur = S.walkers === 1 && S.pos[0] === i && !S.anim;
    const nm = S.names[i];
    const txt = nm.length > 7 ? nm.replace("Page ", "") : nm;
    ctx.font = "600 " + (G.R > 26 ? 13 : 11) + "px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (S.walkers > 1) {
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = TC("--canvas-label-bg2", "rgba(17,26,48,0.82)");
      ctx.fillRect(n.x - tw / 2 - 3, n.y - 8, tw + 6, 16);
    }
    ctx.fillStyle = isCur ? TS("#06101f") : TC("--canvas-ink", "#e8edf7");
    ctx.fillText(txt, n.x, n.y);
  }
  for (const [txt, x, y, col] of countLabels) {
    ctx.font = "bold " + fs + "px system-ui, sans-serif";
    const tw = ctx.measureText(txt).width;
    ctx.fillStyle = TC("--canvas-label-bg", "rgba(13,21,40,0.85)");
    ctx.fillRect(x - tw / 2 - 3, y - fs / 2 - 2, tw + 6, fs + 4);
    ctx.fillStyle = col; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(txt, x, y);
  }
}
const jitCache = [];
function jitter(w) {
  if (!jitCache[w]) { const a = w * 2.399963, r = Math.sqrt((w % 50) / 50); jitCache[w] = [Math.cos(a) * r, Math.sin(a) * r]; }
  return jitCache[w];
}

/* ---------------- charts ---------------- */
function chartTargets() {
  // returns {labels, emp, exact, title}
  if (S.isAbsorbing) {
    const labels = S.absorbing.map(a => S.names[a]);
    const exact = absorptionProbs(S.P, S.start, S.absorbing);
    const emp = S.absorbedCount.map(c => c / S.walkers);
    return { labels, emp, exact, colors: S.absorbing.map(a => TS(COLORS[a % COLORS.length])), absorbing: true, exactOk: !!exact };
  }
  const total = S.visits.reduce((a, b) => a + b, 0);
  return { labels: S.names.slice(), emp: S.visits.map(v => v / total), exact: S.pi, colors: S.names.map((_, i) => TS(COLORS[i % COLORS.length])), absorbing: false, exactOk: true };
}
function drawBars() {
  const rect = bars.getBoundingClientRect();
  const w = rect.width, h = rect.height;
  if (!w) return;
  const ctx = fitCanvas(bars, w, h);
  ctx.fillStyle = TC("--canvas-bg", "#0d1528"); ctx.fillRect(0, 0, w, h);
  const T = chartTargets();
  $("mk-bar-title").textContent = T.absorbing ? "Absorption: fraction absorbed vs exact probability" : "Visit fractions vs stationary distribution";
  $("mk-leg-emp").textContent = T.absorbing ? "absorbed fraction" : "simulated";
  $("mk-leg-exact").textContent = T.absorbing ? "exact probability" : "stationary π";
  const fs = w < 380 ? 11 : 12;
  const m = { l: 38, r: 10, t: 14, b: 30 };
  const pw = w - m.l - m.r, ph = h - m.t - m.b;
  ctx.font = fs + "px system-ui, sans-serif";
  ctx.strokeStyle = TC("--canvas-grid", "#22304f"); ctx.fillStyle = TC("--canvas-text", "#a3b1cc"); ctx.lineWidth = 1;
  ctx.textAlign = "right"; ctx.textBaseline = "middle";
  for (let v = 0; v <= 1.0001; v += 0.25) {
    const y = m.t + (1 - v) * ph;
    ctx.beginPath(); ctx.moveTo(m.l, y); ctx.lineTo(m.l + pw, y); ctx.stroke();
    ctx.fillText(v.toFixed(2).replace(/0$/, "").replace(/\.$/, ""), m.l - 5, y);
  }
  const n = T.labels.length;
  const gw = pw / n;
  for (let i = 0; i < n; i++) {
    const cx = m.l + gw * (i + 0.5);
    const bw = Math.min(34, gw * 0.32);
    const e = T.emp[i] || 0;
    const y1 = m.t + (1 - e) * ph;
    ctx.fillStyle = TS("#4fd1c5");
    ctx.fillRect(cx - bw - 2, y1, bw, m.t + ph - y1);
    if (T.exactOk && T.exact) {
      const x = T.exact[i];
      const y2 = m.t + (1 - x) * ph;
      ctx.fillStyle = "rgba(246,196,83,0.85)";
      ctx.fillRect(cx + 2, y2, bw, m.t + ph - y2);
      // exact marker line
      ctx.strokeStyle = TS("#f6c453"); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - bw - 6, y2); ctx.lineTo(cx + bw + 6, y2); ctx.stroke();
    }
    ctx.fillStyle = TC("--canvas-ink", "#e8edf7"); ctx.font = (fs - 1) + "px ui-monospace, monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    const topY = Math.min(y1, T.exactOk && T.exact ? m.t + (1 - T.exact[i]) * ph : y1);
    ctx.fillText(e.toFixed(3), cx - bw / 2 - 2, topY - 2);
    ctx.fillStyle = TC("--canvas-rod", "#c9d4ea"); ctx.font = fs + "px system-ui, sans-serif";
    ctx.textBaseline = "top";
    const lab = T.labels[i];
    ctx.fillText(lab.length > 8 && gw < 80 ? lab.replace("Page ", "") : lab, cx, m.t + ph + 6);
  }
  ctx.strokeStyle = TC("--canvas-axis", "#3a4c78"); ctx.lineWidth = 1;
  ctx.strokeRect(m.l + 0.5, m.t + 0.5, pw, ph);
  if (T.absorbing && !T.exactOk) {
    ctx.fillStyle = TC("--canvas-text", "#a3b1cc"); ctx.textAlign = "center";
    ctx.fillText("Exact absorption probabilities unavailable", m.l + pw / 2, m.t + 12);
  }
}
function drawLines() {
  const rect = lines.getBoundingClientRect();
  const w = rect.width, h = rect.height;
  if (!w) return;
  const ctx = fitCanvas(lines, w, h);
  ctx.fillStyle = TC("--canvas-bg", "#0d1528"); ctx.fillRect(0, 0, w, h);
  const fs = w < 380 ? 11 : 12;
  const m = { l: 38, r: 10, t: 12, b: 30 };
  const pw = w - m.l - m.r, ph = h - m.t - m.b;
  // show a window of steps: at least 20, growing with n
  const nMax = Math.max(20, Math.ceil(S.step * 1.05));
  const X = (n) => m.l + (n / nMax) * pw;
  const Y = (v) => m.t + (1 - v) * ph;
  ctx.font = fs + "px system-ui, sans-serif"; ctx.lineWidth = 1;
  ctx.strokeStyle = TC("--canvas-grid", "#22304f"); ctx.fillStyle = TC("--canvas-text", "#a3b1cc");
  ctx.textAlign = "right"; ctx.textBaseline = "middle";
  for (let v = 0; v <= 1.0001; v += 0.25) {
    const y = Y(v);
    ctx.beginPath(); ctx.moveTo(m.l, y); ctx.lineTo(m.l + pw, y); ctx.stroke();
    ctx.fillText(v.toFixed(2).replace(/0$/, "").replace(/\.$/, ""), m.l - 5, y);
  }
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  const stepTick = niceStep(nMax / 5);
  for (let n = 0; n <= nMax; n += stepTick) {
    const x = X(n);
    ctx.beginPath(); ctx.moveTo(x, m.t); ctx.lineTo(x, m.t + ph); ctx.stroke();
    ctx.fillText(String(n), x, m.t + ph + 5);
  }
  ctx.fillText("step n", m.l + pw / 2, h - fs - 1 > m.t + ph + 16 ? h - fs - 1 : h - fs);

  // stationary dashed lines
  ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2;
  for (let i = 0; i < S.k; i++) {
    ctx.strokeStyle = TS(COLORS[i % COLORS.length] + "99");
    const y = Y(S.pi[i]);
    ctx.beginPath(); ctx.moveTo(m.l, y); ctx.lineTo(m.l + pw, y); ctx.stroke();
  }
  ctx.setLineDash([]);
  // distribution curves: recompute from history (history may be trimmed)
  const hist = S.muHist;
  const offset = S.step - (hist.length - 1);
  ctx.lineWidth = 2;
  for (let i = 0; i < S.k; i++) {
    ctx.strokeStyle = TS(COLORS[i % COLORS.length]);
    ctx.beginPath();
    let started = false;
    for (let t = 0; t < hist.length; t++) {
      const n = offset + t;
      if (n > nMax) break;
      const x = X(n), y = Y(hist[t][i]);
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (hist.length) {
      const last = hist[hist.length - 1];
      ctx.fillStyle = TS(COLORS[i % COLORS.length]);
      ctx.beginPath(); ctx.arc(X(S.step), Y(last[i]), 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.strokeStyle = TC("--canvas-axis", "#3a4c78"); ctx.lineWidth = 1;
  ctx.strokeRect(m.l + 0.5, m.t + 0.5, pw, ph);

  // legend
  const lg = $("mk-line-legend");
  if (lg.childElementCount !== S.k) {
    lg.innerHTML = S.names.map((nm, i) => "<span><i class='ln' style='background:" + CSLTheme.seriesVar(COLORS[i % COLORS.length]) + "'></i>" + esc(nm) + "</span>").join("");
  }
}
function niceStep(x) {
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(x, 1))));
  const n = x / mag;
  return Math.max(1, Math.round((n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag));
}

/* ---------------- UI ---------------- */
function empiricalDist() {
  if (S.isAbsorbing) return null;
  const tot = S.visits.reduce((a, b) => a + b, 0);
  return S.visits.map(v => v / tot);
}
function updateUI() {
  $("mk-step").textContent = S.step.toLocaleString("en-US");
  if (S.walkers === 1) {
    $("mk-cur-label").textContent = "Current state";
    $("mk-cur").textContent = S.names[S.pos[0]];
  } else {
    $("mk-cur-label").textContent = "Walkers";
    const counts = new Array(S.k).fill(0); for (const p of S.pos) counts[p]++;
    $("mk-cur").textContent = S.walkers.toLocaleString("en-US") + " (" + counts.join("/") + ")";
    $("mk-cur").title = S.names.map((n, i) => n + ": " + counts[i]).join(", ");
  }
  if (S.isAbsorbing) {
    $("mk-tv-label").textContent = "Absorbed";
    const ab = S.pos.filter(p => S.absorbing.includes(p)).length;
    $("mk-tv").textContent = ab + " / " + S.walkers;
  } else {
    $("mk-tv-label").textContent = "TV: visits vs π";
    $("mk-tv").textContent = tv(empiricalDist(), S.pi).toFixed(4);
  }
  $("mk-tvn").textContent = tv(S.mu, S.pi).toFixed(4);
  $("mk-run").textContent = S.running ? "❚❚ Pause" : (S.step ? "▶ Resume" : "▶ Start");
  let st;
  if (S.running) st = "Running… step " + S.step.toLocaleString("en-US") + ".";
  else if (S.step) st = "Paused at step " + S.step.toLocaleString("en-US") + ".";
  else st = "Press Start to begin. Start state: " + S.names[S.start] + ".";
  if (allAbsorbed() && S.step) st += S.walkers === 1 ? " Absorbed in " + S.names[S.pos[0]] + "." : " All walkers absorbed.";
  $("mk-status").textContent = st;
}

/* ---------------- matrix editor ---------------- */
function fmtP(x) { return String(Math.round(x * 10000) / 10000); }
function buildMatrix() {
  const t = $("mk-matrix");
  let html = "<tr><th class='corner'>from \\ to</th>" + S.names.map(n => "<th>" + esc(n) + "</th>").join("") + "<th>sum</th></tr>";
  for (let i = 0; i < S.k; i++) {
    html += "<tr data-row='" + i + "'><th>" + esc(S.names[i]) + "</th>";
    for (let j = 0; j < S.k; j++) {
      html += "<td><input type='number' inputmode='decimal' min='0' max='1' step='0.05' data-i='" + i + "' data-j='" + j + "' value='" + fmtP(S.P[i][j]) + "' aria-label='From " + esc(S.names[i]) + " to " + esc(S.names[j]) + "'></td>";
    }
    html += "<td class='sum'></td></tr>";
  }
  t.innerHTML = html;
  validateMatrix(false);
}
function readMatrix() {
  const M = [];
  for (let i = 0; i < S.k; i++) { M.push([]); for (let j = 0; j < S.k; j++) M[i].push(NaN); }
  let bad = false;
  $("mk-matrix").querySelectorAll("input").forEach(inp => {
    const v = parseFloat(inp.value);
    const i = +inp.dataset.i, j = +inp.dataset.j;
    if (!isFinite(v) || v < 0) bad = true;
    M[i][j] = v;
  });
  return { M, bad };
}
function validateMatrix(apply) {
  const { M, bad } = readMatrix();
  const rows = $("mk-matrix").querySelectorAll("tr[data-row]");
  let allOk = !bad; const badRows = [];
  for (let i = 0; i < S.k; i++) {
    const s = M[i].reduce((a, b) => a + (isFinite(b) ? b : 0), 0);
    const ok = !M[i].some(v => !isFinite(v) || v < 0) && Math.abs(s - 1) < 1e-6;
    rows[i].classList.toggle("bad", !ok);
    rows[i].querySelector(".sum").textContent = (Math.round(s * 10000) / 10000).toString() + (ok ? "" : " ✗");
    if (!ok) { allOk = false; badRows.push(S.names[i]); }
  }
  const st = $("mk-matrix-status");
  if (allOk) {
    st.className = "status ok"; st.textContent = "All rows sum to 1.";
    if (apply) {
      S.P = M.map(r => { const s = r.reduce((a, b) => a + b, 0); return r.map(v => v / s); });
      analyze(); reset();
    }
  } else {
    st.className = "status bad";
    st.textContent = "Row " + badRows.join(", ") + " does not sum to 1 (or has an invalid entry). The simulation keeps the last valid matrix. Tap “Normalize rows” to fix.";
  }
  return allOk;
}
$("mk-matrix").addEventListener("input", () => validateMatrix(true));
$("mk-matrix").addEventListener("change", () => validateMatrix(true));
$("mk-normalize").addEventListener("click", () => {
  const { M } = readMatrix();
  for (let i = 0; i < S.k; i++) {
    let row = M[i].map(v => (isFinite(v) && v > 0) ? v : 0);
    let s = row.reduce((a, b) => a + b, 0);
    if (s <= 0) { row = row.map(() => 0); row[i] = 1; s = 1; }
    for (let j = 0; j < S.k; j++) {
      const inp = $("mk-matrix").querySelector("input[data-i='" + i + "'][data-j='" + j + "']");
      inp.value = fmtP(row[j] / s);
    }
  }
  validateMatrix(true);
});
$("mk-restore").addEventListener("click", () => { const st = S.start; loadPreset(S.preset); });

/* ---------------- controls ---------------- */
$("mk-preset").addEventListener("change", (e) => loadPreset(e.target.value));
$("mk-start").addEventListener("change", (e) => { S.start = +e.target.value; analyze(); reset(); });
$("mk-walkers").addEventListener("change", (e) => { S.walkers = +e.target.value; reset(); });
$("mk-run").addEventListener("click", () => { S.running = !S.running; S.pauseUntil = 0; updateUI(); schedule(); });
$("mk-stepbtn").addEventListener("click", () => {
  S.running = false;
  if (S.anim) { applyMoves(S.anim.moves); S.anim = null; }
  stepOnce(S.speed < 12);
  updateUI(); schedule();
});
$("mk-step100").addEventListener("click", () => {
  S.running = false;
  if (S.anim) { applyMoves(S.anim.moves); S.anim = null; }
  for (let i = 0; i < 100; i++) stepOnce(false);
  updateUI(); schedule();
});
$("mk-reset").addEventListener("click", () => reset());
if ($("mk-apply-seed")) {
  $("mk-apply-seed").addEventListener("click", () => { S.seedText = $("mk-seed").value.trim(); reset(); });
  $("mk-seed").addEventListener("keydown", (e) => { if (e.key === "Enter") { S.seedText = $("mk-seed").value.trim(); reset(); } });
}
function onSpeed() {
  const v = +$("mk-speed").value;
  S.speed = 0.3 * Math.pow(200 / 0.3, v / 100); // 0.3 .. 200 steps per second
  $("mk-speed-out").textContent = (S.speed < 10 ? S.speed.toFixed(1) : Math.round(S.speed)) + " steps/s";
}
$("mk-speed").addEventListener("input", onSpeed);

// tap a node to set the start state
diagram.addEventListener("pointerdown", (ev) => {
  if (!G) return;
  const r = diagram.getBoundingClientRect();
  const x = ev.clientX - r.left, y = ev.clientY - r.top;
  for (let i = 0; i < S.k; i++) {
    const n = G.nodes[i];
    if (Math.hypot(x - n.x, y - n.y) <= G.R + 6) {
      S.start = i; $("mk-start").value = String(i); analyze(); reset();
      break;
    }
  }
});
document.addEventListener("visibilitychange", () => { if (document.hidden && S.running) { S.running = false; updateUI(); } });

let rsz = 0;
window.addEventListener("resize", () => { clearTimeout(rsz); rsz = setTimeout(() => { layout(); S.dirtyDiagram = true; S.dirtyCharts = true; schedule(); }, 120); });

onSpeed();
loadPreset("weather");
layout();
S.dirtyDiagram = true; S.dirtyCharts = true; schedule();

window.__mk = { S, stationaryFrom, absorptionProbs, analyze, reset, chartTargets };
})();
