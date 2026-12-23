/* ==========================================================================
   Tout ce que l'app sait selon l'âge. C'est ici qu'on ajoute ou corrige
   un conseil, un repère, un vaccin.
   Âges en mois révolus : une étape va de `de` (inclus) à `a` (exclu).

   Repères croisés avec : Assurance maladie (ameli.fr), Santé publique France,
   Anses, HAS, mpedia.fr (pédiatres), carnet de santé 2025.
   Les fenêtres d'éveil sont des repères d'usage, pas une norme médicale.

   `plan` = la journée type, tranche par tranche :
   [nom, repas pas avant (h), pas après (h), bib ou repas, éveil [min, max] en minutes, dodo [min, max] en minutes, conseil].
   Éveil et dodo à null : une tranche sans sieste.
   Les heures ne s'affichent jamais : elles servent seulement à ranger ce qui est noté dans la bonne tranche.
   ========================================================================== */

const v = (a, b, c) => [a, b, c];

export const ETAPES = [
  {
    de: 0, a: 1, nom: 'Poussière d’étoile', ailes: 'bourgeon', tenue: v('#ffd9ee', '#ff8fd0'), voile: ['#ffc2e6', '#e6d8ff', '#c9f4fb'],
    accroche: 'Elle découvre le monde contre vous. Tout va à son rythme, jour et nuit.',
    lait: { nb: '6 à 8', ml: '60 à 120 ml', jour: [400, 700], entre: [150, 240] },
    sommeil: '14 à 17 h', siestes: 'jour et nuit', eveil: [30, 60],
    nouveau: ['Elle voit surtout à 20–30 cm : la distance de votre visage quand elle boit.', 'Elle ne connaît pas encore la différence entre le jour et la nuit.', 'Le peau à peau l’apaise et la réchauffe, avec papa comme avec maman.'],
    plan: [['Réveil', 7, 8.5, 'bib', [30, 60], [90, 150], 'Biberon à la demande : dès qu’elle cherche, tourne la tête, porte ses mains à la bouche.'], ['Matinée', 10, 11.5, 'bib', [30, 60], [90, 150], 'Rot, change, câlin. Quelques minutes d’éveil calme, visage contre visage.'], ['Début d’après-midi', 13, 14.5, 'bib', [30, 60], [90, 150], 'Lumière du jour et bruits de la maison pendant la sieste : ses premiers repères.'], ['Après-midi', 16, 17.5, 'bib', [30, 60], [90, 150], 'Sur le dos, dans son lit, dès qu’elle fatigue.'], ['Soirée', 19, 20.5, 'bib', [30, 60], [60, 120], 'On baisse les voix et les lampes.'], ['Coucher', 22, 23.5, 'bib', [20, 45], [120, 180], 'Au calme, puis au lit.'], ['Nuit', 1, 2.5, 'bib', [15, 40], [120, 180], 'Pénombre, chuchotements, retour au lit.'], ['Fin de nuit', 4, 5.5, 'bib', [15, 40], [90, 150], 'Pas d’éveil : on la recouche aussitôt.']],
    oui: ['Peau à peau, bercements, voix douce', 'La porter en soutenant toujours sa tête', 'Lumière du jour la journée, pénombre la nuit', 'Quelques minutes sur le ventre, contre votre torse', 'Accepter l’aide : repas, courses, une heure de sommeil'],
    non: ['Les visites qui la passent de bras en bras', 'Un écran allumé dans la pièce', 'Vouloir déjà des horaires fixes', 'La chaleur : chambre à 18–20 °C, pas de bonnet pour dormir'],
  },
  {
    de: 1, a: 2, nom: 'Fée Bourgeon', ailes: 'bourgeon', tenue: v('#ffb3df', '#ff3fa8'), voile: ['#ff9bd6', '#dcc8ff', '#9fe8f7'],
    accroche: 'Biberon, éveil, dodo : le même petit cycle se répète, et les premiers sourires arrivent.',
    lait: { nb: '5 à 7', ml: '90 à 150 ml', jour: [500, 750], entre: [180, 240] },
    sommeil: '14 à 17 h', siestes: '4 à 5, irrégulières', eveil: [45, 75],
    nouveau: ['Les pleurs culminent souvent vers 6 semaines, surtout le soir, puis diminuent peu à peu.', 'Son premier vrai sourire en réponse au vôtre est pour bientôt.', 'Elle suit des yeux un visage ou un objet contrasté.'],
    plan: [['Réveil', 7, 8.5, 'bib', [45, 75], [120, 180], 'Rideaux ouverts, lumière du jour, câlins et papotages. Puis sieste dès les premiers bâillements.'], ['Fin de matinée', 11, 12.5, 'bib', [45, 75], [120, 180], 'Souvent son moment le plus éveillé : tapis, quelques minutes sur le ventre. Sieste au calme, sans faire le noir complet.'], ['Après-midi', 15, 16, 'bib', [45, 75], [90, 150], 'Promenade si possible : la lumière naturelle règle son horloge. Sieste en poussette ou à la maison.'], ['Début de soirée', 18.5, 20, 'bib', [45, 75], [30, 90], 'C’est souvent l’heure des pleurs du soir : on ralentit tout. Petite sieste.'], ['Coucher', 22.5, 24, 'bib', [20, 45], [180, 270], 'Rituel du soir, puis au lit pour son plus long sommeil.'], ['Nuit', 3.5, 5, 'bib', [15, 30], [120, 180], 'Pas d’éveil : pénombre, chuchotements, petit rot, retour au lit.']],
    oui: ['Lui parler, chanter, raconter ce qu’on fait, visage à 20–30 cm du sien', 'Quelques minutes sur le ventre, plusieurs fois par jour, toujours sous vos yeux', 'Images contrastées, hochet doux bougé lentement', 'Une promenade à la lumière du jour', 'Peau à peau, câlins, massage doux'],
    non: ['Écrans et télé allumée près d’elle', 'Plusieurs jouets ou sons à la fois', 'De bras en bras : quelques personnes, puis une pause', 'Jeux énergiques, chatouilles, la faire sauter', 'Lumière vive et bruit fort en fin de journée', 'La garder éveillée « pour qu’elle dorme mieux la nuit » : c’est l’inverse'],
  },
  {
    de: 2, a: 3, nom: 'Fée Pétale', ailes: 'petale', tenue: v('#ffc2e6', '#e0349a'), voile: ['#ffb3df', '#e3d0ff', '#c9f4fb'],
    accroche: 'Elle sourit, elle gazouille. Les journées prennent forme et les nuits s’allongent un peu.',
    lait: { nb: '5 à 6', ml: '120 à 150 ml', jour: [600, 900], entre: [180, 240] },
    sommeil: '14 à 17 h', siestes: '4 environ', eveil: [60, 90],
    nouveau: ['Elle répond à vos sourires et fait ses premiers « areuh ».', 'Sur le ventre, elle lève la tête un petit moment.', 'Ses premiers vaccins : prévoyez une journée tranquille après.'],
    plan: [['Réveil', 7, 8, 'bib', [60, 90], [90, 150], 'Lumière du jour, toilette, habits de jour, papotages.'], ['Fin de matinée', 10.5, 12, 'bib', [60, 90], [90, 150], 'Le grand éveil : tapis, temps sur le ventre, comptines.'], ['Après-midi', 14, 15.5, 'bib', [60, 90], [90, 150], 'Promenade. Une sieste en poussette compte aussi.'], ['Début de soirée', 18, 19, 'bib', [60, 90], [30, 60], 'On ralentit : voix basses, lumière douce.'], ['Coucher', 21, 23, 'bib', [30, 45], [240, 360], 'Le même rituel, dans le même ordre.'], ['Nuit', 3, 5, 'bib', [15, 30], [120, 180], 'À sa demande, en mode veilleuse.']],
    oui: ['Répondre à ses gazouillis : c’est sa première conversation', 'Sur le ventre, un miroir ou votre visage devant elle', 'Un seul jouet à la fois, tout doux', 'Sortir chaque jour, même vingt minutes', 'La poser parfois somnolente mais encore éveillée'],
    non: ['Les écrans, même en fond', 'La laisser dormir dans le transat ou le cosy hors trajet', 'Plus d’une heure et demie d’éveil d’affilée', 'Forcer la fin d’un biberon : elle sait quand c’est assez', 'Changer tout le rituel après une mauvaise nuit'],
  },
  {
    de: 3, a: 4, nom: 'Fée Rosée', ailes: 'petale', tenue: v('#d9c2ff', '#8a4be0'), voile: ['#d9c2ff', '#ffd0ea', '#c9f4fb'],
    accroche: 'Elle rit, attrape vos doigts et veut tout voir. Les pleurs du soir s’apaisent.',
    lait: { nb: '4 à 5', ml: '150 à 210 ml', jour: [700, 900], entre: [210, 270] },
    sommeil: '13 à 17 h', siestes: '3 à 4', eveil: [75, 120],
    nouveau: ['Ses mains deviennent son jouet préféré.', 'Elle tient mieux sa tête, bientôt toute seule.', 'Vers 4 mois, son sommeil change : des réveils peuvent revenir quelques semaines.'],
    plan: [['Réveil', 7, 8, 'bib', [75, 120], [60, 120], 'Réveil, lumière, câlin, puis première sieste.'], ['Fin de matinée', 11, 12, 'bib', [75, 120], [90, 120], 'Tapis, portique, hochet léger, temps sur le ventre.'], ['Après-midi', 15, 16, 'bib', [75, 120], [45, 90], 'Promenade, puis petite sieste.'], ['Coucher', 19, 20, 'bib', [30, 60], [180, 300], 'Rituel, biberon, au lit dans la foulée.'], ['Nuit', 24, 3, 'bib', [10, 30], [240, 360], 'Un biberon si elle réclame, en mode veilleuse.']],
    oui: ['Des objets légers à attraper', 'Ventre plusieurs fois par jour, un peu plus longtemps', 'Chansons à gestes, imitations de sons', 'Un coucher à heure à peu près régulière', 'La laisser essayer de se rendormir une ou deux minutes'],
    non: ['Commencer les purées avant 4 mois révolus', 'Les trotteurs et la position assise forcée', 'La poser en hauteur sans une main sur elle : elle peut se retourner d’un coup', 'Les écrans, même pour la calmer'],
  },
  {
    de: 4, a: 6, nom: 'Fée Libellule', ailes: 'petale', tenue: v('#a8f3f8', '#12a5cc'), voile: ['#9beef6', '#d9c2ff', '#ffffff'],
    accroche: 'Elle se retourne, éclate de rire, et les premières cuillères approchent.',
    lait: { nb: '4 à 5', ml: '180 à 210 ml', jour: [700, 900], entre: [210, 270] },
    sommeil: '12 à 16 h', siestes: '3 à 4', eveil: [105, 150],
    nouveau: ['La diversification commence entre 4 et 6 mois, quand elle est prête et avec l’avis du médecin.', 'Elle se retourne : ne la laissez jamais seule sur la table à langer.', 'Tout va à la bouche. Rangez les petits objets.'],
    plan: [['Réveil', 7, 7.5, 'bib', [105, 150], [60, 90], 'Réveil et câlin, puis première sieste.'], ['Midi', 11.5, 12, 'repas', [105, 150], [90, 120], 'Quelques cuillères, puis biberon. Un seul aliment nouveau à la fois, texture lisse.'], ['Goûter', 15.5, 16, 'bib', [105, 150], [30, 45], 'Biberon et sortie. Petite sieste si besoin.'], ['Coucher', 19, 20, 'bib', [30, 60], [300, 480], 'Rituel, biberon, puis dodo.'], ['Nuit', 3, 5, 'bib', [10, 30], [120, 180], 'Seulement si elle réclame.']],
    oui: ['Goûter un légume ou un fruit cuit, mixé, à la cuillère', 'Introduire tôt les allergènes (œuf bien cuit, arachide en poudre ou purée, laitages), un par un', 'Ajouter un peu d’huile de colza, de noix ou d’olive dans la purée', 'Jeux au sol, de quoi rouler et attraper', 'Lire un imagier ensemble'],
    non: ['Miel avant 1 an : risque de botulisme', 'Sel et sucre ajoutés', 'Lait de vache ou boissons végétales à la place de son lait', 'Biberon ou cuillère forcés', 'Deux aliments allergènes nouveaux le même jour', 'Écrans pendant les repas'],
  },
  {
    de: 6, a: 9, nom: 'Fée Papillon', ailes: 'papillon', tenue: v('#ffb3df', '#ff2fa0'), voile: ['#ff8fd0', '#d9c2ff', '#9fe8f7'],
    accroche: 'Assise ou presque, elle explore tout avec les mains et la bouche.',
    lait: { nb: '3 à 4', ml: '210 à 240 ml', jour: [500, 800], entre: [240, 300] },
    sommeil: '12 à 16 h', siestes: '2 à 3', eveil: [135, 195],
    nouveau: ['Elle peut pleurer quand vous sortez : la peur de la séparation est normale.', 'Son lait reste la base : au moins 500 ml par jour jusqu’à 1 an.', 'Les premières dents arrivent souvent. Brossage doux dès la première.'],
    plan: [['Réveil', 7, 7.5, 'bib', [135, 195], [60, 90], 'Biberon, jeux au sol, puis sieste.'], ['Midi', 12, 12.5, 'repas', [135, 195], [90, 120], 'Légumes, un peu de protéines (une fois par jour, toute petite quantité), fruit. Puis sieste.'], ['Goûter', 16, 16.5, 'bib', null, null, 'Lait et fruit, puis on joue.'], ['Soir', 18.5, 19.5, 'repas', [60, 90], [600, 690], 'Petit dîner, rituel, biberon, puis dodo.']],
    oui: ['Des textures un peu moins lisses à partir de 6–8 mois', 'De l’eau au verre pendant les repas', 'Le jeu de coucou-caché : partir, puis revenir', 'La laisser au sol, libre de ses mouvements', 'Sécuriser prises, escaliers, produits ménagers'],
    non: ['Miel, sel et sucre ajoutés', 'Aliments ronds et durs : raisin entier, noix, cacahuètes entières', 'Trotteur', 'La laisser seule dans le bain, même dix secondes', 'Partir en cachette : dites au revoir'],
  },
  {
    de: 9, a: 12, nom: 'Fée Arc-en-ciel', ailes: 'papillon', tenue: v('#ffd0ea', '#a34be8'), voile: ['#ff9bd6', '#ffe88a', '#8ee6f5'],
    accroche: 'Quatre pattes, bravos, premiers « mama » : elle comprend déjà beaucoup.',
    lait: { nb: '2 à 3', ml: '210 à 240 ml', jour: [500, 750], entre: [270, 360] },
    sommeil: '12 à 16 h', siestes: '2', eveil: [165, 240],
    nouveau: ['Elle pointe du doigt : nommez ce qu’elle montre.', 'Elle se met debout en se tenant.', 'Elle mange avec les doigts, et partout : c’est un apprentissage.'],
    plan: [['Réveil', 7, 7.5, 'bib', [165, 240], [60, 90], 'Biberon et jeux, puis sieste.'], ['Midi', 12, 12.5, 'repas', [165, 240], [75, 120], 'Déjeuner complet : petits morceaux très fondants. Puis sieste.'], ['Goûter', 16, 16.5, 'repas', null, null, 'Goûter, puis on bouge.'], ['Soir', 18.5, 19.5, 'repas', [60, 90], [600, 690], 'Dîner, rituel, biberon, une histoire courte, dodo.']],
    oui: ['Petits morceaux fondants sous vos yeux', 'Bravo, au revoir, marionnettes', 'Jeux d’empilement et de boîtes', 'Pieds nus à la maison', 'Livres en carton à manipuler'],
    non: ['Miel jusqu’à 1 an révolu', 'La faire marcher en la tenant par les mains à longueur de journée', 'Lui dire « non » pour tout : aménagez plutôt l’espace', 'Oreiller, couette ou doudou volumineux dans le lit'],
  },
  {
    de: 12, a: 18, nom: 'Fée Comète', ailes: 'papillon', tenue: v('#ffe88a', '#ff8f1f'), voile: ['#ffd23f', '#ff9bd6', '#c9f4fb'],
    accroche: 'Un an ! Elle se lance, tombe, recommence, et son caractère s’affirme.',
    lait: { nb: '2', ml: '200 à 250 ml', jour: [400, 600], entre: [300, 600] },
    sommeil: '11 à 14 h', siestes: '1 à 2', eveil: [210, 300],
    nouveau: ['Elle mange comme vous, en petits morceaux, sans resaler.', 'Les premiers pas viennent entre 10 et 18 mois.', 'Elle passe peu à peu à une seule sieste.'],
    plan: [['Petit déjeuner', 7, 7.5, 'repas', null, null, 'Lait et tartine, puis jeu et sortie.'], ['Midi', 12, 12.5, 'repas', [45, 75], [90, 150], 'Déjeuner en famille, puis grande sieste.'], ['Goûter', 16, 16.5, 'repas', null, null, 'Goûter et parc.'], ['Soir', 18.75, 19.5, 'repas', [45, 75], [600, 690], 'Dîner, bain, histoire, puis dodo.']],
    oui: ['La laisser manger seule', 'Nommer les objets et les émotions', 'Jeux d’eau, sable, transvasement', 'Des choix simples : le bleu ou le rouge ?', 'La même histoire dix fois : elle adore'],
    non: ['Écrans avant 3 ans, sauf un appel vidéo avec la famille', 'Fruits à coque entiers et aliments ronds et durs', 'Forcer à goûter ou à finir', 'Comparer avec les autres bébés'],
  },
  {
    de: 18, a: 24, nom: 'Fée Cristal', ailes: 'cristal', tenue: v('#d9c2ff', '#7a3be0'), voile: ['#d9c2ff', '#ffd0ea', '#c9f4fb'],
    accroche: '« Moi toute seule ! » Elle court, imite, et teste les limites.',
    lait: { nb: '1 à 2', ml: '200 à 250 ml', jour: [400, 600], entre: [300, 700] },
    sommeil: '11 à 14 h', siestes: '1', eveil: [270, 360],
    nouveau: ['Les colères sont normales : elle ressent plus vite qu’elle ne parle.', 'Le vocabulaire explose, souvent d’un coup.', 'Elle imite tout : proposez-lui d’aider.'],
    plan: [['Petit déjeuner', 7.25, 8, 'repas', null, null, 'Puis jeu libre ou sortie.'], ['Midi', 12, 12.5, 'repas', [45, 75], [90, 150], 'Déjeuner, puis sieste.'], ['Goûter', 16, 16.5, 'repas', null, null, 'Goûter et parc.'], ['Soir', 18.75, 19.5, 'repas', [45, 75], [600, 660], 'Dîner, bain, dents, histoire, dodo.']],
    oui: ['Accueillir la colère, garder la limite', 'Dessiner, coller, déguiser', 'Lui confier de vraies petites tâches', 'Grimper, courir, sauter dehors chaque jour', 'Lire tous les soirs'],
    non: ['Écrans avant 3 ans', 'Presser l’apprentissage du pot', 'Crier plus fort qu’elle', 'Les biberons pour s’endormir'],
  },
  {
    de: 24, a: 999, nom: 'Fée Étoile', ailes: 'cristal', tenue: v('#fff1a8', '#ff3fa8'), voile: ['#ff9bd6', '#ffe88a', '#9fe8f7'],
    accroche: 'Ses ailes sont immenses. Elle invente des histoires, et vous êtes ses héros.',
    lait: { nb: '1 à 2', ml: '200 à 250 ml', jour: [400, 600], entre: [300, 700] },
    sommeil: '11 à 14 h', siestes: '1', eveil: [300, 390],
    nouveau: ['Elle joue à faire semblant.', 'La propreté viendra quand elle sera prête, souvent entre 2 et 3 ans.', 'Elle joue à côté des autres, bientôt avec eux.'],
    plan: [['Petit déjeuner', 7.25, 8, 'repas', null, null, 'Puis jeu et sortie.'], ['Midi', 12, 12.5, 'repas', [45, 75], [60, 120], 'Déjeuner, puis sieste ou temps calme.'], ['Goûter', 16, 16.5, 'repas', null, null, 'Goûter et grand air.'], ['Soir', 18.75, 19.5, 'repas', [45, 75], [600, 660], 'Dîner, dents, histoire, dodo.']],
    oui: ['Jeux d’imitation, dînette, déguisements de fée', 'Proposer le pot sans insister', 'Parler de sa journée le soir', 'Peinture, pâte à modeler', 'Au moins trois heures à bouger dans la journée'],
    non: ['Écrans avant 3 ans', 'Punir les accidents de propreté', 'Trop d’activités : l’ennui nourrit l’imagination'],
  },
];

