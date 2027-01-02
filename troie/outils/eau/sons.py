#!/usr/bin/env python3
"""Les sons de l'eau de Kléos, montés à partir de vrais enregistrements libres (Freesound, CC0 ou CC BY), pris dans le jeu de données FSD50K.
   python3 sons.py DOSSIER_DES_WAV DOSSIER_SONS        (les WAV s'appellent NUMERO_FREESOUND.wav)
Écrit les nappes mer, riviere, courant, source, chute, grondement, coque (.mp3) et la banque eaux.mp3 + eaux.json. Auteurs et licences : credits.html."""
import sys, json, wave, subprocess, os, tempfile
import numpy as np
from scipy import signal
E, S = sys.argv[1:3]; F = 44100; R = np.random.default_rng(7)

def lire(i):
    w = wave.open(f'{E}/{i}.wav'); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float64) / 32768
    if w.getnchannels() > 1: x = x.reshape(-1, w.getnchannels()).mean(1)
    return signal.resample_poly(x, F, w.getframerate()) if w.getframerate() != F else x
def bande(x, a=0, b=0, o=2):
    if a: x = signal.sosfiltfilt(signal.butter(o, a, 'hp', fs=F, output='sos'), x)
    if b: x = signal.sosfiltfilt(signal.butter(o, b, 'lp', fs=F, output='sos'), x)
    return x
def propre(x, force=1.6, q=12):  # ôte le fond constant (vent, moteurs, insectes) : ce qui est là tout le temps n'est pas la vague
    f, t, Z = signal.stft(x, F, nperseg=2048, noverlap=1536); P = np.abs(Z) ** 2; P = signal.convolve2d(P, np.ones((3, 5)) / 15, 'same', 'symm'); b = np.percentile(P, q, axis=1, keepdims=True)
    G = np.sqrt(np.clip(1 - force * b / (P + 1e-15), .012, 1)); return signal.istft(Z * G, F, nperseg=2048, noverlap=1536)[1][:len(x)]
