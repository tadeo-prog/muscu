// ============================================================
// progression.js — les règles de progression (SPEC §5, revues par PROMPT-MISE-A-JOUR étape 5).
// Des fonctions "pures" : elles reçoivent des données et en renvoient, sans toucher à l'écran.
//
// L'"état" d'un exo : { poids, objectif, niveau, series, surcharge, sousBas, faciles, aFond, date, dernier }
// Niveau du schéma : 0 = tout cible · 1 = cible puis échec (dernière série) · 2 = tout échec
// ============================================================

// Les exos "sécurité" ne vont jamais jusqu'au tout échec
const niveauMax = (e) => (e.securite ? 1 : 2);

function schemaNiveau(niveau, nb) {
  return Array.from({ length: nb }, (_, s) => {
    if (niveau >= 2) return "echec";
    if (niveau === 1 && nb > 1 && s === nb - 1) return "echec";
    return "cible";
  });
}

function etatInitial(e, poids, date = null) {
  const nbEchec = e.schema.filter((t) => t === "echec").length;
  const niveau = nbEchec === 0 ? 0 : nbEchec === e.schema.length ? 2 : 1;
  return { poids: poids || null, objectif: e.reps[0], niveau: Math.min(niveau, niveauMax(e)), series: e.series,
    surcharge: 0, sousBas: 0, faciles: 0, aFond: 0, date, dernier: null };
}

// Schéma du jour : exo nouveau ou longue pause => tout en "cible" pour retrouver le niveau
function schemaDuJour(etat, nb, maintenant = Date.now()) {
  const reprise = !etat.date || maintenant - etat.date > REGLAGES.joursLonguePause * 86400000;
  return schemaNiveau(reprise ? 0 : etat.niveau, nb);
}

// Choisit le conseil du jour d'un exo. Renvoie son identifiant ("6-2").
//   jamais vu       => le n° 1, le plus important
//   ensuite         => au hasard, jamais celui de la dernière fois ; un favori pèse 3 fois plus
function choisirConseil(num, nombre, dernier, favoris, alea = Math.random) {
  if (!dernier) return `${num}-1`;
  const candidats = Array.from({ length: nombre }, (_, k) => `${num}-${k + 1}`).filter((c) => c !== dernier);
  const poids = candidats.map((c) => (favoris[c] ? REGLAGES.poidsFavori : 1));
  let tirage = alea() * poids.reduce((a, b) => a + b, 0);
  return candidats.find((_, k) => (tirage -= poids[k]) < 0) || candidats[candidats.length - 1];
}

const nbTechniques = (e) => REGLAGES.unBrasPossible.includes(e.id) ? 3 : 2;

const estPetit = (e) => REGLAGES.petitsMuscles.includes(e.id);
const plancherDe = (e) => (estPetit(e) ? REGLAGES.plancherPetits : REGLAGES.plancher);
const seuilDe = (e, poids) => {
  const table = estPetit(e) ? REGLAGES.seuilsPetits : REGLAGES.seuils;
  return table[poids] || table[16];
};

// Objectif après un changement de poids : même force estimée à l'autre poids.
// R = reps faites. Borné entre le minimum et le seuil du nouveau poids.
function objectifEstime(e, ancien, nouveau, R) {
  const brut = Math.round(30 * (ancien * (1 + (R + 2) / 30) / nouveau - 1) - 2);
  const mini = estPetit(e) ? REGLAGES.objectifMiniPetits : REGLAGES.objectifMiniApresHausse;
  return Math.min(seuilDe(e, nouveau), Math.max(mini, brut));
}

// Objectif quand le poids ne change pas : série la plus faible + 1, ou mieux si la série à l'échec le montre.
// Les exos "sécurité" gardent déjà 2 reps en réserve à l'échec : on ne les enlève pas une 2e fois.
function objectifSuivant(e, etat, series, faible, plafond) {
  const echecs = series.filter((s) => s.type === "echec").map((s) => s.reps);
  const reussies = series.every((s) => s.type !== "cible" || s.reps >= (s.cible || etat.objectif));
  const montre = echecs.length && reussies ? Math.min(...echecs) - (e.securite ? 0 : 2) : 0;
  return Math.min(plafond, Math.max(faible + 1, montre));
}

