// L'étoffe : un vrai tissu calculé. Jusqu'à cent cinquante points pesants liés par des fils qui ne s'allongent pas ; l'air pousse chaque carré selon l'angle où il le frappe,
// et les tourbillons nés derrière la hampe courent le long du drapeau. Rien n'est joué d'avance : par petit vent il pend et se plie, par grand vent il claque.
export const FX = 29, FY = 19, NF = FX * FY; // la maille dessinée, plus fine, passe en douceur par les points calculés
const H = 1 / 180, G = 9.81, K = 1.2, CN = 1.55, CT = .20, TAU = Math.PI * 2; // pas de temps ; pesanteur ; la moitié de la densité de l'air sur le poids de la toile ; prise de l'air de face, et par frottement
const has = n => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }, onde = t => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return has(i) + (has(i + 1) - has(i)) * u; };
// 0 le drapeau, tenu par sa hampe ; 1 la bannière, pendue à une barre contre un mur ; 2 la flamme, longue et effilée ; 3 l'étendard d'une troupe, petit, calculé à moins de points. [longueur, largeur, fils en long, fils en large]
export const SORTES = [[3, 2, 14, 9], [3, 2, 11, 7], [4.4, .95, 14, 4], [3, 2, 10, 6]];
const LIENS = SORTES.map(([L, W, NX, NY], s) => { // le patron de chaque étoffe : qui est lié à qui, à quelle distance, avec quelle raideur
  const PX = NX + 1, PY = NY + 1, N = PX * PY, R = new Float32Array(N * 2), large = u => s === 2 ? W * (1 - .74 * u) : W; for (let j = 0; j < PY; j++) for (let i = 0; i < PX; i++) { const u = i / NX; R[(j * PX + i) * 2] = u * L; R[(j * PX + i) * 2 + 1] = (j / NY - .5) * large(u); }
  const A = [], B = [], D = [], KA = [], KB = [], lien = (i, j, a, b, k) => { if (i < 0 || a < 0 || j < 0 || b < 0 || i > NX || a > NX || j > NY || b > NY) return; const p = j * PX + i, q = b * PX + a; if (!i && !a) return; A.push(p * 3); B.push(q * 3); D.push((R[p * 2] - R[q * 2]) ** 2 + (R[p * 2 + 1] - R[q * 2 + 1]) ** 2); KA.push(i ? k : 0); KB.push(a ? i ? k : k * 2 : 0); };
  for (let i = 0; i < NX; i++) for (let j = 0; j < PY; j++) lien(i, j, i + 1, j, 1); for (let j = 0; j < NY; j++) for (let i = 0; i < PX; i++) lien(i, j, i, j + 1, 1); // la trame et la chaîne
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { lien(i, j, i + 1, j + 1, .30); lien(i + 1, j, i, j + 1, .30); } // le biais cède un peu, comme le lin
  for (let j = 0; j < PY; j++) for (let i = 0; i < NX - 1; i++) lien(i, j, i + 2, j, .045); for (let j = 0; j < NY - 1; j++) for (let i = 0; i < PX; i++) lien(i, j, i, j + 2, .045); // et la toile n'aime pas les plis trop serrés
  // d'une maille à l'autre : chaque point dessiné se lit entre quatre points calculés
  const passer = (F, n) => { const I = new Uint8Array(F * 4), P = new Float32Array(F * 4); for (let f = 0; f < F; f++) { const x = f / (F - 1) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, w = [(-t + 2 * t * t - t * t * t) / 2, (2 - 5 * t * t + 3 * t * t * t) / 2, (t + 4 * t * t - 3 * t * t * t) / 2, (t * t * t - t * t) / 2]; if (!i) { w[1] += 2 * w[0]; w[2] -= w[0]; w[0] = 0; } if (i === n - 1) { w[2] += 2 * w[3]; w[1] -= w[3]; w[3] = 0; } for (let k = 0; k < 4; k++) { I[f * 4 + k] = Math.min(n, Math.max(0, i - 1 + k)); P[f * 4 + k] = w[k]; } } return [I, P]; };
  return { NX, NY, N, U: passer(FX, NX), V: passer(FY, NY), R, A: Uint16Array.from(A), B: Uint16Array.from(B), D: Float32Array.from(D), KA: Float32Array.from(KA), KB: Float32Array.from(KB) };
});
const FIN = new Float32Array(NF * 3), MI = new Float32Array(FX * 12 * 3); // brouillons de la maille fine