export const etapeDe = (mois) => ETAPES.find((e) => mois >= e.de && mois < e.a) || ETAPES[ETAPES.length - 1];

export const SIGNES = {
  dodo: ['Elle bâille, son regard se perd', 'Elle devient plus calme, bouge moins', 'Elle se frotte les yeux ou les oreilles', 'Rougeurs au-dessus des yeux'],
  trop: ['Elle détourne la tête, fuit votre regard', 'Elle se cambre, serre les poings', 'Elle gigote dans tous les sens', 'Pleurs soudains et aigus'],
  calmer: ['Une pièce calme, lumière basse, sans télé', 'Contre vous, bercée lentement, un « chhh » doux', 'Pas de nouveau jouet ni de nouvelle voix', 'Au lit dès qu’elle se détend'],
  securite: ['Toujours sur le dos, dans son lit, matelas ferme', 'En turbulette adaptée à sa taille et à la saison', 'Rien dans le lit : ni couette, ni oreiller, ni tour de lit, ni peluche', 'Chambre aérée, à 18–20 °C, sans tabac', 'Dans votre chambre, dans son propre lit, au moins les 6 premiers mois'],
  biberon: ['Préparé au dernier moment. Sinon : 1 h au plus à température ambiante, 30 min s’il a été réchauffé.', 'Ce qui reste dans le biberon se jette.', 'Jamais au micro-ondes : le lait peut brûler alors que le biberon semble tiède.', 'L’appétit varie d’un biberon à l’autre. On ne force pas la fin.'],
};