// Après une séance : calcule le nouvel état. "series" = les séries faites (hors bonus).
function evoluer(e, etat, poids, series, maintenant = Date.now()) {
  if (!series.length) return { etat: { ...etat }, recul: false };
  // essai = on vient de tenter 2 -> 4 kg ; apresHausse = 1re séance au nouveau poids ; tempo = retour en tempo lent
  const n = { ...etat, poids, date: maintenant, essai: false, apresHausse: false };
  const reps = series.map((s) => s.reps);
  const total = reps.reduce((a, b) => a + b, 0);
  const faible = Math.min(...reps);
  const complet = series.length >= etat.series;            // toutes les séries prévues ont été faites
  const plancher = plancherDe(e);
  const sous = total / reps.length < plancher;
  const hausseRecente = !!etat.apresHausse;
  const essaiRate = sous && !!etat.essai && poids === REGLAGES.poidsMin + REGLAGES.pasPoids;
  const recul = !hausseRecente && (sous || !!(etat.dernier && etat.dernier.poids === poids && etat.dernier.n === reps.length && total < etat.dernier.total));
  n.dernier = { poids, n: reps.length, total };

  // --- 1. Poids et objectif ---
  if (essaiRate) {
    n.poids = REGLAGES.poidsMin; n.objectif = seuilDe(e, n.poids); n.tempo = true; n.sousBas = 0;
  } else if (sous && hausseRecente) {
    n.objectif = plancher;                                 // normal juste après une hausse : ne compte pas
  } else if (sous) {
    n.sousBas = etat.sousBas + 1;
    if (n.sousBas >= REGLAGES.seancesSousBasAvantBaisse && poids > REGLAGES.poidsMin) {
      n.poids = poids - REGLAGES.pasPoids;
      n.objectif = objectifEstime(e, poids, n.poids, faible);
      n.sousBas = 0; n.surcharge = 0;
    } else n.objectif = Math.max(plancher, faible + 1);
  } else {
    n.sousBas = 0;
    if (complet && poids + REGLAGES.pasPoids > e.max) {    // au poids maximum : on monte les reps
      const jambes = REGLAGES.exosJambes.includes(e.id);
      const plafond = jambes ? REGLAGES.plafondJambes : REGLAGES.plafondHaut;
      if (faible >= plafond && n.surcharge < nbTechniques(e)) {
        n.surcharge++; n.objectif = jambes ? REGLAGES.repsApresTechniqueJambes : REGLAGES.repsApresTechniqueHaut;
      } else n.objectif = complet ? objectifSuivant(e, etat, series, faible, plafond) : Math.min(plafond, faible + 1);
    } else if (complet && faible >= seuilDe(e, poids)) {
      n.poids = poids + REGLAGES.pasPoids;
      n.objectif = objectifEstime(e, poids, n.poids, faible);
      n.essai = poids === REGLAGES.poidsMin; n.apresHausse = true; n.tempo = false; n.surcharge = 0;
    } else if (complet) n.objectif = Math.max(plancher, objectifSuivant(e, etat, series, faible, seuilDe(e, poids)));
  }

  // --- 2. Schéma de séries (inchangé juste après une hausse si les reps ont baissé) ---
  if (!(hausseRecente && faible < etat.objectif)) {
    const cibles = series.filter((s) => s.type === "cible");
    if (cibles.length) {
      n.faciles = cibles.every((s) => s.ressenti === "facile") ? etat.faciles + 1 : 0;
      n.aFond = cibles.some((s) => s.ressenti === "afond") ? etat.aFond + 1 : 0;
    }
    if (n.faciles >= REGLAGES.seancesFacileAvantPlusDur) {
      n.niveau = Math.min(niveauMax(e), etat.niveau + 1); n.faciles = 0;
    } else if (n.aFond >= REGLAGES.seancesAFondAvantPlusDoux || sous) {
      n.niveau = Math.max(0, etat.niveau - 1); n.aFond = 0;
    }
  }
  return { etat: n, recul };
}
