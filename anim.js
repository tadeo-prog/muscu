// ============================================================
// anim.js — fait bouger le personnage : interpolation A→B, cinématique inverse, haltères, lecture.
// ============================================================
const ANIM = (() => {
  const { L, vers, tour, ancres, dessiner } = RIG;
  const mix = (a, b, p) => a + (b - a) * p;

  // ---------- Cinématique inverse (IK) à 2 segments ----------
  // On donne le départ (épaule/hanche) et l'arrivée (main/cheville) : on calcule les 2 angles.
  // pli = +1 ou -1 : de quel côté plie le coude ou le genou.
  function ik(depart, cible, l1, l2, pli) {
    const dx = cible[0] - depart[0], dy = cible[1] - depart[1], vrai = Math.hypot(dx, dy);
    const d = Math.min(l1 + l2 - 0.001, Math.max(Math.abs(l1 - l2) + 0.001, vrai));
    const ux = dx / vrai, uy = dy / vrai;
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const coude = [depart[0] + a * ux - pli * h * uy, depart[1] + a * uy + pli * h * ux];
    const fin = [depart[0] + d * ux, depart[1] + d * uy];
    const angle = (o, q) => Math.atan2(q[0] - o[0], q[1] - o[1]) * 180 / Math.PI;
    return [angle(depart, coude), angle(coude, fin)];
  }

  // Interpole tous les nombres de deux objets de même forme
  function entre(A, B, p) {
    if (typeof A === "number") return mix(A, B, p);
    if (Array.isArray(A)) return A.map((v, i) => entre(v, B[i], p));
    if (A && typeof A === "object") return Object.fromEntries(Object.keys(A).map((k) => [k, entre(A[k], B[k], p)]));
    return A;
  }

  // ---------- Haltères ----------
  // "En bout" : un disque rond (la poignée pointe vers nous)
  const haltereBout = ([x, y]) => `<circle class="disque" cx="${x}" cy="${y}" r="14"/><circle class="disque" cx="${x}" cy="${y}" r="8"/><circle class="metal" cx="${x}" cy="${y}" r="3.5"/>`;
  // "De côté" : poignée + disques ; angle = direction de la poignée (0 = horizontale, 90 = verticale)
  const haltereCote = ([x, y], angle) => {
    const disques = [-1, 1].map((k) => `<rect class="disque" x="${k * 14 - 3.5}" y="-13" width="7" height="26" rx="2.5"/>
      <rect class="disque" x="${k * 21 - 3}" y="-9" width="6" height="18" rx="2"/>`).join("");
    return `<g transform="translate(${x} ${y}) rotate(${angle})"><rect class="metal" x="-27" y="-2.8" width="54" height="5.6" rx="2"/>${disques}</g>`;
  };
  // Centre de la paume, à partir des angles d'un bras
  const paume = (epaule, [a, b, c], k = [1, 1]) => vers(vers(vers(epaule, a, L.bras * k[0]), b, L.avantBras * k[1]), c, 10);

  // ---------- Banc : "dossier" (lignes épaisses) et "pieds" ----------
  const banc = (b) => !b ? "" :
    (b.pieds || []).map(([x, y]) => `<line class="banc-pied" stroke-width="7" x1="${x}" y1="${y}" x2="${x}" y2="369"/>`).join("") +
    b.plateaux.map(([x1, y1, x2, y2, e]) => `<line class="banc" stroke-width="${e || 11}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`).join("");

  // ---------- Une image d'un exercice à la position p (0 = pose A, 1 = pose B) ----------
  function image(exo, p) {
    const q = entre(exo.A, exo.B, p);                 // les nombres de la pose, interpolés
    const an = ancres(exo.vue === "dessus" ? "face" : exo.vue, q);
    const prise = exo.prise ? exo.prise(q, an, { tour, vers }) : null;   // position d'un accessoire tenu
    if (exo.arc) q.raccourci = exo.arc(q);            // bras qui pointe vers la caméra : raccourci
    if (exo.courtes) q.courtes = exo.courtes;         // cuisses vers la caméra (assis de face)
    // En face/dos, le côté gauche est dessiné retourné : on calcule donc ses cibles en miroir
    const resoudre = (liste, departs, l1, l2, genre) => liste.map((m, i) => {
      if (Array.isArray(m)) return m;                 // angles directs (trajets en arc)
      let cible = m.cible || prise[genre][i];
      if (exo.vue !== "profil" && i === 1) cible = [2 * departs[1][0] - cible[0], cible[1]];
      const k = (genre === "pieds" && q.courtes) || [1, 1];
      const [a, b] = ik(departs[i], cible, l1 * k[0], l2 * k[1], m.pli);
      return [a, b, m.bout];
    });
    const pose = { ...q, bras: resoudre(q.bras, an.epaules, L.bras, L.avantBras, "mains"),
      jambes: resoudre(q.jambes, an.hanches, L.cuisse, L.tibia, "pieds") };

    const extra = { tenus: ["", ""], mains: ["", ""], sansSol: exo.vue === "dessus", fond: banc(exo.banc) };
    if (exo.haltere) {
      extra.tenus = pose.bras.map((b, i) => {
        if (i === 1 && exo.unSeul) return "";          // exo à un seul haltère
        const c = paume(an.epaules[i], b, (pose.raccourci || [])[i]);
        if (exo.haltere === "bout") {
          // disque vu de face : dessiné APRÈS la main, qui est donc cachée derrière.
          // En face/dos, ce calque n'est pas retourné : on met soi-même le côté gauche en miroir.
          extra.mains[i] = haltereBout(exo.vue !== "profil" && i === 1 ? [2 * an.epaules[1][0] - c[0], c[1]] : c);
          return "";
        }
        const angle = exo.angle === "perpendiculaire" ? -b[1] : exo.angle === "prolongement" ? 90 - b[1] : exo.angle || 0;
        return haltereCote(c, angle);
      });
    }
    if (prise && prise.haltere) {
      // de face, l'haltère tenu à deux mains passe devant les bras
      extra[exo.vue === "face" ? "devant" : "milieu"] = haltereCote(prise.haltere.centre, prise.haltere.angle);
      extra.contour = exo.vue === "face";
    }
    return dessiner(exo.vue === "dessus" ? "face" : exo.vue, pose, exo.rouges, exo.secondaires || [], extra);
  }

  // ---------- Rythme : effort 1 s, pause 0,3 s, retour 1,8 s, pause 0,3 s ----------
  const DUREE = 3400;
  const doux = (x) => x * x * (3 - 2 * x); // accélère puis freine en douceur
  function moment(exo, ms) {
    const t = (ms % DUREE) / 1000;
    let e, effort = false;            // e : 0 = début de l'effort, 1 = fin de l'effort
    if (t < 1) { e = doux(t); effort = true; }
    else if (t < 1.3) e = 1;
    else if (t < 3.1) e = 1 - doux((t - 1.3) / 1.8);
    else e = 0;
    return { p: exo.effort === "BA" ? 1 - e : e, effort };
  }

  // ---------- Lecture ----------
  const actifs = new Set();
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Une animation hors de l'écran est mise en pause
  const observateur = new IntersectionObserver((liste) => liste.forEach((x) => { x.target.lecteur.visible = x.isIntersecting; }));

  const cadre = (exo, p) => `<svg viewBox="0 0 400 400" class="perso" role="img" aria-label="${exo.nom}">${image(exo, p)}</svg>`;

  // Installe l'animation d'un exo dans "boite". Renvoie un lecteur : pause(), lire(), aller(p)
  function monter(boite, exo) {
    if (calme.matches) {   // "Réduire les animations" : poses A et B côte à côte, fixes
      boite.innerHTML = `<div class="fixe">${cadre(exo, 0)}${cadre(exo, 1)}</div>`;
      return { pause() {}, lire() {}, aller() {} };
    }
    boite.innerHTML = cadre(exo, moment(exo, 0).p);
    const svg = boite.firstElementChild;
    const lecteur = { exo, svg, visible: true, enPause: false, temps: 0,
      pause() { this.enPause = true; }, lire() { this.enPause = false; },
      aller(p) { this.enPause = true; this.svg.classList.remove("effort"); this.svg.innerHTML = image(exo, p); } };
    svg.lecteur = lecteur;
    actifs.add(lecteur);
    observateur.observe(svg);
    return lecteur;
  }

  let avant = null;
  function boucle(maintenant) {
    const ecoule = avant === null ? 0 : Math.min(100, maintenant - avant);
    avant = maintenant;
    for (const l of actifs) {
      if (!l.svg.isConnected) { actifs.delete(l); observateur.unobserve(l.svg); continue; }
      if (!l.visible || l.enPause) continue;
      l.temps += ecoule;
      const m = moment(l.exo, l.temps);
      l.svg.classList.toggle("effort", m.effort);
      l.svg.innerHTML = image(l.exo, m.p);
    }
    requestAnimationFrame(boucle);
  }
  requestAnimationFrame(boucle);

  return { ik, image, cadre, monter };
})();
