// ============================================================
// exos-anim.js — UNIQUEMENT les données : une entrée par exercice.
// id = le même que dans exercices.js. A et B = les deux poses du mouvement.
// Membre : soit des angles [haut, bas, bout], soit { cible:[x,y], pli:±1, bout } (IK).
// ============================================================

// ---------- Outils des données ----------
const jambesIK = (x, pli = -1) => [{ cible: [x, 362], pli, bout: 0 }, { cible: [x - 6, 362], pli, bout: 0 }];
const deux = (membre) => [membre, membre];

// Développé couché : mêmes mains/banc, seule l'inclinaison change
function developpe(id, num, nom, rouges, { angle, x, y, pied, bas, haut, banc, secondaires }) {
  const pose = (main) => ({ x, y, bassin: angle, buste: angle, tete: 0,
    bras: deux({ cible: main, pli: 1, bout: 180 }), jambes: jambesIK(pied) });
  return { id, num, nom, vue: "profil", effort: "AB", rouges, secondaires, haltere: "bout", banc, A: pose(bas), B: pose(haut) };
}

// Curls : seul l'avant-bras bouge, le coude reste au même point
const curl = (id, num, nom, plus) => {
  const pose = (avant, main) => ({ x: 196, y: 232.4, bassin: 0, buste: 0, tete: 0,
    bras: [[3, avant, main], [-6, avant - 4, main - 4]], jambes: [[1, 0, 0], [-3, -4, 0]] });
  return { id, num, nom, vue: "profil", effort: "AB", rouges: ["biceps"], A: pose(8, 10), B: pose(150, 158), ...plus };
};

const BLOC_A = [
  developpe("dev-incline", 1, "Développé couché incliné", ["pecs-haut"], {
    secondaires: ["pecs", "deltoide-av", "triceps"],
    angle: -60, x: 215, y: 305, pied: 270, bas: [189, 249], haut: [153, 172],
    banc: { plateaux: [[190, 325, 104, 272], [190, 325, 236, 325]], pieds: [[128, 290], [222, 328]] } }),
  developpe("dev-plat", 2, "Développé couché à plat", ["pecs", "pecs-haut"], {
    secondaires: ["deltoide-av", "triceps"],
    angle: -90, x: 225, y: 300, pied: 290, bas: [186, 279], haut: [152, 204],
    banc: { plateaux: [[92, 325, 240, 325]], pieds: [[115, 328], [220, 328]] } }),
  {
    // Vue de dessus : les bras pointent vers la caméra au début (raccourcis), puis s'ouvrent en croix
    id: "ecarte", num: 3, nom: "Chest fly", vue: "dessus", effort: "BA", rouges: ["pecs", "pecs-haut"], secondaires: ["deltoide-av"],
    haltere: "cote", angle: 90, banc: { plateaux: [[200, 108, 200, 262, 96]] },
    arc: (q) => { const k = Math.cos(q.ouverture * Math.PI / 180); return [[k, k], [k, k]]; },
    A: { x: 200, y: 232.4, bassin: 0, buste: 0, tete: 0, ouverture: 106,
      bras: [[96, 84, 90], [96, 84, 90]], jambes: [[5, 2, 0], [5, 2, 0]] },
    B: { x: 200, y: 232.4, bassin: 0, buste: 0, tete: 0, ouverture: 0,
      bras: [[96, 84, 90], [96, 84, 90]], jambes: [[5, 2, 0], [5, 2, 0]] },
  },
  curl("curl-biceps", 4, "Curl biceps", { haltere: "bout", secondaires: ["avant-bras"] }),
  curl("curl-marteau", 5, "Curl marteau", { haltere: "cote", angle: "perpendiculaire", secondaires: ["avant-bras"] }),
  {
    id: "rdl", num: 6, nom: "Soulevé de terre roumain", vue: "profil", effort: "BA",
    rouges: ["ischios", "fessiers"], secondaires: ["lombaires"], haltere: "bout",
    A: { x: 193, y: 232.4, bassin: 2, buste: 2, tete: 0, bras: [[9, 8, 8], [6, 5, 5]], jambes: jambesIK(193) },
    B: { x: 163, y: 238, bassin: 74, buste: 74, tete: -22, bras: [[-15, -17, -17], [-18, -20, -20]], jambes: jambesIK(193) },
  },
  {
    // Sur la jambe de devant : la pointe du pied reste au sol, tout le corps monte
    id: "mollets", num: 7, nom: "Mollets sur une jambe", vue: "profil", effort: "AB",
    rouges: ["mollets@0"], haltere: "cote", angle: 0, unSeul: true,
    A: { x: 193, y: 232.3, bassin: 0, buste: 0, tete: 0, bras: [[2, 3, 3], [-3, 1, 3]], jambes: [[0, 0, 0], [6, -82, -60]] },
    B: { x: 204.5, y: 220.4, bassin: 0, buste: 0, tete: 0, bras: [[2, 3, 3], [-3, 1, 3]], jambes: [[0, 0, -43], [6, -82, -60]] },
  },
];

