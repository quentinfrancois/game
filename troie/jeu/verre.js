// Le verre des panneaux : une goutte d'eau posée sur l'image. Le bord courbe ce qu'il y a dessous, le milieu le floute à peine, la lumière accroche l'arête.
// On ne reprend de l'image que les bandes qui passent sous un panneau : une copie, une réduction au quart, puis un seul dessin pour tous les panneaux.
import * as THREE from '../lib/three.module.min.js';

// ce qui est en verre ; tout le reste de l'écran est du texte et des signes posés dessus
const PANNEAUX = '#objectif,#recit,#ecole,#conseil.plan,#conseil.appel button,#incendie,#sphinx,#astuce,#messages>div,#armee,#sel,#haut,#metiers,#dock.outils .brosses,#commandes>button,#carte,#menu,#pose,#lieu,#tactique>*,#manette .haut,#manette nav button,#invite,#dessin button';
const MAX = 40, MARGE = 18, LEGER = 6; // panneaux à la fois ; ce que le bord va chercher au-delà ; cran de fluidité à partir duquel le verre devient un simple fond sombre
const DEVANT = `attribute vec4 aR; attribute vec3 aF; uniform vec2 uT; varying vec2 vP, vB; varying vec3 vF; varying vec2 vS;
void main() { vB = aR.zw*.5; vF = aF; vP = position.xy*(vB+1.); vS = aR.xy+vB+vP; gl_Position = vec4(vS.x/uT.x*2.-1., 1.-vS.y/uT.y*2., 0., 1.); }`;
const VERRE = `precision highp float; uniform sampler2D uNet, uFlou; uniform vec2 uT; uniform float uPx, uNuit, uTemps; uniform vec4 uOnde; uniform vec3 uJour; varying vec2 vP, vB, vS; varying vec3 vF;
vec2 uv(vec2 s) { return vec2(s.x/uT.x, 1.-s.y/uT.y); }
void main() {
 float r = min(vF.x, min(vB.x, vB.y)); vec2 s = sign(vP), q = abs(vP)-vB+r; float d = length(max(q, 0.))+min(max(q.x, q.y), 0.)-r, bord = clamp(.5-d*uPx, 0., 1.); if (bord <= 0.) discard;
 vec2 n = s*(q.x > 0. && q.y > 0. ? normalize(q) : q.x > q.y ? vec2(1., 0.) : vec2(0., 1.));
 // le biseau : plat au milieu, il plonge vers le bord ; un rayon qui le traverse revient vers l'intérieur, comme dans une loupe
 float L = min(20., min(vB.x, vB.y)*.95), t = clamp(-d/L, 0., 1.), c = 1.-t, plonge = c*c*c; vec2 dep = -n*plonge*L*2.1;
 // l'eau n'est jamais tout à fait immobile ; un doigt qui touche le verre y laisse un rond
 dep += vec2(sin(vS.y*.11+uTemps*.9)+sin(vS.x*.05-uTemps*.7), cos(vS.x*.09+uTemps*.8)+sin(vS.y*.07+uTemps*.6))*(.35+.9*c);
 float rond = 0.; if (uOnde.w > 0.) { vec2 o = vS-uOnde.xy; float l = length(o), f = l-uOnde.z; rond = exp(-f*f*.012)*uOnde.w; dep += o/max(l, 1.)*sin(f*.32)*rond*7.; }
 vec2 p = vS+dep, k = -n*plonge*L*.16;
 vec3 flou = texture2D(uFlou, uv(p)).rgb*.20; for (int i = 0; i < 8; i++) { float a = float(i)*.7854+.39; vec2 e = vec2(cos(a), sin(a))*(i-(i/2)*2 == 0 ? 2.6 : 5.); flou += texture2D(uFlou, uv(p+e)).rgb*.10; }
 vec3 net = vec3(texture2D(uNet, uv(p+k)).r, texture2D(uNet, uv(p)).g, texture2D(uNet, uv(p-k)).b), v = mix(flou, net, .16+.80*smoothstep(.10, .70, c));
 // ce qui est clair dessous s'assombrit, ce qui est sombre reste : l'écriture ivoire se lit partout
 float l = dot(v, vec3(.299, .587, .114)), but = mix(.44*l/(l+.36), l, .55*smoothstep(.45, 1., c)); v = mix(vec3(l), v, 1.28-.30*smoothstep(.6, 1., c))*but/max(l, .02); v = mix(v, vec3(.055, .065, .085), .16*t);
 // l'arête : la lumière vient d'en haut à gauche et ressort en bas à droite
 float g = dot(n, vec2(-.51, -.86)), fil = smoothstep(1.7, .2, -d)*(.16+.84*pow(abs(g), 1.6)*(g > 0. ? 1. : .62)), nappe = c*c*(.07+.13*max(g, 0.)), haut = .055*(1.-smoothstep(-vB.y, vB.y*.2, vP.y));
 v += (fil*.74+nappe+haut+rond*.10)*mix(uJour, vec3(.62, .74, 1.), uNuit)*(1.-.35*uNuit);
 gl_FragColor = vec4(v, bord*vF.y);
}`;
const REDUIRE = `precision highp float; uniform sampler2D uNet; uniform vec2 uPas; uniform vec2 uT; varying vec2 vS;
void main() { vec2 u = vec2(vS.x/uT.x, 1.-vS.y/uT.y); gl_FragColor = vec4((texture2D(uNet, u+uPas*vec2(-1., -1.)).rgb+texture2D(uNet, u+uPas*vec2(1., -1.)).rgb+texture2D(uNet, u+uPas*vec2(-1., 1.)).rgb+texture2D(uNet, u+uPas).rgb)*.25, 1.); }`;

