// ============================================================
// app.js — le cerveau de l'appli (écrans et déroulé d'une séance)
// ============================================================

// ---------- 1. Données : voir donnees.js (coffre, versions, copies de secours) ----------

// Nouvelle version de l'appli téléchargée et en attente (voir tout en bas)
let majPrete = null, majDemandee = false;

// Exos sautés pendant la préparation (écran de présentation) — pas sauvegardé
let sautes = new Set();

// ---------- 2. Petits outils ----------
const $app = document.getElementById("app");
const exoParId = (id) => EXERCICES.find((e) => e.id === id);

function joursDepuis(ts) {
  if (!ts) return "Jamais fait";
  const j = Math.floor((Date.now() - ts) / 86400000);
  if (j <= 0) return "Fait aujourd'hui";
  return j === 1 ? "Fait il y a 1 jour" : `Fait il y a ${j} jours`;
}
// La fourchette ne sert qu'à la toute première séance ; ensuite on affiche l'objectif
// Les séries d'un exo en mots, jamais « × » : « 1 série de 9 reps + 1 à l'échec »
function texteSchema(etat) {
  const types = schemaDuJour(etat, etat.series), cibles = types.filter((t) => t === "cible").length, echecs = types.length - cibles;
  const series = (n) => `${n} série${n > 1 ? "s" : ""}`;
  return [cibles && `${series(cibles)} de ${etat.objectif} reps`, echecs && `${cibles ? echecs : series(echecs)} à l'échec`]
    .filter(Boolean).join(" + ");
}
const texteSeries = (e) => texteSchema(etatDe(e));

// État d'un exo : celui sauvegardé, sinon un état de départ (sans l'enregistrer)
function etatDe(e) {
  if (donnees.etat[e.id]) return donnees.etat[e.id];
  const h = donnees.historique[e.id];
  return etatInitial(e, donnees.poids[e.id], h && h.length ? h[h.length - 1].date : null);
}

// Secondes -> "m:ss"
function fmt(sec) {
  sec = Math.max(0, Math.floor(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
const sec = (depuis) => (Date.now() - depuis) / 1000;

// Type d'une série : le schéma du jour ; les séries au-delà (bonus) sont "echec"
function typeSerie(e, s) {
  const t = donnees.seance && donnees.seance.types && donnees.seance.types[e.id];
  return (t ? t[s] : e.schema[s]) || "echec";
}
const repsCible = (e) => etatDe(e).objectif;

// ---------- 3. Écran allumé pendant la séance (Wake Lock) ----------
let verrou = null;
async function garderEcranAllume() {
  try {
    if ("wakeLock" in navigator && !verrou) {
      verrou = await navigator.wakeLock.request("screen");
      verrou.addEventListener("release", () => { verrou = null; });
    }
  } catch (e) { /* refusé : tant pis, ce n'est pas bloquant */ }
}
function relacherEcran() { if (verrou) { verrou.release(); verrou = null; } }
// iOS relâche le verrou quand on quitte l'appli : on le reprend au retour
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && donnees.seance && donnees.seance.phase !== "bilan") garderEcranAllume();
});

// ---------- 4. Roulette (composant réutilisable) ----------
// roulette(id, valeurs, valeurChoisie) fabrique le HTML ; lireRoulette(id) donne la valeur au centre.
const H_LIGNE = 44;
function roulette(id, valeurs, choisie, unite = "", etiquettes = null) {
  const items = valeurs.map((v) => `<div class="v" data-v="${v}">${etiquettes ? etiquettes[v] : v}</div>`).join("");
  return `<div class="roulette-cadre">${unite ? `<div class="unite">${unite}</div>` : ""}<div class="roulette" id="${id}" data-valeurs="${valeurs.join(",")}" data-init="${choisie}">
    <div class="pad"></div>${items}<div class="pad"></div></div></div>`;
}
function styleRoulette(el) {
  const i = Math.round(el.scrollTop / H_LIGNE);
  el.querySelectorAll(".v").forEach((n, k) => {
    const d = Math.abs(k - i);
    n.classList.toggle("d0", d === 0);
    n.classList.toggle("d1", d === 1);
  });
}
function lireRoulette(id) {
  const el = document.getElementById(id);
  const vals = el.dataset.valeurs.split(",").map(Number);
  const i = Math.min(vals.length - 1, Math.max(0, Math.round(el.scrollTop / H_LIGNE)));
  return vals[i];
}
function initRoulettes() {
  document.querySelectorAll(".roulette").forEach((el) => {
    const vals = el.dataset.valeurs.split(",").map(Number);
    el.scrollTop = Math.max(0, vals.indexOf(Number(el.dataset.init))) * H_LIGNE;
    styleRoulette(el);
    let attente = null;
    el.addEventListener("scroll", () => {
      if (attente) return;
      attente = requestAnimationFrame(() => { attente = null; styleRoulette(el); });
    });
  });
}

// ---------- 5. Gestion de la séance ----------
const seance = () => donnees.seance;
const exoCourant = () => exoParId(seance().ids[seance().i]);

function lancerSeance(ids, cle) {
  const nb = {}, res = {}, types = {};
  ids.forEach((id) => {
    const etat = etatDe(exoParId(id));
    nb[id] = etat.series; res[id] = []; types[id] = schemaDuJour(etat, etat.series);
  });
  donnees.seance = { bloc: cle, ids, i: 0, s: 0, phase: "echauffement", t0: Date.now(), debut: Date.now(),
    nb, nbPrevu: { ...nb }, types, res, trans: {}, ajout: 0, duree: 0, enregistree: false };
  sauver();
  garderEcranAllume();
  aller("seance");
}

// Poids de la série légère : la moitié du poids prévu, au palier inférieur, jamais sous le minimum
const poidsLeger = (e) => Math.max(REGLAGES.poidsMin,
  Math.floor((donnees.poids[e.id] || PAS_POIDS) * REGLAGES.partSerieLegere / PAS_POIDS) * PAS_POIDS);

// Passe à la suite après la dernière série d'un exo (ou après un saut)
function exoSuivant() {
  const S = seance();
  S.i++; S.s = 0; S.phase = "avant"; S.t0 = Date.now();
}

