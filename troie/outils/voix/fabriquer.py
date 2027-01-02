# Dit les répliques d'une mission qui n'ont pas encore leur voix, et refait sons/voix/<mission>.voix. Voir LISEZ-MOI.md.
# python fabriquer.py plage [--prises dossier] [--refaire cle ...] [--essais 3] [--aussi 'thetis|Une réplique pas encore écrite dans le jeu.']
import argparse, difflib, hashlib, json, os, re, struct, subprocess, sys, tempfile, unicodedata
import numpy as np, soundfile as sf
ICI = os.path.dirname(os.path.abspath(__file__)); SONS = os.path.join(ICI, '../../sons/voix')
a = argparse.ArgumentParser(); a.add_argument('mission'); a.add_argument('--prises', default=os.path.expanduser('~/.cache/kleos-voix')); a.add_argument('--refaire', nargs='*', default=[]); a.add_argument('--essais', type=int, default=3); a.add_argument('--de', type=int, default=1, help='premier essai'); a.add_argument('--aussi', nargs='*', default=[]); A = a.parse_args()
DEBIT = '48k' if A.mission.endswith('-guide') else '64k' # le guide parle beaucoup : un peu plus léger
os.makedirs(A.prises, exist_ok=True); os.makedirs(SONS, exist_ok=True)
MODELE, OREILLE = os.environ.get('VOIX_MODELE', 'Qwen/Qwen3-TTS-12Hz-1.7B-Base'), os.environ.get('VOIX_OREILLE', 'deepdml/faster-whisper-large-v3-turbo-ct2')
node = lambda *x, entree=None: json.loads(subprocess.run(['node', os.path.join(ICI, 'repliques.mjs'), *x], input=entree, capture_output=True, text=True, check=True).stdout)
cle = lambda q, t: hashlib.sha1((q + '|' + t).encode()).hexdigest()[:10]
# des mots dont la fin se perdrait : on les dit autrement qu'on ne les écrit (« le plus » : le bouton +), et les touches du clavier
DIRE = [(r'\b([Kk])léos\b', r'\1léosse'), (r'\bBalios\b', 'Baliosse'), (r'\ble plus(?=,| à côté)', 'le plusse'), (r'\btouche R\b', 'touche erre'), (r'\bsur V\b', 'sur vé'), (r'\bsur F\b', 'sur effe')]
def dicte(t):
    for a, b in DIRE: t = re.sub(a, b, t)
    return t
lettres = lambda s: re.sub(r'[^a-z ]', '', unicodedata.normalize('NFD', s.lower().replace('œ', 'oe').replace('’', ' ').replace("'", ' ').replace('-', ' ')).encode('ascii', 'ignore').decode())
L = [tuple(l) for l in node(A.mission)] + [tuple(x.split('|', 1)) for x in A.aussi]; TIMBRES = json.load(open(os.path.join(ICI, 'timbres.json')))

# ce qui est déjà dit se garde tel quel
f = os.path.join(SONS, A.mission + '.voix'); faits = {}
if os.path.exists(f):
    B = open(f, 'rb').read(); n = struct.unpack('<I', B[:4])[0]; T = json.loads(B[4:4 + n]); faits = {k: (B[4 + n + o:4 + n + o + l], M) for k, (o, l, M) in T.items()}
manque = [(q, t) for q, t in L if q + '|' + t not in faits or cle(q, t) in A.refaire]; print(len(L), 'répliques,', len(manque), 'à dire', flush=True)

def generer(K, g):
    global tts
    import torch; from qwen_tts import Qwen3TTSModel
    if 'tts' not in globals(): tts = Qwen3TTSModel.from_pretrained(MODELE, device_map='cuda:0' if torch.cuda.is_available() else 'cpu', dtype=torch.bfloat16, attn_implementation='sdpa')
    P = {q: tts.create_voice_clone_prompt(ref_audio=os.path.join(ICI, 'references', q + '.flac'), ref_text=TIMBRES[q]['reference'])[0] for q in {q for q, _ in K}}; K = sorted(K, key=lambda l: len(l[1]))
    for i in range(0, len(K), 6):
        G = K[i:i + 6]; torch.manual_seed(g * 100 + i); w, sr = tts.generate_voice_clone(text=[dicte(t) for _, t in G], language=['French'] * len(G), voice_clone_prompt=[P[q] for q, _ in G], max_new_tokens=int(40 + max(len(t) for _, t in G) * 1.25))
        for (q, t), x in zip(G, w): sf.write(f'{A.prises}/{cle(q, t)}-{g}.wav', x, sr)
        print('essai', g, i + len(G), '/', len(K), flush=True)

