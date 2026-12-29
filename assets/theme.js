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
    btn.textContent = theme === "light" ? "☾ Dark" : "☀ Light";
    btn.setAttribute("aria-label", theme === "light" ? "Switch to dark mode" : "Switch to light mode");
    btn.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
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

window.CSLTheme = {
  current: effective,
  /* Read a CSS custom property (used by canvas drawing so colours follow the theme). */
  color: function (name, fallback) {
    var v = getComputedStyle(root).getPropertyValue(name).trim();
    return v || fallback;
  },
  isLight: function () { return effective() === "light"; }
};
})();
