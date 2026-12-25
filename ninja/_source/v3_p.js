/* Le grand village en 3D : planches peintes collées sur les maisons, les toits, le sol et les objets */
let UV={};
function atlas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.lineCap=x.lineJoin='round';return [c,x];}
/* une case de la planche : (px,py,pw,ph) en pixels ; ech pixels par unité ; (ox,oy) coin haut gauche du dessin */
function cel(nom,px,py,pw,ph,ech,ox,oy,f,m=2){graine=nom.length*7+px%97+py%89;R=rnd(graine*7919+13);g.save();g.beginPath();g.rect(px,py,pw,ph);g.clip();g.translate(px,py);g.scale(ech,ech);g.translate(-ox,-oy);f();g.restore();const W=g.canvas.width,H=g.canvas.height;UV[nom]=[(px+m)/W,(py+m)/H,(px+pw-m)/W,(py+ph-m)/H].map(v=>+v.toFixed(5));}
function obj3(cat,i,x,y,z){g.save();g.translate(x,y);g.scale(z,z);Persos.objet(g,cat,i);g.restore();}
const WF=580,EF=1024/WF,HF=424/EF; // façade : 580 unités de large pour 1024 pixels
function devanture(o){const W=WF/2,Y=0,B=HF,bois=o.bois||'rgba(150,84,40,.5)',ouvert=o.ouvert;
 planches(-W,0,WF,B,122,26,1);box(-W,0,WF,B,bois);box(-W,0,WF,B,lg(0,0,0,B,'rgba(20,8,20,.5)','rgba(20,8,20,0)','rgba(20,8,20,.1)'));
 pierres(-W,W,B-20,B,12,130);
 const L=[[-W+20,-98],[98,W-20]];
 if(ouvert){ /* comptoir grand ouvert */
  box(-W+20,34,WF-40,B-54,lg(0,34,0,B,'#ffe2a0','#f0a04c','#8a4420'));for(let k=0;k<3;k++){box(-W+34,62+k*34,WF-68,5,'rgba(70,30,12,.55)');for(let i=0;i<34;i++){const hh=ri(10,24);box(-W+38+i*15,62+k*34-hh,ri(7,12),hh,pick(['rgba(96,40,18,.6)','rgba(190,70,40,.55)','rgba(60,26,14,.6)','rgba(70,110,90,.5)','rgba(230,190,110,.6)']));}}
  noren(-W+24,30,WF-48,58,o.c,'');for(let i=0;i<4;i++)kanjiP(o.n,-W+24+(WF-48)*(i+.5)/4,59,34,'rgba(255,250,238,.9)');
  box(-W+16,B-82,WF-32,16,lg(0,B-82,0,B-66,'#c98c4c','#7a4a24'),ink(12));planches(-W+20,B-66,WF-40,62,104,18,1);box(-W+20,B-66,WF-40,62,o.compt||'rgba(150,40,36,.5)');
  o.vit&&o.vit(-W+30,WF-60,B-84);lueur(0,B*.45,270,'#ffb45a',.4);
 }else{
  box(-76,34,152,B-32,lg(0,34,0,B,'#ffe6a6','#f2a54e','#9c4a1e'));for(let k=0;k<3;k++){box(-66,72+k*42,132,5,'rgba(70,30,12,.6)');for(let i=0;i<9;i++){const hh=ri(10,26);box(-62+i*14.4,72+k*42-hh,ri(7,12),hh,pick(['rgba(96,40,18,.62)','rgba(140,60,24,.6)','rgba(60,26,14,.66)','rgba(190,90,34,.6)']));}}
  P([[-76,B],[76,B],[54,B-28],[-54,B-28]],lg(0,B-28,0,B,'#8a4c24','#d8904a'));
  noren(-76,34,152,92,o.c,'');kanjiP(o.n,0,80,62,'rgba(255,250,238,.94)');g.strokeStyle=ink(16,.85);g.lineWidth=5;g.strokeRect(-77,32,154,B-30);
  L.forEach(([a,b],i)=>{const l=b-a;if(o.vit){box(a,50,l,134,lg(0,50,0,184,'#ffe6b0','#f4b060','#b0622c'));o.vit(a,l,182);g.strokeStyle='#3a2014';g.lineWidth=6;g.strokeRect(a,50,l,134);box(a-7,183,l+14,13,lg(0,183,0,196,'#a86c34','#5a3216'),ink(12));}
   else{treillis(a,50,l,138,o.nx||8,o.ny||7,42,lg(0,50,0,188,...(o.pap||['#ffedbe','#ffcb7c','#dc8a40'])));if(o.ombre){g.save();g.globalAlpha=.36;g.fillStyle='#5a2410';const ox=a+l*.5;g.beginPath();g.arc(ox,108,15,0,T);g.fill();g.beginPath();g.ellipse(ox,166,28,46,0,PI,0);g.fill();g.restore();}box(a-6,188,l+12,8,'#5a3216',ink(12));}});
  lueur(0,150,230,'#ffab54',.4);}
 for(const q of[-W+8,W-8].concat(ouvert?[]:[-86,86]))poteau(q,16,0,B,96,{c:['#3a2014','#8a5a30','#28140c'],socle:1});
 box(-W,0,WF,16,lg(0,0,0,16,'#3a2014','#6d4527'));}