# on garde la prise que l'on comprend le mieux, mot à mot. Ce qui a été entendu reste à côté de la prise
def ecouter(w, q, t):
    global oreille
    j = w[:-4] + '.json'
    if not os.path.exists(j) or os.path.getmtime(j) < os.path.getmtime(w):
        import librosa; from faster_whisper import WhisperModel
        if 'oreille' not in globals(): oreille = WhisperModel(OREILLE, device='cpu', compute_type='int8')
        x, sr = sf.read(w); S, _ = oreille.transcribe(librosa.resample(x.astype('float32'), orig_sr=sr, target_sr=16000), language='fr', beam_size=3, word_timestamps=True); M = []
        for m in (m for s in S for m in s.words): # « l » puis « 'eau » : un seul mot
            if M and m.word[:1] in "'’-": M[-1][0] += m.word; M[-1][2] = float(m.end)
            else: M.append([m.word.strip(), float(m.start), float(m.end)])
        json.dump(M, open(j, 'w'), ensure_ascii=False)
    M = json.load(open(j)); dit = ' '.join(m[0] for m in M); return difflib.SequenceMatcher(None, lettres(t).split(), lettres(dit).split()).ratio() * .5 + difflib.SequenceMatcher(None, lettres(t), lettres(dit)).ratio() * .5, dit, M
def propre(x, sr):
    e = np.convolve(np.abs(x), np.ones(480) / 480, 'same'); k = np.where(e > .035 * e.max())[0]; d = max(0, k[0] - int(.05 * sr)); x = x[d:k[-1] + int(.16 * sr)].copy(); v = x[np.abs(x) > .01]; x = np.tanh(x * .115 / np.sqrt(np.mean(v ** 2))); n = int(.06 * sr); x[-n:] *= np.linspace(1, 0, n); x[:240] *= np.linspace(0, 1, 240); return x, d / sr

# où est chaque mot : [place dans les gestes de la bouche, seconde], au début et à la fin
def reperes(x, sr, d, M, B):
    T = len(x) / sr; e = np.convolve(np.abs(x), np.ones(720) / 720, 'same'); fort = e > .10 * np.percentile(e, 95); R = []
    # chaque mot entendu rejoint le mot écrit ; les noms que le logiciel écrit autrement passent par leurs voisins
    for c, a0, a1, b0, b1 in difflib.SequenceMatcher(None, [lettres(b[0]).strip() for b in B], [lettres(m[0]).strip() for m in M], autojunk=False).get_opcodes():
        if c == 'equal' or c == 'replace' and a1 - a0 == b1 - b0: R += [[B[a0 + i][1], B[a0 + i][2], M[b0 + i][1] - d, M[b0 + i][2] - d] for i in range(a1 - a0)]
        elif c == 'replace': R.append([B[a0][1], B[a1 - 1][2], M[b0][1] - d, M[b1 - 1][2] - d])
    P = [[0, 0]]
    for f0, f1, u, v in R:
        # un silence après un mot lui est souvent compté : on rend le silence, la bouche s'y ferme
        k = np.where(fort[max(0, int(u * sr)):min(len(x), int(v * sr))])[0]
        if len(k) > .04 * sr: g = max(np.split(k, np.where(np.diff(k) > .18 * sr)[0] + 1), key=len); u = max(0, u); u, v = u + g[0] / sr, u + g[-1] / sr
        for f, t in ((f0, u), (f1, v)):
            t = round(min(T, max(P[-1][1], t)), 2); f = round(f, 3)
            if f > P[-1][0]: P.append([f, t])
            else: P[-1][1] = t
    fin = np.where(fort)[0][-1] / sr; P[-1][1] = round(max(P[-1][1], min(fin, P[-1][1] + .4)), 2); return P + [[1, round(T, 2)]]

neuf = {}; reste = manque
for g in range(A.de, A.de + A.essais):
    K = [l for l in reste if not os.path.exists(f'{A.prises}/{cle(*l)}-{g}.wav')]
    if K: generer(K, g)
    for l in reste:
        r = ecouter(f'{A.prises}/{cle(*l)}-{g}.wav', *l)
        if l not in neuf or r[0] > neuf[l][0]: neuf[l] = (*r, g)
    reste = [l for l in reste if neuf[l][0] < .9]
    if not reste: break
mots = node('--bouche', entree=json.dumps([t for _, t in neuf])) if neuf else []
for (l, (note, dit, M, g)), B in zip(neuf.items(), mots):
    x, sr = sf.read(f'{A.prises}/{cle(*l)}-{g}.wav'); x, d = propre(x, sr); T = len(x) / sr
    P = reperes(x, sr, d, M, B)
    with tempfile.TemporaryDirectory() as D:
        sf.write(D + '/a.wav', x, sr); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', D + '/a.wav', '-af', 'highpass=f=55', '-ac', '1', '-ar', '24000', '-b:a', DEBIT, '-map_metadata', '-1', '-write_xing', '0', D + '/a.mp3'], check=True); son = open(D + '/a.mp3', 'rb').read()
    faits['|'.join(l)] = (son, P); print(f'{cle(*l)} prise {g} note {note:.2f} {T:.1f} s {l[0]} | {l[1]}' + (f'\n           entendu : {dit}' if note < .97 else ''), flush=True)
table, corps, o = {}, b'', 0
for q, t in L: son, M = faits[q + '|' + t]; table[q + '|' + t] = [o, len(son), M]; corps += son; o += len(son)
J = json.dumps(table, ensure_ascii=False, separators=(',', ':')).encode(); open(f, 'wb').write(struct.pack('<I', len(J)) + J + corps); print(f, round((len(J) + len(corps)) / 1e6, 2), 'Mo')
