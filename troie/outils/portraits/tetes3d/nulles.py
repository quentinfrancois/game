# nulles.py : pour chaque tête et chaque niveau de détail, combien de sommets utilisés n'ont pas de normale
import json,sys,numpy as np
D=sys.argv[1] if len(sys.argv)>1 else '/home/user/game/troie/donnees/';d=json.load(open(D+'tetes.json'));B=open(D+'tetes.bin','rb').read();T={'Int16Array':'i2','Int8Array':'i1','Uint16Array':'u2','Uint8Array':'u1'};L=lambda q:np.frombuffer(B,T[q[2]],q[1],q[0])
mal=0
for k,e in d.items():
    if 'no' not in e:continue
    n=L(e['no']).reshape(-1,4)[:,:3];z=(n==0).all(1);t=L(e['t']).reshape(-1,4)[:,2]>50000;r=[(int(z[np.unique(I)][~t[np.unique(I)]].sum()),int(z[np.unique(I)][t[np.unique(I)]].sum()),len(np.unique(I))) for I in map(L,e['i'])]
    if any(a+b for a,b,_ in r):mal+=1;print(k,'(peau, cheveux, total) par niveau',r)
print('têtes en défaut :',mal)
