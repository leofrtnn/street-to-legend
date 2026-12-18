# STREET TO LEGEND

Jeu mobile de football arcade et de progression : pars d'une équipe de quartier très faible et construis la meilleure équipe du monde.

**Stack :** Phaser 3 · TypeScript · Vite · Capacitor (Android / iOS)

## Jouer sur iPhone / Android sans rien installer

Chaque push sur `main` publie automatiquement le jeu sur **GitHub Pages** (workflow `.github/workflows/deploy.yml`).
Une seule fois : dans le dépôt GitHub, **Settings → Pages → Source : GitHub Actions**.
Le jeu est ensuite à l'adresse `https://<ton-pseudo>.github.io/street-to-legend/`. Dans Safari : Partager → « Sur l'écran d'accueil » pour l'avoir comme une app en plein écran. Compatible iOS 14 et plus récent.

## Lancer le jeu en local

```bash
npm install
npm run dev        # serveur de dev (http://localhost:5173), accessible depuis le téléphone sur le même Wi-Fi
npm run build      # build de production dans dist/
npm run preview    # sert le build
```

Astuce test : ajouter `?fast` à l'URL raccourcit les matchs à 20 secondes.

## Application mobile (Capacitor)

Le projet Android est déjà généré dans `android/` (orientation portrait verrouillée).

```bash
npm run cap:android   # build + sync + ouvre Android Studio (Run ▶ pour installer sur un téléphone)
```

Pour iOS (sur Mac, Xcode requis) :

```bash
npx cap add ios
npm run cap:ios
```

La CLI Capacitor 7 demande Node.js 20 ou plus récent.

## Boucle de jeu

1. **Lancer un match** : il est simulé et se regarde en accéléré (score, minutes, occasions, arrêts, buteurs, homme du match), environ 13 s, avec vitesse réglable et « Passer à la fin ». Le résultat dépend des notes et des stats de ta composition. Pour jouer toi-même (match 5 contre 5 en vue de dessus), active « Jouer les matchs moi-même » dans les réglages.
2. **Gagner** des pièces (victoire, buts, clean sheet, bonus de 1re victoire) et de l'XP.
3. **Améliorer** : chaque stat +1 contre des pièces, ou avec les points d'entraînement gagnés en montant de niveau (+4 par niveau). Les remplaçants gagnent aussi 50 % de l'XP.
4. **Recruter** des joueurs plus rares (plafond 60 / 76 / 90 / 99 selon la rareté) : au **Mercato** (4 joueurs au choix, renouvelés toutes les 2 h ou contre des pièces) ou via 4 recruteurs aléatoires. Effectif jusqu'à 20 joueurs.
5. **Choisir sa tactique** avant chaque match (offensive, équilibrée, défensive) et aligner des joueurs d'un même pays pour un bonus collectif (+1 à +5 de puissance).
6. **Compléter l'album** des vrais joueurs (paliers récompensés) et enchaîner les victoires (bonus de série jusqu'à +50 % de pièces).
7. **Relever les défis du jour** : 3 défis renouvelés chaque jour (gagner sans encaisser, avec 2 compatriotes, en tactique offensive…), récompensés en pièces, et un pack offert quand les 3 sont réussis.
8. **Recycler** les cartes inutiles : un remplaçant peut quitter le club en donnant son expérience à un coéquipier.
9. **Ouvrir des coffres** : chaque victoire rapporte un coffre (bronze, argent, or, légende ; un boss battu donne un coffre en or ou légende). 4 emplacements, un seul coffre se déverrouille à la fois avec un minuteur (10 min à 8 h), ou tout de suite contre des pièces. Ouverture animée : pièces, XP pour le onze et cartes.
10. **Faire monter le club de niveau** : chaque niveau donne une récompense en pièces avec une animation dédiée.
11. **Jouer en Ligue** (après avoir battu le boss du Quartier) : des matchs sans fin contre des clubs à ton niveau. Une victoire rapporte 20 à 40 trophées, une défaite en coûte 12 à 24. 7 divisions (Bronze, Argent, Or, Platine, Diamant, Élite, Légende) qu'on ne peut plus perdre une fois atteintes, et une route des trophées avec plus de 30 paliers (coffres, packs, pièces).
12. **Tenter le Tournoi éclair** : 3 matchs à élimination directe (quart, demi, finale) contre des clubs un peu plus forts à chaque tour, tirs au but en cas de nul. Entrée gratuite toutes les 6 h (ou payante), primes selon le tour atteint et gros coffre pour le vainqueur.
13. **Exploiter les talents** : chaque joueur réel rare, épique ou légendaire a un talent (Finisseur, Flèche, Meneur de jeu, Infatigable, Le Mur, Réflexes félins, Capitaine) qui pèse sur les matchs simulés quand il est titulaire, d'autant plus que la carte est rare.
14. **Débloquer** l'adversaire suivant, puis la compétition suivante en battant le boss.

