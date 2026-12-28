// To add a simulator: create its folder (e.g. pendulum/index.html) and add one entry below.
const SIMULATORS = [
  {
    title: "Monte Carlo Simulation",
    href: "monte-carlo/",
    topic: "Probability & Statistics",
    description: "Estimate π by dropping random points into a square with a quarter circle, and watch the estimate converge as the number of points grows.",
    thumb: "monte-carlo"
  },
  {
    title: "Markov Chain Simulation",
    href: "markov-chain/",
    topic: "Probability & Statistics",
    description: "Watch a token hop between states of a Markov chain, and see how visit fractions settle to the stationary distribution.",
    thumb: "markov-chain"
  },
  {
    title: "Schrödinger Equation Simulation",
    href: "schrodinger/",
    topic: "Quantum",
    description: "Watch quantum wave packets move, spread, tunnel through barriers and slosh between states, by solving the Schrödinger equation numerically.",
    thumb: "schrodinger"
  },
  {
    title: "Double Pendulum",
    href: "double-pendulum/",
    topic: "Mechanics",
    description: "Two linked pendulums that start almost identically, then diverge: deterministic chaos, with an energy check and a phase-space plot.",
    thumb: "double-pendulum"
  },
  {
    title: "Vibrating String and Beam",
    href: "vibrating-string-beam/",
    topic: "Waves",
    description: "Standing waves and normal modes of a string and of simply supported and cantilever beams, with forced vibration, resonance curves and damping.",
    thumb: "vibrating-string-beam"
  },
  {
    title: "Wave Interference",
    href: "wave-interference/",
    topic: "Waves",
    description: "A 2D ripple tank with two draggable sources, plus double-slit and single-slit diffraction with the screen intensity compared with theory.",
    thumb: "wave-interference"
  },
  {
    title: "Heat Diffusion",
    href: "heat-diffusion/",
    topic: "Thermal",
    description: "Solve the 2D heat equation on a plate: paint hot and cold regions, choose insulated or fixed-temperature edges, and try hot-spot, two-plate and cooling-fin presets.",
    thumb: "heat-diffusion"
  },
  {
    title: "Ising Model",
    href: "ising-model/",
    topic: "Statistical",
    description: "Two-dimensional Ising model simulated with Metropolis Monte Carlo: watch the order–disorder transition near Tc ≈ 2.269, with temperature and field sliders and live magnetization and energy plots.",
    thumb: "ising-model"
  },
  {
    title: "Orbits and the N-Body Problem",
    href: "orbits-n-body/",
    topic: "Astronomy",
    description: "Gravitational N-body motion with velocity Verlet: Kepler ellipses with equal-area sectors, the figure-eight three-body orbit, Sun–Earth–Moon, and a gravity slingshot.",
    thumb: "orbits-n-body"
  },
  {
    title: "Projectile Motion with Drag",
    href: "projectile-drag/",
    topic: "Mechanics",
    description: "Vacuum parabola compared with linear and quadratic air drag (RK4), with a range-versus-angle plot showing the optimum launch angle dropping below 45°.",
    thumb: "projectile-drag"
  },
  // Example of a future entry:
  // { title: "Pendulum", href: "pendulum/", tag: "Mechanics", description: "...", thumb: "pendulum" },
  { title: "More simulators coming soon", soon: true, tag: "Coming soon",
    description: "New physics and math simulators will be added here." }
];

  const THUMBS = {
    "double-pendulum": () => '<line x1="160" y1="30" x2="160" y2="30" stroke="#8ea3cc"/>' +
      '<path d="M120 150 Q150 60 200 95 Q240 125 215 160 Q190 175 170 140" fill="none" stroke="#f6c453" stroke-opacity="0.5" stroke-width="2"/>' +
      '<line x1="160" y1="30" x2="205" y2="85" stroke="#8ea3cc" stroke-width="3"/><line x1="205" y1="85" x2="170" y2="140" stroke="#8ea3cc" stroke-width="3"/>' +
      '<circle cx="160" cy="30" r="5" fill="#e8edf7"/><circle cx="205" cy="85" r="11" fill="#4fd1c5"/><circle cx="170" cy="140" r="11" fill="#f87171"/>' +
      '<line x1="160" y1="30" x2="118" y2="80" stroke="#8ea3cc" stroke-width="2" stroke-dasharray="4 3"/><line x1="118" y1="80" x2="140" y2="135" stroke="#8ea3cc" stroke-width="2" stroke-dasharray="4 3"/>' +
      '<circle cx="118" cy="80" r="9" fill="none" stroke="#4fd1c5" stroke-width="2"/><circle cx="140" cy="135" r="9" fill="none" stroke="#f87171" stroke-width="2"/>',
    "vibrating-string-beam": () => {
      let a = '', b = '', c = '';
      for (let i = 0; i <= 120; i++) { const x = 30 + 260 * i / 120, u = i / 120;
        a += (i ? ' L' : 'M') + x.toFixed(1) + ' ' + (55 - 28 * Math.sin(Math.PI * u)).toFixed(1);
        b += (i ? ' L' : 'M') + x.toFixed(1) + ' ' + (100 - 24 * Math.sin(2 * Math.PI * u)).toFixed(1);
        c += (i ? ' L' : 'M') + x.toFixed(1) + ' ' + (150 - 30 * Math.sin(3 * Math.PI * u)).toFixed(1); }
      return '<path d="' + a + '" fill="none" stroke="#4fd1c5" stroke-width="3"/><path d="' + b + '" fill="none" stroke="#f6c453" stroke-width="3"/><path d="' + c + '" fill="none" stroke="#a78bfa" stroke-width="3"/>' +
        '<line x1="30" y1="20" x2="30" y2="170" stroke="#8ea3cc" stroke-width="3"/><line x1="290" y1="20" x2="290" y2="170" stroke="#8ea3cc" stroke-width="3"/>'; },
    "wave-interference": () => {
      let s = '';
      for (const [cx, cy] of [[120, 90], [200, 90]]) for (let r = 10; r <= 110; r += 14)
        s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#4fd1c5" stroke-opacity="' + (0.8 - r / 150).toFixed(2) + '" stroke-width="2"/>';
      return s + '<circle cx="120" cy="90" r="5" fill="#f6c453"/><circle cx="200" cy="90" r="5" fill="#f6c453"/>'; },
    "heat-diffusion": () => {
      const cols = ['#1e3a8a', '#1d4ed8', '#0ea5e9', '#22d3ee', '#facc15', '#fb923c', '#ef4444'];
      let s = '';
      for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) {
        const x = i / 15, y = j / 8; const d = Math.hypot(x - 0.5, (y - 0.5) * 1.6);
        const t = Math.max(0, 1 - d * 1.6) * 0.7 + 0.3 * Math.exp(-((x - 0.15) ** 2 + (y - 0.8) ** 2) * 20);
        s += '<rect x="' + (30 + i * 16.5) + '" y="' + (12 + j * 17.5) + '" width="15.5" height="16.5" fill="' + cols[Math.min(6, Math.floor(t * 7))] + '"/>';
      }
      return s; },
    "ising-model": () => {
      let s = 11, out = '';
      const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 20; i++) for (let j = 0; j < 10; j++) {
        const up = i < 9 ? rnd() < 0.85 : i < 12 ? rnd() < 0.5 : rnd() < 0.2;
        out += '<rect x="' + (30 + i * 13) + '" y="' + (22 + j * 13.5) + '" width="12" height="12.5" fill="' + (up ? '#f87171' : '#60a5fa') + '"/>';
      }
      return out; },
    "orbits-n-body": () => '<ellipse cx="165" cy="90" rx="120" ry="62" fill="none" stroke="#4fd1c5" stroke-width="2.5"/>' +
      '<path d="M165 90 L285 90 A120 62 0 0 1 240 140 Z" fill="#f6c453" fill-opacity="0.25"/>' +
      '<circle cx="185" cy="90" r="14" fill="#f6c453"/><circle cx="70" cy="120" r="7" fill="#60a5fa"/>',
    "projectile-drag": () => {
      const curve = (k, col, dash) => { let d = ''; for (let i = 0; i <= 80; i++) { const u = i / 80; const x = 30 + 260 * u * (1 - k * u); const y = 160 - 130 * 4 * u * (1 - u) * (1 - 0.6 * k * u) * (k ? 0.8 : 1); d += (i ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
        return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="3"' + (dash ? ' stroke-dasharray="7 5"' : '') + '/>'; };
      return curve(0, '#f6c453', true) + curve(0.35, '#4fd1c5', false) + curve(0.6, '#f87171', false) + '<line x1="20" y1="160" x2="300" y2="160" stroke="#8ea3cc" stroke-width="2"/>'; }
  };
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

const TOPIC_ORDER = ["Mechanics", "Waves", "Thermal", "Probability & Statistics", "Statistical", "Quantum", "Astronomy"];

function makeCard(s) {
  const el = document.createElement(s.soon ? "div" : "a");
  el.className = "card" + (s.soon ? " soon" : "");
  if (!s.soon) el.href = s.href;
  el.innerHTML = thumbSVG(s.thumb) +
    '<div class="body"><span class="tag"></span><h3></h3><p></p>' + (s.soon ? "" : '<div class="go">Open simulator →</div>') + '</div>';
  el.querySelector(".tag").textContent = s.topic || s.tag || "";
  el.querySelector("h3").textContent = s.title;
  el.querySelector(".body p").textContent = s.description || "";
  return el;
}

(function render() {
  const root = document.getElementById("sim-grid");
  const topics = TOPIC_ORDER.concat([...new Set(SIMULATORS.filter(s => !s.soon).map(s => s.topic || s.tag))].filter(t => !TOPIC_ORDER.includes(t)));
  for (const topic of topics) {
    const items = SIMULATORS.filter(s => !s.soon && (s.topic || s.tag) === topic);
    if (!items.length) continue;
    const sec = document.createElement("section");
    sec.className = "topic";
    const h = document.createElement("h2");
    h.textContent = topic;
    const grid = document.createElement("div");
    grid.className = "grid";
    items.forEach(s => grid.appendChild(makeCard(s)));
    sec.appendChild(h); sec.appendChild(grid);
    root.appendChild(sec);
  }
  const soon = SIMULATORS.filter(s => s.soon);
  if (soon.length) {
    const grid = document.createElement("div");
    grid.className = "grid";
    soon.forEach(s => grid.appendChild(makeCard(s)));
    root.appendChild(grid);
  }
})();
