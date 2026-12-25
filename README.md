# Petite Fée

Un carnet de bébé féerique, fait pour deux parents et deux téléphones : biberons, dodos, couches, rituels, vaccins, premières fois, et des conseils qui changent avec l'âge.

Tout est écrit en HTML, CSS et JavaScript, sans étape de construction. Deux petites bibliothèques sont copiées dans `js/tiers/` (signature et QR code, licence MIT). Les fées sont des personnages originaux dessinés en SVG.

## La journée, tranche par tranche

L'accueil montre ce qui s'est passé, et seulement ça : rien de prévu, aucun objectif. La journée est découpée en tranches nommées d'après ses moments (Réveil, Fin de matinée…). Une tranche, c'est un repas, un temps d'éveil, une couche et un dodo.

La baguette de chaque tranche ouvre « Que s'est-il passé ? » : tout ce qu'on y note reste dans cette tranche, à n'importe quelle heure, même si elle n'a pas commencé. La grande baguette du bas range les notes toutes seules : un repas donné après un dodo ouvre une nouvelle tranche, un complément dans l'heure qui suit reste dans la même. Les tranches prennent les moments dans l'ordre, sans en sauter (un moment ne passe que si son heure est finie), et un nom donné ne change pas tout seul. En corrigeant une note, « Changer de tranche » la déplace.

« Nouvelle tranche » ajoute un moment à soi, avec le nom qu'on veut et ce qui s'y est passé. Toute tranche commencée se renomme, et la liste des moments se modifie depuis l'accueil. Tout est partagé entre les deux téléphones. Les courbes sont dans Rythme, les repères de son âge et la santé dans Éveil.

Chrono oublié ? En notant un dodo, on met l'heure du début et « Elle dort encore » : le chrono continue depuis là. Toucher le soleil d'une tranche règle de la même façon l'heure du réveil, et permet de compter cet éveil dans la tranche d'avant. Un biberon noté juste avant le réveil appartient à ce réveil.

Un réveil noté par erreur se rattrape sans limite de temps : « Elle dort encore », sur l'accueil ou en touchant le dodo, efface le réveil et le chrono continue depuis le vrai début.

## Où vont les données

Ce dépôt public ne contient que l'app, **aucune donnée**. Le carnet entier vit sur chaque téléphone. Tant que personne n'est invité, rien n'en sort.

- Inviter crée une clé au hasard. Elle ne circule que dans le lien (ou le QR code) d'invitation : **qui a ce lien peut lire et modifier le carnet**, à n'envoyer qu'à l'autre parent.
- Les notes sont chiffrées sur le téléphone (AES-256-GCM), puis déposées sur quatre relais publics et gratuits du réseau [Nostr](https://nostr.com). Les relais voient des paquets illisibles, leur taille, leur heure et l'adresse IP.
- Ces relais ne garantissent rien. Un seul suffit pour que la synchro marche, et si l'un oublie, les téléphones lui renvoient ce qui manque.
- « Arrêter le partage » coupe un téléphone, mais ne reprend pas un lien déjà envoyé.
- Une sauvegarde se télécharge depuis Réglages.
- Les sites publiés sous la même adresse `github.io` partagent le stockage du navigateur : n'y publiez que du code de confiance.

## Mise en route

L'app est en ligne : https://lokmanel.github.io/Nour/

1. L'ouvrir sur le téléphone et l'installer : « Partager », puis « Sur l'écran d'accueil » (iPhone), ou « Installer l'app » (Android). Sur iPhone, l'installer avant de commencer : l'icône a sa propre mémoire.
2. Ouvrir l'icône et répondre aux questions.
3. Sur l'accueil, « Inviter l'autre parent » : un QR code à scanner, ou un lien à envoyer. Aucun compte.

## Modifier

| Pour changer | Ouvrir |
|---|---|
| un conseil, un repère, un vaccin, une étape | `js/contenu.js` |
| la façon de découper la journée | `js/tranches.js` |
| l'allure d'une tranche et la baguette | `js/vues/tranche.js` |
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
TZ=Europe/Paris node tests/tranches.mjs
```

```bash
node tests/deux-telephones.mjs
```

Le dernier demande [Playwright](https://playwright.dev) : il simule deux téléphones et des relais en mémoire.

## Santé

Les repères viennent de l'Assurance maladie, de Santé publique France, de l'Anses, de la HAS et de mpedia. Les durées d'éveil sont des repères d'usage. L'app n'est pas un dispositif médical : le pédiatre a toujours le dernier mot.

Polices : Bagel Fat One, Fredoka et Nunito, sous licence SIL OFL (`fonts/LICENCE-OFL.txt`).
