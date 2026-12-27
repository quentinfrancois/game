// La carte du monde : une grande image peinte en trois dimensions, posée à plat, que l'on ne quitte jamais.
// Par-dessus, tout bouge doucement : la mer, les vagues, les nuages et leurs ombres, les feux, les fumées, le gouffre.
import { ANCRES } from './ancres.js';

const base = new URL('../monde/', import.meta.url).href, RAP = 4 / 3, borne = (v, a, b) => v < a ? a : v > b ? b : v;
const GLSL = `precision highp float; uniform sampler2D uM, uA, uN; uniform vec4 uV; uniform float uT, uK, uPx; uniform vec3 uS; uniform vec2 uVo, uCh, uOl, uGe, uEn;
vec4 br(vec2 p){ return texture2D(uN, p); }
float fn(vec2 p){ return br(p).r*.58+br(p*2.03+.37).g*.27+br(p*4.1+.71).b*.11+br(p*9.3+.13).a*.04; }
float fb(vec2 p){ return br(p).r*.50+br(p*2.03+.37).g*.27+br(p*4.1+.71).b*.15+br(p*8.3+.13).a*.08; }
void main(){ vec2 u = uV.xy+gl_FragCoord.xy*uV.zw; vec4 a = texture2D(uA, u); vec2 w = u*vec2(1.3333,1.); float t = uT, mer = a.b;
 // la mer respire
 vec2 o1 = br(w*2.6+vec2(t*.010,t*.006)).rg-.5, o2 = br(w*7.3-vec2(t*.016,-t*.011)).ba-.5; vec2 d = (o1*.0022+o2*.0011)*mer; 
 // Charybde : l'eau tourne et plonge
 vec2 q = (w-uCh*vec2(1.3333,1.))/vec2(.046,.037); float r = length(q), gou = 0.; if(r < 1.){ float an = atan(q.y,q.x), sp = an/6.2832; float k = smoothstep(1.,.35,r); float ph = sp*3.+log(r+.03)*.95+t*.22; vec2 g = vec2(fract(ph), r*.35-t*.05); float f = br(vec2(ph*.33, r*.45+t*.06)).g*.6+br(vec2(ph*.66+.3, r*.9+t*.09)).b*.4; gou = k; d += vec2(-q.y,q.x)*.006*k; a.r = 1.; gou = k*(.35+.65*smoothstep(.44,.66,f)); }
 vec3 c = texture2D(uM, u+d).rgb;
 if(r < 1.){ float k = smoothstep(1.,.25,r); c = mix(c, vec3(.010,.045,.070), k*.72*smoothstep(.75,.0,r)+k*.22); c += vec3(.62,.72,.70)*smoothstep(.55,.95,gou)*smoothstep(1.,.75,r)*smoothstep(.06,.30,r)*.62; }
 // les vagues viennent mourir au rivage
 float s = (a.r-.25)/.75*8.; if(mer > .5){ float n = br(w*9.).r, v = sin(s*7.5+t*1.05+n*4.5); c += vec3(.72,.82,.80)*smoothstep(.72,1.,v)*smoothstep(1.15,.25,s)*smoothstep(.0,.10,s)*(.10+.16*n)*mer;
  float g1 = br(w*31.+vec2(t*.05,t*.02)).r*br(w*23.-vec2(t*.034,-t*.05)).g, g2 = br(w*5.+vec2(t*.012,0.)).b; c += vec3(1.,.92,.74)*smoothstep(.50,.72,g1)*(.10+.42*smoothstep(.45,.75,g2)*smoothstep(.9,.05,u.x))*smoothstep(.15,1.6,s); }
 // les feux palpitent
 float fl = .5+.5*br(vec2(t*.21,u.x*3.)).r+.25*sin(t*7.+u.x*90.); float lu = texture2D(uA, u, 4.6).g; bool vi = u.x < .28 && u.y > .2 && u.y < .45; c *= 1.+a.g*(vi ? .05+.18*fl : .10+.45*fl); c += (vi ? vec3(.16,.06,.46) : vec3(1.,.42,.10))*lu*(1.2+1.3*fl)*.55;
 // l'Olympe rayonne
 { vec2 p = (w-uOl*vec2(1.3333,1.))/.13; float l = length(p), an = atan(p.y,p.x); float ra = br(vec2(an*.42+.5, t*.012)).r*.6+br(vec2(an*.95-.2, -t*.017)).g*.4; c += vec3(1.,.84,.52)*exp(-l*l*3.2)*(.16+.16*smoothstep(.35,.75,ra)); }
 // les panaches : le volcan de Lemnos, le Géant de Phlégra
 for(int i = 0; i < 2; i++){ vec2 v = i == 0 ? uVo : uGe; float e = i == 0 ? 1. : .55; vec2 p = (w-v*vec2(1.3333,1.))/(.115*e); p.y = -p.y; float h = p.y; if(h > -.05 && h < 1.25 && abs(p.x-h*.45) < .8){ float la = .05+.30*h, x = p.x-.42*h*h-.06*sin(h*6.-t*.7); float n = fb(vec2(x*.32, h*.30-t*.055)+float(i)*.37); float de = smoothstep(1.,.1,abs(x)/la)*smoothstep(.36,.66,n+.12*(1.-h))*smoothstep(-.04,.07,h)*smoothstep(1.22,.45,h); vec3 fu = mix(vec3(.16,.12,.11), vec3(.62,.56,.52), smoothstep(.0,.9,h)+.25*(n-.5)); fu += vec3(1.1,.34,.06)*smoothstep(.22,.0,h)*.7; c = mix(c, fu, de*.80*e); } }
 // l'ombre des nuages, puis les nuages, plus épais aux confins du monde
 float bo = min(min(u.x, 1.-u.x)*1.3333, min(u.y*.80, (1.-u.y)*1.15)); float seuil = mix(.38, .73, smoothstep(.0,.14,bo)); vec2 nw = w*vec2(.40,.62)+vec2(t*.0026,t*.0006);
 float om = smoothstep(seuil+.02, seuil+.20, fn(nw+vec2(-.016,-.024))); c *= 1.-.34*om;
 float n0 = fn(nw), n1 = fn(nw+vec2(.010,.013)), de = smoothstep(seuil, seuil+.22, n0); vec3 nu = mix(vec3(.60,.64,.72), vec3(1.,.955,.88), clamp(.55+(n0-n1)*7., 0., 1.)); c = mix(c, nu, de*.93);
 // le lieu choisi
 if(uS.z > 0.){ vec2 p = (w-uS.xy*vec2(1.3333,1.))/vec2(1.,.80); p.y -= .012; float l = length(p); c *= 1.-.16*uS.z*smoothstep(.06,.30,l); c += vec3(1.,.78,.38)*uS.z*(exp(-pow((l-.052)/.0022,2.))*.75+exp(-l*l*520.)*.20); }
 vec2 e = u-.5; c *= 1.10-.42*dot(e,e); gl_FragColor = vec4(c*uK, 1.); }`;