// cotes = { gauche, droite } pour un exo à un seul côté (les deux sont faits d'affilée) : c'est UNE série, et "reps" = le plus faible
function validerSerie(reps, ressenti, cotes = null) {
  const S = seance(), e = exoCourant();
  S.res[e.id].push({ ...cotes, type: typeSerie(e, S.s), cible: typeSerie(e, S.s) === "cible" ? repsCible(e) : null,
    reps, ressenti: typeSerie(e, S.s) === "cible" ? ressenti || "bien" : null,
    bonus: S.s >= (S.nbPrevu || S.nb)[e.id], poids: donnees.poids[e.id], duree: S.duree, reposPrevu: null, reposReel: null });
  S.s++;
  S.ajout = 0; // le repos repart à zéro après chaque série
  if (S.s < S.nb[e.id]) { S.phase = "avant"; S.t0 = Date.now(); }
  else exoSuivant();
}

// La dernière série enregistrée, en reculant depuis l'endroit où on est
function derniereSerie(S) {
  for (let j = Math.min(S.i, S.ids.length - 1); j >= 0; j--) {
    const r = S.res[S.ids[j]];
    if (r.length) return { e: exoParId(S.ids[j]), serie: r[r.length - 1] };
  }
  return null;
}

// Repos restant avant la prochaine série (négatif = dépassé). Sa durée : celle de l'exo qu'on vient de faire.
// null = pas de repos (aucune série faite). t0 = fin de la dernière série, ajout = les + et − appuyés.
function resteRepos(S) {
  const faite = derniereSerie(S);
  return faite ? faite.e.repos + S.ajout - sec(S.t0) : null;
}
const reposFini = (reste) => reste < 0.05;

// − / + pendant le repos : jamais sous 0 ; une fois terminé, + repart de maintenant
function ajusterRepos(S, n) {
  const reste = resteRepos(S);
  if (reste !== null) S.ajout += Math.max(0, Math.max(0, reste) + n) - reste;
}

function serieBonus() {
  const S = seance();
  let j = S.i - 1;
  while (j >= 0 && S.res[S.ids[j]].length === 0) j--;
  if (j < 0) return;
  S.i = j; S.nb[S.ids[j]]++; S.s = S.nb[S.ids[j]] - 1;
  S.phase = "avant"; S.ajout = 0; // le repos court depuis la fin de la dernière série
}

function terminerSeance() {
  const S = seance();
  S.phase = "bilan";
  if (!S.enregistree) {
    S.enregistree = true;
    let total = 0, reculs = 0;
    S.prochaine = {};
    for (const id of S.ids) {
      const r = S.res[id];
      if (!r.length) continue;
      total += r.length;
      const h = donnees.historique[id] = donnees.historique[id] || [];
      const poids = r[r.length - 1].poids;
      const e = exoParId(id);
      const { etat, recul } = evoluer(e, etatDe(e), poids, r.filter((x) => !x.bonus));
      h.push({ date: Date.now(), poids, series: r });
      if (h.length > REGLAGES.historiqueMax) h.shift();
      donnees.etat[id] = etat;
      donnees.poids[id] = etat.poids;
      S.prochaine[id] = `${etat.poids} kg, ${texteSchema(etat)}`;
      if (recul) reculs++;
      donnees.compteur[id] = (donnees.compteur[id] || 0) + 1;
    }
    S.alerte = reculs >= REGLAGES.exosEnReculPourAlerte;
    if (total && S.bloc !== "perso") donnees.derniere[S.bloc] = Date.now();
    if (total) donnees.seancesDepuisExport++;
  }
  relacherEcran();
}

// ---------- 6. Les écrans ----------
function ecranAccueil() {
  const S = seance();
  const reprise = S && S.phase !== "bilan" ? `
    <div class="reprise"><button class="carte" data-action="reprendre" data-bloc="${S.bloc}">
      <b>Reprendre la séance</b>
      <div>${S.bloc === "perso" ? "Ma séance" : BLOCS[S.bloc].nom} · exo ${Math.min(S.i + 1, S.ids.length)}/${S.ids.length}</div>
      <div class="discret">Tout est sauvegardé, le chrono continue</div>
    </button>
    <button class="carte stop" data-action="arreter-accueil">Arrêter</button></div>
    <button class="lien" data-action="abandonner">Abandonner cette séance</button>` : "";
  const cartes = Object.keys(BLOCS).map((k) => `
    <button class="carte bloc" data-action="bloc" data-bloc="${k}" aria-label="${BLOCS[k].nom}">
      <span class="lettre">${k}</span>
      <span><b>${BLOCS[k].muscles}</b><span class="discret">${joursDepuis(donnees.derniere[k])}</span></span>
    </button>`).join("");
  const bandeau = majPrete && !reprise
    ? '<div class="bandeau">Nouvelle version disponible <button data-action="maj">Mettre à jour</button></div>' : "";
  return `
    <h1>Muscu</h1>
    ${bandeau}
    ${reprise}
    ${cartes}
    <div class="liste menu">
      <button data-action="choix">Je choisis mes exos</button>
      <button data-action="mon-poids">Mon poids</button>
      <button data-action="donnees">Sauvegarde (exporter / importer)</button>
    </div>`;
}

// Écran Sauvegarde : exporter / importer un fichier JSON
function ecranDonnees() {
  const n = Object.keys(donnees.historique).length;
  return `<button class="retour" data-action="accueil">‹ Accueil</button><h1>Sauvegarde</h1>
    <p class="discret">Tes données vivent uniquement dans cet iPhone (${n} exo${n > 1 ? "s" : ""} avec historique). Exporte un fichier de temps en temps pour ne rien perdre.</p>
    <button class="btn" data-action="exporter">Exporter mes données</button>
    <p class="discret">Dernier export : ${donnees.dernierExport ? jour(donnees.dernierExport) : "jamais"}</p>
    <label class="btn secondaire" style="text-align:center">Importer un fichier
      <input type="file" id="fichier" accept=".json,application/json" hidden></label>
    <p class="discret" id="msg-donnees"></p>`;
}

// Après un export réussi : on retient la date et le rappel repart de zéro
function noterExport(message) {
  donnees.dernierExport = Date.now();
  donnees.seancesDepuisExport = 0;
  sauver();
  afficher();
  const msg = document.getElementById("msg-donnees"); // absent sur l'écran de fin de séance
  if (msg) msg.textContent = message;
}

