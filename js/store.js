// État local : localStorage["avent:v1"] = { intro: bool, ouverts: { "3": "motnormalise" } }.
// Tout accès au stockage est protégé : sans stockage (navigation privée, quota,
// JSON corrompu), le site fonctionne quand même le temps de la session.

const CLE = 'avent:v1';

function vide() {
  return { intro: false, ouverts: {} };
}

function assainir(brut) {
  const etat = vide();
  if (!brut || typeof brut !== 'object') return etat;
  etat.intro = brut.intro === true;
  if (brut.ouverts && typeof brut.ouverts === 'object') {
    for (const [jour, mot] of Object.entries(brut.ouverts)) {
      const n = Number(jour);
      if (Number.isInteger(n) && n >= 1 && n <= 24 && typeof mot === 'string' && mot) {
        etat.ouverts[String(n)] = mot;
      }
    }
  }
  return etat;
}

export function creerStore(stockage) {
  let etat = vide();

  try {
    const brut = stockage?.getItem(CLE);
    if (brut) etat = assainir(JSON.parse(brut));
  } catch {
    etat = vide();
  }

  function ecrire() {
    try {
      stockage?.setItem(CLE, JSON.stringify(etat));
    } catch {
      // Stockage indisponible : on garde l'état en mémoire.
    }
  }

  return {
    get introVue() {
      return etat.intro;
    },
    marquerIntroVue() {
      if (etat.intro) return;
      etat.intro = true;
      ecrire();
    },
    motDe(jour) {
      return etat.ouverts[String(jour)] ?? null;
    },
    estOuvert(jour) {
      return String(jour) in etat.ouverts;
    },
    joursOuverts() {
      return Object.keys(etat.ouverts).map(Number).sort((a, b) => a - b);
    },
    nombreOuverts() {
      return Object.keys(etat.ouverts).length;
    },
    marquerOuvert(jour, motNormalise) {
      etat.ouverts[String(jour)] = motNormalise;
      ecrire();
    },
    oublier(jour) {
      if (!(String(jour) in etat.ouverts)) return;
      delete etat.ouverts[String(jour)];
      ecrire();
    },
    effacer() {
      etat = vide();
      try {
        stockage?.removeItem(CLE);
      } catch {
        // Rien à faire.
      }
    },
  };
}

/** Renvoie localStorage s'il est utilisable, sinon null. */
export function stockageNavigateur() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
