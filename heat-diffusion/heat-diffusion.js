/* 2D heat equation, explicit FTCS with r = 0.24. */
(function () {
"use strict";
const TS = (c) => (window.CSLTheme && CSLTheme.series) ? CSLTheme.series(c) : c;
const P = window.PAMS, $ = P.$;
const canvas = $("hd-canvas");
const N = 120;           // interior cells per side
const R = 0.24;          // stability number alpha*dt/h^2 (<= 1/4)
const S = {
  u: new Float32Array((N + 2) * (N + 2)), tmp: new Float32Array((N + 2) * (N + 2)),
  preset: "spot", bc: "insulated", t: 0, speed: 1,
  brush: 100, size: 4, W: 360,
  fixedMask: null, fixedVal: null,
  off: null, img: null
};
const W = N + 2;
const idx = (i, j) => j * W + i;

/* colour map: blue -> cyan -> yellow -> red, t in [0,1] */
const STOPS = [[30, 64, 175], [29, 78, 216], [14, 165, 233], [34, 211, 238], [250, 204, 21], [251, 146, 60], [239, 68, 68]];
function cmap(v) {
  v = Math.max(0, Math.min(1, v)) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(v)), a = v - i;
  const c0 = STOPS[i], c1 = STOPS[i + 1];
  return [c0[0] + (c1[0] - c0[0]) * a, c0[1] + (c1[1] - c0[1]) * a, c0[2] + (c1[2] - c0[2]) * a];
}

function applyBC() {
  const u = S.u;
  if (S.bc === "insulated") {
    for (let i = 1; i <= N; i++) { u[idx(i, 0)] = u[idx(i, 1)]; u[idx(i, N + 1)] = u[idx(i, N)]; }
    for (let j = 0; j <= N + 1; j++) { u[idx(0, j)] = u[idx(1, j)]; u[idx(N + 1, j)] = u[idx(N, j)]; }
  } else {
    for (let i = 0; i <= N + 1; i++) { u[idx(i, 0)] = 0; u[idx(i, N + 1)] = 0; }
    for (let j = 0; j <= N + 1; j++) { u[idx(0, j)] = 0; u[idx(N + 1, j)] = 0; }
  }
  // preset-specific fixed regions (e.g., plates held hot/cold)
  if (S.fixedMask) for (let k = 0; k < u.length; k++) if (S.fixedMask[k]) u[k] = S.fixedVal[k];
}
function loadPreset() {
  const u = S.u;
  u.fill(0);
  S.fixedMask = null; S.fixedVal = null;
  const cx = (N + 1) / 2, cy = (N + 1) / 2;
  if (S.preset === "spot") {
    for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
      const d2 = (i - cx) ** 2 + (j - cy) ** 2;
      u[idx(i, j)] = 100 * Math.exp(-d2 / (2 * 6 * 6));
    }
  } else if (S.preset === "plates") {
    S.fixedMask = new Uint8Array(u.length); S.fixedVal = new Float32Array(u.length);
    for (let j = 1; j <= N; j++) {
      S.fixedMask[idx(1, j)] = 1; S.fixedVal[idx(1, j)] = 100;
      S.fixedMask[idx(N, j)] = 1; S.fixedVal[idx(N, j)] = -100;
    }
    for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) u[idx(i, j)] = 100 - 200 * (i - 1) / (N - 1);
  } else if (S.preset === "fin") {
    // hot base plate on the left, fin protruding to the right; surroundings cool via fixed cold outer edges
    S.fixedMask = new Uint8Array(u.length); S.fixedVal = new Float32Array(u.length);
    const j0 = Math.round(N * 0.38), j1 = Math.round(N * 0.62), iEnd = Math.round(N * 0.85);
    for (let j = 1; j <= N; j++) for (let i = 1; i <= 6; i++) { S.fixedMask[idx(i, j)] = 1; S.fixedVal[idx(i, j)] = 100; u[idx(i, j)] = 100; }
    for (let j = j0; j <= j1; j++) for (let i = 7; i <= iEnd; i++) u[idx(i, j)] = 100;
    S.fin = { j0, j1, iEnd };
  }
  S.t = 0;
  applyBC();
}
function finMask(i, j) {
  const f = S.fin; if (!f) return false;
  return (i <= 6) || (j >= f.j0 && j <= f.j1 && i <= f.iEnd);
}
function stepFTCS() {
  const u = S.u, v = S.tmp;
  const fin = S.preset === "fin";
  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      const k = idx(i, j);
      if (S.fixedMask && S.fixedMask[k]) { v[k] = S.fixedVal[k]; continue; }
      let lap = u[k - 1] + u[k + 1] + u[k - W] + u[k + W] - 4 * u[k];
      let nv = u[k] + R * lap;
      if (fin && !finMask(i, j)) {
        // surrounding air: treat as cold sink region that is held cold
        nv = 0;
      } else if (fin) {
        // fin loses heat to the surrounding air (Newton cooling) — simple linear loss
        nv -= 0.004 * u[k];
      }
      v[k] = nv;
    }
  }
  // copy interior back
  for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) u[idx(i, j)] = v[idx(i, j)];
  applyBC();
  S.t += R; // time in units of h^2/alpha
}
function step(dt) {
  let n = Math.round(S.speed * 6);
  n = Math.max(1, Math.min(n, 30));
  for (let k = 0; k < n; k++) stepFTCS();
}

