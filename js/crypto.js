// Chiffrement des cadeaux. Ce module est importé tel quel par Node (build, tests)
// et par le navigateur : il ne dépend que de WebCrypto, TextEncoder et btoa/atob.

export const ITERATIONS = 310_000;
export const BLOC = 512;

const encodeur = new TextEncoder();
const decodeur = new TextDecoder();

/** Ramène un mot saisi à sa forme canonique : « Noël ! » devient « noel ». */
export function normaliser(mot) {
  return String(mot ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]/g, '');
}

/** Octets vers base64, par blocs pour ne pas saturer la pile d'appels. */
export function versBase64(octets) {
  let binaire = '';
  const pas = 0x8000;
  for (let i = 0; i < octets.length; i += pas) {
    binaire += String.fromCharCode.apply(null, octets.subarray(i, i + pas));
  }
  return btoa(binaire);
}

export function depuisBase64(texte) {
  const binaire = atob(texte);
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
  return octets;
}

/** Complète avec des espaces jusqu'à un multiple de BLOC octets (masque la taille). */
export function completer(octets) {
  const taille = Math.max(1, Math.ceil(octets.length / BLOC)) * BLOC;
  const sortie = new Uint8Array(taille).fill(0x20);
  sortie.set(octets);
  return sortie;
}

function aad(jour) {
  return encodeur.encode(`jour:${jour}`);
}

/** Dérive la clé AES d'un mot (normalisé ici) avec le sel global. */
export async function deriverCle(mot, sel, iterations = ITERATIONS) {
  const octetsSel = typeof sel === 'string' ? depuisBase64(sel) : sel;
  const base = await crypto.subtle.importKey(
    'raw',
    encodeur.encode(normaliser(mot)),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: octetsSel, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Chiffre { titre, texte } pour un jour donné. Renvoie { iv, ct } en base64. */
export async function chiffrer(cle, jour, cadeau) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const clair = completer(
    encodeur.encode(
      JSON.stringify({
        titre: cadeau.titre,
        texte: cadeau.texte,
        musique: cadeau.musique, // facultatifs : absents du JSON s'ils ne sont pas fournis
        image: cadeau.image,
        album: cadeau.album,
        lot: cadeau.lot,
      }),
    ),
  );
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: aad(jour) },
    cle,
    clair,
  );
  return { iv: versBase64(iv), ct: versBase64(new Uint8Array(ct)) };
}

/** Déchiffre un jour. Lève une OperationError si la clé n'est pas la bonne. */
export async function dechiffrer(cle, jour, entree) {
  const clair = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: depuisBase64(entree.iv), additionalData: aad(jour) },
    cle,
    depuisBase64(entree.ct),
  );
  return JSON.parse(decodeur.decode(clair));
}

/**
 * Tente d'ouvrir un jour. Renvoie le cadeau, ou null si le mot n'est pas le bon.
 * Seule une OperationError veut dire « mauvais mot » : toute autre erreur remonte.
 */
export async function ouvrir(cle, jour, entree) {
  try {
    return await dechiffrer(cle, jour, entree);
  } catch (erreur) {
    if (erreur && erreur.name === 'OperationError') return null;
    throw erreur;
  }
}

/** Cherche quel jour cette clé ouvre (1 à 24), ou null. */
export async function trouverJour(cle, jours, saufJour = 0) {
  for (let i = 0; i < jours.length; i++) {
    const jour = i + 1;
    if (jour === saufJour) continue;
    if (await ouvrir(cle, jour, jours[i])) return jour;
  }
  return null;
}