const rayon = (t, w) => Math.min(w / 2, t.includes('%') ? parseFloat(t) * w / 100 : parseFloat(t) || 0);

export class Verre {
  constructor(r, toile) {
    this.r = r; this.toile = toile; this.L = []; this.cle = 0; this.i = 0; this.actif = null; this.onde = new THREE.Vector4(); this.taille = new THREE.Vector2();
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]); this.R = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); this.F = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aR', this.R); g.setAttribute('aF', this.F); g.instanceCount = 0;
    const uT = { value: new THREE.Vector2(1, 1) }, uNet = { value: null }, plat = { vertexShader: DEVANT, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide };
    this.U = { uT, uNet, uFlou: { value: null }, uPx: { value: 1 }, uNuit: { value: 0 }, uTemps: { value: 0 }, uOnde: { value: this.onde }, uJour: { value: new THREE.Vector3(1, .985, .96) } }; this.P = { uT, uNet, uPas: { value: new THREE.Vector2() } };
    this.mV = new THREE.ShaderMaterial({ ...plat, uniforms: this.U, fragmentShader: VERRE, transparent: true }); this.mR = new THREE.ShaderMaterial({ ...plat, uniforms: this.P, fragmentShader: REDUIRE });
    this.sc = new THREE.Scene(); this.sc.matrixWorldAutoUpdate = false; this.m = new THREE.Mesh(g, this.mV); this.m.frustumCulled = false; this.sc.add(this.m); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // un toucher sur un panneau : la goutte
    addEventListener('pointerdown', e => { if (this.actif && e.target.closest?.(PANNEAUX)) { this.onde.set(e.clientX, e.clientY, 0, 1); } }, { capture: true, passive: true });
  }
  regler(v) { if (this.actif === v) return; this.actif = v; document.documentElement.classList.toggle('verre', v); if (!v) this.liberer(); }
  liberer() { this.net?.dispose(); this.flou?.dispose(); this.net = this.flou = null; this.cle = 0; }
  // où sont les panneaux, à l'instant même : ils glissent, s'ouvrent et s'effacent
  relever() {
    const L = this.L; L.length = 0; if (!document.body.classList.contains('joue')) return L; const W = innerWidth, H = this.toile.clientHeight;
    for (const e of document.querySelectorAll(PANNEAUX)) {
      const w = e.offsetWidth; if (!w || L.length >= MAX) continue; let o = 1; for (let q = e; q && q !== document.body && o > .01; q = q.parentElement) o *= getComputedStyle(q).opacity; if (o < .02) continue;
      const b = e.getBoundingClientRect(); if (b.right < 0 || b.left > W || b.bottom < 0 || b.top > H) continue; L.push([b.left, b.top, b.width, b.height, rayon(getComputedStyle(e).borderTopLeftRadius, w) * b.width / w, o]);
    }
    return L;
  }
  // les bandes d'image à reprendre : on réunit les panneaux voisins, trois morceaux au plus
  bandes(W, H) {
    const Z = this.L.map(([x, y, w, h]) => [Math.max(0, x - MARGE), Math.max(0, y - MARGE), Math.min(W, x + w + MARGE), Math.min(H, y + h + MARGE)]), aire = z => (z[2] - z[0]) * (z[3] - z[1]), union = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
    while (Z.length > 1) { let m = Infinity, I = 0, J = 0; for (let i = 0; i < Z.length; i++) for (let j = i + 1; j < Z.length; j++) { const p = aire(union(Z[i], Z[j])) - aire(Z[i]) - aire(Z[j]); if (p < m) { m = p; I = i; J = j; } } if (Z.length <= 3 && m > W * 40) break; Z[I] = union(Z[I], Z[J]); Z.splice(J, 1); } return Z;
  }
  dessiner(cran, dt, nuit) {
    this.regler(cran < LEGER); if (!this.actif) return; const L = this.relever(); if (!L.length) return; const r = this.r, gl = r.getContext(), T = r.getDrawingBufferSize(this.taille), W = this.toile.clientWidth, H = this.toile.clientHeight, k = T.x / W, U = this.U;
    if (!this.net || this.net.image.width !== T.x || this.net.image.height !== T.y) {
      this.liberer(); this.net = new THREE.DataTexture(null, T.x, T.y); this.net.minFilter = this.net.magFilter = THREE.LinearFilter; this.net.needsUpdate = true; r.initTexture(this.net);
      this.flou = new THREE.WebGLRenderTarget(Math.ceil(T.x / 4), Math.ceil(T.y / 4), { depthBuffer: false }); U.uNet.value = this.net; U.uFlou.value = this.flou.texture; this.P.uPas.value.set(1 / T.x, 1 / T.y);
    }
    U.uT.value.set(W, H); U.uPx.value = k; U.uNuit.value = nuit; U.uTemps.value += dt; const o = this.onde; if (o.w > 0) { o.z += dt * 340; o.w = Math.max(0, o.w - dt * 1.9); }
    // la profondeur ne sert plus : on évite à la puce de la garder puis de la relire
    r.setRenderTarget(null); gl.invalidateFramebuffer?.(gl.FRAMEBUFFER, [gl.DEPTH, gl.STENCIL]);
    // relire l'image coupe le travail de la puce en deux : une fois sur deux suffit, sauf quand un panneau vient de bouger
    let c = 0; L.forEach((q, i) => c += (q[0] + q[1] * 3 + q[2] * 7 + q[3] * 11) * (i + 1)); const a = r.autoClear; r.autoClear = false; if (c !== this.cle || ++this.i >= (cran < 3 ? 2 : 3)) { this.cle = c; this.i = 0; this.relire(gl, T, W, H, k); }
    L.forEach((q, i) => { this.R.setXYZW(i, q[0], q[1], q[2], q[3]); this.F.setXYZ(i, q[4], q[5], 0); }); this.F.needsUpdate = true; this.tracer(L.length, this.mV, null); r.autoClear = a;
  }
  relire(gl, T, W, H, k) {
    const r = this.r, Z = this.bandes(W, H); r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, r.properties.get(this.net).__webglTexture);
    for (const z of Z) { const x = Math.floor(z[0] * k), y = Math.max(0, Math.floor(T.y - z[3] * k)), w = Math.min(T.x - x, Math.ceil((z[2] - z[0]) * k) + 1), h = Math.min(T.y - y, Math.ceil((z[3] - z[1]) * k) + 1); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, x, y, x, y, w, h); }
    Z.forEach((z, i) => this.R.setXYZW(i, z[0], z[1], z[2] - z[0], z[3] - z[1])); this.tracer(Z.length, this.mR, this.flou);
  }
  tracer(n, m, cible) { this.R.needsUpdate = true; this.g.instanceCount = n; this.m.material = m; this.r.setRenderTarget(cible); this.r.render(this.sc, this.cam); }
  // les marques posées sur le terrain s'arrêtent au bord du verre
  effacer(x) { if (this.actif) for (const [a, b, c, d] of this.L) x.clearRect(a, b, c, d); }
}