const OB=(cat,l,z,dy)=>(a,w,y)=>{const n=Math.min(l.length,Math.max(1,Math.floor(w/(z*78))));for(let i=0;i<n;i++)obj3(cat,l[i],a+w*(i+.5)/n,y-(dy||0),z);};
let quelV=0;const OB2=(cat,l,z)=>(a,w,y)=>{const m=Math.ceil(l.length/2),s=a<0?l.slice(0,m):l.slice(m),n=s.length;for(let i=0;i<n;i++)obj3(cat,s[i],a+w*(i+.5)/n,y,z);};
const FACES=[
 ['echoppe',{n:'店',c:['#9c5a1e','#e29a3c','#6a3a10'],vit:OB2('ach',['coeur','garde','flamme','vie','prise','vent'],.62)}],
 ['forge',{n:'刀',c:['#3a3f48','#7a8494','#22262c'],bois:'rgba(60,50,52,.6)',vit:OB2('el',[1,3],.62)}],
 ['arsenal',{n:'武',c:['#7a1a22','#cc3444','#4e0e14'],bois:'rgba(120,34,30,.5)',vit:OB2('ar',[5,16,7,13,12,15],.62)}],
 ['armurerie',{n:'鎧',c:['#1c4a86','#3f7ed0','#14305c'],vit:OB2('arm',[3,1,4,2],.78)}],
 ['casques',{n:'兜',c:['#5a2a7a','#9a58c8','#3a1a52'],vit:OB2('cas',[4,7,5,3],.74)}],
 ['tailleur',{n:'衣',c:['#8a2a5c','#e070a8','#5a1a3c'],vit:OB2('ten',[3,6,4,5],.76)}],
 ['gants',{n:'手',c:['#7a4a1c','#c8843c','#4a2c10'],vit:OB2('gan',[1,3,2,1],.72)}],
 ['ramen',{n:'麺',c:['#a81c24','#e8404c','#701018'],ouvert:1,vit:(a,w,y)=>{['ramen','gyoza','curry','ramen','gyoza'].forEach((k,i)=>obj3('miam',k,a+w*(i+.5)/5,y,.82));}}],
 ['sushi',{n:'鮨',c:['#1c5a8a','#3f9ad8','#123c5c'],ouvert:1,compt:'rgba(30,80,130,.5)',vit:(a,w,y)=>{['sushi','maki','poisson','sushi','maki'].forEach((k,i)=>obj3('miam',k,a+w*(i+.5)/5,y,.8));}}],
 ['the',{n:'茶',c:['#2f6a48','#58a878','#1c4430'],vit:OB2('miam',['the','mochi','dango','dorayaki'],.78)}],
 ['marche',{n:'果',c:['#b8641c','#f4a040','#7a3e10'],ouvert:1,compt:'rgba(120,70,30,.3)',vit:(a,w,y)=>{['pomme','pasteque','onigiri','pomme','pasteque','onigiri'].forEach((k,i)=>obj3('miam',k,a+w*(i+.5)/6,y,.82));for(let i=0;i<5;i++)for(let k=0;k<7;k++){g.fillStyle=['#d62c3c','#f0a030','#7fb54a','#e8c23a','#9a58c8'][i];g.beginPath();g.arc(a+18+i*w/5+k*13,y+38+(k%2)*7,8.5,0,T);g.fill();g.strokeStyle=ink(20,.7);g.lineWidth=1.6;g.stroke();}}}],
 ['meubles',{n:'家',c:['#5a4a1c','#b89a48','#3a2e10'],vit:OB2('deco',['bonsai','neko','lanterne','aquarium'],.7)}],
 ['dojo',{n:'道',c:['#1c2f5a','#3f68c8','#121e3a'],bois:'rgba(200,140,80,.4)',nx:9,ny:5}],
 ['arene',{n:'闘',c:['#8a1a1c','#e0403c','#560c0e'],bois:'rgba(120,20,24,.55)',nx:5,ny:3,pap:['#ffdf9c','#f09a4c','#a84c24']}],
 ['maison',{n:'我',c:['#d86a8a','#ffa8c0','#a83a5c'],bois:'rgba(220,170,110,.42)',nx:6,ny:5,ombre:0,pap:['#fff4d2','#ffe0a0','#f0b060']}],
 ['gen0',{n:'',c:['#28508c','#5f8ad0','#183460'],ombre:1}],
 ['gen1',{n:'',c:['#2f6a48','#58a878','#1c4430'],bois:'rgba(190,120,64,.46)',nx:11,ny:4}],
 ['gen2',{n:'',c:['#6a3a94','#a67ad8','#44205e'],bois:'rgba(80,44,30,.55)',nx:5,ny:8,ombre:1,pap:['#fff0c8','#ffd898','#e8a25a']}]];
