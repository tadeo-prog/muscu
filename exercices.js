// ============================================================
// exercices.js — LA liste de tes exercices. Une ligne par exo.
// Pour modifier un exo : change la valeur, enregistre, c'est tout.
//
// Champs :
//   id        identifiant unique (ne jamais changer une fois utilisé)
//   nom       nom affiché
//   bloc      "A", "B" ou "C"
//   muscle    muscle principal (affiché)
//   type      "compose" ou "isolation"
//   series    nombre de séries par défaut (1 à 3)
//   schema    type de chaque série : "cible" (reps imposées) ou "echec"
//   reps      [min, max] fourchette de reps
//   repos     repos entre séries, en secondes
//   max       poids maximum en kg (par pas de 2 kg)
//   securite  true = "garde 2 reps en réserve", jamais d'échec poussé
//   unilateral  true = un côté après l'autre : gauche + droite = 1 série, le plus faible compte
//   icone     petit emoji (provisoire, remplacé par le bonhomme en V3)
// ============================================================

const EXERCICES = [
  // ---------- BLOC A : Pecs · Biceps · Jambes arrière ----------
  { id: "dev-incline",   nom: "Développé couché incliné",       bloc: "A", muscle: "Pecs",     type: "compose",   series: 2, schema: ["cible", "echec"], reps: [8, 12],  repos: 150, max: 10, securite: false, icone: "🏋️" },
  { id: "dev-plat",      nom: "Développé couché à plat",        bloc: "A", muscle: "Pecs",     type: "compose",   series: 2, schema: ["cible", "echec"], reps: [8, 12],  repos: 150, max: 10, securite: false, icone: "🏋️" },
  { id: "ecarte",        nom: "Chest fly",                    bloc: "A", muscle: "Pecs",     type: "isolation", series: 2, schema: ["echec", "echec"], reps: [8, 12],  repos: 90,  max: 10, securite: false, icone: "🦅" },
  { id: "curl-biceps",   nom: "Curl biceps",                    bloc: "A", muscle: "Biceps",   type: "isolation", series: 2, schema: ["echec", "echec"], reps: [8, 12],  repos: 90,  max: 10, securite: false, icone: "💪" },
  { id: "curl-marteau",  nom: "Curl marteau",                   bloc: "A", muscle: "Biceps",   type: "isolation", series: 2, schema: ["echec", "echec"], reps: [8, 12],  repos: 90,  max: 10, securite: false, icone: "🔨" },
  { id: "rdl",           nom: "Soulevé de terre roumain",       bloc: "A", muscle: "Ischios",  type: "compose",   series: 2, schema: ["cible", "echec"], reps: [8, 12],  repos: 180, max: 10, securite: true,  icone: "🦵" },
  { id: "mollets",       nom: "Mollets sur une jambe",          bloc: "A", muscle: "Mollets",  type: "isolation", series: 2, schema: ["echec", "echec"], reps: [15, 20], repos: 90,  max: 18, securite: false, unilateral: true, icone: "🦶" },

  // ---------- BLOC B : Dos · Triceps · Squat ----------
  { id: "rowing-bucheron", nom: "Rowing un bras « bûcheron »",  bloc: "B", muscle: "Dos",      type: "compose",   series: 2, schema: ["cible", "echec"], reps: [8, 12],  repos: 150, max: 18, securite: false, unilateral: true, icone: "🪓" },
  { id: "row-incline",   nom: "Row ventre sur banc incliné, coudes écartés", bloc: "B", muscle: "Haut du dos", type: "compose", series: 2, schema: ["cible", "echec"], reps: [8, 12], repos: 150, max: 10, securite: false, icone: "🚣" },
  { id: "rowing-penche", nom: "Rowing buste penché, 2 haltères", bloc: "B", muscle: "Dos",     type: "compose",   series: 2, schema: ["cible", "echec"], reps: [8, 12],  repos: 150, max: 10, securite: true,  icone: "🚣" },
  { id: "pullover",      nom: "Pull-over haltère sur banc",     bloc: "B", muscle: "Dos",      type: "compose",   series: 2, schema: ["cible", "echec"], reps: [8, 12],  repos: 120, max: 18, securite: false, icone: "🙆" },
  { id: "kickback",      nom: "Kickback triceps",               bloc: "B", muscle: "Triceps",  type: "isolation", series: 2, schema: ["echec", "echec"], reps: [15, 20], repos: 90,  max: 10, securite: false, unilateral: true, icone: "💪" },
  { id: "ext-triceps",   nom: "Extension triceps au-dessus de la tête (un bras)", bloc: "B", muscle: "Triceps", type: "isolation", series: 2, schema: ["echec", "echec"], reps: [8, 12], repos: 90, max: 18, securite: false, unilateral: true, icone: "💪" },
  { id: "squat",         nom: "Squat (goblet)",                 bloc: "B", muscle: "Jambes",   type: "compose",   series: 2, schema: ["cible", "echec"], reps: [8, 12],  repos: 180, max: 18, securite: true,  icone: "🦵" },

  // ---------- BLOC C : Épaules · Jambes ----------
  { id: "dev-militaire", nom: "Développé militaire",            bloc: "C", muscle: "Épaules",  type: "compose",   series: 2, schema: ["cible", "echec"], reps: [8, 12],  repos: 150, max: 10, securite: true,  icone: "🙌" },
  { id: "elev-laterale", nom: "Élévation latérale",             bloc: "C", muscle: "Épaules (côté)",   type: "isolation", series: 2, schema: ["echec", "echec"], reps: [15, 20], repos: 90, max: 10, securite: false, icone: "🕊️" },
  { id: "oiseau",        nom: "Oiseau (ventre sur banc très incliné)", bloc: "C", muscle: "Épaules (arrière)", type: "isolation", series: 2, schema: ["echec", "echec"], reps: [15, 20], repos: 90, max: 10, securite: false, icone: "🐦" },
  { id: "tirage-one-arm", nom: "Tirage one arm (derrière le banc incliné)", bloc: "C", muscle: "Épaules arrière", type: "isolation", series: 2, schema: ["echec", "echec"], reps: [15, 20], repos: 90, max: 18, securite: false, unilateral: true, icone: "🏹" },
  { id: "haussements",   nom: "Haussements d'épaules",          bloc: "C", muscle: "Trapèzes", type: "isolation", series: 2, schema: ["echec", "echec"], reps: [15, 20], repos: 90,  max: 10, securite: false, icone: "🤷" },
  { id: "fente-bulgare", nom: "Fente bulgare",                  bloc: "C", muscle: "Jambes",   type: "compose",   series: 2, schema: ["cible", "echec"], reps: [8, 12],  repos: 180, max: 10, securite: true, unilateral: true,  icone: "🦵" },
  { id: "squat-sumo",    nom: "Squat sumo",                     bloc: "C", muscle: "Jambes",   type: "compose",   series: 2, schema: ["cible", "echec"], reps: [8, 12],  repos: 180, max: 18, securite: true,  icone: "🤼" },
];

