# SPEC — Appli de musculation (PWA pour iPhone)

> Spécification de référence. À relire à chaque session, avec PROMPT-MISE-A-JOUR.md (qui gagne en cas de contradiction).
> Ne pas redemander de valider le plan : il est décidé.

## 0. Qui je suis et comment Claude travaille avec moi

Débutant complet en code (zéro expérience). Windows, iPhone 16. Budget : 0 € (outils gratuits uniquement).

Règles de travail :
- Réponds en français. Termes techniques en anglais OK, mais expliquer chaque terme technique la première fois (terminal, Git, dépôt, commit, PWA, service worker, etc.) en une phrase simple.
- Plan décidé (V1, V2, V3, voir §9) : ne pas redemander de valider un plan global.
- Petites étapes testables, une chose à la fois. À la fin de chaque version : expliquer comment tester sur iPhone et attendre mon feu vert avant la suivante.
- Code écrit/modifié : expliquer en 2-3 lignes ce qu'il fait et pourquoi. Pas de pavé.
- Donner les commandes exactes (Windows) et ce que je dois voir si ça marche.
- En cas d'erreur : expliquer ce qu'elle veut dire avant de corriger.
- Prévenir avant toute action risquée ou irréversible (supprimer, écraser, installer).
- Me laisser écrire de temps en temps une petite partie moi-même, avec un indice.
- Si une demande est trop ambitieuse pour mon niveau : le dire et proposer plus simple.
- Direct, pas de politesse inutile.
- SPEC.md à la racine du projet.

## 1. Le projet

Appli de musculation à la maison, uniquement pour moi, ouverte depuis une icône sur l'écran d'accueil de l'iPhone. Visuellement très simple, mais avec un moteur de progression intelligent codé à l'avance (règles fixes, aucune vraie IA, aucun serveur, aucun compte, aucun internet nécessaire une fois installée).

### Choix techniques (décidés)
- PWA (Progressive Web App : site ajouté à l'écran d'accueil via Safari « Partager → Sur l'écran d'accueil », ouvert en plein écran).
- HTML + CSS + JavaScript simple, sans framework.
- Hébergement gratuit : GitHub Pages.
- Données sur l'iPhone (localStorage ou IndexedDB, le plus simple), bouton Exporter / Importer (JSON).
- Hors ligne : service worker + manifest. Icône d'app, apple-touch-icon, plein écran iOS.

### Contraintes iOS
- Chronomètres basés sur l'heure réelle (timestamps), jamais un simple compteur.
- Écran allumé pendant la séance (Wake Lock API, iOS 16.4+).
- Aucun son. Pas de vibration sur PWA iOS : signaux uniquement visuels (changement de couleur, 3-2-1).
- Thème sombre par défaut, suit le réglage iPhone (prefers-color-scheme). Style épuré, gros boutons, une main, mains moites.

## 2. Matériel
Un banc inclinable et 2 haltères. Chaque haltère = barre 2 kg + disques. Poids par main : 2, 4, 6, 8, 10 kg (pas de 2 kg uniquement, pas de ±1 kg).
Exos à un seul haltère (tous les disques sur une barre) : jusqu'à 18 kg, par pas de 2 kg.
Poids max réglables par exo dans l'appli. Le poids reste identique pendant toute une séance (aucun changement de charge automatique entre séries).

## 3. Les exercices (21) et les 3 blocs

Tout dans un seul fichier de config facile à modifier (ex. `exercices.js`), une ligne par exo, commentée. Champs : id, nom, bloc, muscle principal, type, nombre de séries, schéma de séries (§5), fourchette de reps, repos (s), poids max, flag « sécurité ».

Les valeurs ci-dessous sont des réglages de départ. Je dois pouvoir changer séries / reps / repos d'un exo (ou de tous) en une phrase à Claude Code ; l'appli s'adapte ensuite seule selon mes résultats (§5).