function planche_maisons(){const [c,x]=atlas(2048,4096);g=x;FACES.forEach(([n,o],i)=>cel('f_'+n,(i%2)*1024,Math.floor(i/2)*448,1024,424,EF,-WF/2,0,()=>devanture(o)));return c;}
/* étages, côtés, toits, planchers, enseignes */
const ENS=[['echoppe','雑貨'],['forge','鍛冶'],['arsenal','武器'],['armurerie','鎧屋'],['casques','兜面'],['tailleur','着物'],['gants','手袋'],['ramen','拉麺'],['sushi','寿司'],['the','茶屋'],['marche','果物'],['meubles','家具'],['dojo','道場'],['arene','闘技'],['maison','我家'],['porte','大門']];
function tuiles(w,h,a,b,c1){box(0,0,w,h,a);for(let j=0;j<8;j++)for(let i=0;i<9;i++){const X=i*w/8-(j%2)*w/16,Y=j*h/8;g.fillStyle=lg(X,0,X+w/8,0,b,a,c1);g.beginPath();g.moveTo(X,Y-4);g.lineTo(X+w/8,Y-4);g.lineTo(X+w/8,Y+h/8-6);g.quadraticCurveTo(X+w/16,Y+h/8+12,X,Y+h/8-6);g.fill();g.strokeStyle='rgba(10,8,16,.62)';g.lineWidth=2.4;g.stroke();trait([[X+w/40,Y+4],[X+w/40,Y+h/8-12]],2.4,'rgba(255,255,255,.2)');}}
function planche_murs(){const [c,x]=atlas(2048,2048);g=x;
 [0,1].forEach(k=>cel('etage'+k,k*1024,0,1024,248,EF,-WF/2,0,()=>{const H=248/EF;planches(-290,0,580,H,k?150:118,28,1);box(-290,0,580,H,k?'rgba(236,206,160,.5)':'rgba(130,70,34,.5)');for(let i=0;i<5;i++){const lit=(i+k)%4!==1;treillis(-278+i*113,24,104,74,6,4,40,lit?lg(0,24,0,98,'#ffeab4','#f6b45c'):lg(0,24,0,98,'#6a5468','#3e3044'));}for(let i=0;i<=5;i++)poteau(-284+i*113.6,11,0,H,84,{c:['#3a2014','#80522c','#28140c']});box(-290,108,580,8,'#6d4527',ink(12));for(let i=0;i<=30;i++)trait([[-288+i*19.2,108],[-288+i*19.2,H]],3,'#5a3820');box(-290,0,580,12,'#3a2014');lueur(0,60,280,'#ffab54',.3);}));
 const cote=(n,px,f)=>cel(n,px,256,504,424,EF,0,0,f);
 cote('cote0',0,()=>{planches(0,0,286,240,116,13,1);box(0,0,286,240,'rgba(130,70,34,.5)');for(const X of[4,143,282])poteau(X,13,0,240,84,{c:['#3a2014','#80522c','#28140c']});box(0,96,286,9,'#5a3820',ink(12));pierres(0,286,222,240,12,126);treillis(168,36,92,54,6,4,40,lg(0,36,0,90,'#ffe6ac','#eca654'));});
 cote('cote1',512,()=>{box(0,0,286,240,lg(0,0,0,240,'#efe2c8','#e2cfab','#c0a47c'));for(let i=0;i<60;i++){g.fillStyle='rgba(120,90,50,.09)';g.beginPath();g.ellipse(ri(0,286),ri(0,240),ri(6,26),ri(4,14),0,0,T);g.fill();}for(const X of[5,98,190,281])box(X-6,0,12,240,'#5a3820',ink(12));box(0,0,286,12,'#5a3820');box(0,112,286,10,'#5a3820',ink(12));planches(0,150,286,74,104,16,1);box(0,150,286,74,'rgba(110,56,28,.5)');pierres(0,286,222,240,12,126);treillis(112,30,64,62,4,4,40,lg(0,30,0,92,'#ffe6ac','#eca654'));});
 cote('mur_int',1024,()=>{planches(0,0,286,240,170,11,1);box(0,0,286,240,'rgba(214,150,84,.42)');box(0,0,286,240,lg(0,0,0,240,'rgba(70,30,16,.42)','rgba(120,60,24,0)','rgba(90,40,16,.12)'));box(0,176,286,64,'rgba(110,54,26,.72)');box(0,168,286,10,lg(0,168,0,178,'#c48a4a','#6d4527'),ink(14));for(let i=0;i<5;i++)trait([[i*60,178],[i*60,240]],2,'rgba(40,18,8,.6)');for(const X of[5,281])box(X-7,0,14,240,'#6d4527',ink(12));treillis(70,34,146,104,6,5,60,lg(0,34,0,138,'#fff2cc','#ffd694','#f2aa5e'));box(62,26,162,9,'#6d4527',ink(14));box(62,138,162,10,'#6d4527',ink(14));});
 cote('mur_int2',1536,()=>{box(0,0,286,240,lg(0,0,0,240,'#f3e6cc','#ead6b0','#d8bb8a'));for(let i=0;i<30;i++){g.fillStyle=pick(['rgba(240,150,170,.4)','rgba(250,200,210,.45)']);g.beginPath();g.ellipse(ri(20,266),ri(20,150),ri(3,6),ri(2,4),ri(0,3),0,T);g.fill();}brosse(courbe(-6,30,90,60,170,20,14),7,2,'#7a5238');box(0,176,286,64,'#a86c3c');for(let i=0;i<8;i++)trait([[i*38,178],[i*38,240]],2,'rgba(60,28,12,.55)');box(0,168,286,10,'#7a4a28',ink(14));for(const X of[5,281])box(X-7,0,14,240,'#7a4a28',ink(12));});
 cel('toit0',0,688,512,512,2,0,0,()=>tuiles(256,256,'#3f4f78','#6f84b4','#2c3858'));cel('toit1',512,688,512,512,2,0,0,()=>tuiles(256,256,'#8a4234','#c06a50','#602a22'));cel('toit2',1024,688,512,512,2,0,0,()=>tuiles(256,256,'#2f6a62','#58a096','#1f4a46'));
 cel('sol_bois',1536,688,512,512,2,0,0,()=>{planches(0,0,256,256,176,8,0);box(0,0,256,256,'rgba(206,132,66,.42)');});
 cel('tatami',0,1208,512,512,2,0,0,()=>{for(const [X,Y,W,H,v] of[[0,0,256,128,0],[0,128,256,128,1]]){box(X,Y,W,H,v?'#c9c084':'#d3c98e');for(let i=0;i<64;i++)trait([[X,Y+i*2],[X+W,Y+i*2]],.6,'rgba(110,100,50,.35)');box(X,Y,W,8,'#2f6a44');box(X,Y+H-8,W,8,'#2f6a44');}});
 cel('pierre',512,1208,512,512,2,0,0,()=>{box(0,0,256,256,ink(96));pierres(0,256,0,256,32,156);});
 cel('rouge',1024,1208,256,256,1,0,0,()=>{planches(0,0,256,256,150,6,0);box(0,0,256,256,'rgba(206,40,40,.72)');});
 cel('bois',1280,1208,256,256,1,0,0,()=>{planches(0,0,256,256,110,6,0);box(0,0,256,256,'rgba(140,80,40,.5)');});
 cel('tissu',1024,1464,256,256,1,0,0,()=>{box(0,0,256,256,'#b8283a');for(let i=0;i<9;i++)for(let j=0;j<9;j++){g.strokeStyle='rgba(255,214,130,.5)';g.lineWidth=2;g.beginPath();g.arc(i*32+(j%2)*16,j*30,9,0,T);g.stroke();}box(0,0,256,14,'#ffd97a');box(0,242,256,14,'#ffd97a');});
 cel('blanc',1280,1464,64,64,1,0,0,()=>box(0,0,64,64,'#fff'),16);
 cel('bois2',1536,1208,512,256,1,0,0,()=>{planches(0,0,512,256,150,10,1);box(0,0,512,256,'rgba(176,104,52,.45)');});
 cel('futon',1536,1464,512,256,1,0,0,()=>{box(0,0,512,256,'#3f68c8');for(let i=0;i<14;i++)for(let j=0;j<8;j++){g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3;g.beginPath();g.arc(i*40+(j%2)*20,j*34+10,14,PI,0);g.stroke();}box(0,0,120,256,'#fff8ec');trait([[120,0],[120,256]],6,'#28407c');});
 ENS.forEach(([n,k],i)=>cel('e_'+n,(i%8)*256,1728+Math.floor(i/8)*128,256,120,1,0,0,()=>{box(0,0,256,120,lg(0,0,0,120,'#6d4022','#3a2010'));for(let q=0;q<5;q++)trait([[0,q*26+8],[256,q*26+5]],1.2,'rgba(20,8,4,.5)');g.strokeStyle='#e0b04e';g.lineWidth=6;g.strokeRect(8,8,240,104);[...k].forEach((q,j)=>kanjiP(q,128+(j-(k.length-1)/2)*96,63,82,'#ffe29a'));}));
 return c;}
