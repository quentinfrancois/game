// Le cinéma : pendant une scène, l'image passe en 16/9 et à 24 images par seconde, comme sur pellicule. Celui qui joue est net, le reste se fond derrière et devant lui ;
// une même lumière, un même grain et un léger halo recouvrent tout, pour que personnages, décor et ciel soient de la même matière.
import { eclairer, ruisseler } from './figures.js';
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
const V2 = THREE.Vector2, LARGE = 2560, PAS = 1 / 24, FONDU = 1.1;
// le cadre : 16/9 partout ; sur un téléphone tenu debout, il n'en resterait qu'un ruban, alors l'image y reste carrée
const RIEN = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); RIEN.needsUpdate = true;
const uSoleil = uni.soleil, SANS_AIR = [[0, 0, 0], [0, 0, 0], 0], DORES = [1, .80, .52]; // l'air d'une scène : sa couleur, celle qu'il prend du côté du soleil, son épaisseur, et d'où il commence
const debout = (W, H) => W < H && W < 600;
export function cadre(W, H) { const a = debout(W, H) ? 1 : 16 / 9, w = Math.min(W, H * a), h = w / a; return { a, w, h, x: (W - w) / 2, y: (H - h) * .70 }; } // un peu haut : les paroles ont leur place dessous
// le champ d'une scène est écrit pour un écran d'iPad entier : on garde la même largeur de décor
export function cadrer(C, fo, W, H) { const a = cadre(W, H).a, F = 2 * Math.atan(Math.tan(fo * Math.PI / 360) * (a > 1.2 ? .75 : .92)) * 180 / Math.PI; if (Math.abs(C.fov - F) > .01 || C.aspect !== a) { C.fov = F; C.aspect = a; C.updateProjectionMatrix(); } }

const PLEIN = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// combien un point est flou, en parts de la hauteur de l'image ; négatif : devant la mise au point
// l'eau ne laisse pas de trace dans la profondeur : on sait où est la mer, le regard s'arrête à elle. uHo : ce que descend le regard en chaque point de l'image, et la hauteur de l'œil
const NET = `uniform sampler2D uProf; uniform vec4 uNet, uHo; varying vec2 vU; float prof(vec2 u){ float d = texture2D(uProf, u).r, z = uNet.x*uNet.y/(uNet.y-d*(uNet.y-uNet.x)), b = uHo.x+uHo.y*u.x+uHo.z*u.y; return b < -1e-4 ? min(z, uHo.w/-b) : z; }
float flou(vec2 u){ float z = prof(u), e = (z-uNet.z)/z; return uNet.w*sign(e)*clamp((abs(e)-.20)*1.25, 0., e < 0. ? 1.7 : 1.); }`;
const mat = (frag, u) => new THREE.ShaderMaterial({ vertexShader: PLEIN, fragmentShader: frag, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });

