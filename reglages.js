// ============================================================
// reglages.js — toutes les constantes du moteur de progression.
// Change une valeur, enregistre : le moteur suit.
// ============================================================
const REGLAGES = {
  pasPoids: 2,                    // saut de poids en kg
  poidsMin: 2,                    // jamais en dessous
  seancesSousBasAvantBaisse: 2,   // reps sous le plancher X séances de suite => -2 kg
  seancesFacileAvantPlusDur: 2,   // "Facile" X séances de suite => schéma plus dur
  seancesAFondAvantPlusDoux: 2,   // "À fond" X séances de suite => schéma plus doux
  joursLonguePause: 21,           // au-delà, on reprend en cible + cible
  exosEnReculPourAlerte: 3,       // séance "ratée" à partir de X exos qui reculent
  historiqueMax: 5,               // séances gardées par exo
  // Reps à atteindre sur TOUTES les séries avant +2 kg, selon le poids actuel (10 kg et plus : un seul haltère)
  seuils:      { 2: 30, 4: 25, 6: 20, 8: 17, 10: 15, 12: 14, 14: 13, 16: 13 }, // exos normaux
  seuilsPetits: { 2: 30, 4: 30, 6: 25, 8: 20, 10: 20, 12: 20, 14: 20, 16: 20 }, // petits muscles
  petitsMuscles: ["elev-laterale", "oiseau", "tirage-one-arm", "kickback", "haussements", "mollets"],
  exosJambes: ["rdl", "mollets", "squat", "fente-bulgare", "squat-sumo"],        // les autres = haut du corps
  plancher: 5,                    // moyenne de reps sous ce nombre = trop lourd
  plancherPetits: 8,              // idem pour les petits muscles
  objectifMiniApresHausse: 6,     // objectif le plus bas après avoir changé de poids
  objectifMiniPetits: 9,          // idem pour les petits muscles
  plafondJambes: 30,              // au poids max : +1 rep jusque-là, puis tempo lent
  plafondHaut: 25,                // idem pour le haut du corps
  repsApresTechniqueJambes: 20,   // objectif quand on passe au tempo lent (ou à la technique suivante)
  repsApresTechniqueHaut: 15,     // idem pour le haut du corps

  poidsFavori: 3,                 // un conseil favori a X fois plus de chances d'être tiré
  repsSerieLegere: 10,            // série légère après l'échauffement : nombre de reps
  partSerieLegere: 0.5,           // et part du poids prévu (arrondie au palier inférieur)
  seancesAvantRappelExport: 5,    // « Pense à sauvegarder » toutes les X séances terminées

  // Au poids maximum : surcharge sans poids, dans cet ordre
  techniques: ["Tempo lent : descends en 3 secondes", "Pause d'1 seconde en bas", "Version à un bras"],
  // Exos qui ont une version à un bras (les autres s'arrêtent à la 2e technique)
  unBrasPossible: ["dev-incline", "dev-plat", "ecarte", "curl-biceps", "curl-marteau", "row-incline",
    "kickback", "elev-laterale", "oiseau", "haussements"],
};

const PAS_POIDS = REGLAGES.pasPoids;