async function exporter() {
  // Tout sauf la séance en cours : ce qui sera ajouté plus tard partira donc aussi dans le fichier
  const { seance: enCours, ...aGarder } = donnees;
  const contenu = JSON.stringify({ app: "muscu", version: VERSION_DONNEES, date: new Date().toISOString(),
    donnees: { ...aGarder, dernierExport: Date.now(), seancesDepuisExport: 0 } }, null, 2);
  const nom = `muscu-${new Date().toISOString().slice(0, 10)}.json`;
  const fichier = new File([contenu], nom, { type: "application/json" });
  try {
    // Sur iPhone : la feuille de partage (Enregistrer dans Fichiers, AirDrop, Mail...)
    if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
      await navigator.share({ files: [fichier], title: "Sauvegarde Muscu" });
      noterExport("Export terminé."); return;
    }
  } catch (e) { if (e.name === "AbortError") return; }
  // Secours (PC) : téléchargement classique
  const url = URL.createObjectURL(fichier);
  const a = document.createElement("a"); a.href = url; a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  noterExport("Fichier téléchargé : " + nom);
}

async function importer(fichier) {
  const msg = document.getElementById("msg-donnees");
  try {
    const obj = JSON.parse(await fichier.text());
    if (obj.app !== "muscu" || !obj.donnees) throw new Error("pas un fichier Muscu");
    const version = obj.version || 1;
    if (version > VERSION_DONNEES) {
      msg.textContent = "Ce fichier vient d'une version plus récente : mets l'appli à jour. Rien n'a été modifié."; return;
    }
    if (!confirm("Remplacer toutes tes données actuelles par celles du fichier ?")) return;
    copieDeSecours("avant-import", localStorage.getItem(CLE));
    const { seance: ignoree, ...nouvelles } = convertir({ ...obj.donnees, version });
    Object.assign(donnees, nouvelles); // la séance en cours, elle, ne bouge pas
    sauver();
    afficher();
    document.getElementById("msg-donnees").textContent = "Import réussi.";
  } catch (e) {
    msg.textContent = "Ce fichier n'est pas une sauvegarde Muscu valide. Rien n'a été modifié.";
  }
}

function ecranChoix() {
  let html = `<button class="retour" data-action="accueil">‹ Accueil</button><h1>Mes exos</h1>`;
  for (const k of Object.keys(BLOCS)) {
    html += `<h2>${BLOCS[k].nom} — ${BLOCS[k].muscles}</h2>`;
    html += '<div class="liste">' + EXERCICES.filter((e) => e.bloc === k).map((e) => `
      <label class="choix">
        <input type="checkbox" data-action="cocher" data-id="${e.id}" ${donnees.perso.includes(e.id) ? "checked" : ""}>
        <span>${e.nom}</span>
      </label>`).join("") + "</div>";
  }
  html += `<div class="bas"><button class="btn" data-action="perso" ${donnees.perso.length ? "" : "disabled"}>Continuer (${donnees.perso.length})</button></div>`;
  return html;
}

// Présentation du bloc : le poids se règle maintenant juste avant chaque exo, pas ici
// Alterne les groupes musculaires, gros exos (compose) d'abord
function alterner(exos) {
  const reste = [...exos].sort((a, b) => (a.type !== "compose") - (b.type !== "compose"));
  const ordre = [];
  let avant = null;
  while (reste.length) {
    const nb = {};
    reste.forEach((e) => { nb[GROUPES[e.muscle]] = (nb[GROUPES[e.muscle]] || 0) + 1; });
    let choix = reste.filter((e) => GROUPES[e.muscle] !== avant);
    // un groupe majoritaire doit passer maintenant, sinon il finirait en double à la fin
    const urgent = choix.filter((e) => nb[GROUPES[e.muscle]] * 2 > reste.length);
    const e = urgent[0] || choix[0] || reste[0];
    ordre.push(...reste.splice(reste.indexOf(e), 1));
    avant = GROUPES[e.muscle];
  }
  return ordre;
}

function listeBloc(cle) {
  if (cle === "perso") return alterner(EXERCICES.filter((e) => donnees.perso.includes(e.id)));
  const rang = (e) => (ORDRE[cle].indexOf(e.id) + 1) || 99;
  return EXERCICES.filter((e) => e.bloc === cle).sort((a, b) => rang(a) - rang(b));
}
function ecranBloc(cle) {
  const liste = listeBloc(cle);
  const titre = cle === "perso" ? "Ma séance" : BLOCS[cle].nom;
  const sousTitre = cle === "perso" ? "" : `<div class="discret">${BLOCS[cle].muscles}</div>`;
  const lignes = liste.map((e) => {
    const p = donnees.poids[e.id];
    const saute = sautes.has(e.id);
    return `
      <div class="exo ${saute ? "saute" : ""}">
        <div class="icone visuel">${visuel(e, true)}</div>
        <div class="infos">
          <div class="nom">${e.nom}</div>
          <div class="detail">${texteSeries(e)}</div>
          <div class="detail">${p ? p + " kg" : "nouveau"}</div>
          ${e.securite ? '<div class="securite">Sécurité : garde 2 reps en réserve</div>' : ""}
          <button class="passer" data-action="sauter" data-id="${e.id}">${saute ? "Remettre" : "Sauter cet exo"}</button>
        </div>
      </div>`;
  }).join("");
  const nb = liste.filter((e) => !sautes.has(e.id)).length;
  return `
    <button class="retour" data-action="${cle === "perso" ? "choix" : "accueil"}">‹ Retour</button>
    <h1>${titre}</h1>${sousTitre}
    <h2>${nb} exo${nb > 1 ? "s" : ""}</h2>
    <div class="liste">${lignes}</div>
    <div class="bas"><button class="btn" data-action="demarrer" data-bloc="${cle}" ${nb ? "" : "disabled"}>Démarrer</button></div>`;
}

