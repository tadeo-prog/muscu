// ============================================================
// animations.js — relie le moteur d'animation (rig.js, anim.js, exos-anim.js) aux écrans de l'appli.
// ============================================================

const animDe = (id) => EXOS_ANIM.find((a) => a.id === id);

// fixe = true : petite image de la pose de départ (liste du bloc). Sinon : emplacement d'une animation.
function visuel(e, fixe = false) {
  const a = animDe(e.id);
  if (!a) return `<span>${e.icone}</span>`;
  // cadrage resserré pour que le personnage reste lisible en petit
  if (fixe) return ANIM.cadre(a, 0).replace('viewBox="0 0 400 400"', 'viewBox="40 50 320 330"');
  return `<div class="lecteur" data-anim="${e.id}"></div>`;
}

// À appeler après chaque affichage d'écran : démarre les animations présentes
function monterAnimations() {
  document.querySelectorAll("[data-anim]").forEach((n) => ANIM.monter(n, animDe(n.dataset.anim)));
}
