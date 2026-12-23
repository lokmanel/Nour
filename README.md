# Petite Fée

Un carnet de bébé féerique, fait pour deux parents et deux téléphones : biberons, dodos, couches, rituels, vaccins, premières fois, et des conseils qui changent avec l'âge.

Tout est écrit en HTML, CSS et JavaScript, sans dépendance ni étape de construction. Les fées sont des personnages originaux dessinés en SVG.

## Où vont les données

Ce dépôt public ne contient que l'app, **aucune donnée**. Le carnet vit sur chaque téléphone et dans un second dépôt GitHub, **privé**, nommé `petite-fee-carnet`.

- L'app y accède avec une clé GitHub (« fine-grained token ») qui n'ouvre que ce dépôt, avec le seul droit « Contents : Read and write ».
- La clé reste sur les téléphones. Elle passe de l'un à l'autre par le lien d'invitation : à n'envoyer qu'à l'autre parent.
- L'app refuse de se connecter si le dépôt du carnet est public.
- Les sites publiés sous la même adresse `github.io` partagent le stockage du navigateur : n'y publiez que du code de confiance.
- Pour tout couper : supprimer la clé dans les réglages GitHub.

## Mise en route

L'app est en ligne : https://lokmanel.github.io/Nour/

1. L'ouvrir sur le téléphone et l'installer : « Partager », puis « Sur l'écran d'accueil » (iPhone), ou « Installer l'app » (Android). Sur iPhone, l'installer avant de commencer : l'icône a sa propre mémoire.
2. Ouvrir l'icône et répondre aux trois questions.
3. Réglages, « Relier les deux téléphones » : l'app guide pas à pas (dépôt privé, clé, lien d'invitation).
4. Envoyer le lien d'invitation à l'autre parent, qui installe l'app à son tour.

## Modifier

| Pour changer | Ouvrir |
|---|---|
| un conseil, un repère, un vaccin, une étape | `js/contenu.js` |
| une fée, une coiffure, des ailes | `js/fees.js` |
| les couleurs, la mise en page | `css/app.css` |
| les animations | `css/fees.css`, `js/magie.js` |

La synchro est dans `js/sync.js`, le stockage et la fusion dans `js/store.js`. En cas de modification simultanée de la même fiche, la plus récente gagne ; les fiches différentes sont toutes gardées.

## Essayer et vérifier

```bash
node tests/serveur.mjs
```

```bash
TZ=Europe/Paris node tests/ages.mjs
```

```bash
node tests/deux-telephones.mjs
```

Le dernier demande [Playwright](https://playwright.dev) : il simule deux téléphones et un GitHub en mémoire.

## Santé

Les repères viennent de l'Assurance maladie, de Santé publique France, de l'Anses, de la HAS et de mpedia. Les durées d'éveil sont des repères d'usage. L'app n'est pas un dispositif médical : le pédiatre a toujours le dernier mot.

Polices : Bagel Fat One, Fredoka et Nunito, sous licence SIL OFL (`fonts/LICENCE-OFL.txt`).