Fourchettes de reps par défaut :
- Exos normaux : 8-12.
- Petits muscles (élévation latérale, oiseau, tirage one arm, kickback triceps, haussements, mollets) : 15-20.

Repos par défaut : composés haut du corps 150 s · jambes composées 180 s · isolation 90 s.

Exos « sécurité » (squat, fente bulgare, squat sumo, soulevé roumain, rowing penché, développé militaire) : consigne « garde 2 reps en réserve », jamais d'échec total.

### Bloc A — Pecs · Biceps · Jambes arrière
| # | Exo | Muscle | Reps | Repos | Poids max |
|---|-----|--------|------|-------|-----------|
| 1 | Développé couché incliné | Pecs | 8-12 | 150 s | 10 |
| 2 | Développé couché à plat | Pecs | 8-12 | 150 s | 10 |
| 3 | Écarté (chest fly) | Pecs | 8-12 | 90 s | 10 |
| 4 | Curl biceps | Biceps | 8-12 | 90 s | 10 |
| 5 | Curl marteau | Biceps | 8-12 | 90 s | 10 |
| 6 | Soulevé de terre roumain (sécurité) | Ischios | 8-12 | 180 s | 10 |
| 7 | Mollets sur une jambe | Mollets | 15-20 | 90 s | 18 (un haltère) |

### Bloc B — Dos · Triceps · Squat
| # | Exo | Muscle | Reps | Repos | Poids max |
|---|-----|--------|------|-------|-----------|
| 8 | Rowing un bras « bûcheron » (banc à plat, genou + main sur le banc) | Dos | 8-12 | 150 s | 18 (un haltère) |
| 9 | Row ventre sur banc incliné, coudes écartés (haut du dos) | Dos / haut du dos | 8-12 | 150 s | 10 |
| 10 | Rowing buste penché, 2 haltères (sécurité) | Dos | 8-12 | 150 s | 10 |
| 11 | Pull-over haltère sur banc | Dos | 8-12 | 120 s | 18 (un haltère) |
| 12 | Kickback triceps | Triceps | 15-20 | 90 s | 10 |
| 13 | Extension triceps au-dessus de la tête (un bras) | Triceps | 8-12 | 90 s | 18 (un haltère) |
| 14 | Squat (sécurité) | Jambes (quadris/fessiers) | 8-12 | 180 s | 18 (goblet, un haltère) |

### Bloc C — Épaules · Jambes
| # | Exo | Muscle | Reps | Repos | Poids max |
|---|-----|--------|------|-------|-----------|
| 15 | Développé militaire (sécurité) | Épaules | 8-12 | 150 s | 10 |
| 16 | Élévation latérale | Épaules (côté) | 15-20 | 90 s | 10 |
| 17 | Oiseau : ventre sur banc très incliné, coudes qui montent sur les côtés | Épaules (arrière) | 15-20 | 90 s | 10 |
| 18 | Tirage one arm : derrière le banc incliné, main sur le haut, je tire le coude vers le haut en l'écartant | Épaules arrière / dos | 15-20 | 90 s | 18 (un haltère) |
| 19 | Haussements d'épaules | Trapèzes | 15-20 | 90 s | 10 |
| 20 | Fente bulgare (sécurité) | Jambes | 8-12 | 180 s | 10 |
| 21 | Squat sumo (sécurité) | Jambes | 8-12 | 180 s | 18 (un haltère) |

Chaque bloc ≈ 40-45 min avec 2 séries par exo par défaut.

## 4. Parcours dans l'appli

### Écran d'accueil
- 3 cartes : Bloc A, B, C (muscles + « fait il y a X jours »).
- Bouton « Je choisis mes exos » (séance composée à la main).
- Pas de planning, rappels, notifications, objectifs hebdo. Aucun bloc recommandé ou mis en avant.

### Présentation du bloc (avant de démarrer)
Liste des exos avec « 2 séries × 8-12 · 6 kg » + petit visuel (pose de départ du bonhomme §8 ; au début une icône simple). Je peux sauter un exo ou changer son poids. Gros bouton « Démarrer » en bas.

