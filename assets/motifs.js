/* Representative scientific motifs for category cards (inline SVG, theme-aware through CSS variables).
   Decorative only: each SVG is aria-hidden. Colours come from --cat-accent and the canvas variables. */
(function () {
"use strict";
function svg(inner, cls) {
  return '<svg class="motif ' + (cls || "") + '" viewBox="0 0 240 120" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' + inner + "</svg>";
}
function wave(x0, x1, mid, amp, k, phase) {
  var d = "";
  for (var x = x0; x <= x1; x += 3) {
    var y = mid - amp * Math.sin(k * (x - x0) + phase);
    d += (d ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return d;
}
var M = {};

/* C.01: travelling wave above an elliptical orbit */
M["physics-mathematics"] = function () {
  var s = '<path class="m-grid" d="M12 40 H228"/>';
  s += '<path class="m-accent" d="' + wave(12, 228, 40, 20, 0.058, 0) + '" fill="none"/>';
  s += '<path class="m-accent2" d="' + wave(12, 228, 40, 9, 0.058, 1.2) + '" fill="none" opacity=".7"/>';
  s += '<ellipse class="m-line" cx="120" cy="90" rx="78" ry="20" fill="none"/>';
  s += '<circle class="m-accent2-fill" cx="98" cy="90" r="6"/>';
  s += '<circle class="m-accent-fill" cx="190" cy="97" r="4"/>';
  s += '<path class="m-line" d="M150 72 L158 74 L152 79" fill="none"/>';
  return svg(s);
};

/* C.02: lattice of cells with clustered domains (Ising-like) */
M["complex-systems"] = function () {
  var cols = 18, rows = 8, s = "";
  for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
    var v = Math.sin(i * 0.9 + j * 0.4) + Math.cos(j * 1.3 - i * 0.25) + 0.6 * Math.sin(i * 0.35 + j * 0.8);
    var on = v > 0.15;
    s += '<rect x="' + (14 + i * 12) + '" y="' + (12 + j * 12.5) + '" width="9.5" height="10" rx="2" class="' + (on ? "m-accent-fill" : "m-cell") + '"/>';
  }
  return svg(s);
};

/* C.03: 2x2 payoff matrix */
M["game-theory"] = function () {
  var s = '<text class="m-label" x="112" y="22" text-anchor="middle">C</text><text class="m-label" x="180" y="22" text-anchor="middle">D</text>';
  s += '<text class="m-label" x="52" y="56" text-anchor="middle">C</text><text class="m-label" x="52" y="98" text-anchor="middle">D</text>';
  var cells = [[76, 30, "3, 3", true], [144, 30, "0, 5", false], [76, 72, "5, 0", false], [144, 72, "1, 1", false]];
  cells.forEach(function (c) {
    s += '<rect x="' + c[0] + '" y="' + c[1] + '" width="64" height="38" rx="6" class="' + (c[3] ? "m-accent-soft" : "m-cell") + '"/>';
    s += '<text class="m-value" x="' + (c[0] + 32) + '" y="' + (c[1] + 24) + '" text-anchor="middle">' + c[2] + "</text>";
  });
  return svg(s);
};

/* C.04: binary entropy curve H(p) with bit squares */
M["information-theory"] = function () {
  var d = "", x0 = 40, x1 = 200, base = 104, top = 22;
  for (var i = 0; i <= 60; i++) {
    var p = i / 60, h = (p <= 0 || p >= 1) ? 0 : -(p * Math.log(p) + (1 - p) * Math.log(1 - p)) / Math.log(2);
    var x = x0 + (x1 - x0) * p, y = base - (base - top) * h;
    d += (d ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
  }
  var s = '<path class="m-line" d="M' + x0 + " " + base + " H" + x1 + ' M' + x0 + " " + base + " V" + top + '"/>';
  s += '<path class="m-accent" d="' + d + '" fill="none"/>';
  s += '<circle class="m-accent2-fill" cx="120" cy="' + top + '" r="3.5"/>';
  var bits = [1, 0, 1, 1, 0, 0, 1, 0];
  bits.forEach(function (b, k) {
    s += '<rect x="' + (206) + '" y="' + (14 + k * 12) + '" width="9" height="9" rx="2" class="' + (b ? "m-accent-fill" : "m-cell") + '"/>';
    s += '<rect x="' + (220) + '" y="' + (14 + k * 12) + '" width="9" height="9" rx="2" class="' + (b ? "m-cell" : "m-accent2-fill") + '"/>';
  });
  s += '<text class="m-label" x="' + x0 + '" y="117" text-anchor="middle">0</text><text class="m-label" x="120" y="117" text-anchor="middle">p</text><text class="m-label" x="' + x1 + '" y="117" text-anchor="middle">1</text>';
  return svg(s);
};

/* C.05: agent grid with a path and value arrows */
M["reinforcement-learning"] = function () {
  var cols = 8, rows = 4, s = "", cw = 26, ch = 25;
  for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
    s += '<rect x="' + (16 + i * cw) + '" y="' + (10 + j * ch) + '" width="' + (cw - 3) + '" height="' + (ch - 3) + '" rx="3" class="m-cell"/>';
  }
  function cx(i) { return 16 + i * cw + (cw - 3) / 2; }
  function cy(j) { return 10 + j * ch + (ch - 3) / 2; }
  var path = [[0, 3], [1, 3], [1, 2], [2, 2], [3, 2], [3, 1], [4, 1], [5, 1], [5, 0], [6, 0], [7, 0]];
  var d = path.map(function (p, k) { return (k ? "L" : "M") + cx(p[0]) + " " + cy(p[1]); }).join(" ");
  s += '<path class="m-accent" d="' + d + '" fill="none"/>';
  for (var k = 0; k < path.length - 1; k++) {
    var a = path[k], b = path[k + 1];
    var mx = (cx(a[0]) + cx(b[0])) / 2, my = (cy(a[1]) + cy(b[1])) / 2;
    var ang = Math.atan2(cy(b[1]) - cy(a[1]), cx(b[0]) - cx(a[0])) * 180 / Math.PI;
    s += '<path class="m-accent-fill" d="M-4 -3.5 L4 0 L-4 3.5 Z" transform="translate(' + mx + " " + my + ") rotate(" + ang.toFixed(1) + ')"/>';
  }
  s += '<circle class="m-accent2-fill" cx="' + cx(0) + '" cy="' + cy(3) + '" r="6"/>';
  s += '<rect class="m-goal" x="' + (cx(7) - 7) + '" y="' + (cy(0) - 7) + '" width="14" height="14" rx="3"/>';
  return svg(s);
};

window.CSLMotifs = {
  render: function (slug) { return (M[slug] || M["physics-mathematics"])(); }
};
})();
