// Espace Compte Lustr : connexion GitHub publique (lecture seule) ou profil local, suivi dons/achats dans localStorage.
// Aucun mot de passe, aucun cookie, aucune donnée bancaire ; tout texte est inséré via textContent.
(function () {
  "use strict";
  var CLE = "lustr_account_v1";

  var LOGIN_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
  var NAME_RE = /^[^<>{}`;\\]{1,40}$/;
  var EMAIL_RE = /^[^\s<>'";`\\]+@[^\s<>'";`\\]+\.[^\s<>'";`\\]{2,}$/;
  var KEY_RE = /^[A-Za-z0-9._-]{0,64}$/;

  function el(id) { return document.getElementById(id); }

  function propreTexte(v, max) {
    return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f<>`]/g, "").trim().slice(0, max);
  }

  function safeJsonParse(raw) {
    return JSON.parse(raw, function (k, v) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") return undefined;
      return v;
    });
  }

  function normaliserCompte(d) {
    if (!d || typeof d !== "object" || Array.isArray(d)) return null;
    var mode = d.mode === "github" ? "github" : "local";
    var login = mode === "github" ? propreTexte(d.login, 39) : "";
    if (mode === "github" && !LOGIN_RE.test(login)) return null;
    var name = propreTexte(d.name || login, 40);
    if (!name || !NAME_RE.test(name)) return null;
    var rawEmail = mode === "local" ? propreTexte(d.email, 80) : "";
    var email = rawEmail && EMAIL_RE.test(rawEmail) ? rawEmail : "";
    var rawKey = propreTexte(d.licenseKey, 64);
    var licenseKey = KEY_RE.test(rawKey) ? rawKey : "";
    var since = /^\d{4}-\d{2}-\d{2}$/.test(String(d.since || "")) ? String(d.since) : "";
    return {
      mode: mode,
      login: login,
      name: name,
      email: email,
      donor: d.donor === true,
      licenseKey: licenseKey,
      since: since
    };
  }

  function lireCompte() {
    try {
      var raw = localStorage.getItem(CLE);
      return raw ? normaliserCompte(safeJsonParse(raw)) : null;
    } catch (e) { return null; }
  }

  function sauverCompte(data) {
    try {
      if (data) localStorage.setItem(CLE, JSON.stringify(data));
      else localStorage.removeItem(CLE);
    } catch (e) {}
    majHeaderBadge(data);
  }

  function initiales(nom) {
    var parts = String(nom || "LU").trim().split(/[\s._-]+/).filter(Boolean);
    if (!parts.length) return "LU";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }

  function majHeaderBadge(compte) {
    var pill = el("header-account");
    if (!pill) return;
    if (compte && compte.name) {
      pill.textContent = compte.name;
      pill.classList.add("connected");
    } else {
      pill.textContent = "Mon compte";
      pill.classList.remove("connected");
    }
  }

  function afficherHistorique(compte) {
    var ul = el("acc-history");
    if (!ul) return;
    ul.textContent = "";
    var lignes = [];
    if (compte.donor) {
      lignes.push({ titre: "Soutien GitHub Sponsors actif", badge: "Donateur", classe: "ok", detail: "Géré depuis ton compte GitHub (facturation et reçus officiels)." });
    }
    if (compte.licenseKey) {
      lignes.push({ titre: "Référence Pack Supporter enregistrée", badge: "Local", classe: "leger", detail: "Clé mémorisée sur cet appareil : " + compte.licenseKey.slice(0, 10) + "…" });
    }
    if (!lignes.length) {
      var vide = document.createElement("li");
      vide.className = "vide";
      vide.textContent = "Aucun don ou achat enregistré pour l'instant. Tes futurs achats Pack Supporter et soutiens apparaîtront ici.";
      ul.appendChild(vide);
      return;
    }
    lignes.forEach(function (item) {
      var li = document.createElement("li");
      var t = document.createElement("span");
      t.className = "fiche-titre";
      t.textContent = item.titre;
      var meta = document.createElement("div");
      meta.className = "meta";
      var b = document.createElement("span");
      b.className = "badge " + item.classe;
      b.textContent = item.badge;
      meta.appendChild(b);
      var d = document.createElement("p");
      d.className = "detail mb-0";
      d.textContent = item.detail;
      li.appendChild(t);
      li.appendChild(meta);
      li.appendChild(d);
      ul.appendChild(li);
    });
  }

  function rendre() {
    var compte = lireCompte();
    var authSec = el("auth-section");
    var dashSec = el("dashboard-section");
    majHeaderBadge(compte);
    if (!authSec || !dashSec) return;

    if (!compte) {
      authSec.hidden = false;
      dashSec.hidden = true;
      return;
    }

    authSec.hidden = true;
    dashSec.hidden = false;
    el("acc-avatar").textContent = initiales(compte.name);
    el("acc-name").textContent = compte.name;

    var metaTexte = compte.mode === "github"
      ? "Connecté via GitHub (@" + compte.login + ")"
      : "Profil local" + (compte.email ? " · " + compte.email : "");
    if (compte.since) metaTexte += " · depuis le " + compte.since;
    el("acc-meta").textContent = metaTexte;

    var supPill = el("acc-supporter-pill");
    if (supPill) supPill.hidden = !compte.donor;

    var ghLink = el("acc-gh-link");
    if (compte.mode === "github" && compte.login) {
      ghLink.href = "https://github.com/" + encodeURIComponent(compte.login);
      ghLink.hidden = false;
    } else {
      ghLink.hidden = true;
    }

    var donorToggle = el("donor-toggle");
    var donorBadge = el("donor-badge");
    donorToggle.checked = !!compte.donor;
    donorBadge.textContent = compte.donor ? "Soutien actif (Sponsors)" : "Aucun don enregistré localement";
    donorBadge.className = "badge " + (compte.donor ? "ok" : "leger");

    var keyInput = el("license-key");
    var packBadge = el("pack-badge");
    keyInput.value = compte.licenseKey || "";
    packBadge.textContent = compte.licenseKey ? "Référence enregistrée" : "En préparation";
    packBadge.className = "badge " + (compte.licenseKey ? "ok" : "moyen");

    afficherHistorique(compte);
  }

  // Connexion par pseudo GitHub public (API publique en lecture seule)
  var ghForm = el("login-github-form");
  if (ghForm) {
    ghForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var login = el("gh-username").value.trim().replace(/^@/, "");
      var status = el("gh-status");
      var submitBtn = el("gh-submit");
      if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(login)) {
        status.textContent = "Nom d'utilisateur GitHub invalide.";
        return;
      }
      submitBtn.disabled = true;
      status.textContent = "Vérification du profil GitHub…";
      fetch("https://api.github.com/users/" + encodeURIComponent(login), {
        headers: { Accept: "application/vnd.github+json" }
      }).then(function (r) {
        if (r.status === 404) throw new Error("notfound");
        if (!r.ok) throw new Error("api");
        return r.json();
      }).then(function (u) {
        sauverCompte({
          mode: "github",
          login: u.login || login,
          name: u.name || u.login || login,
          email: "",
          donor: false,
          licenseKey: "",
          since: new Date().toISOString().slice(0, 10)
        });
        status.textContent = "";
        rendre();
      }).catch(function (err) {
        status.textContent = err && err.message === "notfound"
          ? "Compte GitHub introuvable. Vérifie le pseudo ou utilise un profil local."
          : "Impossible de joindre l'API GitHub pour le moment. Tu peux utiliser le profil local.";
      }).finally(function () {
        submitBtn.disabled = false;
      });
    });
  }

  // Connexion locale
  var localForm = el("login-local-form");
  if (localForm) {
    localForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = propreTexte(el("local-name").value, 40);
      var email = propreTexte(el("local-email").value, 80);
      if (!name || !NAME_RE.test(name)) return;
      if (email && !EMAIL_RE.test(email)) email = "";
      sauverCompte({
        mode: "local",
        login: "",
        name: name,
        email: email,
        donor: false,
        licenseKey: "",
        since: new Date().toISOString().slice(0, 10)
      });
      rendre();
    });
  }

  // Déconnexion
  var logoutBtn = el("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      sauverCompte(null);
      rendre();
    });
  }

  // Bascule statut donateur
  var donorToggle = el("donor-toggle");
  if (donorToggle) {
    donorToggle.addEventListener("change", function () {
      var c = lireCompte();
      if (!c) return;
      c.donor = donorToggle.checked;
      sauverCompte(c);
      rendre();
    });
  }

  // Enregistrement / effacement d'une référence Pack Supporter
  var keyForm = el("key-form");
  if (keyForm) {
    keyForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var c = lireCompte();
      if (!c) return;
      var val = propreTexte(el("license-key").value, 64);
      if (val && !KEY_RE.test(val)) {
        el("key-status").textContent = "Format invalide : utilise uniquement lettres, chiffres, tirets ou points.";
        return;
      }
      c.licenseKey = val;
      sauverCompte(c);
      el("key-status").textContent = val ? "Référence enregistrée localement sur ce navigateur." : "Aucune référence enregistrée.";
      rendre();
    });
  }

  var clearKeyBtn = el("clear-key-btn");
  if (clearKeyBtn) {
    clearKeyBtn.addEventListener("click", function () {
      var c = lireCompte();
      if (!c) return;
      c.licenseKey = "";
      sauverCompte(c);
      el("key-status").textContent = "Référence effacée.";
      rendre();
    });
  }

  // Export & effacement complet
  var exportBtn = el("export-data-btn");
  if (exportBtn) {
    exportBtn.addEventListener("click", function () {
      var c = lireCompte();
      if (!c) return;
      var txt = JSON.stringify(c, null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          el("pref-status").textContent = "Données copiées dans le presse-papiers.";
        }).catch(function () {
          el("pref-status").textContent = "Copie impossible sur ce navigateur.";
        });
      } else {
        el("pref-status").textContent = "Presse-papiers non disponible.";
      }
    });
  }

  var wipeBtn = el("wipe-data-btn");
  var wipeTimer = null;
  if (wipeBtn) {
    wipeBtn.addEventListener("click", function () {
      if (wipeBtn.getAttribute("data-confirm") !== "1") {
        wipeBtn.setAttribute("data-confirm", "1");
        wipeBtn.textContent = "Confirmer l'effacement ?";
        el("pref-status").textContent = "Clique à nouveau dans les 5 secondes pour tout effacer.";
        clearTimeout(wipeTimer);
        wipeTimer = setTimeout(function () {
          wipeBtn.removeAttribute("data-confirm");
          wipeBtn.textContent = "Tout effacer localement";
        }, 5000);
        return;
      }
      clearTimeout(wipeTimer);
      wipeBtn.removeAttribute("data-confirm");
      wipeBtn.textContent = "Tout effacer localement";
      try {
        localStorage.removeItem(CLE);
        localStorage.removeItem("lustr_theme");
      } catch (e) {}
      majHeaderBadge(null);
      rendre();
    });
  }

  window.addEventListener("storage", function (e) {
    if (e.key === CLE) rendre();
  });

  rendre();
})();
