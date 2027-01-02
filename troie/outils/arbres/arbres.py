# Les arbres et les buissons : une charpente qui pousse vers la lumière, puis des rameaux (images de brindilles.py) posés au bout des branches.
#   env/bin/python arbres.py <dossier donnees>      puis node outils/tasser.mjs arbres, puis versions.mjs
# Chaque arbre n'existe qu'en UNE forme. Ses morceaux sont rangés du plus utile au moins utile : de loin le jeu n'en dessine que le début et élargit un peu ce qui reste. Rien ne change donc de place ni d'allure quand on approche.
# Un sommet = un point d'attache (p) + un écart (e) : réduire l'écart à rien efface le morceau sans toucher aux autres.
import sys, json, math, numpy as np
from scipy.spatial import cKDTree
from scipy import ndimage as nd
D = sys.argv[1]; NIV = [1, .60, .36, .22, .13]
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
SORTE = dict(olivier=0, pin=1, parasol=1, cypres=2, chene=3, lentisque=4, ciste=5, laurier=6, genet=7, thym=8)
CASE = dict(olivier=(0, 1), pin=(2, 3), cypres=(4, 5), chene=(6, 7), lentisque=(8, 9), ciste=(10, 11), laurier=(12, 13), genet=(14,), thym=(15,))

def coloniser(R, A, tronc, pas, ri, rk, tours=260):
    P = [np.array(p, float) for p in tronc]; par = [-1] + list(range(len(P)-1)); A = A.copy()
    for _ in range(tours):
        if not len(A): break
        T = cKDTree(np.array(P)); d, i = T.query(A); A_ = d < ri
        if not A_.any(): i0 = int(np.argmin(d)); v = unit(A[i0] - P[i[i0]]); par.append(int(i[i0])); P.append(P[i[i0]] + v*pas); continue
        G = {}
        for a, k in zip(A[A_], i[A_]): G.setdefault(int(k), np.zeros(3)); G[int(k)] += unit(a - P[k])
        n0 = len(P)
        for k, v in G.items():
            q = P[k] + unit(unit(v) + R.normal(0, .16, 3) + [0, .06, 0])*pas
            if T.query(q)[0] < pas*.35: continue
            P.append(q); par.append(k)
        if len(P) == n0: break
        d, _i = cKDTree(np.array(P[n0:])).query(A); A = A[d > rk]
    return np.array(P), np.array(par)

def epaissir(P, par, bout, p=2.35):
    r = np.zeros(len(P)); n = np.zeros(len(P), int)
    for k in par[par >= 0]: n[k] += 1
    for k in range(len(P)-1, -1, -1):
        r[k] = bout if r[k] == 0 else r[k]**(1/p)
        if par[k] >= 0: r[par[k]] += r[k]**p
    return r, n

