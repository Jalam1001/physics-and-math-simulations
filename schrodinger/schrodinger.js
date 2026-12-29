/* 1D time-dependent Schrödinger equation, Crank–Nicolson. Units ħ = m = 1. */
(function () {
"use strict";
const TC = (n, f) => (window.CSLTheme ? window.CSLTheme.color(n, f) : f);
const TS = (c) => (window.CSLTheme && CSLTheme.series) ? CSLTheme.series(c) : c;
const $ = (id) => document.getElementById(id);

/* ---------------- modes ---------------- */
const MODES = {
  free:    { label: "Free particle", xmin: -40, xmax: 40, N: 800, interior: false, x0: -15, sigma: 1.5, k0: 3 },
  well:    { label: "Infinite square well", xmin: 0, xmax: 10, N: 600, interior: true, x0: 3, sigma: 0.6, k0: 3, L: 10 },
  ho:      { label: "Harmonic oscillator", xmin: -12, xmax: 12, N: 700, interior: false, x0: -3, sigma: Math.SQRT1_2, k0: 0, omega: 1 },
  barrier: { label: "Potential barrier", xmin: -40, xmax: 40, N: 800, interior: false, x0: -15, sigma: 2.0, k0: 2.5 },
  step:    { label: "Potential step", xmin: -40, xmax: 40, N: 800, interior: false, x0: -15, sigma: 1.5, k0: 3 },
  double:  { label: "Double well", xmin: -12, xmax: 12, N: 700, interior: false, x0: -2.5, sigma: 0.8, k0: 0 }
};

const S = {
  mode: "barrier", init: "gauss",
  x0: -15, sigma: 1.5, k0: 3, n1: 1, n2: 2,
  V0: 5, bw: 1.0,
  N: 0, dx: 0, x: null, V: null,
  re: null, im: null, t: 0,
  running: false, speed: 1, raf: 0,
  showRe: false, showIm: false, showPhase: true,
  dt: 0.002, finished: false,
  // CN coefficients
  aRe: 0, aIm: 0, bdiagRe: null, bdiagIm: null,
  cpRe: null, cpIm: null, denomRe: null, denomIm: null, // precomputed? diag depends on V, so store inverse factors per row after elimination
  dRe: null, dIm: null, cRe: null, cIm: null,
  levels: null
};

/* ---------------- grid and potential ---------------- */
function setupGrid() {
  const M = MODES[S.mode];
  S.N = M.N;
  const n = S.N;
  S.dx = (M.xmax - M.xmin) / (n - 1);
  S.x = new Float64Array(n); S.V = new Float64Array(n);
  for (let j = 0; j < n; j++) S.x[j] = M.xmin + j * S.dx;
  for (const k of ["re", "im"]) S[k] = new Float64Array(n);
  for (const k of ["bdiagRe", "bdiagIm", "dRe", "dIm", "cRe", "cIm", "mRe", "mIm"]) S[k] = new Float64Array(n);
  buildPotential();
}
function buildPotential() {
  const M = MODES[S.mode], n = S.N, x = S.x, V = S.V;
  for (let j = 0; j < n; j++) {
    const xx = x[j];
    let v = 0;
    switch (S.mode) {
      case "ho": v = 0.5 * M.omega * M.omega * xx * xx; break;
      case "barrier": v = Math.abs(xx) <= S.bw / 2 ? S.V0 : 0; break;
      case "step": v = xx >= 0 ? S.V0 : 0; break;
      case "double": { const d = xx * xx - 6.25; v = 0.08 * d * d; break; }
      default: v = 0;
    }
    V[j] = v;
  }
  // infinite walls for non-well modes: handled by boundary psi=0; add nothing
  buildCN();
  computeLevels();
}

/* Crank–Nicolson:
   (1 + i dt/2 H) ψ' = (1 - i dt/2 H) ψ
   H ψ_j = -(ψ_{j+1} - 2ψ_j + ψ_{j-1})/(2 dx²) + V_j ψ_j
   Let r = dt/(4 dx²).
   Left:  -i r ψ'_{j-1} + [1 + i (2r + dt V_j/2)] ψ'_j - i r ψ'_{j+1}
   Right: +i r ψ_{j-1} + [1 - i (2r + dt V_j/2)] ψ_j + i r ψ_{j+1}
*/
function buildCN() {
  const n = S.N, dx = S.dx;
  // choose dt small enough for accuracy: based on max kinetic + potential scales
  S.dt = 0.002;
  const r = S.dt / (4 * dx * dx);
  S.r = r;
  // off-diagonal of left matrix: -i r  => (0, -r)
  // We'll do Thomas algorithm with complex numbers.
  // Precompute elimination coefficients.
  const lo = 1, hi = n - 2; // interior unknowns j = 1..n-2, boundaries fixed at 0
  // left diag_j = 1 + i*s_j, s_j = 2r + dt V_j / 2
  // c'_1 = off / diag_1 ; for j>1: denom = diag_j - off * c'_{j-1}; c'_j = off / denom
  let prevCRe = 0, prevCIm = 0;
  for (let j = 1; j <= n - 2; j++) {
    const s = 2 * r + S.dt * S.V[j] / 2;
    const dgRe = 1, dgIm = s;
    let denRe, denIm;
    if (j === 1) { denRe = dgRe; denIm = dgIm; }
    else {
      // off * prevC = (0, -r) * (pRe, pIm) = (r*pIm, -r*pRe)
      const mRe = r * prevCIm, mIm = -r * prevCRe;
      denRe = dgRe - mRe; denIm = dgIm - mIm;
    }
    const dd = denRe * denRe + denIm * denIm;
    S.dRe[j] = denRe / dd; S.dIm[j] = -denIm / dd; // 1/denom
    // c' = off / denom = (0,-r) * (dRe, dIm) = (r*dIm, -r*dRe)  where (dRe,dIm)=1/denom
    const cRe = r * S.dIm[j], cIm = -r * S.dRe[j];
    S.cRe[j] = cRe; S.cIm[j] = cIm;
    prevCRe = cRe; prevCIm = cIm;
  }
}
function cnStep() {
  const n = S.N, re = S.re, im = S.im, r = S.r, dt = S.dt;
  const dRe = S.dRe, dIm = S.dIm, mRe = S.mRe, mIm = S.mIm;
  // forward sweep: compute modified RHS d'_j
  let pRe = 0, pIm = 0; // previous d'
  for (let j = 1; j <= n - 2; j++) {
    const s = 2 * r + dt * S.V[j] / 2;
    // RHS_j = i r ψ_{j-1} + (1 - i s) ψ_j + i r ψ_{j+1}
    // i r (a+ib) = r(-b + i a)
    let rr = -r * im[j - 1] + re[j] + s * im[j] - r * im[j + 1];
    let ii = r * re[j - 1] + im[j] - s * re[j] + r * re[j + 1];
    if (j > 1) {
      // subtract off * d'_{j-1} = (0,-r)*(pRe,pIm) = (r pIm, -r pRe)
      rr -= r * pIm;
      ii -= -r * pRe;
    }
    // d' = rr / denom
    const qRe = rr * dRe[j] - ii * dIm[j];
    const qIm = rr * dIm[j] + ii * dRe[j];
    mRe[j] = qRe; mIm[j] = qIm;
    pRe = qRe; pIm = qIm;
  }
  // back substitution
  let xRe = mRe[n - 2], xIm = mIm[n - 2];
  re[n - 2] = xRe; im[n - 2] = xIm;
  for (let j = n - 3; j >= 1; j--) {
    // x_j = d'_j - c'_j * x_{j+1}
    const cRe = S.cRe[j], cIm = S.cIm[j];
    const tRe = cRe * xRe - cIm * xIm, tIm = cRe * xIm + cIm * xRe;
    xRe = mRe[j] - tRe; xIm = mIm[j] - tIm;
    re[j] = xRe; im[j] = xIm;
  }
  re[0] = 0; im[0] = 0; re[n - 1] = 0; im[n - 1] = 0;
  S.t += dt;
}

/* ---------------- initial states ---------------- */
function factorial(n) { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; }
function hermite(n, x) {
  if (n === 0) return 1;
  if (n === 1) return 2 * x;
  let h0 = 1, h1 = 2 * x;
  for (let k = 2; k <= n; k++) { const h2 = 2 * x * h1 - 2 * (k - 1) * h0; h0 = h1; h1 = h2; }
  return h1;
}
function eigen(n, x) {
  const M = MODES[S.mode];
  if (S.mode === "well") {
    const L = M.L;
    return (x <= 0 || x >= L) ? 0 : Math.sqrt(2 / L) * Math.sin(n * Math.PI * x / L);
  }
  // oscillator
  const w = M.omega, xi = Math.sqrt(w) * x;
  return Math.pow(w / Math.PI, 0.25) / Math.sqrt(Math.pow(2, n) * factorial(n)) * hermite(n, xi) * Math.exp(-xi * xi / 2);
}
function eigenEnergy(n) {
  const M = MODES[S.mode];
  if (S.mode === "well") return n * n * Math.PI * Math.PI / (2 * M.L * M.L);
  return (n + 0.5) * M.omega;
}
function nMin() { return S.mode === "well" ? 1 : 0; }

function initState() {
  const n = S.N, x = S.x, re = S.re, im = S.im;
  const useEigen = (S.mode === "well" || S.mode === "ho") && S.init !== "gauss";
  for (let j = 0; j < n; j++) {
    if (useEigen) {
      let v = eigen(S.n1, x[j]);
      if (S.init === "super") v = (v + eigen(S.n2, x[j])) / Math.SQRT2;
      re[j] = v; im[j] = 0;
    } else {
      const z = (x[j] - S.x0) / S.sigma;
      const env = Math.pow(2 * Math.PI * S.sigma * S.sigma, -0.25) * Math.exp(-z * z / 4);
      re[j] = env * Math.cos(S.k0 * x[j]);
      im[j] = env * Math.sin(S.k0 * x[j]);
    }
  }
  re[0] = im[0] = 0; re[n - 1] = im[n - 1] = 0;
  // normalize
  const nrm = norm();
  if (nrm > 0) { const f = 1 / Math.sqrt(nrm); for (let j = 0; j < n; j++) { re[j] *= f; im[j] *= f; } }
  S.t = 0; S.finished = false;
}
function norm() {
  let s = 0;
  for (let j = 0; j < S.N; j++) s += S.re[j] * S.re[j] + S.im[j] * S.im[j];
  return s * S.dx;
}
function meanX() {
  let s = 0;
  for (let j = 0; j < S.N; j++) s += S.x[j] * (S.re[j] * S.re[j] + S.im[j] * S.im[j]);
  return s * S.dx;
}
function meanE() {
  // <H> = ∫ (1/2 |ψ'|² + V |ψ|²) dx  (integration by parts), derivative by central differences
  const n = S.N, dx = S.dx, re = S.re, im = S.im;
  let s = 0;
  for (let j = 1; j < n - 1; j++) {
    const dr = (re[j + 1] - re[j - 1]) / (2 * dx), di = (im[j + 1] - im[j - 1]) / (2 * dx);
    s += 0.5 * (dr * dr + di * di) + S.V[j] * (re[j] * re[j] + im[j] * im[j]);
  }
  return s * dx;
}
function splitProbs() {
  // barrier: left of -bw/2 reflected region, right of bw/2 transmitted; step: left of 0 / right of 0
  const n = S.N;
  let L = 0, R = 0, M = 0;
  const a = S.mode === "barrier" ? -S.bw / 2 : 0, b = S.mode === "barrier" ? S.bw / 2 : 0;
  for (let j = 0; j < n; j++) {
    const p = (S.re[j] * S.re[j] + S.im[j] * S.im[j]) * S.dx;
    if (S.x[j] < a) L += p; else if (S.x[j] > b) R += p; else M += p;
  }
  return { left: L, right: R, mid: M };
}
function edgeProb() {
  const n = S.N; let s = 0;
  const k = Math.max(3, Math.round(n * 0.02));
  for (let j = 0; j < k; j++) { s += S.re[j] ** 2 + S.im[j] ** 2 + S.re[n - 1 - j] ** 2 + S.im[n - 1 - j] ** 2; }
  return s * S.dx;
}

/* ---------------- energy levels ---------------- */
function computeLevels() {
  if (S.mode === "well" || S.mode === "ho") {
    const arr = [];
    const start = nMin();
    for (let n = start; n < start + 8; n++) arr.push({ n, E: eigenEnergy(n) });
    S.levels = arr;
  } else S.levels = null;
}

/* ---------------- drawing ---------------- */
const canvas = $("sq-canvas"), levCanvas = $("sq-levels");
let CW = 600, CH = 360;
function fitCanvas(c, w, h) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const ctx = c.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
function layout() {
  const box = canvas.parentElement.getBoundingClientRect().width - 16;
  CW = Math.max(240, box);
  CH = Math.round(Math.max(240, Math.min(CW * 0.62, 440)));
  canvas.style.width = CW + "px"; canvas.style.height = CH + "px";
  if (!$("sq-levels-box").hidden) {
    const lb = levCanvas.parentElement.getBoundingClientRect().width - 16;
    levCanvas.style.width = lb + "px";
    levCanvas.style.height = (window.innerWidth >= 860 ? CH : 220) + "px";
  }
}
function phaseColor(ph, alpha) {
  const h = ((ph + Math.PI) / (2 * Math.PI)) * 360;
  return "hsla(" + h.toFixed(0) + ",85%,60%," + alpha + ")";
}
function draw() {
  const ctx = fitCanvas(canvas, CW, CH);
  const w = CW, h = CH;
  ctx.fillStyle = TC("--canvas-bg", "#0d1528"); ctx.fillRect(0, 0, w, h);
  const M = MODES[S.mode];
  const fs = w < 420 ? 11 : 12;
  const m = { l: 40, r: 12, t: 12, b: 30 };
  const pw = w - m.l - m.r, ph = h - m.t - m.b;
  const X = (x) => m.l + (x - M.xmin) / (M.xmax - M.xmin) * pw;

  // vertical scale for |ψ|²
  const n = S.N;
  let pmax = 0;
  for (let j = 0; j < n; j++) pmax = Math.max(pmax, S.re[j] ** 2 + S.im[j] ** 2);
  // stable scale based on initial peak: use max of current and a floor
  const densTop = Math.max(pmax * 1.25, 0.05);
  const Yp = (p) => m.t + ph - (p / densTop) * ph * 0.92;

  // potential shading: scale V so that max displayed V maps to ~60% of height
  let vmax = 0;
  for (let j = 0; j < n; j++) vmax = Math.max(vmax, S.V[j]);
  const showV = S.mode !== "free" && S.mode !== "well";
  if (S.mode === "well") {
    // walls
    ctx.fillStyle = "rgba(142,163,204,0.35)";
    ctx.fillRect(m.l - 6, m.t, 6, ph); ctx.fillRect(m.l + pw, m.t, 6, ph);
  }
  if (showV && vmax > 0) {
    const vTop = Math.max(vmax, 1) * 1.6;
    const Yv = (v) => m.t + ph - (v / vTop) * ph;
    ctx.beginPath();
    ctx.moveTo(X(S.x[0]), m.t + ph);
    for (let j = 0; j < n; j++) ctx.lineTo(X(S.x[j]), Yv(Math.min(S.V[j], vTop)));
    ctx.lineTo(X(S.x[n - 1]), m.t + ph);
    ctx.closePath();
    ctx.fillStyle = "rgba(167,139,250,0.22)"; ctx.fill();
    ctx.strokeStyle = "rgba(167,139,250,0.9)"; ctx.lineWidth = 1.5; ctx.stroke();
    if (S.mode === "barrier" || S.mode === "step") {
      ctx.fillStyle = TS("#c4b5fd"); ctx.font = fs + "px system-ui, sans-serif";
      ctx.textAlign = "left"; ctx.textBaseline = "bottom";
      const lx = S.mode === "barrier" ? X(0) + 6 : X(0) + 8;
      ctx.fillText("V₀ = " + S.V0.toFixed(2), lx, Yv(S.V0) - 3);
    }
  }

  // axes grid
  ctx.strokeStyle = TC("--canvas-grid", "#22304f"); ctx.lineWidth = 1;
  ctx.fillStyle = TC("--canvas-text", "#a3b1cc"); ctx.font = fs + "px system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  const span = M.xmax - M.xmin;
  const tick = niceStep(span / (w < 420 ? 5 : 9));
  for (let xv = Math.ceil(M.xmin / tick) * tick; xv <= M.xmax + 1e-9; xv += tick) {
    const px = X(xv);
    ctx.beginPath(); ctx.moveTo(px, m.t); ctx.lineTo(px, m.t + ph); ctx.stroke();
    ctx.fillText(String(+xv.toFixed(2)), px, m.t + ph + 5);
  }
  ctx.fillText("x", m.l + pw - 6, m.t + ph + 5 - 0);
  ctx.strokeStyle = TC("--canvas-axis", "#3a4c78");
  ctx.strokeRect(m.l + 0.5, m.t + 0.5, pw, ph);

  // |ψ|² filled, optionally phase coloured in segments
  ctx.beginPath();
  ctx.moveTo(X(S.x[0]), m.t + ph);
  for (let j = 0; j < n; j++) ctx.lineTo(X(S.x[j]), Yp(S.re[j] ** 2 + S.im[j] ** 2));
  ctx.lineTo(X(S.x[n - 1]), m.t + ph);
  ctx.closePath();
  ctx.fillStyle = "rgba(79,209,197,0.35)"; ctx.fill();

  if (S.showPhase) {
    // coloured segments along the curve
    ctx.lineWidth = 2.4;
    for (let j = 1; j < n; j++) {
      const p0 = S.re[j - 1] ** 2 + S.im[j - 1] ** 2, p1 = S.re[j] ** 2 + S.im[j] ** 2;
      if (p0 + p1 < pmax * 1e-3) continue;
      const phs = Math.atan2(S.im[j], S.re[j]);
      ctx.strokeStyle = phaseColor(phs, 1);
      ctx.beginPath(); ctx.moveTo(X(S.x[j - 1]), Yp(p0)); ctx.lineTo(X(S.x[j]), Yp(p1)); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = TS("#4fd1c5"); ctx.lineWidth = 2; ctx.stroke();
  }

  // Re / Im parts: scale so max |ψ| maps to same height as density top
  if (S.showRe || S.showIm) {
    let amax = 0;
    for (let j = 0; j < n; j++) amax = Math.max(amax, Math.hypot(S.re[j], S.im[j]));
    const mid = m.t + ph * 0.55;
    const amp = ph * 0.42 / Math.max(amax, 1e-9);
    ctx.strokeStyle = "rgba(163,177,204,0.35)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(m.l, mid); ctx.lineTo(m.l + pw, mid); ctx.stroke();
    const plot = (arr, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath();
      for (let j = 0; j < n; j++) { const px = X(S.x[j]), py = mid - arr[j] * amp; if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.stroke();
    };
    if (S.showRe) plot(S.re, TS("#f6c453"));
    if (S.showIm) plot(S.im, TS("#f472b6"));
  }

  // y label
  ctx.save();
  ctx.translate(12, m.t + ph / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = TC("--canvas-text", "#a3b1cc"); ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("|ψ|²", 0, 0);
  ctx.restore();

  drawLevels();
}
function niceStep(x) {
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(x, 1e-9))));
  const n = x / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
}
function drawLevels() {
  if (!S.levels || $("sq-levels-box").hidden) return;
  const rect = levCanvas.getBoundingClientRect();
  const w = rect.width, h = rect.height;
  if (!w) return;
  const ctx = fitCanvas(levCanvas, w, h);
  ctx.fillStyle = TC("--canvas-bg", "#0d1528"); ctx.fillRect(0, 0, w, h);
  const lv = S.levels;
  const Emax = lv[lv.length - 1].E * 1.12;
  const top = 14, bot = h - 22;
  const Y = (E) => bot - (E / Emax) * (bot - top);
  const fs = 11;
  ctx.font = fs + "px system-ui, sans-serif";
  const active = [];
  const useEigen = S.init !== "gauss";
  if (useEigen) { active.push(S.n1); if (S.init === "super") active.push(S.n2); }
  // decide which labels fit without overlapping (active levels first)
  const order = lv.map((l, i) => i).sort((a, b) => (active.includes(lv[b].n) ? 1 : 0) - (active.includes(lv[a].n) ? 1 : 0));
  const labelY = [];
  const show = new Array(lv.length).fill(false);
  for (const i of order) {
    const y = Y(lv[i].E);
    if (labelY.every(yy => Math.abs(yy - y) >= 13)) { show[i] = true; labelY.push(y); }
  }
  for (let i = 0; i < lv.length; i++) {
    const l = lv[i];
    const y = Y(l.E);
    const on = active.includes(l.n);
    ctx.strokeStyle = on ? TS("#4fd1c5") : TC("--canvas-line", "#6b7ea8"); ctx.lineWidth = on ? 3 : 1.6;
    ctx.beginPath(); ctx.moveTo(34, y); ctx.lineTo(w - 52, y); ctx.stroke();
    if (!show[i]) continue;
    ctx.fillStyle = on ? TS("#4fd1c5") : TC("--canvas-text", "#a3b1cc");
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.fillText("n=" + l.n, 30, y);
    ctx.textAlign = "left";
    ctx.fillText(l.E.toFixed(2), w - 48, y);
  }
  const E = meanE();
  if (E <= Emax) {
    const y = Y(E);
    ctx.strokeStyle = TS("#f6c453"); ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(w - 6, y); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = TC("--canvas-text", "#a3b1cc"); ctx.textAlign = "center"; ctx.textBaseline = "bottom";
  ctx.fillText("E", w / 2, h - 4);
}

/* ---------------- UI ---------------- */
function fmt(x, d) { return isFinite(x) ? x.toFixed(d) : "–"; }
function updateUI() {
  $("sq-time").textContent = S.t.toFixed(2);
  $("sq-norm").textContent = norm().toFixed(4);
  $("sq-x").textContent = fmt(meanX(), 3);
  $("sq-e").textContent = fmt(meanE(), 3);
  const barrierLike = S.mode === "barrier" || S.mode === "step";
  $("sq-tr-box").hidden = !barrierLike; $("sq-rf-box").hidden = !barrierLike;
  let extra = "";
  if (barrierLike) {
    const p = splitProbs();
    $("sq-trans").textContent = p.right.toFixed(4);
    $("sq-refl").textContent = p.left.toFixed(4);
    const E = S.k0 * S.k0 / 2;
    if (S.init === "gauss") {
      extra = "Packet energy k₀²/2 ≈ " + E.toFixed(2) + (E < S.V0 ? " < V₀: classically forbidden to pass." : " > V₀: classically allowed to pass.");
      if (S.mode === "barrier" && E > 0) extra += " Plane-wave transmission at E = k₀²/2: T = " + barrierT(E).toFixed(3) + ".";
    }
    if (p.mid > 0.001) extra += " Inside barrier/step region: " + p.mid.toFixed(4) + ".";
  }
  $("sq-extra").textContent = extra;
  $("sq-play").textContent = S.running ? "❚❚ Pause" : (S.t > 0 ? "▶ Resume" : "▶ Play");
  $("sq-status").textContent = S.finished ? "The wave has reached the edge of the simulation box. Press Reset." :
    S.running ? "Running…" : (S.t > 0 ? "Paused at t = " + S.t.toFixed(2) + "." : "Press Play to start.");
}
function barrierT(E) {
  const V0 = S.V0, a = S.bw;
  if (V0 <= 0) return 1;
  if (Math.abs(E - V0) < 1e-9) return 1 / (1 + V0 * a * a / 2);
  if (E < V0) { const k = Math.sqrt(2 * (V0 - E)); return 1 / (1 + V0 * V0 * Math.sinh(k * a) ** 2 / (4 * E * (V0 - E))); }
  const k = Math.sqrt(2 * (E - V0)); return 1 / (1 + V0 * V0 * Math.sin(k * a) ** 2 / (4 * E * (E - V0)));
}
function updateLegend() {
  const parts = ['<span><i style="background:var(--plot-teal)"></i>|ψ|²</span>'];
  if (S.mode !== "free") parts.push('<span><i style="background:var(--plot-purple)"></i>V(x)</span>');
  if (S.showRe) parts.push('<span><i class="ln" style="background:var(--plot-gold)"></i>Re ψ</span>');
  if (S.showIm) parts.push('<span><i class="ln" style="background:var(--plot-pink)"></i>Im ψ</span>');
  $("sq-legend").innerHTML = parts.join("");
}

/* ---------------- loop ---------------- */
function schedule() { if (!S.raf) S.raf = requestAnimationFrame(loop); }
let lastUI = 0;
function loop(ts) {
  S.raf = 0;
  if (S.running) {
    // base: 0.05 time units per frame at speed 1, substeps of dt
    const advance = 0.05 * S.speed;
    let steps = Math.max(1, Math.round(advance / S.dt));
    steps = Math.min(steps, 60);
    for (let i = 0; i < steps; i++) cnStep();
    if (S.mode !== "well" && edgeProb() > 0.02) { S.running = false; S.finished = true; }
  }
  draw();
  if (!S.running || ts - lastUI > 100) { updateUI(); lastUI = ts; }
  if (S.running) schedule();
}

/* ---------------- controls & settings ---------------- */
function sliderMap(v, a, b) { return a + (b - a) * v / 100; }
function syncControlsFromState() {
  const M = MODES[S.mode];
  // x0 slider maps across central part of domain
  const lo = M.xmin + 0.08 * (M.xmax - M.xmin), hi = M.xmax - 0.08 * (M.xmax - M.xmin);
  $("sq-x0").value = String(Math.round((S.x0 - lo) / (hi - lo) * 100));
  $("sq-x0-out").textContent = S.x0.toFixed(2);
  const sLo = S.mode === "well" ? 0.2 : 0.3, sHi = S.mode === "well" ? 2 : (S.mode === "ho" || S.mode === "double" ? 3 : 4);
  $("sq-sigma").value = String(Math.round((S.sigma - sLo) / (sHi - sLo) * 100));
  $("sq-sigma-out").textContent = S.sigma.toFixed(2);
  $("sq-k0").value = String(Math.round(S.k0 / 8 * 100));
  $("sq-k0-out").textContent = S.k0.toFixed(2);
  $("sq-v0-out").textContent = S.V0.toFixed(2);
  $("sq-bw-out").textContent = S.bw.toFixed(2);
  const nm = nMin();
  for (const id of ["sq-n1", "sq-n2"]) { $(id).min = nm; $(id).max = nm + 6; }
  $("sq-n1").value = S.n1; $("sq-n1-out").textContent = S.n1;
  $("sq-n2").value = S.n2; $("sq-n2-out").textContent = S.n2;
}
function readX0() {
  const M = MODES[S.mode];
  const lo = M.xmin + 0.08 * (M.xmax - M.xmin), hi = M.xmax - 0.08 * (M.xmax - M.xmin);
  return sliderMap(+$("sq-x0").value, lo, hi);
}
function readSigma() {
  const sLo = S.mode === "well" ? 0.2 : 0.3, sHi = S.mode === "well" ? 2 : (S.mode === "ho" || S.mode === "double" ? 3 : 4);
  return sliderMap(+$("sq-sigma").value, sLo, sHi);
}

function updateOptionVisibility() {
  const eigAllowed = S.mode === "well" || S.mode === "ho";
  const initSel = $("sq-init");
  for (const o of initSel.options) if (o.value !== "gauss") o.disabled = !eigAllowed;
  if (!eigAllowed && S.init !== "gauss") { S.init = "gauss"; initSel.value = "gauss"; }
  const g = S.init === "gauss";
  $("sq-gauss-opts").hidden = !g;
  $("sq-eigen-opts").hidden = g;
  $("sq-n2-box").hidden = S.init !== "super";
  const hasV0 = S.mode === "barrier" || S.mode === "step";
  $("sq-v0-box").hidden = !hasV0;
  $("sq-bw-box").hidden = S.mode !== "barrier";
  $("sq-nopot").hidden = hasV0;
  $("sq-pot-title").hidden = false;
  const lv = eigAllowed;
  $("sq-levels-box").hidden = !lv;
  canvas.parentElement.parentElement.classList.toggle("with-levels", lv);
}
function rebuild(resetRun) {
  S.running = false;
  buildPotential();
  initState();
  layout();
  updateLegend();
  updateUI();
  schedule();
}
function setMode(mode) {
  S.mode = mode;
  const M = MODES[mode];
  S.x0 = M.x0; S.sigma = M.sigma; S.k0 = M.k0;
  S.n1 = nMin(); S.n2 = nMin() + 1;
  setupGrid();
  updateOptionVisibility();
  syncControlsFromState();
  rebuild();
}

$("sq-mode").addEventListener("change", (e) => setMode(e.target.value));
$("sq-init").addEventListener("change", (e) => { S.init = e.target.value; updateOptionVisibility(); rebuild(); });
$("sq-play").addEventListener("click", () => {
  if (S.finished) { initState(); S.finished = false; }
  S.running = !S.running; updateUI(); schedule();
});
$("sq-reset").addEventListener("click", () => { S.running = false; initState(); updateUI(); schedule(); });
function onSpeed() {
  const v = +$("sq-speed").value;
  S.speed = 0.2 * Math.pow(25, v / 100); // 0.2× .. 5×
  $("sq-speed-out").textContent = S.speed.toFixed(S.speed < 1 ? 2 : 1) + "×";
}
$("sq-speed").addEventListener("input", onSpeed);

$("sq-x0").addEventListener("input", () => { S.x0 = readX0(); $("sq-x0-out").textContent = S.x0.toFixed(2); S.running = false; initState(); updateUI(); schedule(); });
$("sq-sigma").addEventListener("input", () => { S.sigma = readSigma(); $("sq-sigma-out").textContent = S.sigma.toFixed(2); S.running = false; initState(); updateUI(); schedule(); });
$("sq-k0").addEventListener("input", () => { S.k0 = (+$("sq-k0").value) / 100 * 8; $("sq-k0-out").textContent = S.k0.toFixed(2); S.running = false; initState(); updateUI(); schedule(); });
$("sq-n1").addEventListener("input", () => { S.n1 = +$("sq-n1").value; $("sq-n1-out").textContent = S.n1; S.running = false; initState(); updateUI(); schedule(); });
$("sq-n2").addEventListener("input", () => { S.n2 = +$("sq-n2").value; $("sq-n2-out").textContent = S.n2; S.running = false; initState(); updateUI(); schedule(); });
$("sq-v0").addEventListener("input", () => { S.V0 = sliderMap(+$("sq-v0").value, 0, 10); $("sq-v0-out").textContent = S.V0.toFixed(2); rebuild(); });
$("sq-bw").addEventListener("input", () => { S.bw = sliderMap(+$("sq-bw").value, 0.2, 2.5); $("sq-bw-out").textContent = S.bw.toFixed(2); rebuild(); });
for (const [id, key] of [["sq-show-re", "showRe"], ["sq-show-im", "showIm"], ["sq-show-phase", "showPhase"]]) {
  $(id).addEventListener("change", (e) => { S[key] = e.target.checked; updateLegend(); schedule(); });
}
document.addEventListener("visibilitychange", () => { if (document.hidden && S.running) { S.running = false; updateUI(); } });
let rsz = 0;
window.addEventListener("resize", () => { clearTimeout(rsz); rsz = setTimeout(() => { layout(); schedule(); }, 120); });

// initial V0/bw from slider defaults
S.V0 = sliderMap(+$("sq-v0").value, 0, 10);
S.bw = sliderMap(+$("sq-bw").value, 0.2, 2.5);
onSpeed();
setMode("barrier");

window.__sq = { S, norm, meanX, meanE, splitProbs, barrierT, eigenEnergy };
})();
