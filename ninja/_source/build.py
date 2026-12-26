open('village3d.js','w').write(''.join(open('src9/v%s.js'%k).read() for k in 'ABCDFGHE'))
import json
p=open('crayon.js').read().replace('/*ARMES*/',open('armes.js').read()+open('armes2.js').read()+open('betes.js').read()+open('skins.js').read()+open('vues.js').read()).replace('/*MECHANTS*/',open('mechants.js').read()).replace('/*CORE*/',open('core.js').read())
j=open('jeu.js').read().replace('__BULLES__',json.dumps(json.load(open('bulles.json')))).replace('/*FX*/',open('fx.js').read()).replace('/*BOUTIQUE*/',open('boutique.js').read()).replace('__FOULE__',open('foule.json').read())
s=open('son.js').read().replace('__SONS__',open('sons.json').read()).replace('__ZIK__',open('zik.json').read())
for n,x in(('persos.js',p),('jeu.build.js',j),('son.build.js',s)):open(n,'w').write(x)
try:
    h=open('page.html').read()
    for k,x in(('/*PERSOS*/',p),('/*SURVIE*/',open('survie.js').read()),('/*SON*/',s),('/*NIVEAUX*/',open('niveaux.js').read()),('/*JEU*/',j),('/*VILLAGE*/',open('village3d.js').read().replace('__UV__',open('v3uv.json').read()).replace('__FOULE__',open('foule.json').read()).replace('__FOULE2__',open('foule2.json').read()).replace('__TROIS__','"./lib/three.module.min.js"'))):h=h.replace(k,x)
    import time
    v=str(int(time.time()));h=h.replace('__VERSION__',v);open('version.txt','w').write(v)
    open('../index.html','w').write(h);print(len(h))
except FileNotFoundError:pass
