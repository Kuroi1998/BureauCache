// Bascule thème clair / sombre sans cookie ni ressource externe (CSP strict)
(function () {
  "use strict";
  var CLE = "bc_theme";
  var btn = document.getElementById("theme-btn");
  var root = document.documentElement;

  function themeSysteme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function themeActuel() {
    var attr = root.getAttribute("data-theme");
    return attr === "dark" || attr === "light" ? attr : themeSysteme();
  }

  function appliquer(t, enregistrer) {
    if (t === "dark" || t === "light") {
      root.setAttribute("data-theme", t);
      if (enregistrer) { try { localStorage.setItem(CLE, t); } catch (e) {} }
    }
    majBouton();
  }

  function majBouton() {
    if (!btn) return;
    var sombre = themeActuel() === "dark";
    btn.textContent = sombre ? "Thème clair" : "Thème sombre";
    btn.setAttribute("aria-pressed", sombre ? "true" : "false");
  }

  try {
    var sauve = localStorage.getItem(CLE);
    if (sauve === "dark" || sauve === "light") root.setAttribute("data-theme", sauve);
  } catch (e) {}

  majBouton();
  if (btn) {
    btn.addEventListener("click", function () {
      appliquer(themeActuel() === "dark" ? "light" : "dark", true);
    });
  }
})();
