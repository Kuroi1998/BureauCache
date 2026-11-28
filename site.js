// Suivi des retours de BureauCache. Lit la liste publique des fiches du dépôt de diffusion, sans jeton.
// Aucun texte des fiches n'est interprété comme du HTML : tout passe par textContent.
(function () {
  "use strict";
  var DEPOT = "Kuroi1998/BureauCache";
  var API = "https://api.github.com/repos/" + DEPOT + "/issues";
  var CACHE = "bc-retours-v1";
  var DUREE_CACHE = 10 * 60 * 1000; // l'API sans jeton limite à 60 requêtes par heure et par adresse

  function el(id) { return document.getElementById(id); }

  function lireCache() {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE));
      if (c && Date.now() - c.quand < DUREE_CACHE) return c.donnees;
    } catch (e) { /* stockage indisponible : on recharge */ }
    return null;
  }

  function ecrireCache(donnees) {
    try { localStorage.setItem(CACHE, JSON.stringify({ quand: Date.now(), donnees: donnees })); } catch (e) { /* sans importance */ }
  }

  // Toutes les pages (100 fiches par page, 10 pages au plus pour ménager la limite de l'API)
  function charger(etiquette, etat, page, cumul) {
    page = page || 1;
    cumul = cumul || [];
    var url = API + "?state=" + etat + "&per_page=100&page=" + page + "&labels=" + encodeURIComponent(etiquette);
    return fetch(url, { headers: { Accept: "application/vnd.github+json" } }).then(function (r) {
      if (!r.ok) throw new Error(r.status === 403 || r.status === 429 ? "limite" : "http " + r.status);
      return r.json();
    }).then(function (liste) {
      cumul = cumul.concat(liste);
      if (liste.length === 100 && page < 10) return charger(etiquette, etat, page + 1, cumul);
      return convertir(cumul);
    });
  }

  function convertir(liste) {
    return liste.filter(function (f) { return !f.pull_request; }).map(function (f) {
      return {
        numero: f.number, titre: String(f.title || ""), lien: f.html_url, ouverte: f.state === "open",
        etiquettes: (f.labels || []).map(function (l) { return l.name; }),
        version: f.milestone ? f.milestone.title : null,
        maj: f.updated_at, corps: String(f.body || "")
      };
    });
  }

  // Les formulaires GitHub écrivent chaque champ sous un titre « ### Libellé »
  function champ(corps, libelle) {
    var lignes = corps.split(/\r?\n/), dedans = false, val = [];
    for (var i = 0; i < lignes.length; i++) {
      if (/^###\s/.test(lignes[i])) {
        if (dedans) break;
        dedans = lignes[i].replace(/^###\s+/, "").trim() === libelle;
        continue;
      }
      if (dedans) val.push(lignes[i]);
    }
    var t = val.join(" ").trim();
    return t && t !== "_No response_" ? t.slice(0, 80) : null;
  }

  function gravite(impact) {
    if (!impact) return "leger";
    if (/Perte|plante|Bloquant/.test(impact)) return "grave";
    if (/Gênant/.test(impact)) return "moyen";
    return "leger";
  }

  function date(iso) {
    try { return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return ""; }
  }

  function span(texte, classe) {
    var s = document.createElement("span");
    if (classe) s.className = classe;
    s.textContent = texte;
    return s;
  }

  function remplir(id, fiches, corrige) {
    var ul = el(id);
    ul.textContent = "";
    if (!fiches.length) {
      var v = document.createElement("li");
      v.className = "vide";
      v.textContent = "Aucune pour l'instant.";
      ul.appendChild(v);
      return;
    }
    fiches.forEach(function (f) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.className = "fiche-titre";
      // Seuls les liens vers ce dépôt sont suivis
      a.href = /^https:\/\/github\.com\//.test(f.lien) ? f.lien : "https://github.com/" + DEPOT + "/issues/" + f.numero;
      a.rel = "noopener";
      a.textContent = f.titre.replace(/^\[(Problème|Idée)\]\s*/, "");
      li.appendChild(a);
      var meta = document.createElement("div");
      meta.className = "meta";
      meta.appendChild(span("#" + f.numero));
      var impact = champ(f.corps, "Conséquences");
      if (corrige) meta.appendChild(span(f.version ? "Corrigé dans la " + f.version : "Corrigé", "badge ok"));
      else {
        if (impact) meta.appendChild(span(impact, "badge " + gravite(impact)));
        if (f.etiquettes.indexOf("en cours") >= 0) meta.appendChild(span("Correction en cours", "badge moyen"));
        var freq = champ(f.corps, "Est-ce reproductible ?");
        if (freq) meta.appendChild(span("Reproductible : " + freq.toLowerCase()));
        var ver = champ(f.corps, "Version de BureauCache");
        if (ver) meta.appendChild(span("Vu en " + ver));
      }
      meta.appendChild(span("Mis à jour le " + date(f.maj)));
      li.appendChild(meta);
      ul.appendChild(li);
    });
  }

  function afficher(d) {
    var ordre = { grave: 0, moyen: 1, leger: 2 };
    var confirmes = d.confirmes.filter(function (f) { return f.ouverte; });
    var corriges = d.confirmes.filter(function (f) { return !f.ouverte && f.etiquettes.indexOf("corrigé") >= 0; });
    confirmes.sort(function (a, b) {
      return ordre[gravite(champ(a.corps, "Conséquences"))] - ordre[gravite(champ(b.corps, "Conséquences"))];
    });
    remplir("confirmes", confirmes, false);
    remplir("corriges", corriges, true);
    remplir("idees", d.idees, false);
    el("n-confirmes").textContent = confirmes.length;
    el("n-corriges").textContent = corriges.length;
    el("n-attente").textContent = d.attente.length;
    el("etat").textContent = "";
  }

  var enCache = lireCache();
  if (enCache) { afficher(enCache); return; }
  Promise.all([charger("confirmé", "all"), charger("retenue", "open"), charger("à trier", "open")]).then(function (r) {
    var d = { confirmes: r[0], idees: r[1], attente: r[2] };
    ecrireCache(d);
    afficher(d);
  }).catch(function (e) {
    el("etat").textContent = e.message === "limite"
      ? "GitHub limite le nombre de lectures : réessaie dans quelques minutes."
      : "Impossible de charger la liste pour l'instant. Elle reste consultable sur GitHub.";
  });
})();