// ---------- Outils des blocs B et C ----------
const debout = (x, y, plus) => ({ x, y, bassin: 0, buste: 0, tete: 0, jambes: [[3, 1, 0], [3, 1, 0]], ...plus });
// Vue de dos, à plat ventre sur le banc incliné : seuls les bras et les omoplates bougent
const surBanc = (bras, serre) => debout(200, 232.4, { ep: { dx: serre, dy: 0 }, bras: deux(bras) });
const BANC_DOS = { plateaux: [[200, 150, 200, 252, 100], [146, 268, 254, 268, 13]], pieds: [[154, 270], [246, 270]] };

const BLOC_B = [
  {
    id: "rowing-bucheron", num: 8, nom: "Rowing un bras « bûcheron »", vue: "profil", effort: "AB",
    rouges: ["dorsaux"], secondaires: ["haut-dos", "biceps@0", "deltoide-arr@0"], haltere: "cote", angle: 0, unSeul: true,
    banc: { plateaux: [[80, 327, 272, 327]], pieds: [[95, 330], [262, 330]] },
    A: { x: 165, y: 245, bassin: 75, buste: 75, tete: -20,
      bras: [{ cible: [240, 320], pli: 1, bout: 0 }, { cible: [252, 314], pli: 1, bout: 0 }],
      jambes: [{ cible: [172, 362], pli: -1, bout: 0 }, [0, -90, -80]] },
    B: { x: 165, y: 245, bassin: 75, buste: 75, tete: -20,
      bras: [{ cible: [190, 256], pli: 1, bout: 0 }, { cible: [252, 314], pli: 1, bout: 0 }],
      jambes: [{ cible: [172, 362], pli: -1, bout: 0 }, [0, -90, -80]] },
  },
  {
    // Coudes pliés à 90°, avant-bras toujours verticaux
    id: "row-incline", num: 9, nom: "Row ventre sur banc incliné", vue: "dos", effort: "AB",
    rouges: ["haut-dos", "deltoide-arr"], secondaires: ["trapezes", "dorsaux"], haltere: "cote", angle: 0, banc: BANC_DOS,
    A: surBanc([6, 2, 2], 0), B: surBanc([92, 2, 2], 7),
  },
  {
    id: "rowing-penche", num: 10, nom: "Rowing buste penché", vue: "profil", effort: "AB",
    rouges: ["dorsaux", "haut-dos"], secondaires: ["biceps", "trapezes", "lombaires"], haltere: "cote", angle: 0,
    A: { x: 170, y: 250, bassin: 48, buste: 48, tete: -18,
      bras: deux({ cible: [227, 304], pli: 1, bout: 0 }), jambes: jambesIK(190) },
    B: { x: 170, y: 250, bassin: 48, buste: 48, tete: -18,
      bras: deux({ cible: [190, 248], pli: 1, bout: 25 }), jambes: jambesIK(190) },
  },
  {
    // Arc : on interpole les angles, les bras restent presque tendus
    id: "pullover", num: 11, nom: "Pull-over", vue: "profil", effort: "BA",
    rouges: ["dorsaux"], secondaires: ["pecs", "triceps"], haltere: "cote", angle: "prolongement", unSeul: true,
    banc: { plateaux: [[92, 325, 240, 325]], pieds: [[115, 328], [220, 328]] },
    A: { x: 225, y: 300, bassin: -90, buste: -90, tete: 0, bras: deux([176, 184, 184]), jambes: jambesIK(290) },
    B: { x: 225, y: 300, bassin: -90, buste: -90, tete: 0, bras: deux([272, 282, 282]), jambes: jambesIK(290) },
  },
  {
    // Le haut du bras reste collé au flanc : seul l'avant-bras bouge
    id: "kickback", num: 12, nom: "Kickback triceps", vue: "profil", effort: "AB",
    rouges: ["triceps"], haltere: "cote", angle: "perpendiculaire",
    A: { x: 172, y: 246, bassin: 70, buste: 70, tete: -20, bras: [[-70, 0, 0], [-72, -2, -2]], jambes: jambesIK(190) },
    B: { x: 172, y: 246, bassin: 70, buste: 70, tete: -20, bras: [[-70, -74, -74], [-72, -76, -76]], jambes: jambesIK(190) },
  },
  {
    // L'avant-bras passe par derrière la tête (angles négatifs) ; le coude reste en haut
    id: "ext-triceps", num: 13, nom: "Extension triceps au-dessus de la tête", vue: "profil", effort: "AB",
    rouges: ["triceps@0"], haltere: "cote", angle: "perpendiculaire", unSeul: true,
    A: { x: 196, y: 232.4, bassin: 0, buste: 0, tete: 5, bras: [[174, -35, -35], [2, 6, 6]], jambes: [[1, 0, 0], [-3, -4, 0]] },
    B: { x: 196, y: 232.4, bassin: 0, buste: 0, tete: 5, bras: [[174, -178, -178], [2, 6, 6]], jambes: [[1, 0, 0], [-3, -4, 0]] },
  },
];

