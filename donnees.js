// ============================================================
// donnees.js — le coffre de tes données, et sa protection.
// localStorage = un petit coffre dans Safari où on range du texte.
// ============================================================
const CLE = "muscu-data";      // ne JAMAIS changer ce nom : l'iPhone ne retrouverait plus tes données
const VERSION_DONNEES = 3;     // à augmenter de 1 quand le format change (et ajouter une conversion ci-dessous)

// CONVERSIONS[n] transforme des données du format n vers le format n+1
const CONVERSIONS = {
  // 1 -> 2 : on retient la date du dernier export et le nombre de séances depuis
  1: (d) => ({ ...d, dernierExport: null, seancesDepuisExport: 0 }),
  // 2 -> 3 : les conseils (favoris et dernier affiché)
  2: (d) => ({ ...d, conseils: { favoris: {}, dernier: {} } }),
};

const valeursDefaut = () => ({
  poids: {},          // { "curl-biceps": 6 } dernier poids utilisé par exo
  derniere: {},       // { A: timestamp } date de la dernière séance par bloc
  perso: [],          // ids cochés pour "Je choisis mes exos"
  historique: {},     // { id: [ {date, poids, series:[...]} ] } 5 dernières séances
  compteur: {},       // { id: nombre de fois fait }
  seance: null,       // séance en cours (sauvée à chaque action => reprise possible)
  etat: {},           // { id: état du moteur de progression } (voir progression.js)
  pesees: [],         // [ {date, kg} ] poids de corps
  dernierExport: null,
  seancesDepuisExport: 0,
  conseils: { favoris: {}, dernier: {} },  // { favoris: {"6-2": true}, dernier: {"rdl": "6-2"} }
});

// Amène des données (du coffre ou d'un fichier) au format actuel, sans rien perdre
function convertir(d) {
  let v = d.version || 1;       // les données d'avant n'avaient pas de numéro : c'est le format 1
  while (v < VERSION_DONNEES) { d = CONVERSIONS[v](d); v++; }
  for (const [cle, valeur] of Object.entries(valeursDefaut())) d[cle] = d[cle] || valeur;
  d.version = v;
  return d;
}

// Copie de secours : un double rangé à côté, sous un autre nom
function copieDeSecours(suffixe, texte) {
  try { if (texte) localStorage.setItem(`${CLE}-secours-${suffixe}`, texte); } catch (e) { /* coffre plein */ }
}

function charger() {
  const brut = localStorage.getItem(CLE);
  let d = {};
  try { d = JSON.parse(brut) || {}; }
  catch (e) { copieDeSecours("illisible", brut); }
  const ancien = brut && (d.version || 1) < VERSION_DONNEES;
  if (ancien) copieDeSecours("v" + (d.version || 1), brut);   // AVANT de convertir
  d = convertir(d);
  if (ancien) localStorage.setItem(CLE, JSON.stringify(d));
  return d;
}

const donnees = charger();
function sauver() { localStorage.setItem(CLE, JSON.stringify(donnees)); }