/* arbres, lanternes, bannières, étals : fond transparent */
function planche_objets(){const [c,x]=atlas(2048,2048);g=x;const ROSE=['#f0a4c0','#e07fa6','#ffd0e0','#c86490','#fff0f5'],BL=['#ffe4ec','#ffc4d6','#fff8fa','#f2a0bc'];
 cel('cerisier0',0,0,680,680,1.62,-210,-400,()=>cerisier(0,18,1.28,64,1,30,ROSE));
 cel('cerisier1',684,0,680,680,1.62,-210,-400,()=>{graine=77;cerisier(20,18,1.2,58,1,30,BL);});
 cel('pin',1368,0,400,680,2.1,-95,-306,()=>{pin(0,16,1.35,104);g.save();g.globalCompositeOperation='source-atop';g.fillStyle='rgba(38,120,64,.5)';g.fillRect(-95,-306,190,250);g.fillStyle='rgba(120,70,36,.4)';g.fillRect(-95,-56,190,90);g.restore();});
 cel('bambou',1772,0,272,680,1.5,-90,-440,()=>{for(const X of[-44,-16,14,46]){const h=ri(330,420);for(let y=0;y<h;y+=44){box(X-6,-y-44+12,12,42,lg(X-6,0,X+6,0,'#3f7a3a','#9ad06a','#2f5a2c'),ink(20,.7));}for(let i=0;i<9;i++)feuille(X,-h*.3-i*h*.075,ri(34,62),i%2?ri(-.5,.4):PI+ri(-.4,.5),ri(6,10),pick(['#4f9a44','#7fc05a','#2f6a34']));}});
 const F1=['#fff3cf','#ff8a5a','#c8283a','#ff9a5a'],F2=['#fffbe8','#ffd27a','#e8902c','#ffd08a'];
 const lamp=(n,px,c)=>cel(n,px,688,136,208,3,-22.6,-42,()=>{const l0=lueur;chochinN(0,0,1,c);});
 lamp('lanterne0',0,F1);lamp('lanterne1',140,F2);
 cel('toro',280,688,200,336,2.4,-41,-132,()=>{toroN();});
 [['ban0',['#1c4a86','#3f7ed0','#14305c'],'心'],['ban1',['#7a1a22','#d0343f','#4e0e14'],'祭'],['ban2',['#1f6a48','#4aa874','#144430'],'茶'],['ban3',['#7a5a14','#e0b040','#4e380a'],'福']].forEach(([n,c1,k],i)=>cel(n,484+i*140,688,136,420,2,-34,-4,()=>{box(-31,0,62,5,'#5a3820',ink(12));P([[-27,5],[27,5],[27,192],[0,206],[-27,192]],lg(-27,0,27,0,...c1));trait([[-27,5],[-27,192],[0,206],[27,192],[27,5]],3,'#ffe6a0');g.fillStyle='#fffaf0';g.beginPath();g.arc(0,44,20,0,T);g.fill();kanjiP(k,0,45,28,'#1c1614');for(let j=0;j<4;j++){g.strokeStyle='rgba(255,250,238,.7)';g.lineWidth=2.4;g.beginPath();g.arc(0,92+j*26,10,PI,0);g.stroke();}}));
 cel('tonneaux',1048,688,250,250,2,-62,-118,()=>{for(const [X,Y] of[[-32,0],[30,0],[-1,-52]]){g.fillStyle=lg(X-28,0,X+28,0,'#8a5a30','#e0b070','#6a4020');g.beginPath();g.moveTo(X-25,Y);g.quadraticCurveTo(X-34,Y-27,X-25,Y-52);g.lineTo(X+25,Y-52);g.quadraticCurveTo(X+34,Y-27,X+25,Y);g.fill();g.strokeStyle=ink(18);g.lineWidth=2.4;g.stroke();for(const q of[-12,-42])trait([[X-28,Y+q],[X+28,Y+q]],3.4,'#c8b070');g.fillStyle='#fffaf0';g.beginPath();g.arc(X,Y-27,12,0,T);g.fill();kanjiP('酒',X,Y-26,17,'#a81c24');}});
 cel('caisses',1302,688,250,250,2,-62,-118,()=>{for(const [X,Y,c1] of[[-31,0,'#d62c3c'],[31,0,'#f0a030'],[0,-46,'#7fb54a']]){for(let i=0;i<9;i++){g.fillStyle=c1;g.beginPath();g.arc(X-24+(i%5)*12,Y-42-(i>4?8:0),8,0,T);g.fill();g.strokeStyle=ink(18);g.lineWidth=1.6;g.stroke();}planches(X-29,Y-38,58,38,150,4,0);box(X-29,Y-38,58,38,'rgba(180,110,50,.35)');g.strokeStyle=ink(18);g.lineWidth=2.4;g.strokeRect(X-29,Y-38,58,38);}});
 cel('ombrelle',1556,688,340,300,1.6,-106,-180,()=>{trait([[0,0],[0,-150]],7,ink(18));trait([[0,0],[0,-150]],4,'#a86c34');P([[-100,-104],[-52,-150],[0,-172],[52,-150],[100,-104],[66,-112],[33,-104],[0,-112],[-33,-104],[-66,-112]],lg(-100,0,100,0,'#a81c24','#ee4a54','#8a141c'));for(const X of[-66,-33,0,33,66])trait([[0,-172],[X*1.1,-110]],2,'rgba(255,240,220,.7)');P([[-100,-104],[-52,-150],[0,-172],[52,-150],[100,-104],[66,-112],[33,-104],[0,-112],[-33,-104],[-66,-112]]);g.strokeStyle=ink(18);g.lineWidth=2.6;g.stroke();});
 cel('buisson',1048,944,250,160,1.7,-73,-90,()=>{for(let i=0;i<260;i++){const a=ri(PI,T),r=Math.sqrt(R());g.fillStyle=pick(['#2f6a34','#4f9a44','#7fc05a','#255a2c']);g.beginPath();g.ellipse(Math.cos(a)*66*r,Math.sin(a)*78*r,ri(5,10),ri(3,6),ri(0,3),0,T);g.fill();}for(let i=0;i<14;i++){g.fillStyle='#ff9ab8';g.beginPath();g.arc(ri(-50,50),ri(-62,-8),3.6,0,T);g.fill();}});
 cel('fleurs',1302,944,250,120,1.7,-73,-68,()=>{for(let i=0;i<26;i++){const X=ri(-64,64),h=ri(20,56);trait([[X,0],[X+ri(-4,4),-h]],2.4,'#4f9a44');feuille(X,-h*.4,14,ri(-2.6,-.4),4,'#5fae50');const c1=pick(['#ffd35a','#ff8ab0','#fff6fa','#a07ae0','#ff7a4c']);for(let j=0;j<5;j++){g.fillStyle=c1;g.beginPath();g.arc(X+Math.cos(j*T/5)*4.4,-h+Math.sin(j*T/5)*4.4,3.6,0,T);g.fill();}g.fillStyle='#fff0a0';g.beginPath();g.arc(X,-h,2.6,0,T);g.fill();}});
 [0,1,2].forEach(k=>cel('etal'+k,k*580,1130,572,470,1.68,-170,-276,()=>{R=rnd(900+k*77);graine=k+40;etalBase(k);}));
 cel('carpes',1744,1130,300,470,1.5,-20,-308,()=>{trait([[0,0],[0,-300]],8,ink(18));trait([[0,0],[0,-300]],5,'#c8d0d8');[['#2c3a5a','#5f7ab0'],['#c8283a','#ff6a6a'],['#2f7a9a','#6ac0e0']].forEach(([a,b],i)=>{const Y=-276+i*66;P([[4,Y-20],[60,Y-26],[120,Y-14],[172,Y-30],[158,Y],[172,Y+28],[120,Y+14],[60,Y+26],[4,Y+20]],lg(0,Y-26,0,Y+26,b,a));P([[4,Y-20],[60,Y-26],[120,Y-14],[172,Y-30],[158,Y],[172,Y+28],[120,Y+14],[60,Y+26],[4,Y+20]]);g.strokeStyle=ink(18);g.lineWidth=2.6;g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(28,Y-6,10,0,T);g.fill();g.fillStyle=ink(18);g.beginPath();g.arc(29,Y-6,5,0,T);g.fill();for(let j=0;j<3;j++)for(const q of[-9,9]){g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=2.4;g.beginPath();g.arc(60+j*24,Y+q,9,PI*.5,PI*1.5);g.stroke();}});});
 cel('torii',0,1610,560,430,2.1,-133,-196,()=>{const l=lueur;torii(0,6,1.28,['#8c1c18','#e8442f','#66120e'],{corde:1});});
 cel('pagode',564,1610,300,430,1.24,-121,-338,()=>{pagode(0,6,1.7,92,1);});
 cel('halo',1868,1610,176,176,1,-88,-88,()=>{g.fillStyle=rg(0,0,86,'rgba(255,255,255,1)','rgba(255,255,255,.34)','rgba(255,255,255,0)');g.fillRect(-88,-88,176,176);});
 cel('ombre',1868,1790,176,176,1,-88,-88,()=>{g.fillStyle=rg(0,0,84,'rgba(0,0,0,1)','rgba(0,0,0,.7)','rgba(0,0,0,0)');g.fillRect(-88,-88,176,176);});
 cel('panneau',868,1610,240,300,1.8,-66,-160,()=>{box(-6,-150,12,150,'#7a4a26',ink(14));for(const [Y,s,k] of[[-136,1,'店'],[-94,-1,'道']]){P([[-52*s,Y],[44*s,Y],[60*s,Y+16],[44*s,Y+32],[-52*s,Y+32]],lg(0,Y,0,Y+32,'#d8a864','#a8703a'));P([[-52*s,Y],[44*s,Y],[60*s,Y+16],[44*s,Y+32],[-52*s,Y+32]]);g.strokeStyle=ink(18);g.lineWidth=3;g.stroke();kanjiP(k,0,Y+17,25,ink(26));}});
 cel('banc',1112,1610,340,150,1.6,-106,-86,()=>{etal4();});
 return c;}
