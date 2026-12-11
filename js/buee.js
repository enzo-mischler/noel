// La buée sur la vitre : une image, qu'on essuie du doigt ou de la souris.
// Elle revient doucement tant qu'on ne touche plus à rien.

const IMAGE = 'img/buee.webp';
let chargement = null;

function charger() {
  chargement ??= new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = ko;
    img.src = IMAGE;
  });
  return chargement;
}

export async function poserBuee(canvas) {
  let img;
  try {
    img = await charger();
  } catch {
    return; // Pas de buée : la vitre reste claire.
  }
  const ctx = canvas.getContext('2d');
  const masque = document.createElement('canvas');
  const m = masque.getContext('2d');
  if (!ctx || !m) return;
  let pret = false;
  let dernierGeste = 0;

  function composer() {
    if (!pret) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(masque, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }

  function dimensionner() {
    const l = Math.round(canvas.clientWidth);
    const h = Math.round(canvas.clientHeight);
    if (!l || !h) {
      pret = false;
      return;
    }
    if (pret && l === canvas.width && h === canvas.height) return;
    canvas.width = masque.width = l;
    canvas.height = masque.height = h;
    pret = true;
    composer();
  }

  function essuyer(e) {
    if (!pret) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = ((e.clientX - r.left) / r.width) * canvas.width;
    const y = ((e.clientY - r.top) / r.height) * canvas.height;
    const rayon = Math.max(22, canvas.width * 0.045);
    const g = m.createRadialGradient(x, y, 0, x, y, rayon);
    g.addColorStop(0, 'rgba(0,0,0,.85)');
    g.addColorStop(0.55, 'rgba(0,0,0,.5)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = g;
    m.beginPath();
    m.arc(x, y, rayon, 0, Math.PI * 2);
    m.fill();
    dernierGeste = Date.now();
    composer();
  }

  canvas.addEventListener('pointermove', essuyer);
  canvas.addEventListener('pointerdown', essuyer);
  new ResizeObserver(dimensionner).observe(canvas);
  dimensionner();

  // La buée se reforme : on efface peu à peu le masque, pendant trente secondes après le dernier geste.
  setInterval(() => {
    if (!pret || !dernierGeste || Date.now() - dernierGeste > 30000 || document.hidden) return;
    m.globalCompositeOperation = 'destination-out';
    m.fillStyle = 'rgba(0,0,0,.018)';
    m.fillRect(0, 0, masque.width, masque.height);
    m.globalCompositeOperation = 'source-over';
    composer();
  }, 140);
}
