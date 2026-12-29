/* Monte Carlo simulation: pi estimation and hit-or-miss integration. */
(function () {
"use strict";
const TC = (n, f) => (window.CSLTheme ? window.CSLTheme.color(n, f) : f);
const TS = (c) => (window.CSLTheme && CSLTheme.series) ? CSLTheme.series(c) : c;

/* ---------- utilities ---------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const fmtInt = (n) => n.toLocaleString("en-US");
function fmt(x, d) { return (x === null || !isFinite(x)) ? "–" : x.toFixed(d); }
function fmtSci(x) {
  if (x === null || !isFinite(x)) return "–";
  if (x === 0) return "0";
  if (x >= 0.001 && x < 1000) return x.toFixed(4);
  return x.toExponential(2);
}
const $ = (id) => document.getElementById(id);

/* speed slider 0..100 -> 1..5000 points per frame (logarithmic) */
function sliderToSpeed(v) { return Math.max(1, Math.round(Math.pow(10, (v / 100) * Math.log10(5000)))); }

/* Canvas helper with devicePixelRatio handling (capped at 2) */
function fitCanvas(canvas, cssW, cssH) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(cssW * dpr)), h = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: cssW, h: cssH, dpr };
}

/* =====================================================================
   Generic Monte Carlo runner.
   spec provides: geometry/drawing callbacks and estimator callbacks.
   ===================================================================== */
function createSim(cfg) {
  const S = {
    n: 0, hits: 0, cap: 100000, running: false, speed: 20,
    seedText: "", rng: Math.random,
    hist: [],            // {n, est}
    maxStore: 1000000,
    xs: null, ys: null, inside: null, stored: 0,
    dirty: true, plotDirty: true, raf: 0, lastUI: 0,
    finished: false
  };

  function alloc(cap) {
    const m = Math.min(cap, S.maxStore);
    if (!S.xs || S.xs.length < m) {
      const ox = S.xs, oy = S.ys, oi = S.inside;
      S.xs = new Float32Array(m); S.ys = new Float32Array(m); S.inside = new Uint8Array(m);
      if (ox) { S.xs.set(ox.subarray(0, S.stored)); S.ys.set(oy.subarray(0, S.stored)); S.inside.set(oi.subarray(0, S.stored)); }
    }
  }

  function setSeed(text) {
    S.seedText = (text || "").trim();
    S.rng = S.seedText === "" ? Math.random : mulberry32(hashSeed(S.seedText));
  }

  function reset(keepSeed) {
    S.running = false;
    S.n = 0; S.hits = 0; S.stored = 0; S.hist = []; S.finished = false;
    if (keepSeed !== false) setSeed(S.seedText);
    alloc(S.cap);
    cfg.clearPoints();
    S.dirty = true; S.plotDirty = true;
    updateUI(true);
    schedule();
  }

  function record() {
    if (S.n === 0) return;
    const last = S.hist[S.hist.length - 1];
    // keep history compact: record when n grows by >= 0.4% (log-friendly) or always for small n
    if (last && S.n > 300 && S.n < last.n * 1.004 && S.n !== S.cap) return;
    const est = cfg.estimate(S.n, S.hits);
    if (last && last.n === S.n) { last.est = est; return; }
    S.hist.push({ n: S.n, est });
  }

  function addPoints(k) {
    k = Math.min(k, S.cap - S.n);
    if (k <= 0) return 0;
    const rng = S.rng;
    const batch = cfg.beginBatch();
    for (let i = 0; i < k; i++) {
      const p = cfg.sample(rng); // returns {x, y, hit} in data coords, plus draw coords
      S.n++;
      if (p.hit) S.hits++;
      if (S.stored < S.xs.length) { S.xs[S.stored] = p.x; S.ys[S.stored] = p.y; S.inside[S.stored] = p.hit ? 1 : 0; S.stored++; }
      cfg.drawPoint(batch, p);
      record();
    }
    cfg.endBatch(batch);
    S.dirty = true;
    if (S.n >= S.cap) { S.running = false; S.finished = true; record(); }
    S.plotDirty = true;
    return k;
  }

  function frame(ts) {
    S.raf = 0;
    if (S.running) {
      addPoints(S.speed);
    }
    if (S.dirty) { cfg.redrawAll(S); S.dirty = false; }
    if (S.plotDirty) { cfg.drawPlot(S); S.plotDirty = false; }
    // throttle DOM updates to ~10/s while running, always when stopped
    if (!S.running || ts - S.lastUI > 100) { updateUI(); S.lastUI = ts; }
    if (S.running) schedule();
  }
  function schedule() { if (!S.raf) S.raf = requestAnimationFrame(frame); }

  function updateUI(force) { cfg.updateUI(S); }

  /* controls */
  const c = cfg.controls;
  c.start.addEventListener("click", () => {
    if (S.running) { S.running = false; }
    else {
      if (S.n >= S.cap) reset();
      S.running = true;
    }
    updateUI(); schedule();
  });
  c.step1.addEventListener("click", () => { S.running = false; addPoints(1); updateUI(); schedule(); });
  c.step100.addEventListener("click", () => { S.running = false; addPoints(100); updateUI(); schedule(); });
  c.reset.addEventListener("click", () => reset());
  function onSpeed() {
    S.speed = sliderToSpeed(+c.speed.value);
    c.speedOut.textContent = fmtInt(S.speed) + (S.speed === 1 ? " point/frame" : " points/frame");
  }
  c.speed.addEventListener("input", onSpeed);
  c.cap.addEventListener("change", () => {
    S.cap = +c.cap.value;
    alloc(S.cap);
    if (S.n >= S.cap) { S.running = false; S.finished = true; }
    else S.finished = false;
    S.plotDirty = true; updateUI(); schedule();
  });
  c.applySeed.addEventListener("click", () => { setSeed(c.seed.value); reset(false); });
  c.seed.addEventListener("keydown", (e) => { if (e.key === "Enter") { setSeed(c.seed.value); reset(false); } });

  document.addEventListener("visibilitychange", () => { if (document.hidden && S.running) { S.running = false; updateUI(); } });

  S.cap = +c.cap.value;
  onSpeed();
  alloc(S.cap);

  return {
    S, reset, schedule, setSeed,
    markDirty() { S.dirty = true; S.plotDirty = true; schedule(); },
    pause() { S.running = false; updateUI(); },
    updateUI
  };
}

