/* Double pendulum: Lagrangian equations integrated with RK4. */
(function () {
"use strict";
const TS = (c) => (window.CSLTheme && CSLTheme.series) ? CSLTheme.series(c) : c;
const P = window.PAMS, $ = P.$;
const canvas = $("dp-canvas"), phase = $("dp-phase");

const S = {
  m1: 1, m2: 1, l1: 1, l2: 1, g: 9.81,
  a1: 120, a2: 120, count: 3, delta: 0.001,
  pend: [], t: 0, E0: 0, speed: 1,
  trail: [], phasePts: [], showPhase: true, trails: true,
  W: 400, H: 400, PW: 400, PH: 300
};

function deriv(s) {
  const { m1, m2, l1, l2, g } = S;
  const [t1, t2, w1, w2] = s;
  const d = t1 - t2;
  const den = 2 * m1 + m2 - m2 * Math.cos(2 * d);
  const a1 = (-g * (2 * m1 + m2) * Math.sin(t1) - m2 * g * Math.sin(t1 - 2 * t2) - 2 * Math.sin(d) * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * Math.cos(d))) / (l1 * den);
  const a2 = (2 * Math.sin(d) * (w1 * w1 * l1 * (m1 + m2) + g * (m1 + m2) * Math.cos(t1) + w2 * w2 * l2 * m2 * Math.cos(d))) / (l2 * den);
  return [w1, w2, a1, a2];
}
function rk4(s, h) {
  const k1 = deriv(s);
  const k2 = deriv(s.map((v, i) => v + 0.5 * h * k1[i]));
  const k3 = deriv(s.map((v, i) => v + 0.5 * h * k2[i]));
  const k4 = deriv(s.map((v, i) => v + h * k3[i]));
  return s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
function energy(s) {
  const { m1, m2, l1, l2, g } = S;
  const [t1, t2, w1, w2] = s;
  return 0.5 * (m1 + m2) * l1 * l1 * w1 * w1 + 0.5 * m2 * l2 * l2 * w2 * w2 + m2 * l1 * l2 * w1 * w2 * Math.cos(t1 - t2)
    - (m1 + m2) * g * l1 * Math.cos(t1) - m2 * g * l2 * Math.cos(t2);
}
const D2R = Math.PI / 180;
function reset() {
  loop.pause();
  S.pend = [];
  for (let i = 0; i < S.count; i++) {
    S.pend.push([S.a1 * D2R, (S.a2 + i * S.delta) * D2R, 0, 0]);
  }
  S.t = 0;
  S.E0 = energy(S.pend[0]);
  S.trail = S.pend.map(() => []);
  S.phasePts = [];
  updateLegend(); updateUI(); loop.redraw();
}
function step(dtReal) {
  const h = 0.001;
  const simDt = dtReal * S.speed;
  let n = Math.max(1, Math.round(simDt / h));
  n = Math.min(n, 400);
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < S.pend.length; i++) S.pend[i] = rk4(S.pend[i], h);
    S.t += h;
    if (k % 4 === 0) record();
  }
  record();
}
function record() {
  S.pend.forEach((s, i) => {
    const p = pos(s);
    const tr = S.trail[i];
    tr.push(p.x2, p.y2);
    if (tr.length > 2 * 260) tr.splice(0, 2);
  });
  const s = S.pend[0];
  let th = ((s[1] + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  S.phasePts.push(th, s[3]);
  if (S.phasePts.length > 2 * 1500) S.phasePts.splice(0, 2);
}
function pos(s) {
  const x1 = S.l1 * Math.sin(s[0]), y1 = S.l1 * Math.cos(s[0]);
  return { x1, y1, x2: x1 + S.l2 * Math.sin(s[1]), y2: y1 + S.l2 * Math.cos(s[1]) };
}

/* layout */
function layout() {
  const w = Math.max(240, P.boxWidth(canvas));
  S.W = w; S.H = Math.round(Math.min(w, 520));
  canvas.style.width = S.W + "px"; canvas.style.height = S.H + "px"; canvas.style.margin = "0 auto";
  const pw = Math.max(240, P.boxWidth(phase));
  S.PW = pw; S.PH = Math.round(Math.max(220, Math.min(pw * 0.75, 380)));
  phase.style.width = S.PW + "px"; phase.style.height = S.PH + "px";
}

/* drawing */
function draw() {
  const ctx = P.fitCanvas(canvas, S.W, S.H);
  P.clear(ctx, S.W, S.H);
  const L = S.l1 + S.l2;
  const scale = Math.min(S.W, S.H) * 0.46 / L;
  const ox = S.W / 2, oy = S.H / 2;
  const X = (x) => ox + x * scale, Y = (y) => oy + y * scale;
  // reference circle
  ctx.strokeStyle = P.color("--canvas-guide", "#1c2947"); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(ox, oy, L * scale, 0, Math.PI * 2); ctx.stroke();
  // trails
  if (S.trails) {
    S.trail.forEach((tr, i) => {
      const col = TS(P.COLORS[i % P.COLORS.length]);
      const n = tr.length / 2;
      ctx.lineWidth = 1.6;
      for (let k = 1; k < n; k++) {
        ctx.strokeStyle = col; ctx.globalAlpha = 0.08 + 0.7 * k / n;
        ctx.beginPath(); ctx.moveTo(X(tr[2 * k - 2]), Y(tr[2 * k - 1])); ctx.lineTo(X(tr[2 * k]), Y(tr[2 * k + 1])); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
  }
  // pendulums: draw from last to first so the first is on top
  for (let i = S.pend.length - 1; i >= 0; i--) {
    const p = pos(S.pend[i]);
    const col = TS(P.COLORS[i % P.COLORS.length]);
    ctx.strokeStyle = i === 0 ? P.color("--canvas-rod", "#c9d4ea") : col; ctx.lineWidth = i === 0 ? 3 : 2;
    ctx.globalAlpha = i === 0 ? 1 : 0.85;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(X(p.x1), Y(p.y1)); ctx.lineTo(X(p.x2), Y(p.y2)); ctx.stroke();
    const r1 = 6 + 7 * Math.sqrt(S.m1 / 5), r2 = 6 + 7 * Math.sqrt(S.m2 / 5);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(X(p.x1), Y(p.y1), Math.min(r1, 16), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(X(p.x2), Y(p.y2), Math.min(r2, 16), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = P.color("--canvas-pivot", "#e8edf7"); ctx.beginPath(); ctx.arc(ox, oy, 4, 0, Math.PI * 2); ctx.fill();
  drawPhase();
}
function drawPhase() {
  if (!S.showPhase) return;
  const ctx = P.fitCanvas(phase, S.PW, S.PH);
  P.clear(ctx, S.PW, S.PH);
  let wmax = 1;
  for (let k = 1; k < S.phasePts.length; k += 2) wmax = Math.max(wmax, Math.abs(S.phasePts[k]));
  wmax *= 1.15;
  const A = P.axes(ctx, S.PW, S.PH, { x0: -Math.PI, x1: Math.PI, y0: -wmax, y1: wmax, xlabel: "θ₂ (rad)", ylabel: "ω₂ (rad/s)",
    xticks: [-3.14, -1.57, 0, 1.57, 3.14], fmtX: (t) => t.toFixed(2).replace(/0$/, "") });
  ctx.save(); ctx.beginPath(); ctx.rect(A.m.l, A.m.t, A.pw, A.ph); ctx.clip();
  ctx.fillStyle = "rgba(79,209,197,0.75)";
  for (let k = 0; k < S.phasePts.length; k += 2) {
    ctx.fillRect(A.X(S.phasePts[k]) - 1, A.Y(S.phasePts[k + 1]) - 1, 2.2, 2.2);
  }
  if (S.phasePts.length) {
    const k = S.phasePts.length - 2;
    ctx.fillStyle = TS("#f6c453"); ctx.beginPath(); ctx.arc(A.X(S.phasePts[k]), A.Y(S.phasePts[k + 1]), 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

const deg = (r) => { let d = r / D2R; d = ((d + 180) % 360 + 360) % 360 - 180; return d; };
function updateUI() {
  const s = S.pend[0];
  $("dp-time").textContent = S.t.toFixed(2);
  $("dp-th1").textContent = deg(s[0]).toFixed(1) + "°";
  $("dp-th2").textContent = deg(s[1]).toFixed(1) + "°";
  const E = energy(s);
  $("dp-e").textContent = E.toFixed(3) + " J";
  const scaleE = Math.max(Math.abs(S.E0), 1e-9);
  $("dp-drift").textContent = (Math.abs(E - S.E0) / scaleE).toExponential(1);
  if (S.pend.length > 1) {
    const q = S.pend[1];
    const sep = Math.hypot(angDiff(s[0], q[0]), angDiff(s[1], q[1])) / D2R;
    $("dp-sep").textContent = sep < 0.01 ? sep.toExponential(2) + "°" : sep.toFixed(2) + "°";
  } else $("dp-sep").textContent = "–";
  $("dp-play").textContent = loop.running ? "❚❚ Pause" : (S.t > 0 ? "▶ Resume" : "▶ Play");
  $("dp-status").textContent = loop.running ? "Running…" : (S.t > 0 ? "Paused at t = " + S.t.toFixed(2) + " s." : "Press Play to start.");
}
function angDiff(a, b) { let d = a - b; return Math.atan2(Math.sin(d), Math.cos(d)); }
function updateLegend() {
  $("dp-legend").innerHTML = S.pend.map((_, i) => '<span><i style="background:' + CSLTheme.seriesVar(P.COLORS[i % P.COLORS.length]) + '"></i>#' + (i + 1) + (i ? " (+" + +(i * S.delta).toPrecision(2) + "°)" : "") + "</span>").join("");
}

const loop = P.createLoop(step, () => { draw(); updateUI(); }, () => updateUI());

/* controls */
$("dp-play").addEventListener("click", () => { loop.toggle(); updateUI(); });
$("dp-reset").addEventListener("click", reset);
$("dp-flip").addEventListener("click", () => { S.delta = -S.delta; reset(); });
function onSpeed() { const v = +$("dp-speed").value; S.speed = 0.2 * Math.pow(20, v / 100); $("dp-speed-out").textContent = S.speed.toFixed(1) + "×"; }
$("dp-speed").addEventListener("input", onSpeed);

function syncLabels() {
  $("dp-m1-out").textContent = S.m1.toFixed(1) + " kg"; $("dp-m2-out").textContent = S.m2.toFixed(1) + " kg";
  $("dp-l1-out").textContent = S.l1.toFixed(1) + " m"; $("dp-l2-out").textContent = S.l2.toFixed(1) + " m";
  $("dp-a1-out").textContent = S.a1.toFixed(0) + "°"; $("dp-a2-out").textContent = S.a2.toFixed(0) + "°";
  $("dp-g-out").textContent = S.g.toFixed(2) + " m/s²"; $("dp-count-out").textContent = S.count;
  $("dp-m1").value = Math.round(S.m1 * 10); $("dp-m2").value = Math.round(S.m2 * 10);
  $("dp-l1").value = Math.round(S.l1 * 10); $("dp-l2").value = Math.round(S.l2 * 10);
  $("dp-a1").value = Math.round(S.a1); $("dp-a2").value = Math.round(S.a2);
  $("dp-g").value = Math.round(S.g * 10); $("dp-count").value = S.count;
}
const bind = (id, fn) => $(id).addEventListener("input", (e) => { fn(+e.target.value); syncLabels(); reset(); });
bind("dp-m1", v => S.m1 = v / 10);
bind("dp-m2", v => S.m2 = v / 10);
bind("dp-l1", v => S.l1 = v / 10);
bind("dp-l2", v => S.l2 = v / 10);
bind("dp-a1", v => S.a1 = v);
bind("dp-a2", v => S.a2 = v);
bind("dp-g", v => S.g = v / 10);
bind("dp-count", v => S.count = v);
$("dp-delta").addEventListener("change", (e) => { S.delta = +e.target.value; reset(); });
$("dp-preset").addEventListener("change", (e) => {
  const p = e.target.value;
  if (p === "chaos") { S.a1 = 120; S.a2 = 120; }
  if (p === "small") { S.a1 = 10; S.a2 = 10; }
  if (p === "flip") { S.a1 = 90; S.a2 = 180; }
  syncLabels(); reset();
});
$("dp-show-phase").addEventListener("change", (e) => { S.showPhase = e.target.checked; $("dp-phase-box").hidden = !S.showPhase; layout(); loop.redraw(); });
$("dp-trails").addEventListener("change", (e) => { S.trails = e.target.checked; loop.redraw(); });

/* drag bobs to set angles */
let drag = null;
function pointerPos(ev) {
  const r = canvas.getBoundingClientRect();
  const L = S.l1 + S.l2, scale = Math.min(S.W, S.H) * 0.46 / L;
  return { x: (ev.clientX - r.left - S.W / 2) / scale, y: (ev.clientY - r.top - S.H / 2) / scale };
}
canvas.addEventListener("pointerdown", (ev) => {
  const q = pointerPos(ev);
  const p = pos(S.pend[0]);
  const d1 = Math.hypot(q.x - p.x1, q.y - p.y1), d2 = Math.hypot(q.x - p.x2, q.y - p.y2);
  drag = d1 < d2 ? 1 : 2;
  canvas.setPointerCapture(ev.pointerId);
  loop.pause();
  moveDrag(q);
});
function moveDrag(q) {
  if (drag === 1) S.a1 = Math.atan2(q.x, q.y) / D2R;
  else { const p = pos(S.pend[0]); S.a2 = Math.atan2(q.x - p.x1, q.y - p.y1) / D2R; }
  syncLabels(); reset();
}
canvas.addEventListener("pointermove", (ev) => { if (drag) moveDrag(pointerPos(ev)); });
canvas.addEventListener("pointerup", () => { drag = null; });
canvas.addEventListener("pointercancel", () => { drag = null; });

P.onResize(() => { layout(); loop.redraw(); });
onSpeed(); syncLabels(); layout(); reset();

window.__sanity = function () {
  const E = energy(S.pend[0]);
  return { t: +S.t.toFixed(2), energyDrift: Math.abs(E - S.E0) / Math.abs(S.E0), sepDeg: S.pend.length > 1 ? Math.hypot(angDiff(S.pend[0][0], S.pend[1][0]), angDiff(S.pend[0][1], S.pend[1][1])) / D2R : null };
};
window.__dp = S;
})();
