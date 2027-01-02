# Les rameaux du pays de Troie, sculptés feuille à feuille puis vus de dessus : couleur et transparence d'un côté, relief et creux de l'autre.
#   env/bin/python brindilles.py <dossier de sortie> [nom …]      (demande le module bpy 4.2)
# Chaque image fait un carré de COTE mètres (voir RAMEAUX) ; le rameau part du milieu du bas et monte. assembler.py les range ensuite dans donnees/feuilles.webp et donnees/feuilles-relief.webp.
import bpy, sys, os, math, numpy as np
R = np.random.default_rng(1)
def u(a, b): return float(R.uniform(a, b))
def unit(v): v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-9)
def rotz(v, a): c, s = math.cos(a), math.sin(a); return np.array([v[0]*c - v[1]*s, v[0]*s + v[1]*c, v[2]])
def mel(a, b, t): return np.asarray(a, float) * (1-t) + np.asarray(b, float) * t

class Rameau:
    def __init__(o): o.V, o.F, o.C, o.n = [], [], [], 0
    def poser(o, V, F, C): o.V.append(V); o.F.append(np.asarray(F) + o.n); o.C.append(C); o.n += len(V)
    # une tige ronde le long de points
    def tige(o, P, r0, r1, c0, c1, m=6):
        P = np.asarray(P, float); n = len(P); V, F, C = [], [], []
        for i in range(n):
            d = unit(P[min(n-1, i+1)] - P[max(0, i-1)]); a = unit(np.cross(d, [.13, .2, .97])); b = np.cross(d, a); t = i / (n-1); r = r0*(1-t) + r1*t
            for k in range(m): w = k/m*2*math.pi; V.append(P[i] + (a*math.cos(w) + b*math.sin(w))*r); C.append(mel(c0, c1, t))
            if i:
                for k in range(m): l = (k+1) % m; F.append([(i-1)*m+k, (i-1)*m+l, i*m+l, i*m+k])
        o.poser(np.array(V), F, np.array(C))
    # une feuille : base, direction, dessus, longueur, largeur, forme(t) en demi-largeur, pli en gouttière, courbure vers le bas, ondulation du bord, nervure plus claire
    def feuille(o, a, d, h, L, l, forme, c, pli=.25, cour=.3, ond=0, ner=.18, dos=None, n=7, tord=0):
        d = unit(d); s = unit(np.cross(d, h)); h = np.cross(s, d); V, C, F = [], [], []; p = np.array(a, float); dd = d.copy(); hh = h.copy(); w0 = u(0, 6)
        for i in range(n+1):
            t = i/n; w = l*.5*max(0.02, forme(t)); q = tord*t; ss = s*math.cos(q) + hh*math.sin(q); hu = hh*math.cos(q) - s*math.sin(q)
            for j in (-1, -.5, 0, .5, 1):
                z = abs(j)*w*pli + ond*w*math.sin(t*17+w0+j*2)*abs(j); V.append(p + ss*w*j + hu*z); k = 1 + (ner if j == 0 else 0) - .10*abs(j) + .05*math.sin(t*9+w0); C.append(np.asarray(c)*k*(.82+.26*t))
            if i:
                for j in range(4): b = (i-1)*5+j; F.append([b, b+1, b+6, b+5])
            p = p + dd*L/n; a_ = -cour/n; dd, hh = unit(dd*math.cos(a_) + hh*math.sin(a_)), unit(hh*math.cos(a_) - dd*math.sin(a_))
        o.poser(np.array(V), F, np.array(C))
    # une boule aplatie
    def boule(o, p, r, c, k=(1, 1, 1)):
        V, F = [], []; m, n = 8, 6
        for i in range(n+1):
            for j in range(m): a, b = i/n*math.pi, j/m*2*math.pi; V.append(np.array(p) + r*np.array([math.sin(a)*math.cos(b)*k[0], math.sin(a)*math.sin(b)*k[1], math.cos(a)*k[2]]))
        for i in range(n):
            for j in range(m): l = (j+1) % m; F.append([i*m+j, (i+1)*m+j, (i+1)*m+l, i*m+l])
        o.poser(np.array(V), F, np.tile(np.asarray(c, float), (len(V), 1)))
    # une fleur à np pétales
    def fleur(o, p, w, r, np_, c0, c1, coeur, larg=1.0, creux=.25, rc=.2):
        w = unit(w); a = unit(np.cross(w, [.3, 1, .2])); b = np.cross(w, a); t0 = u(0, 6)
        for k in range(np_):
            g = t0 + k/np_*2*math.pi; d = a*math.cos(g) + b*math.sin(g); q = u(.9, 1.1)
            o.feuille(np.array(p) + d*r*.08, d + w*creux, w, r*q, r*larg*q, lambda t: math.sin(math.pi*min(1, .06 + .86*t**.75))**.6, mel(c0, c1, u(0, 1)), pli=.12, cour=-.1 + u(-.3, .5), ond=.12, ner=-.1, n=6)
        o.boule(np.array(p) + w*r*.1, r*rc, coeur, (1, 1, .7))