// L'ordre des exos dans chaque bloc : déplace un id pour changer sa place.
// Un exo ajouté à un bloc mais oublié ici passe à la fin.
const ORDRE = {
  A: ["dev-incline", "rdl", "curl-biceps", "dev-plat", "mollets", "curl-marteau", "ecarte"],
  B: ["rowing-bucheron", "squat", "row-incline", "ext-triceps", "rowing-penche", "kickback", "pullover"],
  C: ["dev-militaire", "fente-bulgare", "elev-laterale", "squat-sumo", "tirage-one-arm", "haussements", "oiseau"],
};

// « Je choisis mes exos » : le groupe de chaque muscle, pour ne pas enchaîner deux fois le même
const GROUPES = {
  "Pecs": "pecs", "Dos": "dos", "Haut du dos": "dos", "Biceps": "biceps", "Triceps": "triceps",
  "Épaules": "epaules", "Épaules (côté)": "epaules", "Épaules (arrière)": "epaules", "Épaules arrière": "epaules",
  "Trapèzes": "epaules", "Jambes": "jambes", "Ischios": "jambes", "Mollets": "jambes",
};

// Conseils affichés pendant la série (textes de CONSEILS-EXOS.md) et réglage du banc.
// L'identifiant d'un conseil = numéro de l'exo + rang dans sa liste (ex. "6-2").
const CONSEILS = {
  "dev-incline": { num: 1, banc: "30°", textes: [
    "Garde les coudes à 45° du corps, pas à l'équerre",
    "Serre les omoplates et garde-les basses",
    "Garde les fesses collées au banc",
    "Garde les poignets droits, au-dessus des coudes",
    "Tu dois sentir le haut des pecs, pas les épaules",
  ] },
  "dev-plat": { num: 2, banc: "à plat", textes: [
    "Garde les omoplates serrées dans le banc",
    "Garde les coudes à 45° du corps",
    "Ne laisse pas les épaules avancer en haut",
    "Descends en 2 secondes, sans rebond",
    "Garde un léger creux dans le dos, fesses sur le banc",
  ] },
  "ecarte": { num: 3, banc: "à plat", textes: [
    "Bloque l'angle des coudes, légèrement pliés",
    "Imagine que tu serres un gros arbre dans tes bras",
    "Arrête-toi quand les mains sont à hauteur de poitrine",
    "Garde les omoplates serrées",
    "Tu dois sentir les pecs s'étirer, pas l'épaule",
  ] },
  "curl-biceps": { num: 4, banc: null, textes: [
    "Garde les coudes collés au corps",
    "Ne balance pas le buste",
    "Serre les fessiers, ne te penche pas en arrière",
    "Descends en 2 secondes",
    "Tends presque complètement les bras en bas",
  ] },
  "curl-marteau": { num: 5, banc: null, textes: [
    "Garde les pouces vers le haut",
    "Garde les coudes fixes le long du corps",
    "Garde les poignets bien droits",
    "Garde le buste immobile, sans élan",
    "Tu dois sentir le côté du bras et l'avant-bras",
  ] },
  "rdl": { num: 6, banc: null, textes: [
    "Pousse les fesses en arrière, comme pour fermer une porte",
    "Garde le dos plat, arrête-toi avant qu'il s'arrondisse",
    "Garde les haltères au ras des jambes",
    "Regarde vers le sol pour garder le cou aligné",
    "Tu dois sentir l'arrière des cuisses, pas le bas du dos",
    "Ne te cambre pas en haut",
  ] },
  "mollets": { num: 7, banc: null, textes: [
    "Monte le plus haut possible, pause d'une seconde",
    "Descends lentement, sans rebondir",
    "Appuie sur le gros orteil",
    "Garde le genou presque tendu",
    "Tiens-toi à un mur pour l'équilibre",
  ] },
  "rowing-bucheron": { num: 8, banc: "à plat", textes: [
    "Tire le coude vers la hanche, pas vers l'épaule",
    "Ne tourne pas le buste pour monter plus haut",
    "Garde le dos plat",
    "Garde l'épaule loin de l'oreille",
    "Tu dois sentir le côté du dos, sous l'aisselle",
  ] },
  "row-incline": { num: 9, banc: "30 à 45°", textes: [
    "Écarte les coudes et serre les omoplates en haut",
    "Garde la poitrine collée au banc",
    "Ne hausse pas les épaules vers les oreilles",
    "Fais une pause d'une seconde en haut",
    "Tu dois sentir entre les omoplates",
  ] },
  "rowing-penche": { num: 10, banc: null, textes: [
    "Garde le buste fixe à 45°",
    "Tire les coudes vers les hanches",
    "Garde le dos plat et gainé",
    "Ne te redresse pas au fil des reps",
    "Si le bas du dos fatigue en premier, arrête la série",
  ] },
  "pullover": { num: 11, banc: "à plat", textes: [
    "Ne te cambre pas quand l'haltère descend",
    "Garde les coudes légèrement pliés et fixes",
    "Garde les côtes basses, abdos serrés",
    "Descends seulement tant que l'épaule est à l'aise",
    "Tu dois sentir un étirement sous les aisselles",
  ] },
  "kickback": { num: 12, banc: "à plat, pour la main libre", textes: [
    "Garde le bras parallèle au buste, seul l'avant-bras bouge",
    "Garde le coude collé aux côtes",
    "Fais une pause d'une seconde bras tendu",
    "Ne balance pas l'haltère",
    "Garde le dos plat",
  ] },
  "ext-triceps": { num: 13, banc: null, textes: [
    "Garde le coude vers le plafond",
    "Ne te cambre pas, serre les fessiers",
    "Descends jusqu'à sentir l'étirement, sans forcer",
    "Ne laisse pas le coude s'ouvrir sur le côté",
    "Si tu te cambres, fais-le assis",
  ] },
  "squat": { num: 14, banc: null, textes: [
    "Garde les genoux dans l'axe des pieds",
    "Garde les talons au sol",
    "Garde l'haltère contre la poitrine, buste haut",
    "Arrête la descente si le bas du dos s'arrondit",
    "Descends en 2 secondes, remonte plus vite",
  ] },
  "dev-militaire": { num: 15, banc: "dossier un cran avant la verticale", textes: [
    "Ne te cambre pas, garde le dos contre le dossier",
    "Garde les coudes légèrement en avant du corps",
    "Garde les poignets au-dessus des coudes",
    "Serre les abdos avant de pousser",
    "Descends en 2 secondes",
  ] },
  "elev-laterale": { num: 16, banc: null, textes: [
    "Monte avec les coudes, pas avec les mains",
    "Arrête-toi à hauteur d'épaules",
    "Garde les bras un peu en avant du corps",
    "Ne hausse pas les épaules",
    "Ne tourne pas les pouces vers le bas",
    "Garde le buste immobile, sans élan",
  ] },
  "oiseau": { num: 17, banc: "30 à 45°", textes: [
    "Garde les bras presque tendus",
    "Écarte les mains le plus loin possible de toi",
    "Garde la poitrine collée au banc",
    "Garde les épaules loin des oreilles",
    "Tu dois sentir l'arrière des épaules",
  ] },
  "tirage-one-arm": { num: 18, banc: "incliné, main en haut du dossier", textes: [
    "Écarte le coude du corps, pas vers la hanche",
    "Monte le coude à hauteur d'épaule",
    "Ne tourne pas le buste",
    "Garde le dos plat",
    "Tu dois sentir l'arrière de l'épaule",
  ] },
  "haussements": { num: 19, banc: null, textes: [
    "Monte les épaules droit vers les oreilles",
    "Fais une pause d'une seconde en haut",
    "Ne fais pas rouler les épaules",
    "Garde les bras tendus et relâchés",
    "Descends lentement jusqu'en bas",
  ] },
  "fente-bulgare": { num: 20, banc: "à plat, derrière toi", textes: [
    "Mets tout le poids sur la jambe avant",
    "Descends tout droit",
    "Ne pousse pas avec le pied arrière",
    "Garde les pieds écartés de la largeur du bassin",
    "Penche-toi un peu pour travailler plus les fessiers",
    "Garde le genou dans l'axe du pied",
  ] },
  "squat-sumo": { num: 21, banc: null, textes: [
    "Pousse les genoux vers l'extérieur",
    "Garde le buste droit",
    "Garde les talons au sol",
    "Garde les bras tendus et relâchés",
    "Tu dois sentir l'intérieur des cuisses",
  ] },
};

// Échauffement affiché après « Démarrer » (sans charge)
const ECHAUFFEMENTS = {
  A: ["20 cercles de bras", "10 pompes mains sur le banc", "10 flexions de hanches dos plat", "15 montées sur les deux mollets"],
  B: ["20 cercles de bras", "10 flexions de hanches dos plat", "10 rapprochements d'omoplates", "10 squats"],
  C: ["20 cercles de bras", "10 élévations latérales à vide", "10 squats", "5 fentes par jambe"],
  perso: ["20 cercles de bras", "10 flexions de hanches dos plat", "10 squats"],
};

// Les 3 blocs (nom + muscles affichés sur les cartes de l'accueil)
const BLOCS = {
  A: { nom: "Bloc A", muscles: "Pecs · Biceps · Jambes arrière" },
  B: { nom: "Bloc B", muscles: "Dos · Triceps · Squat" },
  C: { nom: "Bloc C", muscles: "Épaules · Jambes" },
};

