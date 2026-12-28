// To add a simulator: create its folder (e.g. pendulum/index.html) and add one entry below.
const SIMULATORS = [
  {
    title: "Monte Carlo Simulation",
    href: "monte-carlo/",
    tag: "Probability & Statistics",
    description: "Estimate π by dropping random points into a square with a quarter circle, and watch the estimate converge as the number of points grows.",
    thumb: "monte-carlo"
  },
  // Example of a future entry:
  // { title: "Pendulum", href: "pendulum/", tag: "Mechanics", description: "...", thumb: "pendulum" },
  { title: "More simulators coming soon", soon: true, tag: "Coming soon",
    description: "New physics and math simulators will be added here." }
];

function thumbSVG(kind) {
  if (kind === "monte-carlo") {
    // deterministic decorative scatter of points
    let s = 7, pts = "";
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const L = 160, X0 = 80, Y0 = 170;
    for (let i = 0; i < 170; i++) {
      const x = rnd(), y = rnd();
      const inside = x * x + y * y <= 1;
      pts += '<circle cx="' + (X0 + x * L).toFixed(1) + '" cy="' + (Y0 - y * L).toFixed(1) + '" r="2.6" fill="' + (inside ? "#34d399" : "#f87171") + '"/>';
    }
    return '<svg class="thumb" viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Random points in a square with a quarter circle">' +
      '<rect width="320" height="180" fill="#111a30"/>' +
      '<path d="M' + X0 + ' ' + Y0 + ' L' + X0 + ' ' + (Y0 - L) + ' A' + L + ' ' + L + ' 0 0 1 ' + (X0 + L) + ' ' + Y0 + ' Z" fill="#34d399" fill-opacity="0.08"/>' +
      pts +
      '<rect x="' + X0 + '" y="' + (Y0 - L) + '" width="' + L + '" height="' + L + '" fill="none" stroke="#4fd1c5" stroke-width="2"/>' +
      '<path d="M' + X0 + ' ' + (Y0 - L) + ' A' + L + ' ' + L + ' 0 0 1 ' + (X0 + L) + ' ' + Y0 + '" fill="none" stroke="#f6c453" stroke-width="2.5"/>' +
      '</svg>';
  }
  return '<svg class="thumb" viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="320" height="180" fill="#111a30"/>' +
    '<text x="160" y="100" font-size="40" text-anchor="middle" fill="#26365c" font-family="sans-serif">?</text></svg>';
}

(function render() {
  const grid = document.getElementById("sim-grid");
  for (const s of SIMULATORS) {
    const el = document.createElement(s.soon ? "div" : "a");
    el.className = "card" + (s.soon ? " soon" : "");
    if (!s.soon) el.href = s.href;
    el.innerHTML = thumbSVG(s.thumb) +
      '<div class="body"><span class="tag"></span><h3></h3><p></p>' + (s.soon ? "" : '<div class="go">Open simulator →</div>') + '</div>';
    el.querySelector(".tag").textContent = s.tag || "";
    el.querySelector("h3").textContent = s.title;
    el.querySelector(".body p").textContent = s.description || "";
    grid.appendChild(el);
  }
})();
