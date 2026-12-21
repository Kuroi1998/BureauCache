// Bascule thème sombre / thème clair pour Lustr, sans cookie ni ressource externe
(function () {
  "use strict";
  var CLE = "lustr_theme";
  var ANCIENNE_CLE = "bc_theme";
  var btn = document.getElementById("theme-btn");
  var root = document.documentElement;

  function themeActuel() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function appliquer(t, enregistrer) {
    root.classList.add("theme-instant");
    if (t === "light") root.setAttribute("data-theme", "light");
    else root.setAttribute("data-theme", "dark");
    void root.offsetHeight;
    if (enregistrer) {
      try { localStorage.setItem(CLE, t === "light" ? "light" : "dark"); } catch (e) {}
    }
    majBouton();
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () {
        root.classList.remove("theme-instant");
      });
    } else {
      root.classList.remove("theme-instant");
    }
  }

  function majBouton() {
    var clair = themeActuel() === "light";
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", clair ? "#edf3fb" : "#070b14");
    if (!btn) return;
    btn.textContent = clair ? "☾ Verre sombre" : "☀ Verre clair";
    btn.setAttribute("aria-pressed", clair ? "true" : "false");
  }

  try {
    var sauve = localStorage.getItem(CLE) || localStorage.getItem(ANCIENNE_CLE);
    if (sauve === "light" || sauve === "dark") appliquer(sauve, false);
    else majBouton();
  } catch (e) { majBouton(); }

  if (btn) {
    btn.addEventListener("click", function () {
      appliquer(themeActuel() === "light" ? "dark" : "light", true);
    });
  }

  // Synchronisation du thème entre onglets ouverts
  window.addEventListener("storage", function (e) {
    if (e.key === CLE && (e.newValue === "light" || e.newValue === "dark")) {
      appliquer(e.newValue, false);
    }
  });
})();