export const URGENCE = {
  quinze: ['Elle respire mal, elle geint ou ses lèvres sont bleues ou grises', 'Elle est molle, très pâle, ou très difficile à réveiller', 'Convulsion, perte de connaissance', 'Taches rouges ou violettes qui ne s’effacent pas quand on appuie', 'Choc à la tête suivi de vomissements ou de somnolence'],
  medecin: ['Elle refuse de boire plusieurs fois de suite', 'Vomissements répétés ou diarrhée', 'Nettement moins de couches mouillées', 'Pleurs inhabituels que rien ne calme', 'Somnolence ou comportement qui vous inquiète'],
};

/* Rendez-vous : 20 examens obligatoires (calendrier 2025) et vaccins aux mêmes âges. */
const hexa = 'Hexavalent (diphtérie, tétanos, polio, coqueluche, Hib, hépatite B)';
export const RDV = [
  { id: 'm2', mois: 2, titre: 'Les 2 mois', vaccins: [`${hexa}, 1re dose`, 'Pneumocoque, 1re dose'], reco: ['Rotavirus (gouttes à avaler), 1re dose'] },
  { id: 'm3', mois: 3, titre: 'Les 3 mois', vaccins: ['Méningocoque B, 1re dose'], reco: ['Rotavirus, 2e dose'] },
  { id: 'm4', mois: 4, titre: 'Les 4 mois', vaccins: ['Hexavalent, 2e dose', 'Pneumocoque, 2e dose'], reco: ['Rotavirus, 3e dose selon le vaccin choisi'] },
  { id: 'm5', mois: 5, titre: 'Les 5 mois', vaccins: ['Méningocoque B, 2e dose'], reco: [] },
  { id: 'm6', mois: 6, titre: 'Les 6 mois', vaccins: ['Méningocoques ACWY, 1re dose'], reco: [] },
  { id: 'm8', mois: 8, titre: 'Les 8 mois', vaccins: [], reco: [], note: 'Examen avec certificat de santé.' },
  { id: 'm11', mois: 11, titre: 'Les 11 mois', vaccins: ['Hexavalent, rappel', 'Pneumocoque, rappel'], reco: [] },
  { id: 'm12', mois: 12, titre: 'Le premier anniversaire', vaccins: ['Rougeole, oreillons, rubéole, 1re dose', 'Méningocoques ACWY, rappel', 'Méningocoque B, rappel'], reco: [] },
  { id: 'm16', mois: 16, titre: 'Entre 16 et 18 mois', vaccins: ['Rougeole, oreillons, rubéole, 2e dose'], reco: [] },
  { id: 'm24', mois: 23, titre: 'Les 2 ans', vaccins: [], reco: [], note: 'Examen avec certificat de santé, vers 23–24 mois.' },
  { id: 'm36', mois: 35, titre: 'Les 3 ans', vaccins: [], reco: [], note: 'Vue, audition, langage.' },
];

