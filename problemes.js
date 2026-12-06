// Page « Problèmes connus ». Seule source : problemes.json, rédigé et validé par l'équipe à partir du registre QA
// du code privé (T-079). Le texte des fiches GitHub n'est jamais repris tel quel (revue Codex T079-01) : une entrée
// ne fait que renvoyer à ses fiches par leur numéro. Aucun texte n'est interprété comme du HTML (textContent).
(function () {
  "use strict";
  var DEPOT = "Kuroi1998/BureauCache";
  var STATUTS = {
    "en-cours": { texte: "En cours", classe: "moyen", ordre: 0, ouvert: true },
    "connu": { texte: "Connu", classe: "grave", ordre: 1, ouvert: true },
    "a-paraitre": { texte: "Corrigé, à paraître", classe: "ok", ordre: 0, ouvert: false },
    "corrige": { texte: "Corrigé", classe: "ok", ordre: 1, ouvert: false }
  };
  var GRAVITES = { grave: { texte: "Grave", ordre: 0 }, moyen: { texte: "Gênant", ordre: 1 }, leger: { texte: "Léger", ordre: 2 } };
  var VUES = { ouverts: "panneau-ouverts", corriges: "panneau-corriges" };
  var vue = location.hash === "#corriges" ? "corriges" : "ouverts", tous = [];

  function el(id) { return document.getElementById(id); }

  function span(texte, classe) {
    var s = document.createElement("span");
    if (classe) s.className = classe;
    s.textContent = texte;
    return s;
  }

  function texte(v, max) { v = String(v == null ? "" : v); return max && v.length > max ? v.slice(0, max) + "…" : v; }

  // Recherche insensible aux accents et à la casse : « luminosite » trouve « luminosité »
  function plat(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }

  // « 3.10.2 » > « 3.9 » : comparaison par composants numériques, « v » facultatif
  function versionCle(v) { return String(v || "").replace(/^v/i, "").split(".").map(function (n) { return parseInt(n, 10) || 0; }); }
  function compareVersions(a, b) {
    var x = versionCle(a), y = versionCle(b);
    for (var i = 0; i < Math.max(x.length, y.length); i++) {
      var d = (x[i] || 0) - (y[i] || 0);
      if (d) return d;
    }
    return 0;
  }

  // Numéro GitHub : entier de 1 à 2 147 483 647 (« 1e21 » ou « 1.5 » donneraient une adresse fausse)
  function entier(n) { return typeof n === "number" && n >= 1 && n <= 2147483647 && Math.floor(n) === n; }

  function charger() {
    return fetch("problemes.json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    }).then(function (d) {
      return (d.problemes || []).filter(function (p) {
        // Une correction publiée doit dire dans quelle version
        return STATUTS[p.statut] && p.titre && (p.statut !== "corrige" || /^v?\d+(\.\d+){1,2}$/.test(p.version || ""));
      }).map(function (p) {
        return {
          id: texte(p.id, 12), titre: texte(p.titre, 160), detail: texte(p.detail, 600),
          contournement: p.contournement ? texte(p.contournement, 300) : null,
          statut: p.statut, gravite: GRAVITES[p.gravite] ? p.gravite : "leger", zone: texte(p.zone || "Autre", 40),
          qui: (p.trouve_par && p.trouve_par.length ? p.trouve_par : ["Équipe"]).map(function (q) { return texte(q, 30); }),
          version: p.version ? texte(String(p.version).replace(/^v/i, ""), 12) : null, ref: p.ref ? texte(p.ref, 12) : null,
          // Liens reconstruits ici depuis des numéros entiers : jamais d'adresse venue des données
          fiches: (p.fiches || []).filter(entier),
          // Fil d'entraide GitHub Discussions du problème (T-081)
          discussion: entier(p.discussion) ? p.discussion : null
        };
      });
    });
  }

  function dansVue(p, v) { return STATUTS[p.statut].ouvert === (v === "ouverts"); }

  // Les choix de zone et de découvreur sont ceux de l'onglet actif ; un choix absent revient à « tous »
  function remplirChoix(id, valeurs, tousTexte) {
    var s = el(id), garde = s.value;
    s.textContent = "";
    var o = document.createElement("option");
    o.value = "";
    o.textContent = tousTexte;
    s.appendChild(o);
    valeurs.sort(function (a, b) { return a.localeCompare(b, "fr"); }).forEach(function (v) {
      var x = document.createElement("option");
      x.value = v;
      x.textContent = v;
      s.appendChild(x);
    });
    s.value = valeurs.indexOf(garde) >= 0 ? garde : "";
  }

  function majChoix() {
    var zones = {}, qui = {};
    tous.forEach(function (p) {
      if (!dansVue(p, vue)) return;
      zones[p.zone] = 1;
      p.qui.forEach(function (q) { qui[q] = 1; });
    });
    remplirChoix("f-zone", Object.keys(zones), "Toutes");
    remplirChoix("f-qui", Object.keys(qui), "Tout le monde");
  }

  function carte(p) {
    var li = document.createElement("li");
    var titre = span(p.titre, "fiche-titre");
    li.appendChild(titre);

    var meta = document.createElement("div");
    meta.className = "meta";
    var st = STATUTS[p.statut];
    meta.appendChild(span(p.statut === "corrige" ? "Corrigé dans la " + p.version : st.texte, "badge " + st.classe));
    if (st.ouvert) meta.appendChild(span(GRAVITES[p.gravite].texte, "badge " + p.gravite));
    meta.appendChild(span(p.zone));
    meta.appendChild(span("Trouvé par " + p.qui.join(", ")));
    if (p.ref) meta.appendChild(span("Réf. " + p.ref, "ref"));
    p.fiches.forEach(function (n) {
      var a = document.createElement("a");
      a.href = "https://github.com/" + DEPOT + "/issues/" + n;
      a.rel = "noopener";
      a.textContent = "Fiche #" + n;
      meta.appendChild(a);
    });
    li.appendChild(meta);

    if (p.detail) {
      var d = document.createElement("p");
      d.className = "detail";
      d.textContent = p.detail;
      li.appendChild(d);
    }
    if (p.contournement) {
      var c = document.createElement("p");
      c.className = "contournement";
      c.appendChild(span("En attendant : ", "fort"));
      c.appendChild(document.createTextNode(p.contournement));
      li.appendChild(c);
    }
    if (p.discussion) {
      // Échanges de la communauté sur GitHub : le site n'en reprend aucun texte (T-079, T-081)
      var a = document.createElement("a");
      a.className = "discuter";
      a.href = "https://github.com/" + DEPOT + "/discussions/" + p.discussion;
      a.rel = "noopener";
      a.textContent = "Discuter de ce problème";
      a.setAttribute("aria-label", "Discuter de ce problème : " + p.titre);
      li.appendChild(a);
    }
    return li;
  }

  function afficher() {
    var q = plat(el("f-texte").value.trim()), zone = el("f-zone").value, qui = el("f-qui").value;
    var deLaVue = tous.filter(function (p) { return dansVue(p, vue); });
    var liste = deLaVue.filter(function (p) {
      if (zone && p.zone !== zone) return false;
      if (qui && p.qui.indexOf(qui) < 0) return false;
      if (q && plat([p.id || "", p.titre, p.detail, p.contournement || "", p.ref || "", p.zone, p.version || "", p.fiches.join(" ")].join(" ")).indexOf(q) < 0) return false;
      return true;
    });
    liste.sort(function (a, b) {
      var s = STATUTS[a.statut].ordre - STATUTS[b.statut].ordre;
      if (s) return s;
      if (vue === "corriges") { var v = compareVersions(b.version, a.version); if (v) return v; }
      return GRAVITES[a.gravite].ordre - GRAVITES[b.gravite].ordre;
    });

    var aParaitre = deLaVue.filter(function (p) { return p.statut === "a-paraitre"; }).length;
    el("aide-ouverts").textContent = "Problèmes identifiés et pas encore corrigés dans une version publiée, les corrections en cours d'abord.";
    el("aide-corriges").textContent = "Corrections publiées, les plus récentes d'abord : la version indiquée contient la correction."
      + (aParaitre ? " " + aParaitre + (aParaitre > 1 ? " corrections sortiront" : " correction sortira") + " dans la prochaine version." : "");

    var ul = el(vue === "ouverts" ? "liste-ouverts" : "liste-corriges");
    ul.textContent = "";
    if (!liste.length) {
      var v = document.createElement("li");
      v.className = "vide";
      v.textContent = q || zone || qui ? "Aucun problème ne correspond à ces filtres." : "Aucun pour l'instant.";
      ul.appendChild(v);
    } else liste.forEach(function (p) { ul.appendChild(carte(p)); });

    // Annoncé aux lecteurs d'écran (role="status")
    el("resultat").textContent = liste.length === deLaVue.length
      ? liste.length + (liste.length > 1 ? " problèmes" : " problème")
      : liste.length + " sur " + deLaVue.length + " problèmes";
  }

  function choisirVue(nouvelle, focus) {
    vue = nouvelle;
    Object.keys(VUES).forEach(function (k) {
      var onglet = el("onglet-" + k), actif = k === vue;
      onglet.setAttribute("aria-selected", actif ? "true" : "false");
      onglet.tabIndex = actif ? 0 : -1;
      el(VUES[k]).hidden = !actif;
      if (actif && focus) onglet.focus();
    });
    try { history.replaceState(null, "", vue === "corriges" ? "#corriges" : "#en-cours"); } catch (e) { /* sans importance */ }
    if (tous.length) { majChoix(); afficher(); }
  }

  function brancher() {
    Object.keys(VUES).forEach(function (k) {
      var onglet = el("onglet-" + k);
      onglet.addEventListener("click", function () { choisirVue(k, false); });
      onglet.addEventListener("keydown", function (e) {
        var cible = null;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") cible = vue === "ouverts" ? "corriges" : "ouverts";
        if (e.key === "Home") cible = "ouverts";
        if (e.key === "End") cible = "corriges";
        if (cible) { e.preventDefault(); choisirVue(cible, true); }
      });
    });
    el("f-texte").addEventListener("input", afficher);
    el("f-zone").addEventListener("change", afficher);
    el("f-qui").addEventListener("change", afficher);
    window.addEventListener("hashchange", function () {
      var cible = location.hash === "#corriges" ? "corriges" : "ouverts";
      if (cible !== vue) choisirVue(cible, false);
    });
  }

  // L'onglet demandé par l'adresse (#corriges) est choisi avant le chargement
  brancher();
  choisirVue(vue, false);
  charger().then(function (liste) {
    tous = liste;
    el("c-ouverts").textContent = tous.filter(function (p) { return dansVue(p, "ouverts"); }).length;
    el("c-corriges").textContent = tous.filter(function (p) { return dansVue(p, "corriges"); }).length;
    el("etat").textContent = "";
    choisirVue(vue, false);
  }).catch(function () {
    el("etat").textContent = "Impossible de charger la liste pour l'instant. Réessaie dans quelques minutes.";
  });
})();