function chochinN(x,y,z,c){trait([[x,y-40*z],[x,y-24*z]],2.4,ink(30));g.fillStyle=rg(x-3*z,y+2*z,24*z,c[0],c[1],c[2]);g.beginPath();g.ellipse(x,y,17*z,22*z,0,0,T);g.fill();for(let i=-5;i<=5;i++){g.save();g.beginPath();g.ellipse(x,y,17*z,22*z,0,0,T);g.clip();g.strokeStyle='rgba(60,12,6,.4)';g.lineWidth=1;g.beginPath();g.ellipse(x,y+i*4*z,17.4*z,2.6*z,0,0,PI);g.stroke();g.restore();}g.strokeStyle=ink(18);g.lineWidth=1.8;g.beginPath();g.ellipse(x,y,17*z,22*z,0,0,T);g.stroke();for(const s of[-1,1])box(x-8.5*z,y+s*21.4*z-2.6*z,17*z,5.2*z,ink(34),ink(10));}
function toroN(){const l=[[44,9,9],[34,7,16],[15,44,60],[32,8,68],[27,25,93]];l.forEach(([w,h,Y])=>box(-w/2,-Y,w,h,lg(-w/2,0,w/2,0,ink(178),ink(150),ink(110)),ink(30,.8)));box(-7.5,-89,15,17,'#ffe2a0',ink(40));P([[-36,-91],[-28,-99],[-9,-112],[9,-112],[28,-99],[36,-91]],lg(0,-112,0,-91,ink(176),ink(120)));P([[-36,-91],[-28,-99],[-9,-112],[9,-112],[28,-99],[36,-91]]);g.strokeStyle=ink(30);g.lineWidth=1.8;g.stroke();P([[-5,-112],[0,-126],[5,-112]],ink(150));}
function etal4(){box(-100,-44,200,14,lg(0,-44,0,-30,'#d8343f','#8e1a28'),ink(10));for(const s of[-80,80]){box(s-6,-30,12,30,'#5a3820',ink(10));}}

