// Première visite : le paquet au nom de Léa, puis le parchemin et ses feuillets.
import { FEUILLETS, T } from './textes.js';
import { ALLURE_INTRO, alea, creerPaquet } from './paquet.js';

const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const attendre = (ms) => new Promise((ok) => setTimeout(ok, calme() ? Math.min(ms, 60) : ms));

const PAS_MOT = 55; // ms entre deux mots
const FONDU_MOT = 420;

export function creerIntro({ surFin }) {
  const secIntro = document.getElementById('intro');
  const cadeau = document.getElementById('intro-cadeau');
  const logePaquet = document.getElementById('intro-paquet');
  const secRecit = document.getElementById('recit');
  const parchemin = document.getElementById('parchemin');
  const feuille = document.getElementById('feuille');
  const pages = document.getElementById('pages');
  const points = document.getElementById('points');
  const lu = document.getElementById('recit-lu');
  const suite = document.getElementById('recit-suite');
  const passer = document.getElementById('recit-passer');

  let page = 0;
  let enApparition = false;
  let minuterie = 0;
  let passeDemande = false; // « Passer » cliqué pendant le déroulé
  let occupe = false; // une transition d'entrée ou de sortie est en cours

  // --- Construction des feuillets -------------------------------------------------
  FEUILLETS.forEach((texte, i) => {
    const p = document.createElement('p');
    p.className = 'page';
    let rang = 0;
    const mots = texte.split(' ');
    mots.forEach((mot, j) => {
      if (i === 0 && j === 0) {
        const lettrine = document.createElement('span');
        lettrine.className = 'mot lettrine';
        lettrine.style.setProperty('--i', rang);
        lettrine.textContent = mot[0];
        p.append(lettrine);
        mot = mot.slice(1);
      }
      const span = document.createElement('span');
      span.className = 'mot';
      span.style.setProperty('--i', rang++);
      span.textContent = mot;
      p.append(span, j < mots.length - 1 ? ' ' : '');
    });
    p.dataset.mots = String(rang);
    pages.append(p);

    const point = document.createElement('span');
    point.className = 'point';
    points.append(point);
  });

  // Bords irréguliers du parchemin : un polygone dentelé, stable d'une visite à l'autre.
  {
    const r = alea(1843);
    const gauche = [];
    const droite = [];
    for (let y = 0; y <= 100; y += 4) {
      gauche.push(`${(r() * 1.5).toFixed(2)}% ${y}%`);
      droite.push(`${(100 - r() * 1.5).toFixed(2)}% ${y}%`);
    }
    feuille.style.clipPath = `polygon(${[...gauche, ...droite.reverse()].join(',')})`;
  }

  // --- Feuillets ---------------------------------------------------------------------
  function afficher(n) {
    page = n;
    clearTimeout(minuterie);
    [...pages.children].forEach((p, i) => {
      p.classList.toggle('active', i === n);
      p.classList.remove('joue', 'complet');
    });
    [...points.children].forEach((pt, i) => {
      pt.classList.toggle('passe', i < n);
      pt.classList.toggle('courant', i === n);
    });
    const dernier = n === FEUILLETS.length - 1;
    suite.textContent = dernier ? T.voirPaquets : T.tourner;
    suite.classList.toggle('bouton-plein', dernier);
    lu.textContent = `${T.feuillet(n + 1, FEUILLETS.length)} ${FEUILLETS[n]}`;

    const courante = pages.children[n];
    if (calme()) {
      courante.classList.add('complet');
      enApparition = false;
      return;
    }
    void courante.offsetWidth; // relance l'animation si on revient sur un feuillet
    courante.classList.add('joue');
    enApparition = true;
    minuterie = setTimeout(completer, Number(courante.dataset.mots) * PAS_MOT + FONDU_MOT);
  }

  function completer() {
    clearTimeout(minuterie);
    enApparition = false;
    pages.children[page].classList.add('complet');
  }

  /** Le geste unique. `parBouton` : seul le bouton peut quitter le dernier feuillet. */
  function avancer(parBouton) {
    if (occupe) return;
    if (enApparition) return completer();
    if (page < FEUILLETS.length - 1) return afficher(page + 1);
    if (parBouton) terminer();
  }

  // --- Entrées et sortie ------------------------------------------------------------
  async function derouler() {
    occupe = true;
    secIntro.hidden = true;
    secRecit.hidden = false;
    secRecit.classList.remove('sort');
    [...pages.children].forEach((p) => p.classList.remove('active', 'joue', 'complet'));
    [...points.children].forEach((pt) => pt.classList.remove('passe', 'courant'));
    suite.textContent = T.tourner;
    suite.classList.remove('bouton-plein');
    parchemin.style.setProperty('--h', `${feuille.offsetHeight}px`);
    parchemin.classList.remove('s-enroule');
    parchemin.classList.add('se-deroule');
    window.scrollTo(0, 0);
    await attendre(820);
    occupe = false;
    if (passeDemande) {
      passeDemande = false;
      return terminer();
    }
    afficher(0);
    suite.focus({ preventScroll: true });
  }

  async function terminer() {
    if (occupe) return;
    occupe = true;
    clearTimeout(minuterie);
    enApparition = false;
    parchemin.style.setProperty('--h', `${feuille.offsetHeight}px`);
    parchemin.classList.remove('se-deroule');
    parchemin.classList.add('s-enroule');
    secRecit.classList.add('sort');
    await attendre(560);
    secRecit.hidden = true;
    parchemin.classList.remove('s-enroule');
    occupe = false;
    surFin();
  }

  async function ouvrirCadeau() {
    if (occupe) return;
    occupe = true;
    cadeau.disabled = true;
    secIntro.classList.add('presse');
    await attendre(120);
    secIntro.classList.remove('presse');
    secIntro.classList.add('saute');
    await attendre(640);
    secIntro.classList.add('sort');
    await attendre(280);
    occupe = false;
    await derouler();
  }

  cadeau.addEventListener('click', ouvrirCadeau);
  feuille.addEventListener('click', () => avancer(false));
  suite.addEventListener('click', () => avancer(true));
  // « Passer » pendant le déroulé : on s'en souvient, plutôt que d'avaler le clic.
  passer.addEventListener('click', () => {
    if (occupe && !secRecit.hidden && !secRecit.classList.contains('sort')) passeDemande = true;
    terminer();
  });

  return {
    /** Première visite : le paquet « ? ». */
    montrerCadeau() {
      logePaquet.replaceChildren(creerPaquet(ALLURE_INTRO, { id: 'intro', etiquette: '?', nom: 'Léa' }));
      secIntro.classList.remove('presse', 'saute', 'sort');
      cadeau.disabled = false;
      secRecit.hidden = true;
      secIntro.hidden = false;
    },
    /** « Relire l'histoire » : le parchemin directement. */
    rejouer() {
      return derouler();
    },
  };
}
