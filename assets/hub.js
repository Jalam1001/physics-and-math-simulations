// To add a simulator: create its folder (e.g. pendulum/index.html) and add one entry below.
const SIMULATORS = [
  {
    title: "Monte Carlo Simulation",
    href: "monte-carlo/",
    tag: "Probability & Statistics",
    description: "Estimate π by dropping random points into a square with a quarter circle, and watch the estimate converge as the number of points grows.",
    thumb: "monte-carlo"
  },
  {
    title: "Markov Chain Simulation",
    href: "markov-chain/",
    tag: "Probability & Statistics",
    description: "Watch a token hop between states of a Markov chain, and see how visit fractions settle to the stationary distribution.",
    thumb: "markov-chain"
  },
  {
    title: "Schrödinger Equation Simulation",
    href: "schrodinger/",
    tag: "Quantum Mechanics",
    description: "Watch quantum wave packets move, spread, tunnel through barriers and slosh between states, by solving the Schrödinger equation numerically.",
    thumb: "schrodinger"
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
  if (kind === "markov-chain") {
    const node = (x, y, c, t) => '<circle cx="' + x + '" cy="' + y + '" r="24" fill="#1b2847" stroke="' + c + '" stroke-width="3"/>' +
      '<text x="' + x + '" y="' + (y + 5) + '" font-size="13" text-anchor="middle" fill="#e8edf7" font-family="sans-serif">' + t + '</text>';
    const arrow = (d, w) => '<path d="' + d + '" fill="none" stroke="#8ea3cc" stroke-width="' + w + '" marker-end="url(#ah)"/>';
    return '<svg class="thumb" viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Markov chain state diagram">' +
      '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#8ea3cc"/></marker></defs>' +
      '<rect width="320" height="180" fill="#111a30"/>' +
      arrow('M84 62 Q160 30 232 60', 5) + arrow('M232 80 Q160 112 88 84', 3) +
      arrow('M62 112 Q80 170 160 150 Q200 140 236 116', 2.5) + arrow('M262 110 Q300 160 250 150', 2) +
      arrow('M160 36 a16 16 0 1 1 -1 0', 4) +
      node(60, 80, '#4fd1c5', 'Sunny') + node(258, 80, '#f6c453', 'Cloudy') + node(160, 140, '#f87171', 'Rainy') +
      '</svg>';
  }
  if (kind === "schrodinger") {
    const X = (x) => 160 + x * 3.6, Y = (y) => 160 - y * 120;
    let d = '';
    for (let i = 0; i <= 160; i++) {
      const x = -40 + 80 * i / 160;
      const p = Math.exp(-((x + 21) ** 2) / (2 * 5.5 ** 2)) + 0.32 * Math.exp(-((x - 21) ** 2) / (2 * 4.5 ** 2));
      d += (i ? ' L' : 'M') + X(x).toFixed(1) + ' ' + Y(p).toFixed(1);
    }
    const barrier = 'M' + X(-0.6).toFixed(1) + ' 160 L' + X(-0.6).toFixed(1) + ' 50 L' + X(0.6).toFixed(1) + ' 50 L' + X(0.6).toFixed(1) + ' 160 Z';
    return '<svg class="thumb" viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Wave packet tunneling through a barrier">' +
      '<rect width="320" height="180" fill="#111a30"/>' +
      '<path d="' + barrier + '" fill="#a78bfa" fill-opacity="0.35" stroke="#a78bfa"/>' +
      '<path d="' + d + ' L' + X(40).toFixed(1) + ' 160 L' + X(-40).toFixed(1) + ' 160 Z" fill="#4fd1c5" fill-opacity="0.35"/>' +
      '<path d="' + d + '" fill="none" stroke="#4fd1c5" stroke-width="2.5"/>' +
      '<line x1="16" y1="160" x2="304" y2="160" stroke="#3a4c78" stroke-width="1.5"/>' +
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