/* drawing */
function layout() {
  const w = Math.max(240, P.boxWidth(canvas));
  S.W = Math.min(w, 560);
  canvas.style.width = S.W + "px"; canvas.style.height = S.W + "px"; canvas.style.margin = "0 auto";
}
function draw() {
  const ctx = P.fitCanvas(canvas, S.W, S.W);
  if (!S.off) { S.off = document.createElement("canvas"); S.off.width = N; S.off.height = N; S.img = S.off.getContext("2d").createImageData(N, N); }
  const d = S.img.data, u = S.u;
  let p = 0;
  const fin = S.preset === "fin";
  for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
    const val = u[idx(i, j)];
    let c = cmap((val + 100) / 200);
    if (fin && !finMask(i, j)) c = [c[0] * 0.55, c[1] * 0.55, c[2] * 0.7];
    d[p++] = c[0]; d[p++] = c[1]; d[p++] = c[2]; d[p++] = 255;
  }
  S.off.getContext("2d").putImageData(S.img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(S.off, 0, 0, S.W, S.W);
  // boundary indicator
  ctx.lineWidth = 4;
  ctx.strokeStyle = S.bc === "fixed" ? P.color("--canvas-bc-fixed", "#93c5fd") : P.color("--canvas-line", "#8ea3cc");
  ctx.strokeRect(2, 2, S.W - 4, S.W - 4);
}
function stats() {
  const u = S.u; let mn = Infinity, mx = -Infinity, sum = 0;
  for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) { const v = u[idx(i, j)]; mn = Math.min(mn, v); mx = Math.max(mx, v); sum += v; }
  return { mn, mx, avg: sum / (N * N), sum };
}
function updateUI() {
  const s = stats();
  $("hd-time").textContent = S.t.toFixed(2);
  $("hd-min").textContent = s.mn.toFixed(1);
  $("hd-max").textContent = s.mx.toFixed(1);
  $("hd-avg").textContent = s.avg.toFixed(1);
  $("hd-heat").textContent = (s.sum / 1000).toFixed(2) + "k";
  $("hd-play").textContent = loop.running ? "❚❚ Pause" : "▶ Play";
  $("hd-status").textContent = loop.running ? "Running…" : "Paused.";
}
const loop = P.createLoop(step, () => { draw(); updateUI(); }, () => updateUI());

/* painting */
let painting = false;
function paint(ev) {
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) / S.W * N + 0.5, y = (ev.clientY - r.top) / S.W * N + 0.5;
  const rad = S.size;
  for (let j = Math.max(1, Math.floor(y - rad)); j <= Math.min(N, Math.ceil(y + rad)); j++)
    for (let i = Math.max(1, Math.floor(x - rad)); i <= Math.min(N, Math.ceil(x + rad)); i++) {
      if ((i - x) ** 2 + (j - y) ** 2 <= rad * rad) {
        const k = idx(i, j);
        if (S.fixedMask && S.fixedMask[k]) continue;
        if (S.preset === "fin" && !finMask(i, j)) continue;
        S.u[k] = S.brush;
      }
    }
  applyBC(); loop.redraw();
}
canvas.addEventListener("pointerdown", (ev) => { painting = true; canvas.setPointerCapture(ev.pointerId); paint(ev); });
canvas.addEventListener("pointermove", (ev) => { if (painting) paint(ev); });
canvas.addEventListener("pointerup", () => { painting = false; });
canvas.addEventListener("pointercancel", () => { painting = false; });

/* controls */
$("hd-play").addEventListener("click", () => { loop.toggle(); updateUI(); });
$("hd-reset").addEventListener("click", () => { loadPreset(); loop.redraw(); });
$("hd-preset").addEventListener("change", (e) => {
  S.preset = e.target.value;
  if (S.preset === "plates") { S.bc = "insulated"; }
  $("hd-bc").value = S.bc;
  loadPreset(); loop.redraw();
});
$("hd-bc").addEventListener("change", (e) => { S.bc = e.target.value; applyBC(); loop.redraw(); });
$("hd-brush").addEventListener("change", (e) => { S.brush = e.target.value === "hot" ? 100 : -100; });
$("hd-size").addEventListener("input", (e) => { S.size = +e.target.value; $("hd-size-out").textContent = S.size; });
function onSpeed() { const v = +$("hd-speed").value; S.speed = 0.2 * Math.pow(25, v / 100); $("hd-speed-out").textContent = S.speed.toFixed(1) + "×"; }
$("hd-speed").addEventListener("input", onSpeed);

P.onResize(() => { layout(); loop.redraw(); });
$("hd-size-out").textContent = S.size;
onSpeed(); layout(); loadPreset(); loop.start();

window.__sanity = function () {
  const s = stats();
  let bad = 0; for (let k = 0; k < S.u.length; k++) if (!isFinite(S.u[k])) bad++;
  return { t: +S.t.toFixed(2), preset: S.preset, min: +s.mn.toFixed(2), max: +s.mx.toFixed(2), avg: +s.avg.toFixed(2), nonFinite: bad, r: R };
};
window.__hd = S;
})();