export class Atlas {
  constructor(toile, dpr = 2) { this.c = toile; this.dpr = dpr; this.v = { x: 0, y: 0, s: 1 }; this.t = 0; this.k = 0; this.sel = null; this.sk = 0; this.maj_ = () => { }; }
  async ouvrir() {
    const img = f => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = base + f; }), [m, a] = await Promise.all([img('carte.webp'), img('masque.png')]);
    const gl = this.gl = this.c.getContext('webgl2', this.op = { alpha: false, antialias: false, powerPreference: 'low-power' }) || this.c.getContext('webgl', this.op); if (!gl) { this.c.style.background = `url(${base}carte.webp) 50% 50%/cover`; this.taille(); return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, GLSL)); gl.linkProgram(p); gl.useProgram(p); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    this.u = k => (this.lu ??= {})[k] ??= gl.getUniformLocation(p, k); const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const tex = (n, src, rep) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); let q = src; if (!rep && !gl.texStorage2D) { const c = document.createElement('canvas'), w = n ? 1024 : Math.min(max, 4096), h = n ? 1024 : Math.min(max, 2048); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); q = c; } if (rep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); };
    tex(0, m); tex(1, a); { let s = 7; const N = new Uint8Array(256 * 256 * 4), P = 32, G = [...Array(4)].map(() => Float32Array.from({ length: P * P }, () => (s = s * 16807 % 2147483647) / 2147483647)); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) for (let k = 0; k < 4; k++) { const x = i / 8, y = j / 8, a0 = x | 0, b0 = y | 0, f = x - a0, g = y - b0, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (p, r) => G[k][(r % P) * P + p % P]; N[(j * 256 + i) * 4 + k] = 255 * ((q(a0, b0) * (1 - u) + q(a0 + 1, b0) * u) * (1 - v) + (q(a0, b0 + 1) * (1 - u) + q(a0 + 1, b0 + 1) * u) * v); } tex(2, N, true); }
    gl.uniform1i(this.u('uM'), 0); gl.uniform1i(this.u('uA'), 1); gl.uniform1i(this.u('uN'), 2); const A = ANCRES; gl.uniform2f(this.u('uVo'), A.lemnos[0], A.lemnos[1] - .004); gl.uniform2f(this.u('uCh'), ...A.charybde); gl.uniform2f(this.u('uOl'), A.olympe[0], A.olympe[1] - .02); gl.uniform2f(this.u('uGe'), A.phlegra[0], A.phlegra[1]); this.taille();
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
    gl.uniform4f(this.u('uV'), -v.x / v.s, (this.H - v.y) / h, 1 / (d * v.s), -1 / (d * h)); gl.uniform1f(this.u('uT'), this.t + 40); const e = this.k * this.k * (3 - 2 * this.k); gl.uniform1f(this.u('uK'), e); gl.uniform3f(this.u('uS'), this.ps?.[0] || 0, this.ps?.[1] || 0, this.sk < .01 ? 0 : this.sk); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  fermer() { const gl = this.gl; if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; this.c.remove(); }
}