// --- Écrans pendant la séance : un par "phase" ---
// Messages pendant la séance, d'après la 1re série de l'exo
function conseilSerie(e, S) {
  const premiere = S.res[e.id][0];
  if (!premiere || S.s === 0) return "";
  if (premiere.reps < plancherDe(e)) return `Garde le même poids, vise au moins ${plancherDe(e)} reps`;
  if (premiere.ressenti === "facile" && !e.securite) return "Pousse plus près de l'échec";
  return "";
}
// Consigne de la prochaine série (avant la série et pendant le repos)
function consigne(e, S) {
  const texte = typeSerie(e, S.s) === "cible"
    ? `Fais ${repsCible(e)} reps, garde 2-3 reps en réserve`
    : (e.securite ? "Va loin, mais garde 2 reps en réserve" : "Continue jusqu'à ce qu'il te reste 0-1 rep propre");
  return `<div class="consigne">${texte}${e.unilateral ? " (chaque côté)" : ""}</div>`;
}

// La petite ligne grise pendant la série : un seul conseil par exo et par séance
function ligneConseil(e, S) {
  const c = CONSEILS[e.id];
  S.conseils = S.conseils || {};
  if (!S.conseils[e.id]) {
    S.conseils[e.id] = choisirConseil(c.num, c.textes.length, donnees.conseils.dernier[e.id], donnees.conseils.favoris);
    donnees.conseils.dernier[e.id] = S.conseils[e.id];
    sauver();
  }
  const id = S.conseils[e.id];
  return `<p class="conseil ${donnees.conseils.favoris[id] ? "favori" : ""}" data-action="conseil" data-id="${id}">${c.textes[id.split("-")[1] - 1]}</p>`;
}

// Double-tap = deux appuis rapprochés sur le même conseil : ajoute ou enlève le favori
let dernierAppui = { id: null, t: 0 };
function appuiConseil(el) {
  const id = el.dataset.id, double = dernierAppui.id === id && Date.now() - dernierAppui.t < 400;
  dernierAppui = double ? { id: null, t: 0 } : { id, t: Date.now() };
  if (!double) return;
  if (donnees.conseils.favoris[id]) delete donnees.conseils.favoris[id];
  else donnees.conseils.favoris[id] = true;
  sauver();
  el.classList.toggle("favori", !!donnees.conseils.favoris[id]); // sans redessiner : l'animation continue
}

// Messages liés au poids : nouveau palier, ou surcharge sans poids (tempo lent, pause...)
function technique(e) {
  const etat = etatDe(e), n = etat.surcharge || (etat.tempo ? 1 : 0);
  return (etat.apresHausse ? '<div class="technique">Nouveau poids : moins de reps, c\'est normal</div>' : "")
    + (n ? `<div class="technique">${REGLAGES.techniques[n - 1]}</div>` : "");
}

// Les textes affichés ; dans les données les valeurs restent facile / bien / afond
const RESSENTIS = [["facile", "Facile", "4+"], ["bien", "Normal", "2-3"], ["afond", "Difficile", "0-1"]];
function boutonsRessenti(serie, avecReserve = false) {
  if (!serie || serie.type !== "cible") return "";
  return `<div class="ressentis${avecReserve ? "" : " petits"}">${RESSENTIS.map(([r, nom, reste]) =>
    `<button class="btn ${serie.ressenti === r ? "" : "secondaire"}" data-action="ressenti" data-r="${r}">${nom}${avecReserve ? `<small>${reste} en réserve</small>` : ""}</button>`).join("")}</div>`;
}

// En haut de "Changer" : corriger la série qu'on vient de faire (notée "Normal" et au nombre prévu par défaut)
function blocSerieFaite({ e, serie }) {
  const compteur = (cle, titre) => `<div class="poidsgrand"><button data-action="reps" data-cote="${cle}" data-n="-1">−</button>
    <span><b>${serie[cle]}</b> <small>${titre}</small></span><button data-action="reps" data-cote="${cle}" data-n="1">+</button></div>`;
  return `<div class="info">Série faite : ${e.nom}</div>
    ${serie.gauche === undefined ? compteur("reps", "reps") : compteur("gauche", "gauche") + compteur("droite", "droite")}
    ${boutonsRessenti(serie, true)}`;
}

// Écran "Changer" : la série faite, puis 4 roulettes pour la suivante (e = null quand il n'y a plus d'exo)
function ecranChanger(S, e) {
  const suite = (a, b, pas = 1) => Array.from({ length: Math.floor((b - a) / pas) + 1 }, (_, k) => a + k * pas);
  const col = (titre, html) => `<div class="col"><div class="discret">${titre}</div>${html}</div>`;
  const faite = derniereSerie(S);
  const suivante = () => `<div class="info">Prochaine série : ${e.nom}</div>
    <div class="colonnes">
      ${col("kg", roulette("r-poids", suite(PAS_POIDS, e.max, PAS_POIDS), donnees.poids[e.id] || PAS_POIDS))}
      ${col("reps", roulette("r-reps", suite(1, 30), repsCible(e)))}
      ${col("séries", roulette("r-series", suite(S.s + 1, Math.max(3, S.nb[e.id])), S.nb[e.id]))}
      ${col("type", roulette("r-type", [0, 1], typeSerie(e, S.s) === "echec" ? 1 : 0, "", ["Cible", "Échec"]))}
    </div>`;
  return `<div class="seance changer">${faite ? blocSerieFaite(faite) : ""}
    ${e ? suivante() : ""}
    <button class="btn" data-action="changer-ok">OK</button></div>`;
}
function appliquerChanger() {
  const S = seance();
  if (S.i >= S.ids.length) { S.changer = false; return; }
  const e = exoCourant();
  const nb = lireRoulette("r-series");
  donnees.poids[e.id] = lireRoulette("r-poids");
  const etat = donnees.etat[e.id] = { ...etatDe(e), objectif: lireRoulette("r-reps") };
  if (nb !== S.nb[e.id]) {
    etat.series = Math.min(3, nb);
    S.nbPrevu = S.nbPrevu || { ...S.nb };
    S.nbPrevu[e.id] = S.nb[e.id] = nb;
  }
  S.types = S.types || {};
  const types = Array.from({ length: nb }, (_, k) => typeSerie(e, k));
  types[S.s] = lireRoulette("r-type") ? "echec" : "cible";
  S.types[e.id] = types;
  S.changer = false;
}

