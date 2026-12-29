/* 2D Ising model, Metropolis Monte Carlo, J = kB = 1, periodic boundaries. */
(function () {
"use strict";
const TS = (c) => (window.CSLTheme && CSLTheme.series) ? CSLTheme.series(c) : c;
const P = window.PAMS, $ = P.$;
const TC = 2 / Math.log(1 + Math.SQRT2);
const canvas = $("is-canvas"), magC = $("is-magplot"), enC = $("is-enplot");
const S = {
  L: 64, s: null, T: 2.27, h: 0, init: "up", speed: 1,
  sweeps: 0, hist: [], W: 360, off: null, img: null, seed: 12345, seedText: ""
};
function rnd() { // xorshift32
  let x = S.seed; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; S.seed = x >>> 0; return S.seed / 4294967296;
}
/* Optional seed: blank keeps the default generator sequence (unchanged behaviour);
   otherwise the xorshift32 generator restarts from the chosen seed on every reset. */
function seedFromText(str) {
  if (/^\d+$/.test(str)) { const v = Number(str) >>> 0; return v === 0 ? 12345 : v; }
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) || 12345;
}
function reset() {
  if (S.seedText) S.seed = seedFromText(S.seedText);
  const L = S.L, n = L * L;
  S.s = new Int8Array(n);
  for (let k = 0; k < n; k++) S.s[k] = S.init === "up" ? 1 : S.init === "down" ? -1 : (rnd() < 0.5 ? -1 : 1);
  S.sweeps = 0; S.hist = [];
  record();
}
/* one sweep: L*L random spin flip attempts */
function sweep() {
  const L = S.L, s = S.s, n = L * L, T = S.T, h = S.h;
  // acceptance table for dE = 2*s*(sum + h): sum in {-4,-2,0,2,4}
  for (let a = 0; a < n; a++) {
    const k = (rnd() * n) | 0;
    const i = k % L, j = (k / L) | 0;
    const l = s[j * L + (i === 0 ? L - 1 : i - 1)];
    const r = s[j * L + (i === L - 1 ? 0 : i + 1)];
    const u = s[(j === 0 ? L - 1 : j - 1) * L + i];
    const d = s[(j === L - 1 ? 0 : j + 1) * L + i];
    const dE = 2 * s[k] * (l + r + u + d + h);
    if (dE <= 0 || rnd() < Math.exp(-dE / T)) s[k] = -s[k];
  }
  S.sweeps++;
}
function measure() {
  const L = S.L, s = S.s, n = L * L;
  let m = 0, e = 0;
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) {
    const k = j * L + i, v = s[k];
    m += v;
    e -= v * (s[j * L + (i === L - 1 ? 0 : i + 1)] + s[(j === L - 1 ? 0 : j + 1) * L + i]) + S.h * v;
  }
  return { m: m / n, e: e / n };
}
function record() {
  const q = measure();
  S.hist.push({ n: S.sweeps, m: q.m, e: q.e });
  if (S.hist.length > 600) S.hist.splice(0, S.hist.length - 600);
  S.last = q;
}
function step() {
  const k = Math.max(1, Math.round(S.speed * 2));
  for (let a = 0; a < k; a++) { sweep(); record(); }
}
function exactM(T) {
  if (T >= TC) return 0;
  const x = Math.sinh(2 / T);
  return Math.pow(1 - 1 / (x * x * x * x), 0.125);
}