class Arbre:
    def __init__(o, g): o.R = np.random.default_rng(g); o.M = []      # morceaux : (rang, points, écarts, normales, uv, q, triangles)
    def tube(o, C, r, rang, ecorce, cot, am, tors=0, cannel=0):
        C = np.asarray(C); n = len(C); T = unit(np.gradient(C, axis=0)); a = unit(np.cross(T[0], [.3, .1, .9])); P, E, N, U, Q, I = [], [], [], [], [], []; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; h = o.R.random()
        for i in range(n):
            a = unit(a - T[i]*np.dot(a, T[i])); b = np.cross(T[i], a); pied = 1 + .9*max(0, 1 - C[i][1]/.55)**2*(rang == 0)
            for k in range(cot + 1):
                w = k/cot*2*math.pi + tors*L[i]; c = (math.cos(w)*a + math.sin(w)*b); e = r[i]*pied*(1 + cannel*(.55*math.sin(k/cot*6.283*3 + h*6) + .35*math.sin(k/cot*6.283*5 + C[i][1]*2.1)))
                P.append(C[i]); E.append(c*e); N.append(c); U.append([k/cot*2, L[i]/max(.16, r[0]*6.28)*.35 + h]); Q.append([0, am[i], 0, ecorce/255])
            if i:
                for k in range(cot): s = (i-1)*(cot+1) + k; t = s + cot + 1; I += [[s, t, s+1], [s+1, t, t+1]]
        o.M.append([rang, *map(np.array, (P, E, N, U, Q, I))])
    # un rameau : une feuille de trois rangs qui se cintre, le pied tenu à la branche
    def rameau(o, p, d, h, t, case, rang, am, cour=.5, creux=.14, larg=1.0, rangs=3, ec=0):
        d = unit(d); s = unit(np.cross(d, h)); h = np.cross(s, d); P, E, N, U, Q = [], [], [], [], []; w = o.R.random(); q = np.zeros(3); m = .5 if o.R.random() < .5 else -.5; x0, y0 = (case % 4)/4, (case // 4 + 1)/4
        for i in range(rangs):
            f = i/(rangs - 1)
            for j in (-1, 1): P.append(p); E.append(q + s*j*t*.5*larg + h*(creux*t*(.25 if i % 2 == 0 else -.1))*0 - d*t*.015); N.append(h); U.append([x0 + (.5 + j*m)*.25, y0 - f*.25]); Q.append([1, am*(.72 + .28*f), 1, w])
            a = -cour/(rangs - 1); q = q + d*t/(rangs - 1); d, h = unit(d*math.cos(a) + h*math.sin(a)), unit(h*math.cos(a) - d*math.sin(a))
        I = [];
        for i in range(rangs - 1): b = i*2; I += [[b, b+1, b+2], [b+1, b+3, b+2]]
        o.M.append([rang, *map(np.array, (P, E, N, U, Q, I))])
    # la charpente d'une colonisation : des fils continus, du plus gros au plus mince
    def charpente(o, P, par, r, n, ecorce, rmin, H, L, tors=0, cannel=0, gros=9):
        fils = {}; fait = np.zeros(len(P), bool)
        for k in range(len(P)): fils.setdefault(par[k], []).append(k)
        pile = [(0, -1)]
        while pile:
            k, pere = pile.pop(); C = [k] if pere < 0 else [pere, k]
            while k in fils:
                F = sorted(fils[k], key=lambda j: -r[j]); pile += [(j, k) for j in F[1:]]; k = F[0]; C.append(k)
            rr = np.maximum(r[C], .004); rr[0] = rr[1] if pere >= 0 else rr[0]; ok = rr >= rmin
            if ok.sum() < 2: continue
            C = np.array(C)[ok]; rr = rr[ok]; Z = P[C]; g = [0]
            for i in range(1, len(C)-1):
                if np.linalg.norm(Z[i] - Z[g[-1]]) > max(.28, rr[i]*5) : g.append(i)
            g.append(len(C)-1); g = np.array(g); Z, rr = Z[g], rr[g]; Z[-1] = Z[-1]; am = np.clip(np.hypot(Z[:, 0], Z[:, 2])/max(L, .1)*.75, 0, 1)*np.clip(1 - rr/rr.max()*.5 if pere < 0 else 1, 0, 1)
            e = rr[0]; rang = 0 if pere < 0 else float(np.clip(.95 - (e/r.max())**.55*1.25, .02, .9)); o.tube(Z, rr, rang, ecorce, gros if pere < 0 else 6 if e > .07 else 4 if e > .03 else 3, am, tors if pere < 0 else 0, cannel if pere < 0 else 0)

    # lumière et rondeur : la densité des rameaux, lissée, donne la normale de la couronne et le jour qui y entre
    def eclairer(o, H, fin=.42, k=.55, haut=.18, sol=0):
        F = [m for m in o.M if m[5][0][0] > .5]; X = np.concatenate([m[1] + m[2]*1.0 for m in F]); w = np.concatenate([np.full(len(m[1]), np.linalg.norm(m[2][-1])**2/len(m[1])) for m in F]); lo = X.min(0) - 2; n = np.ceil((X.max(0) + 2 - lo)/fin).astype(int); G = np.zeros(n); i = ((X - lo)/fin).astype(int); np.add.at(G, tuple(i.T), w); G /= fin**2
        S = nd.gaussian_filter(G, .55/fin); V = np.stack(np.gradient(S), -1); C = np.average(X, axis=0, weights=w); O = nd.gaussian_filter(G, .22/fin); di = [unit(np.array([math.cos(a)*s, c, math.sin(a)*s])) for c, s, q in ((1, .15, 3), (.75, .7, 6), (.3, 1, 7)) for a in np.arange(q)/q*6.283 + c*5]
        def lire(A, x): return nd.map_coordinates(A, ((x - lo)/fin - .5).T, order=1, mode='constant')
        x = np.concatenate([m[1] + m[2] for m in o.M]); t = np.zeros(len(x))
        for d in di:
            u = np.zeros(len(x))
            for j in range(1, 12): u += lire(O, x + d*fin*(j*1.15 - .3))
            t += np.exp(-k*u)*(.5 + .5*d[1])
        t /= sum(.5 + .5*d[1] for d in di); g = np.stack([lire(V[..., a], x) for a in range(3)], -1); N = unit(-unit(g)*.75 + unit(x - C)*.55 + [0, haut, 0]); b = 0
        for m in o.M:
            e = b + len(m[1]); m[5][:, 2] = np.clip(.24 + .76*t[b:e]**.72, 0, 1)
            if m[5][0][0] > .5: m[3] = N[b:e]
            b = e
    # le rang : ce qui fait la silhouette d'abord, l'intérieur ensuite ; toujours éparpillé, pour que le feuillage s'éclaircisse partout à la fois
    def ranger(o):
        F = [m for m in o.M if m[5][0][0] > .5]; j = np.array([m[5][:, 2].mean() for m in F]); q = np.argsort(np.argsort(-(j + o.R.normal(0, .22, len(F)))))/len(F)
        for m, v in zip(F, q): m[0] = .02 + .98*v
        o.M.sort(key=lambda m: m[0])

def lobes(R, L, n, creux=.55):
    X = []
    for (x, y, z, a, b) in L: v = unit(R.normal(size=(n, 3)))*(R.random((n, 1))**(creux)); X.append(v*[a, b, a] + [x, y, z])
    return np.concatenate(X)

def feuillu(g, nom, H, L, tronc, couronne, nr, t, ecorce, bout, rt, *, pas=.34, tors=0, cannel=0, leve=.25, cour=.5, rmin=.012, k=.55):
    o = Arbre(g); R = o.R; A = couronne(R); P, par = coloniser(R, A, tronc(R), pas, 2.2, pas*1.25); r, n = epaissir(P, par, bout); r = bout*(r/bout)**(math.log(rt/bout)/math.log(r[0]/bout)); o.charpente(P, par, r, n, ecorce, rmin, H, L, tors, cannel); C = A.mean(0)
    # les rameaux : au bout de chaque branche d'abord, puis le long des branches fines, jamais deux au même endroit
    c = np.flatnonzero(r < .05); assert len(c) > 20, (nom, len(P), r.min()); dr = unit(P - P[np.maximum(par, 0)]); W = np.where(n[c] == 0, 3.0, 1.0); q = R.permutation(len(c)); q = q[np.argsort(-W[q], kind='stable')]; ch = list(c[q])
    while len(ch) < nr: ch += list(R.permutation(c))
    for i, k_ in enumerate(ch[:nr]):
        p = P[k_] + R.normal(0, .05, 3); s = unit(p - C); d = unit(dr[k_]*.55 + s*.75 + R.normal(0, .42, 3) + [0, leve, 0]); h = unit(s*.5 + [0, .9, 0] + R.normal(0, .45, 3)); am = min(1, math.hypot(p[0], p[2])/L*.7 + .3); o.rameau(p - d*t*.10, d, h, t*R.uniform(.82, 1.18), CASE[nom][i % len(CASE[nom])], 0, am, cour*R.uniform(.2, 1.5))
    o.eclairer(H, k=k); o.ranger(); return o, H, L

def olivier(g, H, L):
    def tronc(R): w = R.uniform(0, 6); return [[math.sin(y*2.2 + w)*.10*y, y*1.0, math.cos(y*1.9 + w)*.10*y] for y in np.linspace(0, 1.25, 6)]
    def cour(R): n = 8; return np.concatenate([lobes(R, [(math.cos(a)*L*.50*R.uniform(.7, 1.15), H*R.uniform(.42, .70), math.sin(a)*L*.50*R.uniform(.7, 1.15), L*R.uniform(.38, .52), H*R.uniform(.15, .22)) for a in np.arange(n)/n*6.283 + R.uniform(0, 6)], 90), lobes(R, [(0, H*.74, 0, L*.5, H*.20)], 110)])
    return feuillu(g, 'olivier', H, L, tronc, cour, 430, 1.10, 0, .010, .34, tors=.9, cannel=.24, leve=.25, cour=.75, k=.50)
def chene(g, H, L):
    def tronc(R): return [[math.sin(y*.9 + g)*.10, y, math.cos(y*.7 + g)*.09] for y in np.linspace(0, 2.1, 7)]
    def cour(R): return np.concatenate([lobes(R, [(math.cos(a)*L*.56*R.uniform(.7, 1.1), H*R.uniform(.38, .66), math.sin(a)*L*.56*R.uniform(.7, 1.1), L*R.uniform(.34, .48), H*R.uniform(.14, .20)) for a in np.arange(9)/9*6.283 + R.uniform(0, 6)], 90), lobes(R, [(R.uniform(-.8, .8), H*.78, R.uniform(-.8, .8), L*.50, H*.19), (R.uniform(-1, 1), H*.58, R.uniform(-1, 1), L*.5, H*.2)], 120)])
    return feuillu(g, 'chene', H, L, tronc, cour, 560, 1.28, 0, .010, .36, pas=.42, cannel=.08, leve=.2, cour=.7, k=.50)
def pin(g, H, L):
    def tronc(R): w = R.uniform(0, 6); return [[math.sin(y*.35 + w)*.10*y**.8 - math.sin(w)*0, y, math.cos(y*.3 + w)*.07*y**.8] for y in np.linspace(0, H*.66, 16)]
    def cour(R): return np.concatenate([lobes(R, [(math.cos(a)*L*q*R.uniform(.75, 1.15), H*y + R.uniform(-.5, .5), math.sin(a)*L*q*R.uniform(.75, 1.15), L*R.uniform(.28, .40), H*R.uniform(.05, .085)) for y, q, m in ((.40, .62, 4), (.55, .64, 5), (.70, .52, 5), (.83, .32, 4)) for a in np.arange(m)/m*6.283 + R.uniform(0, 6)], 46), lobes(R, [(0, H*.92, 0, L*.3, H*.07)], 60)])
    return feuillu(g, 'pin', H, L, tronc, cour, 680, 1.08, 2, .010, .25, pas=.42, cannel=.05, leve=.55, cour=-.25, k=.55)
def parasol(g, H, L):
    def tronc(R): w = R.uniform(0, 6); return [[math.sin(y*.28 + w)*.05*y, y, math.cos(y*.24 + w)*.045*y] for y in np.linspace(0, H*.56, 16)]
    def cour(R):
        n = 1150; a = R.random(n)*6.283; q = np.sqrt(R.random(n)); f = 1 + .10*np.sin(a*3 + 1) + .07*np.sin(a*5 + 2); y = H*.70 + R.random(n)**.55*H*.29*np.sqrt(np.maximum(0, 1 - q**2.4)) + q*q*.35; return np.c_[np.cos(a)*q*L*f*.93, y, np.sin(a)*q*L*f*.93]
    return feuillu(g, 'pin', H, L, tronc, cour, 800, 1.22, 2, .010, .30, pas=.46, cannel=.05, leve=1.0, cour=-.2, rmin=.016, k=.55)
def cypres(g, H, L):
    o = Arbre(g); R = o.R; y = np.linspace(0, H*.93, 12); o.tube(np.c_[np.sin(y*.5)*.03, y, np.cos(y*.4)*.03], np.linspace(.20, .02, 12), 0, 2, 7, y*0, cannel=.06); N = 560; f = lambda v: L*.86*(min(1, (v + .02)/.10)**.6)*(1 - v**2.4)**.85 + .04
    for i in range(N):
        v = ((i + R.random())/N)**1.06*.985; a = i*2.39996 + R.normal(0, .3); q = f(v)*(R.random()**.35)*(1 + .10*math.sin(a*3 + v*9) + .07*math.sin(a*2 - v*17)); d = np.array([math.cos(a), 0, math.sin(a)]); p = d*max(0, q - .18) + [0, .18 + v*(H*.965), 0]; w = unit(d*R.uniform(.10, .42) + [0, 1, 0] + R.normal(0, .10, 3)); o.rameau(p - w*.35, w, unit(d + R.normal(0, .5, 3)), 1.22*R.uniform(.8, 1.15)*(1 - .35*v**3), CASE['cypres'][i % 2], 0, .25 + .35*v, -.15*R.random(), rangs=2)
    o.eclairer(H, k=.42, haut=.05); o.ranger(); return o, H, L
# un buisson : des rameaux partis du pied et d'autres sur ses flancs ; H hauteur, L rayon
def buisson(g, nom, H, L, n, t, *, leve=.55, cour=.5, pied=.30, ecorce=0, haut=.25, k=.45, rangs=3):
    o = Arbre(g); R = o.R; B = [(math.cos(a)*L*.42*R.uniform(.5, 1.1), math.sin(a)*L*.42*R.uniform(.5, 1.1), R.uniform(.78, 1.1)) for a in np.arange(5)/5*6.283 + R.uniform(0, 6)] + [(0, 0, 1.12)]
    for i in range(n):
        x, z, q = B[i % len(B)]; a = i*2.39996 + R.normal(0, .4); e = math.sqrt((i + .5)/n); v = math.acos(1 - R.random()*1.02 if R.random() > pied else .15 + .2*R.random()); d = np.array([math.cos(a)*math.sin(v), max(.02, math.cos(v)), math.sin(a)*math.sin(v)]); u = R.random()**.45
        p = np.array([x, 0, z]) + d*[L*.56*q, H*.86*q, L*.56*q]*u; w = unit(d + [0, leve, 0] + R.normal(0, .22, 3)); s = t*R.uniform(.8, 1.15); p = p - w*s*.72; p[1] = max(-.06*H, p[1]); o.rameau(p, w, unit(d*.8 + [0, .5, 0] + R.normal(0, .35, 3)), s, CASE[nom][i % len(CASE[nom])], 0, .25 + .55*u, cour*R.uniform(.3, 1.4), rangs=rangs)
    for b in range(5 if H > .5 else 0): a = b*1.3 + R.random(); y = np.linspace(-.05, H*.62, 4); o.tube(np.c_[np.cos(a)*(.05 + y*.55*L/H), y, np.sin(a)*(.05 + y*.55*L/H)], np.linspace(.016, .006, 4)*max(1, H), .5, ecorce, 3, y*.2)
    o.eclairer(H, fin=max(.08, H*.12), k=k, haut=haut); o.ranger(); return o, H, L

E = {'olivier1': lambda: olivier(3, 6.6, 3.03), 'olivier2': lambda: olivier(11, 6.0, 2.8), 'chene1': lambda: chene(5, 9, 3.99), 'chene2': lambda: chene(21, 9, 3.99), 'cypres1': lambda: cypres(7, 13.5, 1.35), 'cypres2': lambda: cypres(8, 10.5, 1.1), 'parasol1': lambda: parasol(9, 12.5, 5.4), 'parasol2': lambda: parasol(31, 12.5, 5.4), 'pin1': lambda: pin(4, 11.5, 3.68), 'pin2': lambda: pin(14, 11.5, 3.68),
  'lentisque': lambda: buisson(41, 'lentisque', 1.15, .98, 74, .72, cour=.7), 'ciste': lambda: buisson(42, 'ciste', .74, .62, 56, .50, leve=.8, cour=.5), 'laurier': lambda: buisson(43, 'laurier', 1.85, .95, 72, 1.00, leve=1.1, cour=.7), 'genet': lambda: buisson(44, 'genet', 1.25, .85, 26, 1.10, leve=1.3, cour=.45, pied=0), 'thym': lambda: buisson(45, 'thym', .30, .40, 30, .34, leve=.8, cour=.3, pied=.1, rangs=2)}
bin_, meta = bytearray(), {}
def ecrire(a): o = len(bin_); b = a.tobytes(); bin_.extend(b); bin_.extend(b'\0'*(-len(bin_) % 4)); return [o, a.size]
for nom, f in E.items():
    if len(sys.argv) > 2 and nom not in sys.argv[2:]: continue
    o, H, L = f(); nb = 0; o.sorte = SORTE[nom.rstrip('12')]; P, Ec, N, U, Q, I, fin = [], [], [], [], [], [], [0]*len(NIV); ti = 0
    for rang, p, e, n, u, q, i in o.M:
        P.append(np.c_[p/24, np.zeros(len(p))]); Ec.append(np.c_[e/4, np.full(len(p), rang)]); N.append(np.c_[n, np.zeros(len(n))]); U.append(u); Q.append(q); I.append(i + nb); nb += len(p); ti += len(i)
        for k, v in enumerate(NIV):
            if rang < v or k == 0: fin[k] = ti*3
    c = np.concatenate; s16 = lambda a: np.clip(np.round(a*32767), -32767, 32767).astype('<i2'); assert nb < 65536 and np.abs(c(P)[:, :3]).max() < 1 and np.abs(c(Ec)[:, :3]).max() < 1, nom
    meta[nom] = dict(h=H, l=L, s=o.sorte, n=nb, niv=[[v, n] for v, n in zip(NIV, fin)], lod=[dict(p=ecrire(s16(c(P))), e=ecrire(s16(c(Ec))), o=ecrire(np.round(c(N)*127).astype('i1')), u=ecrire(c(U).astype('<f2')), q=ecrire(np.round(np.clip(c(Q), 0, 1)*255).astype('u1')), i=ecrire(c(I).astype('<u2')))])
    print(nom.ljust(10), nb, 'points', [n//3 for n in fin], 'triangles', 'bois', sum(len(m[6]) for m in o.M if m[5][0][0] < .5), flush=True)
open(f'{D}/arbres.bin', 'wb').write(bin_); json.dump(meta, open(f'{D}/arbres.json', 'w'), separators=(',', ':')); print(len(bin_)/1e6, 'Mo')