def courbe(a, d, L, n=7, tourne=0, leve=0, trem=.06):
    P = [np.array(a, float)]; d = unit(d)
    for i in range(n): d = unit(rotz(d, tourne/n + u(-trem, trem)) + np.array([0, 0, leve/n + u(-trem, trem)*.6])); P.append(P[-1] + d*L/n)
    return np.array(P)
def sur(P, t): x = t*(len(P)-1); i = min(len(P)-2, int(x)); f = x - i; return P[i]*(1-f) + P[i+1]*f, unit(P[i+1] - P[i])
HAUT = np.array([0, 0, 1.])
def dessus(k=.35): return unit(HAUT + np.array([u(-k, k), u(-k, k), 0]))
lanc = lambda t: math.sin(math.pi*min(1, .05 + .93*t**.85))**.9
ovale = lambda t: math.sin(math.pi*min(1, .06 + .93*t**.72))**.75
BOIS = [.20, .155, .11]; JEUNE = [.20, .21, .10]

def rameaux(o, cote, nb, L0, ouv, garnir, bois=BOIS, r=.0045, montee=.9, leve=.25, tourne=.25, pointe=True):
    # l'axe monte, des rameaux alternent à gauche et à droite, plus courts vers la pointe
    A = courbe([0, -cote*.49, 0], [u(-.1, .1), 1, .05], cote*montee, 10, u(-.25, .25)); o.tige(A, r, r*.35, bois, JEUNE)
    for k in range(nb):
        t = .16 + .80*(k + u(-.25, .25))/nb; p, d = sur(A, max(.08, min(.97, t))); s = 1 if k % 2 else -1; L = L0*cote*(1.05 - .62*t)*u(.8, 1.15)*(min(1, .55 + 2.2*t)); q = rotz(d, -s*ouv*u(.75, 1.2)*(1.1 - .45*t)) + np.array([0, 0, u(-.28, .34)]); B = courbe(p, q, L, 6, s*tourne*u(.3, 1.2), leve*u(-.4, 1)); o.tige(B, r*.5, r*.2, mel(bois, JEUNE, .5), JEUNE, 5); garnir(B, L, t)
    if pointe: garnir(A[-4:], cote*montee*.3, 1)
    return A

def olivier(o, v):
    def garnir(B, L, t):
        n = max(5, int(L/.019))
        for i in range(n):
            f = (i + .5)/n; p, d = sur(B, f)
            for s in (-1, 1):
                a = u(.55, 1.0)*(1 - .35*f); q = rotz(d, s*a) + np.array([0, 0, u(-.35, .55)]); dos = R.random() < .20; c = mel([.185, .215, .115], [.265, .295, .165], R.random()) if not dos else mel([.42, .46, .36], [.54, .57, .46], R.random()); o.feuille(p, q, dessus(.7), u(.046, .070)*(1 - .25*f), u(.0105, .0145), lanc, c, pli=.2, cour=u(-.3, .5), n=5, ner=.22)
        for _ in range(int(R.random() < .25)*2): p, d = sur(B, u(.2, .7)); o.boule(p + np.array([u(-.01, .01), -.012, .008]), .0075, [.12, .17, .05], (1, 1.35, 1))
    rameaux(o, .80, 19 + v, .47, .85, garnir, bois=[.27, .25, .21], r=.005)

