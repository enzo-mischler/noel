// Point d'entrée : relie l'état local, le chiffrement, l'introduction, la grille et la feuille.
import { deriverCle, normaliser, ouvrir, trouverJour } from './crypto.js';
import { creerStore, stockageNavigateur } from './store.js';
import { creerIntro } from './intro.js';
import { creerGrille } from './grid.js';
import { creerModale } from './modale.js';
import { lancerNeige } from './snow.js';
import { T } from './textes.js';
import { bonhomme, cheminee, couronne, fenetre, sapinDecore, sapinInterieur } from './decor.js';
import { poserBuee } from './buee.js';
import { creerFeu } from './feu.js';
import { creerSon } from './son.js';
import { definitionsPaquets, svgPaquet } from './paquet.js';

const bandeau = document.getElementById('bandeau');
function avertir(texte) {
  bandeau.textContent = texte;
  bandeau.hidden = false;
}

async function demarrer() {
  document.getElementById('definitions-paquets').innerHTML = definitionsPaquets();

  // Le décor : interne au site, donc innerHTML sans risque. La fenêtre appartient à la pièce
  // de la première visite ; la cheminée existe deux fois (la pièce, puis la vitrine de la façade).
  document.getElementById('piece-fenetre').innerHTML = fenetre();
  document.getElementById('piece-cheminee').innerHTML = cheminee({ decorative: true });
  document.getElementById('piece-sapin').innerHTML = sapinInterieur();
  // D'autres paquets au pied du sapin : du décor, sans numéro, qu'on ne peut pas ouvrir.
  document.getElementById('piece-cadeaux').innerHTML = [1, 2, 3, 5]
    .map((k, i) => `<span class="cadeau-decor cadeau-decor-${i + 1}">${svgPaquet({ peint: k }, { id: `decor${i}`, nu: true })}</span>`)
    .join('');
  document.getElementById('cheminee').innerHTML = cheminee({
    milieu: `<button class="relire" id="relire" type="button">${T.relire}</button>`,
  });
  for (const e of document.querySelectorAll('.pied-sapin')) e.innerHTML = sapinDecore();
  for (const e of document.querySelectorAll('.bonhomme')) e.innerHTML = bonhomme();
  document.getElementById('couronne').innerHTML = couronne();
  for (const canvas of document.querySelectorAll('canvas.neige')) lancerNeige(canvas);
  for (const canvas of document.querySelectorAll('canvas.buee')) poserBuee(canvas);
  const feu = creerFeu({ cheminee: document.getElementById('cheminee') });

  // Le son : actif par défaut (il démarre au premier geste), un bouton dans le coin pour tout
  // couper, et deux interrupteurs près de la cheminée pour le feu et la musique.
  const boutonSon = document.getElementById('son');
  const boutonFeu = document.getElementById('son-feu');
  const boutonMusique = document.getElementById('son-musique');
  function montrerSon({ feu: f, musique: m }) {
    const actif = f || m;
    boutonSon.setAttribute('aria-pressed', String(actif));
    boutonSon.setAttribute('aria-label', actif ? T.couperSon : T.remettreSon);
    boutonSon.title = actif ? T.couperSon : T.remettreSon;
    boutonFeu.setAttribute('aria-pressed', String(f));
    boutonMusique.setAttribute('aria-pressed', String(m));
  }
  const son = creerSon({ surChangement: montrerSon });
  if (son.disponible) {
    montrerSon(son.etat());
    boutonSon.hidden = false;
    boutonSon.addEventListener('click', () => son.basculerTout());
    boutonFeu.addEventListener('click', () => son.basculer('feu'));
    boutonMusique.addEventListener('click', () => son.basculer('musique'));
  } else {
    document.getElementById('sons').hidden = true;
  }

  // --- Paramètres d'URL ---------------------------------------------------------
  const url = new URL(location.href);
  const store = creerStore(stockageNavigateur());
  if (url.searchParams.has('reset')) {
    store.effacer();
    url.searchParams.delete('reset');
    try {
      history.replaceState(null, '', url);
    } catch {
      // Sans importance.
    }
  }

  // --- Données chiffrées et garde de contexte ------------------------------------
  let data = null;
  try {
    ({ default: data } = await import('../data.js'));
    if (!data || !Array.isArray(data.days) || data.days.length !== 24) throw new Error('data.js invalide');
  } catch (erreur) {
    console.error(erreur);
    data = null;
    avertir(T.donneesAbsentes);
  }
  const securise = Boolean(globalThis.isSecureContext && globalThis.crypto?.subtle);
  if (!securise) avertir(T.nonSecurise);
  const pret = securise && data;

  // Une clé par mot, dérivée une seule fois (le sel est global).
  const cles = new Map();
  function cleDe(mot) {
    if (!cles.has(mot)) {
      const promesse = deriverCle(mot, data.salt, data.iter);
      promesse.catch(() => cles.delete(mot));
      cles.set(mot, promesse);
    }
    return cles.get(mot);
  }

  // --- Le paquet du jour : en décembre seulement (ou ?jour=12 pour un aperçu) ----
  const maintenant = new Date();
  let jourDuJour = maintenant.getMonth() === 11 && maintenant.getDate() <= 24 ? maintenant.getDate() : null;
  const apercu = Number(url.searchParams.get('jour'));
  if (Number.isInteger(apercu) && apercu >= 1 && apercu <= 24) jourDuJour = apercu;

  // --- Essayer un mot, relire un paquet ouvert -------------------------------------
  async function essayer(jour, saisie) {
    const mot = normaliser(saisie);
    if (!mot) return { type: 'vide' };
    if (!securise) return { type: 'non-securise' };
    if (!data) return { type: 'technique' };
    const cle = await cleDe(mot);
    const cadeau = await ouvrir(cle, jour, data.days[jour - 1]);
    if (cadeau) {
      store.marquerOuvert(jour, mot);
      // Tout de suite, même si la feuille a été fermée pendant le calcul :
      // la grille ne doit jamais contredire ce qui est mémorisé.
      grille.rafraichir(jour);
      feu.raviver();
      son.raviver();
      return { type: 'ok', cadeau };
    }
    const autre = await trouverJour(cle, data.days, jour);
    return autre ? { type: 'autre', jour: autre } : { type: 'faux' };
  }

  /** Redéchiffre un paquet ouvert. Si le mot mémorisé ne marche plus, l'entrée est purgée. */
  async function relire(jour) {
    const mot = store.motDe(jour);
    if (!mot || !pret) return null;
    const cadeau = await ouvrir(await cleDe(mot), jour, data.days[jour - 1]);
    if (!cadeau) {
      store.oublier(jour);
      grille.rafraichir(jour);
    }
    return cadeau;
  }

  /** Après un nouveau build, les mots mémorisés peuvent être périmés : on vérifie en fond. */
  async function verifierOuverts() {
    if (!pret) return;
    for (const jour of store.joursOuverts()) {
      try {
        await relire(jour);
      } catch (erreur) {
        console.error(erreur);
        return;
      }
    }
  }

  // --- Interface --------------------------------------------------------------------
  const modale = creerModale({
    essayer,
    relire,
    surOuverture: (jour) => {
      grille.rafraichir(jour);
      majLots();
    },
    sourdine: (oui) => son.sourdine(oui),
    sonCoupe: () => {
      const e = son.etat();
      return son.disponible && !e.feu && !e.musique;
    },
  });

  // Le carton des lots : les « bons pour » gagnés dans les paquets déjà ouverts.
  const lots = document.getElementById('lots');
  const lotsListe = document.getElementById('lots-liste');
  async function majLots() {
    if (!pret) return;
    const lignes = [];
    for (const jour of [...store.joursOuverts()].sort((a, b) => a - b)) {
      try {
        const mot = store.motDe(jour);
        const cadeau = mot && (await ouvrir(await cleDe(mot), jour, data.days[jour - 1]));
        if (cadeau?.lot) lignes.push([jour, cadeau.lot]);
      } catch (erreur) {
        console.error(erreur);
      }
    }
    lotsListe.replaceChildren(
      ...lignes.map(([jour, lot]) => {
        const li = document.createElement('li');
        const n = document.createElement('span');
        n.className = 'lots-numero';
        n.textContent = String(jour);
        li.append(n, lot);
        return li;
      }),
    );
    lots.hidden = lignes.length === 0;
  }

  const grille = creerGrille({
    store,
    jourDuJour,
    surChoix: (jour, bouton) => modale.ouvrir(jour, bouton, store.estOuvert(jour)),
    surCompte: (n) => {
      feu.regler(n);
      son.regler(n);
    },
  });

  const intro = creerIntro({
    surFin() {
      store.marquerIntroVue(); // seulement une fois arrivé sur la grille
      grille.montrer({ cascade: true });
      window.scrollTo(0, 0);
      document.getElementById('titre').focus({ preventScroll: true });
    },
  });

  document.getElementById('relire').addEventListener('click', () => {
    grille.cacher();
    intro.rejouer();
  });

  if (store.introVue) grille.montrer();
  else intro.montrerCadeau();

  verifierOuverts().then(majLots);
}

demarrer().catch((erreur) => {
  console.error(erreur);
  avertir(T.erreurTechnique);
});
