# Petite Fée

Un carnet de bébé féerique, fait pour deux parents et deux téléphones : biberons, dodos, couches, rituels, vaccins, premières fois, et des conseils qui changent avec l'âge.

Tout est écrit en HTML, CSS et JavaScript, sans étape de construction. Deux petites bibliothèques sont copiées dans `js/tiers/` (signature et QR code, licence MIT). Les fées sont des personnages originaux dessinés en SVG.

## La journée, tranche par tranche

L'accueil montre ce qui s'est passé, et seulement ça : rien de prévu, aucun objectif. La journée est découpée en tranches nommées d'après ses moments (Réveil, Fin de matinée…). Une tranche, c'est un repas, un temps d'éveil, une couche et un dodo.

La baguette de chaque tranche ouvre « Que s'est-il passé ? » : tout ce qu'on y note reste dans cette tranche, à n'importe quelle heure, même si elle n'a pas commencé. La grande baguette du bas range les notes toutes seules : un repas donné après un dodo ouvre une nouvelle tranche, un complément dans l'heure qui suit reste dans la même. Les tranches prennent les moments dans l'ordre, sans en sauter (un moment ne passe que si son heure est finie), et un nom donné ne change pas tout seul. En corrigeant une note, « Changer de tranche » la déplace.

« Nouvelle tranche » ajoute un moment à soi, avec le nom qu'on veut et ce qui s'y est passé. Toute tranche commencée se renomme, et la liste des moments se modifie depuis l'accueil. Tout est partagé entre les deux téléphones. Les courbes sont dans Rythme, les repères de son âge et la santé dans Éveil.

Chrono oublié ? En notant un dodo, on met l'heure du début et « Elle dort encore » : le chrono continue depuis là. Toucher le soleil d'une tranche règle de la même façon l'heure du réveil, et permet de compter cet éveil dans la tranche d'avant. Un biberon noté juste avant le réveil appartient à ce réveil.

Un réveil noté par erreur se rattrape sans limite de temps : « Elle dort encore », sur l'accueil ou en touchant le dodo, efface le réveil et le chrono continue depuis le vrai début.

## L'agenda

Dans Éveil, l'agenda pose la journée de chaque parent à côté de celle de bébé. Ses tranches y sont à leur heure habituelle (médiane des 7 derniers jours notés, ou une heure moyenne pour son âge au début). C'est le seul endroit de l'app où une heure habituelle s'affiche. Une page va de 7 h à 7 h, nuit comprise, comme la journée de l'accueil.

- À côté du prévu, la colonne « Réel » pose ce que vous avez noté, tranche par tranche, avec la durée de son éveil et de son dodo. La toucher ouvre la tranche.
- « Son évolution » met 7 jours côte à côte, pour une tranche ou toute la journée, avec la moyenne et l'écart avec les 7 jours d'avant. Un dodo oublié n'est jamais deviné et ne compte pas.
- On y ajoute un créneau (sport, travail, temps pour soi…) en touchant une tranche ou en donnant une heure, chaque semaine ou une seule fois.
- « Proposer ma semaine » range le sport et le travail dans ses dodos, et garde une heure par jour pour l'autre parent. Rien n'est enregistré avant validation.
- « Mettre dans Google Agenda » ouvre Google avec le créneau rempli. Une fois relu par le robot, ce créneau vit dans Google et l'app lâche sa copie.

### Relier Google Agenda

Un site n'a pas le droit de lire Google Agenda directement. Un petit robot GitHub le fait (`.github/workflows/agenda.yml`, toutes les demi-heures environ) : il lit l'adresse iCal privée de chaque agenda, garde 6 semaines, chiffre le tout (AES-256-GCM) et le dépose sur la branche `agenda`. La clé est créée par l'app et ne quitte pas vos téléphones et le secret GitHub. Le journal du robot, public, ne contient ni adresse, ni nom, ni titre.

Réglage, une seule fois : dans l'app, Éveil, Agenda, « Google Agenda ». Il faut l'« adresse secrète au format iCal » de chaque agenda (visible seulement sur ordinateur), puis un secret nommé `AGENDA` dans les réglages du dépôt. Sans ce secret, le robot ne fait rien. Pour tout arrêter : supprimer le secret et la branche `agenda`, et réinitialiser l'adresse secrète dans Google.

## Les notifications

Deux seulement : sa **fenêtre de sommeil** (avant la fin de son temps d'éveil) et sa **fenêtre d'éveil** (avant l'heure habituelle de son réveil). Le calcul part des réveils et des dodos notés, puis de ses habitudes sur ses derniers jours (`js/avis.js`). Silence de 23 h à 7 h, sauf si on le demande.

Un site fermé ne peut pas se réveiller seul. Un mini-service gratuit, dans `service/`, garde le prochain message et l'envoie à l'heure dite. [Comment l'installer](service/README.md). Sans lui, l'app marche pareil, sans notifications.

## Où vont les données

Ce dépôt public ne contient que l'app, **aucune donnée**. Le carnet entier vit sur chaque téléphone. Tant que personne n'est invité, rien n'en sort.

- Inviter crée une clé au hasard. Elle ne circule que dans le lien (ou le QR code) d'invitation : **qui a ce lien peut lire et modifier le carnet**, à n'envoyer qu'à l'autre parent.
- Les notes sont chiffrées sur le téléphone (AES-256-GCM), puis déposées sur quatre relais publics et gratuits du réseau [Nostr](https://nostr.com). Les relais voient des paquets illisibles, leur taille, leur heure et l'adresse IP.
- Ces relais ne garantissent rien. Un seul suffit pour que la synchro marche, et si l'un oublie, les téléphones lui renvoient ce qui manque.
- Le mini-service des notifications, si vous l'installez, ne voit que l'heure du prochain message et un texte chiffré.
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
| l'agenda : calculs et liens Google | `js/agenda.js`, `js/ics.js` |
| l'agenda : l'écran | `js/vues/agenda.js` |
| le réel et son évolution | `js/reel.js`, `js/vues/reel.js` |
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
TZ=Europe/Paris node tests/agenda.mjs
```

```bash
TZ=Europe/Paris node tests/reel.mjs
```

```bash
TZ=Europe/Paris node tests/avis.mjs
```

```bash
node tests/deux-telephones.mjs
```

Le dernier demande [Playwright](https://playwright.dev) : il simule deux téléphones et des relais en mémoire.

## Santé

Les repères viennent de l'Assurance maladie, de Santé publique France, de l'Anses, de la HAS et de mpedia. Les durées d'éveil sont des repères d'usage. L'app n'est pas un dispositif médical : le pédiatre a toujours le dernier mot.

Polices : Bagel Fat One, Fredoka et Nunito, sous licence SIL OFL (`fonts/LICENCE-OFL.txt`).
