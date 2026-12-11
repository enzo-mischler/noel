// La pièce : la fenêtre qui donne sur le village, la cheminée, le sapin.
// Fenêtre, cheminée et sapin sont des images peintes ; ici, on y loge ce qui bouge (neige, feu).
// Tout le balisage est interne au site, donc injecté tel quel.

/** Une bougie. `l` et `h` : largeur et hauteur de la cire, en unités de bougie. */
function bougie(l, h) {
  return `<span class="bougie" style="--l:${l};--h:${h}"><i class="bougie-halo"></i><i class="flamme-bougie"></i><i class="bougie-meche"></i><i class="bougie-cire"></i></span>`;
}

const groupe = (bougies, classe = '') =>
  `<div class="bougies ${classe}">${bougies.map(([l, h]) => bougie(l, h)).join('')}</div>`;

/**
 * La fenêtre : un cadre peint (image détourée, vitres percées) posé sur la vue du village
 * (une peinture), où la neige tombe et que la buée voile.
 */
export function fenetre() {
  return `<div class="vitre vitre-peinte">
<div class="vue-village"></div>
<canvas class="neige"></canvas>
<div class="reflet"></div>
<canvas class="buee"></canvas>
<div class="givre"></div>
</div>
<img class="image-peinte" src="img/fenetre.webp" alt="" width="900" height="1044" decoding="async">
<img class="image-peinte eclat" src="img/fenetre.webp" alt="" width="900" height="1044" decoding="async">`;
}

const BRAISES = [
  [46, 14, 0],
  [52, -20, -0.73],
  [40, 26, -1.46],
  [58, -8, -2.19],
  [49, 4, -2.92],
];

/**
 * La cheminée : une image peinte (brique, manteau, guirlande, chaussette, bougies),
 * avec le feu animé dans son foyer. `milieu` : ce qui s'accroche au manteau.
 */
export function cheminee({ milieu = '', decorative = false } = {}) {
  const role = decorative ? '' : ' role="img" aria-label="Un feu de bois dans la cheminée"';
  return `<div class="lueur-feu"><div class="vacille"></div></div>
<div class="cheminee-peinte">
<img class="image-peinte" src="img/cheminee.webp" alt="" width="1100" height="830" decoding="async">
<img class="image-peinte eclat" src="img/cheminee.webp" alt="" width="1100" height="830" decoding="async">
<div class="foyer">
<div class="foyer-feux"${role}><div class="foyer-ravive">
<div class="feu feu-milieu"></div><div class="feu feu-gauche"></div><div class="feu feu-droite"></div>
</div></div>
${BRAISES.map(([x, dx, t]) => `<span class="braise" style="left:${x}%;--dx:${dx}px;animation-delay:${t}s"></span>`).join('')}
<div class="buches"></div>
</div>
${milieu ? `<div class="manteau-milieu">${milieu}</div>` : ''}
</div>`;
}

/** Un petit sapin en pot, enneigé et illuminé (image peinte). */
export function sapinDecore() {
  return `<img src="img/sapin-pot.webp" alt="" width="320" height="541" decoding="async"><img class="eclat-pose" src="img/sapin-pot.webp" alt="" width="320" height="541" decoding="async">`;
}

/** Une couronne de sapin à nœud rouge (image peinte). */
export function couronne() {
  return `<img src="img/couronne.webp" alt="" width="320" height="349" decoding="async"><img class="eclat-pose" src="img/couronne.webp" alt="" width="320" height="349" decoding="async">`;
}

/** Le bonhomme de neige qui vient saluer depuis le bord de l'écran (image peinte). */
export function bonhomme() {
  return `<img src="img/bonhomme.webp" alt="" width="420" height="627" decoding="async">`;
}

/**
 * Le sapin de la pièce : une image peinte (générée puis détourée, `img/sapin.webp`).
 * La seconde copie, en fusion « écran », fait respirer les lumières.
 */
export function sapinInterieur() {
  return `<img src="img/sapin.webp" alt="" width="760" height="1374" decoding="async"><img class="sapin-eclat" src="img/sapin.webp" alt="" width="760" height="1374" decoding="async">`;
}
