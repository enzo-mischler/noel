// Le son de la pièce : le crépitement du feu et une boîte à musique qui joue deux airs de Noël
// du domaine public (« Douce nuit », « Mon beau sapin »). Tout est synthétisé, aucun fichier.
//
// Le son est actif par défaut, mais un navigateur ne laisse rien jouer avant un premier geste :
// il démarre donc au premier clic, toucher ou appui de touche, où qu'il soit.
// Les choix (feu, musique) sont retenus d'une visite à l'autre.

const CLE = 'avent:son';
const force = (n) => 0.62 + (0.38 * n) / 24;

// --- Partitions -------------------------------------------------------------------
// Mélodie : [note, durée en temps]. Accords : un par mesure de trois temps.
const DEMI_TONS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function frequence(nom) {
  const m = /^([A-G])(b?)(\d)$/.exec(nom);
  const demi = DEMI_TONS[m[1]] - (m[2] ? 1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * 2 ** ((demi - 69) / 12);
}

export const AIRS = [
  {
    // Douce nuit (Franz Gruber, 1818), en do.
    tempo: 92,
    levee: 0,
    melodie: [
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3], ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['D5', 2], ['D5', 1], ['B4', 3], ['C5', 2], ['C5', 1], ['G4', 3],
      ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1], ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1], ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', 0.5], ['B4', 1], ['C5', 3], ['E5', 3],
      ['C5', 1.5], ['G4', 0.5], ['E4', 1], ['G4', 1.5], ['F4', 0.5], ['D4', 1], ['C4', 3],
    ],
    accords: 'C C C C G G C C F F C C F F C C G G C C C G C'.split(' '),
  },
  {
    // Mon beau sapin (air traditionnel allemand, XVIe siècle), en fa.
    tempo: 104,
    levee: 1,
    melodie: [
      ['C4', 1],
      ['F4', 0.75], ['F4', 0.25], ['F4', 1], ['G4', 1], ['A4', 0.75], ['A4', 0.25], ['A4', 1.5], ['A4', 0.5],
      ['G4', 0.5], ['A4', 0.5], ['Bb4', 1], ['E4', 1], ['G4', 1], ['F4', 1], ['C4', 1],
      ['F4', 0.75], ['F4', 0.25], ['F4', 1], ['G4', 1], ['A4', 0.75], ['A4', 0.25], ['A4', 1.5], ['A4', 0.5],
      ['G4', 0.5], ['A4', 0.5], ['Bb4', 1], ['E4', 1], ['G4', 1], ['F4', 1], [null, 0.5], ['C5', 0.5],
      ['C5', 0.5], ['A4', 0.5], ['D5', 1.5], ['C5', 0.5], ['C5', 0.5], ['Bb4', 0.5], ['Bb4', 1.5], ['Bb4', 0.5],
      ['Bb4', 0.5], ['G4', 0.5], ['C5', 1.5], ['Bb4', 0.5], ['Bb4', 0.5], ['A4', 0.5], ['A4', 1], ['C4', 1],
      ['F4', 0.75], ['F4', 0.25], ['F4', 1], ['G4', 1], ['A4', 0.75], ['A4', 0.25], ['A4', 1.5], ['A4', 0.5],
      ['G4', 0.5], ['A4', 0.5], ['Bb4', 1], ['E4', 1], ['G4', 1], ['F4', 2],
    ],
    accords: 'F F C F F F C F F Bb C F F F C F'.split(' '),
  },
];

const BASSES = { C: ['C3', 'G3', 'E4'], G: ['G2', 'D3', 'B3'], F: ['F2', 'C3', 'A3'], Bb: ['Bb2', 'F3', 'D4'] };

