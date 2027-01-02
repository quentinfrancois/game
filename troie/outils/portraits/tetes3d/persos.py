# ce qui distingue chaque héros : image, tête de départ, couleurs relevées sur le portrait, barbe [épaisseur, longueur]
G='/tmp/gen/'
PERSOS=dict(
achille=dict(image=G+'achille-i90.png',cheveux=(120,82,52),iris=(96,122,150)),
ulysse=dict(image=G+'ulysse-27.png',cheveux=(92,60,38),iris=(110,120,110),barbe=(.004,.004),photo='boucle',clair=.66,coupe=dict(bas=1.60,onde=.7)),
agamemnon=dict(image=G+'agamemnon-27.png',cheveux=(48,32,24),palette='simple',iris=(70,45,28),barbe=(.012,.032),photo='long',coupe=dict(bas=1.585,onde=.5,arriere=.014)),
menelas=dict(image=G+'menelas-27.png',cheveux=(176,98,44),iris=(110,135,160),barbe=(.009,.014),photo='boucle',coupe=dict(bas=1.612,onde=1.,relief=.006)),
ajax=dict(image=G+'ajax-41.png',cheveux=(34,26,22),iris=(80,52,34),barbe=(.009,.012),photo='court',coupe=dict(bas=1.640,oreilles=1,relief=.003,onde=.2,pointe=.5,fin=.03)),
diomede=dict(image=G+'diomede-27.png',cheveux=(70,46,30),iris=(105,85,55),photo='court',coupe=dict(bas=1.632,oreilles=1,relief=.004,onde=.3,pointe=.6,fin=.03,ligne=1.768)),
patrocle=dict(image=G+'patrocle-27.png',cheveux=(116,72,42),iris=(95,65,40),photo='boucle',coupe=dict(bas=1.615,onde=.8)),
hector=dict(image=G+'hector-27.png',cheveux=(40,28,22),iris=(80,52,34),barbe=(.004,.005),photo='court',palette='simple',front=1.722,haut=1.828,coupe=dict(crane=1,bas=1.628,oreilles=1,relief=.002,onde=.2,pointe=.5,fin=.03,arriere=.006,ligne=1.77)),
paris=dict(image=G+'paris-27.png',cheveux=(84,56,36),iris=(85,80,60),photo='boucle',coupe=dict(bas=1.600,onde=.8)),
enee=dict(image=G+'enee-27.png',cheveux=(40,28,22),iris=(80,52,34),barbe=(.004,.004),photo='court',palette='simple',front=1.722,haut=1.828,coupe=dict(crane=1,bas=1.628,oreilles=1,relief=.002,onde=.2,pointe=.5,fin=.03,arriere=.006,ligne=1.77)),
# les femmes de la campagne : leur chevelure est faite ailleurs (outils/personnages/chevelures.py)
thetis=dict(image=G+'thetis.png',base='f17',cheveux=(74,46,32),iris=(104,128,112),sans=1,cote=1,chroma=.85,plat=.95,plat2=.75,vise=(.40,.225,.152),levres=(.40,.155,.125)),
idaia=dict(image=G+'idaia.png',base='f17',cheveux=(132,66,36),iris=(112,126,118),sans=1,chroma=.5),
naiade=dict(image=G+'naiade.png',base='f17',cheveux=(36,26,24),iris=(104,122,120),sans=1,chroma=.5),
dryade=dict(image=G+'dryade.png',base='f17',cheveux=(36,24,20),iris=(70,46,32),sans=1,chroma=.5),
oreade=dict(image=G+'oreade.png',base='f17',cheveux=(150,58,24),iris=(92,126,144),sans=1,chroma=.5,plat=.7),
# trois compagnes sans portrait à elles : le visage d'une autre, retourné et adouci
charite=dict(image=G+'charite.png',base='f17',cheveux=(176,132,78),iris=(96,126,140),sans=1,chroma=.5,trait=.85),
baigneuse=dict(image=G+'baigneuse.png',base='f17',cheveux=(84,54,36),iris=(96,112,78),sans=1,chroma=.5,trait=.80),
ondine=dict(image=G+'ondine.png',base='f17',cheveux=(104,50,30),iris=(104,118,104),sans=1,chroma=.5,trait=.85),
penthesilee=dict(image=G+'penthesilee-27.png',base='f17',cheveux=(52,34,26),iris=(100,85,50),photo='long',clair=.58,coupe=dict(bas=1.475,onde=.4,relief=.005)))
CHEV=dict(
achille='a handsome young greek warrior with shoulder length wavy light brown hair swept back',
ulysse='a greek man with medium length wavy brown hair, short beard',
agamemnon='a middle aged greek king with a thick gold crown band, long dark brown wavy hair to the neck and a long dark beard with grey streaks',
menelas='a man with thick curly ginger red hair and a full ginger beard',
ajax='a strong greek man with short thick black hair and a full black beard',
diomede='a young greek man with short tousled dark brown hair, wearing a plain bronze headband',
patrocle='a young greek man with thick wavy chestnut brown hair covering the ears',
hector='a greek man with short black hair and a short black beard',
paris='a handsome young man with thick wavy dark brown hair covering the ears and the nape',
enee='a greek man with short black hair and a short black beard',
penthesilee='a beautiful amazon woman warrior with long dark brown hair and a thin braided gold headband')