### Écran d'un exo (cœur de l'appli)
- Affiche : nom, visuel/animation, poids et reps visés, résultat de la dernière fois, type de la série à venir.
- Gros bouton « C'est bon, on y va » lance chaque série (y compris la 1re de chaque exo) → compte à rebours 3, 2, 1, c'est parti (sans bruit). Rien ne démarre seul.
- Pendant la série : chrono qui monte, visuel animé dessous, consigne selon le type :
  - cible → « Fais X reps, garde 1-2 reps en réserve » ;
  - échec → « Va à l'échec » (max, il reste 1-2 reps en plus, pas l'échec total).
- Bouton « C'est bon, j'ai fini » → écran de fin de série :
  - roulette des reps faites (préréglée sur l'objectif) ;
  - série cible : trois boutons de ressenti : Facile (3+ reps en réserve) · Bien (1-2, par défaut) · À fond (0) ;
  - série échec : pas de ressenti, je saisis les reps faites.
- Puis chrono de repos automatique (durée de l'exo), en grand, avec :
  - boutons +10 s et +30 s (utilisables plusieurs fois) ;
  - bouton « Changer ».
- À zéro : l'écran change de couleur, message « Repos terminé » (3 dernières secondes : 3-2-1 visuel discret). Le chrono continue en dépassement (« +0:23 »). Rien ne repart seul : je clique « C'est bon, on y va », et seulement là le 3-2-1 démarre. Temps de repos réel (prévu + ajouts + dépassement) enregistré pour chaque série.
- Entre deux exos : écran de transition avec chrono du temps de changement de poids/banc + bouton « C'est bon, on y va ». Ce temps est mesuré aussi.

### Bouton « Changer » (pendant le repos)
Roulettes façon réveil iPhone (liste verticale qui défile et « claque » sur chaque valeur, valeur du centre mise en avant, petits chiffres au-dessus, grands en dessous) pour modifier : poids, reps visées, nombre de séries, type de la prochaine série (cible / échec). Sauvegarde automatique, retour immédiat à l'écran de l'exo. Roulettes de poids : uniquement les niveaux possibles (pas de 2 kg, max de l'exo).
Implémentation conseillée : CSS scroll-snap, composant réutilisable.

### Autres boutons indispensables
- Reprise de séance : état sauvegardé à chaque action ; si je ferme l'appli, elle propose de reprendre exactement où j'en étais (y compris le chrono de repos).
- Sauter l'exo.
- Annuler la dernière série.
- Série bonus (optionnelle, jamais imposée).
- Terminer la séance plus tôt.

## 5. Moteur de progression (règles codées à l'avance, fichier de réglages séparé)

Principe : double progression (monter les reps dans la fourchette, puis le poids) + adaptation automatique du schéma de séries. Toutes les constantes (pas de poids, fourchettes, seuils) regroupées au même endroit.

### Séries et types
2 séries par exo par défaut (réglable 1 à 3). Types :
- Cible : nombre de reps donné (ex. 10), je m'arrête là en gardant 1-2 reps en réserve, puis je note mon ressenti.
- Échec : « Va à l'échec sur celle-là » : max moins 1-2 reps de l'échec total, puis je saisis les reps faites.

Schéma par exo (ex. `["cible","echec"]`). Départ :
- Isolation : echec + echec.
- Composés : cible + echec.
- Exos « sécurité » : cible + echec, consigne « garde 2 reps en réserve » (jamais d'échec poussé).

Jamais de 3e série imposée : seulement une « série bonus » facultative.

### Pendant la séance (aucun changement de poids)
- Série 1 notée Facile → message pour la série 2 : « Pousse plus près de l'échec (1-2 reps en réserve) ».
- Série 1 sous le bas de la fourchette → « Garde le même poids, vise au moins X reps ».

### Entre deux séances, pour chaque exo
Base : historique des 5 dernières séances. Série « cible » : reps visées comptées si faites ; série « échec » : reps saisies.

| Situation | Décision |
|-----------|----------|
| Toutes les séries au haut de la fourchette | +2 kg au niveau suivant ; objectif repart du bas de la fourchette |
| Reps dans la fourchette | Même poids, objectif +1 rep |
| Reps sous le bas de la fourchette 2 séances de suite | −2 kg (jamais sous 2 kg) |
| Déjà au poids max et haut de fourchette atteint | Surcharge sans poids, dans l'ordre : 1) tempo lent (descente 3 s), 2) pause 1 s en bas, 3) version un bras / une jambe si possible. Chaque changement remet l'objectif au bas de la fourchette. |
| Pas de progrès sur quelques séances | Ne rien changer |
| Séance ratée (3 exos ou plus qui reculent) | Message ignorable : « Séance plus légère la prochaine fois ? » |

### Adaptation du schéma de séries
| Constat | Adaptation |
|---------|-----------|
| Séries « cible » notées Facile 2 séances de suite | Schéma plus dur : cible+cible → cible+echec → echec+echec |
| Séries À fond 2 séances de suite, ou reps sous le bas de la fourchette | Schéma plus doux : echec+echec → cible+echec → cible+cible |
| Exo nouveau, ou longue pause (> 3 semaines) | cible+cible pour retrouver le niveau |

L'appli annonce le schéma du jour sur l'écran de l'exo (« Série 1 : 10 reps · Série 2 : à l'échec »).
Première fois sur un exo : je saisis mon poids de départ (roulette), l'objectif démarre au bas de la fourchette.
Mémoire : 3 à 5 dernières séances par exo + compteur de fois où chaque exo a été fait. Pas d'historique détaillé, pas de graphiques compliqués.

## 6. Pas d'objectifs hebdomadaires
Pas de compteur de séries par semaine, d'objectif par muscle, ni de recommandation de bloc.

## 7. Suivi du poids de corps (simple)
1,85 m, 61-62 kg, je mange beaucoup mais prends peu. Petit écran : poids saisi une fois par semaine, moyenne glissante sur 2 semaines. Pas de conseils nutritionnels, juste courbe et chiffres.

## 8. Animations (dernière étape)
Bonshommes SVG (vrais personnages minimalistes, pas des bâtons maigres) avec haltères, mouvement en boucle, muscle travaillé en rouge. 2-3 poses clés par exo, CSS ou JS.
D'abord 1 ou 2 exos (curl biceps, développé couché incliné) pour valider le style, puis les 19 autres.
La pose de départ sert aussi de visuel sur l'écran de présentation du bloc.

## 9. Plan par versions
- **V1 — Squelette qui marche** : projet + GitHub Pages + installation iPhone, accueil, 3 blocs + présentation, écran d'exo complet (« C'est bon, on y va », 3-2-1, chrono, fini, roulette de reps, séries cible/échec, repos auto +10/+30 s et dépassement, transition entre exos), enregistrement séries + temps de repos réel, reprise de séance, sauter, annuler, export/import, thème auto, écran allumé. 21 exos dans le fichier de config.
- **V2 — Intelligence** : bouton « Changer » avec roulettes, ressenti, moteur de progression et adaptation du schéma (§5), poids de corps (§7).
- **V3 — Animations** (§8), 1 ou 2 exos d'abord.

## 10. Démarrage
Étape 0 : page « Bonjour » publiée sur GitHub Pages, ouverte sur l'iPhone et ajoutée à l'écran d'accueil. Rien de plus. Ensuite V1, V2, V3 dans l'ordre.

Note de recherche (pour info, ne pas coder dessus) : méta-analyse 2023 → l'échec total n'est pas supérieur à s'arrêter à 1-2 reps de l'échec pour l'hypertrophie ; repos > 60 s meilleur que moins, 3 min > 1 min.