function ecranSeance() {
  const S = seance();
  if (!S) return ecranAccueil();
  if (S.phase === "bilan") return ecranBilan(S);

  if (S.changer) return ecranChanger(S, S.i < S.ids.length ? exoCourant() : null);

  // Fin de la liste : écran de fin (bonus possible)
  if (S.i >= S.ids.length) {
    const aBonus = S.ids.some((id) => S.res[id].length);
    return `<div class="seance"><div class="titre">Dernier exo terminé</div>
      <p class="info">Il n'y a plus d'exo. Tu peux faire une série bonus (facultative) ou terminer.</p>
      ${boutonsRessenti((derniereSerie(S) || {}).serie)}
      ${aBonus ? '<button class="btn secondaire" data-action="bonus">Série bonus sur le dernier exo</button>' : ""}
      <div style="height:12px"></div>
      <button class="btn" data-action="fini-seance">Terminer la séance</button>
      ${aBonus ? '<button class="lien" data-action="changer">Changer</button>' : ""}</div>`;
  }

  const e = exoCourant();

  if (S.phase === "echauffement") {
    return `<div class="seance"><div class="titre">Échauffement</div>
      <div class="info">3 à 4 minutes, à ton rythme, sans charge</div>
      <div class="chrono discretchrono" id="chrono">${fmt(sec(S.t0))}</div>
      <ul class="echauffement">${ECHAUFFEMENTS[S.bloc].map((l) => `<li>${l}</li>`).join("")}</ul>
      <button class="btn" data-action="echauffe">C'est bon</button>
      <button class="lien" data-action="passer-echauffement">Passer</button></div>`;
  }
  // Série légère du premier exo : rien n'est enregistré, elle ne compte nulle part
  if (S.phase === "legere") {
    return `<div class="seance avant"><div class="info">Échauffement avec poids léger (ne compte pas)</div>
      <div class="titre">${e.nom}</div>
      <div class="anim">${visuel(e)}</div>
      <div class="gros">${REGLAGES.repsSerieLegere} reps</div>
      <div class="charge">avec ${poidsLeger(e)} kg${e.unilateral ? ", de chaque côté" : ""}</div>
      <button class="btn" data-action="legere-faite">C'est bon, j'ai fini</button></div>`;
  }
  const nb = S.nb[e.id];
  const t = typeSerie(e, S.s);
  const entete = `<div class="info">Exo ${S.i + 1}/${S.ids.length} · Série ${S.s + 1}/${nb}</div>
    <div class="titre">${e.nom}</div>`;
  // Animation de l'exo
  const anim = `<div class="anim">${visuel(e)}</div>`;
  const kg = donnees.poids[e.id] || PAS_POIDS;
  const repsTexte = t === "cible" ? `${repsCible(e)} reps` : "À l'échec";
  // La ligne qu'on lit à bout de bras : reps, numéro de série, poids
  const cible = (poids) => `<div class="cible"><b>${repsTexte}</b> · série ${S.s + 1}/${nb}${poids ? ` · ${kg} kg` : ""}</div>`;

  if (S.phase === "avant") {
    const premiere = S.s === 0, reste = resteRepos(S);
    // Poids connu : l'appli l'annonce. Seule la toute 1re fois, tu donnes ton poids de départ.
    const centre = !donnees.poids[e.id] && premiere
      ? `${cible(false)}<div class="info">Première fois sur cet exo : ton poids de départ ?</div>
         <div class="poidsgrand"><button data-action="moins" data-id="${e.id}">−</button><span id="pw">${kg} kg</span><button data-action="plus" data-id="${e.id}">+</button></div>`
      : cible(true);
    const bouton = (n, texte) => `<button class="btn secondaire${n < 0 ? " retirer" : ""}" data-action="plus-repos" data-n="${n}">${texte}</button>`;
    const repos = reste === null ? "" : `<div class="pause">
        <div class="pause-titre" id="msg">Repos</div>
        <div class="pause-chrono" id="chrono">${fmt(Math.max(0, Math.ceil(reste)))}</div>
        <div class="quatre">${bouton(-30, "−30 s")}${bouton(-10, "−10 s")}${bouton(10, "+10 s")}${bouton(30, "+30 s")}</div>
        ${boutonsRessenti(derniereSerie(S).serie)}
      </div>`;
    const banc = CONSEILS[e.id].banc ? `<div class="banc">Banc : ${CONSEILS[e.id].banc}</div>` : "";
    return `<div class="seance avant${reste === null ? "" : " attente"}">
      <div class="titre">${e.nom}</div>
      <div class="ouj"><b>${premiere ? "1re série" : `${S.s + 1}e série de cet exo`}</b> <span>· exo ${S.i + 1}/${S.ids.length}</span></div>
      ${repos}
      ${anim}
      ${centre}
      <button class="btn" data-action="go">C'est bon, on y va</button>
      ${banc}
      ${consigne(e, S)}
      ${conseilSerie(e, S) ? `<div class="consigne">${conseilSerie(e, S)}</div>` : ""}
      ${technique(e)}
      <div class="liens"><button class="lien" data-action="changer">Changer</button>
      ${premiere ? '<button class="lien" data-action="sauter-exo">Sauter l\'exo</button>' : ""}</div>
      </div>`;
  }

  if (S.phase === "compte") {
    return `<div class="seance">${entete}<div class="compte" id="compte">3</div></div>`;
  }

  // Pendant la série : nom, chrono, animation, objectif, bouton, une ligne de conseil
  if (S.phase === "serie") {
    return `<div class="seance serie"><div class="titre">${e.nom}</div>
      <div class="chrono" id="chrono">${fmt(sec(S.t0))}</div>
      ${anim}
      ${cible(true)}${e.unilateral ? '<div class="info">de chaque côté</div>' : ""}
      <button class="btn" data-action="fini">C'est bon, j'ai fini</button>
      ${ligneConseil(e, S)}</div>`;
  }

  if (S.phase === "fin") {
    // Seulement après une série à l'échec : on compte les reps (les deux côtés pour un exo à un seul côté)
    const vals = Array.from({ length: 41 }, (_, k) => k);
    const col = (titre, id) => `<div class="col"><div class="discret">${titre}</div>${roulette(id, vals, repsCible(e), "")}</div>`;
    return `<div class="seance">${entete}
      <div class="consigne">Combien de reps ?</div>
      ${e.unilateral ? `<div class="colonnes deux">${col("Gauche", "roul-g")}${col("Droite", "roul-d")}</div>` : roulette("roul-reps", vals, repsCible(e), "reps")}
      <button class="btn" data-action="valider">Valider</button></div>`;
  }

  return "";
}

