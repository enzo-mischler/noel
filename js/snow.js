// Neige sur canvas, derrière la vitre, en trois plans : lointain (petit, lent), moyen, proche (gros, flou).
// Flocons pré-dessinés puis drawImage, DPR plafonné à 2, delta plafonné à 50 ms,
// pause quand l'onglet ou la fenêtre est caché, redimensionnement sans réinitialisation.

const PLANS = [
  { part: 0.56, r: [0.6, 1.1], chute: [10, 18], derive: 5, vent: 0.5, alpha: [0.35, 0.6], flou: false },
  { part: 0.32, r: [1.1, 1.9], chute: [18, 30], derive: 9, vent: 0.8, alpha: [0.55, 0.85], flou: false },
  { part: 0.12, r: [2.6, 4.4], chute: [34, 52], derive: 14, vent: 1.25, alpha: [0.22, 0.42], flou: true },
];

const entre = ([min, max]) => min + Math.random() * (max - min);

function creerSprite(flou) {
  const taille = 64;
  const c = document.createElement('canvas');
  c.width = c.height = taille;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2);
  if (flou) {
    d.addColorStop(0, 'rgba(232,238,247,.9)');
    d.addColorStop(0.35, 'rgba(232,238,247,.45)');
    d.addColorStop(1, 'rgba(232,238,247,0)');
  } else {
    d.addColorStop(0, 'rgba(232,238,247,1)');
    d.addColorStop(0.45, 'rgba(232,238,247,.92)');
    d.addColorStop(1, 'rgba(232,238,247,0)');
  }
  g.fillStyle = d;
  g.fillRect(0, 0, taille, taille);
  return c;
}

export function lancerNeige(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const sprites = { net: creerSprite(false), flou: creerSprite(true) };
  let largeur = 0;
  let hauteur = 0;
  let flocons = [];
  let image = 0;
  let dernier = 0;
  let temps = Math.random() * 100;
  let visible = false;

  function nouveauFlocon(plan, enHaut = false) {
    const p = PLANS[plan];
    return {
      plan,
      x: Math.random() * largeur,
      y: enHaut ? -12 : Math.random() * hauteur,
      r: entre(p.r),
      chute: entre(p.chute),
      phase: Math.random() * Math.PI * 2,
      rythme: 0.35 + Math.random() * 0.6,
      alpha: entre(p.alpha),
    };
  }

  function ajusterNombre() {
    const cible = Math.round(Math.min(170, Math.max(50, (largeur * hauteur) / 2400)));
    PLANS.forEach((p, plan) => {
      const voulu = Math.round(cible * p.part);
      const actuels = flocons.filter((f) => f.plan === plan);
      if (actuels.length > voulu) {
        let aRetirer = actuels.length - voulu;
        flocons = flocons.filter((f) => f.plan !== plan || aRetirer-- <= 0);
      }
      for (let i = actuels.length; i < voulu; i++) flocons.push(nouveauFlocon(plan));
    });
    flocons.sort((a, b) => a.plan - b.plan);
  }

  function dimensionner() {
    const l = Math.round(canvas.clientWidth);
    const h = Math.round(canvas.clientHeight);
    if (!l || !h) {
      visible = false;
      arreter();
      return;
    }
    visible = true;
    if (l !== largeur || h !== hauteur) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (largeur && hauteur) {
        for (const f of flocons) {
          f.x *= l / largeur;
          f.y *= h / hauteur;
        }
      }
      largeur = l;
      hauteur = h;
      canvas.width = Math.round(l * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ajusterNombre();
      dessiner();
    }
    demarrer();
  }

  function dessiner() {
    ctx.clearRect(0, 0, largeur, hauteur);
    for (const f of flocons) {
      const p = PLANS[f.plan];
      const x = f.x + Math.sin(temps * f.rythme + f.phase) * p.derive;
      const demi = f.r * (p.flou ? 1.6 : 2);
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(p.flou ? sprites.flou : sprites.net, x - demi, f.y - demi, demi * 2, demi * 2);
    }
    ctx.globalAlpha = 1;
  }

  function avancer(dt) {
    temps += dt;
    const vent = 9 + Math.sin(temps * 0.13) * 7;
    for (const f of flocons) {
      const p = PLANS[f.plan];
      f.y += f.chute * dt;
      f.x += vent * p.vent * dt;
      if (f.y > hauteur + 14) {
        f.y = -12;
        f.x = Math.random() * largeur;
      }
      if (f.x > largeur + 30) f.x -= largeur + 60;
      else if (f.x < -30) f.x += largeur + 60;
    }
  }

  function boucle(maintenant) {
    const dt = Math.min(maintenant - dernier, 50) / 1000;
    dernier = maintenant;
    avancer(dt);
    dessiner();
    image = requestAnimationFrame(boucle);
  }

  function arreter() {
    cancelAnimationFrame(image);
    image = 0;
  }

  function demarrer() {
    if (image || !visible || calme.matches || document.hidden) return;
    dernier = performance.now();
    image = requestAnimationFrame(boucle);
  }

  // La fenêtre apparaît, disparaît ou change de taille avec la page.
  new ResizeObserver(dimensionner).observe(canvas);
  dimensionner();

  document.addEventListener('visibilitychange', () => (document.hidden ? arreter() : demarrer()));
  calme.addEventListener?.('change', () => {
    if (calme.matches) {
      arreter();
      dessiner(); // Une image figée.
    } else {
      demarrer();
    }
  });
}
