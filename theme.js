// Thème clair / sombre : suit le réglage de l'iPhone, en direct, sans recharger la page.
// Chargé AVANT le CSS, pour que le fond soit le bon dès l'ouverture.
// Si le réglage n'est pas détectable : sombre de 20 h à 7 h, clair le reste du temps.
(function () {
  const sombre = matchMedia("(prefers-color-scheme: dark)"), clair = matchMedia("(prefers-color-scheme: light)");
  function appliquer() {
    const h = new Date().getHours();
    const s = sombre.matches || (!clair.matches && (h >= 20 || h < 7));
    document.documentElement.dataset.theme = s ? "sombre" : "clair";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = s ? "#000000" : "#f2f2f7";
  }
  appliquer();
  sombre.addEventListener("change", appliquer);
  document.addEventListener("visibilitychange", appliquer); // au retour dans l'appli
})();
