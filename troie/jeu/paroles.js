// Les visages parlent, sourient et se taisent. Chaque tête a des expressions sculptées (outils/personnages) ; ici, on dit lesquelles, et quand.
// Celui dont la bulle montre la phrase forme ses mots avec la bouche, lettre après lettre ; les autres l'écoutent, sourient, lèvent un sourcil.
import * as THREE from '../lib/three.module.min.js';
const R = Math.random, borne = (v, a, b) => v < a ? a : v > b ? b : v;

/* ----- côté carte graphique ----- */
export const FORMES = ['cligne', 'machoire', 'sourire', 'ou', 'large', 'serre', 'dents', 'leve', 'fronce'];
// les expressions, rangées dans une image : 16 points de la peau par ligne, deux cases par expression (déplacement, puis normale)
export function expressions(D, E) {
  const L = 16 * 18, H = Math.ceil(D.length / 4 / L), T = new Uint8Array(L * H * 4); T.set(new Uint8Array(D.buffer, D.byteOffset, D.length)); const t = new THREE.DataTexture(T, L, H); t.needsUpdate = true; return { uMor: { value: t }, uMorE: { value: new Float32Array(E) } };
}
// une paupière glisse sur l'œil sans jamais y entrer
export const PARLER = `{ int kV = int(aVie.w+.5); if(kV == 8 || kV == 2){ float hV = fract(sin(floor(iVar.w)*12.9898+4.1)*43758.5453), tV = uT+hV*61.; vec3 cO = vec3(pR.x < 0. ? -uOeil.x : uOeil.x, uOeil.yz);
 if(kV == 8){ float per = 3.1+hV*2.4, c = mod(tV, per), n = floor(tV/per), b = smoothstep(0., .08, c)*(1.-smoothstep(.11, .28, c)), c2 = c-.36; if(fract(n*.61803) > .88) b = max(b, smoothstep(0., .08, c2)*(1.-smoothstep(.11, .28, c2))); float lR = floor(iReg.w+.5); b = max(b, min(lR/63., 1.));
  float W[9]; vec4 eA = floor(iExp), eB = (iExp-eA)*1.004; eA /= 255.; W[0] = mix(clamp((lR-iReg.w)*.7, -.10, .16)+.05*smoothstep(.1, .8, sin(tV*.43+hV*9.)), 1., b); W[1] = eA.x; W[2] = eB.x; W[3] = eA.y; W[4] = eB.y; W[5] = eA.z; W[6] = eB.z; W[7] = eA.w; W[8] = eB.w;
  int rV = int(aVie.x+.5)+128*int(aVie.y+.5); ivec2 bV = ivec2((rV%16)*18, rV/16); vec3 dV = vec3(0.), mV = vec3(0.);
  for(int k = 0; k < 9; k++) if(abs(W[k]) > .004){ vec4 a = texelFetch(uMor, bV+ivec2(k*2, 0), 0)*255.-128., q = texelFetch(uMor, bV+ivec2(k*2+1, 0), 0)*255.-128.; dV += a.xyz*(uMorE[k]/127.*W[k]); mV += vec3(a.w, q.xy)*(W[k]/64.); }
  pR.xyz += dV; nR = normalize(nR+mV); vec3 q = pR.xyz-cO; float l = length(q); if(abs(W[0]) > .02 && l < .0143 && l > .0085 && q.z > -.002) pR.xyz = cO+q*(.0143/l); }
 else { float per = 1.7+hV*1.3, k = floor(tV/per), f = smoothstep(0., .09, tV-k*per); vec2 a0 = fract(sin(vec2(k-1., k+40.)*vec2(78.23, 39.42)+hV*50.)*9871.3)-.5, a1 = fract(sin(vec2(k, k+41.)*vec2(78.23, 39.42)+hV*50.)*9871.3)-.5, g = mix(a0, a1, f)*vec2(.10, .05)+vec2(iReg.z, floor(iReg.w+.5)-iReg.w); float ca = cos(g.x), sa = sin(g.x), cb = cos(g.y), sb = sin(g.y); mat3 mO = mat3(1.,0.,0., 0.,cb,sb, 0.,-sb,cb)*mat3(ca,0.,-sa, 0.,1.,0., sa,0.,ca); pR.xyz = cO+mO*(pR.xyz-cO); nR = mO*nR; } } }`;
// les héros gardent leurs yeux et leurs paupières d'avant ; seuls la bouche, les joues, les sourcils et la barbe suivent ces gestes-ci
export const PARLER_HEROS = PARLER.replace('kV == 8 || kV == 2', 'kV == 8');
export const DECL_PARLER = 'uniform sampler2D uMor; uniform float uMorE[9]; attribute vec4 iExp;';

