# le vrai cheval du jeu, posé debout, symétrique : c'est lui qu'on habille de planches
import numpy as np, json
D='/home/user/game/troie/donnees/'
m=json.load(open(D+'cheval.json')); b=open(D+'cheval.bin','rb').read(); T={'Int16Array':'i2','Int8Array':'i1','Uint16Array':'u2','Uint8Array':'u1'}
L=lambda k:np.frombuffer(b,T[m['table'][k][2]],m['table'][k][1],m['table'][k][0])
n=m['sommets'];P=L('pos').reshape(-1,3)/32767*3;U=L('uv').reshape(-1,2)/65535*2%1;J=L('jo').reshape(-1,4);W=L('we').reshape(-1,4)/255
os_=L('os').view('f2').astype('f4').reshape(m['images'],m['os'],3,4)
y,z,u,v=P[:,1],P[:,2],U[:,0],U[:,1];dent=(z>1.28)&(y>1.68)&(y<1.84)&(((u<.12)&(v>.13)&(v<.385))|((u>.88)&(v>.67)&(v<.881)))
F=L('idx0').reshape(-1,3)[:,[0,2,1]];F=F[~dent[F[:,0]]]
def pose(f):
    M=os_[f];H=np.c_[P,np.ones(n)];o=np.zeros((n,3))
    for k in range(4):o+=W[:,k:k+1]*np.einsum('nij,nj->ni',M[J[:,k]],H)
    return o
if __name__=='__main__':
    from PIL import Image,ImageDraw
    Q=pose(m['clips']['idle']['start']);print(Q.min(0),Q.max(0));dom=J[np.arange(n),W.argmax(1)]
    for j in range(26):
        q=Q[dom==j]
        if len(q):print(j,len(q),q.min(0).round(2),q.max(0).round(2))
    im=Image.new('RGB',(1500,1100),'white');d=ImageDraw.Draw(im);rng=np.random.default_rng(2);C=rng.integers(40,230,(26,3))
    s=400
    pr=lambda p:(p[2]*s+650,1050-p[1]*s)
    o=np.argsort(Q[F].mean(1)[:,0])
    for t in o:
        d.polygon([pr(Q[i]) for i in F[t]],fill=tuple(C[dom[F[t][0]]]))
    for g in range(-3,5):
        x=g*.5*s+650;d.line((x,0,x,1100),fill='gray');d.text((x,5),str(g*.5),fill='black')
    for g in range(0,6):
        Y=1050-g*.5*s;d.line((0,Y,1500,Y),fill='gray');d.text((5,Y),str(g*.5),fill='black')
    for j in range(26):
        q=Q[(dom==j)&(Q[:,0]>-.02)]
        if len(q):x,Y=pr(q.mean(0));d.text((x,Y),str(j),fill='black')
    im.save('cote.png')
