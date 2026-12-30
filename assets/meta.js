/* Metadata-driven navigation: breadcrumbs, Experiment, References and Connections sections,
   and category landing pages. Data: data/categories.json, data/simulations.json, data/concepts.json.
   Pages opt in with <body data-sim="<id>"> or <body data-category="<slug>">. */
(function () {
"use strict";
/* Category pages are pre-rendered by tools/build_static.js, so if anything below fails (old browser, cached
   script, blocked fetch) the static content stays visible. Written in ES5 for older Android browsers. */
var V = "20261229b";
try {
var body = document.body;
var simId = body.getAttribute("data-sim");
var catSlug = body.getAttribute("data-category");
if ((!simId && !catSlug) || !window.fetch || !window.Promise) return;
var ROOT = body.getAttribute("data-root") || (simId ? "../" : "../");

function getJSON(name) {
  return fetch(ROOT + "data/" + name + ".json?v=" + V).then(function (r) { if (!r.ok) throw new Error(name + " " + r.status); return r.json(); });
}
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function link(href, text, cls) { var a = el("a", cls, text); a.href = href; return a; }
function catById(cats, id) { for (var i = 0; i < cats.length; i++) if (cats[i].id === id) return cats[i]; return null; }
function simById(sims, id) { for (var i = 0; i < sims.length; i++) if (sims[i].id === id) return sims[i]; return null; }
function inCategory(s, id) { return s.primary === id || (s.crossLinks || []).indexOf(id) >= 0; }

Promise.all([getJSON("categories"), getJSON("simulations"), getJSON("concepts")]).then(function (d) {
  var cats = d[0], sims = d[1], concepts = d[2];
  try {
    if (simId) renderSim(cats, sims, concepts);
    if (catSlug) renderCategory(cats, sims, concepts);
  } catch (err) { if (window.console && console.warn) console.warn("Metadata rendering stopped:", err && err.message); }
}).catch(function (e) {
  // metadata is an enhancement; the page itself keeps working without it
  if (window.console && console.warn) console.warn("Metadata not loaded:", e.message);
});

/* ---------------- simulation pages ---------------- */
function renderSim(cats, sims, concepts) {
  var sim = simById(sims, simId);
  if (!sim) return;
  var cat = catById(cats, sim.primary);

  // breadcrumbs: Laboratory › Category › Simulation
  var crumbs = document.querySelector(".crumbs");
  if (crumbs && cat) {
    crumbs.textContent = "";
    crumbs.setAttribute("aria-label", "Breadcrumb");
    crumbs.appendChild(link(ROOT, "Computational Science Laboratory"));
    crumbs.appendChild(el("span", "sep", " › "));
    crumbs.appendChild(link(ROOT + cat.slug + "/", cat.id + " " + cat.title));
    crumbs.appendChild(el("span", "sep", " › "));
    var cur = el("span", null, sim.title); cur.setAttribute("aria-current", "page");
    crumbs.appendChild(cur);
  }

  var main = document.querySelector("main");
  var simSection = document.getElementById("simulation");
  var n = main.querySelectorAll("section.block").length;

  function section(id, title) {
    n++;
    var s = el("section", "block"); s.id = id;
    var h = el("h2"); h.appendChild(el("span", "num", String(n))); h.appendChild(document.createTextNode(title));
    s.appendChild(h);
    main.appendChild(s);
    var toc = document.querySelector("ul.toc");
    if (toc) { var li = el("li"); li.appendChild(link("#" + id, n + " · " + title)); toc.appendChild(li); }
    return s;
  }

  // Experiment
  if (sim.experiments && sim.experiments.length) {
    var ex = section("experiment", "Experiment");
    ex.appendChild(el("p", null, "Guided investigations to try in the interactive simulation:"));
    var ol = el("ol", "clean experiments");
    sim.experiments.forEach(function (t) { ol.appendChild(el("li", null, t)); });
    ex.appendChild(ol);
  }

  // References
  if (sim.references && sim.references.length) {
    var rf = section("references", "References");
    rf.appendChild(el("p", null, "Open resources for further reading:"));
    var ul = el("ul", "clean refs");
    sim.references.forEach(function (r) {
      var li = el("li");
      var a = link(r.url, r.title); a.rel = "noopener"; a.target = "_blank";
      li.appendChild(a);
      if (r.source) li.appendChild(el("span", "muted", " — " + r.source));
      ul.appendChild(li);
    });
    rf.appendChild(ul);
  }

  // Connections
  var cn = section("connections", "Connections");
  var catLine = el("p", "conn-cats");
  catLine.appendChild(el("strong", null, "Category: "));
  if (cat) catLine.appendChild(link(ROOT + cat.slug + "/", cat.id + " " + cat.title));
  var cross = (sim.crossLinks || []).map(function (id) { return catById(cats, id); }).filter(Boolean);
  if (cross.length) {
    catLine.appendChild(el("span", null, " · Also listed under: "));
    cross.forEach(function (c, i) { if (i) catLine.appendChild(el("span", null, ", ")); catLine.appendChild(link(ROOT + c.slug + "/", c.id + " " + c.title)); });
  }
  cn.appendChild(catLine);

  if (sim.concepts && sim.concepts.length) {
    var chips = el("div", "chips");
    chips.appendChild(el("span", "muted", "Concepts: "));
    sim.concepts.forEach(function (cid) {
      var c = null; for (var i = 0; i < concepts.length; i++) if (concepts[i].id === cid) c = concepts[i];
      var chip = el("a", "chip chip-link", c ? c.label : cid);
      chip.href = ROOT + "?concept=" + encodeURIComponent(cid) + "#all-simulations";
      if (c && c.description) chip.title = c.description;
      chips.appendChild(chip);
    });
    cn.appendChild(chips);
  }

  var rel = (sim.related || []).map(function (id) { return simById(sims, id); }).filter(Boolean);
  // add simulations that share a concept, if not already listed
  sims.forEach(function (o) {
    if (o.id === sim.id || rel.indexOf(o) >= 0) return;
    var shared = (o.concepts || []).some(function (c) { return (sim.concepts || []).indexOf(c) >= 0; });
    if (shared && rel.length < 5) rel.push(o);
  });
  if (rel.length) {
    cn.appendChild(el("p", null, "Related simulations:"));
    var grid = el("div", "conn-list");
    rel.forEach(function (o) {
      var a = link(ROOT + o.path, null, "conn-card");
      a.appendChild(el("strong", null, o.title));
      var shared = (o.concepts || []).filter(function (c) { return (sim.concepts || []).indexOf(c) >= 0; })
        .map(function (cid) { for (var i = 0; i < concepts.length; i++) if (concepts[i].id === cid) return concepts[i].label; return cid; });
      if (shared.length) a.appendChild(el("span", "muted", "Shared concepts: " + shared.join(", ")));
      grid.appendChild(a);
    });
    cn.appendChild(grid);
  }
}

/* ---------------- category landing pages ---------------- */
function simCard(s, cats, note) {
  var a = link(ROOT + s.path, null, "card");
  var b = el("div", "body");
  var c = catById(cats, s.primary);
  b.appendChild(el("span", "tag", note || (c ? c.id + " " + c.title : "")));
  b.appendChild(el("h3", null, s.title));
  b.appendChild(el("p", null, s.summary || ""));
  b.appendChild(el("div", "go", "Open simulator →"));
  a.appendChild(b);
  return a;
}
function renderCategory(cats, sims, concepts) {
  var cat = null; for (var i = 0; i < cats.length; i++) if (cats[i].slug === catSlug) cat = cats[i];
  if (!cat) return;
  document.body.classList.add("cat-" + cat.slug);
  var motifBox = document.getElementById("cat-motif");
  if (motifBox && window.CSLMotifs) motifBox.innerHTML = window.CSLMotifs.render(cat.slug);
  var primary = sims.filter(function (s) { return s.primary === cat.id; });
  var cross = sims.filter(function (s) { return s.primary !== cat.id && (s.crossLinks || []).indexOf(cat.id) >= 0; });
  var countEl = document.getElementById("cat-count");
  if (countEl) countEl.textContent = primary.length + (primary.length === 1 ? " simulation" : " simulations") + (cross.length ? " · " + cross.length + " cross-linked" : "");
  var statusEl = document.getElementById("cat-status");
  if (statusEl) statusEl.textContent = cat.status === "planned" ? "Planned" : "Active";
  var pGrid = document.getElementById("cat-primary");
  if (pGrid) {
    pGrid.textContent = "";
    if (primary.length) primary.forEach(function (s) { pGrid.appendChild(simCard(s, cats)); });
    else {
      var p = el("p", "planned-note", cat.status === "planned" ? (cat.comingNextNote || "Planned: simulations for this category will be added in a later project.") : "No simulations yet.");
      pGrid.appendChild(p);
    }
  }
  var cSec = document.getElementById("cat-cross-section");
  var cGrid = document.getElementById("cat-cross");
  if (cSec && cGrid) {
    cGrid.textContent = "";
    cSec.hidden = false;
    if (cross.length) cross.forEach(function (s) { var c = catById(cats, s.primary); cGrid.appendChild(simCard(s, cats, "Cross-linked · primary " + (c ? c.id : ""))); });
    else cSec.hidden = true;
  }
  // concepts used by the listed simulations
  var cList = document.getElementById("cat-concepts");
  if (cList) {
    cList.textContent = "";
    var ids = [];
    primary.concat(cross).forEach(function (s) { (s.concepts || []).forEach(function (c) { if (ids.indexOf(c) < 0) ids.push(c); }); });
    if (!ids.length) { var sec = document.getElementById("cat-concepts-section"); if (sec) sec.hidden = true; }
    ids.forEach(function (cid) {
      var c = null; for (var i = 0; i < concepts.length; i++) if (concepts[i].id === cid) c = concepts[i];
      var chip = el("a", "chip chip-link", c ? c.label : cid);
      chip.href = ROOT + "?concept=" + encodeURIComponent(cid) + "#all-simulations";
      if (c) chip.title = c.description;
      cList.appendChild(chip);
    });
  }
  // planned simulations (listed, not linked)
  var pSec = document.getElementById("cat-planned-section");
  var pList = document.getElementById("cat-planned");
  if (pSec && pList) {
    pList.textContent = "";
    var coming = cat.comingNext || [];
    if (coming.length) {
      pSec.hidden = false;
      var note = document.getElementById("cat-planned-note");
      if (note) note.textContent = cat.comingNextNote || "Planned simulations, not yet available.";
      coming.forEach(function (name) {
        var li = el("li");
        li.appendChild(el("span", null, name));
        li.appendChild(el("span", "planned-badge", "Planned"));
        pList.appendChild(li);
      });
    } else pSec.hidden = true;
  }

  // models available through a laboratory page (C.02: Complex Systems Laboratory)
  var mSec = document.getElementById("cat-models-section");
  var mList = document.getElementById("cat-models");
  if (mSec && mList) {
    mList.textContent = "";
    var lm = cat.labModels;
    if (lm && lm.items && lm.items.length) {
      mSec.hidden = false;
      var mTitle = document.getElementById("cat-models-title");
      if (mTitle && lm.title) mTitle.textContent = lm.title;
      var mNote = document.getElementById("cat-models-note");
      if (mNote) mNote.textContent = lm.note || "";
      lm.items.forEach(function (it) {
        var li = el("li", "model-item");
        li.setAttribute("data-model", it.slug);
        li.appendChild(link(ROOT + it.path, it.title));
        li.appendChild(el("span", "available-badge", "Available"));
        mList.appendChild(li);
      });
    } else mSec.hidden = true;
  }

  // other categories
  var nav = document.getElementById("cat-others");
  if (nav) nav.textContent = "";
  if (nav) cats.forEach(function (c) {
    if (c.id === cat.id) return;
    var a = link(ROOT + c.slug + "/", c.id + " " + c.title + (c.status === "planned" ? " (planned)" : ""));
    nav.appendChild(a);
  });
}
} catch (err) { if (window.console && console.warn) console.warn("meta.js stopped:", err && err.message); }
})();
