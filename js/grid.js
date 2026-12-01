// Les vingt-quatre paquets aux fenêtres de la façade, rangés comme sur le calendrier en carton,
// le compteur et le message final.
import { T } from './textes.js';
import { allures, creerPaquet } from './paquet.js';

/**
 * La place de chaque numéro, relevée sur le calendrier en carton (de haut en bas, de gauche à droite).
 * Pour corriger une case, il suffit d'échanger deux numéros ici.
 */
export const DISPOSITION = [
  [22, 0, 14, 9],
  [2, 0, 10, 3],
  [0, 24, 0, 17],
  [13, 1, 23, 5],
  [6, 21, 16, 19],
  [11, 12, 4, 18],
  [20, 7, 15, 8],
];

/**
 * L'étage peint, le même du haut en bas de la façade (pierre ivoire, fenêtres cintrées à cadre vert) :
 * l'image, et le bord gauche de chacune de ses quatre vitres (en % de la largeur).
 */
const ETAGE = { image: 'img/etage.webp', vitres: [7.14, 31.92, 56.58, 81.47] };

export function creerGrille({ store, jourDuJour, surChoix, surCompte }) {
  const section = document.getElementById('calendrier');
  const grille = document.getElementById('grille');
  const compteurVisible = document.getElementById('compteur-visible');
  const compteurLu = document.getElementById('compteur-lu');
  const final = document.getElementById('final');
  const boutons = new Map();
  const cases = [];

  allures().forEach((allure, i) => {
    const jour = i + 1;
    const li = document.createElement('li');
    li.style.setProperty('--ordre', i);
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'paquet';
    bouton.dataset.jour = String(jour);
    bouton.style.setProperty('--rot', `${allure.rot}deg`);
    bouton.style.setProperty('--dy', `${allure.dy}px`);
    const halo = document.createElement('span');
    halo.className = 'paquet-halo';
    bouton.append(halo, creerPaquet(allure, { id: `j${jour}`, etiquette: String(jour) }));
    bouton.addEventListener('click', () => surChoix(jour, bouton));
    // La fenêtre derrière le paquet : sombre tant qu'il est fermé, éclairée une fois ouvert.
    const baie = document.createElement('span');
    baie.className = 'baie';
    baie.setAttribute('aria-hidden', 'true');
    li.append(baie, bouton);
    cases.push(li);
    boutons.set(jour, bouton);
  });

  // La façade reprend la disposition du calendrier en carton : quatre fenêtres par étage,
  // les numéros dans le désordre. 0 : une fenêtre sans paquet (un sapin derrière la vitre).
  // Chaque étage est une image peinte dont les vitres sont percées : derrière, la fenêtre
  // sombre ou éclairée ; devant, le paquet posé sur le rebord enneigé.
  // Tous les étages sont identiques : la façade est uniforme.
  const etageres = DISPOSITION.map((rangee) => {
    const etage = ETAGE;
    const etagere = document.createElement('div');
    etagere.className = 'etagere etagere-pierre';
    const rang = document.createElement('ul');
    rangee.forEach((jour, c) => {
      let li;
      if (jour) {
        li = cases[jour - 1];
      } else {
        li = document.createElement('li');
        li.className = 'sans-paquet';
        li.setAttribute('aria-hidden', 'true');
        li.innerHTML = '<span class="baie baie-sapin"></span>';
      }
      li.style.setProperty('--x', `${etage.vitres[c]}%`);
      rang.append(li);
    });
    const image = document.createElement('img');
    image.className = 'etage-image';
    image.src = etage.image;
    image.alt = '';
    image.width = 1200;
    image.height = 514;
    image.decoding = 'async';
    etagere.append(rang, image);
    return etagere;
  });
  grille.replaceChildren(...etageres);

  function rafraichirPaquet(jour) {
    const bouton = boutons.get(jour);
    const ouvert = store.estOuvert(jour);
    const duJour = !ouvert && jour === jourDuJour;
    bouton.classList.toggle('est-ouvert', ouvert);
    bouton.parentElement.classList.toggle('allumee', ouvert);
    bouton.classList.toggle('du-jour', duJour);
    bouton.parentElement.classList.toggle('attend', duJour);
    bouton.setAttribute(
      'aria-label',
      ouvert ? T.paquetOuvert(jour) : duJour ? T.paquetDuJour(jour) : T.paquetVerrouille(jour),
    );
  }

  function rafraichirEntete() {
    const n = store.nombreOuverts();
    compteurVisible.textContent = T.compteur(n);
    compteurLu.textContent = T.compteurLu(n);
    final.hidden = n < 24;
    surCompte?.(n);
  }

  return {
    /** Affiche la grille. `cascade` : les paquets arrivent l'un après l'autre. */
    montrer({ cascade = false } = {}) {
      for (const jour of boutons.keys()) rafraichirPaquet(jour);
      rafraichirEntete();
      section.hidden = false;
      section.classList.toggle('cascade', cascade);
      if (cascade) setTimeout(() => section.classList.remove('cascade'), 1500);
    },
    cacher() {
      section.hidden = true;
    },
    rafraichir(jour) {
      rafraichirPaquet(jour);
      rafraichirEntete();
    },
    bouton: (jour) => boutons.get(jour),
  };
}
