// Le cinéma : pendant une scène, l'image passe en 16/9 et à 24 images par seconde, comme sur pellicule. Celui qui joue est net, le reste se fond derrière et devant lui ;
// une même lumière, un même grain et un léger halo recouvrent tout, pour que personnages, décor et ciel soient de la même matière.
import * as THREE from '../lib/three.module.min.js';
const V2 = THREE.Vector2, LARGE = 1920, PAS = 1 / 24;
// le cadre : 16/9 partout ; sur un téléphone tenu debout, il n'en resterait qu'un ruban, alors l'image y reste carrée
const debout = (W, H) => W < H && W < 600;
export function cadre(W, H) { const a = debout(W, H) ? 1 : 16 / 9, w = Math.min(W, H * a), h = w / a; return { a, w, h, x: (W - w) / 2, y: (H - h) * .70 }; } // un peu haut : les paroles ont leur place dessous
// le champ d'une scène est écrit pour un écran d'iPad entier : on garde la même largeur de décor
export function cadrer(C, fo, W, H) { const a = cadre(W, H).a, F = 2 * Math.atan(Math.tan(fo * Math.PI / 360) * (a > 1.2 ? .75 : .92)) * 180 / Math.PI; if (Math.abs(C.fov - F) > .01 || C.aspect !== a) { C.fov = F; C.aspect = a; C.updateProjectionMatrix(); } }

const PLEIN = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// combien un point est flou, en parts de la hauteur de l'image ; négatif : devant la mise au point
const NET = `uniform sampler2D uProf; uniform vec4 uNet; varying vec2 vU; float flou(vec2 u){ float d = texture2D(uProf, u).r, z = uNet.x*uNet.y/(uNet.y-d*(uNet.y-uNet.x)), e = (z-uNet.z)/z; return uNet.w*sign(e)*clamp((abs(e)-.06)*1.06, 0., e < 0. ? .62 : 1.); }`;
const mat = (frag, u) => new THREE.ShaderMaterial({ vertexShader: PLEIN, fragmentShader: frag, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });

