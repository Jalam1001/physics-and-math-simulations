/* Theme: follows prefers-color-scheme unless the user chose light or dark (stored in localStorage "csl-theme").
   Loaded in <head> without defer so the stored choice is applied before first paint. */
(function () {
"use strict";
var KEY = "csl-theme";
var root = document.documentElement;
var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;

function stored() { try { var v = localStorage.getItem(KEY); return (v === "light" || v === "dark") ? v : null; } catch (e) { return null; } }
function systemTheme() { return mq && mq.matches ? "light" : "dark"; }
function effective() { return stored() || systemTheme(); }

function apply(theme, notify) {
  root.setAttribute("data-theme", theme);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "light" ? "#f5f7fb" : "#0b1020");
  var btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.textContent = theme === "light" ? "☾" : "☀";
    btn.setAttribute("aria-label", theme === "light" ? "Switch to dark mode" : "Switch to light mode");
    btn.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
    btn.title = theme === "light" ? "Switch to dark mode" : "Switch to light mode";
  }
  if (notify) {
    document.dispatchEvent(new CustomEvent("csl-themechange", { detail: { theme: theme } }));
    // every simulator redraws on resize, so a resize event refreshes paused canvases in the new colours
    setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 0);
  }
}

apply(effective(), false);

function addToggle() {
  var wrap = document.querySelector("header.site .wrap");
  if (!wrap || document.getElementById("theme-toggle")) return;
  var btn = document.createElement("button");
  btn.type = "button"; btn.id = "theme-toggle"; btn.className = "theme-toggle";
  btn.addEventListener("click", function () {
    var next = effective() === "light" ? "dark" : "light";
    try { localStorage.setItem(KEY, next); } catch (e) {}
    apply(next, true);
  });
  wrap.appendChild(btn);
  apply(effective(), false);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addToggle); else addToggle();

if (mq) {
  var onChange = function () { if (!stored()) apply(systemTheme(), true); };
  if (mq.addEventListener) mq.addEventListener("change", onChange); else if (mq.addListener) mq.addListener(onChange);
}
window.addEventListener("storage", function (e) { if (e.key === KEY) apply(effective(), true); });

/* Series colours (lines, markers, bodies). Dark theme keeps the original colours; light theme uses darker
   shades of the same hues so lines and markers stay readable on the light plot background. */
const SERIES = {
  "#4fd1c5": "--plot-teal", "#f6c453": "--plot-gold", "#f87171": "--plot-red", "#a78bfa": "--plot-purple",
  "#60a5fa": "--plot-blue", "#fb923c": "--plot-orange", "#f472b6": "--plot-pink", "#a3e635": "--plot-lime",
  "#34d399": "--plot-green", "#f59e0b": "--plot-amber", "#fbbf24": "--plot-yellow", "#22d3ee": "--plot-cyan",
  "#94a3b8": "--plot-slate", "#e5e7eb": "--plot-moon", "#c4b5fd": "--plot-lavender"
};
function series (c) {
  if (typeof c !== "string") return c;
  const m = /^(#[0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/.exec(c.trim());
  if (!m) return c;
  const v = SERIES[m[1].toLowerCase()];
  if (!v) return c;
  const themed = CSLTheme.color(v, m[1]);
  return m[2] && /^#[0-9a-fA-F]{6}$/.test(themed) ? themed + m[2] : themed;
};
function seriesVar (c) {
  const v = SERIES[String(c).trim().toLowerCase()];
  return v ? "var(" + v + ")" : c;
};

window.CSLTheme = {
  series: series,
  seriesVar: seriesVar,
  current: effective,
  /* Read a CSS custom property (used by canvas drawing so colours follow the theme). */
  color: function (name, fallback) {
    var v = getComputedStyle(root).getPropertyValue(name).trim();
    return v || fallback;
  },
  isLight: function () { return effective() === "light"; }
};
})();
