import bpy,sys,pickle; sys.path.insert(0,'/tmp/pj')
import voir_f as F
from voir_f import *
HC,_=rig('h');CH_=S[0]['rigs']['h']['clips']
F.pose=lambda c,i=0:HC[CH_[c]['start']+i]
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True);MO=pickle.load(open('hommes.pkl','rb'));z=np.load('hommes-im.npz');Image.fromarray(np.dstack([z['c'],z['a']])).save('fi-c.png');Image.fromarray(z['r']).save('fi-r.png');Image.fromarray(z['m']).save('fi-m.png');IM={k:bpy.data.images.load(f'/tmp/pj/fi-{k}.png') for k in 'crm'};IM['r'].colorspace_settings.name=IM['m'].colorspace_settings.name='Non-Color'
    L=[a.split(':') for a in sys.argv[2].split(',')];ec=float(sys.argv[3]) if len(sys.argv)>3 else 1.1;n=len(L);from cheveux import charger_tete
    for a,(nom,te,clip,im,cap) in enumerate(L):
        k=f'{nom}{a}';TE[k]=(.42,.045,.03) if a%2==0 else (.05,.14,.34);t=charger_tete(te);f=t['i'][0];P=MO[nom] if te!='x' else MO[nom]
        q=dict(v=t['p'],f=f,n=t['no'][:,:3]/127.,j=t['j'],w8=t['w'],t=t['t'],vie=t['v'],ton=t['ton'],o=t['o']);ajouter(k,dict(pieces=P,tete=q,te=te,ch='brun'),IM,a*ec,clip,int(im),float(cap))
    c=(n-1)*ec/2;H=float(sys.argv[4]) if len(sys.argv)>4 else 2.0;cy=float(sys.argv[5]) if len(sys.argv)>5 else .95;sol=mail('sol',np.array([[-20,0,-20],[20,0,-20],[20,0,20],[-20,0,20]],float),[[0,3,2,1]],mat('sol',(.35,.33,.28),.9))
    W=int(900*ec*n/H) ;scene(None,sys.argv[1],{'v':((c,-8,cy+.7),(1.5708-.085,0,0),max(ec*n,H))},min(W,2000),int(min(W,2000)*H/(ec*n)),ech=24)
