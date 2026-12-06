// Bascule thème sombre (par défaut façon Flux) / thème clair, sans cookie ni ressource externe
(function () {
  "use strict";
  var CLE = "bc_theme";
  var btn = document.getElementById("theme-btn");
  var root = document.documentElement;

  function themeActuel() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function appliquer(t, enregistrer) {
    if (t === "light") root.setAttribute("data-theme", "light");
    else root.setAttribute("data-theme", "dark");
    if (enregistrer) {
      try { localStorage.setItem(CLE, t === "light" ? "light" : "dark"); } catch (e) {}
    }
    majBouton();
  }

  function majBouton() {
    if (!btn) return;
    var clair = themeActuel() === "light";
    btn.textContent = clair ? "Thème sombre" : "Thème clair";
    btn.setAttribute("aria-pressed", clair ? "true" : "false");
  }

  try {
    var sauve = localStorage.getItem(CLE);
    if (sauve === "light" || sauve === "dark") root.setAttribute("data-theme", sauve);
  } catch (e) {}

  majBouton();
  if (btn) {
    btn.addEventListener("click", function () {
      appliquer(themeActuel() === "light" ? "dark" : "light", true);
    });
  }
})();