/* ----- la bouche, lettre après lettre ----- */
// ordre : mâchoire, sourire, ou, large, serré, dents, sourcils levés, sourcils froncés
const V = { a: [.62, 0, 0, .12, 0, .10], e: [.34, 0, .06, .24, 0, .12], i: [.14, .06, 0, .55, 0, .22], o: [.42, 0, .58, 0, 0, 0], u: [.18, 0, .92, 0, 0, 0], ou: [.16, 0, 1, 0, 0, 0], on: [.28, 0, .72, 0, 0, 0], an: [.55, 0, .22, 0, 0, 0], m: [0, 0, .06, 0, .9, 0], f: [.08, 0, 0, .08, .30, .55], s: [.07, 0, 0, .30, 0, .55], ch: [.12, 0, .60, 0, 0, .45], l: [.24, 0, 0, .12, 0, .22], r: [.26, 0, .06, .06, 0, .12], k: [.28, 0, 0, .10, 0, .10], _: [.03, 0, 0, 0, 0, 0] };
const LETTRES = [[/^(eau|au|ô)/, 'o', .15], [/^(ou|où|oû)/, 'ou', .14], [/^(oi|oî)/, 'a', .16], [/^(on|om)(?![aeiouyéèê])/, 'on', .16], [/^(an|am|en|em)(?![aeiouyéèên m])/, 'an', .16], [/^(ai|ei|in|un|è|ê|é|ë)/, 'e', .13], [/^(eu|œu|œ)/, 'u', .14], [/^(ch|j|ge|gi)/, 'ch', .10], [/^(ph|f|v)/, 'f', .09], [/^(qu|c|k|g|q)/, 'k', .07], [/^[mbp]/, 'm', .09], [/^[sz]/, 's', .08], [/^[ltdn]/, 'l', .07], [/^r/, 'r', .07], [/^[aàâ]/, 'a', .14], [/^(e)(?=[\s,.;:!?»]|s\b|$)/, '_', .05], [/^e/, 'e', .11], [/^[iîïy]/, 'i', .12], [/^o/, 'o', .14], [/^[uùûü]/, 'u', .13], [/^[.!?…]/, '_', .46], [/^[,;:]/, '_', .30], [/^\s/, '_', .035]];
// la phrase devient une suite de positions de bouche, chacune à son heure
function dire_(txt) { const s = txt.toLowerCase().replace(/[«»"’'()-]/g, ' ').replace(/\s+/g, ' ').trim(), L = []; let t = .35; for (let i = 0; i < s.length;) { const q = s.slice(i, i + 4), f = LETTRES.find(f => f[0].test(q)); if (!f) { i++; continue; } const n = q.match(f[0])[0].length || 1; if (!(f[1] === L.at(-1)?.[1] && f[1] !== '_')) L.push([t, f[1], /[.!?…]/.test(q[0]) ? 1 : 0]); t += f[2]; i += n; } L.push([t, '_', 1]); return { L, fin: t, ton: /!\s*»?$/.test(txt) ? 1 : /\?\s*»?$/.test(txt) ? 2 : 0 }; }
// l'horloge des visages : celle de la partie s'arrête pendant une scène, la leur continue
export const heure = jeu => jeu.t + (jeu.tS || 0);
// la bulle qui s'affiche donne la parole (recitvue.js)
export function prendreParole(jeu, qui, txt) { jeu.parole = qui ? { qui, t: heure(jeu), ...dire_(txt) } : null; }

/* ----- les humeurs ----- */
const FEMMES = new Set('thetis idaia naiade dryade oreade charite baigneuse ondine galatee glauce cymodoce doris thalie'.split(' '));
const but = new Float32Array(8);
// remplit s[4..7] : les huit forces du visage, deux par nombre
export function exprimer(a, jeu, t, dt, part, s) {
  const g = a.T?.geo || a.geo, P = jeu.parole, e = a.vis_ ??= { w: new Float32Array(8), v: new Float32Array(8), h: new Float32Array(8), fin: 0, i: 0 }, belle = FEMMES.has(g); let parle = false; but.fill(0);
  if (P && (P.qui === g || P.qui === a.T?.nom) && t - P.t < P.fin + .3) {
    parle = true; const u = t - P.t, L = P.L; if (e.P !== P) { e.P = P; e.i = 0; } while (e.i < L.length - 1 && L[e.i + 1][0] <= u + .05) e.i++; const v = V[L[e.i][1]], n = L[Math.min(e.i + 1, L.length - 1)], m = u + .05 < L[0][0] ? V._ : v, k = .88 + .12 * Math.sin(u * 2.3); for (let i = 0; i < 6; i++) but[i] = m[i] * k;
    // la voix porte les sourcils : ils montent sur une question, un mot fort, puis retombent
    but[6] = Math.max(0, .22 * Math.sin(u * 1.7 + 1) + (P.ton === 2 && u > P.fin * .55 ? .45 : 0)); but[7] = P.ton === 1 && !belle ? .35 : Math.max(0, .12 * Math.sin(u * .9)); but[1] += belle ? .16 + .12 * Math.sin(u * .8) : .03;
  } else {
    if (t > e.fin || t < e.fin - 9) { const q = R(), h = e.h; h.fill(0); e.fin = t + 1.8 + R() * 3.4; if (belle) { if (q < .50) h[1] = .35 + R() * .45; else if (q < .68) { h[6] = .25 + R() * .35; h[1] = .15; } else if (q < .78) h[4] = .25; else h[1] = .08; } else if (q < .22) h[7] = .25 + R() * .35; else if (q < .36) h[6] = .2 + R() * .3; else if (q < .48) h[4] = .3; else if (q < .58) h[1] = .25; }
    but.set(e.h); if (P && t - P.t > P.fin && t - P.t < P.fin + 2.5 && P.qui === g && belle) but[1] = Math.max(but[1], .55);
  }
  // les muscles ont leur inertie : la bouche est vive, le sourire s'installe
  let q = Math.min(dt, .12); while (q > 0) { const d = Math.min(q, .02); q -= d; for (let i = 0; i < 8; i++) { const w = i === 1 ? 5 : i > 5 ? 7 : parle ? 26 : 9; e.v[i] += (w * w * (but[i] - e.w[i]) - 2 * w * e.v[i]) * d; e.w[i] += e.v[i] * d; } }
  if (dt > .6) { e.w.set(but); e.v.fill(0); } const w = e.w, f = i => borne(w[i] * part, 0, 1); for (let i = 0; i < 4; i++) s[4 + i] = Math.round(f(i * 2) * 255) + Math.min(f(i * 2 + 1), 1) * .996;
}