/* =====================================================================
   Convergence plot (shared)
   ===================================================================== */
function drawConvergence(canvas, opts) {
  // opts: hist, n, cap, target, sigmaTrue(n) -> sd of estimator at n, yMin, yMax, yLabel, fmtY
  const rect = canvas.getBoundingClientRect();
  const { ctx, w, h } = fitCanvas(canvas, rect.width, rect.height);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = TC("--canvas-bg", "#0d1528"); ctx.fillRect(0, 0, w, h);

  const fs = w < 380 ? 11 : 12;
  const m = { l: 46, r: 12, t: 12, b: 34 };
  const pw = w - m.l - m.r, ph = h - m.t - m.b;
  const nMin = 1, nMax = Math.max(10, opts.cap);
  const lx0 = Math.log10(nMin), lx1 = Math.log10(nMax);
  const X = (n) => m.l + ((Math.log10(Math.max(n, nMin)) - lx0) / (lx1 - lx0)) * pw;
  const yMin = opts.yMin, yMax = opts.yMax;
  const Y = (v) => m.t + (1 - (v - yMin) / (yMax - yMin)) * ph;

  // grid & ticks: x (log)
  ctx.font = fs + "px system-ui, sans-serif";
  ctx.lineWidth = 1;
  ctx.strokeStyle = TC("--canvas-grid", "#22304f"); ctx.fillStyle = TC("--canvas-text", "#a3b1cc");
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  const maxPow = Math.ceil(lx1);
  const decades = maxPow - 0;
  const labelEvery = (pw / Math.max(1, decades) < 34) ? 2 : 1;
  for (let e = 0; e <= maxPow; e++) {
    const x = X(Math.pow(10, e));
    ctx.beginPath(); ctx.moveTo(x, m.t); ctx.lineTo(x, m.t + ph); ctx.stroke();
    if (e % labelEvery === 0) {
      const lab = e <= 3 ? String(Math.pow(10, e)) : (e === 6 ? "10⁶" : "10" + sup(e));
      ctx.fillText(lab, x, m.t + ph + 5);
    }
  }
  // y ticks
  ctx.textAlign = "right"; ctx.textBaseline = "middle";
  const ticks = niceTicks(yMin, yMax, 5);
  for (const t of ticks) {
    const y = Y(t);
    ctx.beginPath(); ctx.moveTo(m.l, y); ctx.lineTo(m.l + pw, y); ctx.stroke();
    ctx.fillText(opts.fmtY(t), m.l - 6, y);
  }
  // axis titles
  ctx.textAlign = "center"; ctx.textBaseline = "bottom";
  ctx.fillText("N (log scale)", m.l + pw / 2, h - 1);

  ctx.save();
  ctx.beginPath(); ctx.rect(m.l, m.t, pw, ph); ctx.clip();

  // ±2σ band around the true value
  const steps = Math.max(60, Math.floor(pw));
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const ln = lx0 + (i / steps) * (lx1 - lx0);
    const n = Math.pow(10, ln);
    const v = opts.target + 2 * opts.sigmaTrue(n);
    if (i === 0) ctx.moveTo(X(n), Y(v)); else ctx.lineTo(X(n), Y(v));
  }
  for (let i = steps; i >= 0; i--) {
    const ln = lx0 + (i / steps) * (lx1 - lx0);
    const n = Math.pow(10, ln);
    const v = opts.target - 2 * opts.sigmaTrue(n);
    ctx.lineTo(X(n), Y(v));
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(246,196,83,0.20)"; ctx.fill();

  // true value line
  ctx.strokeStyle = TS("#f6c453"); ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
  ctx.beginPath(); ctx.moveTo(m.l, Y(opts.target)); ctx.lineTo(m.l + pw, Y(opts.target)); ctx.stroke();
  ctx.setLineDash([]);

  // estimate history
  const hist = opts.hist;
  if (hist.length) {
    ctx.strokeStyle = TS("#4fd1c5"); ctx.lineWidth = 1.8; ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = 0; i < hist.length; i++) {
      const x = X(hist[i].n), y = Y(hist[i].est);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    const lastP = hist[hist.length - 1];
    ctx.fillStyle = TS("#4fd1c5");
    ctx.beginPath(); ctx.arc(X(lastP.n), Y(lastP.est), 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // border
  ctx.strokeStyle = TC("--canvas-axis", "#3a4c78"); ctx.lineWidth = 1;
  ctx.strokeRect(m.l + 0.5, m.t + 0.5, pw, ph);

  if (!hist.length) {
    ctx.fillStyle = TC("--canvas-text", "#a3b1cc"); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = (fs + 1) + "px system-ui, sans-serif";
    ctx.fillText("Press Start to see convergence", m.l + pw / 2, m.t + ph * 0.18);
  }
}
function sup(e) { return String(e).split("").map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join(""); }
function niceTicks(a, b, count) {
  const span = b - a;
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const out = [];
  for (let t = Math.ceil(a / step) * step; t <= b + 1e-12; t += step) out.push(Math.abs(t) < 1e-12 ? 0 : t);
  return out;
}

/* =====================================================================
   MODE 1: estimating pi
   ===================================================================== */
const PI = Math.PI;
const piCanvas = $("pi-canvas"), piPlot = $("pi-plot");
let piLayer = null, piGeom = null;

function piLayout() {
  const box = piCanvas.parentElement.getBoundingClientRect().width - 16;
  const size = Math.max(200, Math.min(box, 520));
  piCanvas.style.width = size + "px";
  piCanvas.style.height = size + "px";
  piCanvas.style.margin = "0 auto";
  const pad = Math.max(22, size * 0.07);
  piGeom = { size, pad, side: size - pad - pad * 0.45 };
  // plot: match height on wide screens, else a comfy height
  const pbox = piPlot.parentElement.getBoundingClientRect().width - 16;
  piPlot.style.width = pbox + "px";
  piPlot.style.height = (window.innerWidth >= 860 ? size : Math.max(230, Math.min(pbox * 0.75, 340))) + "px";
}
function piToPx(x, y) { const g = piGeom; return [g.pad + x * g.side, g.pad * 0.45 + (1 - y) * g.side]; }

function piBuildLayer() {
  const g = piGeom;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  piLayer = document.createElement("canvas");
  piLayer.width = Math.round(g.size * dpr); piLayer.height = Math.round(g.size * dpr);
  const c = piLayer.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  piDrawBackground(c);
  piLayer.dpr = dpr;
}
function piDrawBackground(c) {
  const g = piGeom;
  c.fillStyle = TC("--canvas-bg", "#0d1528"); c.fillRect(0, 0, g.size, g.size);
  const [x0, y1] = piToPx(0, 0), [x1, y0] = piToPx(1, 1);
  // quarter disk shading
  c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0, y0);
  c.arc(x0, y1, g.side, -Math.PI / 2, 0, false); c.closePath();
  c.fillStyle = "rgba(52,211,153,0.07)"; c.fill();
}
function piDrawAxes(c) {
  const g = piGeom;
  const [x0, y1] = piToPx(0, 0), [x1, y0] = piToPx(1, 1);
  c.lineWidth = 2; c.strokeStyle = TS("#f6c453");
  c.beginPath(); c.arc(x0, y1, g.side, -Math.PI / 2, 0, false); c.stroke();
  c.lineWidth = 1.5; c.strokeStyle = TC("--canvas-line", "#8ea3cc");
  c.strokeRect(x0, y0, g.side, g.side);
  c.fillStyle = TC("--canvas-text", "#a3b1cc"); c.font = "12px system-ui, sans-serif";
  c.textAlign = "center"; c.textBaseline = "top";
  c.fillText("0", x0, y1 + 5); c.fillText("1", x1, y1 + 5);
  c.textAlign = "right"; c.textBaseline = "middle";
  c.fillText("1", x0 - 5, y0);
  c.fillStyle = TS("#f6c453"); c.textAlign = "left"; c.textBaseline = "top";
  c.fillText("x² + y² = 1", x0 + g.side * 0.42, y0 + g.side * 0.40);
}

const piSim = createSim({
  controls: { start: $("pi-start"), step1: $("pi-step1"), step100: $("pi-step100"), reset: $("pi-reset"),
    speed: $("pi-speed"), speedOut: $("pi-speed-out"), cap: $("pi-cap"), seed: $("pi-seed"), applySeed: $("pi-apply-seed") },
  estimate: (n, h) => 4 * h / n,
  clearPoints() { if (piLayer) { const c = piLayer.getContext("2d"); c.setTransform(piLayer.dpr, 0, 0, piLayer.dpr, 0, 0); piDrawBackground(c); } },
  beginBatch() { const c = piLayer.getContext("2d"); c.setTransform(piLayer.dpr, 0, 0, piLayer.dpr, 0, 0); return c; },
  sample(rng) { const x = rng(), y = rng(); return { x, y, hit: x * x + y * y <= 1 }; },
  drawPoint(c, p) { piDot(c, p.x, p.y, p.hit, piSim ? piSim.S.n : 0); },
  endBatch() {},
  redrawAll(S) { piRender(S); },
  drawPlot(S) {
    const pTrue = PI / 4;
    drawConvergence(piPlot, {
      hist: S.hist, n: S.n, cap: S.cap, target: PI,
      sigmaTrue: (n) => 4 * Math.sqrt(pTrue * (1 - pTrue) / n),
      yMin: 0, yMax: 4.2, fmtY: (t) => t.toFixed(1)
    });
  },
  updateUI(S) {
    $("pi-n").textContent = fmtInt(S.n);
    $("pi-h").textContent = fmtInt(S.hits);
    const est = S.n ? 4 * S.hits / S.n : null;
    $("pi-est").textContent = fmt(est, 5);
    $("pi-err").textContent = est === null ? "–" : fmtSci(Math.abs(est - PI));
    let se = null;
    if (S.n > 0) { const p = S.hits / S.n; se = 4 * Math.sqrt(p * (1 - p) / S.n); }
    $("pi-se").textContent = se === null ? "–" : fmtSci(se);
    $("pi-ci").textContent = se === null ? "95% confidence interval: –" :
      "95% confidence interval: [" + (est - 1.96 * se).toFixed(4) + ", " + (est + 1.96 * se).toFixed(4) + "]" +
      (PI >= est - 1.96 * se && PI <= est + 1.96 * se ? "  ✓ contains π" : "  (does not contain π)");
    const b = $("pi-start");
    b.textContent = S.running ? "❚❚ Pause" : (S.n >= S.cap ? "↻ Run again" : (S.n ? "▶ Resume" : "▶ Start"));
    const full = S.n >= S.cap;
    $("pi-step1").disabled = full; $("pi-step100").disabled = full;
    $("pi-status").textContent = S.running ? "Running… " + fmtInt(S.n) + " of " + fmtInt(S.cap) + " points." :
      full ? "Reached the maximum N = " + fmtInt(S.cap) + ". Reset or raise the maximum to continue." :
      S.n ? "Paused at N = " + fmtInt(S.n) + "." : "Press Start to begin." + (S.seedText ? " Seed: " + S.seedText + "." : "");
  }
});

function piDotSize() {
  const n = piSim.S.cap;
  const base = piGeom.side / 180;
  return Math.max(0.7, Math.min(3.2, base * (n <= 1000 ? 2.2 : n <= 10000 ? 1.5 : n <= 100000 ? 1.0 : 0.7)));
}
function piDot(c, x, y, hit, n) {
  const [px, py] = piToPx(x, y);
  const r = piDotSize();
  c.fillStyle = hit ? TS("#34d399") : TS("#f87171");
  if (r <= 1.1) c.fillRect(px - r, py - r, 2 * r, 2 * r);
  else { c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill(); }
}
function piRender(S) {
  if (!piLayer) piBuildLayer();
  const { ctx } = fitCanvas(piCanvas, piGeom.size, piGeom.size);
  ctx.drawImage(piLayer, 0, 0, piGeom.size, piGeom.size);
  piDrawAxes(ctx);
}
function piRebuildLayerFromStore(S) {
  piBuildLayer();
  const c = piLayer.getContext("2d");
  for (let i = 0; i < S.stored; i++) piDot(c, S.xs[i], S.ys[i], S.inside[i] === 1, i);
}

/* =====================================================================
   MODE 2: hit-or-miss integration
   ===================================================================== */
const FUNCS = {
  sin:   { label: "sin(x)", f: Math.sin, F: (x) => -Math.cos(x), a: 0, b: PI },
  sq:    { label: "x²", f: (x) => x * x, F: (x) => x * x * x / 3, a: 0, b: 1 },
  gauss: { label: "e^(−x²)", f: (x) => Math.exp(-x * x), F: null, a: -2, b: 2 },
  sqrt:  { label: "√x", f: Math.sqrt, F: (x) => (2 / 3) * Math.pow(Math.max(x, 0), 1.5), a: 0, b: 1 },
  atan:  { label: "4/(1+x²)", f: (x) => 4 / (1 + x * x), F: (x) => 4 * Math.atan(x), a: 0, b: 1 },
  cos2:  { label: "cos²(x)", f: (x) => Math.cos(x) ** 2, F: (x) => x / 2 + Math.sin(2 * x) / 4, a: 0, b: PI }
};
function simpson(f, a, b, n) {
  if (n % 2) n++;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return s * h / 3;
}
let fnKey = "sin", ia = 0, ib = PI, fmax = 1, M = 1, exact = 2, pHitTrue = 0.5;
function setupIntegral() {
  const F = FUNCS[fnKey];
  // max of f on [a,b] by dense sampling
  let mx = 0, mn = Infinity;
  const K = 2000;
  for (let i = 0; i <= K; i++) { const v = F.f(ia + (ib - ia) * i / K); mx = Math.max(mx, v); mn = Math.min(mn, v); }
  if (mn < -1e-12) return false;
  fmax = mx;
  M = mx > 0 ? mx * 1.05 : 1;
  exact = F.F ? F.F(ib) - F.F(ia) : simpson(F.f, ia, ib, 4000);
  const A = (ib - ia) * M;
  pHitTrue = A > 0 ? Math.min(1, Math.max(0, exact / A)) : 0;
  $("int-exact").textContent = exact.toFixed(5);
  return true;
}

const intCanvas = $("int-canvas"), intPlot = $("int-plot");
let intLayer = null, intGeom = null;
function intLayout() {
  const box = intCanvas.parentElement.getBoundingClientRect().width - 16;
  const w = Math.max(220, Math.min(box, 560));
  const h = Math.round(w * 0.72);
  intCanvas.style.width = w + "px"; intCanvas.style.height = h + "px"; intCanvas.style.margin = "0 auto";
  const padL = 40, padR = 12, padT = 12, padB = 26;
  intGeom = { w, h, padL, padR, padT, padB, pw: w - padL - padR, ph: h - padT - padB };
  const pbox = intPlot.parentElement.getBoundingClientRect().width - 16;
  intPlot.style.width = pbox + "px";
  intPlot.style.height = (window.innerWidth >= 860 ? h : Math.max(230, Math.min(pbox * 0.75, 340))) + "px";
}
function intToPx(x, y) {
  const g = intGeom;
  return [g.padL + (x - ia) / (ib - ia) * g.pw, g.padT + (1 - y / M) * g.ph];
}
function intBuildLayer() {
  const g = intGeom;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  intLayer = document.createElement("canvas");
  intLayer.width = Math.round(g.w * dpr); intLayer.height = Math.round(g.h * dpr);
  intLayer.dpr = dpr;
  const c = intLayer.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = TC("--canvas-bg", "#0d1528"); c.fillRect(0, 0, g.w, g.h);
  // shade area under curve
  const F = FUNCS[fnKey];
  c.beginPath();
  let [xa] = intToPx(ia, 0); const [, yb] = intToPx(ia, 0);
  c.moveTo(xa, yb);
  for (let i = 0; i <= 300; i++) { const x = ia + (ib - ia) * i / 300; const [px, py] = intToPx(x, Math.max(0, F.f(x))); c.lineTo(px, py); }
  c.lineTo(intToPx(ib, 0)[0], yb); c.closePath();
  c.fillStyle = "rgba(52,211,153,0.08)"; c.fill();
}
function intDrawAxes(c) {
  const g = intGeom, F = FUNCS[fnKey];
  // curve
  c.beginPath();
  for (let i = 0; i <= 300; i++) { const x = ia + (ib - ia) * i / 300; const [px, py] = intToPx(x, Math.max(0, F.f(x))); if (i === 0) c.moveTo(px, py); else c.lineTo(px, py); }
  c.strokeStyle = TS("#f6c453"); c.lineWidth = 2.2; c.stroke();
  // rectangle border
  c.strokeStyle = TC("--canvas-line", "#8ea3cc"); c.lineWidth = 1.5;
  c.strokeRect(g.padL, g.padT, g.pw, g.ph);
  // labels
  c.fillStyle = TC("--canvas-text", "#a3b1cc"); c.font = "12px system-ui, sans-serif";
  c.textAlign = "center"; c.textBaseline = "top";
  const lab = (v) => Math.abs(v - PI) < 1e-9 ? "π" : Math.abs(v + PI) < 1e-9 ? "−π" : (+v.toFixed(3)).toString();
  c.fillText("a = " + lab(ia), g.padL, g.padT + g.ph + 5);
  c.fillText("b = " + lab(ib), g.padL + g.pw, g.padT + g.ph + 5);
  c.textAlign = "right"; c.textBaseline = "middle";
  c.fillText("0", g.padL - 5, g.padT + g.ph);
  c.fillText(M.toFixed(2), g.padL - 5, g.padT + 2);
  c.fillStyle = TS("#f6c453"); c.textAlign = "left"; c.textBaseline = "top";
  c.fillText("y = " + F.label, g.padL + 8, g.padT + 6);
}
function intDotSize() {
  const n = intSim.S.cap;
  const base = intGeom.pw / 200;
  return Math.max(0.7, Math.min(3.2, base * (n <= 1000 ? 2.2 : n <= 10000 ? 1.5 : n <= 100000 ? 1.0 : 0.7)));
}
function intDot(c, x, y, hit) {
  const [px, py] = intToPx(x, y);
  const r = intDotSize();
  c.fillStyle = hit ? TS("#34d399") : TS("#f87171");
  if (r <= 1.1) c.fillRect(px - r, py - r, 2 * r, 2 * r);
  else { c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill(); }
}

const intSim = createSim({
  controls: { start: $("int-start"), step1: $("int-step1"), step100: $("int-step100"), reset: $("int-reset"),
    speed: $("int-speed"), speedOut: $("int-speed-out"), cap: $("int-cap"), seed: $("int-seed"), applySeed: $("int-apply-seed") },
  estimate: (n, h) => (ib - ia) * M * h / n,
  clearPoints() { intBuildLayer(); },
  beginBatch() { const c = intLayer.getContext("2d"); c.setTransform(intLayer.dpr, 0, 0, intLayer.dpr, 0, 0); return c; },
  sample(rng) {
    const x = ia + (ib - ia) * rng(), y = M * rng();
    return { x, y, hit: y <= FUNCS[fnKey].f(x) };
  },
  drawPoint(c, p) { intDot(c, p.x, p.y, p.hit); },
  endBatch() {},
  redrawAll(S) {
    if (!intLayer) intBuildLayer();
    const { ctx } = fitCanvas(intCanvas, intGeom.w, intGeom.h);
    ctx.drawImage(intLayer, 0, 0, intGeom.w, intGeom.h);
    intDrawAxes(ctx);
  },
  drawPlot(S) {
    const A = (ib - ia) * M;
    const top = Math.max(A, exact) * 1.05;
    drawConvergence(intPlot, {
      hist: S.hist, n: S.n, cap: S.cap, target: exact,
      sigmaTrue: (n) => A * Math.sqrt(pHitTrue * (1 - pHitTrue) / n),
      yMin: Math.min(0, exact - 0.1 * top), yMax: top,
      fmtY: (t) => Math.abs(t) >= 100 ? t.toFixed(0) : (+t.toFixed(2)).toString()
    });
  },
  updateUI(S) {
    const A = (ib - ia) * M;
    $("int-n").textContent = fmtInt(S.n);
    $("int-h").textContent = fmtInt(S.hits);
    const est = S.n ? A * S.hits / S.n : null;
    $("int-est").textContent = fmt(est, 5);
    $("int-exact").textContent = exact.toFixed(5);
    $("int-err").textContent = est === null ? "–" : fmtSci(Math.abs(est - exact));
    let se = null;
    if (S.n > 0) { const p = S.hits / S.n; se = A * Math.sqrt(p * (1 - p) / S.n); }
    $("int-se").textContent = se === null ? "–" : fmtSci(se);
    $("int-ci").textContent = se === null ? "95% confidence interval: –" :
      "95% confidence interval: [" + (est - 1.96 * se).toFixed(4) + ", " + (est + 1.96 * se).toFixed(4) + "]" +
      (exact >= est - 1.96 * se && exact <= est + 1.96 * se ? "  ✓ contains the exact value" : "  (does not contain the exact value)");
    const b = $("int-start");
    b.textContent = S.running ? "❚❚ Pause" : (S.n >= S.cap ? "↻ Run again" : (S.n ? "▶ Resume" : "▶ Start"));
    const full = S.n >= S.cap;
    $("int-step1").disabled = full; $("int-step100").disabled = full;
    $("int-status").textContent = S.running ? "Running… " + fmtInt(S.n) + " of " + fmtInt(S.cap) + " points." :
      full ? "Reached the maximum N = " + fmtInt(S.cap) + ". Reset or raise the maximum to continue." :
      S.n ? "Paused at N = " + fmtInt(S.n) + "." : "Press Start to begin." + (S.seedText ? " Seed: " + S.seedText + "." : "");
  }
});
function intRebuildLayerFromStore(S) {
  intBuildLayer();
  const c = intLayer.getContext("2d");
  for (let i = 0; i < S.stored; i++) intDot(c, S.xs[i], S.ys[i], S.inside[i] === 1);
}

/* function / interval changes */
function applyIntegralSettings() {
  const a = parseFloat($("int-a").value), b = parseFloat($("int-b").value);
  const st = $("int-status");
  if (!isFinite(a) || !isFinite(b) || !(b > a) || Math.abs(b - a) > 1e6 || Math.abs(a) > 1e6) {
    st.textContent = "Please enter numbers with b > a.";
    $("int-a").value = ia; $("int-b").value = ib; return;
  }
  const pa = ia, pb = ib;
  ia = a; ib = b;
  if (!setupIntegral()) {
    ia = pa; ib = pb; setupIntegral();
    $("int-a").value = ia; $("int-b").value = ib;
    st.textContent = "f(x) is negative somewhere on that interval; hit-or-miss needs f(x) ≥ 0. Previous interval kept.";
    return;
  }
  intSim.reset();
  intRebuildLayerFromStore(intSim.S);
  intSim.markDirty();
}
$("int-fn").addEventListener("change", () => {
  fnKey = $("int-fn").value;
  const F = FUNCS[fnKey];
  ia = F.a; ib = F.b;
  $("int-a").value = +ia.toFixed(10); $("int-b").value = +ib.toFixed(10);
  setupIntegral();
  intSim.reset();
  intRebuildLayerFromStore(intSim.S);
  intSim.markDirty();
});
$("int-a").addEventListener("change", applyIntegralSettings);
$("int-b").addEventListener("change", applyIntegralSettings);

/* =====================================================================
   Tabs
   ===================================================================== */
function selectTab(which) {
  const pi = which === "pi";
  $("tab-pi").setAttribute("aria-selected", pi ? "true" : "false");
  $("tab-int").setAttribute("aria-selected", pi ? "false" : "true");
  $("panel-pi").hidden = !pi;
  $("panel-int").hidden = pi;
  if (pi) intSim.pause(); else piSim.pause();
  relayout();
}
$("tab-pi").addEventListener("click", () => selectTab("pi"));
$("tab-int").addEventListener("click", () => selectTab("int"));

/* =====================================================================
   Layout / resize
   ===================================================================== */
function relayout() {
  if (!$("panel-pi").hidden) {
    piLayout();
    piRebuildLayerFromStore(piSim.S);
    piSim.markDirty();
  }
  if (!$("panel-int").hidden) {
    intLayout();
    intRebuildLayerFromStore(intSim.S);
    intSim.markDirty();
  }
}
let rsz = 0;
window.addEventListener("resize", () => { clearTimeout(rsz); rsz = setTimeout(relayout, 120); });
window.addEventListener("orientationchange", () => setTimeout(relayout, 200));

setupIntegral();
// lay out the hidden integration panel too, so its geometry exists before first use
$("panel-int").hidden = false; intLayout(); $("panel-int").hidden = true;
relayout();
piSim.reset();
intSim.reset();

// expose for testing
window.__mc = { pi: piSim, integ: intSim, get exact() { return exact; } };
})();
