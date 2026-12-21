// Pont local temps réel Site <-> Application Lustr PC (http://127.0.0.1:47291)
// Communication strictement locale (boucle locale), sans serveur tiers ni télémétrie.
// Pause automatique hors onglet actif, timeout court et validation stricte des réponses JSON.
(function () {
  "use strict";
  var BASE = "http://127.0.0.1:47291";
  var POLL_ONLINE_MS = 5000;
  var POLL_OFFLINE_STEPS = [18000, 45000, 120000];
  var TIMEOUT_MS = 1400;

  var timer = null;
  var offlineMisses = 0;
  var etat = {
    online: false,
    version: "",
    engine: "",
    theme: "",
    macosMode: null,
    panelOpen: null,
    lastSeen: ""
  };

  function el(id) { return document.getElementById(id); }
  function propre(v, max) {
    return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
  }

  function fetchAvecTimeout(url, opts) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS) : null;
    var cfg = Object.assign({}, opts || {});
    if (ctrl) cfg.signal = ctrl.signal;
    return fetch(url, cfg).finally(function () {
      if (t) clearTimeout(t);
    });
  }

  function majInterface() {
    var pill = el("bridge-pill");
    if (pill) {
      pill.classList.toggle("online", etat.online);
      pill.textContent = etat.online
        ? "Lustr " + (etat.version ? "v" + etat.version + " " : "") + "connecté"
        : "App PC hors ligne";
      pill.title = etat.online
        ? "Lustr tourne sur ce PC et communique avec le site"
        : "Lustr n'est pas détecté sur ce PC (ou pont local désactivé)";
    }

    var badge = el("bridge-badge");
    if (badge) {
      badge.textContent = etat.online ? "Connecté en direct" : "Hors ligne";
      badge.className = "badge " + (etat.online ? "ok" : "leger");
    }

    if (el("bridge-version")) el("bridge-version").textContent = etat.online && etat.version ? "v" + etat.version : "–";
    if (el("bridge-engine")) el("bridge-engine").textContent = etat.online && etat.engine ? etat.engine : "–";
    if (el("bridge-macos")) el("bridge-macos").textContent = etat.online && etat.macosMode !== null ? (etat.macosMode ? "Actif" : "Inactif") : "–";
    if (el("bridge-last")) el("bridge-last").textContent = etat.online && etat.lastSeen ? etat.lastSeen : "En attente de Lustr sur 127.0.0.1:47291";

    Array.prototype.slice.call(document.querySelectorAll("[data-bridge-action]")).forEach(function (btn) {
      btn.disabled = !etat.online;
    });
  }

  function planifier() {
    clearTimeout(timer);
    if (document.visibilityState === "hidden") return;
    var delai = etat.online
      ? POLL_ONLINE_MS
      : POLL_OFFLINE_STEPS[Math.min(offlineMisses, POLL_OFFLINE_STEPS.length - 1)];
    timer = setTimeout(sonder, delai);
  }

  function sonder() {
    clearTimeout(timer);
    if (document.visibilityState === "hidden") return;
    fetchAvecTimeout(BASE + "/api/v1/status", {
      method: "GET",
      mode: "cors",
      cache: "no-store",
      headers: { Accept: "application/json" }
    }).then(function (r) {
      if (!r.ok) throw new Error("http");
      return r.json();
    }).then(function (d) {
      if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("bad");
      etat.online = true;
      offlineMisses = 0;
      etat.version = propre(d.version, 16);
      etat.engine = propre(d.engine, 20);
      etat.theme = d.theme === "light" ? "light" : d.theme === "dark" ? "dark" : "";
      etat.macosMode = typeof d.macosMode === "boolean" ? d.macosMode : null;
      etat.panelOpen = typeof d.panelOpen === "boolean" ? d.panelOpen : null;
      etat.lastSeen = "Synchronisé à " + new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      majInterface();
      planifier();
    }).catch(function () {
      etat.online = false;
      offlineMisses++;
      majInterface();
      planifier();
    });
  }

  var ALLOWED_ACTIONS = {
    "open-panel": true,
    "open-settings": true,
    "set-theme": true,
    "check-update": true
  };

  function envoyerAction(action, value) {
    var msg = el("bridge-msg");
    if (!ALLOWED_ACTIONS[action]) return;
    if (action === "set-theme" && value !== "dark" && value !== "light") return;
    if (!etat.online) {
      if (msg) msg.textContent = "Lustr n'est pas connecté sur ce PC.";
      return;
    }
    if (msg) msg.textContent = "Envoi de l'action au logiciel…";
    var corps = { action: action };
    if (value !== undefined) corps.value = value;
    fetchAvecTimeout(BASE + "/api/v1/action", {
      method: "POST",
      mode: "cors",
      cache: "no-store",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(corps)
    }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      if (msg) msg.textContent = "Action exécutée dans Lustr.";
      setTimeout(sonder, 350);
    }).catch(function () {
      if (msg) msg.textContent = "Impossible d'exécuter l'action : vérifie que Lustr est actif.";
      sonder();
    });
  }

  // Branchement des boutons de commande sur compte.html
  Array.prototype.slice.call(document.querySelectorAll("[data-bridge-action]")).forEach(function (btn) {
    btn.addEventListener("click", function () {
      var act = btn.getAttribute("data-bridge-action");
      if (act === "sync-theme") {
        var t = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
        envoyerAction("set-theme", t);
      } else {
        envoyerAction(act);
      }
    });
  });

  var retryBtn = el("bridge-retry");
  if (retryBtn) {
    retryBtn.addEventListener("click", function () {
      offlineMisses = 0;
      var msg = el("bridge-msg");
      if (msg) msg.textContent = "Recherche de Lustr sur ce PC…";
      sonder();
    });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") sonder();
    else clearTimeout(timer);
  });

  majInterface();
  sonder();
})();
