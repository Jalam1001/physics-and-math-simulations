/* Vibrating string and Euler–Bernoulli beam: modal superposition, free and forced vibration. */
(function () {
"use strict";
const TS = (c) => (window.CSLTheme && CSLTheme.series) ? CSLTheme.series(c) : c;
const P = window.PAMS, $ = P.$;
const canvas = $("vb-canvas"), curve = $("vb-curve");
const NM = 5, NP = 240;
const BETA_CANT = [1.8751040687, 4.6940911330, 7.8547574382, 10.9955407349, 14.1371683910];

const S = {
  system: "string", exc: "free", mode: "1",
  mix: [1, 0.5, 0.3, 0, 0],
  fd: 0.6, zeta: 0.05, pos: 0.3,
  t: 0, speed: 1,
  beta: [], freq: [], shapes: [], // shapes[n][i]
  W: 400, H: 280, CW: 400, CH: 250
};

function setupSystem() {
  S.beta = []; S.freq = []; S.shapes = [];
  for (let n = 1; n <= NM; n++) {
    let b;
    if (S.system === "cant") b = BETA_CANT[n - 1];
    else b = n * Math.PI;
    S.beta.push(b);
  }
  // frequencies relative: string f_n = n f1; beams f_n = (beta_n/beta_1)^2 f1. Set f1 = 1 for all.
  for (let n = 0; n < NM; n++) {
    if (S.system === "string") S.freq.push(n + 1);
    else S.freq.push(Math.pow(S.beta[n] / S.beta[0], 2));
  }
  for (let n = 0; n < NM; n++) {
    const arr = new Float64Array(NP + 1);
    const b = S.beta[n];
    let sigma = 0;
    if (S.system === "cant") sigma = (Math.cosh(b) + Math.cos(b)) / (Math.sinh(b) + Math.sin(b));
    let mx = 0;
    for (let i = 0; i <= NP; i++) {
      const x = i / NP;
      let y;
      if (S.system === "cant") y = Math.cosh(b * x) - Math.cos(b * x) - sigma * (Math.sinh(b * x) - Math.sin(b * x));
      else y = Math.sin(b * x);
      arr[i] = y; mx = Math.max(mx, Math.abs(y));
    }
    for (let i = 0; i <= NP; i++) arr[i] /= mx;
    // cantilever: make tip positive
    if (S.system === "cant" && arr[NP] < 0) for (let i = 0; i <= NP; i++) arr[i] = -arr[i];
    S.shapes.push(arr);
  }
}
function shapeAt(n, x) { // x in [0,1]
  const f = x * NP, i = Math.min(NP - 1, Math.floor(f)), a = f - i;
  return S.shapes[n][i] * (1 - a) + S.shapes[n][i + 1] * a;
}

/* modal amplitudes */
function freeCoefs() {
  const c = new Array(NM).fill(0);
  if (S.mode === "mix") { for (let n = 0; n < NM; n++) c[n] = S.mix[n]; }
  else c[+S.mode - 1] = 1;
  return c;
}
function forcedMode(n, fd) {
  // steady state of q'' + 2 zeta w_n q' + w_n^2 q = F_n cos(w t)
  const wn = 2 * Math.PI * S.freq[n], w = 2 * Math.PI * fd;
  const Fn = shapeAt(n, S.system === "cant" ? Math.max(S.pos, 0.05) : S.pos);
  const dr = wn * wn - w * w, di = 2 * S.zeta * wn * w;
  const den = dr * dr + di * di;
  return { re: Fn * dr / den, im: -Fn * di / den, amp: Math.abs(Fn) / Math.sqrt(den) };
}
function displacement(x, t) {
  let y = 0;
  if (S.exc === "free") {
    const c = freeCoefs();
    for (let n = 0; n < NM; n++) if (c[n]) y += c[n] * shapeAt(n, x) * Math.cos(2 * Math.PI * S.freq[n] * t);
  } else {
    const w = 2 * Math.PI * S.fd;
    for (let n = 0; n < NM; n++) {
      const m = forcedMode(n, S.fd);
      y += shapeAt(n, x) * (m.re * Math.cos(w * t) - m.im * Math.sin(w * t)) * SCALE_F;
    }
  }
  return y;
}
const SCALE_F = 40; // visual scaling of forced response (arbitrary force units)

function envelopeMax() {
  let mx = 0;
  for (let i = 0; i <= NP; i++) {
    const x = i / NP;
    let e = 0;
    if (S.exc === "free") { const c = freeCoefs(); for (let n = 0; n < NM; n++) e += Math.abs(c[n] * shapeAt(n, x)); }
    else { for (let n = 0; n < NM; n++) e += Math.abs(shapeAt(n, x)) * forcedMode(n, S.fd).amp * SCALE_F; }
    mx = Math.max(mx, e);
  }
  return mx;
}

/* layout */
function layout() {
  const w = Math.max(240, P.boxWidth(canvas));
  S.W = w; S.H = Math.round(Math.max(220, Math.min(w * 0.55, 340)));
  canvas.style.width = S.W + "px"; canvas.style.height = S.H + "px";
  if (!$("vb-curve-box").hidden) {
    const cw = Math.max(240, P.boxWidth(curve));
    S.CW = cw; S.CH = Math.round(Math.max(200, Math.min(cw * 0.55, 320)));
    curve.style.width = S.CW + "px"; curve.style.height = S.CH + "px";
  }
}

function drawSupports(ctx, X, y0, x0, x1) {
  ctx.fillStyle = P.color("--canvas-line", "#8ea3cc"); ctx.strokeStyle = P.color("--canvas-line", "#8ea3cc"); ctx.lineWidth = 2;
  const tri = (x, dir) => { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x - 9 * dir, y0 + 14); ctx.lineTo(x + 9 * dir, y0 + 14); ctx.closePath(); ctx.stroke(); };
  if (S.system === "cant") {
    ctx.fillRect(x0 - 8, y0 - 50, 8, 100);
    ctx.strokeStyle = P.color("--canvas-line", "#5b6d96");
    for (let k = -45; k < 50; k += 9) { ctx.beginPath(); ctx.moveTo(x0 - 8, y0 + k); ctx.lineTo(x0 - 15, y0 + k + 7); ctx.stroke(); }
  } else {
    tri(x0, 1); tri(x1, 1);
  }
}
function draw() {
  const ctx = P.fitCanvas(canvas, S.W, S.H);
  P.clear(ctx, S.W, S.H);
  const m = { l: 26, r: 18, t: 14, b: 26 };
  const pw = S.W - m.l - m.r, ph = S.H - m.t - m.b;
  const y0 = m.t + ph / 2;
  const X = (x) => m.l + x * pw;
  const emax = Math.max(envelopeMax(), 1e-6);
  const amp = (ph / 2 - 8) / Math.max(emax, S.exc === "free" ? 1 : emax);
  const Y = (y) => y0 - y * amp;
  // equilibrium line
  ctx.strokeStyle = P.color("--canvas-grid", "#22304f"); ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(m.l, y0); ctx.lineTo(m.l + pw, y0); ctx.stroke(); ctx.setLineDash([]);
  // envelope
  ctx.strokeStyle = "rgba(79,209,197,0.35)"; ctx.lineWidth = 1.5;
  for (const sgn of [1, -1]) {
    ctx.beginPath();
    for (let i = 0; i <= NP; i++) {
      const x = i / NP;
      let e = 0;
      if (S.exc === "free") { const c = freeCoefs(); for (let n = 0; n < NM; n++) e += Math.abs(c[n] * shapeAt(n, x)); }
      else { let re = 0, im = 0; for (let n = 0; n < NM; n++) { const mm = forcedMode(n, S.fd); re += shapeAt(n, x) * mm.re; im += shapeAt(n, x) * mm.im; } e = Math.hypot(re, im) * SCALE_F; }
      const px = X(x), py = Y(sgn * e);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // current shape
  ctx.strokeStyle = TS("#4fd1c5"); ctx.lineWidth = S.system === "string" ? 2.5 : 5; ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= NP; i++) { const x = i / NP; const px = X(x), py = Y(displacement(x, S.t)); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
  ctx.stroke();
  drawSupports(ctx, X, y0, m.l, m.l + pw);
  // driving point marker
  if (S.exc === "forced") {
    const xd = S.system === "cant" ? Math.max(S.pos, 0.05) : S.pos;
    const px = X(xd), py = Y(displacement(xd, S.t));
    ctx.fillStyle = TS("#f6c453"); ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = TS("#f6c453"); ctx.lineWidth = 2;
    const dir = Math.cos(2 * Math.PI * S.fd * S.t) >= 0 ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(px, py + dir * 26); ctx.lineTo(px, py + dir * 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px, py + dir * 8); ctx.lineTo(px - 4, py + dir * 15); ctx.lineTo(px + 4, py + dir * 15); ctx.closePath(); ctx.fill();
  }
  // x labels
  ctx.fillStyle = P.color("--canvas-text", "#a3b1cc"); ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
  ctx.fillText("0", m.l, S.H - 16); ctx.fillText("L", m.l + pw, S.H - 16);
  drawCurve();
}
function fMax() { return S.freq[NM - 1] * 1.15; }
function respAmp(fd) {
  // amplitude at the driving point (steady state)
  const xd = S.system === "cant" ? Math.max(S.pos, 0.05) : S.pos;
  let re = 0, im = 0;
  for (let n = 0; n < NM; n++) { const mm = forcedMode(n, fd); const s = shapeAt(n, xd); re += s * mm.re; im += s * mm.im; }
  return Math.hypot(re, im);
}
function drawCurve() {
  if ($("vb-curve-box").hidden) return;
  const ctx = P.fitCanvas(curve, S.CW, S.CH);
  P.clear(ctx, S.CW, S.CH);
  const fm = fMax();
  const N = 300, vals = [];
  let ymax = 0;
  for (let i = 0; i <= N; i++) { const f = 0.02 + (fm - 0.02) * i / N; const a = respAmp(f); vals.push([f, a]); }
  // cap y at a high percentile so very sharp peaks don't flatten everything
  const sorted = vals.map(v => v[1]).sort((a, b) => a - b);
  ymax = sorted[Math.floor(sorted.length * 0.995)] * 1.15;
  const A = P.axes(ctx, S.CW, S.CH, { x0: 0, x1: fm, y0: 0, y1: ymax, xlabel: "driving frequency f / f₁", ylabel: "amplitude" });
  ctx.save(); ctx.beginPath(); ctx.rect(A.m.l, A.m.t, A.pw, A.ph); ctx.clip();
  ctx.strokeStyle = TS("#f6c453"); ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2;
  for (let n = 0; n < NM; n++) { const x = A.X(S.freq[n]); ctx.beginPath(); ctx.moveTo(x, A.m.t); ctx.lineTo(x, A.m.t + A.ph); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.strokeStyle = TS("#4fd1c5"); ctx.lineWidth = 2; ctx.beginPath();
  vals.forEach((v, i) => { const x = A.X(v[0]), y = A.Y(Math.min(v[1], ymax)); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.stroke();
  const a = respAmp(S.fd);
  ctx.fillStyle = TS("#f87171"); ctx.beginPath(); ctx.arc(A.X(S.fd), A.Y(Math.min(a, ymax)), 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function updateUI() {
  $("vb-time").textContent = S.t.toFixed(2);
  if (S.exc === "free") {
    $("vb-f-label").textContent = S.mode === "mix" ? "Modes" : "Mode frequency f / f₁";
    $("vb-f").textContent = S.mode === "mix" ? "superposition" : S.freq[+S.mode - 1].toFixed(3);
  } else {
    $("vb-f-label").textContent = "Driving f / f₁";
    $("vb-f").textContent = S.fd.toFixed(3);
  }
  let mx = 0;
  for (let i = 0; i <= NP; i++) mx = Math.max(mx, Math.abs(displacement(i / NP, S.t)));
  $("vb-amp").textContent = mx.toFixed(3);
  $("vb-nat").textContent = S.freq.map(f => f < 10 ? f.toFixed(2) : f.toFixed(1)).join(", ");
  $("vb-play").textContent = loop.running ? "❚❚ Pause" : "▶ Play";
}
function step(dt) { S.t += dt * S.speed * 0.6; }
const loop = P.createLoop(step, () => { draw(); updateUI(); }, () => updateUI());

/* controls */
function updateVisibility() {
  const forced = S.exc === "forced";
  $("vb-curve-box").hidden = !forced;
  $("vb-mode-box").hidden = forced;
  $("vb-drive-box").hidden = !forced;
  $("vb-damp-box").hidden = !forced;
  $("vb-pos-box").hidden = !forced;
  $("vb-mix-box").hidden = forced || S.mode !== "mix";
  $("vb-title").textContent = (S.system === "string" ? "String" : S.system === "ss" ? "Simply supported beam" : "Cantilever beam") + (forced ? " driven by a periodic force" : " in free vibration");
}
function syncForcedLabels() {
  $("vb-fd-out").textContent = S.fd.toFixed(2) + " f₁";
  $("vb-zeta-out").textContent = S.zeta.toFixed(2);
  $("vb-pos-out").textContent = S.pos.toFixed(2);
}
$("vb-system").addEventListener("change", (e) => {
  S.system = e.target.value; setupSystem();
  $("vb-fd").max = 1000;
  S.fd = Math.min(S.fd, fMax());
  $("vb-fd").value = Math.round(S.fd / fMax() * 1000);
  syncForcedLabels(); layout(); loop.redraw();
});
$("vb-exc").addEventListener("change", (e) => { S.exc = e.target.value; updateVisibility(); layout(); loop.redraw(); });
$("vb-mode").addEventListener("change", (e) => { S.mode = e.target.value; updateVisibility(); loop.redraw(); });
$("vb-fd").addEventListener("input", (e) => { S.fd = Math.max(0.02, +e.target.value / 1000 * fMax()); syncForcedLabels(); loop.redraw(); });
$("vb-zeta").addEventListener("input", (e) => { S.zeta = +e.target.value / 100; syncForcedLabels(); loop.redraw(); });
$("vb-pos").addEventListener("input", (e) => { S.pos = +e.target.value / 100; syncForcedLabels(); loop.redraw(); });
$("vb-play").addEventListener("click", () => { loop.toggle(); updateUI(); });
$("vb-reset").addEventListener("click", () => { S.t = 0; loop.redraw(); });
function onSpeed() { const v = +$("vb-speed").value; S.speed = 0.2 * Math.pow(25, v / 100); $("vb-speed-out").textContent = S.speed.toFixed(1) + "×"; }
$("vb-speed").addEventListener("input", onSpeed);

// mix sliders
(function buildMix() {
  const box = $("vb-mix");
  for (let n = 0; n < NM; n++) {
    const d = document.createElement("div"); d.className = "opt";
    d.innerHTML = '<label>Mode ' + (n + 1) + ' <output>' + S.mix[n].toFixed(2) + '</output></label><input type="range" min="0" max="100" value="' + Math.round(S.mix[n] * 100) + '">';
    const inp = d.querySelector("input"), out = d.querySelector("output");
    inp.addEventListener("input", () => { S.mix[n] = +inp.value / 100; out.textContent = S.mix[n].toFixed(2); loop.redraw(); });
    box.appendChild(d);
  }
})();

P.onResize(() => { layout(); loop.redraw(); });
setupSystem();
S.fd = 0.6;
$("vb-fd").value = Math.round(S.fd / fMax() * 1000);
onSpeed(); syncForcedLabels(); updateVisibility(); layout();
loop.start();

window.__sanity = function () {
  // resonance check: amplitude at f = f2 compared with midway between f1 and f2 (forced response)
  const save = S.fd;
  const a1 = respAmp(S.freq[0]), amid = respAmp((S.freq[0] + S.freq[1]) / 2), a2 = respAmp(S.freq[1]);
  S.fd = save;
  return { system: S.system, exc: S.exc, t: +S.t.toFixed(2), freqs: S.freq.map(f => +f.toFixed(3)), ampAtF1: a1, ampMid: amid, ampAtF2: a2 };
};
window.__vb = S;
})();