// Squat sumo : les mains tiennent l'haltère vertical entre les jambes
const sumo = (y, mainY) => ({ x: 200, y, bassin: 0, buste: 0, tete: 0,
  bras: [{ pli: -1, bout: -8 }, { pli: -1, bout: -8 }],
  jambes: [{ cible: [262, 362], pli: -1, bout: 22 }, { cible: [138, 362], pli: -1, bout: 22 }] });
// Fente bulgare : jambe avant [0], pied arrière posé sur le banc [1]
const fente = (y) => ({ x: 205, y, bassin: 4, buste: 6, tete: -4, bras: [[0, 0, 0], [-6, -4, -4]],
  jambes: [{ cible: [235, 362], pli: -1, bout: 0 }, { cible: [112, 300], pli: -1, bout: -165 }] });
const assis = (bras) => ({ x: 200, y: 280, bassin: 0, buste: 0, tete: 0, bras: deux(bras), jambes: deux([34, 3, 8]) });
const tirage = (bras, court) => ({ x: 170, y: 245, bassin: 55, buste: 55, tete: -22, court,
  bras: [bras, { cible: [284, 260], pli: 1, bout: 40 }], jambes: jambesIK(186) });

const BLOC_C = [
  {
    id: "dev-militaire", num: 15, nom: "Développé militaire", vue: "face", effort: "AB",
    rouges: ["deltoide-av", "deltoide-lat"], secondaires: ["triceps", "trapezes"], haltere: "cote", angle: 0,
    courtes: [0.34, 1],   // assis de face : les cuisses viennent vers la caméra
    banc: { plateaux: [[200, 165, 200, 290, 56], [168, 297, 232, 297, 14]], pieds: [[176, 303], [224, 303]] },
    A: assis([42, 180, 180]), B: assis([166, 188, 188]),
  },
  {
    // Bras presque tendus : différent du rowing sur banc (coudes à 90°)
    id: "oiseau", num: 17, nom: "Oiseau", vue: "dos", effort: "AB",
    rouges: ["deltoide-arr"], secondaires: ["haut-dos", "trapezes"], haltere: "bout", banc: BANC_DOS,
    A: surBanc([7, 4, 4], 0), B: surBanc([93, 84, 86], 5),
  },
  {
    // Le coude part vers la caméra : le haut du bras paraît plus court
    id: "tirage-one-arm", num: 18, nom: "Tirage one arm", vue: "profil", effort: "AB",
    rouges: ["deltoide-arr@0", "haut-dos"], secondaires: ["trapezes", "biceps@0"], haltere: "bout", unSeul: true,
    banc: { plateaux: [[286, 272, 332, 334], [332, 334, 372, 334]], pieds: [[303, 297], [362, 337]] },
    arc: (q) => [[q.court, 1], [1, 1]],
    A: tirage([2, 2, 2], 1), B: tirage([-92, 2, 2], 0.45),
  },
  {
    id: "haussements", num: 19, nom: "Haussements d'épaules", vue: "dos", effort: "AB",
    rouges: ["trapezes"], secondaires: ["avant-bras"], haltere: "bout",
    A: debout(200, 232.4, { ep: { dx: 0, dy: 2 }, bras: deux([8, 5, 5]) }),
    B: debout(200, 232.4, { ep: { dx: 3, dy: -25 }, bras: deux([8, 5, 5]) }),
  },
  {
    id: "fente-bulgare", num: 20, nom: "Fente bulgare", vue: "profil", effort: "BA",
    rouges: ["quadriceps@0", "fessiers"], secondaires: ["ischios@0"], haltere: "cote", angle: 0,
    banc: { plateaux: [[64, 314, 140, 314]], pieds: [[76, 317], [128, 317]] },
    A: fente(236), B: fente(281),
  },
  {
    id: "squat-sumo", num: 21, nom: "Squat sumo", vue: "face", effort: "BA",
    rouges: ["adducteurs"], secondaires: ["quadriceps"],
    A: sumo(242), B: sumo(290),
    // l'haltère pend au milieu et descend avec le corps
    prise(q) {
      const y = q.y + 18;
      return { haltere: { centre: [200, y + 30], angle: 90 }, mains: [[207, y], [193, y]] };
    },
  },
];

