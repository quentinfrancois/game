# Le bruit du cheval, calculé : le sabot sur la terre, sur la pierre, dans l'eau, et le souffle du galop.
#   python3 sabots.py <dossier de travail> ; écrit ../../sons/cheval.mp3 et cheval.json (ffmpeg doit être là)
# Un sabot qui frappe, c'est d'abord le choc sourd du sol (quelques modes graves, vite amortis, qui descendent un peu), puis la corne (un « toc » bref, presque seul sur la pierre),
# puis la terre que l'on écrase (une pluie de grains minuscules) et, quand le pied se relève, un peu de terre et d'herbe qui retombent.
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np
FS = 32000; R = np.random.default_rng(7); ICI = Path(__file__).resolve().parent; SONS = ICI.parent.parent / 'sons'
def t_(d): return np.arange(int(d*FS))/FS
def bande(x, a, b, p=2):
    """ne garde que de a à b hertz, avec des bords doux"""
    X = np.fft.rfft(x, len(x)*2); f = np.fft.rfftfreq(len(x)*2, 1/FS); H = 1/np.sqrt(1+(a/np.maximum(f, 1e-6))**(2*p*2))/np.sqrt(1+(f/b)**(2*p*2)); return np.fft.irfft(X*H)[:len(x)]
def mode(t, f, d, chute=.0, ph=0.): return np.sin(2*np.pi*(f*t + f*chute*d*(1-np.exp(-t/d))) + ph)*np.exp(-t/d)
def attaque(t, a): return 1-np.exp(-t/a)
def grains(n, t, d, a, b, dens, t0=0.):
    """une pluie de petits chocs, de plus en plus rares"""
    x = np.zeros(n); k = R.poisson(dens); u = t0 + R.exponential(d, k); i = (u*FS).astype(int); ok = i < n; np.add.at(x, i[ok], R.normal(0, 1, ok.sum())*R.uniform(.2, 1, ok.sum())**2); x = bande(x, a, b); return x/(abs(x).max() + 1e-9)
def bruit(n, a, b): x = bande(R.normal(0, 1, n), a, b); return x/(x.std() + 1e-9)
def norme(x, v): return x/abs(x).max()*v
def fin(x, d=.02): n = int(d*FS); x[-n:] *= np.linspace(1, 0, n)**2; return x

def terre():
    t = t_(.34); n = len(t); f = R.uniform(.90, 1.12); x = np.zeros(n)
    x += .62*mode(t, 96*f, .042, .5)*attaque(t, .0018) + .66*mode(t, 168*f, .030, .35, .4)*attaque(t, .0012) + .55*mode(t, 262*f, .019, .2, 1.)      # le sol
    x += .42*mode(t, 430*f*R.uniform(.95, 1.05), .011) + .20*mode(t, 860*f, .006)                                                                     # la corne, étouffée
    x = np.tanh(x*1.5)/1.1                                                                                                                            # un haut-parleur de tablette entend surtout ces harmoniques
    x += .80*grains(n, t, .013, 260, 2100, 260) + .26*bruit(n, 300, 1500)*np.exp(-t/.018)*attaque(t, .002)                                            # la terre s'écrase
    x += .30*grains(n, t, .040, 500, 3600, 120, R.uniform(.045, .075)) + .030*bruit(n, 2200, 6500)*np.exp(-((t-.055)/.040)**2)                         # elle retombe, l'herbe froisse
    return fin(norme(x, .8))
def pierre():
    t = t_(.24); n = len(t); f = R.uniform(.90, 1.13); x = np.zeros(n)
    for a, h, d in [(.55, 520, .013), (1., 1130, .011), (.72, 1740, .008), (.40, 2630, .006), (.22, 3900, .004)]: x += a*mode(t, h*f*R.uniform(.97, 1.03), d*R.uniform(.85, 1.2), 0, R.uniform(0, 6))
    x += .60*mode(t, 180*f, .026, .2) + .30*bruit(n, 900, 5200)*np.exp(-t/.0035) + .16*grains(n, t, .020, 1500, 6000, 60, .012)
    y = np.zeros(n); k = int(R.uniform(.011, .016)*FS); y[k:] = x[:-k]*R.uniform(.25, .42); return fin(norme(x + y, .8))                              # la pince se pose juste après le talon
def eau():
    t = t_(.42); n = len(t); x = .7*mode(t, 110*R.uniform(.9, 1.1), .045, .4); x += .30*bruit(n, 500, 4200)*np.exp(-((t-.035)/.040)**2) + .6*grains(n, t, .070, 700, 5200, 300, .02)
    for _ in range(9): u = R.uniform(.05, .28); i = int(u*FS); q = t[:n-i]; x[i:] += R.uniform(.03, .12)*mode(q, R.uniform(500, 1500), .012, -.9)       # des gouttes
    return fin(norme(x, .8))
def haleine():
    """l'air chassé des naseaux à chaque foulée : le ventre pousse, le souffle claque puis s'éteint"""
    d = R.uniform(.26, .32); t = t_(d); n = len(t); e = attaque(t, .012)*np.exp(-(t/(d*.42))**1.6); v = 1 + .35*np.sin(2*np.pi*R.uniform(24, 31)*t + R.uniform(0, 6))*np.exp(-t/.10)
    x = (bruit(n, 420, 1500) + .45*bruit(n, 1500, 3800) + .5*bruit(n, 160, 420))*e*v; return fin(norme(x, .7), .05)

if __name__ == '__main__':
    W = Path(sys.argv[1]); W.mkdir(parents=True, exist_ok=True); S = [np.zeros(int(.05*FS))]; T = {}; p = len(S[0])
    for nom, f, n in [('sabotT', terre, 9), ('sabotR', pierre, 8), ('sabotE', eau, 5), ('haleine', haleine, 6)]:
        for i in range(n): x = f(); T[f'{nom}{i+1}'] = [round(p/FS, 4), round(len(x)/FS, 4)]; S += [x, np.zeros(int(.06*FS))]; p += len(x) + len(S[-1])
    x = np.concatenate(S); w = wave.open(str(W/'cheval.wav'), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(FS); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(W/'cheval.wav'), '-c:a', 'libmp3lame', '-b:a', '80k', str(SONS/'cheval.mp3')], check=True); (SONS/'cheval.json').write_text(json.dumps(T)); print(len(T), 'sons', round(p/FS, 1), 's', (SONS/'cheval.mp3').stat().st_size, 'octets')