/* sols et ciel de jour */
function sol3(){const [c,x]=atlas(1024,1024);g=x;R=rnd(551);graine=5;g.scale(2,2);box(0,0,512,512,ink(120));for(let j=0;j<8;j++){let X=-(j%2)*40;while(X<512){const w=[64,88,72,96][Math.floor(R()*4)],k=ri(-12,12);if(X+w>512-30&&X+w<512+30);const X1=X+w;P([[X+2.5,j*64+3],[X1-2.5,j*64+3],[X1-2,j*64+61],[X+2,j*64+61]],lg(X,j*64,X1,j*64+64,ink(178+k),ink(160+k),ink(146+k)));trait([[X+5,j*64+5],[X1-6,j*64+5]],1.6,'rgba(255,255,255,.35)');for(let i=0;i<5;i++){g.fillStyle='rgba(70,60,60,.06)';g.beginPath();g.ellipse(X+ri(6,w-6),j*64+ri(8,56),ri(4,16),ri(3,9),0,0,T);g.fill();}X=X1;}}return c;}
function herbe3(){const [c,x]=atlas(512,512);g=x;R=rnd(77);box(0,0,512,512,'#5d8a48');for(let i=0;i<2600;i++){const X=ri(0,512),Y=ri(0,512);g.strokeStyle=pick(['#4a7a3a','#6fa254','#7fb562','#3f6a34']);g.lineWidth=2;for(const dx of[0,-512,512])for(const dy of[0,-512,512])if(X+dx>-12&&X+dx<524&&Y+dy>-14&&Y+dy<526){g.beginPath();g.moveTo(X+dx,Y+dy);g.lineTo(X+dx+(i%7)-3,Y+dy-9);g.stroke();}}return c;}
function cielJour(){const q=toile(true),m=toile();g=m[1];graine=3;R=rnd(9091);montagne(1500,340,1150,290,170,1);crete(318,70,130,1,190);g.globalCompositeOperation='source-atop';g.fillStyle=lg(0,40,0,340,'rgba(96,150,214,.42)','rgba(84,158,112,.55)');g.fillRect(0,TOP,TW,BOT-TOP);
 g=q[1];R=rnd(911);ciel('#3f8fdc','#6fb8ee','#a8d8f6','#e8f4f4','#fdf4dc');nuages(10,-30,170,253,.85,1);g.setTransform(1,0,0,1,0,0);g.drawImage(m[0],0,0);return q[0];}
