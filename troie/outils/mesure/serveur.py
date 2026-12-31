#!/usr/bin/env python3
"""Sert le jeu sur cette machine et mesure sa fluidité dans un vrai navigateur.

  python3 troie/outils/mesure/serveur.py --ouvrir Safari --nom avant

Ouvre le mode test, attend la fin de la mesure (deux minutes environ), écrit le résultat dans --sortie et s'arrête."""
import argparse, http.server, json, os, subprocess, sys, threading, time
from urllib.parse import urlparse

ICI = os.path.dirname(os.path.abspath(__file__)); JEU = os.path.dirname(os.path.dirname(ICI))
A = argparse.ArgumentParser(); A.add_argument('--jeu', default=JEU); A.add_argument('--port', type=int, default=8911); A.add_argument('--ouvrir', default=''); A.add_argument('--nom', default='mesure'); A.add_argument('--sortie', default=''); A.add_argument('--options', default=''); A.add_argument('--mode', default='essai'); A.add_argument('--attente', type=int, default=300)
A = A.parse_args(); fini = threading.Event(); R = {}
AVANT = """<script>try{localStorage.setItem('troie-muet','1');localStorage.setItem('kleos-ecole','3');localStorage.removeItem('kleos-finesse');localStorage.removeItem('kleos-finesse2');sessionStorage.setItem('kleos-relance',JSON.stringify({mode:'%s',chap:1,camp:1,hero:'achille',dieu:'zeus',niv:1,depart:'cite'}))}catch(e){}</script>""" % A.mode
APRES = '<script type="module" src="/__mesure.js"></script></body>'

class S(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.webp': 'image/webp', '.woff2': 'font/woff2'}
    def __init__(self, *a, **k): super().__init__(*a, directory=A.jeu, **k)
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); self.send_header('Cross-Origin-Opener-Policy', 'same-origin'); self.send_header('Cross-Origin-Embedder-Policy', 'require-corp'); super().end_headers()
    def corps(self, b, t):
        self.send_response(200); self.send_header('Content-Type', t); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        c = urlparse(self.path).path
        if c == '/': return self.corps(open(os.path.join(A.jeu, 'index.html'), encoding='utf8').read().replace('<head>', '<head>' + AVANT, 1).replace('</body>', APRES, 1).encode(), 'text/html; charset=utf-8')
        if c == '/__mesure.js': return self.corps(open(os.path.join(ICI, 'page.js'), 'rb').read(), 'text/javascript')
        super().do_GET()
    def do_POST(self):
        R.update(json.loads(self.rfile.read(int(self.headers['Content-Length'])))); self.corps(b'ok', 'text/plain'); fini.set()

s = http.server.ThreadingHTTPServer(('127.0.0.1', A.port), S); threading.Thread(target=s.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{A.port}/?nom={A.nom}{"&" + A.options if A.options else ""}'; print(url, flush=True)
if A.ouvrir: subprocess.run(['open', '-a', A.ouvrir, url])
ok = fini.wait(A.attente); t = json.dumps(R or {'erreur': 'pas de résultat à temps'}, ensure_ascii=False, indent=1)
if A.sortie: open(A.sortie, 'w', encoding='utf8').write(t)
print(t); s.shutdown(); sys.exit(0 if ok and R.get('fini') else 1)