/* drawing */
function layout() {
  const w = Math.max(240, P.boxWidth(canvas));
  S.W = Math.min(w, 520);
  canvas.style.width = S.W + "px"; canvas.style.height = S.W + "px"; canvas.style.margin = "0 auto";
  S.pw = P.boxWidth(magC);
}
function draw() {
  const ctx = P.fitCanvas(canvas, S.W, S.W);
  const L = S.L;
  if (!S.off || S.off.width !== L) { S.off = document.createElement("canvas"); S.off.width = L; S.off.height = L; S.img = S.off.getContext("2d").createImageData(L, L); }
  const d = S.img.data, s = S.s;
  for (let k = 0, p = 0; k < s.length; k++) {
    if (s[k] > 0) { d[p++] = 245; d[p++] = 158; d[p++] = 11; }
    else { d[p++] = 30; d[p++] = 58; d[p++] = 138; }
    d[p++] = 255;
  }
  S.off.getContext("2d").putImageData(S.img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(S.off, 0, 0, S.W, S.W);
  drawPlots();
}
function plotSeries(c, key, ymin, ymax, color, extra) {
  const w = P.boxWidth(c), h = 190;
  const ctx = P.fitCanvas(c, w, h);
  P.clear(ctx, w, h);
  const H = S.hist;
  const n0 = H.length ? H[0].n : 0, n1 = Math.max(n0 + 10, H.length ? H[H.length - 1].n : 10);
  const ax = P.axes(ctx, w, h, { x0: n0, x1: n1, y0: ymin, y1: ymax, xlabel: "sweeps" });
  const X = ax.X, Y = ax.Y;
  if (extra) extra(ctx, ax, n0, n1);
  ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath();
  for (let k = 0; k < H.length; k++) { const x = X(H[k].n), y = Y(H[k][key]); if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.stroke();
}
function drawPlots() {
  plotSeries(magC, "m", -1.05, 1.05, TS("#f59e0b"), (ctx, ax, n0, n1) => {
    const m0 = exactM(S.T);
    if (m0 > 0 && Math.abs(S.h) < 1e-9) {
      ctx.strokeStyle = TS("#34d399"); ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2;
      for (const sg of [1, -1]) { ctx.beginPath(); ctx.moveTo(ax.X(n0), ax.Y(sg * m0)); ctx.lineTo(ax.X(n1), ax.Y(sg * m0)); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = P.color("--canvas-zero", "rgba(255,255,255,0.25)"); ctx.beginPath(); ctx.moveTo(ax.X(n0), ax.Y(0)); ctx.lineTo(ax.X(n1), ax.Y(0)); ctx.stroke();
  });
  plotSeries(enC, "e", -2.1, 0.3, TS("#60a5fa"), (ctx, ax, n0, n1) => {
    ctx.strokeStyle = "rgba(52,211,153,0.7)"; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(ax.X(n0), ax.Y(-Math.SQRT2)); ctx.lineTo(ax.X(n1), ax.Y(-Math.SQRT2)); ctx.stroke();
    ctx.setLineDash([]);
  });
}
function updateUI() {
  const q = S.last || measure();
  $("is-sweeps").textContent = S.sweeps;
  $("is-temp").textContent = S.T.toFixed(2);
  $("is-mag").textContent = q.m.toFixed(3);
  $("is-energy").textContent = q.e.toFixed(3);
  const m0 = exactM(S.T);
  $("is-exact").textContent = Math.abs(S.h) < 1e-9 ? m0.toFixed(3) : "–";
  $("is-field").textContent = S.h.toFixed(2);
  $("is-play").textContent = loop.running ? "❚❚ Pause" : "▶ Play";
  $("is-status").textContent = loop.running ? "Running…" : "Paused.";
}
const loop = P.createLoop(step, () => { draw(); updateUI(); }, () => updateUI());

/* tap to flip a patch */
canvas.addEventListener("pointerdown", (ev) => {
  const r = canvas.getBoundingClientRect();
  const i = Math.floor((ev.clientX - r.left) / S.W * S.L), j = Math.floor((ev.clientY - r.top) / S.W * S.L);
  const rad = Math.max(1, Math.round(S.L / 20));
  for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) {
    if (di * di + dj * dj > rad * rad) continue;
    const ii = (i + di + S.L) % S.L, jj = (j + dj + S.L) % S.L;
    S.s[jj * S.L + ii] = -S.s[jj * S.L + ii];
  }
  record(); loop.redraw();
});

/* controls */
$("is-play").addEventListener("click", () => { loop.toggle(); updateUI(); });
$("is-reset").addEventListener("click", () => { reset(); loop.redraw(); });
if ($("is-apply-seed")) {
  const apply = () => { S.seedText = $("is-seed").value.trim(); reset(); loop.redraw(); };
  $("is-apply-seed").addEventListener("click", apply);
  $("is-seed").addEventListener("keydown", (e) => { if (e.key === "Enter") apply(); });
}
$("is-size").addEventListener("change", (e) => { S.L = +e.target.value; reset(); loop.redraw(); });
$("is-init").addEventListener("change", (e) => { S.init = e.target.value; reset(); loop.redraw(); });
$("is-T").addEventListener("input", (e) => { S.T = +e.target.value / 100; $("is-T-out").textContent = S.T.toFixed(2); loop.redraw(); });
$("is-h").addEventListener("input", (e) => { S.h = +e.target.value / 100; $("is-h-out").textContent = S.h.toFixed(2); loop.redraw(); });
function onSpeed() { const v = +$("is-speed").value; S.speed = 0.25 * Math.pow(16, v / 100); $("is-speed-out").textContent = S.speed.toFixed(1) + "×"; }
$("is-speed").addEventListener("input", onSpeed);

P.onResize(() => { layout(); loop.redraw(); });
onSpeed(); layout(); reset(); loop.start();

/* sanity: average |m| over the last part of a run at low and high T, starting from all up */
window.__isingS = S;
window.__sanity = function () {
  const save = { L: S.L, T: S.T, h: S.h, init: S.init, s: S.s, sweeps: S.sweeps, hist: S.hist, last: S.last };
  const run = (T) => {
    S.L = 32; S.T = T; S.h = 0; S.init = "up"; reset();
    for (let k = 0; k < 300; k++) sweep();
    let acc = 0; const M = 200;
    for (let k = 0; k < M; k++) { sweep(); acc += Math.abs(measure().m); }
    return acc / M;
  };
  const low = run(1.5), high = run(3.5);
  S.L = save.L; S.T = save.T; S.h = save.h; S.init = save.init; S.s = save.s; S.sweeps = save.sweeps; S.hist = save.hist; S.last = save.last; loop.redraw();
  return { Tc: +TC.toFixed(4), absM_T1_5: +low.toFixed(3), absM_T3_5: +high.toFixed(3), exactM_T1_5: +exactM(1.5).toFixed(3) };
};
})();
