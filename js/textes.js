// Tous les textes de l'interface, au même endroit.
//   : espace insécable (avant « : », dans « n° 12 »).
//   : espace fine insécable (avant « ? » et « ; »).

export const FEUILLETS = [
  'Tu as réussi à ouvrir le paquet ? Bien joué, maintenant j’imagine que tu veux savoir ce qu’il y a dedans…',
  'Un projet sur Noël pour l’école et tu me crois mdrrr, j’allais pas te laisser seulement avec des chocolats…',
  'Une fois que tu auras fini de lire, tu pourras ouvrir la première case…',
  'Je te laisse découvrir la suite par toi-même. Bisssoouss !',
];

export const T = {
  tourner: 'Tourner la page',
  voirPaquets: 'Voir les paquets',
  feuillet: (n, total) => `Feuillet ${n} sur ${total}.`,

  compteur: (n) => `${n} / 24`,
  compteurLu: (n) =>
    n === 0
      ? 'Aucun paquet ouvert sur 24'
      : n === 1
        ? '1 paquet ouvert sur 24'
        : `${n} paquets ouverts sur 24`,
  paquetVerrouille: (n) => `Paquet ${n}, verrouillé`,
  paquetOuvert: (n) => `Paquet ${n}, ouvert`,
  paquetDuJour: (n) => `Paquet ${n}, verrouillé, c’est celui d’aujourd’hui`,

  titrePaquet: (n) => `Paquet n° ${n}`,
  libelleMot: (n) => `Le mot du paquet n° ${n}`,
  denouer: 'Dénouer le ruban',
  patience: '…',
  patienceLue: 'Un instant…',
  erreurs: [
    'Le ruban n’a pas bougé. Relis ton papier ?',
    'Presque… ou pas du tout. Le paquet ne dit rien.',
    'Le paquet fait la sourde oreille. Une lettre de travers ?',
    'Pas celui-là. Rien ne presse, la neige a tout son temps.',
  ],
  autrePaquet: (m) => `Ce mot ouvre le paquet n° ${m}.`,
  champVide: 'Il faut lui souffler un mot.',
  reussite: 'Le ruban cède. C’est pour toi.',

  relire: 'Relire l’histoire',
  couperSon: 'Couper le son',
  remettreSon: 'Remettre le son',

  nonSecurise:
    'Ce site doit être ouvert en https ou via http://localhost pour dénouer les rubans.',
  // Textes hors spécification, pour les pannes qui ne sont pas un mauvais mot.
  erreurTechnique:
    'Quelque chose s’est coincé de notre côté, pas du tien. Recharge la page et réessaie.',
  donneesAbsentes:
    'Les paquets n’ont pas pu être chargés. Recharge la page ; si rien ne change, relance « npm run build ».',
};