function ecranBilan(S) {
  const lignes = S.ids.filter((id) => S.res[id].length).map((id) => {
    const e = exoParId(id), r = S.res[id];
    return `<div class="exo"><div class="infos"><div class="nom">${e.nom}</div>
      <div class="detail">${[...new Set(r.map((x) => x.poids))].join(" → ")} kg · ${r.map((x) => x.gauche === undefined ? x.reps : `${x.gauche}/${x.droite}`).join(" · ")} reps${e.unilateral ? " (gauche/droite)" : ""}</div>
      ${S.prochaine && S.prochaine[id] ? `<div class="detail">Prochaine fois : ${S.prochaine[id]}</div>` : ""}</div></div>`;
  }).join("") || '<p class="discret">Aucune série faite.</p>';
  const nbSeries = S.ids.reduce((n, id) => n + S.res[id].length, 0);
  const rappel = donnees.seancesDepuisExport >= REGLAGES.seancesAvantRappelExport && !S.rappelReporte
    ? `<div class="bandeau rappel">Pense à sauvegarder
        <div class="rangee"><button class="btn" data-action="exporter">Exporter</button>
        <button class="btn secondaire" data-action="plus-tard">Plus tard</button></div></div>` : "";
  return `<div class="bilan"><h1>Séance terminée</h1>
    <div class="discret">${nbSeries} séries · ${fmt(sec(S.debut))} depuis le début</div>
    ${S.alerte ? '<p class="technique">Séance plus légère la prochaine fois ?</p>' : ""}
    ${rappel}
    <h2>Résumé</h2><div class="liste">${lignes}</div>
    <div class="bas"><button class="btn" data-action="fermer-bilan">Retour à l'accueil</button></div></div>`;
}

// ---------- Poids de corps ----------
// Moyenne des pesées des 14 jours qui finissent à la date donnée
function moyenne14j(date) {
  const l = donnees.pesees.filter((p) => p.date <= date && p.date > date - 14 * 86400000);
  return l.length ? l.reduce((a, p) => a + p.kg, 0) / l.length : null;
}
const nombre = (x) => x.toFixed(1).replace(".", ",");
const jour = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

function courbePoids(points) {
  if (points.length < 2) return '<p class="discret">La courbe apparaît à partir de 2 pesées.</p>';
  const L = 340, H = 180, m = { g: 36, d: 12, h: 12, b: 24 };
  const ys = points.flatMap((p) => [p.kg, p.moy]);
  const min = Math.floor(Math.min(...ys) - 0.5), max = Math.ceil(Math.max(...ys) + 0.5);
  const t0 = points[0].date, t1 = points[points.length - 1].date;
  const x = (d) => m.g + ((d - t0) / (t1 - t0 || 1)) * (L - m.g - m.d);
  const y = (v) => m.h + ((max - v) / (max - min)) * (H - m.h - m.b);
  const grille = [min, (min + max) / 2, max].map((v) =>
    `<line x1="${m.g}" x2="${L - m.d}" y1="${y(v)}" y2="${y(v)}" class="grille"/><text x="${m.g - 6}" y="${y(v) + 4}" text-anchor="end">${nombre(v)}</text>`).join("");
  return `<svg class="courbe" viewBox="0 0 ${L} ${H}" role="img" aria-label="Courbe du poids de corps">${grille}
    <polyline class="moy" points="${points.map((p) => `${x(p.date)},${y(p.moy)}`).join(" ")}"/>
    ${points.map((p) => `<circle class="pt" cx="${x(p.date)}" cy="${y(p.kg)}" r="4"><title>${jour(p.date)} : ${nombre(p.kg)} kg</title></circle>`).join("")}
    <text x="${m.g}" y="${H - 6}">${jour(t0)}</text><text x="${L - m.d}" y="${H - 6}" text-anchor="end">${jour(t1)}</text></svg>
    <div class="discret">Points : pesées · Ligne bleue : moyenne sur 2 semaines</div>`;
}

function ecranPoids() {
  const liste = donnees.pesees;
  const dernier = liste.length ? liste[liste.length - 1] : null;
  const depart = dernier ? dernier.kg : 62;
  let stats = "";
  if (dernier) {
    const moy = moyenne14j(dernier.date), avant = moyenne14j(dernier.date - 14 * 86400000);
    const ecart = avant === null ? "" : ` (${moy >= avant ? "+" : "−"}${nombre(Math.abs(moy - avant))} kg en 2 semaines)`;
    stats = `<div class="gros">${nombre(moy)} <small>kg de moyenne${ecart}</small></div>`;
  }
  const points = liste.map((p) => ({ ...p, moy: moyenne14j(p.date) }));
  const lignes = liste.slice(-8).reverse().map((p) => `<tr><td>${jour(p.date)}</td><td>${nombre(p.kg)} kg</td></tr>`).join("");
  const suite = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
  return `<button class="retour" data-action="accueil">‹ Accueil</button><div class="seance"><h1>Mon poids</h1>
    ${stats}${courbePoids(points)}
    <div class="colonnes deux">
      <div class="col">${roulette("r-kg", suite(40, 120), Math.floor(depart))}</div>
      <div class="col">${roulette("r-dec", suite(0, 9), Math.round(depart * 10) % 10, "", suite(0, 9).map((d) => "," + d))}</div>
    </div>
    <button class="btn" data-action="peser">Enregistrer</button>
    <table class="pesees">${lignes}</table></div>`;
}

function enregistrerPesee() {
  const kg = lireRoulette("r-kg") + lireRoulette("r-dec") / 10;
  const aujourdhui = new Date().toDateString();
  donnees.pesees = donnees.pesees.filter((p) => new Date(p.date).toDateString() !== aujourdhui); // 1 par jour
  donnees.pesees.push({ date: Date.now(), kg });
  sauver();
}

