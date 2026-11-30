// Accueil du site des retours. Tout le texte affiché vient de problemes.json, rédigé et validé par l'équipe
// (revue Codex T079-01) ; de GitHub, seul le NOMBRE de fiches en attente d'examen est lu, jamais leur texte.
(function () {
  "use strict";
  var DEPOT = "Kuroi1998/BureauCache";
  var ORDRE = { "en-cours": 0, "connu": 1 };
  var GRAVITE = { grave: 0, moyen: 1, leger: 2 };

  function el(id) { return document.getElementById(id); }
  function texte(v, max) { v = String(v == null ? "" : v); return max && v.length > max ? v.slice(0, max) + "…" : v; }

  function span(t, classe) {
    var s = document.createElement("span");
    if (classe) s.className = classe;
    s.textContent = t;
    return s;
  }

  function vide(ul, t) {
    var li = document.createElement("li");
    li.className = "vide";
    li.textContent = t;
    ul.appendChild(li);
  }

  function liste(id, elements, rendu, siVide) {
    var ul = el(id);
    ul.textContent = "";
    if (!elements.length) vide(ul, siVide);
    else elements.forEach(function (x) { ul.appendChild(rendu(x)); });
  }

  function ligne(p) {
    var li = document.createElement("li");
    var a = document.createElement("a");
    a.className = "fiche-titre";
    a.href = "problemes.html#en-cours";
    a.textContent = texte(p.titre, 160);
    li.appendChild(a);
    var meta = document.createElement("div");
    meta.className = "meta";
    meta.appendChild(span(p.statut === "en-cours" ? "En cours" : "Connu", "badge " + (p.statut === "en-cours" ? "moyen" : "grave")));
    meta.appendChild(span(texte(p.zone || "Autre", 40)));
    li.appendChild(meta);
    return li;
  }

  function idee(i) {
    var li = document.createElement("li");
    li.appendChild(span(texte(i.titre, 160), "fiche-titre"));
    if (i.detail) {
      var d = document.createElement("p");
      d.className = "detail";
      d.textContent = texte(i.detail, 400);
      li.appendChild(d);
    }
    return li;
  }

  fetch("problemes.json", { cache: "no-cache" }).then(function (r) {
    if (!r.ok) throw new Error("http " + r.status);
    return r.json();
  }).then(function (d) {
    var probs = (d.problemes || []).filter(function (p) { return p && p.titre; });
    var ouverts = probs.filter(function (p) { return ORDRE.hasOwnProperty(p.statut); });
    var corriges = probs.filter(function (p) { return p.statut === "corrige" || p.statut === "a-paraitre"; });
    ouverts.sort(function (a, b) { return ORDRE[a.statut] - ORDRE[b.statut] || (GRAVITE[a.gravite] || 2) - (GRAVITE[b.gravite] || 2); });
    el("n-ouverts").textContent = ouverts.length;
    el("n-corriges").textContent = corriges.length;
    if (d.maj && el("maj-liste")) el("maj-liste").textContent = "Liste mise à jour le " + texte(d.maj, 20) + ".";
    liste("ouverts", ouverts.slice(0, 5), ligne, "Aucun problème connu en ce moment.");
    liste("idees", (d.idees || []).filter(function (i) { return i && i.titre; }), idee, "Aucune pour l'instant.");
    el("etat").textContent = "";
  }).catch(function () {
    el("etat").textContent = "Impossible de charger la liste pour l'instant. Réessaie dans quelques minutes.";
  });

  // Un seul appel, sans texte : le total des fiches « à trier » ouvertes
  var q = encodeURIComponent("repo:" + DEPOT + " is:issue is:open label:\"à trier\"");
  fetch("https://api.github.com/search/issues?per_page=1&q=" + q, { headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
    .then(function (d) { el("n-attente").textContent = typeof d.total_count === "number" ? d.total_count : "–"; })
    .catch(function () { el("n-attente").textContent = "–"; });
})();
