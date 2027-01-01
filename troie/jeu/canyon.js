// La gorge aux colosses : l'image du démarrage. Deux statues géantes gardent une rivière. À l'ouverture rien ne bouge ;
// l'eau et la brume s'éveillent une fois le jeu chargé, et la caméra n'avance que si l'on choisit un mode ou que l'on part.
// Le décor est peint d'avance en trois calques (gorge, Achéen, Troyen), chacun avec sa profondeur : on peut donc vraiment s'y déplacer.
// L'eau, la brume, les rayons, les nefs et les oiseaux sont dessinés en direct. Tout tourne à part du jeu, pour ne jamais saccader pendant le chargement.
import { Cadence } from './cadence.js';
const borne = (v, a, b) => v < a ? a : v > b ? b : v, doux = t => { t = borne(t, 0, 1); return t * t * (3 - 2 * t); };
const TETE = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uN, uNu; uniform float uT, uL; uniform vec3 uO;
vec4 br(vec2 p){ return texture(uN, p); }
float fb(vec2 p){ return br(p).r*.62+br(p*2.7+.37).g*.27+br(p*7.1+.71).b*.11; }
// le ciel : clair et chaud au fond de la gorge, plus froid en haut, quelques voiles qui passent
vec3 ciel(vec3 d){ float h = max(d.z, 0.), c = max(0., dot(normalize(d.xy), vec2(.0,1.))); vec3 k = mix(vec3(.965,.850,.690), vec3(.600,.665,.735), smoothstep(.0,.36,h)); k = mix(k, vec3(.265,.360,.495), smoothstep(.26,.85,h));
 vec2 p = d.xy/(h+.13)*.105+vec2(uT*.00030,-uT*.00016); vec2 n = texture(uNu, p).rg; float v = n.r*smoothstep(.03,.24,h); vec3 nu = mix(mix(vec3(.70,.66,.66), vec3(.45,.49,.57), smoothstep(.1,.7,h)), mix(vec3(1.,.90,.745), vec3(1.,.955,.88), smoothstep(.1,.6,h)), smoothstep(.10,.85,n.g)); k = mix(k, nu, v*.88);
 k += vec3(.10,.065,.015)*exp(-h*7.)*pow(c, 5.); return mix(k*vec3(.52,.62,.82), k, uL); }