// ---------- 7. Navigation : l'adresse (#...) décide de l'écran ----------
// Transitions : le vrai écran est dessiné tout de suite (on peut l'appuyer, les chronos tournent).
// Par-dessus glissent des copies muettes, qui ne reçoivent aucun appui et disparaissent en 0,3 s.
// Plus profond = arrive de la droite ; retour = repart à droite ; dans la séance = fondu.
let vu = null;
function afficher() {
  const S = seance(), page = location.hash.slice(1).split("/")[0];
  const cle = location.hash.slice(1) + (page === "seance" && S ? [S.phase, S.i, S.s, !!S.changer].join() : "");
  const niveau = !page ? 0 : page === "seance" ? (S && S.changer ? 4 : 3) : page === "bloc" ? 2 : 1;
  const avant = vu; vu = { cle, niveau };
  if (!avant || avant.cle === cle) return dessiner(); // premier écran, ou même écran redessiné
  document.querySelectorAll(".voile").forEach((v) => v.remove());
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sens = calme || niveau === avant.niveau ? "fondu" : niveau > avant.niveau ? "avance" : "recule";
  const ancien = copier();
  dessiner();
  voiler(ancien, sens);
  if (sens === "avance") voiler(copier(), "entre");
}
// Photo de l'écran affiché : sa copie, sa couleur de fond, sa position de défilement et celle des roulettes
function copier() {
  const copie = $app.cloneNode(true);
  copie.style.marginTop = `${-window.scrollY}px`;
  return { copie, fond: getComputedStyle(document.body).backgroundColor,
    crans: [...$app.querySelectorAll(".roulette")].map((r) => r.scrollTop) };
}
function voiler({ copie, fond, crans }, classe) {
  const v = document.createElement("div");
  v.className = `voile ${classe}`;
  v.inert = true;
  v.style.background = fond;
  v.append(copie);
  document.body.append(v);
  copie.querySelectorAll(".roulette").forEach((r, i) => { r.scrollTop = crans[i]; });
  setTimeout(() => v.remove(), 300);
}
function dessiner() {
  const [page, param] = location.hash.slice(1).split("/");
  let html;
  document.documentElement.classList.remove("repos-fini");
  document.documentElement.dataset.bloc = page === "bloc" ? param : page === "seance" && seance() ? seance().bloc : ""; // couleur du bloc
  if (page === "bloc" && (BLOCS[param] || param === "perso")) html = ecranBloc(param);
  else if (page === "choix") html = ecranChoix();
  else if (page === "seance") html = ecranSeance();
  else if (page === "donnees") html = ecranDonnees();
  else if (page === "poids") html = ecranPoids();
  else html = ecranAccueil();
  // Pendant la séance, un bouton discret tout en bas pour l'arrêter à n'importe quel moment
  const S = seance();
  if (page === "seance" && S && S.phase !== "bilan" && S.phase !== "serie") html += '<button class="arreter" data-action="terminer">Arrêter la séance</button>';
  $app.innerHTML = html;
  monterAnimations();
  initRoulettes();
  tic();
}
const aller = (route) => { if (location.hash === "#" + route) afficher(); else location.hash = route; };
window.addEventListener("hashchange", () => { sautes = new Set(); afficher(); });

// Mise à jour d'un écran sans tout redessiner : les chronos
function tic() {
  const S = seance();
  if (!S || location.hash !== "#seance" || S.changer) return;
  const e = S.i < S.ids.length ? exoCourant() : null;
  const T = (id, txt) => { const n = document.getElementById(id); if (n && n.textContent !== txt) n.textContent = txt; };

  if (S.phase === "echauffement") T("chrono", fmt(sec(S.t0)));
  else if (S.phase === "avant") {
    const reste = resteRepos(S);
    if (reste === null) return;
    const fini = reposFini(reste);
    // les 3 dernières secondes : 3, 2, 1 en grand
    T("chrono", fini ? "+" + fmt(-reste) : reste <= 3 ? String(Math.ceil(reste)) : fmt(Math.ceil(reste)));
    T("msg", fini ? "Repos terminé" : "Repos");
    document.documentElement.classList.toggle("repos-fini", fini);
  }
  else if (S.phase === "compte") {
    const ms = Date.now() - S.t0;
    if (ms >= 3000) { S.phase = "serie"; S.t0 = Date.now(); sauver(); afficher(); return; }
    T("compte", String(3 - Math.floor(ms / 1000)));
  }
  else if (S.phase === "serie") T("chrono", fmt(sec(S.t0)));
}
setInterval(tic, 200);