// Toutes les animations faites, rangées par numéro
const EXOS_ANIM = [
  ...BLOC_A, ...BLOC_B, ...BLOC_C,
  {
    id: "squat", num: 14, nom: "Squat goblet", vue: "profil", effort: "BA",
    rouges: ["quadriceps", "fessiers"], secondaires: ["adducteurs", "lombaires"],
    A: { x: 192, y: 232.4, bassin: 0, buste: 3, tete: -2,
      bras: [{ pli: 1, bout: 115 }, { pli: 1, bout: 115 }],
      jambes: [{ cible: [193, 362], pli: -1, bout: 0 }, { cible: [187, 362], pli: -1, bout: 0 }] },
    B: { x: 154, y: 297, bassin: 24, buste: 30, tete: -20,
      bras: [{ pli: 1, bout: 115 }, { pli: 1, bout: 115 }],
      jambes: [{ cible: [193, 362], pli: -1, bout: 0 }, { cible: [187, 362], pli: -1, bout: 0 }] },
    // Haltère vertical contre la poitrine : il suit le buste, les mains le tiennent par le haut
    prise(q, an, { tour }) {
      const centre = tour(an.taille, q.buste, 35, -32);
      const main = [centre[0] - 8, centre[1] - 2];
      return { haltere: { centre, angle: 90 + q.buste * 0.25 }, mains: [main, main] };
    },
  },
  {
    id: "elev-laterale", num: 16, nom: "Élévation latérale", vue: "face", effort: "AB",
    rouges: ["deltoide-lat"], secondaires: ["deltoide-av", "trapezes"], haltere: "bout",
    // Trajet en arc : on interpole les ANGLES (le bras garde sa longueur)
    A: { x: 200, y: 232.4, bassin: 0, buste: 0, tete: 0,
      bras: [[9, 7, 5], [9, 7, 5]], jambes: [[3, 1, 0], [3, 1, 0]] },
    B: { x: 200, y: 232.4, bassin: 0, buste: 0, tete: 0,
      bras: [[91, 76, 80], [91, 76, 80]], jambes: [[3, 1, 0], [3, 1, 0]] },
  },
];
EXOS_ANIM.sort((a, b) => a.num - b.num);
