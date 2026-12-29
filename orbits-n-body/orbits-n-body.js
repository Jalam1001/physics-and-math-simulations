/* Gravitational N-body problem, velocity Verlet, G = 1. */
(function () {
"use strict";
const TS = (c) => (window.CSLTheme && CSLTheme.series) ? CSLTheme.series(c) : c;
const P = window.PAMS, $ = P.$;
const canvas = $("ob-canvas");
const G = 1, EPS2 = 1e-6;
const S = {
  b: [], preset: "ellipse", t: 0, speed: 1, trailLen: 300,
  areas: true, trails: true, W: 360, H: 360,
  view: { cx: 0, cy: 0, scale: 100 },
  E0: 0, L0: 0, dt: 0.002, sub: 8,
  sectors: [], sectorClock: 0, sectorStart: null
};
const COLORS = ["#fbbf24", "#60a5fa", "#f472b6", "#34d399", "#fb923c", "#a78bfa", "#22d3ee", "#f87171"];

function body(m, x, y, vx, vy, r, color, name) {
  return { m, x, y, vx, vy, ax: 0, ay: 0, r: r || 4, color: color || COLORS[0], name: name || "", trail: [] };
}
function recenter() {
  let M = 0, cx = 0, cy = 0, px = 0, py = 0;
  for (const b of S.b) { M += b.m; cx += b.m * b.x; cy += b.m * b.y; px += b.m * b.vx; py += b.m * b.vy; }
  cx /= M; cy /= M; px /= M; py /= M;
  for (const b of S.b) { b.x -= cx; b.y -= cy; b.vx -= px; b.vy -= py; }
}
function loadPreset() {
  S.t = 0; S.sectors = []; S.sectorClock = 0; S.sectorStart = null;
  if (S.preset === "ellipse") {
    // heavy star + planet on an ellipse, e ~ 0.6
    const M = 1, a = 1, e = 0.6;
    const rp = a * (1 - e);
    const vp = Math.sqrt(G * M * (1 + e) / (a * (1 - e)));
    S.b = [body(M, 0, 0, 0, 0, 9, "#fbbf24", "star"), body(0.001, rp, 0, 0, vp, 5, "#60a5fa", "planet")];
    S.dt = 0.002; S.view = { cx: -a * e, cy: 0, scale: 0 };
    S.extent = 1.25 * a * (1 + e);
  } else if (S.preset === "eight") {
    const x = 0.97000436, y = -0.24308753, vx = 0.4662036850, vy = 0.4323657300;
    S.b = [body(1, x, y, vx, vy, 6, "#fbbf24"), body(1, -x, -y, vx, vy, 6, "#60a5fa"), body(1, 0, 0, -2 * vx, -2 * vy, 6, "#f472b6")];
    S.dt = 0.001; S.extent = 1.35;
  } else if (S.preset === "sem") {
    // scaled: Sun 1, Earth 3e-3 at r=1, Moon 3.7e-5 at distance 0.09 from Earth (exaggerated for visibility)
    const MS = 1, ME = 0.003, MM = 0.000037, dEM = 0.11;
    const vE = Math.sqrt(G * MS);
    const vM = Math.sqrt(G * (ME + MM) / dEM);
    S.b = [body(MS, 0, 0, 0, 0, 10, "#fbbf24", "Sun"),
           body(ME, 1, 0, 0, vE, 5, "#60a5fa", "Earth"),
           body(MM, 1 + dEM, 0, 0, vE + vM, 3, "#e5e7eb", "Moon")];
    S.dt = 0.0004; S.extent = 1.3;
  } else if (S.preset === "sling") {
    // planet moving to the left; probe approaches from ahead-left and swings behind it, gaining speed in the inertial frame
    const Mp = 0.02;
    S.b = [body(Mp, 0.6, 0, -0.35, 0, 9, "#fb923c", "planet"),
           body(1e-6, -1.2, -0.28, 0.55, 0.12, 4, "#22d3ee", "probe")];
    S.dt = 0.002; S.extent = 1.8;
  }
  recenter();
  computeAcc();
  const q = conserved(); S.E0 = q.E; S.L0 = q.L;
  fitView();
}
function computeAcc() {
  const b = S.b, n = b.length;
  for (let i = 0; i < n; i++) { b[i].ax = 0; b[i].ay = 0; }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const dx = b[j].x - b[i].x, dy = b[j].y - b[i].y;
    const r2 = dx * dx + dy * dy + EPS2;
    const inv = G / (r2 * Math.sqrt(r2));
    b[i].ax += inv * b[j].m * dx; b[i].ay += inv * b[j].m * dy;
    b[j].ax -= inv * b[i].m * dx; b[j].ay -= inv * b[i].m * dy;
  }
}
function verlet(dt) {
  const b = S.b;
  for (const p of b) {
    p.x += p.vx * dt + 0.5 * p.ax * dt * dt;
    p.y += p.vy * dt + 0.5 * p.ay * dt * dt;
    p.vx += 0.5 * p.ax * dt; p.vy += 0.5 * p.ay * dt;
  }
  computeAcc();
  for (const p of b) { p.vx += 0.5 * p.ax * dt; p.vy += 0.5 * p.ay * dt; }
}
function conserved() {
  const b = S.b; let E = 0, L = 0;
  for (let i = 0; i < b.length; i++) {
    E += 0.5 * b[i].m * (b[i].vx ** 2 + b[i].vy ** 2);
    L += b[i].m * (b[i].x * b[i].vy - b[i].y * b[i].vx);
    for (let j = i + 1; j < b.length; j++) {
      const r = Math.hypot(b[j].x - b[i].x, b[j].y - b[i].y);
      E -= G * b[i].m * b[j].m / Math.sqrt(r * r + EPS2);
    }
  }
  return { E, L };
}
function recordTrails() {
  for (const p of S.b) {
    p.trail.push(p.x, p.y);
    const max = S.trailLen * 2;
    if (p.trail.length > max) p.trail.splice(0, p.trail.length - max);
  }
}
/* equal areas: for ellipse preset, record sectors swept in equal time intervals */
function updateSectors(dtSim) {
  if (S.preset !== "ellipse" || S.b.length < 2) return;
  const period = 2 * Math.PI; // a=1, GM=1
  const slice = period / 12;
  const star = S.b[0], pl = S.b[1];
  if (!S.sectorStart) S.sectorStart = { pts: [[pl.x - star.x, pl.y - star.y]] };
  S.sectorStart.pts.push([pl.x - star.x, pl.y - star.y]);
  S.sectorClock += dtSim;
  if (S.sectorClock >= slice) {
    S.sectors.push(S.sectorStart.pts);
    if (S.sectors.length > 12) S.sectors.shift();
    S.sectorStart = { pts: [[pl.x - star.x, pl.y - star.y]] };
    S.sectorClock = 0;
  }
}
function step(dtReal) {
  const total = S.speed * dtReal * (S.preset === "eight" ? 1.2 : S.preset === "sem" ? 1.5 : 1.0);
  const n = Math.max(1, Math.ceil(total / S.dt));
  const h = total / n;
  const every = Math.max(1, Math.floor(n / 4));
  for (let k = 0; k < n; k++) {
    verlet(h);
    updateSectors(h);
    if (k % every === 0) recordTrails();
  }
  S.t += total;
  recordTrails();
}
function fitView() {
  S.view.scale = (Math.min(S.W, S.H) / 2 - 14) / S.extent;
  S.view.cx = 0; S.view.cy = 0;
  if (S.preset === "ellipse") S.view.cx = -0.6; // centre the ellipse (focus offset by a*e)
}
function toScreen(x, y) { return [S.W / 2 + (x - S.view.cx) * S.view.scale, S.H / 2 - (y - S.view.cy) * S.view.scale]; }
function fromScreen(px, py) { return [S.view.cx + (px - S.W / 2) / S.view.scale, S.view.cy - (py - S.H / 2) / S.view.scale]; }

function layout() {
  const w = Math.max(240, P.boxWidth(canvas));
  S.W = Math.min(w, 560); S.H = S.W;
  canvas.style.width = S.W + "px"; canvas.style.height = S.W + "px"; canvas.style.margin = "0 auto";
  fitView();
}
function draw() {
  const ctx = P.fitCanvas(canvas, S.W, S.H);
  P.clear(ctx, S.W, S.H);
  // equal-area sectors
  if (S.areas && S.preset === "ellipse" && S.b.length >= 2) {
    const star = S.b[0];
    const [sx, sy] = toScreen(star.x, star.y);
    S.sectors.forEach((pts, k) => {
      ctx.beginPath(); ctx.moveTo(sx, sy);
      for (const [x, y] of pts) { const [px, py] = toScreen(star.x + x, star.y + y); ctx.lineTo(px, py); }
      ctx.closePath();
      ctx.fillStyle = k % 2 ? "rgba(167,139,250,0.28)" : "rgba(167,139,250,0.14)";
      ctx.fill();
    });
  }
  // trails
  if (S.trails) {
    for (const p of S.b) {
      const tr = p.trail, m = tr.length / 2;
      if (m < 2) continue;
      ctx.strokeStyle = TS(p.color); ctx.lineWidth = 1.4;
      for (let k = 1; k < m; k++) {
        ctx.globalAlpha = 0.15 + 0.7 * (k / m);
        const [x0, y0] = toScreen(tr[2 * k - 2], tr[2 * k - 1]);
        const [x1, y1] = toScreen(tr[2 * k], tr[2 * k + 1]);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  // bodies
  for (const p of S.b) {
    const [x, y] = toScreen(p.x, p.y);
    ctx.fillStyle = TS(p.color);
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  // drag preview
  if (drag) {
    ctx.strokeStyle = P.color("--canvas-drag", "#f8fafc"); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(drag.x0, drag.y0); ctx.lineTo(drag.x1, drag.y1); ctx.stroke();
    ctx.fillStyle = P.color("--canvas-drag", "#f8fafc"); ctx.beginPath(); ctx.arc(drag.x0, drag.y0, 4, 0, Math.PI * 2); ctx.fill();
  }
}
function updateUI() {
  const q = conserved();
  $("ob-time").textContent = S.t.toFixed(2);
  $("ob-n").textContent = S.b.length;
  $("ob-energy").textContent = P.fmtSci(q.E);
  const dE = Math.abs(S.E0) > 1e-12 ? Math.abs((q.E - S.E0) / S.E0) : Math.abs(q.E - S.E0);
  $("ob-drift").textContent = dE.toExponential(1);
  $("ob-L").textContent = P.fmtSci(q.L);
  const dL = Math.abs(S.L0) > 1e-9 ? Math.abs((q.L - S.L0) / S.L0) : Math.abs(q.L - S.L0);
  $("ob-Ldrift").textContent = dL.toExponential(1);
  $("ob-play").textContent = loop.running ? "❚❚ Pause" : "▶ Play";
  $("ob-status").textContent = loop.running ? "Running…" : "Paused.";
}
const loop = P.createLoop(step, () => { draw(); updateUI(); }, () => updateUI());

/* tap / drag to add a body */
let drag = null;
function local(ev) { const r = canvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
canvas.addEventListener("pointerdown", (ev) => { const [x, y] = local(ev); drag = { x0: x, y0: y, x1: x, y1: y }; canvas.setPointerCapture(ev.pointerId); });
canvas.addEventListener("pointermove", (ev) => { if (!drag) return; const [x, y] = local(ev); drag.x1 = x; drag.y1 = y; loop.redraw(); });
canvas.addEventListener("pointerup", () => {
  if (!drag) return;
  const [x, y] = fromScreen(drag.x0, drag.y0);
  // velocity proportional to drag vector (screen px -> simulation units), 60 px ~ 0.5 units
  const vx = (drag.x1 - drag.x0) / 120, vy = -(drag.y1 - drag.y0) / 120;
  const k = S.b.length;
  S.b.push(body(0.001, x, y, vx, vy, 4, COLORS[k % COLORS.length]));
  drag = null;
  computeAcc();
  const q = conserved(); S.E0 = q.E; S.L0 = q.L;
  loop.redraw();
});
canvas.addEventListener("pointercancel", () => { drag = null; });

$("ob-play").addEventListener("click", () => { loop.toggle(); updateUI(); });
$("ob-reset").addEventListener("click", () => { loadPreset(); loop.redraw(); });
$("ob-preset").addEventListener("change", (e) => { S.preset = e.target.value; loadPreset(); loop.redraw(); });
$("ob-areas").addEventListener("change", (e) => { S.areas = e.target.checked; loop.redraw(); });
$("ob-trails").addEventListener("change", (e) => { S.trails = e.target.checked; loop.redraw(); });
$("ob-trail").addEventListener("input", (e) => { S.trailLen = +e.target.value; $("ob-trail-out").textContent = S.trailLen; });
function onSpeed() { const v = +$("ob-speed").value; S.speed = 0.2 * Math.pow(25, v / 100); $("ob-speed-out").textContent = S.speed.toFixed(1) + "×"; }
$("ob-speed").addEventListener("input", onSpeed);

P.onResize(() => { layout(); loop.redraw(); });
$("ob-trail-out").textContent = S.trailLen;
onSpeed(); layout(); loadPreset(); loop.start();

/* sanity: energy drift of the figure-eight over one period (T ≈ 6.3259), and ellipse energy drift */
window.__sanity = function () {
  const save = { preset: S.preset, b: S.b, t: S.t, E0: S.E0, L0: S.L0, sectors: S.sectors, sectorClock: S.sectorClock, sectorStart: S.sectorStart };
  const run = (preset, T) => {
    S.preset = preset; loadPreset();
    const E0 = conserved().E;
    const h = S.dt; const n = Math.round(T / h);
    let maxDrift = 0;
    for (let k = 0; k < n; k++) { verlet(h); if (k % 50 === 0) maxDrift = Math.max(maxDrift, Math.abs((conserved().E - E0) / E0)); }
    const b = S.b;
    return { drift: maxDrift, E0 };
  };
  const eight = run("eight", 6.3259);
  const close = Math.hypot(S.b[0].x - 0.97000436, S.b[0].y + 0.24308753);
  const ell = run("ellipse", 2 * Math.PI);
  Object.assign(S, save); fitView(); loop.redraw();
  return { eightEnergyDrift: eight.drift.toExponential(2), eightReturnDistance: +close.toFixed(4), ellipseEnergyDrift: ell.drift.toExponential(2) };
};
})();
