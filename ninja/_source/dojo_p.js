/* la grande salle d'entraînement : lattes blondes, calligraphie, bannières, râteliers d'armes, tatami bordé */
LIEUX[16]={n:'dojo',loin(){},moyen(){},devant(){},
 proche(){const X0=[-600,0,600,1200,1800];
  planches(0,TOP,TW,FL-TOP,176,Math.round(TW/42),1);box(0,TOP,TW,FL-TOP,'rgba(214,150,84,.42)');box(0,TOP,TW,FL-TOP,lg(0,TOP,0,FL,'rgba(70,30,16,.5)','rgba(120,60,24,0)','rgba(120,60,24,.12)'));
  /* baies de papier, lumière du matin */
  for(const x of[60,300,820,1060,1500,1740,2020])E(x+100,130,()=>{treillis(-100,52,200,150,7,5,70,lg(0,52,0,202,'#fff6dc','#ffe3ae','#f7c27e'));box(-108,44,216,9,'#6d4527',ink(14));box(-108,202,216,10,'#6d4527',ink(14));for(const s of[-1,1])box(s*104-5,44,10,166,'#6d4527',ink(14));lueur(0,120,170,'#fff0c0',.3);});
  /* bas du mur */
  box(0,FL-62,TW,62,lg(0,FL-62,0,FL,'#8a5228','#5a3216'));for(let i=0;i<40;i++)trait([[i*60+6,FL-60],[i*60+6,FL]],1.6,'rgba(40,18,8,.6)');box(0,FL-70,TW,10,lg(0,FL-70,0,FL-60,'#c48a4a','#6d4527'),ink(14));
  /* grande calligraphie au centre */
  E(650,150,()=>{box(-86,28,172,232,lg(-86,0,86,0,'#7a1a22','#b8303c','#7a1a22'),ink(12));box(-68,42,136,204,lg(0,42,0,246,'#fffaf0','#f2e4c4'));box(-96,20,192,13,'#3a2010',ink(8));box(-96,254,192,13,'#3a2010',ink(8));for(const s of[-1,1]){g.fillStyle='#d8a83c';g.beginPath();g.arc(s*98,26,8,0,T);g.arc(s*98,260,8,0,T);g.fill();}kanjiP('武',0,102,104,'#1c1614');kanjiP('道',0,196,88,'#1c1614');box(36,214,20,20,'#c8283a');});
  /* bannières pendues au plafond */
  for(const [x,c,k] of[[250,['#1c4a86','#3f7ed0','#14305c'],'心'],[1050,['#7a1a22','#d0343f','#4e0e14'],'力'],[1450,['#1f6a48','#4aa874','#144430'],'技'],[2250,['#7a5a14','#e0b040','#4e380a'],'勇']])E(x,60,()=>{P([[-32,CE+2],[32,CE+2],[32,190],[0,214],[-32,190]],lg(-32,0,32,0,...c));trait([[-32,CE+2],[-32,190],[0,214],[32,190],[32,CE+2]],3,'#ffe6a0');g.fillStyle='#fffaf0';g.beginPath();g.arc(0,104,23,0,T);g.fill();kanjiP(k,0,105,32,'#1c1614');});
  /* râteliers d'armes */
  for(const x of[440,860,1660])E(x,70,()=>{for(const y of[FL-150,FL-96])box(-52,y,104,9,lg(0,y,0,y+9,'#a86c34','#5a3216'),ink(12));for(const s of[-1,1])box(s*50-5,FL-176,10,176,lg(s*50-5,0,s*50+5,0,'#5a3216','#a86c34','#3a2010'),ink(12));for(let i=0;i<5;i++){const X=-36+i*18;if(i%2){trait([[X,FL-20],[X+3,FL-206]],5.6,'#3a2010');trait([[X,FL-20],[X+3,FL-206]],3,'#d8a86a');P([[X-3,FL-204],[X+4,FL-232],[X+10,FL-204]],'#dfe5ea');}else{brosse(courbe(X,FL-30,X+2,FL-110,X+9,FL-190,10),6.4,3,'#2a1a14');brosse(courbe(X,FL-30,X+2,FL-110,X+9,FL-190,10),3.6,1.6,i?'#c8283a':'#30508c');box(X-5,FL-160,17,4,'#e0b04e');}}});
  /* piliers et poutres */
  for(const x of[545,755,1175,1390,1890,0])poteau(x,24,CE,FL,96,{c:['#5a3216','#c08248','#3a2010'],socle:1});
  plafBois(120);box(0,TOP,TW,CE-TOP,'rgba(120,64,28,.42)');box(0,CE-4,TW,12,lg(0,CE-4,0,CE+8,'#c08248','#5a3216'),ink(12));
  for(const x of[150,345,955,1290,1580,2110])chochin(x,CE+58,1.25,['#fff3cf','#ff8a5a','#c8283a','#ffb04a'],'');
  /* sol : parquet clair puis tatami bordé de vert, en biais comme le reste du jeu */
  solBois(168);g.save();g.globalAlpha=.42;g.fillStyle=lg(0,FL,0,BOT,'#c87a34','#e8a860','#8a5024');g.fillRect(0,FL,TW,BOT-FL);g.restore();
  const Q=(x0,x1,y0,y1,c)=>P([[x0-y0*PEN,FL+y0],[x1-y0*PEN,FL+y0],[x1-y1*PEN,FL+y1],[x0-y1*PEN,FL+y1]],c);
  Q(92,1262,7,101,'#2f6a44');Q(98,1256,10,98,'#c8b878');
  for(let r=0;r<2;r++)for(let i=0;i<6;i++){const a=98+i*193,y0=r?54:10,y1=r?98:54;Q(a+2,a+191,y0+1,y1-1,(i+r)%2?lg(0,FL+y0,0,FL+y1,'#cdbf80','#dccf94'):lg(0,FL+y0,0,FL+y1,'#bfb270','#d0c488'));g.save();g.globalAlpha=.22;for(let k=1;k<9;k++){const y=y0+(y1-y0)*k/9;trait([[a+3-y*PEN,FL+y],[a+190-y*PEN,FL+y]],.9,'#6a5c28');}g.restore();Q(a-1,a+3,y0,y1,'#2f6a44');}
  Q(98,1256,53,55.5,'#2f6a44');Q(640,664,10,98,'rgba(200,40,58,.0)');
  g.save();g.strokeStyle='#c8283a';g.lineWidth=5;g.globalAlpha=.85;g.beginPath();g.ellipse(677-54*PEN,FL+54,148,30,0,0,T);g.stroke();g.restore();
  ombreFond(.34);box(0,BOT-14,TW,14,'#5a3216');
  for(const x of[160,400,920,1160])E(x,200,()=>{g.save();g.globalCompositeOperation='screen';g.globalAlpha=.16;P([[-90,210],[90,210],[20,FL+100],[-190,FL+100]],'#ffe0a0');g.restore();});}};
