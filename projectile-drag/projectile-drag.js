/* Projectile motion: vacuum, linear drag, quadratic drag. RK4. SI units, g = 9.81. */
(function () {
"use strict";
const TS = (c) => (window.CSLTheme && CSLTheme.series) ? CSLTheme.series(c) : c;
const P = window.PAMS, $ = P.$;
const canvas = $("pj-canvas"), rangeC = $("pj-range");
const g = 9.81;
const S = {
  angle: 45, v0: 30, m: 1.0, b: 0.15, c: 0.02, speed: 1,
  t: 0, paths: [[], [], []], done: [false, false, false], state: [],
  results: [], curves: null, W: 360, H: 270, RW: 360, RH: 230
};
const COLS = ["#94a3b8", "#34d399", "#fb923c"];
// slider mappings
const bOf = (v) => v / 100 * 0.5;          // 0 .. 0.5 kg/s
const cOf = (v) => v / 100 * 0.05;         // 0 .. 0.05 kg/m

function deriv(s, model) {
  const vx = s[2], vy = s[3];
  let ax = 0, ay = -g;
  if (model === 1) { ax -= S.b * vx / S.m; ay -= S.b * vy / S.m; }
  else if (model === 2) { const sp = Math.hypot(vx, vy); ax -= S.c * sp * vx / S.m; ay -= S.c * sp * vy / S.m; }
  return [vx, vy, ax, ay];
}
function rk4(s, h, model) {
  const k1 = deriv(s, model);
  const s2 = s.map((v, i) => v + 0.5 * h * k1[i]);
  const k2 = deriv(s2, model);
  const s3 = s.map((v, i) => v + 0.5 * h * k2[i]);
  const k3 = deriv(s3, model);
  const s4 = s.map((v, i) => v + h * k3[i]);
  const k4 = deriv(s4, model);
  return s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
/* fly one projectile; returns path and landing stats */
function fly(angleDeg, model, h) {
  h = h || 0.005;
  const a = angleDeg * Math.PI / 180;
  let s = [0, 0, S.v0 * Math.cos(a), S.v0 * Math.sin(a)];
  const path = [[0, 0]];
  let t = 0, ymax = 0;
  for (let k = 0; k < 200000; k++) {
    const sn = rk4(s, h, model);
    t += h;
    if (sn[1] > ymax) ymax = sn[1];
    if (sn[1] < 0 && t > h) {
      const f = s[1] / (s[1] - sn[1]);
      const xl = s[0] + f * (sn[0] - s[0]);
      path.push([xl, 0]);
      return { path, range: xl, hmax: ymax, flight: t - h + f * h };
    }
    s = sn;
    path.push([s[0], s[1]]);
    if (s[0] > 1e6) break;
  }
  return { path, range: s[0], hmax: ymax, flight: t };
}
function computeAll() {
  S.results = [0, 1, 2].map((m) => fly(S.angle, m));
  // range vs angle curves, every 1 degree
  S.curves = [0, 1, 2].map((m) => {
    const pts = [];
    for (let a = 1; a <= 89; a++) pts.push([a, fly(a, m, 0.01).range]);
    return pts;
  });
  S.opt = S.curves.map((pts) => pts.reduce((best, p) => p[1] > best[1] ? p : best, pts[0])[0]);
}
function reset() {
  S.t = 0;
  S.paths = [[], [], []];
  S.done = [false, false, false];
  const a = S.angle * Math.PI / 180;
  S.state = [0, 1, 2].map(() => [0, 0, S.v0 * Math.cos(a), S.v0 * Math.sin(a)]);
  S.prev = S.state.map((s) => s.slice());
  computeAll();
}
const DT = 0.004;
function step(dtReal) {
  const adv = Math.min(0.1, dtReal) * S.speed * 1.2;
  let left = adv;
  while (left > 1e-9) {
    const h = Math.min(DT, left);
    left -= h;
    let any = false;
    for (let m = 0; m < 3; m++) {
      if (S.done[m]) continue;
      any = true;
      const s = S.state[m];
      const sn = rk4(s, h, m);
      if (sn[1] < 0 && S.t + h > h) {
        const f = s[1] / (s[1] - sn[1]);
        S.paths[m].push([s[0] + f * (sn[0] - s[0]), 0, S.t + f * h]);
        S.done[m] = true;
      } else {
        S.state[m] = sn;
        S.paths[m].push([sn[0], sn[1]]);
      }
    }
    S.t += h;
    if (!any) break;
  }
}

function layout() {
  S.W = Math.max(240, P.boxWidth(canvas));
  S.H = Math.round(Math.max(220, Math.min(340, S.W * 0.66)));
  S.RW = Math.max(240, P.boxWidth(rangeC));
  S.RH = 230;
}
function draw() {
  const ctx = P.fitCanvas(canvas, S.W, S.H);
  P.clear(ctx, S.W, S.H);
  let xmax = 1, ymax = 1;
  for (const r of S.results) { xmax = Math.max(xmax, r.range); ymax = Math.max(ymax, r.hmax); }
  xmax *= 1.08; ymax = Math.max(ymax * 1.2, xmax * 0.25);
  const ax = P.axes(ctx, S.W, S.H, { x0: 0, x1: xmax, y0: 0, y1: ymax, xlabel: "x (m)", ylabel: "y (m)" });
  // full predicted trajectories faint
  S.results.forEach((r, m) => {
    ctx.strokeStyle = TS(COLS[m]); ctx.globalAlpha = 0.3; ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]); ctx.beginPath();
    r.path.forEach((p, k) => { const x = ax.X(p[0]), y = ax.Y(Math.max(0, p[1])); if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  });
  // animated paths
  for (let m = 0; m < 3; m++) {
    const pts = S.paths[m];
    ctx.strokeStyle = TS(COLS[m]); ctx.lineWidth = 2.2; ctx.beginPath();
    ctx.moveTo(ax.X(0), ax.Y(0));
    for (const p of pts) ctx.lineTo(ax.X(p[0]), ax.Y(Math.max(0, p[1])));
    ctx.stroke();
    let pos;
    if (S.done[m]) pos = pts.length ? pts[pts.length - 1] : [0, 0];
    else pos = [S.state[m][0], S.state[m][1]];
    ctx.fillStyle = TS(COLS[m]);
    ctx.beginPath(); ctx.arc(ax.X(pos[0]), ax.Y(Math.max(0, pos[1])), 5, 0, Math.PI * 2); ctx.fill();
  }
  drawRange();
}
function drawRange() {
  const ctx = P.fitCanvas(rangeC, S.RW, S.RH);
  P.clear(ctx, S.RW, S.RH);
  let rmax = 1;
  for (const c of S.curves) for (const p of c) rmax = Math.max(rmax, p[1]);
  const ax = P.axes(ctx, S.RW, S.RH, { x0: 0, x1: 90, y0: 0, y1: rmax * 1.1, xlabel: "launch angle (degrees)", ylabel: "range (m)", xticks: [0, 15, 30, 45, 60, 75, 90] });
  ctx.strokeStyle = P.color("--canvas-marker-45", "rgba(255,255,255,0.3)"); ctx.setLineDash([3, 4]);
  ctx.beginPath(); ctx.moveTo(ax.X(45), ax.Y(0)); ctx.lineTo(ax.X(45), ax.Y(rmax * 1.1)); ctx.stroke();
  ctx.setLineDash([]);
  S.curves.forEach((c, m) => {
    ctx.strokeStyle = TS(COLS[m]); ctx.lineWidth = 2; ctx.beginPath();
    c.forEach((p, k) => { const x = ax.X(p[0]), y = ax.Y(p[1]); if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
    const best = c.find((p) => p[0] === S.opt[m]);
    ctx.fillStyle = TS(COLS[m]);
    ctx.beginPath(); ctx.arc(ax.X(best[0]), ax.Y(best[1]), 4.5, 0, Math.PI * 2); ctx.fill();
  });
  // current angle marker
  ctx.strokeStyle = "rgba(250,204,21,0.8)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(ax.X(S.angle), ax.Y(0)); ctx.lineTo(ax.X(S.angle), ax.Y(rmax * 1.1)); ctx.stroke();
}
function fmtM(x) { return x.toFixed(1) + " m"; }
function updateUI() {
  $("pj-time").textContent = S.t.toFixed(2) + " s";
  $("pj-r0").textContent = fmtM(S.results[0].range);
  $("pj-r1").textContent = fmtM(S.results[1].range);
  $("pj-r2").textContent = fmtM(S.results[2].range);
  $("pj-o1").textContent = S.opt[1] + "°";
  $("pj-o2").textContent = S.opt[2] + "°";
  $("pj-play").textContent = loop.running ? "❚❚ Pause" : "▶ Launch";
}
const loop = P.createLoop(step, () => { draw(); updateUI(); }, () => updateUI());

$("pj-play").addEventListener("click", () => { loop.toggle(); updateUI(); });
$("pj-reset").addEventListener("click", () => { reset(); if (!loop.running) loop.start(); updateUI(); loop.redraw(); });
function bind(id, fn, out) {
  $(id).addEventListener("input", (e) => { fn(+e.target.value); reset(); loop.redraw(); updateUI(); });
}
bind("pj-angle", (v) => { S.angle = v; $("pj-angle-out").textContent = v + "°"; });
bind("pj-speed0", (v) => { S.v0 = v; $("pj-speed0-out").textContent = v + " m/s"; });
bind("pj-mass", (v) => { S.m = v / 10; $("pj-mass-out").textContent = S.m.toFixed(1) + " kg"; });
bind("pj-b", (v) => { S.b = bOf(v); $("pj-b-out").textContent = S.b.toFixed(3) + " kg/s"; });
bind("pj-c", (v) => { S.c = cOf(v); $("pj-c-out").textContent = S.c.toFixed(4) + " kg/m"; });
function onSpeed() { const v = +$("pj-speed").value; S.speed = 0.2 * Math.pow(25, v / 100); $("pj-speed-out").textContent = S.speed.toFixed(1) + "×"; }
$("pj-speed").addEventListener("input", onSpeed);

P.onResize(() => { layout(); loop.redraw(); });
$("pj-b-out").textContent = S.b.toFixed(3) + " kg/s";
$("pj-c-out").textContent = S.c.toFixed(4) + " kg/m";
onSpeed(); layout(); reset(); loop.start();

window.__sanity = function () {
  const vac = S.results[0].range;
  const exact = S.v0 * S.v0 * Math.sin(2 * S.angle * Math.PI / 180) / g;
  return {
    vacuumRange: +vac.toFixed(3), vacuumExact: +exact.toFixed(3),
    optVacuum: S.opt[0], optLinear: S.opt[1], optQuadratic: S.opt[2],
    rangeLinear: +S.results[1].range.toFixed(2), rangeQuadratic: +S.results[2].range.toFixed(2),
    t: +S.t.toFixed(2)
  };
};
})();
