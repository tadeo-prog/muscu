# Mise à jour de mon appli de musculation

> Complète SPEC.md. Quand les deux se contredisent, c'est ce document qui gagne. À relire à chaque session.
> Avancement : étapes 1 à 5 validées ; étape 6 codée le 2026-12-22 (à valider).

Lis d'abord tout le projet et CONSEILS-EXOS.md. Le reste ne change pas : HTML/CSS/JS simple, hors ligne, aucun son, 0 €.

Je débute en code : explique chaque étape en 2-3 lignes, donne-moi les commandes exactes et ce que je dois voir si ça marche. Préviens-moi avant toute action irréversible.

Avant de coder, dis-moi en quelques lignes ce qui existe déjà (V1, V2 ?) et si un point d'ici est incompatible avec le code actuel.

## Étape 1 : protéger mes données
- Enregistre un numéro de version avec les données. Quand le format change, l'appli convertit les anciennes données au lieu de les effacer, après en avoir gardé une copie de secours.
- Un ancien fichier d'export doit toujours pouvoir être importé.
- Ne change ni l'adresse du site ni le nom de l'espace de stockage : l'iPhone perdrait mes données.
- Demande le stockage persistant (navigator.storage.persist()), sans bloquer l'appli si c'est refusé.
- Nouvelle version de l'appli disponible : petit bandeau « Mettre à jour » sur l'accueil. Jamais pendant une séance.
- Rappel d'export toutes les 5 séances terminées, sur l'écran de fin de séance : « Pense à sauvegarder », boutons « Exporter » et « Plus tard ». « Plus tard » le repousse à la séance suivante.
- L'export ouvre le menu de partage de l'iPhone pour enregistrer dans Fichiers, avec un téléchargement classique si ce menu n'est pas disponible. Affiche la date du dernier export à côté du bouton.

Test : je fais une séance, j'exporte, tu modifies le format des données, et je retrouve tout.

## Étape 2 : exos gauche / droite
Ajoute `unilateral: true` dans le fichier de config pour : mollets sur une jambe, bûcheron, kickback, extension au-dessus de la tête, tirage one arm, fente bulgare.

Parcours d'une série (corrigé après essai, remplace « Côté gauche / Change de côté / Côté droit ») :
- « C'est bon, on y va » → 3-2-1 → un seul chrono → je fais les DEUX côtés → un seul « C'est bon, j'ai fini ».
- Une seule saisie : deux roulettes, gauche et droite, et un seul ressenti pour les deux.
- Le repos normal démarre.
- Gauche + droite = 1 série.
- La progression se base sur le côté le plus faible.
- « Annuler la dernière série » annule les deux côtés. 

## Étape 3 : échauffement
Après « Démarrer », un écran d'échauffement de 3-4 min : une liste à suivre à mon rythme, un chrono qui monte, un bouton « C'est bon » et un bouton « Passer ».

| Bloc | Échauffement (sans charge) |
|---|---|
| A | 20 cercles de bras · 10 pompes mains sur le banc · 10 flexions de hanches dos plat · 15 montées sur les deux mollets |
| B | 20 cercles de bras · 10 flexions de hanches dos plat · 10 rapprochements d'omoplates · 10 squats |
| C | 20 cercles de bras · 10 élévations latérales à vide · 10 squats · 5 fentes par jambe |
| Mes exos | 20 cercles de bras · 10 flexions de hanches dos plat · 10 squats |

Ensuite, une série légère du premier exo : 10 reps à environ la moitié du poids prévu, arrondie au palier inférieur (2 kg minimum). Elle ne compte ni dans la progression, ni dans le compteur.

## Étape 4 : un conseil par exo
L'écran pendant la série reste très épuré : l'animation (ou son emplacement tant qu'elle n'existe pas), le chrono, le bouton « C'est bon, j'ai fini », et une seule petite ligne grise en dessous avec un conseil, par exemple « Garde les coudes collés au corps ». Pas de titre, d'icône, de cadre ni de bouton « Conseils ». Le gris doit rester lisible en clair comme en sombre. Les textes sont dans CONSEILS-EXOS.md.

Choix du conseil :
- Un seul conseil par exo et par séance : il reste le même sur toutes les séries.
- Première fois sur un exo : le conseil n° 1, le plus important.
- Ensuite : tirage au hasard, jamais le même que la séance précédente.

Double-tap sur le conseil = favori :
- Un favori a 3 fois plus de chances d'être tiré, mais ne sort jamais deux séances de suite : les autres continuent donc d'apparaître.
- Un nouveau double-tap enlève le favori.
- Retour visuel discret : la ligne devient un peu plus claire (ou plus foncée en thème clair) et un petit « ★ » apparaît au bout.
- Le double-tap ne doit ni zoomer la page (touch-action: manipulation), ni sélectionner le texte, ni appuyer sur le bouton au-dessus : laisse assez d'espace.
- Favoris et dernier conseil affiché sont enregistrés avec mes données, donc inclus dans l'export.

