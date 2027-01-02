// La brise du soir, dans la scène où Thétis sort de la mer. Elle vient du large et va vers la plage : elle lui souffle donc dans le dos quand elle marche.
// Un seul vent pour la robe, les cheveux calculés et ceux des films. Il ne dépend que de l'heure de la scène : deux prises du même instant ont le même vent.
const S = Math.sin, C = Math.cos, doux = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
export const TOUR = 244 / 24; // le temps d'une attente filmée : passé l'arrivée, la brise revient au même point après ce tour, et un film qui boucle n'a pas de raccord
const CAP = Math.atan2(-3.5, -19.5), W = Math.PI * 2 / TOUR;
// t : l'heure de la scène, en secondes. Rend { x, z } : la vitesse de l'air, en mètres par seconde, dans le repère de la scène ; { dx, dz } : sa direction, de longueur 1 ; force : sa vitesse ; rafale : de 0 (creux) à 1 (plein souffle) ;
// eau : ce qu'il reste d'eau dans l'étoffe et les cheveux, de 1 (trempés) à 0 (secs) ; a : l'angle du tour, pour des tourbillons qui bouclent eux aussi
export function brise(t) {
  const a = W * t, b = .46 * S(a + 3.9) + .34 * S(2 * a + 1.1) + .22 * S(3 * a + 4.1) + .12 * S(5 * a + .7) + .07 * S(8 * a + 2.2), rafale = doux(.5 + .5 * b), cap = CAP + .15 * S(a + 2.6) + .08 * S(3 * a + .9) + .04 * S(7 * a + 3.3);
  const force = (.25 + .75 * doux((t - 15) / 9)) * (2.9 + 3.7 * rafale); // la mer retient son souffle tant qu'elle n'est pas debout, puis la brise se lève avec elle
  const dx = S(cap), dz = C(cap); return { x: dx * force, z: dz * force, dx, dz, force, rafale, eau: 1 - .88 * doux((t - 24) / 18), a };
}
