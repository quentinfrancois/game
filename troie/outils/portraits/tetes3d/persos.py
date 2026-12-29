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
penthesilee=dict(image=G+'penthesilee-27.png',base='f17',cheveux=(52,34,26),iris=(100,85,50),photo='long',clair=.58,coupe=dict(bas=1.475,onde=.4,relief=.005)))
PERSOS.update(quentin=dict(image='/tmp/tete3d/nv/quentin-27.png',cheveux=(46,34,28),iris=(92,70,48),barbe=(.009,.013),plat=.8,plat2=.5,nu=1,sans=1),
elena=dict(image='/tmp/tete3d/nv/elena-27.png',base='f17',cheveux=(58,38,30),iris=(104,96,62),photo='long',clair=1.15,coupe=dict(bas=1.475,onde=.12,relief=.0035,frange=1)))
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