rms = lambda x: np.sqrt(np.mean(x ** 2) + 1e-15)
def force(x):  # niveau tel que l'oreille l'entend, à peu près (pondération A), sur le demi-seconde le plus fort
    f = np.fft.rfftfreq(F // 2, 1 / F); A = (12194 ** 2 * f ** 4) / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2)) * 1.2589
    return max((np.sqrt(np.sum(np.abs(np.fft.rfft(x[i:i + F // 2], F // 2) * A) ** 2) * 2) / (F // 2) for i in range(0, max(1, len(x) - F // 2), F // 8)))
def niveau(x, n): return x * n / force(x)
def coupe(i, a, b, ma=.05, mb=.5, hp=45, net=0, r=1., **k):
    x = lire(i); x = propre(x, net, **k) if net else x; x = bande(x, hp)[int(a * F):int(b * F)]
    if r != 1: x = signal.resample(x, int(len(x) / r))
    return fondu(x, ma, mb)
def fondu(x, ma, mb): x = x.copy(); n, m = int(ma * F), int(mb * F); x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2; x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return x
def boucle(x, n, T=1.2):  # allonge une prise jusqu'à n secondes, en fondant sa fin dans son début
    N, f = int(n * F), int(T * F); y = np.zeros(N + len(x)); p = 0; w = np.linspace(0, np.pi / 2, f); e = np.ones(len(x)); e[:f] = np.sin(w); e[-f:] = np.cos(w); y[:len(x)] = x * np.r_[np.ones(f), e[f:]]; p = len(x) - f
    while p < N: y[p:p + len(x)] += (x * e)[:len(y) - p]; p += len(x) - f
    return y[:N]
def large(x, n, d):  # deux oreilles : la même eau prise à deux moments différents ; les graves restent au milieu
    a = boucle(x, n); b = np.roll(a, int(d * F)); g = bande((a + b) * .7071, 0, 160); return np.stack([bande(a, 160) + g, bande(b, 160) + g])
def egal(x, T=3):  # aplanit les sautes d'une nappe
    e = np.sqrt(signal.sosfiltfilt(signal.butter(1, 1 / T, 'lp', fs=F, output='sos'), (x ** 2).mean(0) if x.ndim > 1 else x ** 2).clip(1e-9)); return x * (e.mean() / e) ** .7
def ecrire(nom, x, debit):
    x = np.atleast_2d(x); m = np.abs(x).max()
    if m > .97: x = np.tanh(x / .9) * .9 if m < 1.6 else x / m * .97
    p = tempfile.mktemp('.wav'); w = wave.open(p, 'wb'); w.setnchannels(len(x)); w.setsampwidth(2); w.setframerate(F); w.writeframes((x.T * 32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', p, '-c:a', 'libmp3lame', '-b:a', debit, f'{S}/{nom}.mp3'], check=True); os.unlink(p); print(f'{nom:11s} {x.shape[1] / F:5.1f} s  crête {np.abs(x).max():.2f}  niveau {force(x.mean(0)):.3f}  {os.path.getsize(f"{S}/{nom}.mp3") // 1024} Ko')

N = .085  # niveau commun des nappes ; le jeu règle le reste
# --- les nappes
s = lambda i, a=.6, b=.6, hp=40: bande(lire(i), hp)[int(a * F):-int(b * F)]
mer = large(niveau(egal(s(380646)), N), 23, 7.3) * .8 + large(niveau(egal(s(222638)), N), 23, 9.1) * .42 + large(niveau(egal(s(371153, 1.5, 1.)), N), 23, 11) * .5
ecrire('mer', mer, '80k')
ri = large(niveau(s(349068, 2.5, 2.5), N), 20, 8) * .62 + large(niveau(bande(s(320029), 0, 900), N), 20, 6) * .7 + large(niveau(s(38388), N), 20, 9.5) * .45
ecrire('riviere', ri, '80k')
co = large(niveau(s(432782), N), 20, 9) * .85 + large(niveau(s(83157), N), 20, 5) * .30 + large(niveau(s(38388), N), 20, 12) * .5
ecrire('courant', co, '80k')
so = large(niveau(s(34361, .5, .5, 150), N), 18, 8) * .62 + large(niveau(s(403049, .4, .4, 200), N), 18, 4) * .5 + large(niveau(s(403047, .4, .4, 200), N), 18, 3) * .42
ecrire('source', so, '80k')
ch = large(niveau(s(243479), N), 19, 8) * .7 + large(niveau(bande(s(395105), 200), N), 19, 6) * .42 + large(niveau(s(110625), N), 19, 5) * .3
ecrire('chute', ch, '80k')
gr = large(niveau(bande(s(404010), 30, 1400), N), 12, 4) * .9 + large(niveau(bande(s(58271, 1.5, 1.5), 30, 700), N), 12, 6) * .5
ecrire('grondement', gr, '64k')
# le long d'une coque qui avance : le bouillonnement de l'étrave, et la houle qui cogne
cq = large(niveau(bande(s(320028), 90), N), 16, 6) * .8 + large(niveau(s(38388), N), 16, 7) * .3; L = [(1.2, 61011, .9, .2), (4.9, 61014, 1.1, -.3), (8.3, 61012, .95, .35), (12.2, 61013, .9, -.15)]
for t, i, r, p in L:
    y = lire(i); y = bande(y[:int(np.nonzero(np.abs(y) > .004)[0][-1])], 45); y = niveau(signal.resample(y, int(len(y) / r)), N * .95); y = fondu(y, .25, .5); a = int(t * F); y = y[:cq.shape[1] - a]; cq[0, a:a + len(y)] += y * (.7 - p); cq[1, a:a + len(y)] += y * (.7 + p)
ecrire('coque', cq, '80k')

# --- la banque : une prise à la fois, placée par le jeu là où l'eau bouge
B = {}
def met(nom, x, n=.30): B[nom] = niveau(x, n)
for k, (i, a, b, *o) in enumerate([(392078, 10.25, 14.2), (392078, 18.0, 20.5), (392078, 20.4, 23.3), (395032, .2, 3.6), (395032, 3.9, 7.6), (393632, .6, 4.3), (393632, 4.2, 7.7), (396321, 2.5, 6.2), (397235, 1.3, 7.2)], 1): met(f'vague{k}', coupe(i, a, b, .35, .9, 60))
for k, (i, a, b, h) in enumerate([(376799, .25, 3.3, 45), (376799, 4.7, 7.6, 45), (376799, 18.9, 22.4, 45), (391974, 7.7, 11.0, 70), (391974, 16.0, 19.4, 70), (167369, 1.5, 4.5, 50), (234086, 1.4, 4.4, 60), (234086, 7.9, 11.2, 60)], 1): met(f'brise{k}', coupe(i, a, b, .12, .9, h, 1.2))
for k, (i, a, b) in enumerate([(58504, 6.0, 8.0), (58504, 10.1, 12.3), (388970, .6, 1.7), (388970, 8.3, 10.0), (388970, 11.0, 11.8), (388970, 13.4, 14.3), (405070, 3.7, 6.5), (405070, 7.0, 9.6), (58503, 8.1, 9.9), (58503, 4.6, 6.1)], 1): met(f'clapot{k}', coupe(i, a, b, .06, .4, 110, 1.8))
for k, (i, a, b) in enumerate([(77466, .4, 2.6), (77466, 11.2, 14.2), (350755, .2, 1.7), (350755, 2.2, 3.6)], 1): met(f'creux{k}', coupe(i, a, b, .08, .5, 60, 1.2))
for k, (i, a, b, r) in enumerate([(316585, 0, 1.7, 1), (316585, 0, 1.7, .84), (364701, 2.2, 3.1, .8), (364701, 4.0, 5.1, .85), (405070, 9.6, 10.9, 1)], 1): met(f'rame{k}', coupe(i, a, b, .04, .4, 120, 1.2, r), .24)
for k, (i, a, b, r) in enumerate([(195877, 12.12, 14.0, 1), (195877, 12.12, 14.0, .78), (378262, 1.02, 2.3, 1), (378262, 1.02, 2.3, .8), (195876, 12.12, 13.9, .9)], 1): met(f'gerbe{k}', coupe(i, a, b, .004, .8, 70, 1.5, r))
# pour les scènes : la mer qui se soulève et s'ouvre, la nappe d'eau qui retombe, les filets tout près
def pose(n, L):
    y = np.zeros(int(n * F))
    for t, x, g in L: a = int(t * F); x = x[:len(y) - a]; y[a:a + len(x)] += x * g
    return y
u = np.linspace(0, 1, int(5 * F)); dos = np.interp(u, [0, .30, .52, 1], [0, 1, .8, 0]) ** 1.6
fl = niveau(boucle(bande(s(404010), 32, 420), 5), .2) * dos + niveau(boucle(bande(s(380646), 40, 1600), 5), .2) * dos * .9 + pose(5, [(.25, niveau(fondu(signal.resample(bande(lire(61011)[:int(3.8 * F)], 40), int(3.8 * F / .62)), 1.1, 1.8), .2), 1.1), (1.2, niveau(coupe(392078, 18.0, 23.3, 1.0, 1.6, 60), .2), .5)])
met('flot', fondu(fl, .4, 1.2), .32)
met('ressac', fondu(pose(4.6, [(0, niveau(coupe(376799, 18.9, 22.4, .10, 1.4, 45, 1.2, .82), .2), 1), (.35, niveau(coupe(195877, 12.12, 14.0, .1, 1.0, 70, 1.5, .62), .2), .7), (.9, niveau(coupe(397235, 2.6, 7.2, .6, 1.6, 60), .2), .7), (1.8, niveau(fondu(s(403047)[:int(2.7 * F)], .8, 1.2), .2), .3)]), .05, 1.2), .32)
for k, (i, a) in enumerate([(403047, .8), (403049, 3.), (405137, 6.)], 1): met(f'ruisselle{k}', fondu(bande(propre(lire(i), .8), 250)[int(a * F):int((a + 3.6) * F)], .6, 1.4), .14)
T = {}; y = []; p = 0.
for k, x in B.items(): x = np.clip(x, -.97, .97) if np.abs(x).max() < 1.25 else x * .97 / np.abs(x).max(); T[k] = [round(p + .05, 3), round(len(x) / F, 3)]; y += [np.zeros(int(.05 * F)), x, np.zeros(int(.12 * F))]; p += len(x) / F + int(.05 * F) / F + int(.12 * F) / F
ecrire('eaux', np.concatenate(y), '64k'); json.dump(T, open(f'{S}/eaux.json', 'w'), separators=(',', ':')); print(len(T), 'prises')
