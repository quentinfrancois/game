// La carte du monde : le vrai relief de la Grèce, vu de très haut dans la lumière basse de l'accueil (fabrication : outils/carte/LISEZMOI.md).
// Par-dessus, tout bouge doucement : la houle, l'écume, les nuages et leurs ombres, la lave, les fumées, le gouffre.
import { ANCRES } from './ancres.js';

// d'où montent les fumées : lieu, décalage sur l'image
const FUMEES = [['lemnos', 0, .004], ['phlegra', -.003, -.004], ['cyclope', .005, -.004], ['chimere', 0, 0]];
const base = new URL('../monde/', import.meta.url).href, RAP = 4 / 3, borne = (v, a, b) => v < a ? a : v > b ? b : v;
const GLSL = `precision highp float; uniform sampler2D uM, uA, uN, uC; uniform vec4 uV; uniform float uT, uK, uZ; uniform vec3 uS; uniform vec2 uCh, uOl, uEn, uP0, uP1, uP2, uP3, uPan;
vec4 br(vec2 p){ return texture2D(uN, p); }
float fb(vec2 p){ return br(p).r*.50+br(p*2.03+.37).g*.27+br(p*4.1+.71).b*.15+br(p*8.3+.13).a*.08; }
const vec2 R = vec2(1.33333,1.);
// un nuage : lumière et opacité ; chacun a son seuil : les gros restent aux confins du monde, quelques petits passent au centre
vec2 nue(vec2 w, float cv){ vec3 n = texture2D(uC, w*1.45+vec2(uT*.0021,uT*.0005)+uPan).rgb; return vec2(n.r, n.g*smoothstep(n.b-.09, n.b+.09, cv)); }
// une fumée qui monte en bouffées et que le vent couche vers l'est
void fumee(inout vec3 c, vec2 w, vec2 v, float e, float k){ vec2 p = (w-v*R)/(.125*e); p.y = -p.y; float h = p.y; if(h < -.06 || h > 1.25 || abs(p.x-h*.62) > .85) return; float la = .040+.36*h, x = p.x-.62*h*h-.05*h*sin(h*5.-uT*.35+k), g = 1./(.55+h*.9);
 vec2 q = vec2(x*.26*g, h*.30-uT*.016)+k*.37; vec3 a = texture2D(uC, q).rgb, b = texture2D(uC, vec2(x*.47*g+.31, h*.52-uT*.026)+k*.21).rgb; float n = max(a.g, b.g*.85), lu = mix(b.r, a.r, step(b.g*.85, a.g)), bo = smoothstep(1.,.15,abs(x)/la);
 float d = bo*smoothstep(.02,.75,n*.75+.62*(1.-h)*bo)*smoothstep(-.05,.04,h)*smoothstep(1.2,.25,h); vec3 f = mix(vec3(.045,.040,.040), vec3(.42,.35,.28), lu*(.30+.70*smoothstep(0.,.8,h))); f += vec3(.9,.26,.05)*smoothstep(.15,.0,h)*.5*e; c = mix(c, f, d*.80); }
void main(){ vec2 u = uV.xy+gl_FragCoord.xy*uV.zw, w = u*R; vec4 a = texture2D(uA, u); float t = uT, mer = a.b, s = a.r*a.r*64.; // s : distance au rivage
 vec2 b1 = br(w*vec2(5.,8.)+vec2(t*.008,-t*.005)).rg-.5, b2 = br(w*vec2(17.,27.)-vec2(t*.013,-t*.009)).ba-.5; vec2 d = (b1*.0016+b2*.0009)*mer*smoothstep(1.,9.,s);
 // Charybde : l'eau tourne et plonge
 vec2 q = (w-uCh*R)/vec2(.052,.040); float r = length(q), go = 0.; if(r < 1.){ float an = atan(q.y,q.x)/6.28318, k = smoothstep(1.,.25,r), ph = an*2.+log(r+.04)*.85+t*.13; go = br(vec2(ph*.5, r*.55-t*.03)).g*.50+br(vec2(ph*1.+.3, r*1.6-t*.05)).b*.32+br(w*43.+d*90.).r*.18; d += vec2(-q.y,q.x)*.004*k; }
 vec3 c = texture2D(uM, u+d).rgb;
 if(mer > .02){
  // la houle : de longues rides qui avancent, claires du côté du soleil
  float h1 = br(w*vec2(22.,38.)+vec2(t*.020,-t*.012)).r, h2 = br(w*vec2(47.,83.)+vec2(t*.031,-t*.024)).g, h3 = br(w*vec2(9.,13.)+vec2(-t*.006,t*.004)).b, ho = h1*.45+h2*.30+h3*.25-.5; c *= 1.+ho*.42*mer;
  // le soleil bas se brise en paillettes, surtout vers l'ouest
  float e1 = br(w*vec2(58.,104.)+vec2(t*.050,t*.021)).r*br(w*vec2(41.,83.)-vec2(t*.036,-t*.052)).g, la = smoothstep(1.,.0,u.x)*.75+.25, zo = smoothstep(.40,.66,br(w*vec2(3.1,4.7)+vec2(t*.004,0.)).a*.6+h3*.4); c += vec3(1.,.80,.54)*smoothstep(.46,.74,e1)*(.02+.34*zo)*la*mer*smoothstep(1.,5.,s);
  // l'écume : de fines lignes qui viennent mourir au rivage
  float n = br(w*4.).r, m = br(w*29.+t*.006).g*.6+br(w*61.-t*.004).r*.4, v = sin(s*1.7+t*.5+n*7.); c += vec3(.74,.73,.68)*(smoothstep(.30,1.,v)*smoothstep(4.5,.3,s)*smoothstep(.42,.70,m)*.17+smoothstep(2.4,.0,s)*(.02+.13*m*m))*mer*mer; }
 if(r < 1.){ float k = smoothstep(1.,.30,r); c = mix(c, vec3(.010,.034,.042), k*(.18+.72*smoothstep(.42,.0,r))); c += vec3(.62,.64,.60)*smoothstep(.50,.78,go)*smoothstep(1.,.70,r)*smoothstep(.04,.26,r)*(.22+.40*smoothstep(.75,.25,r)); }
 // la lave et les feux palpitent
 float fl = .5+.5*br(vec2(t*.10,u.x*3.)).r+.12*sin(t*5.+u.x*90.); c *= 1.+a.g*.45*(fl-.55); c += vec3(1.,.34,.07)*texture2D(uA, u, 4.2).g*(.25+.50*fl);
 // l'Olympe rayonne, sa brume tourne
 { vec2 p = (w-uOl*R)/.115; float l = length(p), an = atan(p.y,p.x), ra = br(vec2(an*.11+.5, t*.006)).r*.6+br(vec2(an*.21-.2, -t*.009)).g*.4; c += vec3(1.,.80,.50)*exp(-l*l*3.4)*(.07+.05*smoothstep(.30,.80,ra)); float br_ = fb(p*vec2(.16,.30)+vec2(t*.004,0.)), an_ = exp(-pow((length(p*vec2(.80,1.35)+vec2(0.,-.42))-.42)/.20,2.)); c = mix(c, vec3(.86,.76,.62), an_*smoothstep(.40,.66,br_)*.72); }
 // une brume froide sort des Enfers
 { vec2 p = (w-uEn*R)/vec2(.050,.058); float l = length(p); if(l < 1.3){ float n = fb(p*vec2(.20,.26)+vec2(-t*.005,t*.007)); c = mix(c, vec3(.40,.50,.52), smoothstep(1.25,.1,l)*smoothstep(.40,.72,n)*.62); } }
 fumee(c, w, uP0, 1.05, 0.); fumee(c, w, uP1, .72, 1.); fumee(c, w, uP2, .62, 2.); fumee(c, w, uP3, .50, 3.);
 // les nuages et leurs ombres
 float bo = min(min(u.x, 1.-u.x)*1.3333, min(u.y*.80, (1.-u.y)*1.15)), se = mix(1.08, .20, smoothstep(.0,.20,bo))+.34*(br(w*.8+vec2(t*.0012,.3)).r-.5); vec2 no = nue(w+vec2(-.030,-.018), se), nu = nue(w, se); float vo = mix(1., .45, smoothstep(1.2,2.2,uZ));
 c *= mix(vec3(1.), vec3(.50,.55,.66), no.y*vo); c = mix(c, mix(vec3(.20,.225,.285), vec3(.99,.90,.76), nu.x*nu.x*.55+nu.x*.45), nu.y*.93*vo);
 // le lieu choisi : le soleil perce sur lui, le reste s'assombrit
 if(uS.z > 0.){ vec2 p = (w-uS.xy*R)/vec2(1.,.80); float l = length(p); c *= mix(1., mix(1.20, .66, smoothstep(.045,.22,l)), uS.z); c += vec3(.10,.065,.025)*exp(-l*l*330.)*uS.z; }
 vec2 e = u-.5; c *= 1.06-.62*dot(e,e); gl_FragColor = vec4(c*uK, 1.); }`;

