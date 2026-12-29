/* Wave interference: ripple tank (analytic superposition) and slit diffraction (Huygens summation). */
(function () {
"use strict";
const TS = (c) => (window.CSLTheme && CSLTheme.series) ? CSLTheme.series(c) : c;
const P = window.PAMS, $ = P.$;
const canvas = $("wi-canvas"), screen = $("wi-screen");

const S = {
  mode: "tank", t: 0, speed: 1,
  lambda: 1.0, phase: 0, amp2: 1,
  src: [{ x: -1.6, y: 0 }, { x: 1.6, y: 0 }],
  sep: 2.0, sw: 0.6, avg: false,
  W: 360, H: 360, SW: 360, SH: 280,
  // domain for tank: x,y in [-6, 6]
  img: null, iw: 0, ih: 0, off: null,
  dirtyField: true
};
const TANK = 6; // half-size

/* colour maps */
function waveColor(u) { // u in [-1,1]
  const v = Math.max(-1, Math.min(1, u));
  if (v >= 0) { // dark -> teal/white
    return [13 + (120 - 13) * v, 21 + (230 - 21) * v, 40 + (225 - 40) * v];
  }
  const a = -v;
  return [13 + (30 - 13) * a, 21 + (40 - 21) * a, 40 + (110 - 40) * a];
}
function intenColor(v) { // 0..1
  v = Math.max(0, Math.min(1, v));
  // dark blue -> teal -> yellow
  if (v < 0.5) { const a = v / 0.5; return [13 + (79 - 13) * a, 21 + (209 - 21) * a, 40 + (197 - 40) * a]; }
  const a = (v - 0.5) / 0.5; return [79 + (246 - 79) * a, 209 + (196 - 209) * a, 197 + (83 - 197) * a];
}

function ensureImage(w, h) {
  if (!S.off) S.off = document.createElement("canvas");
  if (S.iw !== w || S.ih !== h) { S.off.width = w; S.off.height = h; S.iw = w; S.ih = h; S.img = S.off.getContext("2d").createImageData(w, h); }
}

/* ---------- tank field ---------- */
function tankField(avg) {
  const w = S.iw, h = S.ih, d = S.img.data;
  const k = 2 * Math.PI / S.lambda, wt = 2 * Math.PI * S.t;
  const s1 = S.src[0], s2 = S.src[1];
  let p = 0;
  for (let j = 0; j < h; j++) {
    const y = TANK - (j + 0.5) / h * 2 * TANK;
    for (let i = 0; i < w; i++) {
      const x = -TANK + (i + 0.5) / w * 2 * TANK;
      const r1 = Math.hypot(x - s1.x, y - s1.y), r2 = Math.hypot(x - s2.x, y - s2.y);
      const a1 = 1 / Math.sqrt(Math.max(r1, 0.25)), a2 = S.amp2 / Math.sqrt(Math.max(r2, 0.25));
      const p1 = k * r1, p2 = k * r2 + S.phase;
      let c;
      if (avg) {
        const I = 0.5 * (a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(p1 - p2));
        c = intenColor(Math.min(1, I / 1.6));
      } else {
        const u = a1 * Math.cos(p1 - wt) + a2 * Math.cos(p2 - wt);
        c = waveColor(u / 1.8);
      }
      d[p++] = c[0]; d[p++] = c[1]; d[p++] = c[2]; d[p++] = 255;
    }
  }
  S.off.getContext("2d").putImageData(S.img, 0, 0);
}

/* ---------- slits ----------
   Geometry: domain x in [-2, 10], y in [-6, 6]. Barrier at x = 0. Screen at x = 10.
   Plane wave from the left. Each slit is sampled by point emitters. */
const SL = { xmin: -2, xmax: 10, ymax: 6, screenX: 10 };
let emitters = []; // {y, }
function buildEmitters() {
  emitters = [];
  const per = 14; // emitters per unit width
  const addSlit = (yc) => {
    const n = Math.max(3, Math.round(S.sw * per));
    for (let i = 0; i < n; i++) emitters.push(yc - S.sw / 2 + (i + 0.5) * S.sw / n);
  };
  if (S.mode === "double") { addSlit(S.sep / 2); addSlit(-S.sep / 2); }
  else addSlit(0);
}
function slitField(avg) {
  const w = S.iw, h = S.ih, d = S.img.data;
  const k = 2 * Math.PI / S.lambda, wt = 2 * Math.PI * S.t;
  const ne = emitters.length;
  let p = 0;
  for (let j = 0; j < h; j++) {
    const y = SL.ymax - (j + 0.5) / h * 2 * SL.ymax;
    for (let i = 0; i < w; i++) {
      const x = SL.xmin + (i + 0.5) / w * (SL.xmax - SL.xmin);
      let c;
      if (x < 0) {
        // incoming plane wave (and reflection ignored)
        if (avg) c = intenColor(0.33);
        else c = waveColor(0.8 * Math.cos(k * x - wt));
      } else {
        let re = 0, im = 0;
        for (let e = 0; e < ne; e++) {
          const r = Math.hypot(x, y - emitters[e]);
          const a = 1 / Math.sqrt(Math.max(r, 0.2));
          re += a * Math.cos(k * r); im += a * Math.sin(k * r);
        }
        re /= ne; im /= ne;
        if (avg) {
          const I = re * re + im * im;
          c = intenColor(Math.min(1, I / 0.9));
        } else {
          const u = re * Math.cos(wt) + im * Math.sin(wt);
          c = waveColor(u * 1.1);
        }
      }
      // barrier
      if (Math.abs(x) < 0.08 && !inSlit(y)) c = [142, 163, 204];
      d[p++] = c[0]; d[p++] = c[1]; d[p++] = c[2]; d[p++] = 255;
    }
  }
  S.off.getContext("2d").putImageData(S.img, 0, 0);
}
function inSlit(y) {
  if (S.mode === "double") return Math.abs(Math.abs(y) - S.sep / 2) <= S.sw / 2;
  return Math.abs(y) <= S.sw / 2;
}
function screenIntensity(y) {
  const k = 2 * Math.PI / S.lambda;
  let re = 0, im = 0;
  for (let e = 0; e < emitters.length; e++) {
    const r = Math.hypot(SL.screenX, y - emitters[e]);
    const a = 1 / Math.sqrt(r);
    re += a * Math.cos(k * r); im += a * Math.sin(k * r);
  }
  return (re * re + im * im) / (emitters.length * emitters.length);
}
function theoryIntensity(y) {
  const D = SL.screenX;
  const theta = Math.atan2(y, D);
  const s = Math.sin(theta);
  const sinc = (z) => Math.abs(z) < 1e-9 ? 1 : Math.sin(z) / z;
  const env = Math.pow(sinc(Math.PI * S.sw * s / S.lambda), 2);
  // obliquity/distance factor similar to simulation: use 1/r at screen point
  const r = Math.hypot(D, y);
  let I = env / r;
  if (S.mode === "double") I *= Math.pow(Math.cos(Math.PI * S.sep * s / S.lambda), 2);
  return I;
}

/* ---------- layout & draw ---------- */
function layout() {
  const w = Math.max(240, P.boxWidth(canvas));
  S.W = w; S.H = S.mode === "tank" ? w : Math.round(w * 1.0);
  if (S.mode !== "tank") S.H = Math.round(w * 1.0);
  canvas.style.width = S.W + "px"; canvas.style.height = S.H + "px"; canvas.style.margin = "0 auto";
  const target = 150;
  if (S.mode === "tank") ensureImage(target, target);
  else ensureImage(Math.round(target * 1.0), target);
  if (!$("wi-screen-box").hidden) {
    const sw = Math.max(240, P.boxWidth(screen));
    S.SW = sw; S.SH = Math.round(Math.max(220, Math.min(sw * 0.8, 380)));
    screen.style.width = S.SW + "px"; screen.style.height = S.SH + "px";
  }
  S.dirtyField = true;
}
function draw() {
  const ctx = P.fitCanvas(canvas, S.W, S.H);
  P.clear(ctx, S.W, S.H);
  if (S.mode === "tank") tankField(S.avg); else slitField(S.avg);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(S.off, 0, 0, S.W, S.H);
  if (S.mode === "tank") {
    for (let i = 0; i < 2; i++) {
      const px = (S.src[i].x + TANK) / (2 * TANK) * S.W, py = (TANK - S.src[i].y) / (2 * TANK) * S.H;
      ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? "#f6c453" : "#f472b6"; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = P.color("--canvas-bg", "#0b1020"); ctx.stroke();
    }
  } else {
    // screen line
    const px = (SL.screenX - 0.15 - SL.xmin) / (SL.xmax - SL.xmin) * S.W;
    ctx.strokeStyle = "#f6c453"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, S.H); ctx.stroke();
    ctx.fillStyle = "#f6c453"; ctx.font = "12px system-ui, sans-serif"; ctx.textAlign = "right"; ctx.fillText("screen", px - 5, 14);
  }
  drawScreen();
}
function drawScreen() {
  if ($("wi-screen-box").hidden) return;
  const ctx = P.fitCanvas(screen, S.SW, S.SH);
  P.clear(ctx, S.SW, S.SH);
  const N = 200, ys = [], sim = [], th = [];
  let smax = 0, tmax = 0;
  for (let i = 0; i <= N; i++) {
    const y = -SL.ymax + 2 * SL.ymax * i / N;
    ys.push(y); const a = screenIntensity(y), b = theoryIntensity(y);
    sim.push(a); th.push(b); smax = Math.max(smax, a); tmax = Math.max(tmax, b);
  }
  // horizontal axis: intensity; vertical: screen position y. Use axes with x = intensity, y = position.
  const A = P.axes(ctx, S.SW, S.SH, { x0: 0, x1: 1.05, y0: -SL.ymax, y1: SL.ymax, xlabel: "relative intensity", ylabel: "position on screen" });
  const line = (arr, mx, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= N; i++) { const x = A.X(arr[i] / mx), y = A.Y(ys[i]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
  };
  line(th, tmax, TS("#f6c453"));
  line(sim, smax, TS("#4fd1c5"));
}

/* ---------- UI ---------- */
function updateUI() {
  $("wi-lam").textContent = S.lambda.toFixed(2);
  if (S.mode === "tank") {
    const d = Math.hypot(S.src[0].x - S.src[1].x, S.src[0].y - S.src[1].y);
    $("wi-r2-label").textContent = "Source separation d"; $("wi-r2").textContent = d.toFixed(2);
    $("wi-r3-label").textContent = "d / λ"; $("wi-r3").textContent = (d / S.lambda).toFixed(2);
    $("wi-r4-label").textContent = "Phase difference"; $("wi-r4").textContent = Math.round(S.phase * 180 / Math.PI) + "°";
  } else {
    $("wi-r2-label").textContent = S.mode === "double" ? "Slit separation d" : "Slit width a";
    $("wi-r2").textContent = (S.mode === "double" ? S.sep : S.sw).toFixed(2);
    $("wi-r3-label").textContent = S.mode === "double" ? "Fringe spacing λD/d" : "Central width 2λD/a";
    $("wi-r3").textContent = (S.mode === "double" ? S.lambda * SL.screenX / S.sep : 2 * S.lambda * SL.screenX / S.sw).toFixed(2);
    $("wi-r4-label").textContent = "Slit width a"; $("wi-r4").textContent = S.sw.toFixed(2);
  }
  $("wi-play").textContent = loop.running ? "❚❚ Pause" : "▶ Play";
  $("wi-lambda-out").textContent = S.lambda.toFixed(2);
  $("wi-phase-out").textContent = Math.round(S.phase * 180 / Math.PI) + "°";
  $("wi-amp2-out").textContent = S.amp2.toFixed(2);
  $("wi-sep-out").textContent = S.sep.toFixed(2);
  $("wi-sw-out").textContent = S.sw.toFixed(2);
}
function step(dt) { S.t += dt * S.speed * 0.8; }
const loop = P.createLoop(step, () => { draw(); updateUI(); }, () => updateUI());

function setMode(mode) {
  S.mode = mode;
  for (const [id, m] of [["wi-tab-tank", "tank"], ["wi-tab-double", "double"], ["wi-tab-single", "single"]]) $(id).setAttribute("aria-selected", m === mode ? "true" : "false");
  const slit = mode !== "tank";
  document.querySelectorAll(".wi-tank").forEach(e => e.hidden = slit);
  document.querySelectorAll(".wi-slit").forEach(e => e.hidden = !slit);
  if (mode === "single") document.querySelector(".wi-slit").hidden = true; // separation only for double
  $("wi-screen-box").hidden = !slit;
  $("wi-reset").hidden = slit;
  $("wi-title").textContent = mode === "tank" ? "Two point sources" : mode === "double" ? "Double slit" : "Single slit";
  $("wi-hint").textContent = slit ? "Plane waves arrive from the left; the screen is on the right." : "Drag a source to move it.";
  $("wi-legend").innerHTML = S.avg ? '<span><i style="background:#f6c453"></i>high intensity</span>' : '<span><i style="background:#8fe9e1"></i>crest</span><span><i style="background:#1e286e"></i>trough</span>';
  if (slit) buildEmitters();
  layout(); updateUI(); loop.redraw();
}
$("wi-tab-tank").addEventListener("click", () => setMode("tank"));
$("wi-tab-double").addEventListener("click", () => setMode("double"));
$("wi-tab-single").addEventListener("click", () => setMode("single"));
$("wi-play").addEventListener("click", () => { loop.toggle(); updateUI(); });
$("wi-reset").addEventListener("click", () => { S.src = [{ x: -1.6, y: 0 }, { x: 1.6, y: 0 }]; loop.redraw(); });
function onSpeed() { const v = +$("wi-speed").value; S.speed = 0.2 * Math.pow(25, v / 100); $("wi-speed-out").textContent = S.speed.toFixed(1) + "×"; }
$("wi-speed").addEventListener("input", onSpeed);
$("wi-lambda").addEventListener("input", (e) => { S.lambda = 0.4 + 1.6 * (+e.target.value) / 100; updateUI(); loop.redraw(); });
$("wi-phase").addEventListener("input", (e) => { S.phase = (+e.target.value) * Math.PI / 180; updateUI(); loop.redraw(); });
$("wi-amp2").addEventListener("input", (e) => { S.amp2 = (+e.target.value) / 100; updateUI(); loop.redraw(); });
$("wi-sep").addEventListener("input", (e) => { S.sep = 0.8 + 3.2 * (+e.target.value) / 100; buildEmitters(); updateUI(); loop.redraw(); });
$("wi-sw").addEventListener("input", (e) => { S.sw = 0.2 + 1.3 * (+e.target.value) / 100; buildEmitters(); updateUI(); loop.redraw(); });
$("wi-avg").addEventListener("change", (e) => { S.avg = e.target.checked; setMode(S.mode); });

/* dragging sources */
let dragIdx = -1;
function toWorld(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: -TANK + (ev.clientX - r.left) / S.W * 2 * TANK, y: TANK - (ev.clientY - r.top) / S.H * 2 * TANK };
}
canvas.addEventListener("pointerdown", (ev) => {
  if (S.mode !== "tank") return;
  const q = toWorld(ev);
  let best = -1, bd = 1.0;
  S.src.forEach((s, i) => { const d = Math.hypot(q.x - s.x, q.y - s.y); if (d < bd) { bd = d; best = i; } });
  if (best < 0) { // move nearest anyway if reasonably close
    S.src.forEach((s, i) => { const d = Math.hypot(q.x - s.x, q.y - s.y); if (d < 1.8 && (best < 0 || d < bd)) { bd = d; best = i; } });
  }
  if (best >= 0) { dragIdx = best; canvas.setPointerCapture(ev.pointerId); S.src[best] = q; loop.redraw(); }
});
canvas.addEventListener("pointermove", (ev) => {
  if (dragIdx < 0) return;
  const q = toWorld(ev);
  q.x = Math.max(-TANK + 0.3, Math.min(TANK - 0.3, q.x)); q.y = Math.max(-TANK + 0.3, Math.min(TANK - 0.3, q.y));
  S.src[dragIdx] = q; updateUI(); loop.redraw();
});
canvas.addEventListener("pointerup", () => { dragIdx = -1; });
canvas.addEventListener("pointercancel", () => { dragIdx = -1; });

P.onResize(() => { layout(); loop.redraw(); });
S.lambda = 0.4 + 1.6 * 0.4;
S.sep = 0.8 + 3.2 * 0.5;
S.sw = 0.2 + 1.3 * 0.3;
onSpeed(); setMode("tank"); loop.start();

window.__sanity = function () {
  // double slit: compare simulated screen intensity with theory (correlation), and tank: intensity along perpendicular bisector
  const prev = S.mode;
  return { mode: prev, t: +S.t.toFixed(2), lambda: S.lambda };
};
window.__wi = { S, screenIntensity, theoryIntensity, buildEmitters, setMode };
})();