Réglage du banc : affiche-le en petit à côté du poids, uniquement sur l'écran avant la série (« Banc : 30° »). Rien si l'exo n'a pas de banc.

Test : simule 20 séances du curl avec un favori. Montre-moi les conseils tirés : jamais deux fois de suite le même, et le favori plus souvent que les autres.

## Étape 5 : nouvelle progression
Mes haltères montent seulement de 2 kg en 2 kg. Sur les petites charges, c'est un saut énorme (4 → 6 kg = +50 %), donc il faut faire plus de reps avant de monter.

Reps à atteindre sur toutes les séries avant +2 kg (remplace « haut de la fourchette atteint ») :

| Poids actuel | Exos normaux | Petits muscles* |
|---|---|---|
| 2 kg | 30 | 30 |
| 4 kg | 25 | 30 |
| 6 kg | 20 | 25 |
| 8 kg | 17 | 20 |
| 10 kg (un seul haltère) | 15 | 20 |
| 12 kg (un seul haltère) | 14 | 20 |
| 14 et 16 kg (un seul haltère) | 13 | 20 |

*Petits muscles : élévation latérale, oiseau, tirage one arm, kickback, haussements, mollets.

Règles :
- Seuil pas atteint : même poids, objectif +1 rep par rapport à la dernière fois.
- Après +2 kg, nouvel objectif estimé avec R = reps faites et P = ancien poids : objectif = 30 × (P × (1 + (R + 2) / 30) / (P + 2) − 1) − 2, arrondi, minimum 6 (9 pour les petits muscles).
- Faire moins de reps juste après une hausse est normal : ne le compte pas comme une séance ratée et ne durcis ni n'adoucis le schéma à cause de ça. Affiche « Nouveau poids : moins de reps, c'est normal ».
- Plancher : 5 reps (8 pour les petits muscles). Sous le plancher 2 séances de suite : −2 kg. Ce plancher remplace partout « le bas de la fourchette ».
- Cas de 2 → 4 kg : c'est un essai. Sous le plancher dès la première séance, retour à 2 kg en tempo lent.
- Poids max atteint (10 kg par main, ou 18 kg avec un seul haltère) : continue à +1 rep jusqu'à 30 reps pour les jambes et 25 pour le haut du corps. Seulement après : tempo lent, puis pause en bas, puis version à un bras ou une jambe.

Mets ces nombres dans le fichier de config, avec un commentaire chacun. Les fourchettes 8-12 et 15-20 ne servent plus qu'à choisir le poids et l'objectif de la toute première séance d'un exo.

Types de série (les deux voulaient dire la même chose) :

| Type | Consigne affichée |
|---|---|
| Cible | « Fais X reps, garde 2-3 reps en réserve » |
| Échec | « Continue jusqu'à ce qu'il te reste 0-1 rep propre » |
| Échec, exos sécurité (squat, bulgare, sumo, roumain, rowing penché, militaire) | « Va loin, mais garde 2 reps en réserve » |

Test : montre-moi un tableau de simulations avant de brancher les règles sur l'appli : curl à 4 kg × 12, curl à 4 kg × 25, développé à 8 kg × 17, squat à 18 kg × 13, et deux séances sous le plancher. Pour chacun : décision et prochain objectif.

## Étape 6 : thème clair / sombre automatique
- L'appli suit le réglage de l'iPhone (prefers-color-scheme) et change en direct, même en pleine séance, sans recharger la page ni toucher au chrono.
- Pas de bouton ni d'horaire dans l'appli : c'est l'iPhone qui gère l'heure.
- Si le réglage n'est pas détectable : sombre de 20 h à 7 h, clair le reste du temps.
- Toutes les couleurs passent par des variables CSS, avec un jeu clair et un jeu sombre. Le fond doit être le bon dès l'ouverture, sans flash blanc.
- Vérifie chaque écran dans les deux thèmes : textes lisibles, conseil gris, roulettes, barre d'état de l'iPhone, écran « repos terminé ».

Test : je passe l'iPhone de clair à sombre depuis le centre de contrôle, l'appli ouverte, et elle suit.

## Méthode
- Une étape à la fois. Vérifie toi-même que ça marche, puis arrête-toi et attends mon accord.
- Après chaque étape, vérifie que ça marche toujours : séance complète, reprise après fermeture, export et import.
- N'ajoute aucune fonction que je n'ai pas demandée. L'esthétique viendra plus tard.
