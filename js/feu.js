// Le feu de la cheminée, côté image : il grandit avec le nombre de paquets ouverts
// et se ravive à chaque ruban dénoué. Le crépitement est dans son.js.

const force = (n) => 0.62 + (0.38 * n) / 24;

export function creerFeu({ cheminee }) {
  const foyer = cheminee.querySelector('.foyer-feux');
  const ravive = cheminee.querySelector('.foyer-ravive');
  const lueur = cheminee.querySelector('.lueur-feu');
  let minuterie = 0;

  return {
    /** Règle la taille du feu sur le nombre de paquets ouverts. */
    regler(n) {
      const f = force(n);
      foyer.style.transform = `scale(${f.toFixed(3)})`;
      lueur.style.opacity = (0.35 + 0.65 * f).toFixed(2);
    },
    /** Un ruban vient de céder : le feu prend un coup de vif. */
    raviver() {
      ravive.classList.remove('ravive');
      void ravive.offsetWidth;
      ravive.classList.add('ravive');
      clearTimeout(minuterie);
      minuterie = setTimeout(() => ravive.classList.remove('ravive'), 1700);
    },
  };
}
