// Les paquets cadeaux : huit images peintes (générées puis détourées), posées dans un petit SVG
// qui ajoute l'ombre, la lueur d'ouverture et le médaillon numéroté. Chaque numéro garde
// une allure stable (image, légère rotation, décalage), tirée d'un générateur semé.

const PAPIERS = [
  { nom: 'rouge', c: '#B0281F', clair: '#C53B30', motif: '#F2D58C', op: 0.55, rubans: [0, 1] },
  { nom: 'or', c: '#CFA03A', clair: '#DDB455', motif: '#FBF1D6', op: 0.6, rubans: [2, 1] },
  { nom: 'sapin', c: '#1E5446', clair: '#2A6656', motif: '#E2C478', op: 0.6, rubans: [0, 1] },
  { nom: 'roi', c: '#27468C', clair: '#3558A4', motif: '#E2C478', op: 0.55, rubans: [0, 1] },
  { nom: 'chocolat', c: '#5A3323', clair: '#6E4431', motif: '#E2C478', op: 0.5, rubans: [0, 1] },
  { nom: 'creme', c: '#EFE3CC', clair: '#F6EBD6', motif: '#B0281F', op: 0.5, rubans: [2, 0] },
];

const RUBANS = [
  { nom: 'or', c: '#C9A24B', sombre: '#A27F32', clair: '#E2C478' },
  { nom: 'creme', c: '#F3E9D2', sombre: '#D2C3A2', clair: '#FBF4E4' },
  { nom: 'rouge', c: '#A3202A', sombre: '#74131C', clair: '#C44450' },
];

const MOTIFS = ['pois', 'rayures', 'chevrons', 'etoiles', 'uni'];

