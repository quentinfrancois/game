import numpy as np,sys,json
p=np.load(sys.argv[1]); C=[]
for i in range(3): k=p[f'k{i}']; C.append([[[[round(float(x),4) for x in r] for r in k[a,b]] for a in range(3) for b in range(3)],[round(float(x),4) for x in p[f'b{i}']]])
open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../jeu/affineur-poids.js','w').write("// Ce que le réseau de l'affineur a appris. Écrit par outils/affineur/exporter.py, ne pas modifier à la main.\nexport const POIDS = "+json.dumps(C,separators=(',',':'))+";\n")
