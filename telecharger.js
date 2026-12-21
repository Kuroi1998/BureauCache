// Page Télécharger Lustr : lit la dernière release publique GitHub (lecture seule, sans jeton).
// Toutes les valeurs sont insérées par textContent et les URLs vérifiées sur https://github.com/Kuroi1998/BureauCache/.
(function () {
  "use strict";
  var DEPOT = "Kuroi1998/BureauCache";
  var PREFIX_URL = "https://github.com/" + DEPOT + "/releases/";
  var PREFIX_DL = PREFIX_URL + "download/";

  function el(id) { return document.getElementById(id); }
  function propre(v, max) {
    return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
  }
  function fmtTaille(bytes) {
    if (typeof bytes !== "number" || bytes <= 0) return "";
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(2).replace(".", ",") + " Mo";
    return Math.round(bytes / 1024) + " ko";
  }

  fetch("https://api.github.com/repos/" + DEPOT + "/releases/latest", {
    headers: { Accept: "application/vnd.github+json" }
  }).then(function (r) {
    if (!r.ok) throw new Error("http " + r.status);
    return r.json();
  }).then(function (rel) {
    if (!rel || typeof rel !== "object" || Array.isArray(rel)) throw new Error("bad");
    var rawTag = propre(rel.tag_name, 24);
    var tag = /^v?\d+(?:\.\d+){1,3}(?:-[A-Za-z0-9.]+)?$/.test(rawTag) ? rawTag : "";
    var nom = propre(rel.name || tag, 120);
    var date = rel.published_at ? new Date(rel.published_at).toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" }) : "";
    var exe = Array.isArray(rel.assets) ? rel.assets.filter(function (a) {
      return a && typeof a.name === "string" && /^[A-Za-z0-9._-]+\.exe$/i.test(a.name) && typeof a.browser_download_url === "string" && a.browser_download_url.indexOf(PREFIX_DL) === 0;
    })[0] : null;

    if (tag && el("dl-pill")) el("dl-pill").textContent = tag.replace(/^v/i, "");
    if (tag && el("dl-tag")) el("dl-tag").textContent = "Dernière version · " + tag;
    if (nom && el("dl-title")) el("dl-title").textContent = nom;

    var infos = [];
    if (date) infos.push("Publiée le " + date);
    if (exe && exe.size) infos.push(exe.name + " (" + fmtTaille(exe.size) + ")");
    infos.push("SHA-256 + RSA-3072");
    if (el("dl-info")) el("dl-info").textContent = infos.join(" · ");

    if (exe && el("dl-btn")) {
      el("dl-btn").href = exe.browser_download_url;
      el("dl-btn").textContent = "Télécharger " + exe.name;
    }
    if (typeof rel.html_url === "string" && rel.html_url.indexOf(PREFIX_URL) === 0 && el("dl-release-link")) {
      el("dl-release-link").href = rel.html_url;
    }
    if (el("dl-notes")) {
      el("dl-notes").textContent = propre(rel.body, 4000) || "Consulte la page GitHub Releases pour le détail complet des changements.";
    }
    if (el("dl-status")) el("dl-status").textContent = "";
  }).catch(function () {
    if (el("dl-status")) el("dl-status").textContent = "Informations en direct indisponibles — le bouton ci-dessus ouvre directement la dernière version sur GitHub.";
    if (el("dl-notes")) el("dl-notes").textContent = "Ouvre GitHub Releases pour lire les notes de version complètes.";
  });
})();
