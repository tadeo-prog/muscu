// ============================================================
// rig.js — LE moteur du personnage. Un seul "squelette" articulé pour tous les exercices.
//
// Chaque pièce (bras, cuisse...) est dessinée une seule fois, à la verticale, à partir de son
// articulation (le point 0,0). On la place ensuite en la déplaçant et en la tournant.
// Chaque muscle est une forme qui porte un nom : pour le mettre en rouge, on donne juste son nom.
//
// Angles : 0 = vers le bas, 90 = vers la droite, 180 = vers le haut.
// ============================================================
const RIG = (() => {
  // Longueurs des os (cadre 400 x 400, sol à y = 372, personnage de 270 de haut ≈ 7,5 têtes)
  const L = { bras: 52, avantBras: 46, cuisse: 66, tibia: 64, bassin: 22, buste: 56, cou: 10 };
  const SOL = 372;

  // ---------- 1. Outils de dessin ----------
  // Courbe lisse fermée passant par les points (spline de Catmull-Rom)
  function segments(p, effile = false) {
    const n = p.length;
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    const haut = Math.min(...ys), bas = Math.max(...ys);
    const long = effile && bas - haut > 1.6 * (Math.max(...xs) - Math.min(...xs));
    // force du lissage à chaque point : presque nulle aux deux pointes d'un muscle allongé
    const k = (q) => (long && (q[1] === haut || q[1] === bas) ? 0.02 : 1 / 6);
    return p.map((a, i) => {
      const p0 = p[(i - 1 + n) % n], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
      return `C ${a[0] + (p2[0] - p0[0]) * k(a)} ${a[1] + (p2[1] - p0[1]) * k(a)} ${p2[0] - (p3[0] - a[0]) * k(p2)} ${p2[1] - (p3[1] - a[1]) * k(p2)} ${p2[0]} ${p2[1]}`;
    });
  }
  const contour = (p) => `M ${p[0]} ${segments(p).join(" ")} Z`;

  // Un muscle = la forme de base + une facette claire + une facette sombre (le volume)
  function muscle(nom, pts, rouges, secondaires) {
    const seg = segments(pts, true), n = pts.length;
    const c = [pts.reduce((s, q) => s + q[0], 0) / n, pts.reduce((s, q) => s + q[1], 0) / n];
    const facette = (debut, nb) => {
      const d = Math.floor(debut * n), k = Math.max(2, Math.round(nb * n));
      let chemin = `M ${c} L ${pts[d % n]}`;
      for (let i = 0; i < k; i++) chemin += " " + seg[(d + i) % n];
      return chemin + " Z";
    };
    const etat = rouges.includes(nom) ? " rouge" : secondaires.includes(nom) ? " second" : "";
    return `<g class="mu${etat}" data-m="${nom}"><path class="b" d="M ${pts[0]} ${seg.join(" ")} Z"/>` +
      `<path class="c" d="${facette(0.62, 0.3)}"/><path class="f" d="${facette(0.18, 0.3)}"/></g>`;
  }
  const miroir = (p) => p.map(([x, y]) => [-x, y]).reverse();
  const symetrie = (demi) => [...demi, ...miroir(demi).filter(([x]) => x !== 0)];

  // ---------- 2. Les pièces, vue par vue ----------
  // s = silhouette (fond sombre), m = liste des muscles [nom, points], sym = répété en miroir (gauche/droite)

  const TETE_FACE = [[0, -37], [10, -34], [13, -22], [11, -9], [5, -1], [-5, -1], [-11, -9], [-13, -22], [-10, -34]];
  const COU_FACE = [[-7, -15], [7, -15], [9, 3], [0, 6], [-9, 3]];
  const BUSTE_FACE = symetrie([[0, -71], [9, -69], [22, -63], [32, -59], [34, -50], [29, -38], [27, -25], [22, -10], [22, 3], [0, 8]]);
  const BASSIN_FACE = symetrie([[0, -21], [22, -20], [27, -4], [25, 9], [12, 11], [0, 9]]);
  const BRAS_FACE = [[0, -12], [12, -8], [16, 7], [11, 26], [8, 44], [6, 54], [0, 58], [-6, 54], [-8, 40], [-10, 20], [-10, 2], [-7, -6]];
  const AVB_FACE = [[0, -6], [8, -2], [9, 12], [6, 30], [4, 46], [0, 49], [-4, 46], [-6, 30], [-9, 12], [-7, -2]];
  const MAIN = [[-4, -1], [4, -1], [7, 6], [10, 13], [7, 14], [5, 11], [5, 19], [1, 21], [-4, 19], [-6, 9]];
  const DOIGTS = '<path class="doigts" d="M -2 12 L -2.5 19 M 1.5 12 L 1.5 20"/>';
  const CUISSE_FACE = [[0, -12], [13, -6], [15, 12], [12, 40], [8, 62], [6, 69], [0, 72], [-5, 69], [-8, 60], [-11, 40], [-15, 16], [-13, -5]];
  const TIBIA_FACE = [[0, -7], [8, -3], [11, 14], [8, 36], [5, 62], [0, 67], [-5, 62], [-7, 36], [-10, 14], [-8, -3]];
  const PIED_FACE = [[-5, -3], [5, -3], [8, 4], [12, 9], [9, 11], [-6, 11], [-7, 5]];

  const FACE = {
    tete: { s: TETE_FACE, m: [["tete", TETE_FACE]] },
    cou: { s: COU_FACE, m: [["cou", [[-6, -14], [-1, -12], [-2, 3], [-7, 1]]], ["cou", [[6, -14], [1, -12], [2, 3], [7, 1]]]] },
    buste: { s: BUSTE_FACE, sym: true, m: [
      ["trapezes", [[7, -71], [12, -68], [25, -62], [13, -61], [6, -63]]],
      ["pecs-haut", [[1.5, -60], [14, -63], [27, -60], [32, -52], [21, -51], [1.5, -52]]],
      ["pecs", [[1.5, -50], [21, -49], [32, -50], [30, -42], [25, -35], [13, -33], [3, -37]]],
      ["dorsaux", [[31, -38], [27, -26], [22, -14], [23, -28], [26, -36]]],
      ["abdos", [[1.5, -32], [10, -31], [11, -23], [1.5, -23]]],
      ["abdos", [[1.5, -21], [11, -22], [11, -13], [1.5, -12]]],
      ["abdos", [[1.5, -10], [11, -11], [10, 3], [1.5, 5]]],
      ["obliques", [[13, -33], [23, -33], [20, -16], [21, 1], [13, 4], [13, -16]]],
    ] },
    bassin: { s: BASSIN_FACE, sym: true, m: [
      ["abdos", [[1.5, -19], [12, -19], [10, -6], [5, 4], [1.5, 7]]],
      ["hanche", [[14, -19], [22, -18], [26, -5], [23, 7], [14, 9], [9, 6], [13, -5]]],
    ] },
    bras: { s: BRAS_FACE, m: [
      ["deltoide-av", [[-10, -4], [-2, -10], [1, 2], [1, 22], [-6, 14], [-10, 4]]],
      ["deltoide-lat", [[0, -11], [11, -7], [15, 6], [10, 20], [3, 27], [2, 7]]],
      ["biceps", [[-7, 15], [-1, 21], [4, 30], [3, 44], [-2, 50], [-7, 40], [-9, 25]]],
      ["triceps", [[7, 22], [11, 20], [9, 36], [6, 47], [5, 34]]],
    ] },
    avantBras: { s: AVB_FACE, m: [
      ["avant-bras", [[-7, 0], [-1, -3], [0, 18], [-2, 40], [-5, 26], [-8, 11]]],
      ["avant-bras", [[1, -3], [7, 0], [8, 13], [4, 32], [1, 40], [1.5, 18]]],
    ] },
    main: { s: MAIN, m: [["main", MAIN]] },
    cuisse: { s: CUISSE_FACE, m: [
      ["quadriceps", [[4, -3], [13, 3], [14, 22], [10, 48], [5, 58], [4, 30]]],
      ["quadriceps", [[-3, -6], [3, -3], [3, 32], [1, 54], [-3, 32]]],
      ["quadriceps", [[-5, 40], [0, 48], [1, 62], [-3, 67], [-8, 57]]],
      ["adducteurs", [[-14, 2], [-3, -3], [2, 22], [-1, 52], [-10, 40], [-15, 18]]],
    ] },
    tibia: { s: TIBIA_FACE, m: [
      ["genou", [[-5, -4], [0, -6], [5, -4], [4, 4], [0, 7], [-4, 4]]],
      ["mollets", [[-8, 7], [-4, 6], [-3, 22], [-4, 38], [-8, 24], [-9, 15]]],
      ["mollets", [[5, 6], [9, 13], [8, 30], [4, 42], [5, 22]]],
      ["tibial", [[-1, 9], [3, 10], [3, 40], [0, 56], [-2, 30]]],
    ] },
    pied: { s: PIED_FACE, m: [["pied", PIED_FACE]] },
  };

  // Vue de dos : mêmes silhouettes, muscles différents
  const DOS = {
    ...FACE,
    cou: { s: COU_FACE, m: [["cou", [[-6, -14], [6, -14], [7, 1], [-7, 1]]]] },
    buste: { s: BUSTE_FACE, sym: true, m: [
      ["trapezes", [[0.8, -76], [7, -71], [24, -62], [13, -56], [5, -42], [0.8, -32]]],
      ["haut-dos", [[11, -53], [25, -59], [32, -53], [23, -46], [9, -44]]],
      ["dorsaux", [[7, -40], [22, -43], [32, -49], [29, -34], [22, -20], [11, -7], [5, -22]]],
      ["lombaires", [[1.5, -29], [5, -23], [9, -6], [8, 4], [1.5, 5]]],
      ["obliques", [[13, -7], [20, -17], [20, 2], [12, 4]]],
    ] },
    bassin: { s: BASSIN_FACE, sym: true, m: [
      ["fessiers", [[1, -13], [13, -18], [24, -8], [24, 6], [13, 11], [2, 8]]],
    ] },
    bras: { s: BRAS_FACE, m: [
      ["deltoide-arr", [[-8, -3], [0, -9], [5, -1], [2, 17], [-5, 13], [-9, 4]]],
      ["deltoide-lat", [[2, -9], [11, -5], [12, 8], [8, 20], [4, 14], [6, 0]]],
      ["triceps", [[-8, 17], [-1, 22], [1, 34], [-2, 47], [-6, 43], [-9, 28]]],
      ["triceps", [[2, 20], [8, 23], [7, 36], [2, 47], [2, 34]]],
    ] },
    cuisse: { s: CUISSE_FACE, m: [
      ["ischios", [[-8, 6], [-1, 4], [0, 34], [-3, 58], [-8, 46], [-10, 24]]],
      ["ischios", [[1.5, 4], [11, 7], [12, 28], [7, 54], [2, 38]]],
      ["adducteurs", [[-13, 2], [-10, 4], [-11, 26], [-13, 18]]],
    ] },
    tibia: { s: TIBIA_FACE, m: [
      ["mollets", [[-8, 1], [-1, 0], [-0.8, 24], [-4, 35], [-9, 20], [-10, 10]]],
      ["mollets", [[1, 0], [8, 1], [10, 13], [7, 27], [2, 34], [0.8, 20]]],
      ["tibial", [[-4, 40], [4, 40], [2, 60], [-2, 60]]],
    ] },
  };

  // Vue de profil : le personnage regarde vers la droite (+x = devant)
  const TETE_PROFIL = [[1, -38], [10, -34], [13, -24], [13, -16], [11, -7], [6, -1], [-2, -4], [-8, -11], [-12, -21], [-11, -31], [-6, -36]];
  const COU_PROFIL = [[-7, -15], [5, -13], [7, 2], [-1, 6], [-10, 1]];
  const BUSTE_PROFIL = [[-12, 6], [-13, -12], [-18, -34], [-18, -54], [-12, -66], [-3, -73], [7, -70], [16.6, -63], [23.1, -50], [22.5, -40], [15, -29], [11, -14], [13, 4], [0, 10]];
  const BASSIN_PROFIL = [[-12, -24], [11, -24], [13, -10], [11, 7], [0, 13], [-13, 11], [-20, -3], [-16, -17]];
  const BRAS_PROFIL = [[0, -10], [9, -5], [12, 10], [14, 28], [8, 50], [0, 57], [-6, 50], [-9, 28], [-10, 6], [-8, -5]];
  const AVB_PROFIL = [[0, -6], [7, -2], [8, 12], [5, 32], [3, 47], [0, 49], [-3, 47], [-5, 30], [-8, 12], [-7, -2]];
  const CUISSE_PROFIL = [[0, -11], [11, -5], [14, 14], [11, 40], [7, 62], [5, 70], [0, 72], [-5, 69], [-7, 58], [-11, 38], [-14, 14], [-12, -4]];
  const TIBIA_PROFIL = [[1, -7], [7, -3], [7, 10], [5, 36], [4, 62], [0, 67], [-4, 62], [-5, 46], [-13, 23], [-11, 4], [-6, -4]];
  const PIED_PROFIL = [[-6, -4], [4, -4], [10, 2], [22, 5], [24, 10], [12, 11], [-7, 11], [-9, 4]];

  const PROFIL = {
    tete: { s: TETE_PROFIL, m: [["tete", TETE_PROFIL]] },
    cou: { s: COU_PROFIL, m: [["cou", [[-2, -13], [4, -12], [6, 1], [1, 3]]], ["trapezes", [[-7, -14], [-3, -12], [-1, 2], [-9, 0]]]] },
    buste: { s: BUSTE_PROFIL, m: [
      ["trapezes", [[-9, -68], [-2, -72], [2, -65], [-7, -56], [-16, -53], [-14, -62]]],
      ["pecs-haut", [[3, -68], [15.3, -64], [21.1, -53], [6, -51]]],
      ["pecs", [[5, -49], [21.1, -50], [22.5, -43], [17.9, -35], [8, -35], [0, -44]]],
      ["haut-dos", [[-17, -51], [-8, -54], [-2, -50], [-16, -44]]],
      ["dorsaux", [[-17, -42], [-5, -48], [1, -40], [-2, -24], [-10, -12], [-13, -27], [-17, -35]]],
      ["obliques", [[2, -36], [10, -33], [6, -27], [5, -3], [0, 3], [-5, -12], [0, -28]]],
      ["abdos", [[8, -31], [13, -28], [11, -19], [7, -21]]],
      ["abdos", [[7, -18], [11, -16], [11, -7], [7, -9]]],
      ["abdos", [[7, -6], [11, -4], [12, 5], [7, 4]]],
      ["lombaires", [[-12, -16], [-7, -14], [-5, 3], [-11, 4]]],
    ] },
    bassin: { s: BASSIN_PROFIL, m: [
      ["fessiers", [[-12, -18], [-4, -19], [1, -8], [-1, 7], [-10, 10], [-18, -1], [-17, -11]]],
      ["hanche", [[0, -20], [10, -20], [11, -7], [5, 1], [1, -8]]],
    ] },
    bras: { s: BRAS_PROFIL, m: [
      ["deltoide-arr", [[-8, -4], [-4, -8], [-3, 6], [-5, 17], [-9, 6]]],
      ["deltoide-lat", [[-3, -8], [3, -9], [6, -3], [5, 9], [0, 23], [-3, 9]]],
      ["deltoide-av", [[5, -6], [9, -2], [10, 8], [6, 17], [6, 6]]],
      ["triceps", [[-8, 13], [0, 22], [3, 39], [-1, 53], [-7, 46], [-11, 27]]],
      ["biceps", [[-1, 11], [11, 15], [15, 29], [11, 44], [2, 53], [-3, 31]]],
    ] },
    avantBras: { s: AVB_PROFIL, m: [
      ["avant-bras", [[-6, 0], [0, -3], [1, 18], [-1, 40], [-4, 26], [-7, 11]]],
      ["avant-bras", [[2, -2], [6, 1], [7, 13], [4, 32], [1, 41], [2, 18]]],
    ] },
    main: { s: MAIN, m: [["main", MAIN]] },
    cuisse: { s: CUISSE_PROFIL, m: [
      ["quadriceps", [[1, -5], [11, -1], [13, 16], [10, 40], [6, 61], [1, 65], [0, 40], [3, 16]]],
      ["ischios", [[-12, 6], [-4, 5], [-2, 30], [-3, 60], [-8, 48], [-12, 24]]],
      ["adducteurs", [[-2, 6], [1, 14], [-0.5, 38], [-2, 24]]],
    ] },
    tibia: { s: TIBIA_PROFIL, m: [
      ["genou", [[1, -6], [6, -3], [6, 6], [2, 4]]],
      ["mollets", [[-8, 2], [0, 1], [3, 17], [-2, 41], [-8, 32], [-12, 16]]],
      ["tibial", [[2, 6], [6, 9], [4, 36], [2, 50], [0.5, 22]]],
    ] },
    pied: { s: PIED_PROFIL, m: [["pied", PIED_PROFIL]] },
  };

  const VUES = { profil: PROFIL, face: FACE, dos: DOS };

  // ---------- 3. Assemblage ----------
  const rad = (d) => (d * Math.PI) / 180;
  // Point à la distance "len" de o dans la direction "deg"
  const vers = (o, deg, len) => [o[0] + len * Math.sin(rad(deg)), o[1] + len * Math.cos(rad(deg))];

  function piece(def, rouges, secondaires) {
    let m = def.m.map(([nom, pts]) => muscle(nom, pts, rouges, secondaires)).join("");
    if (def.s === MAIN) m += DOIGTS;
    if (def.sym) m += def.m.map(([nom, pts]) => muscle(nom, miroir(pts), rouges, secondaires)).join("");
    return `<path class="peau" d="${contour(def.s)}"/>${m}`;
  }

  // Tourne le décalage (dx, dy) autour du point o (angle positif = penche vers la droite)
  const tour = (o, deg, dx, dy) => [o[0] + dx * Math.cos(rad(deg)) - dy * Math.sin(rad(deg)), o[1] + dx * Math.sin(rad(deg)) + dy * Math.cos(rad(deg))];

  // Où sont les articulations du tronc pour une pose donnée
  function ancres(vue, pose) {
    const profil = vue === "profil";
    const ep = pose.ep || { dx: 0, dy: 0 };          // épaules qui se serrent (dx) ou montent (dy)
    const hanche = [pose.x, pose.y];
    const taille = tour(hanche, pose.bassin, 0, -L.bassin);
    const epaules = profil ? [tour(taille, pose.buste, -1, -54), tour(taille, pose.buste, -1, -54)]
      : [tour(taille, pose.buste, 32 - ep.dx, -55 + ep.dy), tour(taille, pose.buste, -32 + ep.dx, -55 + ep.dy)];
    const hanches = profil ? [hanche, hanche] : [tour(hanche, pose.bassin, 14, 0), tour(hanche, pose.bassin, -14, 0)];
    const cou = tour(taille, pose.buste, profil ? 1 : 0, -L.buste - 12);
    return { hanche, taille, epaules, hanches, cou, tete: vers(cou, 180 - (pose.buste + pose.tete), L.cou) };
  }

  // pose = { x, y (bassin), bassin, buste, tete (inclinaisons), bras:[[bras, avantBras, main] x2], jambes:[[cuisse, tibia, pied] x2] }
  // En profil : [0] = côté caméra, [1] = côté du fond. En face/dos : [0] = droite de l'écran, [1] = gauche.
  // extra = { fond: derrière tout, milieu: entre le corps et le bras de devant, mains: [après bras 0, après bras 1] }
  const memo = new Map(); // chaque pièce n'est calculée qu'une fois
  const FINESSE = { bras: 0.82, avantBras: 0.86 }; // largeur des pièces du bras
  function dessiner(vue, pose, rouges = [], secondaires = [], extra = {}) {
    const V = VUES[vue], profil = vue === "profil";
    const { hanche, taille, epaules, hanches, cou, tete } = ancres(vue, pose);
    // "mollets@0" = rouge seulement du côté 0
    const duCote = (liste, i) => liste.filter((n) => !n.includes("@") || n.endsWith("@" + i)).map((n) => n.split("@")[0]);
    const P = (nom, [x, y], rot, i = null, echelle = 1) => {
      const r = duCote(rouges, i), s2 = duCote(secondaires, i);
      const cle = `${vue}/${nom}/${r}/${s2}`;
      if (!memo.has(cle)) memo.set(cle, piece(V[nom], r, s2));
      return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${FINESSE[nom] || 1} ${echelle})">${memo.get(cle)}</g>`;
    };

    // Un membre côté gauche de l'écran (face/dos) = le même dessin retourné : on corrige une seule pièce
    const enMiroir = (x, html) => `<g transform="translate(${x} 0) scale(-1 1) translate(${-x} 0)">${html}</g>`;
    // k = raccourci de perspective [haut, bas] : 1 = vu en entier ; négatif = le segment repart de l'autre côté
    const membre = (i, debut, angles, noms, longueurs, k = [1, 1], tenu = "") => {
      const [a, b, c] = angles;
      const milieu = vers(debut, a, longueurs[0] * k[0]), fin = vers(milieu, b, longueurs[1] * k[1]);
      const taille = (x) => Math.max(0.3, Math.abs(x)) * (x < 0 ? -1 : 1);
      return P(noms[0], debut, -a, i, taille(k[0])) + P(noms[1], milieu, -b, i, taille(k[1])) + tenu + P(noms[2], fin, -c, i);
    };
    const bras = (i) => membre(i, epaules[i], pose.bras[i], ["bras", "avantBras", "main"], [L.bras, L.avantBras],
      (pose.raccourci || [])[i], (extra.tenus || [])[i] || "");
    const jambe = (i) => membre(i, hanches[i], pose.jambes[i], ["cuisse", "tibia", "pied"], [L.cuisse, L.tibia], pose.courtes);
    const gauche = (html, x) => (profil ? html : enMiroir(x, html));
    const mains = extra.mains || ["", ""];

    const bassin = P("bassin", hanche, pose.bassin);
    let buste = P("buste", taille, pose.buste);
    const dy = pose.ep ? pose.ep.dy : 0;
    if (dy) {
      const monte = (pts) => pts.map(([x, y]) => (y < -50 ? [x, y + dy * Math.min(1, Math.max(0, (Math.abs(x) - 4) / 20))] : [x, y]));
      const def = { ...V.buste, s: monte(V.buste.s), m: V.buste.m.map(([n, pts]) => [n, monte(pts)]) };
      buste = `<g transform="translate(${taille[0]} ${taille[1]}) rotate(${pose.buste})">${piece(def, duCote(rouges, 0), duCote(secondaires, 0))}</g>`;
    }
    const haut = P("cou", cou, pose.buste) + P("tete", tete, pose.buste + pose.tete);
    const debut = (extra.sansSol ? "" : `<line class="sol" x1="30" y1="${SOL + 1}" x2="370" y2="${SOL + 1}"/>`) + (extra.fond || "");
    const milieu = extra.milieu || "";

    if (profil) {
      return debut + `<g class="fond">${bras(1)}${mains[1]}${jambe(1)}</g>` + jambe(0) + bassin + buste + haut + milieu +
        `<g class="devant">${bras(0)}</g>` + mains[0];
    }
    return debut + jambe(0) + gauche(jambe(1), hanches[1][0]) + bassin + buste + haut + milieu +
      (extra.contour ? `<g class="devant clair">${bras(0)}</g>` : bras(0)) + mains[0] +
      (extra.contour ? `<g class="devant clair">${gauche(bras(1), epaules[1][0])}</g>` : gauche(bras(1), epaules[1][0])) +
      mains[1] + (extra.devant || "");
  }

  // Pose debout immobile, pour chaque vue
  function debout(vue) {
    return vue === "profil"
      ? { x: 196, y: SOL - 10 - L.cuisse - L.tibia + 1, bassin: 0, buste: 0, tete: 0,
          bras: [[24, 50, 46], [-12, -2, 0]], jambes: [[2, -1, 0], [-5, -7, 0]] }
      : { x: 200, y: SOL - 10 - L.cuisse - L.tibia + 1, bassin: 0, buste: 0, tete: 0,
          bras: [[11, 8, 5], [11, 8, 5]], jambes: [[3, 1, 0], [3, 1, 0]] };
  }

  const svg = (contenu, titre = "") => `<svg viewBox="0 0 400 400" class="perso" role="img" aria-label="${titre}">${contenu}</svg>`;

  return { L, SOL, vers, tour, ancres, dessiner, debout, svg };
})();