/** Générateur pseudo-aléatoire semé (mulberry32). */
export function alea(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const choisir = (r, liste) => liste[Math.floor(r() * liste.length)];

let plans = null;

/**
 * Les 24 allures. Deux paquets voisins n'ont jamais le même papier, que la grille
 * fasse 3, 4 ou 6 colonnes : on écarte le papier des cases i-1, i-3, i-4 et i-6.
 */
/** L'image peinte de chaque jour : sur la façade, deux fenêtres voisines n'ont jamais le même paquet. */
const PEINT_PAR_JOUR = [2, 3, 6, 1, 4, 4, 3, 5, 3, 5, 7, 0, 1, 2, 4, 6, 1, 2, 7, 2, 5, 0, 3, 7];

export function allures() {
  if (plans) return plans;
  const r = alea(1224);
  const usage = PAPIERS.map(() => 0);
  plans = [];
  for (let i = 0; i < 24; i++) {
    const interdits = new Set(
      [i - 1, i - 3, i - 4, i - 6].filter((k) => k >= 0).map((k) => plans[k].papier),
    );
    const possibles = PAPIERS.map((_, p) => p).filter((p) => !interdits.has(p));
    const moins = Math.min(...possibles.map((p) => usage[p]));
    const papier = choisir(r, possibles.filter((p) => usage[p] === moins));
    usage[papier]++;

    const precedent = plans[i - 1];
    const motif = choisir(r, MOTIFS.filter((m) => m !== precedent?.motif));
    const bw = 74 + Math.floor(r() * 5) * 5; // 74 à 94
    const bh = 50 + Math.floor(r() * 5) * 5; // 50 à 70
    plans.push({
      peint: PEINT_PAR_JOUR[i],
      papier,
      ruban: choisir(r, PAPIERS[papier].rubans),
      motif,
      angleRayures: choisir(r, [0, 45, -45, 90]),
      bw,
      bh,
      lh: choisir(r, [14, 17, 20]),
      rw: choisir(r, [10, 13, 16]),
      rx: choisir(r, [0, 0, -1, 1]) * Math.round(bw * 0.17),
      croise: r() < 0.38,
      rot: Math.round((r() * 6 - 3) * 10) / 10,
      dy: Math.round(r() * 8 - 4),
      boucleG: { a: Math.round(r() * 24 - 10), s: 0.86 + r() * 0.26 },
      boucleD: { a: Math.round(r() * 24 - 10), s: 0.86 + r() * 0.26 },
      sens: r() < 0.5 ? -1 : 1,
      cote: r() < 0.5 ? -1 : 1,
      angleEtiquette: Math.round(r() * 14 - 7),
    });
  }
  return plans;
}

/** L'allure du paquet « ? » de l'introduction. */
export const ALLURE_INTRO = {
  peint: 0,
  papier: 0,
  ruban: 0,
  motif: 'etoiles',
  angleRayures: 0,
  bw: 90,
  bh: 66,
  lh: 18,
  rw: 14,
  rx: 0,
  croise: false,
  rot: 0,
  dy: 0,
  boucleG: { a: 6, s: 1.1 },
  boucleD: { a: -2, s: 1.04 },
  sens: 1,
  cote: 1,
  angleEtiquette: -5,
};

function defMotif(id, type, couleur, angle) {
  const debut = `<pattern id="${id}" patternUnits="userSpaceOnUse"`;
  switch (type) {
    case 'pois':
      return `${debut} width="14" height="14"><circle cx="3.5" cy="3.5" r="2.1" fill="${couleur}"/><circle cx="10.5" cy="10.5" r="2.1" fill="${couleur}"/></pattern>`;
    case 'rayures':
      return `${debut} width="11" height="11" patternTransform="rotate(${angle})"><rect width="4.4" height="11" fill="${couleur}"/></pattern>`;
    case 'chevrons':
      return `${debut} width="16" height="11"><path d="M-1 9.5 8 3l9 6.5" fill="none" stroke="${couleur}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></pattern>`;
    case 'etoiles':
      return `${debut} width="22" height="22"><path d="M5.5 1.4l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1z" fill="${couleur}"/><path d="M16.5 13.2l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z" fill="${couleur}"/></pattern>`;
    default:
      return '';
  }
}

/**
 * Les dégradés partagés par tous les paquets (à injecter une fois dans la page) :
 * volume, ombres, grain du papier, satin des trois rubans.
 */
export function definitionsPaquets() {
  const satin = (id, R, vertical) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 1 : 0}" y2="${vertical ? 0 : 1}">` +
    `<stop offset="0" stop-color="${R.sombre}"/><stop offset=".16" stop-color="${R.c}"/>` +
    `<stop offset=".32" stop-color="${R.clair}"/><stop offset=".42" stop-color="${R.clair}"/>` +
    `<stop offset=".58" stop-color="${R.c}"/>` +
    `<stop offset=".86" stop-color="${R.c}"/><stop offset="1" stop-color="${R.sombre}"/></linearGradient>`;
  return (
    `<linearGradient id="pq-volume" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF3DC" stop-opacity=".2"/><stop offset=".2" stop-color="#FFF3DC" stop-opacity="0"/><stop offset=".55" stop-color="#1A0D08" stop-opacity="0"/><stop offset="1" stop-color="#1A0D08" stop-opacity=".34"/></linearGradient>` +
    `<linearGradient id="pq-jour" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3DC" stop-opacity=".1"/><stop offset=".45" stop-color="#1A0D08" stop-opacity="0"/><stop offset="1" stop-color="#1A0D08" stop-opacity=".3"/></linearGradient>` +
    `<linearGradient id="pq-dessus" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFF6E2" stop-opacity=".34"/><stop offset="1" stop-color="#FFF6E2" stop-opacity=".1"/></linearGradient>` +
    `<linearGradient id="pq-ombre-haut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A0D08" stop-opacity=".55"/><stop offset=".4" stop-color="#1A0D08" stop-opacity=".2"/><stop offset="1" stop-color="#1A0D08" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="pq-medaillon" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#27665A"/><stop offset=".6" stop-color="#17443E"/><stop offset="1" stop-color="#0D2B28"/></radialGradient>` +
    `<linearGradient id="pq-or" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBE9A8"/><stop offset=".45" stop-color="#D9B048"/><stop offset=".7" stop-color="#F3D987"/><stop offset="1" stop-color="#A9812A"/></linearGradient>` +
    `<radialGradient id="pq-ombre-sol"><stop offset="0" stop-color="#140A08" stop-opacity=".7"/><stop offset=".6" stop-color="#140A08" stop-opacity=".35"/><stop offset="1" stop-color="#140A08" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="pq-ombre-noeud"><stop offset="0" stop-color="#1A0D08" stop-opacity=".45"/><stop offset="1" stop-color="#1A0D08" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="pq-lueur-grad"><stop offset="0" stop-color="#FFE7B8" stop-opacity=".95"/><stop offset=".35" stop-color="#E9B95C" stop-opacity=".6"/><stop offset="1" stop-color="#E9B95C" stop-opacity="0"/></radialGradient>` +
    `<pattern id="pq-grain" width="48" height="48" patternUnits="userSpaceOnUse"><image href="img/grain.png" width="48" height="48"/></pattern>` +
    RUBANS.map(
      (R, i) =>
        satin(`pq-ruban-v${i}`, R, true) +
        satin(`pq-ruban-h${i}`, R, false) +
        `<radialGradient id="pq-boucle${i}" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="${R.clair}"/><stop offset=".5" stop-color="${R.c}"/><stop offset="1" stop-color="${R.sombre}"/></radialGradient>`,
    ).join('')
  );
}