export const PREMIERES = [
  ['sourire', 'Premier sourire', 1], ['areuh', 'Premier « areuh »', 1], ['nuit6', 'Première nuit de 6 h', 1], ['sortie', 'Première grande promenade', 0],
  ['bain', 'Premier vrai bain', 0], ['rire', 'Premier éclat de rire', 3], ['tete', 'Elle tient sa tête', 3], ['attrape', 'Elle attrape un objet', 3],
  ['retourne', 'Elle se retourne', 4], ['puree', 'Première cuillère', 4], ['dent', 'Première dent', 5], ['assise', 'Assise toute seule', 6],
  ['coucou', 'Elle dit au revoir de la main', 8], ['pattes', 'Quatre pattes', 7], ['debout', 'Debout en se tenant', 9], ['mama', 'Premier « mama » ou « papa »', 9],
  ['anniv', 'Première bougie', 12], ['pas', 'Premiers pas', 10], ['mot', 'Premier mot bien à elle', 12], ['phrase', 'Première petite phrase', 20], ['pot', 'Première fois sur le pot', 22],
];

/* Rituels : [texte, à partir de (mois), jusqu'à (mois)] */
/* Les soins à ne pas oublier, dans les rituels du matin et du soir. */
export const SOINS = {
  matin: [['Vitamine D'], ['BioGaia', 0, 12], ['Bébé Gaz', 0, 12], ['Pipette antifongique', 0, 12]],
  soir: [['Bébé Gaz', 0, 12], ['Pipette antifongique', 0, 12]],
};
export const RITUELS = {
  matin: { titre: 'Le matin', quand: 'Au réveil, avec le premier biberon', etapes: [
    ['Rideaux ouverts, « Bonjour ! » d’une voix normale'], ['Change, visage et plis du cou'], ['On quitte le pyjama : habits de jour'], ['Biberon dans la pièce de vie', 0, 12], ['Petit déjeuner à table', 12],
    ...SOINS.matin, ['Nez au sérum physiologique si besoin', 0, 24], ['Un moment d’éveil, puis la première sieste', 0, 12], ['Brosser les dents', 6]] },
  soir: { titre: 'Le soir', quand: 'Toujours dans le même ordre', etapes: [
    ['Lumières tamisées, télé éteinte, voix douces'], ['Bain tiède (37 °C) ou simple toilette'], ['Massage doux, pyjama', 0, 12], ['Pyjama', 12], ['Brosser les dents', 6], ['Change de nuit'], ['Turbulette', 0, 24], ['Biberon dans la pénombre, petit rot', 0, 12], ...SOINS.soir, ['Une histoire', 4], ['Câlin et la même berceuse'], ['Au lit sur le dos : « Bonne nuit, à demain »', 0, 12], ['Au lit : « Bonne nuit, à demain »', 12]] },
  nuit: { titre: 'La nuit', quand: 'Tout en mode veilleuse', etapes: [
    ['Veilleuse très faible, jamais le plafonnier'], ['On chuchote : pas de jeu, pas d’écran'], ['Change seulement si besoin'], ['Biberon, rot, retour au lit tout de suite', 0, 9], ['La rassurer dans son lit, sans la lever', 9]] },
};

