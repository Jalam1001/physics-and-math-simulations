/* Landing page: category cards and the "All simulations" browser, driven by data/*.json.
   Filters can be set in the URL: ?category=C.02&concept=chaos&q=ising (also accepts a category slug),
   or in the hash: #concept=chaos. Changing a filter updates the URL without reloading. */
(function () {
"use strict";
/* The cards and the full simulation list are pre-rendered by tools/build_static.js; this script only enhances
   them (motifs, filters, search). Written in ES5 so older Android browsers keep the static content if it fails. */
var V = "20261229b";
try {
if (!window.fetch || !window.Promise) throw new Error("fetch or Promise not supported");
var ROOT = document.body.getAttribute("data-root") || "./";

function getJSON(name) {
  return fetch(ROOT + "data/" + name + ".json?v=" + V).then(function (r) { if (!r.ok) throw new Error(name + " " + r.status); return r.json(); });
}
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function catById(cats, id) { for (var i = 0; i < cats.length; i++) if (cats[i].id === id) return cats[i]; return null; }
function conceptById(concepts, id) { for (var i = 0; i < concepts.length; i++) if (concepts[i].id === id) return concepts[i]; return null; }
function statusLabel(st) { return st === "planned" ? "Planned" : "Active"; }
function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }

Promise.all([getJSON("categories"), getJSON("simulations"), getJSON("concepts")]).then(function (d) {
  renderCategories(d[0], d[1]);
  initBrowser(d[0], d[1], d[2]);
  var br = document.getElementById("browser");
  if (br) br.className += " js-ready";
}).catch(function (e) {
  // the pre-rendered cards and list stay in place
  if (window.console && console.warn) console.warn("Metadata not loaded:", e.message);
});

/* ---------------- category cards ---------------- */
function renderCategories(cats, sims) {
  var box = document.getElementById("cat-cards");
  if (!box) return;
  box.textContent = "";
  cats.forEach(function (c) {
    var primary = sims.filter(function (s) { return s.primary === c.id && s.status !== "planned"; });
    var cross = sims.filter(function (s) { return s.primary !== c.id && (s.crossLinks || []).indexOf(c.id) >= 0 && s.status !== "planned"; });
    var a = el("a", "cat-card cat-" + c.slug);
    a.href = ROOT + c.slug + "/";
    a.setAttribute("data-category", c.id);

    var motif = el("div", "cat-motif");
    motif.innerHTML = window.CSLMotifs ? window.CSLMotifs.render(c.slug) : "";
    a.appendChild(motif);

    var body = el("div", "cat-body");
    var top = el("div", "cat-top");
    top.appendChild(el("span", "tag", c.id));
    var pill = el("span", "status-pill" + (c.status === "planned" ? " planned" : ""), statusLabel(c.status));
    top.appendChild(pill);
    body.appendChild(top);
    body.appendChild(el("h3", null, c.title));
    body.appendChild(el("p", "cat-desc", c.description));

    var meta = el("div", "cat-counts");
    var pc = el("span", "count-primary", plural(primary.length, "simulation", "simulations"));
    pc.setAttribute("data-primary-count", String(primary.length));
    meta.appendChild(pc);
    if (cross.length) {
      var cc = el("span", "count-cross", " · " + cross.length + " cross-linked");
      cc.setAttribute("data-cross-count", String(cross.length));
      meta.appendChild(cc);
    }
    body.appendChild(meta);
    body.appendChild(el("span", "go", c.status === "planned" && !primary.length && !cross.length ? "See what is planned →" : "Open category →"));
    a.appendChild(body);
    box.appendChild(a);
  });
}

/* ---------------- all simulations browser ---------------- */
function readFilters(cats, concepts) {
  var params = new URLSearchParams(location.search);
  var hash = location.hash.replace(/^#/, "");
  if (hash.indexOf("=") >= 0) {
    var hp = new URLSearchParams(hash);
    ["category", "concept", "q"].forEach(function (k) { if (!params.has(k) && hp.has(k)) params.set(k, hp.get(k)); });
  }
  var f = { category: "", concept: "", q: (params.get("q") || "").trim() };
  var cat = (params.get("category") || "").trim();
  if (cat) {
    for (var i = 0; i < cats.length; i++) if (cats[i].id.toLowerCase() === cat.toLowerCase() || cats[i].slug === cat.toLowerCase()) f.category = cats[i].id;
  }
  var con = (params.get("concept") || "").trim().toLowerCase();
  if (con && conceptById(concepts, con)) f.concept = con;
  return f;
}

function initBrowser(cats, sims, concepts) {
  var state = readFilters(cats, concepts);
  var catBox = document.getElementById("filter-categories");
  var conBox = document.getElementById("filter-concepts");
  var list = document.getElementById("sim-results");
  var count = document.getElementById("result-count");
  var search = document.getElementById("sim-search");
  var clear = document.getElementById("clear-filters");
  if (!catBox || !conBox || !list) return;

  function chip(label, pressed, onClick, extra) {
    var b = el("button", "chip-btn" + (extra ? " " + extra : ""), label);
    b.type = "button";
    b.setAttribute("aria-pressed", pressed ? "true" : "false");
    b.addEventListener("click", onClick);
    return b;
  }

  function writeURL() {
    var p = new URLSearchParams();
    if (state.category) p.set("category", state.category);
    if (state.concept) p.set("concept", state.concept);
    if (state.q) p.set("q", state.q);
    var qs = p.toString();
    var url = location.pathname + (qs ? "?" + qs : "") + (location.hash && location.hash.indexOf("=") < 0 ? location.hash : "");
    try { history.replaceState(null, "", url); } catch (e) {}
  }

  function matches(s) {
    if (state.category && s.primary !== state.category && (s.crossLinks || []).indexOf(state.category) < 0) return false;
    if (state.concept && (s.concepts || []).indexOf(state.concept) < 0) return false;
    if (state.q) {
      var q = state.q.toLowerCase();
      var words = [s.title, s.summary || ""].concat((s.concepts || []).map(function (c) { var k = conceptById(concepts, c); return k ? k.label : c; }));
      var cat = catById(cats, s.primary);
      if (cat) words.push(cat.title, cat.id);
      if (words.join(" ").toLowerCase().indexOf(q) < 0) return false;
    }
    return true;
  }

  function renderChips() {
    catBox.textContent = "";
    catBox.appendChild(chip("All categories", !state.category, function () { state.category = ""; update(); }));
    cats.forEach(function (c) {
      var b = chip(c.id + " " + c.title, state.category === c.id, function () { state.category = state.category === c.id ? "" : c.id; update(); }, "cat-" + c.slug);
      b.setAttribute("data-filter-category", c.id);
      catBox.appendChild(b);
    });
    conBox.textContent = "";
    conBox.appendChild(chip("All concepts", !state.concept, function () { state.concept = ""; update(); }));
    concepts.forEach(function (k) {
      var n = sims.filter(function (s) { return (s.concepts || []).indexOf(k.id) >= 0; }).length;
      var b = chip(k.label, state.concept === k.id, function () { state.concept = state.concept === k.id ? "" : k.id; update(); });
      b.setAttribute("data-filter-concept", k.id);
      b.title = k.description + " (" + plural(n, "simulation", "simulations") + ")";
      conBox.appendChild(b);
    });
  }

  function conceptChip(cid, linkable) {
    var k = conceptById(concepts, cid);
    if (!linkable) return el("span", "chip", k ? k.label : cid);
    var a = el("a", "chip chip-link", k ? k.label : cid);
    a.href = ROOT + "?concept=" + encodeURIComponent(cid) + "#all-simulations";
    if (k) a.title = k.description;
    return a;
  }

  function renderResults() {
    list.textContent = "";
    var shown = sims.filter(matches);
    shown.forEach(function (s) {
      var li = el("li", "sim-result");
      var main = el("div", "sim-result-main");
      var h = el("h3");
      var a = el("a", null, s.title);
      a.href = ROOT + s.path;
      h.appendChild(a);
      main.appendChild(h);
      if (s.summary) main.appendChild(el("p", "sim-summary", s.summary));
      var chips = el("div", "chips result-chips");
      var cat = catById(cats, s.primary);
      if (cat) {
        var ca = el("a", "chip chip-link chip-cat cat-" + cat.slug, cat.id + " " + cat.title);
        ca.href = ROOT + cat.slug + "/";
        chips.appendChild(ca);
      }
      (s.crossLinks || []).forEach(function (id) {
        var c = catById(cats, id);
        if (!c) return;
        var x = el("a", "chip chip-link chip-cross", "Also in " + c.id);
        x.href = ROOT + c.slug + "/";
        x.title = "Cross-linked from " + c.id + " " + c.title;
        chips.appendChild(x);
      });
      (s.concepts || []).forEach(function (cid) { chips.appendChild(conceptChip(cid, true)); });
      main.appendChild(chips);
      li.appendChild(main);
      list.appendChild(li);
    });
    if (!shown.length) list.appendChild(el("li", "no-results", "No simulations match these filters."));
    var filtered = state.category || state.concept || state.q;
    count.textContent = filtered ? shown.length + " of " + sims.length + " simulations" : plural(sims.length, "simulation", "simulations");
    clear.hidden = !filtered;
  }

  function update() {
    if (search.value !== state.q) search.value = state.q;
    renderChips();
    renderResults();
    writeURL();
  }

  search.value = state.q;
  search.addEventListener("input", function () { state.q = search.value.trim(); renderResults(); writeURL(); });
  clear.addEventListener("click", function () { state = { category: "", concept: "", q: "" }; update(); search.focus(); });
  window.addEventListener("popstate", function () { state = readFilters(cats, concepts); update(); });
  update();

  // expose for tests
  window.CSLBrowser = { state: function () { return { category: state.category, concept: state.concept, q: state.q }; } };
}
} catch (err) { if (window.console && console.warn) console.warn("landing.js stopped:", err && err.message); }
})();
