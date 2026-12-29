/* Shared helpers for simulator pages: canvas DPR setup, formatting, KaTeX init, animation loop. */
(function () {
"use strict";
const PAMS = {};
PAMS.$ = (id) => document.getElementById(id);

/* Size a canvas for its CSS box and devicePixelRatio (capped at 2). Returns the 2D context in CSS pixels. */
PAMS.fitCanvas = function (canvas, cssW, cssH) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(cssW * dpr)), h = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
};

/* Width available inside a .canvas-box */
PAMS.boxWidth = function (canvas) { return canvas.parentElement.getBoundingClientRect().width - 16; };

PAMS.fmt = function (x, d) { return (x === null || x === undefined || !isFinite(x)) ? "–" : x.toFixed(d === undefined ? 3 : d); };
PAMS.fmtSci = function (x) {
  if (x === null || !isFinite(x)) return "–";
  if (x === 0) return "0";
  const a = Math.abs(x);
  if (a >= 0.001 && a < 10000) return x.toFixed(4);
  return x.toExponential(2);
};
PAMS.niceStep = function (x) {
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(x, 1e-12))));
  const n = x / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
};
PAMS.clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* Palette used across simulators */
PAMS.COLORS = ["#4fd1c5", "#f6c453", "#f87171", "#a78bfa", "#60a5fa", "#fb923c", "#f472b6", "#a3e635"];
PAMS.BG = "#0d1528";

/* Clear a canvas with the plot background */
/* Theme colour from a CSS variable (falls back to the original dark-theme colour). */
PAMS.color = function (name, fallback) {
  if (window.CSLTheme) return window.CSLTheme.color(name, fallback);
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
};
PAMS.clear = function (ctx, w, h) { ctx.fillStyle = PAMS.color("--canvas-bg", PAMS.BG); ctx.fillRect(0, 0, w, h); };

/* Draw axes with ticks. opts: {m:{l,r,t,b}, x0,x1,y0,y1, xlabel, ylabel, xlog, fs} returns {X, Y, pw, ph, m} */
PAMS.axes = function (ctx, w, h, o) {
  const fs = o.fs || (w < 380 ? 11 : 12);
  const m = o.m || { l: 44, r: 12, t: 12, b: 32 };
  const pw = w - m.l - m.r, ph = h - m.t - m.b;
  const X = o.xlog ? (x) => m.l + (Math.log10(Math.max(x, 1e-12)) - Math.log10(o.x0)) / (Math.log10(o.x1) - Math.log10(o.x0)) * pw
                   : (x) => m.l + (x - o.x0) / (o.x1 - o.x0) * pw;
  const Y = (y) => m.t + (1 - (y - o.y0) / (o.y1 - o.y0)) * ph;
  ctx.font = fs + "px system-ui, sans-serif"; ctx.lineWidth = 1;
  ctx.strokeStyle = PAMS.color("--canvas-grid", "#22304f"); ctx.fillStyle = PAMS.color("--canvas-text", "#a3b1cc");
  // y ticks
  ctx.textAlign = "right"; ctx.textBaseline = "middle";
  const ys = o.yticks || PAMS.ticks(o.y0, o.y1, o.ny || 5);
  for (const t of ys) {
    const y = Y(t);
    ctx.beginPath(); ctx.moveTo(m.l, y); ctx.lineTo(m.l + pw, y); ctx.stroke();
    ctx.fillText(o.fmtY ? o.fmtY(t) : PAMS.tickLabel(t), m.l - 5, y);
  }
  // x ticks
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  const xs = o.xticks || PAMS.ticks(o.x0, o.x1, o.nx || (w < 380 ? 5 : 8));
  for (const t of xs) {
    const x = X(t);
    ctx.beginPath(); ctx.moveTo(x, m.t); ctx.lineTo(x, m.t + ph); ctx.stroke();
    ctx.fillText(o.fmtX ? o.fmtX(t) : PAMS.tickLabel(t), x, m.t + ph + 5);
  }
  if (o.xlabel) { ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillText(o.xlabel, m.l + pw / 2, h - 1); }
  if (o.ylabel) {
    ctx.save(); ctx.translate(11, m.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(o.ylabel, 0, 0); ctx.restore();
  }
  ctx.strokeStyle = PAMS.color("--canvas-axis", "#3a4c78");
  ctx.strokeRect(m.l + 0.5, m.t + 0.5, pw, ph);
  return { X, Y, pw, ph, m, fs };
};
PAMS.ticks = function (a, b, n) {
  const s = PAMS.niceStep((b - a) / n), out = [];
  for (let t = Math.ceil(a / s - 1e-9) * s; t <= b + 1e-9; t += s) out.push(Math.abs(t) < 1e-12 ? 0 : t);
  return out;
};
PAMS.tickLabel = function (t) {
  const a = Math.abs(t);
  if (a !== 0 && (a >= 10000 || a < 0.001)) return t.toExponential(0);
  return String(+t.toFixed(3));
};

/* Simple animation loop helper: calls step(dtSeconds) while running, then draw(). Pauses when tab hidden. */
PAMS.createLoop = function (step, draw, onPause) {
  let running = false, raf = 0, last = 0;
  function frame(ts) {
    raf = 0;
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;
    if (running) step(dt);
    draw();
    if (running) raf = requestAnimationFrame(frame);
  }
  function schedule() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  document.addEventListener("visibilitychange", () => { if (document.hidden && running) { running = false; if (onPause) onPause(); } });
  return {
    start() { running = true; schedule(); },
    pause() { running = false; schedule(); },
    toggle() { running ? this.pause() : this.start(); return running; },
    get running() { return running; },
    redraw() { schedule(); }
  };
};

/* Re-layout on resize/orientation change (debounced) */
PAMS.onResize = function (fn) {
  let t = 0;
  const h = () => { clearTimeout(t); t = setTimeout(fn, 120); };
  window.addEventListener("resize", h);
  window.addEventListener("orientationchange", () => setTimeout(fn, 200));
};

/* KaTeX auto-render */
PAMS.renderMath = function () {
  if (window.renderMathInElement) {
    renderMathInElement(document.body, {
      delimiters: [
        { left: "\\[", right: "\\]", display: true },
        { left: "\\(", right: "\\)", display: false }
      ],
      throwOnError: false
    });
  }
};
document.addEventListener("DOMContentLoaded", PAMS.renderMath);

window.PAMS = PAMS;
})();