Six étapes de 4 adversaires chacune (notes de 14 à 90, environ 130 à 175 matchs pour devenir champion du monde) (le 4e est un boss) : Quartier → Terrains locaux → Régional → National → Europe → Monde. Chaque étape a son terrain (bitume, pelouse de quartier, stades, nocturne…), des adversaires plus forts et de meilleures récompenses. Chaque étape a aussi son illustration d'arène sur l'accueil. Il y a aussi des objectifs à récupérer, un bonus quotidien avec série et un classement mondial.

## Contrôles du match (mode « Jouer les matchs moi-même »)

| Action | Tactile | Clavier |
| --- | --- | --- |
| Courir | Joystick flottant (moitié gauche de l'écran) | Flèches / ZQSD / WASD |
| Tir (avec ballon) / Tacle (sans ballon) | Bouton corail | Espace ou K |
| Passe (avec ballon) / Changer de joueur (sans) | Bouton vert | E ou J |
| Pause | Bouton ‖ | Échap |

Pour viser un côté du but, oriente le joystick au moment du tir. Le coéquipier entouré de bleu ciel est celui qui recevra la passe.

## Direction artistique

Style éditorial sportif, lumineux : fond blanc cassé, vert pelouse et vert profond, bleu ciel, corail, jaune pour les récompenses. Typographies Barlow Condensed (titres, chiffres) et Barlow (texte), embarquées dans le jeu.

- **Cartes joueurs** : de vrais footballeurs (environ 180, du Quartier aux légendes : Mbappé, Haaland, Yamal, Bellingham…). Chaque carte montre un portrait dessiné du joueur (teint, coupe et couleur de cheveux, barbe), sa nation et sa note. La rareté suit le niveau réel : les plus grandes stars sont légendaires. Les noms sont dans `src/data/realPlayers.ts`. Chaque rareté a son motif : commun (terrain crème), rare (rayures bleu ciel), épique (points corail), légendaire (rayons dorés + reflet animé).
- **Navigation** : 4 onglets en bas : Accueil, Équipe, Collection, Progression.
  - *Accueil* : puissance de l'équipe, prochain match et ses récompenses, bouton Jouer, bonus du jour, joueurs améliorables, objectifs proches.
  - *Équipe* : composition sur le terrain, remplaçants, fiche joueur, entraînement.
  - *Collection* : mes cartes (filtre par rareté), Mercato, packs de recrutement avec ouverture animée.
  - *Progression* : parcours des 6 étapes, objectifs, classement mondial.
- **Animations** : transitions d'écrans, ouverture de packs et retournement de carte, compteurs de pièces animés, étoiles et confettis après une victoire, retour visuel et vibration sur les boutons.

## Structure

```
src/
  main.ts                 point d'entrée
  core/
    types.ts              modèles (Player, GameState, …)
    state.ts              état global + sauvegarde automatique (localStorage)
    challenges.ts         défis du jour
    chemistry.ts          bonus collectif par nation, tactiques
    simulate.ts           simulation des matchs (buts, buteurs, occasions, homme du match)
    progression.ts        récompenses, XP, améliorations, recrutement, objectifs, bonus quotidien
  data/
    players.ts            raretés, génération de joueurs, calcul de la note, coûts
    realPlayers.ts        base des vrais joueurs (poste, nation, rareté, apparence du portrait)
    world.ts              étapes, adversaires, effectifs IA, classement
  game/
    MatchScene.ts         gameplay : physique du ballon, IA, tacles, arrêts, buts, HUD, contrôles tactiles
    pitch.ts              rendu des 6 terrains
    layout.ts             géométrie du terrain
    sound.ts              sons synthétisés (WebAudio, aucun fichier audio)
    launch.ts             création / destruction de l'instance Phaser
  ui/
    app.ts                routeur, barre du haut, barre d'onglets, réglages
    art.ts                illustrations vectorielles des joueurs, écussons, packs
    components.ts         cartes joueur, icônes, feuilles (sheets), toasts, compteurs, confettis
    match.ts              lancement d'un match (simulé ou joué), pause, fin de match
    sim.ts                écran de simulation animé
    styles.css            design system
    screens/              accueil, avant-match, équipe + fiche joueur, entraînement,
                          collection (cartes, Mercato, packs), progression, résultat, création du club
```

Tous les graphismes sont générés par le code (textures Phaser, illustrations SVG) : le jeu n'a besoin d'aucun fichier image ou son externe.

## Sauvegarde

La progression est enregistrée automatiquement dans `localStorage` après chaque action (match, amélioration, recrutement…). Dans l'application Capacitor, ce stockage est conservé sur l'appareil. Réglages → « Réinitialiser la partie » pour recommencer.