def pin(o, v):
    def brosse(P, n, L, c0, c1):
        for i in range(n):
            f = .02 + .98*R.random()**.75; p, d = sur(P, f); w = u(0, 2*math.pi); a = unit(np.cross(d, [.1, .2, 1])); b = np.cross(d, a); e = (a*math.cos(w) + b*math.sin(w))*u(.55, 1.0)*(1.15 - .55*f) + d*u(.55, 1.1); l = L*u(.75, 1.1); q = p + unit(e)*l; m = (p+q)/2 + HAUT*-.004; s = unit(np.cross(q-p, HAUT + np.array([u(-.5, .5), u(-.5, .5), 0])))*.00085; c = mel(c0, c1, R.random())
            o.poser(np.array([p-s, p+s, m+s, m-s, q]), [[0, 1, 2, 3], [3, 2, 4, 4]], np.array([c*.75, c*.75, c, c, c*1.25]))
    def garnir(B, L, t):
        P = B[len(B)//4:] if L > .2 else B; brosse(P, int(560*max(.14, L)/.3), .078, [.085, .135, .038], [.180, .245, .075])
        o.boule(B[-1], .0055, [.30, .20, .10], (1, 1, 1))
    A = rameaux(o, .90, 19 + 2*v, .44, .85, garnir, bois=[.27, .18, .12], r=.0068, leve=.35)
    if v: p, d = sur(A, .42); o.boule(p + np.array([.035, .02, .03]), .030, [.27, .17, .09], (1, 1.45, 1))

def cypres(o, v):
    def spray(p, d, L, n, c):
        if n == 0 or L < .010: return
        P = courbe(p, d, L, 4, u(-.15, .15), u(-.05, .15), .03); r = .0017 + .0012*(n/3); o.tige(P, r, r*.75, c*.85, c*1.15, 5); m = int(L/.0135)
        for k in range(m):
            f = (k + .6)/m; q, e = sur(P, f); s = 1 if k % 2 else -1; spray(q, rotz(e, -s*u(.55, .80)) + np.array([0, 0, u(-.25, .35)]), L*.44*(1.1 - .62*f)*u(.8, 1.15), n-1, c*u(.92, 1.10))
    def garnir(B, L, t):
        m = int(L/.022)
        for k in range(m + 1):
            f = (k + .3)/(m + 1); p, d = sur(B, f); s = 1 if k % 2 else -1; c = mel([.060, .105, .036], [.120, .180, .062], R.random()); spray(p, rotz(d, -s*u(.45, .7)) + np.array([0, 0, u(-.1, .3)]), .125*(1.1 - .45*f)*u(.8, 1.2), 2, c)
        spray(B[-1], B[-1] - B[-2], .085, 2, np.array([.13, .19, .065]))
    rameaux(o, .62, 18, .36, .62, garnir, bois=[.24, .17, .11], r=.0042, leve=.3)

def chene(o, v):
    lobe = lambda t: (math.sin(math.pi*min(1, .05 + .93*t**1.25))**.6)*(.70 + .30*math.cos(t*2*math.pi*3.6 + math.pi))
    def garnir(B, L, t):
        n = max(4, int(L/.034))
        for i in range(n):
            f = (i + .6)/n; p, d = sur(B, f); s = 1 if i % 2 else -1; q = rotz(d, -s*u(.5, 1.05)*(1 - .4*f)) + np.array([0, 0, u(-.3, .4)]); c = mel([.075, .130, .030], [.170, .235, .065], R.random()); o.feuille(p, q, dessus(.55), u(.070, .105), u(.046, .062), lobe, c, pli=.16, cour=u(-.1, .7), ond=.10, ner=.30, n=14)
        for k in range(3): p, d = sur(B, 1); q = rotz(d, (k-1)*.8) + np.array([0, 0, u(-.1, .4)]); o.feuille(p, q, dessus(.5), u(.07, .10), .055, lobe, mel([.10, .16, .035], [.19, .255, .07], R.random()), pli=.16, cour=u(0, .6), ond=.1, ner=.3, n=14)
    rameaux(o, .86, 12 + v, .46, .85, garnir, bois=[.22, .18, .14], r=.0058)

def lentisque(o, v):
    def garnir(B, L, t):
        n = max(3, int(L/.026))
        for i in range(n):
            f = (i + .5)/n; p, d = sur(B, f); s = 1 if i % 2 else -1; q = unit(rotz(d, -s*u(.6, 1.1)*(1 - .3*f)) + np.array([0, 0, u(-.1, .5)])); l = u(.055, .080); P = courbe(p, q, l, 4, 0, -.3, .02); o.tige(P, .0010, .0006, [.25, .16, .08], [.20, .22, .08], 4); m = 5
            c = mel([.050, .095, .024], [.130, .190, .050], R.random())
            for k in range(m):
                a, e = sur(P, (k + .6)/m)
                for z in (-1, 1): o.feuille(a, rotz(e, z*u(.75, 1.05)) + np.array([0, 0, .1]), dessus(.4), u(.020, .028), .0105, ovale, c*u(.85, 1.2), pli=.18, cour=u(0, .4), n=4, ner=.2)
        if R.random() < .45:
            p, d = sur(B, u(.3, .7))
            for _ in range(12): o.boule(p + np.array([u(-.016, .016), u(-.02, .02), u(.004, .022)]), .0034, mel([.34, .030, .018], [.055, .035, .035], float(R.random() < .25)))
    rameaux(o, .60, 13, .44, .80, garnir, bois=[.20, .13, .09], r=.0042)

def ciste(o, v):
    def garnir(B, L, t):
        n = max(3, int(L/.022))
        for i in range(n):
            f = (i + .5)/n; p, d = sur(B, f)
            for s in (-1, 1): q = rotz(d, s*u(.7, 1.1)*(1 - .3*f)) + np.array([0, 0, u(-.2, .5)]); c = mel([.135, .175, .085], [.235, .275, .150], R.random()); o.feuille(p, q, dessus(.5), u(.030, .046), u(.015, .021), ovale, c, pli=.15, cour=u(0, .8), ond=.22, n=6, ner=.28)
        if R.random() < .70: p = B[-1] + np.array([u(-.01, .01), u(0, .02), .022]); o.fleur(p, [u(-.45, .45), u(-.3, .5), 1], u(.024, .030), 5, [.78, .30, .50], [.90, .52, .66], [.86, .56, .06], larg=1.05, creux=.22, rc=.24)
    rameaux(o, .56, 14, .42, .80, garnir, bois=[.23, .16, .11], r=.0036, leve=.5)

def laurier(o, v):
    def garnir(B, L, t):
        n = max(3, int(L/.032))
        for i in range(n):
            f = (i + .4)/n; p, d = sur(B, f)
            for k in range(3): q = rotz(d, (k-1)*u(.45, .75) + u(-.15, .15)) + np.array([0, 0, u(-.35, .45)]); c = mel([.080, .140, .045], [.165, .235, .085], R.random()); o.feuille(p, q, dessus(.5), u(.095, .135), u(.017, .023), lanc, c, pli=.22, cour=u(-.1, .7), n=7, ner=.5)
        if t > .25 and R.random() < .75:
            p = B[-1]
            for k in range(9): a = k*2.4; e = .030*math.sqrt(k/9 + .05); o.fleur(p + np.array([math.cos(a)*e*1.3, math.sin(a)*e*1.3 + .02, .035 - e*.3]), [math.cos(a)*e*18, math.sin(a)*e*18, 1], u(.019, .024), 5, [.80, .24, .42], [.92, .50, .62], [.90, .70, .62], larg=.85, creux=.18, rc=.16)
    rameaux(o, .86, 9, .44, .62, garnir, bois=[.22, .20, .14], r=.0055, leve=.5)

def genet(o, v):
    for k in range(34):
        x = (k - 16.5)/17; A = courbe([x*.05, -.39, u(-.04, .04)], [x*.62 + u(-.12, .12), 1, u(-.15, .2)], .76*(1 - .28*abs(x))*u(.75, 1.05), 8, -x*.25 + u(-.15, .15), u(-.1, .15), .035); c = mel([.100, .155, .038], [.170, .235, .065], R.random()); o.tige(A, .0024, .0011, c*.6, c*1.15, 5)
        if R.random() < .80:
            for j in range(9): p, d = sur(A, .58 + .42*(j + u(0, 1))/9); s = 1 if j % 2 else -1; w = rotz(d, -s*.9) + np.array([0, 0, .8]); c = mel([.80, .55, .020], [.94, .74, .050], R.random()); o.feuille(p, w, HAUT, .019, .015, ovale, c, pli=.3, cour=-.8, n=4, ner=0); o.feuille(p, w - np.array([0, 0, .9]), HAUT, .015, .010, ovale, np.array(c)*.9, pli=.4, cour=.4, n=4, ner=0)

def thym(o, v):
    for k in range(46):
        x = u(-1, 1); A = courbe([x*.07, -.145 + u(0, .02), u(-.03, .03)], [x*.95 + u(-.2, .2), 1, u(-.3, .4)], u(.13, .27)*(1 - .25*abs(x)), 6, u(-.3, .3), .1, .08); o.tige(A, .0011, .0006, [.24, .18, .12], [.20, .20, .11], 4)
        for i in range(13):
            f = .22 + .78*(i + .5)/13; p, d = sur(A, f)
            for s in (-1, 1): c = mel([.125, .160, .080], [.215, .255, .140], R.random()); o.feuille(p, rotz(d, s*u(.6, 1.1)) + np.array([0, 0, u(-.2, .6)]), dessus(.6), u(.0075, .011), .0038, ovale, c, pli=.2, cour=.3, n=3, ner=.1)
        if R.random() < .62:
            p, d = sur(A, 1)
            for j in range(11): c = mel([.56, .30, .58], [.80, .56, .82], R.random()); o.feuille(p - d*.022*R.random(), [u(-1, 1), u(-.4, 1), u(0, 1)], HAUT, .0068, .0055, ovale, c, pli=.2, cour=0, n=3, ner=0)

COTE = {'olivier': .80, 'pin': .90, 'cypres': .62, 'chene': .86, 'lentisque': .60, 'ciste': .56, 'laurier': .86, 'genet': .80, 'thym': .30}
RAMEAUX = [('olivier', 0), ('olivier', 1), ('pin', 0), ('pin', 1), ('cypres', 0), ('cypres', 1), ('chene', 0), ('chene', 1), ('lentisque', 0), ('lentisque', 1), ('ciste', 0), ('ciste', 1), ('laurier', 0), ('laurier', 1), ('genet', 0), ('thym', 0)]

def rendre(nom, v, k, sortie, px=1024, ech=48):
    global R; R = np.random.default_rng(100 + 17*k); o = Rameau(); globals()[nom](o, v); V = np.concatenate(o.V); C = np.concatenate(o.C); cote = COTE[nom]
    # le rameau entier tient dans l'image, le pied au milieu du bas
    V[:, 1] += cote*.49; e = min(.965*cote/V[:, 1].max(), .485*cote/np.abs(V[:, 0]).max()); V *= e; V[:, 1] -= cote*.49
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; F = [list(f) if f[3] != f[2] else list(f[:3]) for L in o.F for f in L]; me = bpy.data.meshes.new('r'); me.from_pydata(V.tolist(), [], F); me.update()
    at = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[np.clip(C, 0, 1), np.ones(len(C))].ravel()); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); ob = bpy.data.objects.new('r', me); s.collection.objects.link(ob)
    m = bpy.data.materials.new('m'); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); a = N.new('ShaderNodeVertexColor'); a.layer_name = 'c'; d = N.new('ShaderNodeBsdfDiffuse'); z = N.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(a.outputs[0], d.inputs[0]); m.node_tree.links.new(d.outputs[0], z.inputs[0]); me.materials.append(m)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = cote; co = bpy.data.objects.new('c', c); co.location = (0, 0, 3); s.collection.objects.link(co); s.camera = co
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.light_settings.distance = cote*.16
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = ech; s.cycles.use_denoising = False; s.cycles.max_bounces = 1; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = px; s.view_settings.view_transform = 'Raw'; s.render.threads_mode = 'FIXED'; s.render.threads = 2
    l = s.view_layers[0]; l.use_pass_diffuse_color = l.use_pass_normal = l.use_pass_ambient_occlusion = True; s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; s.render.image_settings.color_depth = '32'; f = f'{sortie}/{k:02d}'; s.render.filepath = f
    bpy.ops.render.render(write_still=True); print(nom, v, len(V), 'points', flush=True)

if __name__ == '__main__':
    S = sys.argv[1]; os.makedirs(S, exist_ok=True); q = sys.argv[2:]
    for k, (nom, v) in enumerate(RAMEAUX):
        if not q or nom in q or str(k) in q: rendre(nom, v, k, S)