export const CONSEILS = [
  [0, 4, 'Les pleurs du soir ne disent pas que vous faites mal. Ils culminent vers 6 semaines, puis s’apaisent vers 3–4 mois.'],
  [0, 6, 'Un bébé trop fatigué s’endort plus mal. Couchez-la au premier bâillement, pas au troisième.'],
  [0, 4, 'Le jour, laissez la lumière et la vie de la maison pendant la sieste. La nuit, noir et calme.'],
  [0, 6, 'Sur le ventre, éveillée, sous vos yeux : même deux minutes comptent, plusieurs fois par jour.'],
  [0, 12, 'Vitamine D chaque jour, prescrite par le médecin, en médicament et pas en complément acheté en ligne.'],
  [0, 5, 'Elle tourne la tête ou lâche la tétine ? Elle n’a plus faim. On ne force pas les derniers millilitres.'],
  [0, 12, 'Relayez-vous. Celui qui dort deux heures d’affilée fait un meilleur câlin.'],
  [0, 36, 'Les tours de garde se notent en deux gestes ici : l’autre saura tout au réveil.'],
  [1, 4, 'Vers 4 mois, beaucoup de bébés commencent à faire leurs nuits. D’ici là, un biberon de nuit reste normal.'],
  [4, 9, 'Un aliment nouveau à la fois, le midi de préférence : plus facile de repérer une réaction.'],
  [4, 12, 'Une grimace n’est pas un refus. Il faut parfois dix essais pour aimer un goût.'],
  [6, 12, 'Pendant la peur de la séparation, un « à tout à l’heure » clair vaut mieux qu’un départ en douce.'],
  [9, 18, 'Elle pointe du doigt ? Nommez. C’est comme ça que viennent les mots.'],
  [12, 36, 'Pas d’écran avant 3 ans. Un appel vidéo à la famille, ça, c’est permis.'],
  [18, 36, 'Une colère, c’est une vague : restez à côté, parlez peu, elle passe.'],
];
