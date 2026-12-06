// Accueil BureauCache 4.1 : suivi problemes.json, compteur GitHub « à trier », simulateur interactif et vitrine à 7 tuiles.
// Tout texte issu de problemes.json est inséré avec textContent ; aucune ressource ou police externe n'est chargée.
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
    if (!ul) return;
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

  // Chargement de problemes.json (rédigé et validé par l'équipe)
  fetch("problemes.json", { cache: "no-cache" }).then(function (r) {
    if (!r.ok) throw new Error("http " + r.status);
    return r.json();
  }).then(function (d) {
    var probs = (d.problemes || []).filter(function (p) { return p && p.titre; });
    var ouverts = probs.filter(function (p) { return ORDRE.hasOwnProperty(p.statut); });
    var corriges = probs.filter(function (p) { return p.statut === "corrige" || p.statut === "a-paraitre"; });
    ouverts.sort(function (a, b) { return ORDRE[a.statut] - ORDRE[b.statut] || (GRAVITE[a.gravite] || 2) - (GRAVITE[b.gravite] || 2); });
    if (el("n-ouverts")) el("n-ouverts").textContent = ouverts.length;
    if (el("n-corriges")) el("n-corriges").textContent = corriges.length;
    if (d.maj && el("maj-liste")) el("maj-liste").textContent = "Liste mise à jour le " + texte(d.maj, 20) + ".";
    liste("ouverts", ouverts.slice(0, 5), ligne, "Aucun problème connu en ce moment.");
    liste("idees", (d.idees || []).filter(function (i) { return i && i.titre; }), idee, "Aucune pour l'instant.");
    if (el("etat")) el("etat").textContent = "";
  }).catch(function () {
    if (el("etat")) el("etat").textContent = "Impossible de charger la liste pour l'instant. Réessaie dans quelques minutes.";
  });

  // Un seul appel API GitHub, sans texte : le total des fiches « à trier » ouvertes
  var q = encodeURIComponent("repo:" + DEPOT + " is:issue is:open label:\"à trier\"");
  fetch("https://api.github.com/search/issues?per_page=1&q=" + q, { headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
    .then(function (d) { if (el("n-attente")) el("n-attente").textContent = d && typeof d.total_count === "number" ? d.total_count : "–"; })
    .catch(function () { if (el("n-attente")) el("n-attente").textContent = "–"; });

  // ---------- Vitrine 7 tuiles ----------
  var tablist = el("vitrine-tabs");
  if (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    var panels = Array.prototype.slice.call(document.querySelectorAll("#vitrine-panels > [role='tabpanel']"));

    function activerOnglet(index, focus) {
      tabs.forEach(function (t, i) {
        var actif = i === index;
        t.setAttribute("aria-selected", actif ? "true" : "false");
        t.tabIndex = actif ? 0 : -1;
        if (actif && focus) t.focus();
      });
      panels.forEach(function (p, i) { p.hidden = i !== index; });
    }

    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { activerOnglet(i, false); });
      t.addEventListener("keydown", function (e) {
        var cible = null;
        if (e.key === "ArrowRight") cible = (i + 1) % tabs.length;
        else if (e.key === "ArrowLeft") cible = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") cible = 0;
        else if (e.key === "End") cible = tabs.length - 1;
        if (cible !== null) { e.preventDefault(); activerOnglet(cible, true); }
      });
    });
  }

  // ---------- Simulateur interactif BureauCache ----------
  var searchInput = el("demo-search");
  var listWrap = el("demo-list");
  var spotK = el("demo-spot-k");
  var spotTitle = el("demo-spot-title");
  var spotDesc = el("demo-spot-desc");
  var spotDl = el("demo-spot-dl");
  var pinBtn = el("demo-pin");
  var viewBtn = el("demo-view");
  var floatBtn = el("demo-float-btn");
  var liveLabel = el("demo-live-label");
  if (!searchInput || !listWrap) return;

  var ITEMS = [
    {
      id: "projets", label: "📁 Projets en cours", tag: "Ctrl+1", norm: "projets en cours dossier",
      k: "Favori · Dossier du bureau", title: "Projets en cours",
      desc: "Épinglé dans les favoris (Ctrl+1) et protégé du rangement automatique. Double-clic ouvre le dossier, Ctrl+Entrée l'affiche dans l'Explorateur.",
      facts: [["Catégorie", "Dossiers (Favori)"], ["Raccourci", "Ctrl + 1"], ["Protection", "Jamais déplacé"], ["Action Entrée", "Ouvrir le dossier"]]
    },
    {
      id: "pdf", label: "📄 Compte-rendu.pdf", tag: "Nouveau", norm: "compte rendu pdf document",
      k: "Badge « Nouveau » · Aperçu au survol", title: "Compte-rendu.pdf",
      desc: "Signalé par le badge Nouveau pendant 1, 3 ou 7 jours tant que tu ne l'as pas ouvert. Le menu contextuel inclut « Qui utilise ce fichier ? » (4.1).",
      facts: [["Type", "Document PDF"], ["Aperçu", "Au survol du panneau"], ["Outil 4.1", "Qui utilise ce fichier ?"], ["Indexation", "Contenu cherchable"]]
    },
    {
      id: "assassin", label: "🎮 Assassin's Creed", tag: "Jeux", norm: "assassin assassins creed jeu launcher",
      k: "Recherche tolérante aux fautes", title: "Assassin's Creed",
      desc: "Trouvé même en tapant « asasin ». BureauCache regroupe automatiquement tes raccourcis de jeux dans la catégorie Jeux.",
      facts: [["Catégorie", "Jeux"], ["Recherche", "Tolère les fautes"], ["Plein écran", "Panneau coupé en jeu"], ["Lancement", "Entrée · Admin : Ctrl+Maj+Entrée"]]
    },
    {
      id: "son", label: "⚙ Paramètres Windows — Son", tag: "Système", norm: "parametres windows son audio",
      k: "Catalogue système intégré", title: "Paramètres Windows — Son",
      desc: "Accès direct aux pages Paramètres de Windows sans quitter le clavier. La molette sur la tuile Volume règle aussi le son en direct.",
      facts: [["Source", "Catalogue système"], ["Molette", "Règle le volume"], ["Clic tuile", "Coupe / remet le son"], ["Raccourci", "Taper « son »"]]
    }
  ];

  var COMMANDES = [
    { label: "🔒 Verrouiller la session", tag: ">", desc: "Verrouille immédiatement ton PC Windows.", norm: "verrouiller" },
    { label: "🌙 Mettre en veille", tag: ">", desc: "Passe le PC en veille (compatible veille moderne).", norm: "veille mettre en veille" },
    { label: "🔄 Redémarrer", tag: ">", desc: "Demande confirmation puis redémarre Windows.", norm: "redemarrer" },
    { label: "🗑 Vider la corbeille", tag: ">", desc: "Vide la corbeille Windows après confirmation.", norm: "corbeille vider" }
  ];

  function plat(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }

  function editDist(a, b) {
    var m = a.length, n = b.length, dp = [], i, j;
    for (j = 0; j <= n; j++) dp[j] = j;
    for (i = 1; i <= m; i++) {
      var prev = dp[0];
      dp[0] = i;
      for (j = 1; j <= n; j++) {
        var cur = dp[j];
        dp[j] = a.charAt(i - 1) === b.charAt(j - 1) ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
        prev = cur;
      }
    }
    return dp[n];
  }

  function fuzzyMatch(q, target) {
    if (target.indexOf(q) >= 0) return true;
    if (q.length < 3) return false;
    var maxErr = q.length >= 6 ? 2 : 1;
    return target.split(/\s+/).some(function (w) {
      return Math.abs(w.length - q.length) <= maxErr && editDist(q, w) <= maxErr;
    });
  }

  // Évaluateur arithmétique sûr (sans eval) pour "= expression" ou expressions directes
  function calcExpression(expr) {
    var s = expr.replace(/,/g, ".").replace(/×/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
    if (!s || !/^[0-9+\-*/().]+$/.test(s)) return null;
    var pos = 0;
    function parseExpr() {
      var v = parseTerm();
      while (pos < s.length && (s[pos] === "+" || s[pos] === "-")) {
        var op = s[pos++];
        var r = parseTerm();
        v = op === "+" ? v + r : v - r;
      }
      return v;
    }
    function parseTerm() {
      var v = parseFactor();
      while (pos < s.length && (s[pos] === "*" || s[pos] === "/")) {
        var op = s[pos++];
        var r = parseFactor();
        if (op === "/" && r === 0) throw new Error("div0");
        v = op === "*" ? v * r : v / r;
      }
      return v;
    }
    function parseFactor() {
      if (s[pos] === "+") { pos++; return parseFactor(); }
      if (s[pos] === "-") { pos++; return -parseFactor(); }
      if (s[pos] === "(") {
        pos++;
        var v = parseExpr();
        if (s[pos] !== ")") throw new Error("paren");
        pos++;
        return v;
      }
      var m = /^((?:\d+(?:\.\d+)?|\.\d+))/.exec(s.slice(pos));
      if (!m) throw new Error("num");
      pos += m[1].length;
      return parseFloat(m[1]);
    }
    try {
      var out = parseExpr();
      if (pos !== s.length || !isFinite(out)) return null;
      return Number(out.toPrecision(10)).toString().replace(".", ",");
    } catch (e) { return null; }
  }

  function fmt6(n, unit) {
    return Number(n.toPrecision(6)).toString().replace(".", ",") + " " + unit;
  }

  var UNITS = {
    mm: ["L", 0.001, "mm"], cm: ["L", 0.01, "cm"], m: ["L", 1, "m"], km: ["L", 1000, "km"],
    "in": ["L", 0.0254, "in"], pouce: ["L", 0.0254, "in"], pouces: ["L", 0.0254, "in"],
    ft: ["L", 0.3048, "ft"], pied: ["L", 0.3048, "ft"], pieds: ["L", 0.3048, "ft"],
    yd: ["L", 0.9144, "yd"], mi: ["L", 1609.344, "mi"], mile: ["L", 1609.344, "miles"], miles: ["L", 1609.344, "miles"],
    mg: ["M", 1e-6, "mg"], g: ["M", 0.001, "g"], kg: ["M", 1, "kg"], kilo: ["M", 1, "kg"], kilos: ["M", 1, "kg"],
    t: ["M", 1000, "t"], lb: ["M", 0.45359237, "lb"], lbs: ["M", 0.45359237, "lb"], oz: ["M", 0.028349523125, "oz"],
    ml: ["V", 0.001, "ml"], cl: ["V", 0.01, "cl"], dl: ["V", 0.1, "dl"], l: ["V", 1, "l"], gal: ["V", 3.785411784, "gal"],
    "m/s": ["S", 1, "m/s"], "km/h": ["S", 1 / 3.6, "km/h"], kmh: ["S", 1 / 3.6, "km/h"], mph: ["S", 0.44704, "mph"],
    ms: ["T", 0.001, "ms"], s: ["T", 1, "s"], sec: ["T", 1, "s"], min: ["T", 60, "min"], h: ["T", 3600, "h"], j: ["T", 86400, "j"],
    o: ["D", 1, "o"], ko: ["D", 1e3, "ko"], mo: ["D", 1e6, "Mo"], go: ["D", 1e9, "Go"], to: ["D", 1e12, "To"],
    kio: ["D", 1024, "Kio"], mio: ["D", 1048576, "Mio"], gio: ["D", 1073741824, "Gio"], tio: ["D", 1099511627776, "Tio"],
    c: ["K", 1, "°C", 273.15], celsius: ["K", 1, "°C", 273.15],
    f: ["K", 5 / 9, "°F", 273.15 - 32 * 5 / 9], fahrenheit: ["K", 5 / 9, "°F", 273.15 - 32 * 5 / 9],
    k: ["K", 1, "K", 0]
  };

  function convertDemo(q) {
    var m = /^\s*([+\-]?\d+(?:[.,]\d+)?)\s*([a-zA-Z°/]+)\s+(?:en|in|to|a|à|->|=>|vers)\s+([a-zA-Z°/]+)\s*$/i.exec(q);
    if (!m) return null;
    var val = parseFloat(m[1].replace(",", "."));
    var u1 = UNITS[m[2].toLowerCase().replace(/°/g, "")];
    var u2 = UNITS[m[3].toLowerCase().replace(/°/g, "")];
    if (!u1 || !u2 || u1[0] !== u2[0] || !isFinite(val)) return null;
    var base = val * u1[1] + (u1[3] || 0);
    var res = (base - (u2[3] || 0)) / u2[1];
    return isFinite(res) ? fmt6(res, u2[2]) : null;
  }

  function renderSpotlight(k, title, desc, facts) {
    spotK.textContent = k;
    spotTitle.textContent = title;
    spotDesc.textContent = desc;
    spotDl.textContent = "";
    facts.forEach(function (pair) {
      var box = document.createElement("div");
      var dt = document.createElement("dt");
      dt.textContent = pair[0];
      var dd = document.createElement("dd");
      dd.textContent = pair[1];
      box.appendChild(dt);
      box.appendChild(dd);
      spotDl.appendChild(box);
    });
  }

  function renderEntries(entries) {
    listWrap.textContent = "";
    entries.forEach(function (entry, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "demo-item";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", idx === 0 ? "true" : "false");
      var nameSpan = document.createElement("span");
      nameSpan.textContent = entry.label;
      var tagSmall = document.createElement("small");
      tagSmall.textContent = entry.tag;
      btn.appendChild(nameSpan);
      btn.appendChild(tagSmall);
      btn.addEventListener("click", function () {
        Array.prototype.slice.call(listWrap.querySelectorAll(".demo-item")).forEach(function (b) {
          b.setAttribute("aria-selected", "false");
        });
        btn.setAttribute("aria-selected", "true");
        renderSpotlight(entry.k, entry.title, entry.desc, entry.facts);
      });
      btn.addEventListener("keydown", function (e) {
        var all = Array.prototype.slice.call(listWrap.querySelectorAll(".demo-item"));
        var pos = all.indexOf(btn);
        var next = null;
        if (e.key === "ArrowDown") next = all[(pos + 1) % all.length];
        else if (e.key === "ArrowUp") next = all[(pos - 1 + all.length) % all.length];
        else if (e.key === "Home") next = all[0];
        else if (e.key === "End") next = all[all.length - 1];
        if (next) {
          e.preventDefault();
          next.click();
          next.focus();
        }
      });
      listWrap.appendChild(btn);
    });
    if (entries.length) {
      renderSpotlight(entries[0].k, entries[0].title, entries[0].desc, entries[0].facts);
    }
  }

  function updateSearch() {
    var raw = searchInput.value.trim();
    if (!raw) {
      renderEntries(ITEMS);
      return;
    }
    if (raw.charAt(0) === "=" || (/[+\-*/×÷]/.test(raw) && !/[a-zA-Z]/.test(raw))) {
      var expr = raw.charAt(0) === "=" ? raw.slice(1) : raw;
      var calc = calcExpression(expr);
      if (raw.charAt(0) === "=" || calc !== null) {
        renderEntries([{
          label: calc !== null ? "🧮 = " + calc : "🧮 Tape une expression (ex. = 12*7)",
          tag: "Entrée copie",
          k: "Calculatrice instantanée (=)",
          title: calc !== null ? raw + " → " + calc : "Calculatrice BureauCache",
          desc: "Évalue tes expressions arithmétiques sans ouvrir de fenêtre séparée. Appuie sur Entrée pour copier directement le résultat.",
          facts: [["Préfixe", "= (ou calcul direct)"], ["Résultat", calc !== null ? calc : "En attente"], ["Action Entrée", "Copie presse-papiers"], ["Séparateur", "Virgule ou point"]]
        }]);
        return;
      }
    }
    if (raw.charAt(0) === "?") {
      var requete = raw.slice(1).trim() || "météo lyon";
      renderEntries([{
        label: "🌐 Rechercher « " + texte(requete, 26) + " »",
        tag: "Web",
        k: "Recherche web (?)",
        title: "Rechercher : " + requete,
        desc: "Ouvre la requête dans ton moteur configuré (Google, Bing ou DuckDuckGo dans Paramètres → Recherche).",
        facts: [["Préfixe", "?"], ["Moteur", "Google / Bing / DDG"], ["Action Entrée", "Ouvre le navigateur"], ["Historique", "Non conservé"]]
      }]);
      return;
    }
    if (raw.charAt(0) === ">") {
      var needle = plat(raw.slice(1));
      var cmds = COMMANDES.filter(function (c) { return !needle || c.norm.indexOf(needle) >= 0; });
      if (!cmds.length) cmds = COMMANDES;
      renderEntries(cmds.map(function (c) {
        return {
          label: c.label, tag: "Commande",
          k: "Commandes système (>)", title: c.label, desc: c.desc,
          facts: [["Préfixe", ">"], ["Portée", "Session Windows"], ["Confirmation", "Pour actions critiques"], ["Clavier", "Entrée exécute"]]
        };
      }));
      return;
    }
    var conv = convertDemo(raw);
    if (conv) {
      renderEntries([{
        label: "📐 " + conv,
        tag: "Entrée copie",
        k: "Convertisseur d'unités (4.1)",
        title: raw + " = " + conv,
        desc: "Conversions hors ligne sur 8 dimensions : longueur, masse, volume, surface, vitesse, durée, données et température (6 chiffres significatifs).",
        facts: [["Dimensions", "8 grandeurs"], ["Précision", "6 chiffres signif."], ["Mots-clés", "en / in / to / ->"], ["Action Entrée", "Copie le résultat"]]
      }]);
      return;
    }
    var qNorm = plat(raw);
    var hits = ITEMS.filter(function (it) {
      return fuzzyMatch(qNorm, it.norm);
    });
    if (!hits.length) {
      renderEntries([{
        label: "🔎 Chercher « " + texte(raw, 24) + " » dans les documents",
        tag: "Windows Search",
        k: "Recherche dans le contenu",
        title: "Index Windows Search (bureau)",
        desc: "Après 300 ms, BureauCache interroge l'index Windows Search sur les fichiers du bureau (texte, PDF, Office) et ajoute la section « Dans le contenu ».",
        facts: [["Déclenchement", "3+ caractères (300 ms)"], ["Portée", "Bureau uniquement"], ["Tolérance", "Accents et fautes"], ["Fallback", "? pour le web"]]
      }]);
      return;
    }
    renderEntries(hits);
  }

  searchInput.addEventListener("input", updateSearch);

  Array.prototype.slice.call(document.querySelectorAll(".demo-chip")).forEach(function (chip) {
    chip.addEventListener("click", function () {
      searchInput.value = chip.getAttribute("data-q") || "";
      updateSearch();
      searchInput.focus();
    });
  });

  if (pinBtn) {
    pinBtn.addEventListener("click", function () {
      var pinned = pinBtn.getAttribute("aria-pressed") === "true";
      pinBtn.setAttribute("aria-pressed", pinned ? "false" : "true");
      pinBtn.textContent = pinned ? "Épingler" : "Épinglé";
      if (liveLabel) liveLabel.textContent = pinned ? "Panneau fluide · Ctrl+Alt+B" : "Épinglé · espace écran réservé";
    });
  }

  if (viewBtn) {
    viewBtn.addEventListener("click", function () {
      var grid = viewBtn.getAttribute("aria-pressed") === "true";
      viewBtn.setAttribute("aria-pressed", grid ? "false" : "true");
      viewBtn.textContent = grid ? "Liste" : "Grille";
      listWrap.classList.toggle("grid-mode", !grid);
    });
  }

  if (floatBtn) {
    floatBtn.addEventListener("click", function () {
      renderSpotlight(
        "Nouveauté 4.1 · Ouverture à la demande",
        "Bouton flottant sur le bureau",
        "Remplace l'ouverture au bord de l'écran pour éviter tout déclenchement accidentel. Déplaçable au glisser-déposer, masqué en plein écran et toujours accessible.",
        [["Activation", "Paramètres → Ouverture"], ["Déplacement", "Glisser-déposer libre"], ["Fermeture auto", "5 s sans la souris"], ["Plein écran", "Caché automatiquement"]]
      );
      searchInput.focus();
    });
  }

  Array.prototype.slice.call(document.querySelectorAll(".demo-qtile")).forEach(function (tile) {
    tile.addEventListener("click", function () {
      var on = tile.getAttribute("aria-pressed") === "true";
      tile.setAttribute("aria-pressed", on ? "false" : "true");
      var titre = tile.getAttribute("data-title") || "Paramètre rapide";
      renderSpotlight(
        "Paramètres rapides · en direct",
        titre + (on ? " désactivé" : " activé"),
        "Les tuiles rapides lisent l'état réel de Windows. La molette règle le volume ou la luminosité directement sur la tuile.",
        [["Contrôle", titre], ["Interaction", "Clic + molette"], ["Synchronisation", "Temps réel (15 s)"], ["Barre", "Ouvre la liste Wi-Fi / BT"]]
      );
    });
  });

  Array.prototype.slice.call(document.querySelectorAll(".mode-pill")).forEach(function (pill) {
    pill.addEventListener("click", function () {
      Array.prototype.slice.call(document.querySelectorAll(".mode-pill")).forEach(function (p) {
        p.setAttribute("aria-pressed", "false");
      });
      pill.setAttribute("aria-pressed", "true");
      if (liveLabel && pinBtn) {
        liveLabel.textContent = pinBtn.getAttribute("aria-pressed") === "true"
          ? "Épinglé · espace écran réservé"
          : "Panneau fluide · Ctrl+Alt+B";
      }
      var mode = pill.getAttribute("data-mode");
      if (mode === "recherche") {
        searchInput.value = "5 km en miles";
        updateSearch();
      } else if (mode === "outils") {
        searchInput.value = "";
        renderEntries(ITEMS);
        renderSpotlight(
          "Nouveautés 4.1 · Outils intégrés",
          "Nouveau, Pipette, Locksmith & Éveil",
          "Crée depuis tes modèles (modeles\\), capture n'importe quel pixel avec loupe (#RRGGBB / rgb), identifie qui verrouille un fichier ou empêche la mise en veille.",
          [["Nouveau", "Dossier, .txt ou modèles"], ["Pipette", "Loupe #hex / rgb()"], ["Locksmith", "Fermer ou Arrêter"], ["Premier plan", "Win+Ctrl+T"]]
        );
      } else if (mode === "barre") {
        searchInput.value = "";
        renderEntries(ITEMS);
        renderSpotlight(
          "Barre des tâches optionnelle (4 bords)",
          "Bas, haut, gauche ou droite — sans toucher Explorer",
          "Masque la barre Windows de façon réversible, ajoute des vignettes DWM en direct, un Menu Démarrer centré (4.1) et un glissement auto-masqué fluide.",
          [["Position", "4 bords (opposé panneau)"], ["Menu Démarrer", "Gauche ou centré (4.1)"], ["Panneaux", "Rapides, Notifs, Calendrier"], ["Récupération", "Watchdog + --restore"]]
        );
      } else {
        searchInput.value = "";
        renderEntries(ITEMS);
      }
    });
  });

  renderEntries(ITEMS);
})();
