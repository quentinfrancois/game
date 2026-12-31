# la géométrie de la carte : caméra, et passage du plan du sol au vrai monde (lon, lat), avec une Grèce un peu agrandie
import numpy as np, math
from scipy.interpolate import RBFInterpolator
W,H=4096,3072; TILT=math.radians(36); FOV=math.radians(30); DIST=22.0  # caméra : inclinaison depuis la verticale, champ horizontal, distance au centre
f=.5/math.tan(FOV/2)
C=np.array([0,-DIST*math.sin(TILT),DIST*math.cos(TILT)]); av=-C/np.linalg.norm(C); dr=np.array([1.,0,0]); ht=np.cross(dr,av)
def sol(u,v,z=0.):
    'image (0..1, y vers le bas) -> plan z'
    u=np.asarray(u,float); v=np.asarray(v,float); X=(u-.5)/f; Y=(.5-v)*.75/f; d=av+X[...,None]*dr+Y[...,None]*ht; t=(z-C[2])/d[...,2]; return C[0]+d[...,0]*t, C[1]+d[...,1]*t
def image(P):
    P=np.asarray(P,float)-C; w=P@av; return .5+f*(P@dr)/w, .5-f*(P@ht)/w/.75
VRAI=dict(olympe=(22.36,40.08),phthie=(22.38,39.15),iolcos=(22.95,39.38),phlegra=(23.45,40.0),enfers=(20.55,39.28),ithaque=(20.7,38.42),delphes=(22.5,38.50),thebes=(23.25,38.36),aulis=(23.62,38.45),athenes=(23.75,37.99),mycenes=(22.72,37.78),lerne=(22.76,37.50),sparte=(22.40,37.05),crete=(25.10,35.22),naxos=(25.5,37.06),atlantide=(25.42,36.40),rhodes=(27.98,36.22),ephese=(27.40,37.95),troie=(26.28,39.92),lemnos=(25.22,39.90),amazones=(29.6,40.15),midas=(30.0,39.1),chimere=(30.35,36.65))
VOULU=dict(olympe=(.330,.2275),phthie=(.318,.352),iolcos=(.383,.338),phlegra=(.424,.235),enfers=(.192,.348),ithaque=(.172,.450),delphes=(.322,.437),thebes=(.392,.455),aulis=(.445,.428),athenes=(.462,.503),mycenes=(.345,.525),lerne=(.352,.592),sparte=(.292,.655),crete=(.560,.905),naxos=(.608,.622),atlantide=(.570,.748),rhodes=(.850,.755),ephese=(.775,.510),troie=(.676,.290),lemnos=(.566,.270),amazones=(.862,.225),midas=(.890,.385),chimere=(.950,.625))
K=list(VRAI); A=np.array([VRAI[k] for k in K]); T=np.array([VOULU[k] for k in K]); G=np.stack(sol(T[:,0],T[:,1]),1)
def faire(lam):
    return RBFInterpolator(G,A,kernel='thin_plate_spline',smoothing=lam,degree=1)
def champ(lam=.02,n=200,marge=.12):
    'grille du plan du sol (rectangle englobant l image) -> lon, lat'
    F=faire(lam); U,V=np.meshgrid(np.linspace(-.02,1.02,9),np.linspace(-.02,1.02,9)); x,y=sol(U,V); x0,x1,y0,y1=x.min()-marge,x.max()+marge,y.min()-marge*4,y.max()+marge
    return F,(x0,x1,y0,y1)