/** Met un air à plat : une liste de notes datées (en temps), mélodie et accompagnement. */
function deplier(air) {
  const notes = [];
  let t = 0;
  for (const [nom, duree] of air.melodie) {
    if (nom) notes.push({ t, f: frequence(nom), force: 0.5, tenue: 1.3 + duree * 0.5 });
    t += duree;
  }
  air.accords.forEach((accord, mesure) => {
    BASSES[accord].forEach((nom, temps) => {
      notes.push({ t: air.levee + mesure * 3 + temps, f: frequence(nom), force: temps ? 0.12 : 0.2, tenue: 2.2 });
    });
  });
  notes.sort((a, b) => a.t - b.t);
  const longueur = Math.max(t, air.levee + air.accords.length * 3);
  return { notes, longueur, seconde: 60 / air.tempo };
}

function lirePreferences() {
  try {
    const p = JSON.parse(localStorage.getItem(CLE) ?? '{}');
    return { feu: p.feu !== false, musique: p.musique !== false };
  } catch {
    return { feu: true, musique: true };
  }
}

export function creerSon({ surChangement } = {}) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const etat = lirePreferences();
  const airs = AIRS.map(deplier);
  let ctx = null;
  let maitre = null;
  let ouverts = 0;

  function retenir() {
    try {
      localStorage.setItem(CLE, JSON.stringify(etat));
    } catch {
      // Stockage indisponible : le choix vaudra pour cette visite.
    }
    surChangement?.({ ...etat });
  }

  // --- Le feu ---------------------------------------------------------------------
  let blanc = null;
  let souffle = null;
  let sourceFeu = null;
  let sortieFeu = null;
  let minuterieFeu = 0;

  function reglerSouffle() {
    if (souffle) souffle.gain.setTargetAtTime(0.1 + 0.22 * force(ouverts), ctx.currentTime, 0.6);
  }

  function allumerFeu() {
    if (!ctx || sourceFeu) return;
    const fe = ctx.sampleRate;
    // Le souffle : un bruit brun, en boucle.
    const fond = ctx.createBuffer(1, fe * 3, fe);
    const d = fond.getChannelData(0);
    let dernier = 0;
    for (let i = 0; i < d.length; i++) {
      dernier = (dernier + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = dernier * 3.2;
    }
    // Les crépitements : de très courts éclats de bruit blanc filtré.
    blanc = ctx.createBuffer(1, Math.round(fe * 0.08), fe);
    const b = blanc.getChannelData(0);
    for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;

    sourceFeu = ctx.createBufferSource();
    sourceFeu.buffer = fond;
    sourceFeu.loop = true;
    const grave = ctx.createBiquadFilter();
    grave.type = 'lowpass';
    grave.frequency.value = 380;
    souffle = ctx.createGain();
    souffle.gain.value = 0;
    sortieFeu = ctx.createGain();
    sortieFeu.gain.value = 0;
    sortieFeu.gain.setTargetAtTime(0.9, ctx.currentTime, 0.5);
    sourceFeu.connect(grave);
    grave.connect(souffle);
    souffle.connect(sortieFeu);
    sortieFeu.connect(maitre);
    sourceFeu.start();
    reglerSouffle();
    planifierFeu();
  }

  function crepiter(fort) {
    if (!ctx || !sourceFeu || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const coups = fort ? 6 : Math.random() < 0.18 ? 2 + Math.floor(Math.random() * 3) : 1;
    for (let k = 0; k < coups; k++) {
      const s = ctx.createBufferSource();
      s.buffer = blanc;
      s.playbackRate.value = 0.5 + Math.random() * 1.2;
      const bande = ctx.createBiquadFilter();
      bande.type = 'bandpass';
      bande.frequency.value = 900 + Math.random() * 4200;
      bande.Q.value = 0.8 + Math.random() * 2;
      const g = ctx.createGain();
      const debut = t + k * (0.012 + Math.random() * 0.05);
      const duree = 0.008 + Math.random() * Math.random() * 0.06;
      const ampli = (0.12 + Math.random() * 0.5) * force(ouverts) * (fort ? 1.3 : 1);
      g.gain.setValueAtTime(0.0001, debut);
      g.gain.exponentialRampToValueAtTime(ampli, debut + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
      s.connect(bande);
      bande.connect(g);
      g.connect(sortieFeu);
      s.start(debut);
      s.stop(debut + duree + 0.02);
    }
  }

  function planifierFeu() {
    clearTimeout(minuterieFeu);
    minuterieFeu = setTimeout(
      () => {
        crepiter(false);
        planifierFeu();
      },
      30 + (Math.random() * Math.random() * 700) / force(ouverts),
    );
  }

  function eteindreFeu() {
    clearTimeout(minuterieFeu);
    if (!sourceFeu) return;
    const source = sourceFeu;
    const sortie = sortieFeu;
    sourceFeu = null;
    souffle = null;
    sortie.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => {
      try {
        source.stop();
        sortie.disconnect();
      } catch {
        // Déjà arrêtée.
      }
    }, 900);
  }

  // --- La boîte à musique -------------------------------------------------------
  let sortieMusique = null;
  let echo = null;
  let minuterieMusique = 0;
  let lecture = null; // { air, debut, rang }

  /** Une lame de boîte à musique : attaque sèche, résonance qui s'éteint. */
  function lame(f, quand, intensite, tenue) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, quand);
    g.gain.exponentialRampToValueAtTime(intensite, quand + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, quand + tenue);
    g.connect(sortieMusique);
    g.connect(echo);
    for (const [rapport, part, duree] of [[1, 1, tenue], [2, 0.32, tenue * 0.6], [5.4, 0.07, 0.18]]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * rapport;
      const p = ctx.createGain();
      p.gain.value = part;
      o.connect(p);
      p.connect(g);
      o.start(quand);
      o.stop(quand + duree + 0.05);
    }
  }

  function avancerMusique() {
    if (!lecture || ctx.state !== 'running') return;
    const horizon = ctx.currentTime + 1.5;
    for (;;) {
      const air = airs[lecture.air];
      if (lecture.rang >= air.notes.length) {
        // Un silence, puis l'air suivant.
        lecture = { air: (lecture.air + 1) % airs.length, debut: lecture.debut + (air.longueur + 5) * air.seconde, rang: 0 };
        continue;
      }
      const note = air.notes[lecture.rang];
      const quand = lecture.debut + note.t * air.seconde;
      if (quand > horizon) break;
      if (quand >= ctx.currentTime - 0.05) lame(note.f * 2, Math.max(quand, ctx.currentTime), note.force, note.tenue);
      lecture.rang++;
    }
  }

  // --- La chanson de fond : l'extrait officiel, en boucle, fondu à ses deux bouts -----
  // Si l'extrait ne se charge pas (hors ligne), la boîte à musique reprend son rôle.
  const CHANSON =
    'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0a/59/f2/0a59f205-382d-f0a0-32ac-e7a61ad840d0/mzaf_7929677222644259686.plus.aac.p.m4a';
  let tampon = null; // promesse du son décodé
  let chanson = null; // { source, gain } pendant la lecture
  let musiqueVoulue = false;

  function chargerChanson() {
    tampon ??= fetch(CHANSON)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`extrait : ${r.status}`))))
      .then((octets) => new Promise((ok, ko) => ctx.decodeAudioData(octets, ok, ko)))
      .then((b) => {
        const fondu = Math.min(Math.floor(b.sampleRate * 1.6), b.length >> 1);
        for (let c = 0; c < b.numberOfChannels; c++) {
          const d = b.getChannelData(c);
          for (let i = 0; i < fondu; i++) {
            d[i] *= i / fondu;
            d[d.length - 1 - i] *= i / fondu;
          }
        }
        return b;
      });
    return tampon;
  }

  function lancerMusique() {
    if (!ctx || musiqueVoulue) return;
    musiqueVoulue = true;
    chargerChanson().then(
      (b) => {
        if (!musiqueVoulue || chanson) return;
        const source = ctx.createBufferSource();
        source.buffer = b;
        source.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        gain.gain.setTargetAtTime(0.4, ctx.currentTime, 0.5);
        source.connect(gain);
        gain.connect(maitre);
        source.start();
        chanson = { source, gain };
      },
      (erreur) => {
        console.error(erreur);
        tampon = null;
        if (musiqueVoulue) lancerBoite();
      },
    );
  }

  function arreterMusique() {
    musiqueVoulue = false;
    if (chanson) {
      const { source, gain } = chanson;
      chanson = null;
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      setTimeout(() => {
        source.stop();
        gain.disconnect();
      }, 1200);
    }
    arreterBoite();
  }

  function lancerBoite() {
    if (!ctx || lecture) return;
    sortieMusique = ctx.createGain();
    sortieMusique.gain.value = 0.2;
    // Un peu d'espace : un écho court, étouffé.
    echo = ctx.createDelay(1);
    echo.delayTime.value = 0.31;
    const retour = ctx.createGain();
    retour.gain.value = 0.28;
    const voile = ctx.createBiquadFilter();
    voile.type = 'lowpass';
    voile.frequency.value = 2400;
    const partEcho = ctx.createGain();
    partEcho.gain.value = 0.3;
    echo.connect(voile);
    voile.connect(retour);
    retour.connect(echo);
    voile.connect(partEcho);
    partEcho.connect(sortieMusique);
    sortieMusique.connect(maitre);
    lecture = { air: 0, debut: ctx.currentTime + 1.2, rang: 0 };
    avancerMusique();
    minuterieMusique = setInterval(avancerMusique, 200);
  }

  function arreterBoite() {
    clearInterval(minuterieMusique);
    if (!lecture) return;
    lecture = null;
    const sortie = sortieMusique;
    sortie.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    setTimeout(() => sortie.disconnect(), 1500);
  }

  // --- Démarrage au premier geste ------------------------------------------------
  function appliquer() {
    if (!ctx) return;
    if (etat.feu) allumerFeu();
    else eteindreFeu();
    if (etat.musique) lancerMusique();
    else arreterMusique();
  }

  const GESTES = ['pointerup', 'click', 'keydown', 'touchend'];
  function premierGeste() {
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      maitre = ctx.createGain();
      maitre.gain.value = 0.85;
      maitre.connect(ctx.destination);
    }
    ctx.resume().then(() => {
      if (ctx.state !== 'running') return;
      for (const g of GESTES) removeEventListener(g, premierGeste, true);
      appliquer();
    });
  }
  for (const g of GESTES) addEventListener(g, premierGeste, true);

  // Onglet caché : tout se tait, et reprend là où il s'était arrêté.
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (etat.feu || etat.musique) ctx.resume();
  });

  return {
    disponible: Boolean(AC),
    etat: () => ({ ...etat }),
    /** Active ou coupe une voie : 'feu' ou 'musique'. */
    basculer(voie, actif = !etat[voie]) {
      etat[voie] = actif;
      retenir();
      appliquer();
    },
    /** Le bouton du coin : tout couper, ou tout remettre. */
    basculerTout() {
      const actif = !(etat.feu || etat.musique);
      etat.feu = actif;
      etat.musique = actif;
      retenir();
      appliquer();
    },
    /** Le feu suit le nombre de paquets ouverts. */
    regler(n) {
      ouverts = n;
      reglerSouffle();
    },
    /** Une chanson joue dans la feuille : la pièce se fait discrète. */
    sourdine(oui) {
      if (ctx && maitre) maitre.gain.setTargetAtTime(oui ? 0.08 : 0.85, ctx.currentTime, 0.25);
    },
    /** Un ruban vient de céder. */
    raviver() {
      crepiter(true);
    },
  };
}
