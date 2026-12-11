// La feuille d'un paquet : saisie du mot, puis carte du cadeau.
// S'appuie sur <dialog> : showModal() fournit le piège à focus, Échap et l'arrière-plan inerte.
import { T } from './textes.js';
import { allures, creerPaquet } from './paquet.js';

const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));

export function creerModale({ essayer, relire, surOuverture, sourdine = () => {}, sonCoupe = () => false }) {
  const racine = document.documentElement;
  const dialogue = document.getElementById('modale');
  const loge = document.getElementById('modale-paquet');
  const logeEtincelles = document.getElementById('etincelles');
  const zonePaquet = loge.parentElement;
  const croix = document.getElementById('modale-fermer');
  const annonce = document.getElementById('modale-annonce');

  const vueSerrure = document.getElementById('vue-serrure');
  const titre = document.getElementById('modale-titre');
  const libelle = document.getElementById('mot-libelle');
  const champ = document.getElementById('champ');
  const saisie = document.getElementById('mot');
  const message = document.getElementById('mot-message');
  const denouer = document.getElementById('denouer');

  const vueCarte = document.getElementById('vue-carte');
  const carteNumero = document.getElementById('carte-numero');
  const carteReussite = document.getElementById('carte-reussite');
  const carteTitre = document.getElementById('carte-titre');
  const carteTexte = document.getElementById('carte-texte');
  const refermer = document.getElementById('refermer');
  const cartePhoto = document.getElementById('carte-photo');
  const carteMusique = document.getElementById('carte-musique');
  const musiqueLecture = document.getElementById('musique-lecture');
  const musiqueTitre = document.getElementById('musique-titre');
  const musiqueArtiste = document.getElementById('musique-artiste');
  const musiqueLien = document.getElementById('musique-lien');

  // --- La chanson d'un paquet : un extrait qui démarre à l'ouverture ---------------
  // iOS n'autorise la lecture que dans un geste : on « bénit » le lecteur au toucher
  // (un silence), il pourra ensuite jouer l'extrait une fois le paquet déchiffré.
  const lecteur = new Audio();
  lecteur.preload = 'none';
  let beni = false;
  let silence = null;
  function benir() {
    if (beni) return;
    beni = true;
    try {
      if (!silence) {
        const n = 2205; // 50 ms à 44,1 kHz, 8 bits mono
        const o = new Uint8Array(44 + n).fill(128);
        const v = new DataView(o.buffer);
        const ecrire = (i, t) => [...t].forEach((c, k) => v.setUint8(i + k, c.charCodeAt(0)));
        ecrire(0, 'RIFF'); v.setUint32(4, 36 + n, true); ecrire(8, 'WAVEfmt ');
        v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, 44100, true); v.setUint32(28, 44100, true); v.setUint16(32, 1, true);
        v.setUint16(34, 8, true); ecrire(36, 'data'); v.setUint32(40, n, true);
        silence = URL.createObjectURL(new Blob([o], { type: 'audio/wav' }));
      }
      lecteur.src = silence;
      lecteur.play().catch(() => {});
    } catch {
      // Pas de son : la carte garde son bouton et son lien.
    }
  }
  function montrerLecture() {
    const joue = !lecteur.paused && !lecteur.ended && lecteur.dataset.extrait === '1';
    musiqueLecture.setAttribute('aria-pressed', String(joue));
    musiqueLecture.setAttribute('aria-label', joue ? 'Mettre l’extrait en pause' : 'Écouter l’extrait');
    carteMusique.classList.toggle('joue', joue);
    sourdine(joue);
  }
  function jouer() {
    lecteur.play().then(montrerLecture, montrerLecture);
  }
  function taire() {
    lecteur.pause();
    lecteur.dataset.extrait = '';
    montrerLecture();
  }
  for (const e of ['play', 'pause', 'ended']) lecteur.addEventListener(e, montrerLecture);
  musiqueLecture.addEventListener('click', () => (lecteur.paused || lecteur.ended ? jouer() : lecteur.pause()));

  function poserMusique(m) {
    const ok = m && typeof m.extrait === 'string' && m.extrait.startsWith('https://');
    carteMusique.hidden = !ok;
    if (!ok) return taire();
    musiqueTitre.textContent = m.titre || '';
    musiqueArtiste.textContent = m.artiste || '';
    const lien = typeof m.lien === 'string' && m.lien.startsWith('https://music.apple.com/');
    musiqueLien.hidden = !lien;
    if (lien) musiqueLien.href = m.lien;
    lecteur.dataset.extrait = '1';
    lecteur.src = m.extrait;
    if (!sonCoupe()) jouer();
    else montrerLecture();
  }

  // --- L'album d'un paquet : des photos à faire défiler du doigt --------------------
  const carteAlbum = document.getElementById('carte-album');
  const albumPiste = document.getElementById('album-piste');
  const albumCompte = document.getElementById('album-compte');
  const albumAvant = document.getElementById('album-avant');
  const albumApres = document.getElementById('album-apres');
  const rangAlbum = () => Math.round(albumPiste.scrollLeft / Math.max(1, albumPiste.clientWidth));
  function compterAlbum() {
    const total = albumPiste.childElementCount;
    const rang = Math.min(total - 1, Math.max(0, rangAlbum()));
    albumCompte.textContent = `${rang + 1} / ${total}`;
    albumAvant.disabled = rang === 0;
    albumApres.disabled = rang === total - 1;
  }
  function tournerAlbum(pas) {
    albumPiste.scrollTo({ left: (rangAlbum() + pas) * albumPiste.clientWidth, behavior: calme() ? 'auto' : 'smooth' });
  }
  albumPiste.addEventListener('scroll', compterAlbum, { passive: true });
  albumAvant.addEventListener('click', () => tournerAlbum(-1));
  albumApres.addEventListener('click', () => tournerAlbum(1));
  albumPiste.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') tournerAlbum(-1);
    else if (e.key === 'ArrowRight') tournerAlbum(1);
  });
  function poserAlbum(photos) {
    const ok = Array.isArray(photos) ? photos.filter((p) => typeof p === 'string' && p.startsWith('data:image/')) : [];
    carteAlbum.hidden = ok.length === 0;
    albumPiste.replaceChildren(
      ...ok.map((src, i) => {
        const vue = document.createElement('div');
        vue.className = 'album-vue';
        const img = document.createElement('img');
        img.src = src;
        img.alt = `Photo ${i + 1} sur ${ok.length}`;
        img.decoding = 'async';
        img.draggable = false;
        vue.append(img);
        return vue;
      }),
    );
    if (!ok.length) return;
    albumPiste.scrollLeft = 0;
    compterAlbum();
  }

  let jour = 0;
  let declencheur = null;
  let jeton = 0; // invalide les suites asynchrones d'une feuille déjà refermée
  let occupe = false;
  let rates = 0;
  let appuiDehors = false;

  function dire(texte, ton = 'erreur') {
    message.textContent = texte;
    message.dataset.ton = ton;
    saisie.setAttribute('aria-invalid', texte && ton === 'erreur' ? 'true' : 'false');
    // Clavier ouvert, la feuille peut dépasser : le message et le bouton doivent rester visibles.
    if (texte) denouer.scrollIntoView({ block: 'nearest' });
  }

  function patienter(oui) {
    occupe = oui;
    denouer.disabled = oui;
    saisie.readOnly = oui;
    denouer.textContent = oui ? T.patience : T.denouer;
    if (oui) denouer.setAttribute('aria-label', T.patienceLue);
    else denouer.removeAttribute('aria-label');
    vueSerrure.setAttribute('aria-busy', String(oui));
  }

  function secouer() {
    if (calme()) return;
    champ.classList.remove('secoue');
    void champ.offsetWidth;
    champ.classList.add('secoue');
  }

  function montrerSerrure() {
    vueCarte.hidden = true;
    vueSerrure.hidden = false;
    vueSerrure.classList.remove('s-efface');
    zonePaquet.classList.remove('est-ouvert', 'se-denoue', 'eclot');
    dialogue.setAttribute('aria-labelledby', 'modale-titre');
    titre.textContent = T.titrePaquet(jour);
    libelle.textContent = T.libelleMot(jour);
    saisie.value = '';
    dire('');
    patienter(false);
  }

  function montrerCarte(cadeau, { frais }) {
    vueSerrure.hidden = true;
    vueCarte.hidden = false;
    zonePaquet.classList.remove('se-denoue');
    zonePaquet.classList.add('est-ouvert');
    dialogue.setAttribute('aria-labelledby', 'carte-titre');
    carteNumero.textContent = T.titrePaquet(jour);
    carteReussite.hidden = !frais;
    // textContent uniquement : le contenu des cadeaux n'est jamais interprété comme du HTML.
    carteTitre.textContent = cadeau ? cadeau.titre : '';
    carteTexte.textContent = cadeau ? cadeau.texte : '';
    const image = cadeau && typeof cadeau.image === 'string' && cadeau.image.startsWith('data:image/');
    cartePhoto.hidden = !image;
    if (image) cartePhoto.src = cadeau.image;
    else cartePhoto.removeAttribute('src');
    poserAlbum(cadeau ? cadeau.album : null);
    if (cadeau) poserMusique(cadeau.musique);
    else carteMusique.hidden = true;
    vueCarte.classList.toggle('en-attente', !cadeau);
    vueCarte.classList.remove('monte');
    if (cadeau) {
      void vueCarte.offsetWidth;
      vueCarte.classList.add('monte');
      carteTitre.focus({ preventScroll: true });
    }
  }

  function etincelles() {
    if (calme() || typeof logeEtincelles.animate !== 'function') return;
    const teintes = ['#E9B95C', '#FFD08A', '#FFE7B8', '#C9A24B'];
    for (let i = 0; i < 22; i++) {
      const e = document.createElement('span');
      e.className = 'etincelle';
      const angle = -Math.PI / 2 + (i / 21 - 0.5) * Math.PI * 1.6 + (Math.random() - 0.5) * 0.3;
      const portee = 70 + Math.random() * 95;
      const taille = i % 3 === 2 ? 5 + Math.random() * 4 : 9 + Math.random() * 12;
      if (i % 3 === 2) e.style.clipPath = 'circle(50%)';
      e.style.width = e.style.height = `${taille}px`;
      e.style.background = teintes[i % teintes.length];
      logeEtincelles.append(e);
      const dx = Math.cos(angle) * portee;
      const dy = Math.sin(angle) * portee;
      e.animate(
        [
          { transform: 'translate(-50%, -50%) scale(.3) rotate(0deg)', opacity: 0 },
          { opacity: 1, offset: 0.15 },
          { opacity: 1, offset: 0.55 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 48}px)) scale(1) rotate(${90 + Math.random() * 120}deg)`, opacity: 0 },
        ],
        { duration: 1000 + Math.random() * 700, delay: Math.random() * 220, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' },
      ).finished.then(() => e.remove(), () => e.remove());
    }
  }

  async function reveler(cadeau) {
    const j = jeton;
    surOuverture(jour);
    annonce.textContent = T.reussite;
    if (calme()) return montrerCarte(cadeau, { frais: true });
    vueSerrure.classList.add('s-efface');
    zonePaquet.classList.add('se-denoue'); // le paquet frémit, de plus en plus fort (650 ms)
    await attendre(650);
    if (j !== jeton) return;
    zonePaquet.classList.remove('se-denoue');
    zonePaquet.classList.add('est-ouvert', 'eclot'); // il bondit, la lumière jaillit
    navigator.vibrate?.([18, 40, 30]);
    etincelles();
    await attendre(620);
    if (j !== jeton) return;
    montrerCarte(cadeau, { frais: true });
  }

  async function soumettre(evenement) {
    evenement.preventDefault();
    if (occupe) return;
    benir();
    const j = jeton;
    patienter(true);
    let resultat;
    try {
      resultat = await essayer(jour, saisie.value);
    } catch (erreur) {
      console.error(erreur);
      resultat = { type: 'technique' };
    }
    if (j !== jeton) return;

    if (resultat.type === 'ok') {
      saisie.blur(); // le clavier se range : toute la place pour l'ouverture
      occupe = true; // plus de saisie pendant l'ouverture
      denouer.textContent = T.denouer;
      return reveler(resultat.cadeau);
    }
    patienter(false);
    switch (resultat.type) {
      case 'vide':
        dire(T.champVide);
        saisie.focus();
        break;
      case 'autre':
        dire(T.autrePaquet(resultat.jour), 'indice');
        saisie.focus();
        saisie.select();
        break;
      case 'faux':
        dire(T.erreurs[rates++ % T.erreurs.length]);
        secouer();
        saisie.focus();
        saisie.select();
        break;
      case 'non-securise':
        dire(T.nonSecurise);
        break;
      default:
        dire(T.erreurTechnique);
    }
  }

  function fermer() {
    if (!dialogue.open || dialogue.classList.contains('se-ferme')) return;
    if (calme()) return dialogue.close();
    dialogue.classList.add('se-ferme');
    setTimeout(() => dialogue.open && dialogue.close(), 190);
  }

  // Le clavier virtuel d'iOS recouvre le bas de l'écran sans le redimensionner :
  // on remonte la feuille de la hauteur masquée.
  function suivreClavier() {
    const vv = window.visualViewport;
    if (!vv) return;
    const masque = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    dialogue.style.setProperty('--clavier', `${Math.round(masque)}px`);
    // Peu de hauteur visible (clavier ouvert, iOS comme Android) : la feuille se tasse.
    dialogue.classList.toggle('a-l-etroit', vv.height < 520);
  }
  window.visualViewport?.addEventListener('resize', suivreClavier);
  window.visualViewport?.addEventListener('scroll', suivreClavier);

  vueSerrure.addEventListener('submit', soumettre);
  saisie.addEventListener('input', () => message.textContent && dire(''));
  champ.addEventListener('animationend', () => champ.classList.remove('secoue'));
  croix.addEventListener('click', fermer);
  refermer.addEventListener('click', fermer);
  dialogue.addEventListener('cancel', (e) => {
    e.preventDefault();
    fermer();
  });
  // showModal() rend le reste de la page inerte, mais Tab peut encore sortir vers
  // l'interface du navigateur : on boucle explicitement dans la feuille.
  dialogue.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const cibles = [...dialogue.querySelectorAll('button, input, a[href]')].filter(
      (el) => !el.disabled && el.getClientRects().length > 0,
    );
    if (!cibles.length) return;
    const premier = cibles[0];
    const dernier = cibles[cibles.length - 1];
    const actif = document.activeElement;
    if (e.shiftKey && (actif === premier || !cibles.includes(actif))) {
      e.preventDefault();
      dernier.focus();
    } else if (!e.shiftKey && (actif === dernier || !cibles.includes(actif))) {
      e.preventDefault();
      premier.focus();
    }
  });
  dialogue.addEventListener('pointerdown', (e) => {
    appuiDehors = e.target === dialogue;
  });
  dialogue.addEventListener('click', (e) => {
    if (e.target === dialogue && appuiDehors) fermer();
  });
  dialogue.addEventListener('close', () => {
    jeton++;
    occupe = false;
    dialogue.classList.remove('se-ferme');
    racine.classList.remove('modale-ouverte');
    logeEtincelles.replaceChildren();
    zonePaquet.classList.remove('eclot');
    taire();
    poserAlbum(null);
    annonce.textContent = '';
    declencheur?.focus({ preventScroll: true });
    declencheur = null;
  });

  return {
    /** Ouvre la feuille du paquet `n`. `dejaOuvert` : on montre directement la carte. */
    async ouvrir(n, bouton, dejaOuvert) {
      if (dialogue.open) return;
      jour = n;
      if (dejaOuvert) benir();
      declencheur = bouton;
      const j = ++jeton;
      loge.replaceChildren(creerPaquet(allures()[n - 1], { id: 'modale', etiquette: String(n) }));
      if (dejaOuvert) montrerCarte(null, { frais: false });
      else montrerSerrure();

      racine.classList.add('modale-ouverte');
      dialogue.showModal();
      suivreClavier();
      if (!dejaOuvert) return saisie.focus();

      croix.focus();
      let cadeau = null;
      let panne = false;
      try {
        cadeau = await relire(n);
      } catch (erreur) {
        console.error(erreur);
        panne = true;
      }
      if (j !== jeton) return;
      if (cadeau) return montrerCarte(cadeau, { frais: false });
      // Le mot mémorisé n'ouvre plus ce paquet : il redevient verrouillé, sans bruit.
      montrerSerrure();
      if (panne) dire(T.erreurTechnique);
      saisie.focus();
    },
  };
}