/** Les huit paquets peints (`img/paquet-N.webp`) : largeur et hauteur de chaque image. */
const PEINTS = [[320, 351], [320, 348], [320, 351], [320, 345], [320, 350], [320, 349], [320, 364], [320, 361]];

/**
 * Renvoie le SVG d'un paquet (chaîne) : une image peinte, son ombre, sa lueur d'ouverture,
 * et sa marque. `id` doit être unique dans la page, `etiquette` est le texte du médaillon
 * (numéro ou « ? »), `nom` remplace le médaillon par une étiquette au prénom,
 * `nu` retire toute marque (les paquets de décor au pied du sapin).
 */
export function svgPaquet(v, { id, etiquette = '', nom = '', nu = false }) {
  const k = (v.peint ?? 0) % PEINTS.length;
  const [pw, ph] = PEINTS[k];
  const echelle = Math.min(94 / pw, 118 / ph);
  const iw = pw * echelle;
  const ih = ph * echelle;
  const x = 60 - iw / 2;
  const y = 126 - ih;
  const cx = 60;
  const by = y + ih * 0.42; // le haut de la boîte, sous le nœud
  const tx = cx + iw * 0.25;
  const ty = 126 - ih * 0.27;
  const grand = etiquette.length === 1 && Number.isNaN(Number(etiquette));

  const marque = nu
    ? ''
    : nom
      ? `<g class="pq-etiquette">
<path d="M${tx - 15} ${ty - 1}Q${tx - 12} ${(ty + by) / 2} ${tx - 16} ${by + 1}" fill="none" stroke="#F3E9D2" stroke-width="1" stroke-linecap="round" opacity=".9"/>
<g transform="translate(${tx} ${ty}) rotate(-7)">
<path d="M-23-5l7-8H24v26h-40l-7-8z" transform="translate(.8 1.6)" fill="#0A1A18" opacity=".3"/>
<path d="M-23-5l7-8H24v26h-40l-7-8z" fill="#F6EBD6" stroke="#D9B048" stroke-width="1.1" stroke-linejoin="round"/>
<circle cx="-15.5" r="2.2" fill="#3A2A1C" opacity=".8"/>
<text class="pq-nom" x="5" y="5.6" text-anchor="middle">${nom}</text>
</g>
</g>`
      : `<g class="pq-etiquette" transform="translate(${tx} ${ty})">
<circle cx=".8" cy="1.6" r="15" fill="#0A1A18" opacity=".35"/>
<circle r="15" fill="url(#pq-medaillon)"/>
<circle r="14.2" fill="none" stroke="url(#pq-or)" stroke-width="1.6"/>
<circle r="11.6" fill="none" stroke="#E2C478" stroke-width=".5" opacity=".6"/>
<text class="pq-numero${grand ? ' pq-numero-grand' : ''}" y="${grand ? 6.6 : 5.6}" text-anchor="middle">${etiquette}</text>
</g>`;

  return `<svg class="pq" viewBox="6 2 108 130" aria-hidden="true" focusable="false" style="--sens:${v.sens ?? 1}" data-id="${id}">
<ellipse cx="60" cy="125" rx="${iw * 0.56}" ry="5.5" fill="url(#pq-ombre-sol)"/>
<g class="pq-lueur">
<ellipse cx="60" cy="${by - 6}" rx="${iw * 0.78}" ry="40" fill="url(#pq-lueur-grad)"/>
<path d="M60 ${by}l-11-52h7zM60 ${by}l19-44 5 3.4zM60 ${by}l-34-36 4.4-4z" fill="#FFD08A" opacity=".35"/>
</g>
<image class="pq-image" href="img/paquet-${k + 1}.webp" x="${x}" y="${y}" width="${iw}" height="${ih}"/>
<g class="pq-lueur">
<path d="M${cx - 26} ${y - 2}l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4zM${cx + 28} ${y + 6}l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1zM${cx + 4} ${y - 12}l1 2.4 2.4 1-2.4 1-1 2.400-1-2.400-2.400-1 2.400-1z" fill="#FFE7B8"/>
</g>
${marque}
</svg>`;
}

/** Crée l'élément SVG d'un paquet. Le balisage est entièrement produit ici. */
export function creerPaquet(v, options) {
  const gabarit = document.createElement('template');
  gabarit.innerHTML = svgPaquet(v, options).trim();
  return gabarit.content.firstElementChild;
}