export class Cinema {
  constructor(r) {
    this.r = r; this.sc = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); this.q.frustumCulled = false; this.sc.add(this.q); this.n = 0; this.suite = 0; this.lent = 0; this.d = 0; this.ech = 1; this.p = new THREE.Vector3(); this.a = new THREE.Vector3(); this.v = new THREE.Vector3(); this.so = new THREE.Vector3(); this.ho = new THREE.Vector4(); this.p2 = new THREE.Vector3(); this.sol = new THREE.Vector3(); this.noir = 0;
    // 1. la moitié de l'image, et dans l'alpha combien chaque point est flou
    this.m1 = mat(`uniform sampler2D uIm; uniform vec2 uPx; ${NET} void main(){ vec2 o = uPx*.5; vec3 c = texture2D(uIm, vU+o).rgb+texture2D(uIm, vU-o).rgb+texture2D(uIm, vU+vec2(o.x,-o.y)).rgb+texture2D(uIm, vU+vec2(-o.x,o.y)).rgb; gl_FragColor = vec4(c*.25, uNet.w < 0. ? fract(log2(uNet.x*uNet.y/(uNet.y-texture2D(uProf, vU).r*(uNet.y-uNet.x)))*5.) : clamp(flou(vU)/max(uNet.w*1.7, 1e-5)*.5+.5, 0., 1.)); }`, { uIm: null, uProf: null, uPx: new V2(), uNet: new THREE.Vector4(), uHo: new THREE.Vector4() });
    // 2. le flou de l'objectif : chaque point s'étale en disque, les lumières vives plus fort que le reste ; rien de net ne bave sur le fond
    this.m2 = mat(`uniform sampler2D uIm; uniform vec2 uR; varying vec2 vU; vec3 li(vec3 c){ return c*c; }
void main(){ vec4 s0 = texture2D(uIm, vU); float c0 = s0.a*2.-1.; vec3 so = li(s0.rgb); float n = 1., w = 1.+6.*pow(dot(s0.rgb, vec3(.3,.59,.11)), 6.); so *= w; float av = 0.;
 for(int i = 0; i < 72; i++){ float k = sqrt((float(i)+.7)/72.), a = float(i)*2.39996323; vec4 s = texture2D(uIm, vU+uR*k*vec2(cos(a), sin(a))); float c = s.a*2.-1., t = abs(c); if(c > c0) t = min(t, abs(c0)*1.6); float m = smoothstep(k-.10, k+.04, t); vec3 q = li(s.rgb); float p = m*(1.+6.*pow(dot(s.rgb, vec3(.3,.59,.11)), 6.)); so += q*p; w += p; if(c < -.03) av += m; n += 1.; }
 gl_FragColor = vec4(sqrt(so/w), clamp(av/n*2.2, 0., 1.)); }`, { uIm: null, uR: new V2() });
    // 3. le halo : ce qui brille, en petit, étalé deux fois
    this.m3 = mat(`uniform sampler2D uIm; uniform vec2 uPx; uniform float uS; varying vec2 vU; void main(){ vec3 c = vec3(0.); float w = 0.; for(int i = -5; i <= 5; i++){ float g = exp(-float(i*i)*.10); vec3 q = texture2D(uIm, vU+uPx*float(i)).rgb; if(uS > .5) q *= smoothstep(.52, .95, dot(q, vec3(.3,.59,.11))); c += q*g; w += g; } gl_FragColor = vec4(c/w, 1.); }`, { uIm: null, uPx: new V2(), uS: 1 });
    // 4. les rayons : la clarté du ciel, tirée depuis le soleil et coupée par tout ce qui passe devant lui
    this.m5 = mat(`uniform sampler2D uIm, uProf; uniform vec3 uSol; varying vec2 vU; void main(){ vec2 d = (uSol.xy-vU)*.92/44.; vec3 c = vec3(0.); float w = 0.; for(int i = 0; i < 44; i++){ vec2 u = vU+d*(float(i)+.5); float k = exp(-float(i)*.045), b = step(0., u.x)*step(u.x, 1.)*step(0., u.y)*step(u.y, 1.)*step(.99995, texture2D(uProf, u).r); vec3 q = texture2D(uIm, u).rgb; c += q*smoothstep(.55, 1., dot(q, vec3(.3,.59,.11)))*b*k; w += k; } gl_FragColor = vec4(c/w*uSol.z, 1.); }`, { uIm: null, uProf: null, uSol: new THREE.Vector3() });
    // 5. le tirage : net ou flou, l'air entre la caméra et le lointain, halo, rayons, étalonnage
    this.m4 = mat(`uniform sampler2D uIm, uFl, uHa, uRa; uniform vec2 uPf, uPx; uniform vec4 uAir, uAir2; uniform vec3 uSol, uTr; ${NET}
// une brume basse, posée sur la mer : ce que le regard en traverse, compté par tranches d'air, et les bancs que le vent y dessine. uNap : épaisseur, hauteur, puis ce qu'elle a de plus autour de quelqu'un, et sur combien de mètres
uniform sampler2D uBr; uniform vec4 uNap; uniform vec2 uNax; uniform float uTm; uniform vec3 uO, uDa, uDx, uDy, uSd;
float nappe(float z){ vec3 D = uDa+uDx*(vU.x*2.-1.)+uDy*(vU.y*2.-1.); float s = 0., a = 0., b = 2.5; z = min(z, 190.); for(int i = 0; i < 8; i++){ if(a >= z) break; float f = min(b, z), m = .5*(a+f), y0 = max(0., uO.y+D.y*a-.12), ym = max(0., uO.y+D.y*m-.12), y1 = max(0., uO.y+D.y*f-.12); vec2 q = uO.xz+D.xz*m; float n = texture2D(uBr, q*.013+uTm*vec2(.0021,.0008)).g*.40+texture2D(uBr, vec2(q.x*.052+ym*.05, q.y*.030)-uTm*vec2(.0045,.0012)).b*.36+texture2D(uBr, vec2(q.x*.15-ym*.11, q.y*.08+ym*.16)+uTm*vec2(.008,-.004)).r*.24, H = uNap.y*(.22+2.1*smoothstep(.36,.66,n)); s += (f-a)*(exp(-y0/H)+4.*exp(-ym/H)+exp(-y1/H))/6.*(.10+1.9*smoothstep(.40,.64,n))*uNap.x; a = b; b *= 1.75; } return 1.-exp(-s); }
// les volutes : quatre voiles de brume dressés au large de quelqu'un, l'un derrière l'autre. Le vent les pousse, ils montent, se déchirent et laissent voir le ciel
float volutes(float z){ vec3 D = uDa+uDx*(vU.x*2.-1.)+uDy*(vU.y*2.-1.); if(D.z < .05) return 0.; float r = 1.; for(int i = 0; i < 4; i++){ float k = float(i), t = (uNax.y+k*k*1.3+k*1.7-uO.z)/D.z; if(t < 1. || t > z) continue; vec2 p = uO.xy+D.xy*t; float y = p.y-.12, x = (p.x-uNax.x)/(uNap.w*(1.+k*.35)); vec2 q = vec2(p.x*.045+k*.37+uTm*(.006-.003*mod(k,2.)), y*.085-uTm*.0075+k*.61); vec2 w = texture2D(uBr, q*.8).gb-.5; float n = texture2D(uBr, q+w*.16).g*.60+texture2D(uBr, q*2.7+w*.30).b*.28+texture2D(uBr, q*6.1-w*.35).r*.12, h = max(y, 0.)/(1.+1.5*exp(-x*x*.7)+k*.25);
 float a = smoothstep(.34+.17*h, .66+.10*h, n)*exp(-h*h*.55)*exp(-x*x*.55)*smoothstep(0., 1.2, z-t)*smoothstep(-.12, .05, y); r *= 1.-a*uNap.z*(1.-k*.12); } return 1.-r; }
float loin(vec2 u){ float z = prof(u); return z > uNet.y*.9 ? -1. : z; }
void main(){ float fl = abs(flou(vU)); vec4 b = vec4(0.); for(int i = -1; i <= 1; i++) for(int j = -1; j <= 1; j++) b += texture2D(uFl, vU+uPf*vec2(float(i), float(j)))*(2.-abs(float(i)))*(2.-abs(float(j)))/16.;
 vec3 c = texture2D(uIm, vU).rgb; { vec3 n = texture2D(uIm, vU+vec2(0.,uPx.y)).rgb, s = texture2D(uIm, vU-vec2(0.,uPx.y)).rgb, e = texture2D(uIm, vU+vec2(uPx.x,0.)).rgb, o = texture2D(uIm, vU-vec2(uPx.x,0.)).rgb, lo = min(c, min(min(n,s),min(e,o))), hi = max(c, max(max(n,s),max(e,o))); c = clamp(c+(c*4.-n-s-e-o)*.16, lo, hi); } // un peu de piqué, sans liseré
 c = mix(c, b.rgb, max(smoothstep(.0009, .0030, fl), smoothstep(.12, .55, b.a)));
 { float z = loin(vU), b_ = uHo.x+uHo.y*vU.x+uHo.z*vU.y, a = z < 0. ? uAir.w > 0. ? .93*exp(-pow(max(0., b_)/.052, 1.25)) : 0. : 1.-exp(-pow(max(0., z-uAir2.w)*uAir.w, 1.35)); /* la brume du lointain déborde un peu sur le ciel : la mer ne s'arrête plus sur un trait */ if(uAir.w > 0. && fl > .002 && (z < 0. || z > 120.)){ float w = z < 0. ? 2.5 : 1.; a *= w; for(int i = 0; i < 8; i++){ float k = float(i), y = loin(vU+vec2(cos(k*2.4), sin(k*2.4))*fl*sqrt((k+.7)/8.)*vec2(uPx.x/uPx.y, 1.)); if(y > 0. && y < 120.) continue; float g = y < 0. ? 2.5 : 1.; a += g*(y < 0. ? .93*exp(-pow(max(0., b_)/.052, 1.25)) : 1.-exp(-pow(max(0., y-uAir2.w)*uAir.w, 1.35))); w += g; } a /= w; } /* une crête floue a une brume floue : sinon un liseré la borde */ vec3 h = mix(uAir.rgb, uAir2.rgb, uSol.z > 0. ? exp(-dot((vU-uSol.xy)*vec2(1.6,1.), (vU-uSol.xy)*vec2(1.6,1.))*3.2) : 0.); c = mix(c, h, a);
  if(uNap.x+uNap.z > 0.){ vec3 D = normalize(uDa+uDx*(vU.x*2.-1.)+uDy*(vU.y*2.-1.)); float n = nappe(z < 0. ? 1e4 : z), v = volutes(z < 0. ? 1e4 : z), g = max(0., dot(D, uSd)); c = mix(c, mix(uAir.rgb, uAir2.rgb, clamp(.15+.50*pow(g,6.)+.35*pow(g,40.), 0., 1.))*.80+vec3(.13,.115,.11)+vec3(.16,.15,.12)*pow(g,24.), n*.92); c = mix(c, mix(vec3(.60,.50,.54), vec3(.99,.80,.62), clamp(.25+.45*pow(g,8.)+.45*pow(g,60.), 0., 1.)), v); } }
 vec3 ha = texture2D(uHa, vU).rgb, ra = texture2D(uRa, vU).rgb; c = 1.-(1.-c)*(1.-ha*vec3(.40,.32,.24))*(1.-min(vec3(1.), ra*uTr));
 // l'étalonnage : des noirs profonds et froids, des lumières chaudes, et entre les deux les vraies couleurs
 c = mix(c, c*c*(3.-2.*c), .42); float L = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(L), c, 1.10); c *= mix(vec3(.90,1.,1.10), vec3(1.035,1.,.945), smoothstep(.08,.62,L)); gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`, { uIm: null, uFl: null, uHa: null, uRa: null, uProf: null, uPf: new V2(), uPx: new V2(), uNet: new THREE.Vector4(), uHo: new THREE.Vector4(), uAir: new THREE.Vector4(), uAir2: new THREE.Vector4(), uSol: new THREE.Vector3(), uTr: new THREE.Vector3(), uBr: null, uNap: new THREE.Vector4(), uNax: new V2(), uTm: 0, uO: new THREE.Vector3(), uDa: new THREE.Vector3(), uDx: new THREE.Vector3(), uDy: new THREE.Vector3(), uSd: new THREE.Vector3() });
    // un plan filmé d'avance (film.js) entre ici, à la place du tirage ; sur un téléphone debout, on en garde le milieu
    this.m7 = mat(`uniform sampler2D uIm; uniform float uLa; varying vec2 vU; void main(){ gl_FragColor = vec4(texture2D(uIm, vec2(.5+(vU.x-.5)*uLa, vU.y)).rgb, 1.); }`, { uIm: null, uLa: 1 });
    // 6. la projection : un plan se fond dans le suivant ; les bords un peu plus sombres, le grain de la pellicule, et le noir quand la scène s'ouvre ou se ferme
    this.m6 = mat(`uniform sampler2D uIm, uAv; uniform vec2 uTa; uniform float uT, uK, uNoir; varying vec2 vU;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float gr(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1.,0.)), f.x), mix(h(i+vec2(0.,1.)), h(i+1.), f.x), f.y)-.5; }
void main(){ vec3 c = texture2D(uIm, vU).rgb; if(uK < .999) c = sqrt(mix(pow(texture2D(uAv, vU).rgb, vec3(2.)), c*c, uK)); vec2 p = (vU-.5)*vec2(1.,.82); c *= 1.-.34*smoothstep(.34,.82,length(p)); c *= uNoir; float L = dot(c, vec3(.2126,.7152,.0722));
 vec2 g = vU*uTa; float n = gr(g*.92+uT*vec2(37.1,17.7))*.75+gr(g*.43+uT*vec2(-11.3,29.9))*.45; c += n*vec3(1.,.96,1.06)*mix(.060, .026, smoothstep(.05,.85,L))*uNoir; gl_FragColor = vec4(c, 1.); }`, { uIm: null, uAv: null, uTa: new V2(), uT: 0, uK: 1, uNoir: 1 });
  }
  // l'heure de la prochaine image : vingt-quatre par seconde, tenues à l'horloge de l'écran ; en retard, on n'essaie pas de rattraper
  tic(t) { t /= 1000; const F = this.film; if (F?.court) { const d = t - (this.vu ?? t - PAS); const G = F.relais || F; if (!G.neuve && d < .15) return 0; G.neuve = false; this.vu = t; this.suite = 0; return Math.min(.15, Math.max(.001, d)); } this.vu = undefined; if (t < this.suite - .005) return 0; if (!this.suite || t - this.suite > .5) { this.suite = t; this.chauffe = t + 2.5; } const tard = t - this.suite, n = 1 + Math.floor(tard / PAS + .1); this.suite += n * PAS; if (tard > PAS * .7) { if (t > this.chauffe && ++this.lent > 14 && this.ech > .55) { this.ech *= .82; this.lent = 0; this.w = 0; } } else this.lent = Math.max(0, (this.lent || 0) - .25); return Math.min(.1, n * PAS); }
  tailler(L, A) {
    const w = Math.round(Math.min(LARGE, L) * this.ech / 8) * 8, h = Math.round(w / A / 8) * 8; if (this.w === w && this.h === h) return; this.jeter(); this.w = w; this.h = h;
    const P = { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, D = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type); D.format = THREE.DepthStencilFormat;
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...P, colorSpace: this.r.outputColorSpace, internalFormat: 'RGBA8', stencilBuffer: true, samples: this.brut ? 0 : 4, depthTexture: D }); this.rt.isXRRenderTarget = true; // les matières y posent les mêmes couleurs qu'à l'écran
    const petit = (k, n = 1) => Array.from({ length: n }, () => new THREE.WebGLRenderTarget(Math.ceil(w / k), Math.ceil(h / k), { ...P, depthBuffer: false })); [this.a1, this.a2] = petit(2, 2); [this.h1, this.h2] = petit(8, 2); [this.ra] = petit(4); [this.g1, this.g2] = petit(1, 2); this.fondu = 1;
  }
  // la taille d'un grain de lumière à un mètre, en points de cette image
  echelle(cam) { const E = this.r.domElement, K = cadre(E.width, E.height); this.tailler(K.w, K.a); return this.h / (2 * Math.tan(cam.fov * Math.PI / 360)); }
  jeter() { for (const k of ['rt', 'a1', 'a2', 'h1', 'h2', 'ra', 'g1', 'g2']) { this[k]?.depthTexture?.dispose(); this[k]?.dispose(); this[k] = null; } this.w = this.h = 0; }
  fermer() { if (!this.ouvert) return false; this.ouvert = false; eclairer(null); ruisseler(0, 0); this.jeter(); this.suite = this.lent = 0; this.ech = Math.min(1, this.ech / .82); /* une scène trop lourde n'abîme pas toutes les suivantes */ this.noir = 0; this.plan = this.film = null; return true; }
  // une seule fois : cette puce sait-elle rendre la profondeur de la scène ? Sinon, sans lissage des bords ; et sinon encore, l'image nue dans son cadre
  sonder_() {
    const g = this.r.getContext(), { width: w, height: h } = this.a1, P = new Uint8Array(w * 4); let a = 255, b = 0; for (const y of [.25, .45, .6, .8]) { this.r.readRenderTargetPixels(this.a1, 0, Math.floor(h * y), w, 1, P); for (let i = 3; i < P.length; i += 4) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); } }
    while (g.getError()); if (b - a > 3) return this.su = true; this.brut = (this.brut || 0) + 1; this.jeter(); return false;
  }
  passe(m, vers) { this.q.material = m; this.r.setRenderTarget(vers); this.r.render(this.sc, this.cam); }
  // sur qui faire le point : la scène le dit (cine.net), sinon ce que la caméra regarde ; d'un visage à l'autre, le point glisse, et après une coupe il est déjà fait
  viser(c, cam, dt) {
    const q = c.net || c.cam[1], v = Array.isArray(q) ? this.v.set(...q) : this.v.set(q.x, q.y + 1.4 * (q.ech || 1), q.z); cam.getWorldDirection(this.a); const d = Math.max(3, this.v.sub(cam.position).dot(this.a)), coupe = !this.ouvert || !!c.coupe || this.p.distanceTo(cam.position) > 5; c.coupe = 0; eclairer(c.lampe); ruisseler(c.mouille || 0, c.t); this.p.copy(cam.position); this.d = coupe ? d : this.d + (d - this.d) * (1 - Math.exp(-dt * 3.2));
    if (coupe && this.ouvert) this.couper_(c); // un nouveau plan : le précédent s'efface dans le nouveau
    // un vrai objectif voit tout net de loin : flouter un paysage en ferait une maquette. Le flou reste à ce qui frôle la caméra, et au fond des plans serrés
    return .021 * (c.flou ?? 1) * Math.min(1, Math.pow(15 / this.d, 1.35));
  }
  // le dernier tirage du plan qui finit est gardé, le temps du fondu ; net : d'une coupe franche, sans fondu
  couper_(c) { if (c.franc) { c.franc = 0; this.fondu = 1; return; } [this.g1, this.g2] = [this.g2, this.g1]; this.fondu = 0; }
  // dans son cadre, sur l'écran noir
  ecran_(K) { const r = this.r, E = r.domElement, p = r.getPixelRatio(); r.setRenderTarget(null); r.clear(); r.setViewport(K.x / p, K.y / p, K.w / p, K.h / p); return () => r.setViewport(0, 0, E.width / p, E.height / p); }
  tirer_(K, c, dt) {
    this.fondu = Math.min(1, this.fondu + dt / (c.fondu ?? FONDU)); this.noir = Math.min(1, (this.noir ?? 1) + dt / 1.6); const k = this.fondu, no = Math.min(this.noir, 1 - (c.sortie || 0));
    { const u = this.m6.uniforms, l = x => x * x * (3 - 2 * x); u.uIm.value = this.g1.texture; u.uAv.value = this.g2.texture; u.uK.value = l(k); u.uNoir.value = l(Math.max(0, no)); u.uTa.value.set(1080 * K.a, 1080); u.uT.value = this.n; }
    { const fin = this.ecran_(K); this.passe(this.m6, null); fin(); }
  }
  // le film d'une scène : rien n'est calculé, l'image est prête. Entrée et sortie se fondent comme entre deux plans ; dedans, il mène ses propres coupes
  projeter(F, c, dt) {
    const E = this.r.domElement, K = cadre(E.width, E.height); this.tailler(K.w, K.a); this.n = (this.n + 1) % 997; if (this.film !== F) { if (this.ouvert) this.couper_(c); this.film = F; } c.coupe = 0;
    const u = this.m7.uniforms; u.uIm.value = F.image; u.uLa.value = Math.min(1, K.a / F.large); this.passe(this.m7, this.g1); this.tirer_(K, c, dt); this.ouvert = true;
  }
  rendre(sc, cam, c, dt) {
    if (c.film?.image) return this.projeter(c.film, c, dt); this.film = null;
    const r = this.r, E = r.domElement, K = cadre(E.width, E.height), R = this.viser(c, cam, dt); this.tailler(K.w, K.a); const { w, h } = this, A = r.shadowMap.autoUpdate; this.n = (this.n + 1) % 997;
    const cadrerEcran = () => this.ecran_(K);
    if (this.brut > 1) { const fin = cadrerEcran(), ac = r.autoClear; r.autoClear = false; r.render(sc, cam); r.autoClear = ac; fin(); this.ouvert = true; return; }
    { const e = r.toneMappingExposure; r.toneMappingExposure = e * (c.pose ?? 1); r.setRenderTarget(this.rt); r.render(sc, cam); r.toneMappingExposure = e; } r.shadowMap.autoUpdate = false; { const e = cam.matrixWorld.elements, t = Math.tan(cam.fov * Math.PI / 360), X = e[1] * t * cam.aspect, Y = e[5] * t; this.ho.set(-e[9] - X - Y, 2 * X, 2 * Y, Math.max(.3, cam.position.y - .12)); } for (const m of [this.m1, this.m4]) m.uniforms.uHo.value.copy(this.ho); const net = [cam.near, cam.far, this.d, R], prof = this.rt.depthTexture, { m1, m2, m3, m4 } = this;
    { const u = m1.uniforms; u.uIm.value = this.rt.texture; u.uProf.value = prof; u.uPx.value.set(1 / w, 1 / h); u.uNet.value.set(net[0], net[1], net[2], this.su ? R : -1); this.passe(m1, this.a1); if (!this.su && this.sonder_()) { u.uNet.value.w = R; this.passe(m1, this.a1); } } if (!this.su) { r.shadowMap.autoUpdate = A; r.shadowMap.needsUpdate = true; return this.rendre(sc, cam, c, dt); }
    { const u = m2.uniforms; u.uIm.value = this.a1.texture; u.uR.value.set(R * 1.7 * h / w, R * 1.7); this.passe(m2, this.a2); }
    { const u = m3.uniforms; u.uIm.value = this.a2.texture; u.uS.value = 1; u.uPx.value.set(6 / w, 0); this.passe(m3, this.h1); u.uIm.value = this.h1.texture; u.uS.value = 0; u.uPx.value.set(0, 8 / h); this.passe(m3, this.h2); u.uIm.value = this.h2.texture; u.uPx.value.set(14 / w, 0); this.passe(m3, this.h1); }
    // où est le soleil à l'écran, et combien il perce
    const so = this.so.copy(c.soleil_ || uSoleil.value); let sz = 0; { const p = this.p2.copy(so).multiplyScalar(1000).add(cam.position).project(cam), f = so.dot(this.a); if (f > .25 && c.rayons) { sz = c.rayons * Math.min(1, (f - .25) * 2.2) * Math.max(0, 1 - Math.max(0, Math.max(Math.abs(p.x), Math.abs(p.y)) - 1.05) * 2.2); this.sol.set(p.x * .5 + .5, p.y * .5 + .5, sz); } else this.sol.z = 0; }
    if (sz > .01) { const u = this.m5.uniforms; u.uIm.value = this.a1.texture; u.uProf.value = prof; u.uSol.value.copy(this.sol); this.passe(this.m5, this.ra); }
    { const u = m4.uniforms, A_ = c.air || SANS_AIR; u.uIm.value = this.rt.texture; u.uFl.value = this.a2.texture; u.uHa.value = this.h1.texture; u.uRa.value = sz > .01 ? this.ra.texture : RIEN; u.uProf.value = prof; u.uPf.value.set(1 / this.a2.width, 1 / this.a2.height); u.uPx.value.set(1 / w, 1 / h); u.uNet.value.set(...net); u.uAir.value.set(...A_[0], A_[2]); u.uAir2.value.set(...A_[1], A_[3] ?? 20); u.uSol.value.copy(this.sol); u.uTr.value.set(...(c.teinteR || DORES)); { const q = c.nappe; u.uNap.value.set(q?.d || 0, q?.h || 1, q?.k || 0, q?.r || 1); if (q) { const e = cam.matrixWorld.elements, t = Math.tan(cam.fov * Math.PI / 360), X = t * cam.aspect; u.uBr.value = uni.bruit.value; u.uNax.value.set(q.x, q.z); u.uTm.value = c.t; u.uO.value.copy(cam.position); u.uDa.value.set(-e[8], -e[9], -e[10]); u.uDx.value.set(e[0] * X, e[1] * X, e[2] * X); u.uDy.value.set(e[4] * t, e[5] * t, e[6] * t); u.uSd.value.copy(so); } } this.passe(m4, this.g1); }
    this.tirer_(K, c, dt); r.shadowMap.autoUpdate = A; this.ouvert = true;
  }
}