// la brume : elle s'épaissit avec la distance et dort au ras de l'eau
float brume(vec3 w, float d){ float a = 1.-exp(-pow(max(0., d-5.6)/15.5, 1.12)); float n = fb(w.xy*.055+vec2(uT*.0022,-uT*.0013)); float b = exp(-max(w.z,0.)*1.75)*smoothstep(.30,.80,n+.08)*(1.-exp(-max(0.,d-2.5)*.17)); return 1.-(1.-a)*(1.-b*.62); }
vec3 teinte(vec3 v, float d){ vec3 c = ciel(normalize(vec3(v.x*.4, abs(v.y)+.001, max(v.z,0.)*.55))); return mix(c, c*vec3(.86,.90,.97), exp(-d*.05)); }
`, CALQUE_V = `#version 300 es
layout(location=0) in vec2 aP; layout(location=1) in float aZ; uniform vec4 uB; uniform vec2 uZ, uX; uniform vec4 uP; uniform mat4 uC, uVP; uniform vec3 uMi; out vec2 vU; out vec3 vW;
void main(){ vec2 e = aP+uX*(step(.9999,aP)-step(aP,vec2(.0001))); vec2 q = mix(uB.xy, uB.zw, e); float z = 1./mix(uZ.x, uZ.y, aZ); vec3 c = vec3((q*2.-1.+uP.zw)*z/uP.xy, -z); vec4 w = uC*vec4(c,1.); vU = vec2(e.x, 1.-e.y); vW = w.xyz; gl_Position = uVP*vec4(w.xy, w.z*uMi.x, 1.); }`, CALQUE_F = TETE + `
in vec2 vU; in vec3 vW; out vec4 o; uniform sampler2D uI, uS; uniform vec4 uE; uniform vec3 uMi; uniform vec2 uH;
void main(){ if(vW.z < (uMi.x < 0. ? -.35 : 0.)) discard; vec4 t = texture(uI, vU); if(t.a < .02) discard; float f = texture(uS, vU).r;
 // le soleil se lève sur la pierre : la lumière descend des têtes jusqu'à l'eau, puis l'ombre des nuages passe
 float se = smoothstep(-.35,.35, vW.z-uE.x+(br(vec2(vW.x*.05+vW.y*.03,.3)).r-.5)*1.2), nu = smoothstep(.30,.62, fb(vec2(vW.x*.050+vW.z*.030+uT*.0030, vW.y*.045+uT*.0011)));
 float s = se*mix(.34, 1.10, nu); vec3 c = t.rgb; float g = f*(1.-s); vec3 a = mix(vec3(1.), vec3(.80,.90,1.10), f*(1.-s)*.8); c *= pow(max(1.-g, .02), .62)*a; c *= mix(vec3(1.), vec3(1.05,1.0,.94), f*s); c = mix(c, c*c*(3.-2.*c), .30)*uE.y*mix(.50, 1., smoothstep(.0,.045,vW.z+(br(vW.xy*.8).r-.5)*.04)); // la pierre est mouillée au ras de l'eau

 vec3 v = vW-uO; float d = length(v); float h = brume(vW, d)*uE.z; float bord = uH.x > 0. ? smoothstep(1., uH.x, 1.-vU.y) : 1.; vec3 ha = teinte(v/d, d); o = vec4(mix(c, ha*t.a, h), t.a); o *= bord; }`,
CIEL_V = `#version 300 es
layout(location=0) in vec2 aP; uniform mat4 uI; uniform vec3 uMi; out vec3 vD; out vec2 vS; void main(){ vec2 q = aP*2.-1.; vec4 a = uI*vec4(q,1.,1.), b = uI*vec4(q,-1.,1.); vD = a.xyz/a.w-b.xyz/b.w; vD.z *= uMi.x; vS = q; gl_Position = vec4(q, .9999, 1.); }`, CIEL_F = TETE + `
in vec3 vD; in vec2 vS; out vec4 o; void main(){ o = vec4(ciel(normalize(vD))+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.55)-.5)/200., 1.); }`,
RAYON_F = TETE + `
in vec3 vD; in vec2 vS; out vec4 o; uniform vec2 uA; void main(){ vec2 p = vec2(vS.x*uA.x, vS.y)-vec2(-1.55*max(uA.x,1.),1.75); float an = atan(p.y,p.x), l = length(p); float n = br(vec2(an*.42+uT*.0009, .13+uT*.0004)).r*.7+br(vec2(an*1.1-uT*.0013, .61)).g*.3; float r = smoothstep(.42,.86,n)*smoothstep(.5,1.4,l)*smoothstep(4.2,1.2,l)*smoothstep(-1.0,.25,vS.y); r *= .55+.45*smoothstep(.35,.65,fb(vec2(vS.x*.10+uT*.0030, vS.y*.12))); o = vec4(vec3(1.,.80,.52)*r*.15*uL, 0.); }`,
NAPPE_V = `#version 300 es
layout(location=0) in vec2 aP; uniform vec4 uQ; uniform mat4 uVP; uniform vec3 uMi; out vec2 vU; out vec3 vW; void main(){ vW = vec3((aP.x-.5)*uQ.y+uQ.z, uQ.x, aP.y*uQ.w); vU = aP; gl_Position = uVP*vec4(vW.xy, vW.z*uMi.x, 1.); }`, NAPPE_F = TETE + `
in vec2 vU; in vec3 vW; out vec4 o; uniform vec4 uE; void main(){ vec2 p = vec2(vW.x*.085+vW.y*.37+uT*.0040*uE.w, vW.z*.17+vW.y*.21-uT*.0012); float n = fb(p+.03*vec2(br(p*1.9+uT*.0008).g, 0.)); float a = smoothstep(.34,.92,n)*smoothstep(1.,.15,vU.y)*smoothstep(.0,.05,vU.y)*smoothstep(0.,.16,vU.x)*smoothstep(1.,.84,vU.x)*uE.x; vec3 v = vW-uO; float d = length(v); o = vec4(teinte(v/d, d)*1.03*a, a); }`,
NEF_V = `#version 300 es
layout(location=0) in vec2 aP; uniform vec4 uQ; uniform mat4 uVP; uniform vec3 uMi, uR; out vec2 vU; out vec3 vW; void main(){ float r = uR.x, c = cos(r), s = sin(r); vec2 q = vec2((aP.x-.5)*uQ.w*uR.z, aP.y*uQ.w-.045*uQ.w); q = vec2(q.x*c-q.y*s, q.x*s+q.y*c); vW = vec3(uQ.x+q.x, uQ.y, q.y+uQ.z); vU = vec2(aP.x, 1.-aP.y); gl_Position = uVP*vec4(vW.xy, vW.z*uMi.x, 1.); }`, NEF_F = TETE + `
in vec2 vU; in vec3 vW; out vec4 o; uniform sampler2D uI; void main(){ if(vW.z < 0.) discard; vec4 t = texture(uI, vU); if(t.a < .02) discard; vec3 v = vW-uO; float d = length(v); o = vec4(mix(t.rgb*mix(vec3(.62,.72,.9),vec3(1.),uL), teinte(v/d,d)*t.a, brume(vW,d)), t.a); }`,
EAU_V = `#version 300 es
layout(location=0) in vec2 aP; uniform mat4 uVP; out vec3 vW; out vec4 vC; void main(){ float y = -7.6+pow(aP.y, 2.6)*75.; vW = vec3((aP.x-.5)*(24.+aP.y*90.), y, 0.); vC = uVP*vec4(vW,1.); gl_Position = vC; }`, EAU_F = TETE + `
in vec3 vW; in vec4 vC; out vec4 o; uniform sampler2D uR;
void main(){ vec3 v = vW-uO; float d = length(v); vec3 r = v/d; vec2 p = vW.xy; float t = uT;
 vec2 n = (br(p*vec2(.13,.10)+vec2(t*.0042,-t*.0060)).rg-.5)*1.1+(br(p*vec2(.34,.27)-vec2(t*.0085,t*.0105)).ba-.5)*.75+(br(p*vec2(1.02,.80)+vec2(-t*.017,-t*.021)).gr-.5)*.42*smoothstep(9.,2.,d)+(br(p*2.7+vec2(t*.030,-t*.034)).rb-.5)*.20*smoothstep(4.5,1.,d); n *= mix(.062,.030,smoothstep(3.,16.,d));
 vec2 s = vC.xy/vC.w*.5+.5; float gr = max(-r.z, .015); s += vec2(n.x*.55, n.y*1.25)*vec2(.9,1.)*min(1., 3.2/d)*(.45+gr*1.6); vec3 re = texture(uR, clamp(s, .002, .998)).rgb; re = mix(re, ciel(normalize(vec3(r.x+n.x*2., r.y, .34+n.y*3.))), .10);
 float co = clamp(gr+n.y*1.4, .02, 1.), fr = .03+.97*pow(1.-co, 4.6); vec3 fo = mix(vec3(.045,.085,.088), vec3(.085,.115,.105), smoothstep(-.03,.05,n.x+n.y)); vec3 c = mix(fo*mix(vec3(.6,.75,.95),vec3(1.),uL), re*vec3(.90,.94,.96), fr*.94);
 c = mix(c, teinte(r,d), brume(vec3(vW.xy,.02), d)*.88); o = vec4(c, 1.); }`,
OISEAU_V = `#version 300 es
layout(location=0) in vec4 aP; layout(location=1) in vec4 aI; uniform mat4 uVP; uniform float uT; uniform vec3 uO; out float vD; void main(){ float t = uT*.10*aI.w+aI.z*6.283, R = aI.x; vec3 c = vec3(R*cos(t)+(aI.z-.5)*2.2, 2.6+R*.8*sin(t)+aI.z*4., aI.y+.25*sin(t*1.7+aI.z*9.)); vec2 f = normalize(vec2(-sin(t), .8*cos(t))); float pl = smoothstep(-.2,.6,sin(uT*.23+aI.z*21.)), ba = sin(uT*(3.4+aI.w)+aI.z*40.)*pl*.75+.18; float e = .026*(.8+.5*aI.z); vec3 q = vec3(f*aP.x, 0.)+vec3(-f.y, f.x, 0.)*aP.y+vec3(0.,0.,abs(aP.y)*ba+aP.z); vec3 w = c+q*e; vD = length(w-uO); gl_Position = uVP*vec4(w,1.); }`, OISEAU_F = TETE + `
in float vD; out vec4 o; void main(){ float a = .80*exp(-vD*.045); o = vec4(vec3(.16,.15,.15)*a, a); }`,
FIN_F = TETE + `
in vec3 vD; in vec2 vS; out vec4 o; uniform vec4 uE; void main(){ float v = 1.-.42*smoothstep(.55,1.75,length(vS*vec2(.92,1.05))); float a = 1.-uE.x*v; o = vec4(uE.y*vec3(1.,.95,.84), max(a, uE.y)); }`, LEVER_F = `#version 300 es
precision highp float; in vec3 vD; in vec2 vS; out vec4 o; uniform sampler2D uPh; uniform float uK; void main(){ o = vec4(texture(uPh, vS*.5+.5).rgb*uK, 1.); }`;

const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; };
const inv = m => { const a = [...m], r = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; for (let i = 0; i < 4; i++) { let p = i; for (let j = i + 1; j < 4; j++) if (Math.abs(a[j * 4 + i]) > Math.abs(a[p * 4 + i])) p = j; if (p !== i) for (let k = 0; k < 4; k++) { [a[i * 4 + k], a[p * 4 + k]] = [a[p * 4 + k], a[i * 4 + k]];[r[i * 4 + k], r[p * 4 + k]] = [r[p * 4 + k], r[i * 4 + k]]; } const d = a[i * 4 + i]; for (let k = 0; k < 4; k++) { a[i * 4 + k] /= d; r[i * 4 + k] /= d; } for (let j = 0; j < 4; j++) if (j !== i) { const f = a[j * 4 + i]; for (let k = 0; k < 4; k++) { a[j * 4 + k] -= f * a[i * 4 + k]; r[j * 4 + k] -= f * r[i * 4 + k]; } } } return new Float32Array(r); };

// où se place l'œil : x, y, z, puis de combien la vue se serre et se décale, et l'éclat du soleil quand on part
export const VUES = { menu: { x: 0, y: 0, z: 0, s: 1, c: 0, f: 0, e: 0 }, camp: { x: 0, y: .35, z: .05, s: .97, c: 0, f: 0, e: 0 }, g: { x: .06, y: .6, z: .1, s: .80, c: -.27, f: .22, e: 0 }, d: { x: -.06, y: .6, z: .1, s: .78, c: .27, f: .22, e: 0 }, charge: { x: 0, y: 1.9, z: .2, s: .80, c: 0, f: 0, e: 0 }, partir: { x: 0, y: 2.3, z: .25, s: .74, c: 0, f: 0, e: 1 } };
// la vivacité de chaque déplacement : pendant un chargement, l'avancée est très lente et dure tant qu'il dure
const VIF = { charge: .22, partir: 1.3 }, vif = b => VIF[b] || 1.5;

export class Canyon {
  constructor(toile, base, o = {}) { this.c = toile; this.base = base; this.o = o; this.t = 0; this.lum = 1; this.vue = { ...VUES.menu }; this.elan = {}; this.vie = 0; this.eveil = false; this.repos = 9; this.but = 'menu'; this.camp = -1; this.eg = this.ed = 1; this.q = 1; this.lent = 0; this.noir = 1; this.W = this.H = 1; this.dpr = 1; }
  async ouvrir() {
    const gl = this.gl = this.c.getContext('webgl2', { alpha: false, antialias: false, depth: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl2');
    // l'appareil peut reprendre la carte graphique quand on quitte la page : on redessine tout au retour
    if (!this.garde) { this.garde = true; this.c.addEventListener('webglcontextlost', e => { this.pret = false; if (!this.fini) e.preventDefault(); }); this.c.addEventListener('webglcontextrestored', () => { if (this.fini) return; this.fbo = null; this.rw = this.rh = 0; this.ouvrir().catch(e => console.error(e)); }); }
    const lire = async (f, T) => { const r = await fetch(this.base + f); if (!r.ok) throw new Error(f); return T(r); }, im = f => lire(f, async r => createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }));
    const [meta, dz, a, as, g, gs, d, ds, nef, nua] = await Promise.all([lire('canyon.json', r => r.json()), lire('canyon.bin', r => r.arrayBuffer()), im('gorge.webp'), im('gorge-soleil.webp'), im('acheen.webp'), im('acheen-soleil.webp'), im('troyen.webp'), im('troyen-soleil.webp'), im('nef.webp'), im('nuages.webp')]); if (this.fini) return;
    this.meta = meta; const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const U = {}; return { p, u: k => k in U ? U[k] : U[k] = gl.getUniformLocation(p, k) }; };
    this.P = { calque: prog(CALQUE_V, CALQUE_F), ciel: prog(CIEL_V, CIEL_F), rayon: prog(CIEL_V, RAYON_F), nappe: prog(NAPPE_V, NAPPE_F), nef: prog(NEF_V, NEF_F), eau: prog(EAU_V, EAU_F), oiseau: prog(OISEAU_V, OISEAU_F), fin: prog(CIEL_V, FIN_F), lever: prog(CIEL_V, LEVER_F) }; this.photo = null;
    const tex = (src, mip = true) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); src.close?.(); return t; };
    { let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647, n = 256, N = new Uint8Array(n * n * 4), F = new Float32Array(n * n); for (let k = 0; k < 4; k++) { F.fill(0); let a = 1; for (let P = 8; P <= 64; P *= 2, a *= .55) { const G = Float32Array.from({ length: P * P }, () => R() * 6.2832), gx = G.map(Math.cos), gy = G.map(Math.sin), q = n / P; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / q, y = j / q, x0 = x | 0, y0 = y | 0, f = x - x0, g = y - y0, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10), d = (p, r, dx, dy) => { const c = (r % P) * P + p % P; return gx[c] * dx + gy[c] * dy; }, A = d(x0, y0, f, g), B = d(x0 + 1, y0, f - 1, g), C = d(x0, y0 + 1, f, g - 1), D = d(x0 + 1, y0 + 1, f - 1, g - 1); F[j * n + i] += a * ((A + (B - A) * u) * (1 - v) + (C + (D - C) * u) * v); } } let e = 0; for (const f of F) e += f * f; e = Math.sqrt(e / F.length); for (let i = 0; i < F.length; i++) N[i * 4 + k] = 255 * borne(.5 + F[i] / e * .17, 0, 1); }
      this.bruit = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.bruit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, N); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    const vao = (P, I, n = 2, plus) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0); plus?.(); const i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null); return { v, n: I.length, T: I instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT }; };
    const grille = (nx, ny) => { const P = new Float32Array(nx * ny * 2), I = new Uint32Array((nx - 1) * (ny - 1) * 6); let k = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { P[(j * nx + i) * 2] = i / (nx - 1); P[(j * nx + i) * 2 + 1] = j / (ny - 1); if (i < nx - 1 && j < ny - 1) { const a = j * nx + i; I.set([a, a + 1, a + nx, a + 1, a + nx + 1, a + nx], k); k += 6; } } return [P, I]; };
    const calque = (m, i, s) => { const [P, I] = grille(m.nx, m.ny), z = new Uint16Array(dz, m.o, m.nx * m.ny); return { m, i: tex(i), s: tex(s), g: vao(P, I, 2, () => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, z, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.UNSIGNED_SHORT, true, 0, 0); }) }; };
    if (gl.isContextLost()) return; this.L = { a: calque(meta.gorge, a, as), g: calque(meta.acheen, g, gs), d: calque(meta.troyen, d, ds) }; for (const t of [this.L.a.i, this.L.a.s]) { gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.MIRRORED_REPEAT); } this.nef = tex(nef); this.nua = tex(nua); gl.bindTexture(gl.TEXTURE_2D, this.nua); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT); { const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); } this.carre = vao(...grille(2, 2)); this.plan = vao(...grille(2, 40));
    { const n = 26, A = new Float32Array(n * 4), al = [.62, 0, 0, 0, -.62, 0, 0, 0, .02, 1.7, 0, 0, -.02, .5, 0, 0, .02, -1.7, 0, 0, -.02, -.5, 0, 0]; let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) A.set([.7 + R() * 2.4, 2.9 + R() * 2.2, R(), .7 + R() * .6], i * 4); this.vol = vao(new Float32Array(al), new Uint16Array([0, 2, 3, 0, 3, 1, 0, 1, 5, 0, 5, 4]), 4, () => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1); }); this.vol.k = n; }
    const V = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) V[j * 4 + i] = meta.V[i][j]; this.V = V; this.C2W = inv(V); this.pret = true; this.repos = 9; this.taille(this.W, this.H, this.dpr);
  }
  // changer la taille efface l'image : on le fait juste avant de dessiner la suivante, sans éclair noir quand l'iPad tourne
  taille(W, H, dpr) { this.W = W; this.H = H; this.dpr = dpr; this.redim = true; }
  ajuster() { this.redim = false; const { W, H, dpr } = this, gl = this.gl, w = Math.max(2, Math.round(W * dpr * this.q)), h = Math.max(2, Math.round(H * dpr * this.q)); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    const rw = Math.max(2, Math.round(w * .5)), rh = Math.max(2, Math.round(h * .5)); if (this.rw === rw && this.rh === rh) return; this.rw = rw; this.rh = rh; if (!this.fbo) { this.fbo = gl.createFramebuffer(); this.ref = gl.createTexture(); this.pro = gl.createRenderbuffer(); } gl.bindTexture(gl.TEXTURE_2D, this.ref); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, rw, rh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindRenderbuffer(gl.RENDERBUFFER, this.pro); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, rw, rh); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ref, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.pro); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  viser(but, camp = -1) { this.but = but; this.camp = camp; if (but !== 'menu') this.eveil = true; }
  eveiller() { this.eveil = true; }
  // la première image est calculée, encore noire, et posée à l'écran : le lever peut commencer
  async posee() {
    const gl = this.gl, raf = globalThis.requestAnimationFrame, attendre = (f, ms) => new Promise(ok => { const t = setTimeout(ok, ms); f?.(() => { clearTimeout(t); ok(); }); }), t0 = performance.now(); this.pas(0); const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    while (s && performance.now() - t0 < 4000 && !gl.isContextLost() && gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED) await attendre(null, 12); if (s) gl.deleteSync(s); for (let i = 0; i < 2; i++) await attendre(raf && (f => raf(f)), 60);
  }
  // la roche se prolonge en miroir au-delà du tableau : quand la caméra dérive, on ne voit jamais le bord
  // la fenêtre sur le tableau : toute la hauteur en paysage, plus de ciel et d'eau en portrait
  cadre() {
    const v = this.vue, a = this.W / this.H, P = this.meta.P, ty = P[1][2] / P[1][1], hy = 1 / P[1][1], hx = 1 / P[0][0], plein = hy * 2 * .905; let w = Math.max(plein * a, .66 + .16 * Math.min(1, Math.max(0, v.s - .8) / .17)); w = Math.min(w, hx * 2 * .93); let h = w / a; const ext = Math.max(0, h - plein) * v.s; w *= v.s; h *= v.s; this.portrait = ext > .001;
    // en portrait, l'image gagne du ciel en haut et de l'eau en bas ; de près, on vise plutôt les visages
    const b = ty - hy + hy * 2 * (.050 + .42 * Math.max(0, 1 - v.s)) - ext * (.42 + v.f), large = borne((a - .9) / .4, 0, 1), m = Math.max(0, hx * 1.10 - w / 2), c = borne(v.c + v.f * w * large, -m, m), l = c - w / 2, r = c + w / 2, t = b + h, n = .1, f = 160; return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, (r + l) / (r - l), (t + b) / (t - b), -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
  }
  // chaque réglage est tenu par un ressort sans rebond : il part et s'arrête en douceur. Rend vrai si quelque chose a bougé
  temps(dt) {
    const B = VUES[this.but] || VUES.menu, v = this.vue, w = this.elan, o = vif(this.but), x = Math.exp(-o * dt); let bouge = false;
    for (const k in B) { const d = v[k] - B[k], u = w[k] || 0; if (Math.abs(d) < 2e-4 && Math.abs(u) < 2e-4) { v[k] = B[k]; w[k] = 0; continue; } const q = (u + o * d) * dt; w[k] = (u - o * q) * x; v[k] = B[k] + (d + q) * x; bouge = true; }
    if (this.eveil) { this.vie = Math.min(1, this.vie + dt / 5); this.t += dt * doux(this.vie); bouge = true; }
    const cl = (x, b) => x + (b - x) * (1 - Math.exp(-dt * 2.2)), c = this.camp; this.eg = cl(this.eg, c === 0 ? .50 : c === 1 ? 1.32 : 1); this.ed = cl(this.ed, c === 1 ? .50 : 1); return bouge;
  }
  pas(dt) {
    // au repos, l'image reste affichée : on ne la redessine que deux fois par seconde, et le chargement a l'appareil pour lui
    if (!this.pret) return; const bouge = this.temps(dt), leve = this.noir > 0; this.repos += dt; if (!bouge && !this.redim) { if (leve && this.photo) return this.lever(dt); if (!leve && this.repos < .5) return; } this.repos = 0;
    // si l'appareil peine, on dessine un peu moins fin ; le ralenti, lui, reste parfait
    if (bouge && dt > .024) this.lent += dt > .034 ? 2 : 1; else this.lent = Math.max(0, this.lent - .5); if (this.lent > 60 && this.q > .6 && !this.o.fige) { this.q *= .82; this.lent = 0; this.taille(this.W, this.H, this.dpr); }
    if (this.redim) this.ajuster(); const gl = this.gl, v = this.vue;
    const C = this.C2W; this.O = [C[12] + v.x, C[13] + v.y, C[14] + v.z]; this.VP = mul(this.cadre(), mul(this.V, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -v.x, -v.y, -v.z, 1])));
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.rw, this.rh); this.scene(-1); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.c.width, this.c.height); this.scene(1);
    if (leve) { gl.activeTexture(gl.TEXTURE1); if (!this.photo) { this.photo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.photo); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); } gl.bindTexture(gl.TEXTURE_2D, this.photo); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, this.c.width, this.c.height, 0); this.lever(dt); }
  }
  // l'ouverture part du noir : l'image est dessinée une fois, gardée, puis éclairée peu à peu. Une image retardée par le chargement n'avance le fondu que d'un vingtième : il ne saute jamais
  lever(dt) {
    const gl = this.gl, p = this.P.lever, n = performance.now(); this.noir = Math.max(0, this.noir - (dt && Math.min(.12, (n - (this.tL ?? n)) / 1000)) / 2.4); this.tL = n; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.photo); gl.uniform1i(p.u('uPh'), 1); gl.uniform1f(p.u('uK'), doux(1 - this.noir)); gl.bindVertexArray(this.carre.v); gl.drawElements(gl.TRIANGLES, this.carre.n, this.carre.T, 0);
    if (!this.noir) { gl.deleteTexture(this.photo); this.photo = null; }
  }
  scene(mi) {
    const gl = this.gl, P = this.P, VP = this.VP, mir = mi < 0, IV = inv(VP); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const use = p => { gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.bruit); gl.uniform1i(p.u('uN'), 0); if (p.u('uNu')) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.nua); gl.uniform1i(p.u('uNu'), 3); } gl.uniform1f(p.u('uT'), this.t + 60); gl.uniform1f(p.u('uL'), this.lum); gl.uniform3f(p.u('uO'), this.O[0], this.O[1], this.O[2]); gl.uniform3f(p.u('uMi'), mi, 0, 0); gl.uniformMatrix4fv(p.u('uVP'), false, VP); return p; }, dess = g => { gl.bindVertexArray(g.v); gl.drawElements(gl.TRIANGLES, g.n, g.T, 0); }, lier = (p, k, n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(k), n); };
    gl.disable(gl.BLEND); gl.depthMask(false); let p = use(P.ciel); gl.uniformMatrix4fv(p.u('uI'), false, IV); dess(this.carre); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const seuil = 6.2 - 7.4 * this.lum, M = this.meta, calque = (L, e, z = 1) => { p = use(P.calque); lier(p, 'uI', 1, L.i); lier(p, 'uS', 2, L.s); gl.uniform4f(p.u('uB'), ...L.m.b); gl.uniform2f(p.u('uZ'), ...L.m.z); gl.uniform2f(p.u('uX'), L === this.L.a ? .16 : 0, L === this.L.a && !this.portrait ? .10 : 0); gl.uniform4f(p.u('uP'), M.P[0][0], M.P[1][1], M.P[0][2], M.P[1][2]); gl.uniformMatrix4fv(p.u('uC'), false, this.C2W); gl.uniform4f(p.u('uE'), seuil, e, z, 0); gl.uniform2f(p.u('uH'), this.portrait && L === this.L.a ? .86 : 0, 0); gl.depthMask(true); if (L !== this.L.a) gl.depthFunc(gl.ALWAYS); dess(L.g); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); };
    const nappe = (y, l, h, a, vit) => { p = use(P.nappe); gl.uniform4f(p.u('uQ'), y, l, 0, h); gl.uniform4f(p.u('uE'), a, 0, 0, vit); dess(this.carre); };
    calque(this.L.a, .5 + .25 * (this.eg + this.ed) + (this.camp >= 0 ? -.10 : 0)); if (!mir) { p = use(P.eau); lier(p, 'uR', 1, this.ref); gl.disable(gl.BLEND); gl.depthMask(true); dess(this.plan); gl.enable(gl.BLEND); gl.depthMask(false); nappe(17, 16, 3.4, .55, .6); }
    for (const [x, y0, e, ph] of [[.30, 3.1, .46, 0], [-.22, 8.5, .46, 2.1], [.75, 16, .46, 4]]) { const y = y0 + (this.t * .012 + ph) % 6, r = .020 * Math.sin(this.t * .52 + ph); p = use(P.nef); lier(p, 'uI', 1, this.nef); gl.uniform4f(p.u('uQ'), x + (y > 8 ? (y - 8) * .05 : 0), y, .006 * Math.sin(this.t * .7 + ph), e); gl.uniform3f(p.u('uR'), r, 0, this.meta.nef); dess(this.carre); }
    if (!mir) { nappe(7.5, 11, 2.1, .62, 1); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE); p = use(P.rayon); gl.uniformMatrix4fv(p.u('uI'), false, IV); gl.uniform2f(p.u('uA'), this.W / this.H, 0); dess(this.carre); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); nappe(2.6, 9, 1.5, .55, -1.2);
      p = use(P.oiseau); gl.bindVertexArray(this.vol.v); gl.drawElementsInstanced(gl.TRIANGLES, this.vol.n, this.vol.T, 0, this.vol.k); }
    calque(this.L.g, this.eg); calque(this.L.d, this.ed);
    if (!mir) { nappe(-1.5, 8, .85, .50, 1.5); nappe(-3.1, 6, .50, .42, -2.2); gl.disable(gl.DEPTH_TEST); p = use(P.fin); gl.uniformMatrix4fv(p.u('uI'), false, IV); gl.uniform4f(p.u('uE'), 1, .92 * Math.max(0, this.vue.e) ** 2.2, 0, 0); dess(this.carre); }
  }
  fermer() { this.fini = true; this.pret = false; this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; }
}

// à part : la scène a son propre fil, elle ne connaît pas les à-coups du chargement
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  // l'horloge de ce fil n'est pas celle de l'écran : tant que la page bat la mesure (« tic »), c'est elle qui mène ; quand le chargement l'occupe, on continue seul
  let S = null, der = 0, dort = false, tic = -1e9, mene = false; const H = new Cadence(), peindre = (t, m) => { if (m !== mene) { mene = m; der = t - 1000 / 60; } const v = (t - der) / 1000; if (v <= 0) return; der = t; S.pas(Math.min(.05, H.lire(v))); };
  const image = t => { if (!S) return; self.requestAnimationFrame(image); if (dort) { der = t; return; } if (performance.now() - tic > 50) peindre(t, false); };
  const suivre = t => { const n = performance.now(), retard = performance.timeOrigin + n - t; if (!S || dort || retard > 20 && n - tic < 40) return; tic = n; peindre(t, true); };
  self.onmessage = async ({ data: m }) => { if (m.t === 'tic') suivre(m.h); else if (m.t === 'ouvrir') { try { S = new Canyon(m.toile, m.base); S.taille(m.W, m.H, m.dpr); await S.ouvrir(); await S.posee(); der = performance.now(); self.requestAnimationFrame(image); self.postMessage('pret'); } catch (e) { console.error(e); self.postMessage('panne'); } } else if (m.t === 'taille') S?.taille(m.W, m.H, m.dpr); else if (m.t === 'viser') S?.viser(m.but, m.camp); else if (m.t === 'eveiller') S?.eveiller(); else if (m.t === 'dormir') dort = m.v; else if (m.t === 'fermer') { S?.fermer(); S = null; self.close(); } };
}