export class Etoffe {
  constructor(sorte = 0, graine = 1) {
    this.s = sorte; [this.l, this.w] = SORTES[sorte]; const N = LIENS[sorte].N; this.g = graine; this.p = new Float32Array(N * 3); this.q = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.t = graine * 37.7; this.a = 0; this.f1 = graine * 1.7; this.f2 = graine * 3.1; this.f3 = graine * 5.3; this.neuf = true;
  }
  // tout droit dans le vent : le temps de quelques pas, l'étoffe trouve d'elle-même son pli
  poser(dx, dz) { const { R, N } = LIENS[this.s], { p } = this; for (let k = 0; k < N; k++) { const a = R[k * 2], b = R[k * 2 + 1]; if (this.s === 1) { p[k * 3] = b; p[k * 3 + 1] = -a; p[k * 3 + 2] = .10 + .02 * Math.sin(a * 3); } else { p[k * 3] = dx * a; p[k * 3 + 1] = -this.w / 2 - b; p[k * 3 + 2] = dz * a; } } this.q.set(p); this.neuf = false; }
  // prendre la forme et l'élan d'une autre, pour que le passage de l'une à l'autre ne se voie pas
  imiter(e) { const a = LIENS[this.s], b = LIENS[e.s]; for (let j = 0, k = 0; j <= a.NY; j++) for (let i = 0; i <= a.NX; i++) { const o = (Math.round(j / a.NY * b.NY) * (b.NX + 1) + Math.round(i / a.NX * b.NX)) * 3; for (let c = 0; c < 3; c++, k++) { this.p[k] = e.p[o + c]; this.q[k] = e.q[o + c]; } } this.f1 = e.f1; this.f2 = e.f2; this.f3 = e.f3; this.neuf = e.neuf; this.a = e.a; }
  // vx, vy, vz : l'air qui passe ici, en mètres par seconde, pour une étoffe de taille 1
  vivre(dt, vx, vy, vz) {
    const m = Math.hypot(vx, vz), dx = m > .01 ? vx / m : 1, dz = m > .01 ? vz / m : 0; if (this.neuf) { this.poser(dx, dz); for (let i = 0; i < 40; i++) this.vivre(1 / 30, vx, vy, vz); } if (!(dt > 0)) return; dt = Math.min(dt, .04); this.t += dt; const { v, p, q, l, s } = this, { NX, NY } = LIENS[s], PX = NX + 1, PY = NY + 1, t = this.t, g = this.g;
    // les tourbillons : trois trains d'ondes, du grand balancement au frisson, qui avancent presque aussi vite que l'air et grandissent vers le bord libre
    const c = .78 * m + .25, l1 = l * 1.18, l2 = l * .49, l3 = l * .27; this.f1 += dt * TAU * c / l1 * (1 + .30 * onde(t * .7 + g)); this.f2 += dt * TAU * c / l2 * (1 + .25 * onde(t * 1.1 + g + 50)); this.f3 += dt * TAU * c / l3 * (1 + .2 * onde(t * 1.6 + g + 90));
    const a1 = m * (.46 + .20 * onde(t * .5 + g * 3)), a2 = m * (.36 + .16 * onde(t * .8 + g * 5)), a3 = m * .17, F1 = this.f1, F2 = this.f2, F3 = this.f3, r = 1 + .16 * onde(t * 1.3 + g * 7), ha = .06 * m, mur = s === 1;
    for (let j = 0, k = 0; j < PY; j++) { const y = j / NY - .5; for (let i = 0; i < PX; i++, k += 3) {
      const u = i / NX, d = mur ? y * 1.5 + u * .35 : u * l, k1 = Math.sin(d * TAU / l1 - F1 + y * 1.1), k2 = Math.sin(d * TAU / l2 - F2 - y * 2.3 + 1), k3 = Math.sin(d * TAU / l3 - F3 + y * 3.7), e = (a1 * k1 + a2 * k2 + a3 * k3) * (.25 + .85 * u);
      if (mur) { v[k] = vx * .8 + .3 * e; v[k + 1] = .10 * a2 * k2; v[k + 2] = vz * (vz > 0 ? .30 : .75) + 1.15 * e; } else { v[k] = vx * r - dz * e; v[k + 1] = vy + ha * k2; v[k + 2] = vz * r + dx * e; } } }
    if (!mur) { const c0 = .05; for (let j = 0; j < PY; j++) { const k = j * PX * 3; p[k] = q[k] = dx * c0; p[k + 2] = q[k + 2] = dz * c0; } } // les anneaux tournent autour de la hampe
    this.a += dt; let n = 0; while (this.a >= H && n++ < 10) { this.a -= H; this.pas(mur); } if (n > 10) this.a = 0;
  }
  pas(mur) {
    const { p, q, v } = this, { A, B, D, KA, KB, NX, NY, N } = LIENS[this.s], PX = NX + 1, PY = NY + 1, h2 = H * H, iH = 1 / H, L3 = PX * 3, bas = mur ? NX : -1;
    for (let j = 0; j < PY; j++) for (let i = 1; i < PX; i++) {
      const k = (j * PX + i) * 3, a = k - 3, b = i < NX ? k + 3 : k, c = j ? k - L3 : k, d = j < NY ? k + L3 : k, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[d] - p[c], wy = p[d + 1] - p[c + 1], wz = p[d + 2] - p[c + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const nl = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + 1e-9); nx *= nl; ny *= nl; nz *= nl;
      const px = p[k], py = p[k + 1], pz = p[k + 2], mx = px - q[k], my = py - q[k + 1], mz = pz - q[k + 2], rx = v[k] - mx * iH, ry = v[k + 1] - my * iH, rz = v[k + 2] - mz * iH, r = Math.sqrt(rx * rx + ry * ry + rz * rz), vn = rx * nx + ry * ny + rz * nz, f = K * r * (i === bas ? .3 : 1), fn = f * (CN - CT) * vn, ft = f * CT;
      q[k] = px; q[k + 1] = py; q[k + 2] = pz; p[k] = px + mx * .9985 + (fn * nx + ft * rx) * h2; p[k + 1] = py + my * .9985 + (fn * ny + ft * ry - G) * h2; p[k + 2] = pz + mz * .9985 + (fn * nz + ft * rz) * h2;
    }
    for (let i = 0, n = A.length; i < n; i++) { const a = A[i], b = B[i], x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = D[i], e = d / (x * x + y * y + z * z + d) - .5, ka = e * KA[i], kb = e * KB[i]; p[a] -= x * ka; p[a + 1] -= y * ka; p[a + 2] -= z * ka; p[b] += x * kb; p[b + 1] += y * kb; p[b + 2] += z * kb; }
    if (mur) { for (let k = 2; k < N * 3; k += 3) if (p[k] < .045) { p[k] = .045; q[k - 2] += (p[k - 2] - q[k - 2]) * .08; } } // le mur
    else for (let j = 0; j < PY; j++) for (let i = 2; i < PX; i++) { const k = (j * PX + i) * 3, x = p[k], z = p[k + 2], d = x * x + z * z; if (d < .0081 && d > 1e-8) { const e = .09 / Math.sqrt(d); p[k] = x * e; p[k + 2] = z * e; } } // la hampe
  }
  // écrit la maille fine dans la table : le lieu de chaque point, et sa normale serrée dans le quatrième nombre
  ecrire(T, o) {
    const { p, q } = this, { NX, NY, U: [IU, PU], V: [IV, PV] } = LIENS[this.s], e = this.a / H, F = FIN, L = FX * 3, l = NX * 3 + 3;
    for (let j = 0, o = 0; j <= NY; j++) for (let i = 0; i < FX * 4; i += 4) { const a = j * l, i0 = a + IU[i] * 3, i1 = a + IU[i + 1] * 3, i2 = a + IU[i + 2] * 3, i3 = a + IU[i + 3] * 3, w0 = PU[i], w1 = PU[i + 1], w2 = PU[i + 2], w3 = PU[i + 3]; for (let c = 0; c < 3; c++, o++) MI[o] = (w0 * p[i0 + c] + w1 * p[i1 + c] + w2 * p[i2 + c] + w3 * p[i3 + c]) * (1 + e) - (w0 * q[i0 + c] + w1 * q[i1 + c] + w2 * q[i2 + c] + w3 * q[i3 + c]) * e; }
    for (let j = 0, o = 0; j < FY * 4; j += 4) { const j0 = IV[j] * L, j1 = IV[j + 1] * L, j2 = IV[j + 2] * L, j3 = IV[j + 3] * L, w0 = PV[j], w1 = PV[j + 1], w2 = PV[j + 2], w3 = PV[j + 3]; for (let k = 0; k < L; k++, o++) F[o] = w0 * MI[j0 + k] + w1 * MI[j1 + k] + w2 * MI[j2 + k] + w3 * MI[j3 + k]; }
    for (let j = 0, k = 0; j < FY; j++) for (let i = 0; i < FX; i++, k += 3, o += 4) {
      const a = i ? k - 3 : k, b = i < FX - 1 ? k + 3 : k, c = j ? k - L : k, d = j < FY - 1 ? k + L : k, ux = F[b] - F[a], uy = F[b + 1] - F[a + 1], uz = F[b + 2] - F[a + 2], wx = F[d] - F[c], wy = F[d + 1] - F[c + 1], wz = F[d + 2] - F[c + 2], nx = wy * uz - wz * uy, ny = wz * ux - wx * uz, nz = wx * uy - wy * ux, n = 127 / Math.sqrt(nx * nx + ny * ny + nz * nz + 1e-12);
      T[o] = F[k]; T[o + 1] = F[k + 1]; T[o + 2] = F[k + 2]; T[o + 3] = (nx * n + 128 | 0) + (ny * n + 128 | 0) * 256 + (nz * n + 128 | 0) * 65536;
    }
  }
}