export class Atlas {
  constructor(toile, dpr = 2) { this.c = toile; this.dpr = dpr; this.v = { x: 0, y: 0, s: 1 }; this.t = 0; this.k = 0; this.sel = null; this.sk = 0; this.maj_ = () => { }; }
  async ouvrir() {
    const img = f => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = base + f; }), [m, a, n] = await Promise.all([img('carte.webp?v=3'), img('masque.png?v=2'), img('nuages.webp')]);
    const gl = this.gl = this.c.getContext('webgl2', this.op = { alpha: false, antialias: false, powerPreference: 'low-power' }) || this.c.getContext('webgl', this.op); if (!gl) { this.c.style.background = `url(${base}carte.webp?v=3) 50% 50%/cover`; this.taille(); return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, GLSL)); gl.linkProgram(p); gl.useProgram(p); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    this.u = k => (this.lu ??= {})[k] ??= gl.getUniformLocation(p, k); const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    // sur téléphone, l'image est réduite avant d'aller sur la carte graphique : personne n'y verrait la différence
    const reduire = (src, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); return c; };
    const tex = (n, src, rep) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); let q = src; if (!rep && !gl.texStorage2D) q = reduire(src, n ? 1024 : Math.min(max, 4096), n ? 1024 : Math.min(max, 2048)); else if (!n) { const l = Math.min(max, ECHELLE < 1 ? 3072 : 4096); if (src.width > l) q = reduire(src, l, l * 3 / 4); } if (n === 2) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); };
    tex(0, m); tex(1, a); tex(3, n, true); { let s = 7; const N = new Uint8Array(256 * 256 * 4), P = 32, G = [...Array(4)].map(() => Float32Array.from({ length: P * P }, () => (s = s * 16807 % 2147483647) / 2147483647)); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) for (let k = 0; k < 4; k++) { const x = i / 8, y = j / 8, a0 = x | 0, b0 = y | 0, f = x - a0, g = y - b0, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (p, r) => G[k][(r % P) * P + p % P]; N[(j * 256 + i) * 4 + k] = 255 * ((q(a0, b0) * (1 - u) + q(a0 + 1, b0) * u) * (1 - v) + (q(a0, b0 + 1) * (1 - u) + q(a0 + 1, b0 + 1) * u) * v); } tex(2, N, true); }
    gl.uniform1i(this.u('uM'), 0); gl.uniform1i(this.u('uA'), 1); gl.uniform1i(this.u('uN'), 2); gl.uniform1i(this.u('uC'), 3); const A = ANCRES, pt = (u, k, dx = 0, dy = 0) => gl.uniform2f(this.u(u), A[k][0] + dx, A[k][1] + dy); pt('uCh', 'charybde'); pt('uOl', 'olympe', 0, -.012); pt('uEn', 'enfers', 0, .012); FUMEES.forEach(([k, dx, dy], i) => pt('uP' + i, k, dx, dy)); this.taille();
  }
  // l'image couvre toujours tout l'écran ; en hauteur, on la fait glisser du doigt
  taille() { const W = this.W = innerWidth, H = this.H = innerHeight + (window.BAS || 0), d = Math.min(devicePixelRatio || 1, this.dpr) * ECHELLE; this.c.width = Math.round(W * d); this.c.height = Math.round(H * d); this.s0 = Math.max(W, H * RAP); const v = this.v, c = this.pret_ ? [(W / 2 - v.x) / v.s, (H / 2 - v.y) / (v.s / RAP)] : [W < H ? .60 : .5, W > H * 1.8 ? .47 : .585], z = this.pret_ ? borne(v.s / this.ps0, 1, 2.4) : 1; this.ps0 = this.s0; v.s = this.s0 * z; v.x = W / 2 - c[0] * v.s; v.y = H / 2 - c[1] * v.s / RAP; this.pret_ = true; this.serrer(); }
  serrer() { const v = this.v; v.x = borne(v.x, this.W - v.s, 0); v.y = borne(v.y, this.H - v.s / RAP, 0); this.maj_(); }
  glisser(dx, dy) { this.v.x += dx; this.v.y += dy; this.serrer(); }
  zoomer(f, X, Y) { const v = this.v, s = borne(v.s * f, this.s0, this.s0 * 2.4), k = s / v.s; v.x = X - (X - v.x) * k; v.y = Y - (Y - v.y) * k; v.s = s; this.serrer(); }
  ecran(k) { const a = ANCRES[k]; return [this.v.x + a[0] * this.v.s, this.v.y + a[1] * this.v.s / RAP]; }
  choisir(k) { this.sel = k; }
  pas(dt) {
    this.t += dt; this.k = Math.min(1, this.k + dt * .9); this.sk += ((this.sel ? 1 : 0) - this.sk) * Math.min(1, dt * 5); if (this.sel) this.ps = ANCRES[this.sel]; const gl = this.gl; if (!gl) return; const v = this.v, d = this.c.width / this.W, h = v.s / RAP; gl.viewport(0, 0, this.c.width, this.c.height);
    gl.uniform4f(this.u('uV'), -v.x / v.s, (this.H - v.y) / h, 1 / (d * v.s), -1 / (d * h)); gl.uniform1f(this.u('uT'), this.t + 40); gl.uniform1f(this.u('uZ'), v.s / this.s0); gl.uniform2f(this.u('uPan'), -(this.W / 2 - v.x) / v.s * .10, -(this.H / 2 - v.y) / h * .075); const e = this.k * this.k * (3 - 2 * this.k); gl.uniform1f(this.u('uK'), e); gl.uniform3f(this.u('uS'), this.ps?.[0] || 0, this.ps?.[1] || 0, this.sk < .01 ? 0 : this.sk); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  fermer() { const gl = this.gl; if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; this.c.remove(); }
}