export class Cinema {
  constructor(r) {
    this.r = r; this.sc = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); this.q.frustumCulled = false; this.sc.add(this.q); this.n = 0; this.suite = 0; this.lent = 0; this.d = 0; this.ech = 1; this.p = new THREE.Vector3(); this.a = new THREE.Vector3(); this.v = new THREE.Vector3();
    // 1. la moitié de l'image, et dans l'alpha combien chaque point est flou
    this.m1 = mat(`uniform sampler2D uIm; uniform vec2 uPx; ${NET} void main(){ vec2 o = uPx*.5; vec3 c = texture2D(uIm, vU+o).rgb+texture2D(uIm, vU-o).rgb+texture2D(uIm, vU+vec2(o.x,-o.y)).rgb+texture2D(uIm, vU+vec2(-o.x,o.y)).rgb; gl_FragColor = vec4(c*.25, clamp(flou(vU)/max(uNet.w, 1e-5)*.5+.5, 0., 1.)); }`, { uIm: null, uProf: null, uPx: new V2(), uNet: new THREE.Vector4() });
    // 2. le flou de l'objectif : chaque point s'étale en disque, les lumières vives plus fort que le reste ; rien de net ne bave sur le fond
    this.m2 = mat(`uniform sampler2D uIm; uniform vec2 uR; varying vec2 vU; vec3 li(vec3 c){ return c*c; }
void main(){ vec4 s0 = texture2D(uIm, vU); float c0 = s0.a*2.-1.; vec3 so = li(s0.rgb); float n = 1., w = 1.+6.*pow(dot(s0.rgb, vec3(.3,.59,.11)), 6.); so *= w; float av = 0.;
 for(int i = 0; i < 72; i++){ float k = sqrt((float(i)+.7)/72.), a = float(i)*2.39996323; vec4 s = texture2D(uIm, vU+uR*k*vec2(cos(a), sin(a))); float c = s.a*2.-1., t = abs(c); if(c > c0) t = min(t, abs(c0)*1.6); float m = smoothstep(k-.10, k+.04, t); vec3 q = li(s.rgb); float p = m*(1.+6.*pow(dot(s.rgb, vec3(.3,.59,.11)), 6.)); so += q*p; w += p; if(c < -.03) av += m; n += 1.; }
 gl_FragColor = vec4(sqrt(so/w), clamp(av/n*2.2, 0., 1.)); }`, { uIm: null, uR: new V2() });
    // 3. le halo : ce qui brille, en petit, étalé deux fois
    this.m3 = mat(`uniform sampler2D uIm; uniform vec2 uPx; uniform float uS; varying vec2 vU; void main(){ vec3 c = vec3(0.); float w = 0.; for(int i = -5; i <= 5; i++){ float g = exp(-float(i*i)*.10); vec3 q = texture2D(uIm, vU+uPx*float(i)).rgb; if(uS > .5) q *= smoothstep(.52, .95, dot(q, vec3(.3,.59,.11))); c += q*g; w += g; } gl_FragColor = vec4(c/w, 1.); }`, { uIm: null, uPx: new V2(), uS: 1 });
    // 4. le tirage : net ou flou, halo, étalonnage, bords un peu plus sombres, grain
    this.m4 = mat(`uniform sampler2D uIm, uFl, uHa; uniform vec2 uPf, uTa; uniform float uT; ${NET}
float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float gr(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1.,0.)), f.x), mix(h(i+vec2(0.,1.)), h(i+1.), f.x), f.y)-.5; }
void main(){ float fl = abs(flou(vU)); vec4 b = vec4(0.); for(int i = -1; i <= 1; i++) for(int j = -1; j <= 1; j++) b += texture2D(uFl, vU+uPf*vec2(float(i), float(j)))*(2.-abs(float(i)))*(2.-abs(float(j)))/16.;
 vec3 c = mix(texture2D(uIm, vU).rgb, b.rgb, max(smoothstep(.0007, .0026, fl), smoothstep(.12, .55, b.a))); vec3 ha = texture2D(uHa, vU).rgb; c = 1.-(1.-c)*(1.-ha*vec3(.42,.33,.24));
 float L = dot(c, vec3(.2126,.7152,.0722)), S = max(c.r, max(c.g, c.b))-min(c.r, min(c.g, c.b)); c = mix(c, c*c*(3.-2.*c), .30); c = mix(vec3(dot(c, vec3(.2126,.7152,.0722))), c, 1.05-.34*S);
 c += vec3(-.016,.003,.020)*(1.-smoothstep(.02,.42,L))*smoothstep(0.,.06,L)+vec3(.012,.004,-.010)*smoothstep(.35,.85,L); c = c*.968+vec3(.013,.014,.018);
 vec2 p = (vU-.5)*vec2(1.,.82); c *= 1.-.48*smoothstep(.32,.80,length(p));
 vec2 g = vU*uTa; float n = gr(g*.92+uT*vec2(37.1,17.7))*.75+gr(g*.43+uT*vec2(-11.3,29.9))*.45; c += n*vec3(1.,.96,1.06)*mix(.085, .042, smoothstep(.05,.85,L)); gl_FragColor = vec4(c, 1.); }`, { uIm: null, uFl: null, uHa: null, uProf: null, uPf: new V2(), uTa: new V2(), uT: 0, uNet: new THREE.Vector4() });
  }
  // l'heure de la prochaine image : vingt-quatre par seconde, tenues à l'horloge de l'écran ; en retard, on n'essaie pas de rattraper
  tic(t) { t /= 1000; if (t < this.suite - .005) return 0; if (!this.suite || t - this.suite > .5) this.suite = t; const tard = t - this.suite, n = 1 + Math.floor(tard / PAS + .1); this.suite += n * PAS; if (tard > PAS * .7) { if (++this.lent > 14 && this.ech > .55) { this.ech *= .82; this.lent = 0; this.w = 0; } } else this.lent = Math.max(0, (this.lent || 0) - .25); return Math.min(.1, n * PAS); }
  tailler(L, A) {
    const w = Math.round(Math.min(LARGE, L) * this.ech / 8) * 8, h = Math.round(w / A / 8) * 8; if (this.w === w && this.h === h) return; this.jeter(); this.w = w; this.h = h;
    const P = { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, D = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type); D.format = THREE.DepthStencilFormat;
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...P, colorSpace: this.r.outputColorSpace, internalFormat: 'RGBA8', stencilBuffer: true, samples: this.brut ? 0 : 4, depthTexture: D }); this.rt.isXRRenderTarget = true; // les matières y posent les mêmes couleurs qu'à l'écran
    const petit = (k, n = 1) => Array.from({ length: n }, () => new THREE.WebGLRenderTarget(Math.ceil(w / k), Math.ceil(h / k), { ...P, depthBuffer: false })); [this.a1, this.a2] = petit(2, 2); [this.h1, this.h2] = petit(8, 2);
  }
  // la taille d'un grain de lumière à un mètre, en points de cette image
  echelle(cam) { const E = this.r.domElement, K = cadre(E.width, E.height); this.tailler(K.w, K.a); return this.h / (2 * Math.tan(cam.fov * Math.PI / 360)); }
  jeter() { for (const k of ['rt', 'a1', 'a2', 'h1', 'h2']) { this[k]?.depthTexture?.dispose(); this[k]?.dispose(); this[k] = null; } this.w = this.h = 0; }
  fermer() { if (!this.ouvert) return false; this.ouvert = false; this.jeter(); this.suite = 0; return true; }
  // une seule fois : cette puce sait-elle rendre la profondeur de la scène ? Sinon, sans lissage des bords ; et sinon encore, l'image nue dans son cadre
  sonder_() {
    const g = this.r.getContext(), { width: w, height: h } = this.a1, P = new Uint8Array(w * 4); let a = 255, b = 0; for (const y of [.25, .45, .6, .8]) { this.r.readRenderTargetPixels(this.a1, 0, Math.floor(h * y), w, 1, P); for (let i = 3; i < P.length; i += 4) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); } }
    while (g.getError()); if (b - a > 3) return this.su = true; this.brut = (this.brut || 0) + 1; this.jeter(); return false;
  }
  passe(m, vers) { this.q.material = m; this.r.setRenderTarget(vers); this.r.render(this.sc, this.cam); }
  // sur qui faire le point : la scène le dit (cine.net), sinon ce que la caméra regarde ; d'un visage à l'autre, le point glisse, et après une coupe il est déjà fait
  viser(c, cam, dt) {
    const q = c.net || c.cam[1], v = Array.isArray(q) ? this.v.set(...q) : this.v.set(q.x, q.y + 1.4 * (q.ech || 1), q.z); cam.getWorldDirection(this.a); const d = Math.max(3, this.v.sub(cam.position).dot(this.a)), coupe = !this.ouvert || this.p.distanceTo(cam.position) > 5; this.p.copy(cam.position); this.d = coupe ? d : this.d + (d - this.d) * (1 - Math.exp(-dt * 3.2));
    // de très loin, un vrai objectif voit tout net : flouter une armée entière la ferait ressembler à une maquette
    return .034 * (c.flou ?? 1) * Math.min(1, Math.pow(34 / this.d, 1.6));
  }
  rendre(sc, cam, c, dt) {
    const r = this.r, E = r.domElement, K = cadre(E.width, E.height), R = this.viser(c, cam, dt); this.tailler(K.w, K.a); const { w, h } = this, A = r.shadowMap.autoUpdate; this.n = (this.n + 1) % 997;
    const cadrerEcran = () => { const p = r.getPixelRatio(); r.setRenderTarget(null); r.clear(); r.setViewport(K.x / p, K.y / p, K.w / p, K.h / p); return () => r.setViewport(0, 0, E.width / p, E.height / p); };
    if (this.brut > 1) { const fin = cadrerEcran(), ac = r.autoClear; r.autoClear = false; r.render(sc, cam); r.autoClear = ac; fin(); this.ouvert = true; return; }
    r.setRenderTarget(this.rt); r.render(sc, cam); r.shadowMap.autoUpdate = false; const net = [cam.near, cam.far, this.d, R], prof = this.rt.depthTexture, { m1, m2, m3, m4 } = this;
    { const u = m1.uniforms; u.uIm.value = this.rt.texture; u.uProf.value = prof; u.uPx.value.set(1 / w, 1 / h); u.uNet.value.set(...net); this.passe(m1, this.a1); } if (!this.su && !this.sonder_()) { r.shadowMap.autoUpdate = A; r.shadowMap.needsUpdate = true; return this.rendre(sc, cam, c, dt); }
    { const u = m2.uniforms; u.uIm.value = this.a1.texture; u.uR.value.set(R * h / w, R); this.passe(m2, this.a2); }
    { const u = m3.uniforms; u.uIm.value = this.a2.texture; u.uS.value = 1; u.uPx.value.set(6 / w, 0); this.passe(m3, this.h1); u.uIm.value = this.h1.texture; u.uS.value = 0; u.uPx.value.set(0, 8 / h); this.passe(m3, this.h2); u.uIm.value = this.h2.texture; u.uPx.value.set(14 / w, 0); this.passe(m3, this.h1); }
    { const u = m4.uniforms; u.uIm.value = this.rt.texture; u.uFl.value = this.a2.texture; u.uHa.value = this.h1.texture; u.uProf.value = prof; u.uPf.value.set(1 / this.a2.width, 1 / this.a2.height); u.uTa.value.set(1080 * K.a, 1080); u.uT.value = this.n; u.uNet.value.set(...net); }
    { const fin = cadrerEcran(); this.passe(m4, null); fin(); } r.shadowMap.autoUpdate = A; this.ouvert = true;
  }
}
