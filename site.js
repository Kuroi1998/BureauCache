(function () {
  "use strict";
  var DEPOT = "Kuroi1998/BureauCache";
  var ORDRE = { "en-cours": 0, "connu": 1 };
  var GRAVITE = { grave: 0, moyen: 1, leger: 2 };

  function el(id) { return document.getElementById(id); }
  function texte(v, max) { v = String(v == null ? "" : v); return max && v.length > max ? v.slice(0, max) + "…" : v; }

  var sidebar = el("sidebar");
  var toggleBtn = el("sidebar-toggle");
  var headerEl = el("header");
  var backdrop = null;
  if (sidebar && toggleBtn) {
    backdrop = document.createElement("div");
    backdrop.className = "sidebar-backdrop";
    backdrop.setAttribute("aria-hidden", "true");
    document.body.appendChild(backdrop);

    function estMobile() { return window.innerWidth <= 1100; }

    var SIDEBAR_CLE = "lustr_sidebar_desktop";

    function setSidebarOpen(open, sauver) {
      sidebar.classList.toggle("inactive", !open);
      sidebar.setAttribute("aria-hidden", open ? "false" : "true");
      document.body.classList.toggle("sidebar-closed", !open);
      if (!open && headerEl) {
        if (toggleBtn.parentNode !== headerEl) headerEl.insertBefore(toggleBtn, headerEl.firstChild);
      } else if (toggleBtn.parentNode !== document.body) {
        document.body.appendChild(toggleBtn);
      }
      var mobileOpen = open && estMobile();
      document.body.classList.toggle("sidebar-mobile-open", mobileOpen);
      toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
      toggleBtn.setAttribute("aria-label", open ? "Masquer le menu" : "Ouvrir le menu");
      toggleBtn.title = open ? "Masquer le menu" : "Ouvrir le menu";
      if (backdrop) backdrop.classList.toggle("visible", mobileOpen);
      if (sauver && !estMobile()) {
        try { localStorage.setItem(SIDEBAR_CLE, open ? "1" : "0"); } catch (e) {}
      }
    }

    var desktopOpen = false;
    try {
      if (localStorage.getItem(SIDEBAR_CLE) === "1") desktopOpen = true;
    } catch (e) {}
    setSidebarOpen(estMobile() ? false : desktopOpen, false);

    toggleBtn.addEventListener("click", function () {
      setSidebarOpen(sidebar.classList.contains("inactive"), true);
    });

    backdrop.addEventListener("click", function () {
      setSidebarOpen(false, false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && estMobile() && !sidebar.classList.contains("inactive")) {
        setSidebarOpen(false, false);
        toggleBtn.focus();
      }
    });

    Array.prototype.slice.call(sidebar.querySelectorAll("a[href]")).forEach(function (a) {
      a.addEventListener("click", function () {
        if (estMobile()) setSidebarOpen(false, false);
      });
    });

    var etaitMobile = estMobile();
    window.addEventListener("resize", function () {
      var maintenantMobile = estMobile();
      if (maintenantMobile && !etaitMobile) setSidebarOpen(false, false);
      else if (!maintenantMobile && etaitMobile) {
        var pref = false;
        try { if (localStorage.getItem(SIDEBAR_CLE) === "1") pref = true; } catch (e) {}
        setSidebarOpen(pref, false);
      } else if (backdrop) {
        backdrop.classList.toggle("visible", !sidebar.classList.contains("inactive") && maintenantMobile);
      }
      etaitMobile = maintenantMobile;
    });
  }

  var siteToast = document.createElement("div");
  siteToast.className = "site-toast";
  siteToast.setAttribute("role", "status");
  siteToast.setAttribute("aria-live", "polite");
  document.body.appendChild(siteToast);
  var toastTimer = null;
  function showToast(msg) {
    siteToast.textContent = msg;
    siteToast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { siteToast.classList.remove("visible"); }, 2600);
  }

  var readBar = document.createElement("div");
  readBar.className = "read-progress";
  readBar.setAttribute("aria-hidden", "true");
  document.body.appendChild(readBar);

  var backTop = document.createElement("button");
  backTop.type = "button";
  backTop.className = "back-top";
  backTop.textContent = "↑";
  backTop.setAttribute("aria-label", "Revenir en haut de la page");
  backTop.title = "Haut de page";
  backTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.body.appendChild(backTop);

  function majScrollUi() {
    var y = window.scrollY || 0;
    backTop.classList.toggle("visible", y > 450);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var pct = max > 0 ? Math.max(0, Math.min(1, y / max)) : 0;
    readBar.style.transform = "scaleX(" + pct.toFixed(4) + ")";
  }
  window.addEventListener("scroll", majScrollUi, { passive: true });
  window.addEventListener("resize", majScrollUi, { passive: true });
  majScrollUi();

  var guideSearch = el("guide-search");
  var guideStatus = el("guide-search-status");
  if (guideSearch) {
    var chapters = Array.prototype.slice.call(document.querySelectorAll("#main section[id]"));
    function filtrerGuide() {
      var q = sansAccent(guideSearch.value.slice(0, 100));
      var visible = 0;
      chapters.forEach(function (sec) {
        var match = !q || sansAccent(sec.textContent).indexOf(q) >= 0;
        sec.hidden = !match;
        if (match) visible++;
      });
      if (guideStatus) {
        guideStatus.textContent = !q
          ? ""
          : visible
            ? visible + (visible > 1 ? " chapitres correspondent." : " chapitre correspond.")
            : "Aucun chapitre ne correspond à « " + texte(guideSearch.value.trim(), 40) + " ».";
      }
      majScrollUi();
    }
    guideSearch.addEventListener("input", filtrerGuide);
    guideSearch.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && guideSearch.value) {
        guideSearch.value = "";
        filtrerGuide();
      }
    });
    Array.prototype.slice.call(document.querySelectorAll('a[href^="#"]')).forEach(function (a) {
      a.addEventListener("click", function () {
        if (guideSearch.value) {
          guideSearch.value = "";
          filtrerGuide();
        }
      });
    });
  }

  var menuAnchorLinks = Array.prototype.slice.call(document.querySelectorAll('#menu a[href^="#"]'));
  if (menuAnchorLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    var targets = [];
    menuAnchorLinks.forEach(function (a) {
      var id = a.getAttribute("href").slice(1);
      var sec = el(id);
      if (sec) { byId[id] = a; targets.push(sec); }
    });
    if (targets.length) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          menuAnchorLinks.forEach(function (l) { l.removeAttribute("aria-current"); });
          var link = byId[entry.target.id];
          if (link) link.setAttribute("aria-current", "location");
        });
      }, { rootMargin: "-25% 0px -60% 0px" });
      targets.forEach(function (t) { obs.observe(t); });
    }
  }

  var desktopStage = el("desktop-stage");
  if (desktopStage) {
    var stageBtns = Array.prototype.slice.call(document.querySelectorAll(".stage-switch-btn"));
    stageBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.getAttribute("data-stage-mode") || "after";
        desktopStage.setAttribute("data-mode", mode);
        stageBtns.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
      });
    });
  }

  var macTitle = el("mac-win-title");
  var macDesc = el("mac-win-desc");
  if (macTitle && macDesc) {
    var macButtons = Array.prototype.slice.call(document.querySelectorAll("[data-mac-title]"));
    macButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        macTitle.textContent = btn.getAttribute("data-mac-title") || "";
        macDesc.textContent = btn.getAttribute("data-mac-desc") || "";
        macButtons.forEach(function (b) {
          b.classList.remove("active");
          b.classList.remove("selected");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add(btn.classList.contains("dock-icon") ? "selected" : "active");
        btn.setAttribute("aria-pressed", "true");
      });
    });
  }

  Array.prototype.slice.call(document.querySelectorAll("#menu .opener")).forEach(function (op) {
    op.setAttribute("aria-expanded", op.classList.contains("active") ? "true" : "false");
    op.addEventListener("click", function () {
      var on = op.classList.toggle("active");
      op.setAttribute("aria-expanded", on ? "true" : "false");
    });
  });

  function sansAccent(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }

  var SITE_INDEX = [
    { titre: "Télécharger Lustr", desc: "Dernière version signée, prérequis et SmartScreen", url: "telecharger.html", mots: "telecharger download exe installer windows 10 11 smartscreen portable" },
    { titre: "Interface façon macOS & barre", desc: "Barre en haut, Dock centré, Menu Démarrer, sortie audio, zone ^", url: "guide.html#barre", mots: "macos dock barre taches demarrer centre verre flou audio casque son zone ^" },
    { titre: "Raccourcis clavier & manette Xbox", desc: "Ctrl+Alt+B, Ctrl+Alt+Espace, Ctrl+K, Win+Ctrl+T, PadHints", url: "guide.html#raccourcis", mots: "raccourci clavier touche ctrl alt espace win tab manette xbox padhints" },
    { titre: "Recherche, jeux & chemins", desc: "Steam, Epic, Xbox, C:\\, ~\\, calculatrice =, conversions, kill", url: "guide.html#recherche", mots: "recherche jeu steam epic xbox chemin dossier c: ~ calcul conversion unite kill web alias" },
    { titre: "Outils, Tableau de bord & Nettoyage", desc: "Pipette, Locksmith, Modèles, Éveil, CPU/RAM/Disques, Corbeille", url: "guide.html#outils", mots: "outil pipette couleur locksmith modele nouveau eveil veille presse papier tableau bord cpu ram disque nettoyage corbeille meteo" },
    { titre: "Ouverture & bouton flottant", desc: "Bord d'écran, bouton déplaçable, mode épinglé, carte 450 ms", url: "guide.html#ouverture", mots: "ouverture bord ecran bouton flottant epingle plein ecran carte details" },
    { titre: "Organisation & rangement auto", desc: "Tri favoris/listes, badge Nouveau, FileId NTFS et annulation", url: "guide.html#organisation", mots: "organisation tri favori liste rangement automatique archive ntfs annuler" },
    { titre: "Apparence, icônes & langues", desc: "Thèmes, opacité, polices, 12 icônes perso, FR/EN/ES, contraste 7:1", url: "guide.html#personnalisation", mots: "personnalisation personnaliser apparence theme opacite police icone fond couleur langue francais anglais espagnol contraste lecteur" },
    { titre: "Vie privée, sauvegardes & --restore", desc: "Watchdog, essai 10 s, zéro télémétrie, RSA-3072", url: "guide.html#securite", mots: "securite vie privee sauvegarde watchdog restore signature rsa mise a jour" },
    { titre: "Roadmap & niveau technologique", desc: "Avancement 96 %, Lustr 5.1 publiée, 5.2 Lecteur média intégré, Pack Supporter", url: "roadmap.html", mots: "roadmap feuille route avancement niveau technologique rust futur idee 5.0 5.1 5.2 lecteur media" },
    { titre: "Démo interactive", desc: "Tester le panneau Lustr dans le navigateur", url: "demo.html", mots: "demo interactive tester essayer simulateur navigateur" },
    { titre: "Problèmes connus et corrigés", desc: "Suivi QA transparent, contournements et discussions GitHub", url: "problemes.html", mots: "probleme bug connu corrige erreur suivi" },
    { titre: "Mon compte & Pont PC", desc: "Connexion GitHub/locale, dons Sponsors, Pack Supporter, 127.0.0.1", url: "compte.html", mots: "compte connexion don sponsor achat pack supporter pont pc local" }
  ];

  function rechercherIndex(qRaw) {
    var termes = sansAccent(qRaw).split(/\s+/).filter(Boolean);
    if (!termes.length) return [];
    return SITE_INDEX.map(function (item) {
      var t = sansAccent(item.titre);
      var d = sansAccent(item.desc);
      var m = sansAccent(item.mots);
      var score = 0;
      for (var i = 0; i < termes.length; i++) {
        var w = termes[i];
        if (t.indexOf(w) >= 0) score += 10;
        else if (m.indexOf(w) >= 0) score += 5;
        else if (d.indexOf(w) >= 0) score += 3;
      }
      return { item: item, score: score };
    }).filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 4)
      .map(function (x) { return x.item; });
  }

  var sideForm = el("sidebar-search-form");
  var sideInput = el("sidebar-query");
  if (sideForm && sideInput) {
    var sideResults = document.createElement("ul");
    sideResults.className = "sidebar-results";
    sideResults.setAttribute("aria-label", "Suggestions de navigation");
    sideResults.hidden = true;
    sideForm.appendChild(sideResults);

    function majSideResults() {
      var q = sideInput.value.trim().slice(0, 100);
      sideResults.textContent = "";
      if (!q) { sideResults.hidden = true; return []; }
      var hits = rechercherIndex(q);
      if (!hits.length) { sideResults.hidden = true; return []; }
      hits.forEach(function (h) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = h.url;
        var st = document.createElement("strong");
        st.textContent = h.titre;
        var sm = document.createElement("small");
        sm.textContent = h.desc;
        a.appendChild(st);
        a.appendChild(sm);
        li.appendChild(a);
        sideResults.appendChild(li);
      });
      sideResults.hidden = false;
      return hits;
    }

    sideInput.addEventListener("input", majSideResults);
    sideForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var hits = majSideResults();
      if (hits.length) location.href = hits[0].url;
      else if (sideInput.value.trim()) location.href = "guide.html";
    });
  }

  var headerAcc = el("header-account");
  function syncHeaderAccount() {
    if (!headerAcc) return;
    try {
      var rawAcc = localStorage.getItem("lustr_account_v1");
      var acc = rawAcc ? JSON.parse(rawAcc, function (k, v) {
        return (k === "__proto__" || k === "constructor" || k === "prototype") ? undefined : v;
      }) : null;
      if (acc && typeof acc === "object" && !Array.isArray(acc) && typeof acc.name === "string" && acc.name.trim()) {
        headerAcc.textContent = texte(acc.name.replace(/[\u0000-\u001f\u007f]/g, "").trim(), 22);
        headerAcc.classList.add("connected");
      } else {
        headerAcc.textContent = "Mon compte";
        headerAcc.classList.remove("connected");
      }
    } catch (e) {
      headerAcc.textContent = "Mon compte";
      headerAcc.classList.remove("connected");
    }
  }
  syncHeaderAccount();
  window.addEventListener("storage", function (e) {
    if (e.key === "lustr_account_v1") syncHeaderAccount();
  });

  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      var cible = el("guide-search") || el("demo-search") || el("f-texte") || el("sidebar-query");
      if (!cible) return;
      e.preventDefault();
      cible.focus();
      if (cible.select) cible.select();
    }
  });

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

  if (el("ouverts") || el("idees")) {
    fetch("problemes.json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    }).then(function (d) {
      var probs = (d.problemes || []).filter(function (p) { return p && p.titre; });
      var ouverts = probs.filter(function (p) { return ORDRE.hasOwnProperty(p.statut); });
      var corriges = probs.filter(function (p) { return p.statut === "corrige" || p.statut === "a-paraitre"; });
      ouverts.sort(function (a, b) {
        var oa = ORDRE[a.statut], ob = ORDRE[b.statut];
        if (oa !== ob) return oa - ob;
        var ga = GRAVITE.hasOwnProperty(a.gravite) ? GRAVITE[a.gravite] : 2;
        var gb = GRAVITE.hasOwnProperty(b.gravite) ? GRAVITE[b.gravite] : 2;
        return ga - gb;
      });
      if (el("n-ouverts")) el("n-ouverts").textContent = ouverts.length;
      if (el("n-corriges")) el("n-corriges").textContent = corriges.length;
      if (d.maj && el("maj-liste")) el("maj-liste").textContent = "Liste mise à jour le " + texte(d.maj, 20) + ".";
      liste("ouverts", ouverts.slice(0, 5), ligne, "Aucun problème connu en ce moment.");
      liste("idees", (d.idees || []).filter(function (i) { return i && i.titre; }), idee, "Aucune pour l'instant.");
      if (el("etat")) el("etat").textContent = "";
    }).catch(function () {
      if (el("etat")) el("etat").textContent = "Impossible de charger la liste pour l'instant.";
    });

    if (el("n-attente")) {
      var q = encodeURIComponent("repo:" + DEPOT + " is:issue is:open label:\"à trier\"");
      fetch("https://api.github.com/search/issues?per_page=1&q=" + q, { headers: { Accept: "application/vnd.github+json" } })
        .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        .then(function (d) { el("n-attente").textContent = d && typeof d.total_count === "number" ? d.total_count : "–"; })
        .catch(function () { el("n-attente").textContent = "–"; });
    }
  }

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
      desc: "Épinglé dans les favoris (Ctrl+1) et protégé du rangement automatique. Flèche droite parcourt son contenu, Ctrl+Entrée l'affiche dans l'Explorateur.",
      facts: [["Catégorie", "Dossiers (Favori)"], ["Usage", "Ouvert 25 fois · aujourd'hui"], ["Flèche droite", "Parcourir le dossier"], ["Protection", "Jamais déplacé"]]
    },
    {
      id: "witcher", label: "🎮 The Witcher 3", tag: "Steam", norm: "witcher 3 the witcher steam jeu",
      k: "Jeux · Steam / Epic / Xbox", title: "The Witcher 3",
      desc: "Lu directement depuis les manifestes locaux (sans compte ni réseau). Les titres sont normalisés : « witcher 3 » ou « skate3 » trouvent le jeu, avec pochette locale Steam.",
      facts: [["Source", "Manifeste local Steam"], ["Tri", "Joués récemment en tête"], ["Plein écran", "Panneau coupé en jeu"], ["Rafraîchi", "Auto toutes les 10 min"]]
    },
    {
      id: "pdf", label: "📄 Compte-rendu.pdf", tag: "Nouveau", norm: "compte rendu pdf document",
      k: "Badge « Nouveau » · Locksmith", title: "Compte-rendu.pdf",
      desc: "La carte de détails apparaît après 450 ms au clavier ou à la manette. Le menu contextuel propose « Qui utilise ce fichier ? » (Locksmith) pour fermer un programme qui le bloque.",
      facts: [["Type", "Document PDF"], ["Outil", "Qui utilise ce fichier ?"], ["Tri des listes", "Nom / Usage / Récents"], ["Indexation", "Contenu cherchable"]]
    },
    {
      id: "son", label: "🎧 Sortie audio · Casque", tag: "Rapide", norm: "son audio casque haut parleurs sortie",
      k: "Paramètres rapides · Sortie audio", title: "Changer de sortie audio en 1 clic",
      desc: "Un bouton casque dans la carte Volume des Paramètres rapides liste tes sorties actives (casque, haut-parleurs, écran) et bascule sans ouvrir les Paramètres Windows.",
      facts: [["Accès", "Bouton casque (Volume)"], ["Molette", "Règle le volume en direct"], ["Icône barre", "1 à 3 ondes selon niveau"], ["Zone ^", "Grille 4 colonnes"]]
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
    "mm2": ["A", 1e-6, "mm²"], "mm²": ["A", 1e-6, "mm²"],
    "cm2": ["A", 1e-4, "cm²"], "cm²": ["A", 1e-4, "cm²"],
    "m2": ["A", 1, "m²"], "m²": ["A", 1, "m²"],
    "ha": ["A", 1e4, "ha"], "km2": ["A", 1e6, "km²"], "km²": ["A", 1e6, "km²"],
    "ft2": ["A", 0.09290304, "ft²"], "ft²": ["A", 0.09290304, "ft²"],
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
    var m = /^\s*([+\-]?\d+(?:[.,]\d+)?)\s*([a-zA-Z0-9°²/]+)\s+(?:en|in|to|a|à|->|=>|vers)\s+([a-zA-Z0-9°²/]+)\s*$/i.exec(q);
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

  var lastCopyValue = "";

  function updateSearch() {
    var raw = searchInput.value.trim().slice(0, 120);
    lastCopyValue = "";
    if (!raw) {
      renderEntries(ITEMS);
      return;
    }
    if (/^[a-zA-Z]:|^~[\\/]|^%[a-zA-Z0-9_]+%[\\/]/.test(raw)) {
      renderEntries([
        { label: "📁 Documents", tag: "Dossier", k: "Navigation par chemin", title: "Parcours local · " + raw, desc: "Liste jusqu'à 40 éléments sur les disques locaux. Tab complète le nom, Maj+Tab remonte d'un niveau et les dossiers habituels passent en tête.", facts: [["Préfixes", "C:\\, ~\\, %VAR%\\"], ["Complétion", "Tab / Maj+Tab"], ["Flèche droite", "Entre dans l'élément"], ["Réseau", "Ignoré (rapide)"]] },
        { label: "📄 Notes-Lustr.txt", tag: "Fichier", k: "Navigation par chemin", title: "Notes-Lustr.txt", desc: "Entrée ouvre le fichier directement sans lancer l'Explorateur.", facts: [["Action Entrée", "Ouvrir le fichier"], ["Tri", "Dossiers puis usage"], ["Historique", "Dossiers seuls gardés"], ["Latence", "< 60 ms local"]] }
      ]);
      return;
    }
    if (/^kill\b/i.test(raw)) {
      var cible = raw.replace(/^kill\s*/i, "").trim() || "chrome";
      renderEntries([{
        label: "⛔ Arrêter « " + texte(cible, 20) + " » (3 processus)",
        tag: "Confirmation",
        k: "Process Killer (kill)",
        title: "Fermer un programme par son nom",
        desc: "Liste les processus de ta session correspondant à « " + cible + " » (hors Windows et Lustr). Une confirmation « Non » par défaut évite toute perte de travail.",
        facts: [["Syntaxe", "kill <nom>"], ["Sécurité", "Confirmation requise"], ["Protégés", "Windows & Lustr"], ["Portée", "Session utilisateur"]]
      }]);
      return;
    }
    if (raw.charAt(0) === "=" || (/[+\-*/×÷]/.test(raw) && !/[a-zA-Z]/.test(raw))) {
      var expr = raw.charAt(0) === "=" ? raw.slice(1) : raw;
      var calc = calcExpression(expr);
      if (raw.charAt(0) === "=" || calc !== null) {
        if (calc !== null) lastCopyValue = calc;
        renderEntries([{
          label: calc !== null ? "🧮 = " + calc : "🧮 Tape une expression (ex. = 12*7)",
          tag: "Entrée copie",
          k: "Calculatrice instantanée (=)",
          title: calc !== null ? raw + " → " + calc : "Calculatrice Lustr",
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
        desc: "Ouvre la requête dans ton moteur configuré ou via tes mots-clés personnalisés (ex. yt chat).",
        facts: [["Préfixe", "? ou mot-clé"], ["Moteur", "Google / Bing / DDG"], ["Action Entrée", "Ouvre le navigateur"], ["Historique", "Non conservé"]]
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
      lastCopyValue = conv;
      renderEntries([{
        label: "📐 " + conv,
        tag: "Entrée copie",
        k: "Convertisseur d'unités",
        title: raw + " = " + conv,
        desc: "Conversions hors ligne sur 8 dimensions : longueur, masse, volume, surface, vitesse, durée, données et température (6 chiffres significatifs).",
        facts: [["Dimensions", "8 grandeurs"], ["Précision", "6 chiffres signif."], ["Mots-clés", "en / in / to / ->"], ["Action Entrée", "Copie le résultat"]]
      }]);
      return;
    }
    var qNorm = plat(raw);
    var hits = ITEMS.filter(function (it) { return fuzzyMatch(qNorm, it.norm); });
    if (!hits.length) {
      renderEntries([{
        label: "🔎 Chercher « " + texte(raw, 24) + " » dans les documents",
        tag: "Windows Search",
        k: "Recherche dans le contenu",
        title: "Index Windows Search (bureau)",
        desc: "Après 300 ms, Lustr interroge l'index Windows Search sur les fichiers du bureau et ajoute la section « Dans le contenu ».",
        facts: [["Déclenchement", "3+ caractères (300 ms)"], ["Portée", "Bureau uniquement"], ["Tolérance", "Accents et fautes"], ["Fallback", "? pour le web"]]
      }]);
      return;
    }
    renderEntries(hits);
  }

  searchInput.addEventListener("input", updateSearch);
  searchInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && lastCopyValue) {
      e.preventDefault();
      var val = lastCopyValue;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(function () {
          if (spotK) spotK.textContent = "Copié dans le presse-papiers : " + val;
          showToast("Copié : " + val);
        }).catch(function () {});
      }
    }
  });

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
      if (liveLabel) liveLabel.textContent = pinned ? "Mode macOS · Barre & Dock centré" : "Épinglé · espace écran réservé";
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
        "Ouverture à la demande",
        "Bouton flottant sur le bureau",
        "Remplace l'ouverture au bord de l'écran pour éviter tout déclenchement accidentel. Déplaçable au glisser-déposer, masqué en plein écran.",
        [["Activation", "Paramètres → Ouverture"], ["Déplacement", "Glisser-déposer libre"], ["Fermeture auto", "5 s sans la souris"], ["Plein écran", "Caché automatiquement"]]
      );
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
        "Les tuiles rapides lisent l'état réel de Windows. La molette règle le volume ou la luminosité et le bouton casque bascule la sortie audio en 1 clic.",
        [["Contrôle", titre], ["Interaction", "Clic + molette"], ["Synchronisation", "Temps réel (15 s)"], ["Audio", "Sortie en 1 clic"]]
      );
    });
  });

  Array.prototype.slice.call(document.querySelectorAll(".mode-pill")).forEach(function (pill) {
    pill.addEventListener("click", function () {
      Array.prototype.slice.call(document.querySelectorAll(".mode-pill")).forEach(function (p) {
        p.setAttribute("aria-pressed", "false");
      });
      pill.setAttribute("aria-pressed", "true");
      var mode = pill.getAttribute("data-mode");
      if (mode === "recherche") {
        if (liveLabel) liveLabel.textContent = "Recherche directe · Ctrl+Alt+Espace";
        searchInput.value = "5 km en miles";
        updateSearch();
      } else if (mode === "outils") {
        if (liveLabel) liveLabel.textContent = "Outils & Manette Xbox · PadHints";
        searchInput.value = "";
        renderEntries(ITEMS);
        renderSpotlight(
          "Outils intégrés & Manette Xbox",
          "Pipette, Locksmith, Modèles, Éveil & Pad",
          "Capture n'importe quel pixel (#RRGGBB / rgb), identifie qui verrouille un fichier, crée depuis tes modèles ou pilote tout depuis ton canapé à la manette Xbox.",
          [["Pipette", "Loupe #hex / rgb()"], ["Locksmith", "Fermer ou Arrêter"], ["Premier plan", "Win+Ctrl+T"], ["Manette", "A/B/X/Y + LB/RB"]]
        );
      } else if (mode === "panneau") {
        if (liveLabel) liveLabel.textContent = "Panneau fluide · Ctrl+Alt+B";
        searchInput.value = "";
        renderEntries(ITEMS);
      } else {
        if (liveLabel) liveLabel.textContent = "Mode macOS · Barre & Dock centré";
        searchInput.value = "";
        renderEntries(ITEMS);
        renderSpotlight(
          "Interface façon macOS · Barre & Dock",
          "Barre en haut ou Dock centré, sans toucher Explorer",
          "Place la barre Lustr en haut ou en bas, centre tes icônes façon Dock, profite du Menu Démarrer centré, des vignettes DWM en direct et du choix de sortie audio en un clic.",
          [["Position", "4 bords (haut/bas/côtés)"], ["Dock & Démarrer", "Icônes centrées"], ["Zone ^", "Grille 4 colonnes"], ["Récupération", "Watchdog + --restore"]]
        );
      }
    });
  });

  renderEntries(ITEMS);
})();
