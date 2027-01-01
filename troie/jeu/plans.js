// Ce que partagent les scènes filmées : le mouvement de la caméra, et la lumière de l'aube.
import { hauteur } from './monde.js';

const mel = (a, b, t) => a + (b - a) * t;
// un plan de film : deux vues, et un seul mouvement de l'une à l'autre, très lent et toujours du même train. Il ne s'arrête jamais net : passé son temps, il s'éteint
export const lent = (t, T, a, b) => { const u = Math.max(0, t / T), e = u < 1 ? u : 1 + .35 * (1 - Math.exp((1 - u) / .35)), v = (p, q) => p.map((n, i) => mel(n, q[i], e)), P = [v(a[0], b[0]), v(a[1], b[1]), mel(a[2], b[2], e)]; P[0][1] = Math.max(P[0][1], hauteur(P[0][0], P[0][2]) + 1.4); return P; };
// l'aube, du côté du large : la lumière rase la mer, le soleil sort d'un banc de brume
export const AUBE = { aube: 1, dore: .7, brume: .0011, rayons: .5, air: [[.36, .31, .37], [.84, .44, .20], .0018, 90], astres: [[-.80, .40, .45], [-.854, .082, .52]] };
// une vue prise du personnage lui-même : d et c sont comptés depuis ses pieds, x à sa gauche, z devant lui
export const face = (f, d, c, fov) => { const k = Math.cos(f.cap), s = Math.sin(f.cap), P = v => [f.x + v[0] * k + v[2] * s, f.y + v[1], f.z - v[0] * s + v[2] * k]; return [P(d), P(c), fov]; };
// une direction du monde, comptée de la même façon
export const vers = (f, v) => { const k = Math.cos(f.cap), s = Math.sin(f.cap); return [v[0] * k + v[2] * s, v[1], -v[0] * s + v[2] * k]; };