// ---------- 8. Les clics : un seul écouteur pour tous les boutons ----------
$app.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-action]");
  if (!el) return;
  const { action, bloc, id, n, r } = el.dataset;
  const S = seance();
  let redessiner = false;

  switch (action) {
    case "accueil": aller(""); return;
    case "bloc": aller("bloc/" + bloc); return;
    case "choix": aller("choix"); return;
    case "donnees": aller("donnees"); return;
    case "exporter": exporter(); return;
    case "plus-tard": S.rappelReporte = true; redessiner = true; break;
    case "maj": majDemandee = true; majPrete.postMessage("activer"); return;
    case "mon-poids": aller("poids"); return;
    case "peser": enregistrerPesee(); afficher(); return;
    case "changer": S.changer = true; redessiner = true; break;
    case "changer-ok": appliquerChanger(); redessiner = true; break;
    case "perso": aller("bloc/perso"); return;
    case "sauter": sautes.has(id) ? sautes.delete(id) : sautes.add(id); redessiner = true; break;
    case "demarrer": {
      const ids = listeBloc(bloc).filter((e) => !sautes.has(e.id)).map((e) => e.id);
      if (donnees.seance && donnees.seance.phase !== "bilan" && !confirm("Une séance est déjà en cours. La remplacer ?")) return;
      lancerSeance(ids, bloc); return;
    }
    case "reprendre": garderEcranAllume(); aller("seance"); return;
    // Depuis l'accueil : arrête la séance, garde les séries faites, sans passer par le résumé
    case "arreter-accueil":
      if (confirm("Arrêter la séance ? Les séries déjà faites sont enregistrées.")) { terminerSeance(); donnees.seance = null; sauver(); afficher(); }
      return;
    case "abandonner":
      if (confirm("Abandonner la séance en cours ? Les séries faites seront perdues.")) { donnees.seance = null; sauver(); relacherEcran(); afficher(); }
      return;

    // Réglage du poids avant l'exo : on ne redessine pas tout, juste le chiffre
    case "plus": case "moins": {
      const e = exoParId(id), actuel = donnees.poids[id] || PAS_POIDS;
      const nouveau = action === "plus" ? Math.min(e.max, actuel + PAS_POIDS) : Math.max(PAS_POIDS, actuel - PAS_POIDS);
      donnees.poids[id] = nouveau; sauver();
      document.getElementById("pw").textContent = nouveau + " kg";
      return;
    }

    case "conseil": appuiConseil(el); return;
    case "echauffe": S.phase = "legere"; redessiner = true; break;
    case "passer-echauffement": case "legere-faite": S.phase = "avant"; S.t0 = Date.now(); redessiner = true; break;

    case "go": {
      const e = exoCourant(), reste = resteRepos(S);
      if (reste !== null && !reposFini(reste)) return; // le repos ne se saute pas
      donnees.poids[e.id] = donnees.poids[e.id] || PAS_POIDS;
      const dernier = S.res[e.id][S.res[e.id].length - 1];
      if (dernier) { // entre deux séries du même exo : repos prévu et repos réel (avec le dépassement)
        dernier.reposPrevu = Math.round(e.repos + S.ajout);
        dernier.reposReel = Math.round(sec(S.t0));
      } else if (S.i > 0) S.trans[e.id] = Math.round(sec(S.t0)); // temps de changement mesuré
      S.phase = "compte"; S.t0 = Date.now(); redessiner = true; break;
    }
    case "fini": {
      const e = exoCourant(), n = repsCible(e);
      S.duree = Math.round(sec(S.t0));
      // Série avec un objectif : notée "Bien" tout de suite, corrigeable avec "Changer". À l'échec : il faut compter.
      if (typeSerie(e, S.s) === "cible") validerSerie(n, "bien", e.unilateral ? { gauche: n, droite: n } : null);
      else { S.phase = "fin"; S.t0 = Date.now(); }
      redessiner = true; break;
    }
    case "valider": {
      if (!exoCourant().unilateral) validerSerie(lireRoulette("roul-reps"));
      else {
        const gauche = lireRoulette("roul-g"), droite = lireRoulette("roul-d");
        validerSerie(Math.min(gauche, droite), null, { gauche, droite });
      }
      redessiner = true; break;
    }
    // Corrections de la série faite : on ne redessine pas, pour garder la position des roulettes
    case "ressenti":
      derniereSerie(S).serie.ressenti = r; sauver();
      el.parentNode.querySelectorAll(".btn").forEach((b) => b.classList.toggle("secondaire", b !== el));
      return;
    case "reps": {
      const { serie } = derniereSerie(S), cle = el.dataset.cote;
      serie[cle] = Math.max(0, Math.min(40, serie[cle] + Number(n)));
      if (cle !== "reps") serie.reps = Math.min(serie.gauche, serie.droite);
      sauver();
      el.parentNode.querySelector("b").textContent = serie[cle];
      return;
    }
    case "plus-repos": ajusterRepos(S, Number(n)); sauver(); tic(); return;
    case "sauter-exo": {
      const t0 = S.t0;
      exoSuivant();
      if (derniereSerie(S)) S.t0 = t0; // sauter un exo ne relance pas le repos en cours
      redessiner = true; break;
    }
    case "bonus": serieBonus(); redessiner = true; break;
    case "terminer":
      if (confirm("Arrêter la séance ? Les séries déjà faites sont enregistrées.")) { terminerSeance(); redessiner = true; } else return;
      break;
    case "fini-seance": terminerSeance(); redessiner = true; break;
    case "fermer-bilan": donnees.seance = null; sauver(); aller(""); return;
  }
  if (S || redessiner) sauver();
  if (redessiner) {
    const y = window.scrollY; afficher(); window.scrollTo(0, redessiner && action === "sauter" ? y : 0);
  }
});

// La case à cocher envoie "change", pas "click" : on l'écoute à part
$app.addEventListener("change", (ev) => {
  const el = ev.target;
  if (el.id === "fichier") { if (el.files[0]) importer(el.files[0]); el.value = ""; return; }
  if (el.dataset.action !== "cocher") return;
  const id = el.dataset.id;
  donnees.perso = donnees.perso.filter((x) => x !== id);
  if (el.checked) donnees.perso.push(id);
  sauver();
  const y = window.scrollY; afficher(); window.scrollTo(0, y);
});

// Une séance commencée avec l'ancienne version, restée sur l'écran de repos : le repos continue sur la page « Avant »
if (donnees.seance && donnees.seance.phase === "repos") { donnees.seance.phase = "avant"; sauver(); }

// Une séance restée sur l'ancien écran « Change de côté » reprend pendant la série
if (donnees.seance && donnees.seance.phase === "change") { donnees.seance.phase = "serie"; sauver(); }

// Si on rouvre l'appli au milieu d'une séance, on la garde allumée
if (donnees.seance && donnees.seance.phase !== "bilan" && location.hash === "#seance") garderEcranAllume();
afficher();

// ---------- 9. Protection des données ----------
// On demande à l'iPhone de ne pas effacer les données de lui-même. S'il refuse, l'appli marche pareil.
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// ---------- 10. Service worker (mode hors ligne + mises à jour) ----------
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then((reg) => {
    // Une nouvelle version est prête quand elle "attend" alors qu'une ancienne tourne déjà
    const verifier = () => {
      if (!reg.waiting || !navigator.serviceWorker.controller) return;
      majPrete = reg.waiting;
      if (!location.hash.slice(1)) afficher(); // on ne redessine que l'accueil
    };
    const suivre = (nouveau) => nouveau && nouveau.addEventListener("statechange", verifier);
    verifier();
    suivre(reg.installing);
    reg.addEventListener("updatefound", () => suivre(reg.installing));
    // En revenant sur l'appli, on regarde s'il y a du neuf
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") reg.update().catch(() => {});
    });
  });
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (majDemandee) location.reload(); });
}
