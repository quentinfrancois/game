/* Petit samouraï : moteur du jeu */
var Jeu=(function(){
"use strict";
var FL=330,CE=24,TOP=-70,BOT=530,TW=2400,T=2*Math.PI,K=Persos.k,M=K.M,line=K.line,fill=K.fill,shape=K.shape,oval=K.oval,PAPER=K.PAPER,INK=K.INK,BU=__BULLES__;
var KF="'Yuji Boku','Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP',serif",SERRE="Texte,'Hiragino Mincho ProN',Georgia,serif",ROUGE="#d0293a",OR="#e3b341";
var pD=new Path2D(BU.dice),pK=new Path2D(BU.kill);
function R4(x,y,w,h){return M(x,y).L(x+w,y).L(x+w,y+h).L(x,y+h);}
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function pris(a){return a[Math.floor(Math.random()*a.length)];}
/*FX*/
/* ---------- décors peints : 4 plans, teinte selon le chapitre ---------- */
var D={l:-1,c:-1,im:{},ok:0},PL=["loin","moyen","proche","devant"],SOMBRE=[1,6,7,8,9];
function decor(l,c){if(D.l===l&&D.c===c)return;PL.forEach(function(p){var q=D.im[p];if(q&&q.getContext)q.width=q.height=1;});D={l:l,c:c,im:{},ok:0};var d=D;PL.forEach(function(p){var i=new Image();i.onload=function(){if(D!==d)return;d.im[p]=teinte(i,l,c,p);d.ok++;};i.onerror=function(){d.ok++;};i.src="img/"+l+"-"+p+".webp?v=5";});}
function teinte(i,l,c,p){try{var k=document.createElement("canvas"),R=S.fin||1;k.width=Math.round(i.width*R);k.height=Math.round(i.height*R);var g=k.getContext("2d"),s=SOMBRE.indexOf(l)>=0;g.scale(R,R);g.drawImage(i,0,0);if(!c)return k;g.globalCompositeOperation="source-atop";function t(o,f){g.globalCompositeOperation=o;g.fillStyle=f;g.fillRect(0,0,k.width,k.height);}
    if(c===1){t("multiply",s?"#b9c4d2":p==="loin"?"#7e8896":"#98a1ad");}
    else{t("saturation","hsla(0,0%,50%,.72)");t("multiply",s?"#c3aaa8":p==="loin"?"#75686c":"#8d8285");if(p==="loin"&&[1,2,6,7,8,9].indexOf(l)<0){g.globalCompositeOperation="source-over";[700,2300].forEach(function(x){var q=g.createRadialGradient(x*1.5,240,20,x*1.5,240,620);q.addColorStop(0,"rgba(230,40,34,.75)");q.addColorStop(.17,"rgba(214,34,34,.7)");q.addColorStop(.175,"rgba(214,40,36,.26)");q.addColorStop(1,"rgba(190,30,30,0)");g.fillStyle=q;g.fillRect(0,0,k.width,k.height);});}}
    g.globalCompositeOperation="destination-in";g.drawImage(i,0,0);return k;}catch(e){return i;}}

/* ---------- les adversaires ---------- */
var TY={
 A:{nom:"agent",hp:6,v:2.3,arme:34,repos:58,garde:.12,comb:.1,por:122,pts:100,voix:"ennemi",look:{tete:"sbire",corps:"tunique",jambe:"bande",jupe:"tissu",bras:"bandes",c:"#8e1a28"}},
 R:{nom:"rônin",hp:8,v:2.6,arme:29,repos:50,garde:.38,comb:.35,por:132,pts:150,voix:"ennemi",look:{tete:"kasa",corps:"tunique",jambe:"large",jupe:"tissu",bras:"bandes",echarpe:1,ofuda:1,arme:"long",c:"#3d6b8c"}},
 K:{nom:"kunoichi",hp:6,v:3.7,arme:21,repos:38,garde:.18,comb:.45,por:126,pts:180,jet:.4,recul:.5,voix:"kunoichi",look:{tete:"renard",corps:"tunique",jambe:"bande",jupe:"tissu",bras:"bandes",c:"#c2347f",lueur:"#ff7ab8"}},
 L:{nom:"lancier",hp:9,v:2.3,arme:33,repos:54,garde:.25,comb:.15,por:182,pts:200,danger:.42,voix:"ennemi",look:{tete:"jingasa",corps:"do",jambe:"armure",jupe:"plaques",epaule:"sode",arme:"lance",c:"#c98a2c"}},
 T:{nom:"archer",hp:5,v:2.7,arme:40,repos:66,garde:0,comb:0,por:0,pts:180,arc:1,voix:"ennemi",look:{tete:"tengu",corps:"tunique",jambe:"large",epaule:"plumes",bras:"bandes",arme:"arc",c:"#4c7a4a"}},
 O:{nom:"ombre",hp:7,v:3.4,arme:19,repos:36,garde:.2,comb:.4,por:128,pts:250,fume:.35,jet:.2,voix:"ennemi",look:{tete:"ombre",corps:"robe",jambe:"bande",bras:"bandes",arme:"griffes",c:"#6a4a8c"}},
 C:{nom:"colosse",hp:20,v:1.8,arme:42,repos:62,garde:0,comb:.2,por:158,pts:350,danger:.35,deg:2,dur:1,sz:1.22,voix:"boss",look:{tete:"oni",corps:"torse",jambe:"large",jupe:"tissu",epaule:"pics",arme:"masse",w:1.5,c:"#8a3a2c"}},
 E:{nom:"élite",hp:14,v:3.1,arme:23,repos:32,garde:.6,comb:.6,por:132,pts:400,riposte:.7,danger:.12,voix:"ennemi",look:{tete:"kabuto",corps:"do",jambe:"armure",jupe:"plaques",epaule:"sode",fanion:1,arme:"long",c:"#d0293a",lueur:"#ff4632"}}};
var NOM1=["Kuro","Raiden","Goro","Yami","Tetsu","Ryuma","Jin","Hebi","Kage","Akuma","Danzo","Shiro","Tora","Maru","Zenko","Gensai"],NOM2=["le Balafré","l’Ogre","la Foudre","le Colosse","l’Ombre","Poing de Fer","le Dragon","le Muet","le Serpent","sans Visage","le Démon","le Traître","le Fantôme","le Tigre","l’Enragé","le Rusé"];
var TETES=["kasa","kabuto","oni","crane","tengu","renard","jingasa","ombre"],COUPS=["charge","saut","lames","fumee","toupie"],CNOM={charge:"突進！",saut:"天落！",lames:"手裏剣！",fumee:"煙！",toupie:"旋風！",sbires:"集え！"};
function faireBoss(n){var fin=n%10===0,sh=n===30,c=COUPS.slice().sort(function(){return Math.random()-.5;}),l={boss:1,tete:sh?"kabuto":pris(TETES),w:1.1+Math.random()*.3,cape:sh||Math.random()<.75?1:0,deux:sh||Math.random()<.35?1:0,c:pris(["#d0293a","#8e1a28","#c98a2c","#5b4a86","#3d6b8c"]),capc:pris(["#8e2434","#4a4552","#6a2a34"])},a=sh||l.tete==="kabuto"||Math.random()<.5;
  if(l.tete==="oni"&&Math.random()<.7){l.corps="torse";l.jambe="large";l.jupe="tissu";l.epaule="pics";}else if(a){l.corps="do";l.jambe="armure";l.jupe="plaques";l.epaule=sh?"sode":pris(["sode","pics"]);}else{l.corps="tunique";l.jambe="large";l.jupe="tissu";l.epaule=l.tete==="tengu"?"plumes":pris(["pics","plumes",""]);l.bras="bandes";}
  l.arme=sh?"long":!l.deux&&(l.corps==="torse"||Math.random()<.3)?"masse":"long";l.lueur=l.tete==="tengu"?"#ffb02e":"#ff4632";if(sh){l.c=ROUGE;l.capc="#8e2434";l.or=1;l.grand=1;l.w=1.15;}
  return {look:l,coups:c,nom:sh?"Le Shogun des Ombres":pris(NOM1)+", "+pris(NOM2),hp:Math.round((38+n*7.6)*(fin?1.18:1)),sz:fin?1.36:1.2+Math.random()*.08};}
var AC2={coeur:0,lame:0,garde:0,vie:0,prise:0};

/* ---------- état ---------- */
/* à plusieurs : H = les héros, moi = le mien, NET : 0 seul, 1 je crée la partie, 2 je la rejoins ; EV = petits événements à envoyer */
var H=[],moi=0,NET=0,EV=[],NID=1;
var PERSO=[{nom:"Akira",arme:"Sabres",v:5.7,c:0,txt:"Deux katanas, rapide et équilibré",col:"#d0293a"},{nom:"Kaito",arme:"Bâton",v:5.8,c:0,txt:"Frappe de loin et tout autour de lui",col:"#2f6fb0"},{nom:"Hana",arme:"Shuriken",v:6.1,c:-1,txt:"Lance ses étoiles à distance, moins de cœurs",col:"#7a4bb0"},{nom:"Goro",arme:"Marteau",v:4.9,c:2,txt:"Lent mais très fort, brise les gardes",col:"#c98a2c"}],JOU=[{perso:0,ach:AC2,nom:""}];
var PROF=104,PEN=.42,PMAX=94,OFF=0; // profondeur pr : 0 au fond, 94 devant ; OFF : décalage de profondeur des effets en cours
function ec(a,b){return Math.abs((a.pr||0)-(b.pr||0));}
function versP(e,p,v){p=clamp(p,4,PMAX);var d=p-e.pr;e.pr+=clamp(d,-v,v);return Math.abs(p-e.pr);}
/* changer de ligne sans traverser une herse fermée (elles sont en biais) */
function ligne(a,np){np=clamp(np,4,PMAX);for(var i=0;i<L.herses.length;i++){var c=L.herses[i];if(c.o>=.85)continue;var g0=c.x-a.pr*PEN,g1=c.x-np*PEN;if(a.x<=g0&&a.x>g1-22)a.x=g1-22;else if(a.x>g0&&a.x<g1+26)a.x=g1+26;}a.pr=np;}
function tous(f){var s=h,i,x;for(i=0;i<H.length;i++){h=H[i];if(h.st!=="mort"){x=f(h);}}h=s;return x;}
function debout(){return H.filter(function(a){return a.st!=="mort";});}
function proche(x,vu){var m=1e9,c=null;H.forEach(function(a){if(a.st==="mort")return;var d=Math.abs(a.x-x)+(vu&&(a.flip<0||a.st==="monte")?900:0);if(d<m){m=d;c=a;}});return c||H[moi];}
function pres(x,d){return H.some(function(a){return Math.abs(a.x-x)<d;});}
function P(q){q.y+=OFF;q.f=FL-3+OFF;par.push(q);if(NET===1)EV.push(["p",q]);}
function bulle(b){bub.push(b);if(NET===1)EV.push(["b",b.k,b.who===bs?-1:H.indexOf(b.who),b.ox,b.oy,b.l,b.s||0]);}
var S={n:1,pts:0,vies:3,ach:AC2,info:Niveaux.info(1)},L=null,h=null,foes=[],bs=null,par=[],kan=[],bub=[],tirs=[],ondes=[],obj=[],cam=0,sec=0,tk=0,duree=0,phase="",ph=0,ralenti=0,stop=0,I={g:0,d:0,garde:0},E={},amb=[],evt=function(){},combo=0,comboT=0,serie=0,sansCoup=0,stat={},sortie=0,arene=null,calme=0,bossPret=0,autel=null,flash=0;
function px(x){return clamp((x-cam-vw/2)/(vw*.6),-1,1);}
function son(n,x,o){if(NET===1){if(x==null&&H.length>1)x=h?h.x:null;EV.push(["s",n,x==null?null:Math.round(x),o||0]);}son0(n,x,o);}
function son0(n,x,o){o=Object.assign({},o||{});if(x!=null&&H[moi]){o.p=px(x);var d=Math.abs(x-H[moi].x);if(H.length>1&&d>420)o.v=(o.v==null?1:o.v)*Math.max(.1,1-(d-420)/700);}Son.joue(n,o);}
function kj(s,x,y,z,c){if(NET===1)EV.push(["k",s,Math.round(x),Math.round(y+OFF),z||42,c||0]);y+=OFF;kan.push({s:s,x:x,y:y,z:z||42,a:0,l:44,r:-.1+Math.random()*.1,c:c});}
function dit(s,x,y,c){if(NET===1)EV.push(["d",s,Math.round(x),Math.round(y+OFF),c||0]);y+=OFF;kan.push({t:s,x:x,y:y,z:21,a:0,l:48,r:0,c:c});}
function eclat(x,y,n,v,c){if(NET===1)EV.push(["e",Math.round(x),Math.round(y),n,v||6,c||0,Math.round(OFF)]);y+=OFF;par.push({x:x,y:y,vx:0,vy:0,l:9,m:9,k:2,r:n*1.3+10,s:Math.random()*99,c:c});for(var i=0;i<n;i++){var a=Math.random()*T,q=(v||6)*(.3+Math.random());par.push({x:x,y:y,vx:Math.cos(a)*q,vy:Math.sin(a)*q-1.5,l:12+Math.random()*14,k:0,c:c});}}
function encre(x,y,d,n){if(NET===1)EV.push(["i",Math.round(x),Math.round(y),d,n,Math.round(OFF)]);y+=OFF;for(var i=0;i<n;i++){var a=(Math.random()-.5)*1.5,q=3+Math.random()*8;par.push({x:x,y:y,vx:Math.cos(a)*q*d,vy:Math.sin(a)*q-2,l:16+Math.random()*16,k:5,f:FL-3+OFF,r:1.5+Math.random()*3.6});}}
function fumee(x,y,n,z){if(NET===1)EV.push(["f",Math.round(x),Math.round(y),n,z||1,Math.round(OFF)]);y+=OFF;for(var i=0;i<n;i++){var a=Math.random()*T,q=Math.sqrt(Math.random());par.push({x:x+Math.cos(a)*34*q,y:y+Math.sin(a)*62*q*(z||1),vx:Math.cos(a)*1.6,vy:Math.sin(a)*1.1-.6,l:28+Math.random()*16,m:46,k:1,r:13+Math.random()*13,s:i*7});}}
function points(p,x,y,s){var m=1+Math.min(4,Math.floor(serie/3));p=Math.round(p*m);S.pts+=p;stat.pts+=p;if(x!=null)dit((s?s+" ":"")+"+"+p,x,y,OR);}
function lache_obj(k,x,y,vx){obj.push({id:NID++,pr:clamp(OFF+(Math.random()-.5)*26,6,PMAX),k:k,x:x,y:y,vx:vx==null?(Math.random()-.5)*5:vx,vy:-4-Math.random()*3.4,t:0,libre:1});}

function mechant(t,x,dir,a,b){var y=TY[t],e=Persos.mk("agent",x,FL,dir),n=S.n,f=(1.06+(n-1)*.052)*(1+.42*(JOU.length-1));e.T=y;e.ty=t;e.id=NID++;e.a=a;e.b=b;e.za=a-40;e.zb=b+50;e.hp=e.max=Math.round(y.hp*f);e.st="patrouille";e.k=0;e.cool=20+Math.random()*30;e.look=Object.assign({},y.look);if(t==="A"&&S.info.c>0)e.look.c=S.info.c>1?"#5b2430":"#3f5f78";e.perdu=0;e.sz=y.sz||1;e.inv=0;e.enc=0;e.blk=0;e.red=0;e.x0=x;e.d0x=dir;e.pr=e.off=e.plan=[14,78,46,26,64][e.id%5]+Math.random()*8;e.cote=e.id%2?1:-1;e.ap=0;return e;}
function charge(n){if(!NET){JOU=[{perso:S.perso||0,ach:S.ach,nom:""}];moi=0;}S.pts0=S.pts;H=[];eclairs=[];JOU.forEach(function(j){j.tues=0;});S.n=n;S.info=Niveaux.info(n);S.vies=2+JOU.length+JOU.reduce(function(m,j){return Math.max(m,j.ach.vie||0);},0);stat={pts:0,tues:0,parades:0,surprises:0,touche:0,pieces:0};duree=0;decor(S.info.l,S.info.c);musique(S.info.zik);Son.pret("boss");autel=null;reprend(true);phase="intro";ph=0;}
function reprend(neuf){ // début de niveau, ou retour au dernier autel
  if(neuf){L=Niveaux.faire(S.n);foes=NET===2?[]:L.foes.map(function(q){return mechant(q.t,q.x,q.dir,q.a,q.b);});garnir();obj=L.pieces.map(function(p,i){return {id:i,pr:[22,48,74][Math.floor(i/3)%3],k:p[2]||"piece",x:p[0],y:p[1],vx:0,vy:0,t:Math.random()*60|0};});bossPret=0;}
  else{foes=foes.filter(function(e){return e.st!=="mort"&&e.ar==null&&!e.sbire;});foes.forEach(function(e){e.x=e.x0;e.dir=e.d0x;e.hp=e.max;e.st="patrouille";e.k=0;e.y=FL;e.alpha=1;e.rate=1;e.p=null;e.p=Persos.mk("agent",0,0,1).p;});L.arenes.forEach(function(a){if(a.st!==2){a.st=0;a.vg=0;L.herses[a.h[0]].o=1;L.herses[a.h[1]].o=1;}});L.stal.forEach(function(s){s.st=0;s.k=0;});L.masques.forEach(function(m){if(m.hp>0)m.hp=3;});L.herses[L.herses.length-1].o=1;bossPret=0;phase="jeu";ph=0;}
  var x=autel?autel.x:300,avant=H;H=JOU.map(function(q,i){var a=heros(q,x-i*46,neuf);a.num=i;if(avant[i]){a.I=avant[i].I;}return a;});moi=Math.min(moi,H.length-1);h=H[moi];
  bs=null;par=[];kan=[];bub=[];tirs=[];ondes=[];cam=h.x-300;sec=0;tk=0;sortie=0;ralenti=0;stop=0;arene=null;combo=0;serie=0;calme=0;amb=[];}
/* répartit le décor du niveau en profondeur */
function garnir(){L.crates=L.crates.reduce(function(l,c){l.push([c[0],c[1],c[2],22],[c[0]-14,c[1],Math.round(c[2]*.86),72]);return l;},[]);L.jarres.forEach(function(j,i){j.pr=[20,50,80][i%3];});L.lames.forEach(function(l,i){l.pr=[28,68][i%2];});L.jets.forEach(function(l,i){l.pr=[24,72,48][i%3];});L.stal.forEach(function(l,i){l.pr=[30,70,50][i%3];});L.masques.forEach(function(m){m.pr=48;});}
function heros(q,x,neuf){var a=Persos.mk("ninja",x,FL,1),k=q.ach||{},p=PERSO[q.perso||0];a.perso=q.perso||0;a.sz=a.perso===3?1.1:a.perso===2?.97:1;a.ach=k;a.nom=q.nom||"";a.I={g:0,d:0,garde:0};a.E={};a.floor=null;a.max=6+p.c+(k.coeur||0);a.hp=a.max;a.st="sol";a.sol=1;a.sauts=0;a.inv=neuf?0:80;a.att=null;a.suite=0;a.prise=0;a.sur=x;a.pm=100+30*(k.garde||0);a.post=a.pm;a.gT=99;a.flip=1;a.flash=0;a.ko=0;a.pouv=null;a.pr=a.off=JOU.length>1?[20,44,68,90][JOU.indexOf(q)%4]:46;return a;}

/* ---------- le samouraï ---------- */
function solEn(x,y,pr){var i,c;if(pr==null)pr=h.pr;for(i=0;i<L.crates.length;i++){c=L.crates[i];if(Math.abs(pr-c[3])<22&&x>c[0]-12&&x<c[0]+c[1]+12&&y<=FL-c[2]+10)return FL-c[2];}for(i=0;i<L.pits.length;i++){c=L.pits[i];if(x+pr*PEN>c[0]+8&&x+pr*PEN<c[1]-8)return 900;}return FL;}
function mur(x0,x1,y,pr){var i,c,hx;if(pr==null)pr=h.pr;for(i=0;i<L.crates.length;i++){c=L.crates[i];if(Math.abs(pr-c[3])<22&&y>FL-c[2]+10){if(x0<=c[0]-20&&x1>c[0]-20)return c[0]-20;if(x0>=c[0]+c[1]+20&&x1<c[0]+c[1]+20)return c[0]+c[1]+20;}}
  for(i=0;i<L.herses.length;i++){c=L.herses[i];hx=c.x-pr*PEN;if(c.o<.85){if(x0<=hx-22&&x1>hx-22)return hx-22;if(x0>=hx+26&&x1<hx+26)return hx+26;}}
  if(x1<60)return 60;if(x1>L.W-60)return L.W-60;return x1;}
function anim(c,a,re){Persos.play(c,a,re);}
/* coups propres à chaque samouraï : durée, début et fin de la zone active, dégâts, portée, vitesse de l'animation */
var TP=[null,{taille1:[22,8,14,2,172,.9],taille2:[22,8,14,2,172,.9],taille3:[34,9,26,2,180,.88]},{jette:[17,99,99,0,0,1.35],jette3:[26,99,99,0,0,.95]},{taille1:[31,14,20,4,136,.65],taille2:[31,14,20,4,136,.65],taille3:[46,20,28,6,158,.65]}];
/* durée, début et fin de la zone active, dégâts, portée */
var TA={taille1:[20,8,12,2,130],taille2:[20,8,12,2,130],taille3:[30,12,17,3,138],poing:[17,5,8,1,94],balayette:[28,8,17,1,112]};
function vise(){var m=250,c=null;foes.concat(bs?[bs]:[]).forEach(function(e){if(e.st==="mort"||e.st==="absent"||e.alpha<.5)return;var d=Math.abs(e.x-h.x)+ec(e,h)*1.3;if(d<m){m=d;c=e;}});return c;}
function attaque(k){var c=k;if(k==="taille"){h.suite=h.suiteT>0?h.suite%3+1:1;c=(h.perso===2?(h.suite===3?"jette3":"jette"):"taille"+h.suite);}var d=(TP[h.perso]&&TP[h.perso][c])||TA[c];h.att={c:c,t:0,d:d,vu:[]};h.dos=k==="poing"||k==="balayette"?1:0;h.rate=1;
  if(I.g&&!I.d)h.dir=-1;else if(I.d&&!I.g)h.dir=1;else{var v=vise();if(v&&Math.abs(v.x-h.x)<170)h.dir=v.x<h.x?-1:1;}
  var vc=vise();h.glis=vc&&ec(vc,h)<52&&(h.perso===2||Math.abs(vc.x-h.x)<200)?clamp(vc.pr-h.pr,-26,26)/8:0;
  anim(h,c==="jette3"?"jette":c,1);h.vx=h.dir*(k==="balayette"?1.4:2);h.suiteT=0;h.gT=99;
  if(k==="taille"){son(h.perso===2?"vent":h.perso===3||h.suite===3?"lourd":h.perso===1?"vent":"taille");if(h.suite===3||Math.random()<.42)son(h.suite===3?"kiai":"cri",null,{v:h.suite===3?.8:.7,d:.03,mini:.35});}else{son("vent",null,{v:.8});if(Math.random()<.5)son("cri",null,{v:.6,mini:.35});}
  foes.concat(bs?[bs]:[]).forEach(function(e){ // l'adversaire peut lever sa garde
    if((e.st!=="chasse"&&e.st!=="repos")||Math.abs(e.x-h.x)>185||ec(e,h)>40||(h.x-e.x)*e.dir<0)return;var g=e.boss?Math.min(.5,.16+S.n*.012):Math.min(.82,e.T.garde*(1+S.n*.025));if(Math.random()<g){e.st="couvre";e.k=0;e.blk=0;e.dg=36+Math.random()*34;anim(e,"couvre",1);e.rate=1;son("garde",e.x);}});}
function joueur(){
  if(h.inv>0)h.inv--;if(h.suiteT>0)h.suiteT--;h.rate=1;h.gT++;var ax=(I.d?1:0)-(I.g?1:0),ay=(I.b?1:0)-(I.h?1:0);if(h.pouv)pouvoirTic();if(ay&&h.st!=="mort"&&h.st!=="salut"&&h.st!=="aie"&&h.st!=="brise"){var np=clamp(h.pr+ay*(h.att?.9:h.st==="garde"?.8:h.sol?2.5:1.7),4,PMAX);if(h.flip<0||solEn(h.x,h.y,np)>=h.y-10)ligne(h,np);}if(h.st!=="garde")h.post=Math.min(h.pm,h.post+.34);
  if(h.st==="mort"){h.vx*=.85;h.x=mur(h.x,h.x+h.vx,h.y);return;}
  if(h.st==="salut"){h.vx=0;h.dos=1;return;}
  if(h.st==="aie"){h.k++;h.vx*=.9;physique();if(h.k>16&&h.sol){h.st="sol";h.dos=0;}return;}
  if(h.st==="brise"){h.k++;h.vx*=.86;physique();if(h.k>50){h.st="sol";h.post=h.pm*.5;}return;}
  if(h.st==="monte"){h.k++;var u=h.k/16;h.y=h.y0+(187-h.y0)*(1-Math.pow(1-u,2));h.x=mur(h.x,h.x+h.vx,h.y);h.vx*=.94;
    if(h.k>=16){h.st="plafond";h.flip=-1;h.y=CE;h.p[15]=0;h.p[16]=1;h.trail=[[],[]];anim(h,"suspendu",1);h.prise=h.pris0=300+90*(h.ach.prise||0);h.vx=0;son("pas_"+S.info.pas,null,{v:1.6});}return;}
  if(h.st==="plafond"){h.prise--;h.vx=ax*3.1;if(ax)h.dir=ax;h.x=mur(h.x,h.x+h.vx,CE+90);anim(h,ax?"rampe":"suspendu");
    if(E.plafond||E.saut||h.prise<=0){tombe();}
    else if(E.taille||E.poing||E.balai){lache();h.st="bond";h.k=0;anim(h,"bond",1);h.y=214;bulle({k:"dice",x:h.x,y:h.y-28,a:0,l:34,who:h,ox:0,oy:-28});h.surprise=1;son("degaine");}
    return;}
  if(h.st==="bond"){h.k++;h.dos=0;h.y+=(236-h.y)*.12;if(h.k>15)plonge();return;}
  if(h.st==="plonge"){ligne(h,h.pr+(h.vpr||0));h.x=mur(h.x,h.x+h.vx,h.y);h.vy=Math.min(15,h.vy+.7);h.y+=h.vy;var s=solEn(h.x,h.y-h.vy);if(h.y>=s&&s<800){h.y=s;h.vy=0;h.sol=1;h.st="recoit";h.k=0;h.vx*=.3;anim(h,"reception",1);sec=Math.max(sec,8);eclat(h.x+h.dir*56,h.y-6,8,5);son("sol",null,{v:.7});frappe(h.surprise?6:4,120,"plonge");h.surprise=0;}else if(h.y>FL+80)chute();return;}
  if(h.st==="recoit"){h.k++;h.vx*=.8;h.x=mur(h.x,h.x+h.vx,h.y);if(h.k>14)h.st="sol";return;}
  if(h.att){var a=h.att;a.t++;if(a.t<9&&h.glis)ligne(h,h.pr+h.glis);h.rate=a.d[5]||1;if(a.c==="jette"&&a.t===8)etoile(0);if(a.c==="jette3"&&(a.t===11))[-1,0,1].forEach(etoile);if(h.perso===1&&a.c==="taille3"&&a.t===17)a.vu=[];if(h.perso===3&&a.c==="taille3"&&a.t===21){sec=Math.max(sec,9);son("sol");eclat(h.x+h.dir*96,FL-4,10,7);}h.vx*=.84;if(a.t>5&&a.t<11)h.vx+=h.dir*(a.c==="taille3"?1.1:.7);
    if(a.t>=a.d[1]&&a.t<=a.d[2])frappe(a.d[3],a.d[4],a.c,a.vu);
    if(E.taille&&a.t>4)a.suite="taille";if(E.poing&&a.t>4)a.suite="poing";if(E.balai&&a.t>4)a.suite="balayette";
    physique();if(h.att!==a)return;var fin=a.t>=a.d[0]||(a.suite&&a.t>=a.d[2]+2);if(a.t>a.d[2]-2&&I.garde&&h.sol){h.att=null;h.dos=0;}else if(E.saut&&a.t>a.d[2]&&h.sol){h.att=null;h.dos=0;}else if(E.plafond&&a.t>a.d[2])h.att=null;else if(fin){h.att=null;h.suiteT=22;if(a.suite){attaque(a.suite);}else h.dos=0;}else return;if(h.att)return;}
  // garde : tenir pour bloquer, appuyer au dernier moment pour parer
  if(I.garde&&h.sol&&!E.taille&&!E.poing&&!E.balai&&!E.saut&&!E.plafond){
    if(h.st!=="garde"){h.st="garde";h.dos=0;if(h.gL!==1){h.gT=0;son("garde",null,{mini:.12});}var v=vise();if(v)h.dir=v.x<h.x?-1:1;else if(ax)h.dir=ax;}h.gL=1;
    if(E.garde){h.gT=0;son("garde",null,{mini:.12});}anim(h,"tenir");h.vx=h.vx*.7+ax*.5;physique();return;}
  if(!I.garde)h.gL=0;if(h.st==="garde")h.st="sol";
  if(E.plafond){monte();return;}
  if(E.saut&&(h.sol||h.sauts<2)){if(h.sol){h.vy=-10.4;h.sauts=1;anim(h,"saut",1);}else{h.vy=-9.2;h.sauts=2;anim(h,"salto",1);h.p[15]=0;}h.sol=0;h.y-=1;son("saut");if(h.sauts===2&&Math.random()<.4)son("cri",null,{v:.45});}
  if(E.taille){if(h.sol)attaque("taille");else if(h.y<FL-34){plonge();return;}}
  if(E.poing&&h.sol){attaque("poing");return;}if(E.balai&&h.sol){attaque("balayette");return;}
  if(h.att)return;
  if(ax){h.vx+=ax*(h.sol?.75:.5);h.dir=ax;}else h.vx*=h.sol?.72:.94;h.vx=clamp(h.vx,-PERSO[h.perso].v,PERSO[h.perso].v);
  physique();if(h.st!=="sol"&&h.st!=="air")return;
  if(h.sol){h.dos=0;if(Math.abs(h.vx)>1.1||ay){anim(h,"course");h.rate=Math.max(ay?.62:0,Math.abs(h.vx)/5.9);var q=Math.floor(h.t/18.5);if(q!==h.pas){h.pas=q;son("pas_"+S.info.pas);}}else anim(h,"attente");}
  else if((h.anim==="salto"||h.anim==="descente")&&h.t>24||h.anim==="saut"&&h.vy>3||h.anim==="course"||h.anim==="attente"||h.anim==="tenir")anim(h,"chute");
}
function etoile(v){tirs.push({k:"etoile",pr:h.pr,vp:v*1.5,x:h.x+h.dir*40,y:h.y-118,vx:h.dir*13,vy:0,t:0,moi:1,o:h,u:2.3+.9*(h.ach.lame||0)});son("jet");}
function lache(){h.flip=1;h.y=187;h.p[14]=0;h.trail=[[],[]];h.sol=0;}
function tombe(){lache();h.st="air";anim(h,"descente",1);h.p[15]=180;h.vy=0;h.sauts=1;}
function monte(){h.st="monte";h.k=0;h.y0=h.y;h.att=null;h.dos=1;h.sol=0;h.vy=0;anim(h,"monte",1);h.p[15]=0;son("saut");}
function plonge(){var c=null,m=330;foes.concat(bs?[bs]:[]).forEach(function(e){if(e.st==="mort"||e.st==="absent")return;var d=Math.abs(e.x-h.x)+ec(e,h)*.8;if(d<m){m=d;c=e;}});h.st="plonge";h.vpr=c?clamp((c.pr-h.pr)/10,-6,6):0;h.dos=0;h.vy=7;anim(h,"plongeon",1);
  if(c){h.dir=c.x>=h.x?1:-1;var v=c.x-h.dir*78-h.x;h.vx=clamp(v/9,-13,13);}else h.vx=h.dir*3;son("lourd");son("kiai",null,{v:.95});}
function physique(){h.x=mur(h.x,h.x+h.vx,h.y);if(!h.sol||solEn(h.x,h.y)>h.y+1){var av=h.y;h.sol=0;h.vy=Math.min(13,h.vy+.56);h.y+=h.vy;if(h.y<186){h.y=186;h.vy=Math.max(0,h.vy);}var s=solEn(h.x,av);
    if(h.y>=s&&h.vy>=0){h.y=s;h.vy=0;h.sol=1;h.sauts=0;if(h.st==="air")h.st="sol";son("pas_"+S.info.pas,null,{v:1.7});}else if(h.y>FL+80)chute();}
  if(h.sol&&h.y>=FL)h.sur=h.x;}
function chute(){var dp=h.pr*PEN,p=L.pits.filter(function(q){return h.x+dp>q[0]-30&&h.x+dp<q[1]+30;})[0];eclat(h.x,FL+6,12,6);son("chair");son("aie");h.x=p?(h.sur+dp<p[0]+(p[1]-p[0])/2?p[0]-44-dp:p[1]+44-dp):h.sur;h.y=FL;h.vx=h.vy=0;h.sol=1;h.sauts=0;h.inv=90;h.att=null;h.st="sol";h.dos=0;h.flip=1;h.trail=[[],[]];h.scarf=null;sec=10;perd(1);if(h.hp>0)kj("痛！",h.x,FL-220,44,ROUGE);}
function perd(d){h.hp-=d;stat.touche+=d;serie=0;combo=0;sansCoup=0;h.flash=10;if(h.hp<=0)meurt();}
/* a : {d dégâts, x origine, t type (lame, lourd, danger, tir, piege), e auteur} ; renvoie touche, bloque, pare ou rien */
function recoit(a){var o0=OFF;OFF=h.pr;var q=recoit0(a);OFF=o0;return q;}
function recoit0(a){
  if(h.pouv&&h.pouv.k===4&&h.st!=="mort"){eclat(h.x+h.dir*40,h.y-120,8,7,OR);son("clang",null,{mini:.15});if(a.e&&a.t!=="tir"&&!a.e.boss&&a.e.st!=="mort")sonne(a.e,50);return "bloque";}if(h.pouv&&h.pouv.k===2&&h.inv<=0&&h.st!=="mort"&&phase!=="gagne"){h.inv=50;eclat(h.x,h.y-130,9,6);son("chair");sec=6;if(Math.random()<.5)perd(1);return "bloque";}
  if(h.inv>0||h.st==="mort"||h.st==="salut"||phase==="gagne"||phase==="perdu")return 0;
  var face=(a.x-h.x)*h.dir>=-6;
  if(h.st==="garde"&&face&&a.t!=="danger"&&a.t!=="piege"){
    if(h.gT<=11){ // parade parfaite
      stat.parades++;h.post=Math.min(h.pm,h.post+34);eclat(h.x+h.dir*58,h.y-136,14,9,OR);son("parade");son("cri",null,{v:.5});sec=8;stop=7;h.gT=99;h.vx=-h.dir*1;kj("見切り！",h.x+h.dir*30,h.y-226,44,OR);points(50,h.x,h.y-250);
      if(a.e){a.e.tenue=(a.e.tenue||0)+1;if(a.t!=="tir"){if(!a.e.boss||a.e.tenue>=2){a.e.tenue=0;sonne(a.e,a.e.boss?100:86);}else{a.e.st="touche";a.e.k=4;anim(a.e,"touche",1);a.e.vx=-a.e.dir*4;a.e.rate=1;}}}return "pare";}
    h.post-=a.t==="lourd"?46:a.t==="tir"?14:25;eclat(h.x+h.dir*56,h.y-130,7,6);son("clang");h.vx=-h.dir*(a.t==="lourd"?5:3);sec=Math.max(sec,4);
    if(h.post<=0){h.post=0;h.st="brise";h.k=0;anim(h,"brise",1);kj("崩！",h.x,h.y-220,48,ROUGE);son("trappe");son("aie");}return "bloque";}
  if(h.att&&h.att.t>=h.att.d[1]-3&&h.att.t<=h.att.d[2]&&h.att.c.indexOf("taille")===0&&a.t==="lame"&&face){eclat(h.x+h.dir*62,h.y-126,9,7);son("clang");h.vx=-h.dir*4;h.inv=12;sec=5;if(a.e)a.e.vx=-a.e.dir*3;return "bloque";}
  if(h.flip<0)lache();h.surprise=0;h.inv=64;h.att=null;h.st="aie";h.k=0;h.dos=0;h.vx=(h.x<a.x?-1:1)*(a.t==="lourd"||a.t==="danger"?8:5.4);if(h.sol){h.vy=-3.4;h.sol=0;h.y-=1;}anim(h,"blesse",1);eclat(h.x,h.y-110,9,6);encre(h.x,h.y-110,h.x<a.x?-1:1,9);sec=11;son("chair");son("aie",null,{v:.95});stop=4;perd(a.d);return "touche";}
function meurt(){h.hp=0;h.st="mort";h.dos=0;h.flip=1;h.y=FL;h.sol=1;h.att=null;h.vx*=.5;anim(h,"mort",1);son("mort");S.vies--;if(debout().length){h.ko=540;kj("倒！",h.x,h.y-200,48,ROUGE);sec=12;return;}phase="perdu";ph=0;H.forEach(function(a){a.ko=0;});musique(null);son("gong",null,{v:.6,d:.3});ralenti=34;}
/* un ami à terre se relève tout seul au bout de 9 secondes, bien plus vite si on reste près de lui */
function releve(a){if(a.st!=="mort"||!a.ko||phase==="perdu")return;var v=debout();if(!v.length)return;var c=v.some(function(b){return Math.abs(b.x-a.x)<80&&b.y>FL-60;});a.ko-=c?5:1;if(c&&tk%9===0)P({x:a.x+(Math.random()-.5)*40,y:FL-20,vx:0,vy:-2,l:26,k:7});if(a.ko<=0){var b=v[0];if(Math.abs(b.x-a.x)>700)a.x=b.x-50;a.ko=0;a.hp=Math.ceil(a.max/2);a.st="sol";a.sol=1;a.y=FL;a.inv=100;a.post=a.pm;a.scarf=null;anim(a,"attente",1);fumee(a.x,FL-80,8);var s=h;h=a;son("coeur");kj("復活！",a.x,FL-220,46,OR);h=s;}}
/* tout le monde dans la salle avant que la herse tombe */
function rassemble(x0,x1){H.forEach(function(a){if(a.x>x0+50&&a.x<x1-40)return;if(H.length<2)return;fumee(a.x,FL-80,7);a.x=clamp(a.x,x0+90,x1-90);if(a.st!=="mort"){a.y=FL;a.vy=0;if(a.flip<0){a.flip=1;a.p[14]=0;}a.st="sol";a.sol=1;a.att=null;}a.scarf=null;a.trail=[[],[]];a.sur=a.x;fumee(a.x,FL-80,9);});}
function frappe(u,portee,type,vu){if(type!=="poing"&&type!=="balayette")u+=h.ach.lame||0;var pk=h.pouv?h.pouv.k:-1,lp=(h.perso===1?(type==="taille3"?56:40):h.perso===3?(type==="taille3"?62:42):32)+(type==="plonge"?14:0)+(pk===2?24:0);if(pk===0||pk===2)u*=2;if(pk===2)portee*=1.35;foes.concat(bs?[bs]:[]).forEach(function(e){if(e.st==="mort"||e.st==="absent"||e.st==="entree"||e.alpha<.4||(vu&&vu.indexOf(e)>=0))return;if(ec(e,h)>lp+(e.boss?14:0))return;var d=(e.x-h.x)*h.dir;if(pk===3&&d<-26&&d>-170)d=-d;if(pk===3&&d>portee&&d<portee+100)d=portee;if(d<(h.perso===1&&type==="taille3"?-portee:-26)||d>portee+14*(e.sz||1))return;if(Math.abs(e.y-h.y)>(type==="plonge"?140:104))return;if(vu)vu.push(e);var o0=OFF;OFF=e.pr;cogne(e,u,type);if(pk===1)foudre(e,u);OFF=o0;});
  obj.slice().forEach(function(q){if(q.k==="coffre"&&(q.x-h.x)*h.dir>-40&&(q.x-h.x)*h.dir<portee&&ec(q,h)<lp+12)ouvreCoffre(q);});
  L.jarres.forEach(function(j){if(j.x!=null&&!j.ko&&(j.x-h.x)*h.dir>-30&&(j.x-h.x)*h.dir<portee-10&&Math.abs(j.pr-h.pr)<lp+6&&h.y>FL-90)casse(j);});
  L.masques.forEach(function(m){var d=(m.x-h.x)*h.dir;if(m.hp>0&&d>-20&&d<portee&&Math.abs(m.pr-h.pr)<lp+16&&h.y>FL-130&&!(vu&&vu.indexOf(m)>=0)){if(vu)vu.push(m);m.hp-=2;m.tr=8;son("clang",m.x);eclat(m.x-14,FL-120,8,6);if(m.hp<=0){fumee(m.x,FL-90,10);points(60,m.x,FL-180);son("jarre",m.x);}}});
  tirs.forEach(function(t){if(!t.moi&&type!=="balayette"&&!t.fini&&(t.x-h.x)*h.dir>0&&(t.x-h.x)*h.dir<portee&&Math.abs(t.y-h.y+100)<90&&Math.abs(t.pr-h.pr)<34){t.fini=1;eclat(t.x,t.y,6,6);son("clang",t.x,{v:.7});points(10);}});}
function casse(j){var o0=OFF;OFF=j.pr;casse0(j);OFF=o0;}
function casse0(j){j.ko=1;son("jarre",j.x);for(var i=0;i<9;i++)P({x:j.x+(Math.random()-.5)*20,y:FL-30-Math.random()*30,vx:(Math.random()-.5)*7,vy:-2-Math.random()*5,l:30+Math.random()*16,k:6,r:4+Math.random()*7,s:Math.random()*9});var c=h.hp<=h.max*.4?.55:.26;if(Math.random()<c)lache_obj("coeur",j.x,FL-40);for(i=0;i<2+Math.floor(Math.random()*3);i++)lache_obj("piece",j.x,FL-40);}
function sonne(e,d){e.st="sonne";e.k=0;e.ds=d||60;e.rate=1;e.enc=0;e.danger=0;e.vx=-e.dir*2;anim(e,"sonne",1);if(e.y<FL)e.y=FL;}
function touche(e,u,type,x){ // renvoie faux si le coup est bloqué
  return true;}
function cogne(e,u,type){
  var face=(h.x-e.x)*e.dir>0,naif=!e.boss&&(e.st==="patrouille"||e.st==="pause"||e.st==="cherche"),lame=type.indexOf("taille")===0||type==="etoile",lourd=h.perso===3&&type.indexOf("taille")===0,by=e.y-112*(e.sz||1);
  if(e.st==="couvre"&&face&&type!=="plonge"){
    if(type==="poing"||lourd){eclat(e.x+e.dir*30,by-20,9,7,OR);son("poing",e.x);son("clang",e.x,{v:.5});kj("崩し！",e.x,e.y-214*e.sz,40);sec=6;stop=4;sonne(e,e.boss?56:64);points(20,e.x,e.y-240*e.sz);return;}
    if(lame){e.blk++;eclat(e.x+e.dir*46,e.y-135*e.sz,9,7);son("clang",e.x);if(type!=="etoile")h.vx=-h.dir*3;sec=4;stop=2;e.vx=h.dir*2;if(e.blk>=(e.boss?4:e.ty==="E"?4:3)){kj("崩し！",e.x,e.y-214*e.sz,40);sonne(e,60);}
      else if((e.boss||e.T.riposte)&&e.blk>=2&&Math.random()<(e.boss?.5:e.T.riposte)){arme(e,e.boss?15:13);}return;}
  }
  if(e.st==="sol")u+=1;if(naif)u=type==="plonge"?99:u*2+2;if(e.st==="sonne")u=Math.round(u*2);
  e.hp-=u;combo++;comboT=110;eclat(e.x-h.dir*12,type==="balayette"?e.y-24:by,lame?8:10,7);if(lame||type==="plonge")encre(e.x,by,h.dir,e.hp<=0?18:8);sec=Math.max(sec,lame?5:7);stop=type==="taille3"||type==="plonge"?6:4;
  son(lame||type==="plonge"?(e.hp<=0?"fatal":"chair"):"poing",e.x);e.vx=h.dir*(type==="poing"?4.4:type==="taille3"?3.6:2)*(e.T&&e.T.dur?.3:1);
  if(naif&&e.hp<=0){stat.surprises++;points(150,e.x,e.y-250,"Surprise");}
  if(e.hp<=0){bat(e);return;}
  kj(type==="poing"?"拳":type==="balayette"?"払":type==="plonge"?"天誅！":type==="taille3"?"連斬":"斬",e.x+(Math.random()-.5)*30,e.y-206*e.sz,type==="plonge"?52:38);
  if(!e.boss&&Math.random()<.16)son(e.T.voix==="kunoichi"?"kunoichi":"ennemi",e.x,{v:.32,mini:.8,r:1.1});
  if(naif){e.st="touche";e.k=0;anim(e,"touche",1);return;}
  if(e.boss){e.choc=(e.choc||0)+u;if(e.st!=="special"&&e.st!=="sonne"&&e.choc>=(type==="balayette"||type==="poing"?7:10)){e.choc=0;e.st="touche";e.k=0;e.enc=0;anim(e,"touche",1);}var f=e.hp/e.max;if(e.ph===1&&f<.62||e.ph===2&&f<.3)rage(e);return;}
  if(e.st==="sonne"){return;}
  if(e.T.dur){e.choc=(e.choc||0)+u;if(e.choc>=9&&e.st!=="arme"){e.choc=0;e.st="touche";e.k=0;anim(e,"touche",1);}return;}
  e.enc=0;e.danger=0;if(type==="balayette"||lourd&&type==="taille3"){e.st="sol";e.k=0;anim(e,"sol",1);}else{e.st="touche";e.k=0;anim(e,"touche",1);e.rate=1;}
}
function bat(e){e.hp=0;e.st="mort";e.k=0;e.rate=1;e.danger=0;anim(e,"touche",1);e.vx=h.dir*5;if(e.boss)kan=kan.slice(-1);kj(e.boss?"討取ったり！":"一閃！",e.x,e.y-216*e.sz,e.boss?56:50,e.boss?ROUGE:null);son(e.boss?"tombe":e.T.voix==="kunoichi"?"kunotombe":"tombe",e.x,{r:e.boss?.76:e.ty==="C"?.82:1,v:e.boss?1.1:.8});stat.tues++;if(JOU[h.num])JOU[h.num].tues=(JOU[h.num].tues||0)+1;stop=e.boss?14:7;sec=e.boss?16:9;
  serie++;sansCoup++;points(e.boss?1000+S.n*100:e.T.pts,e.x,e.y-190);var i,p=e.boss?14:1+Math.floor(e.max/8);for(i=0;i<p;i++)lache_obj("piece",e.x,e.y-90,(Math.random()-.5)*7);
  if(e.boss||Math.random()<(h.hp<=2?.6:Math.max(.2,.42-S.n*.008))||sansCoup%5===0)lache_obj("coeur",e.x,e.y-100);
  if(!e.boss&&(e.ty==="C"||e.ty==="E")&&Math.random()<.14)esprit(e.x);if(e.boss){ralenti=60;phase="gagne";ph=0;foes.forEach(function(o){if(o.st!=="mort"){o.hp=0;o.st="mort";o.k=0;anim(o,"touche",1);}});tirs=[];ondes=[];musique(null);son("gong",null,{d:.35});}}

/* ---------- les méchants ---------- */
function visible(){return h.flip>0&&h.st!=="monte"&&h.st!=="mort";}
function voit(e){if(!visible())return false;var d=(h.x-e.x)*e.dir;if(d<-30||d>300+Math.min(140,S.n*8)||ec(h,e)>54&&d>110)return false;for(var i=0;i<L.crates.length;i++){var c=L.crates[i],m=c[0]+c[1]/2;if(m>Math.min(e.x,h.x)&&m<Math.max(e.x,h.x)&&h.y>FL-20&&d>200)return false;}return true;}
function bouge(e,v){var n=e.x+v;if(e.za!=null)n=clamp(n,e.za,e.zb);n=clamp(n,60,L.W-60);var r=Math.abs(n-e.x)>.01;e.wind=n-e.x;e.x=n;return r;}
function jeton(){var m=(S.n<3?1:S.n<9?2:S.n<20?3:4)+JOU.length-1;return foes.filter(function(o){return o.st==="arme"||o.st==="frappe"||o.st==="estoc";}).length<m;}
function deg(e){var d=(e.T&&e.T.deg)||1;return d+(Math.random()<(S.n-9)*.03?1:0);}
function diff(){return Math.max(.5,1-(S.n-1)*.019);}
function porte(e,a,por,haut){var v=0;tous(function(){var q=porte1(e,Object.assign({},a),por,haut);if(q==="pare"||!v)v=q;});return v;}
function porte1(e,a,por,haut){if(ec(h,e)>(e.boss?42:e.ty==="C"?38:29))return 0;var dx=(h.x-e.x)*e.dir;if(dx<-18||dx>por*(e.sz||1)||!visible()||Math.abs(h.y-e.y)>(haut||86))return 0;a.x=e.x;a.e=e;return recoit(a);}
function arme(e,w){e.st="arme";e.k=0;anim(e,"frappe",1);e.rate=18/w;P({x:e.x+e.dir*18,y:e.y-205*e.sz,k:4,l:w,m:w,vx:0,vy:0});if(Math.random()<.5)son(e.boss?"boss":e.T.voix,e.x,{v:e.boss?.6:.55,mini:.5,d:w/60*.7});}
function danger(e){e.st="estoc";e.k=0;e.fait=0;e.rate=1;e.danger=1;anim(e,"estoc",1);kj("危",e.x,Math.max(CE+44,e.y-232*e.sz),58,ROUGE);son("alerte",e.x,{r:.8});}
function tire(e,k,vx,y,vy){tirs.push({pr:e.pr,k:k,x:e.x+e.dir*50,y:y,vx:vx,vy:vy||0,t:0,e:e});son(k==="fleche"?"fleche":"jet",e.x);}
function repere(e){e.st="surpris";e.k=0;e.rate=1;anim(e,"surpris",1);kj("！",e.x+8,e.y-222*e.sz,52,ROUGE);son("alerte",e.x);foes.forEach(function(o){if(o!==e&&o.ar==null&&(o.st==="patrouille"||o.st==="pause")&&Math.abs(o.x-e.x)<300){o.st="surpris";o.k=-14;anim(o,"surpris",1);}});}
function foe(e){
  e.k++;if(e.cool>0)e.cool--;e.red=clamp((e.red||0)+(e.st==="patrouille"||e.st==="pause"?-.06:.08),0,1);e.wind*=.8;var q=e.T;
  if(e.st==="mort"){e.vx*=.92;bouge(e,e.vx);if(e.k===12)fumee(e.x,e.y-85*e.sz,e.boss?26:15,e.sz);if(e.k===12)son("fumee",e.x,{v:.6});if(e.k>14)e.alpha=Math.max(0,e.alpha-.3);return;}
  if(phase==="perdu"&&e.st!=="touche"&&e.st!=="sol"){anim(e,"alerte");e.rate=1;return;}
  var dx=h.x-e.x,ad=Math.abs(dx),v=q.v*(1+Math.min(.35,S.n*.012)),df=diff();
  if(e.st==="tombe"){e.vy+=.6;e.y+=e.vy;if(e.y>=FL){e.y=FL;e.st="chasse";e.cool=14;son("sol",e.x,{v:.4});sec=5;tous(function(){if(Math.abs(h.x-e.x)<70&&ec(h,e)<34&&visible())recoit({d:deg(e),x:e.x,t:"lourd",e:e});});}return;}
  if(e.st==="entre"){e.alpha=Math.min(1,e.alpha+.1);if(e.k>18){e.st="chasse";e.cool=16+Math.random()*30;}return;}
  if(e.st==="touche"){e.vx*=.88;bouge(e,e.vx);if(e.k>17){e.st="chasse";e.cool=Math.max(6,16*df);e.dir=dx<0?-1:1;if(q.recul&&Math.random()<q.recul)saute(e);}return;}
  if(e.st==="sol"){e.vx*=.86;bouge(e,e.vx);if(e.k>58*df+8){e.st="chasse";e.cool=14;e.dir=dx<0?-1:1;}return;}
  if(e.st==="sonne"){e.vx*=.86;bouge(e,e.vx);if(e.k>e.ds){e.st="chasse";e.cool=10;}return;}
  if(e.st==="couvre"){e.dir=dx<0?-1:1;if(ad<90)bouge(e,-e.dir*.6);if(e.k>e.dg||ad>220){e.st="chasse";e.cool=Math.min(e.cool,8);}return;}
  if(e.st==="recule"){e.vy+=.62;e.y=Math.min(FL,e.y+e.vy);bouge(e,-e.dir*6.4);if(e.y>=FL&&e.k>4){e.st="chasse";e.cool=q.jet?6:16;}return;}
  if(e.st==="patrouille"){versP(e,e.plan,.7);anim(e,"patrouille");e.rate=.8;if(!bouge(e,e.dir*1.7)||(e.x>=e.b&&e.dir>0)||(e.x<=e.a&&e.dir<0)){e.st="pause";e.k=0;}if(voit(e))repere(e);return;}
  if(e.st==="pause"){e.rate=1;anim(e,"pause");if(voit(e))repere(e);else if(e.k>56){e.plan=8+Math.random()*84;e.dir=e.x>=(e.a+e.b)/2?-1:1;e.st="patrouille";e.k=0;}return;}
  if(e.st==="surpris"){if(e.k>17){e.st="chasse";e.cool=14;}return;}
  if(e.st==="cherche"){e.rate=1;anim(e,"pause");if(voit(e))repere(e);if(e.k===45)e.dir=-e.dir;if(e.k>100){e.st=e.ar!=null?"chasse":"patrouille";e.k=0;}return;}
  if(e.st==="arme"){versP(e,h.pr,.7);if(e.k<4)e.dir=dx<0?-1:1;if(e.t>=18){e.st="frappe";e.rate=1;e.fait=0;}return;}
  if(e.st==="frappe"){if(e.t<26)bouge(e,e.dir*(2.4+S.n*.04));if(e.t>=23&&!e.fait){e.fait=1;son(q.dur?"lourd":"taille",e.x);if(porte(e,{d:deg(e),t:q.dur?"lourd":"lame"},q.por)==="pare")return;if(e.st!=="frappe")return;if(q.dur){sec=7;son("sol",e.x,{v:.5});}}
    if(e.t>=(e.enc>0?31:43)){if(e.enc>0&&ad<190&&ec(h,e)<34){e.enc--;e.dir=dx<0?-1:1;arme(e,Math.max(11,q.arme*.55*df));}else{e.st="chasse";e.k=0;e.enc=0;e.cool=q.repos*df+Math.random()*24;if(q.recul&&Math.random()<q.recul)saute(e);}}return;}
  if(e.st==="estoc"){var tm=e.ty==="L"?1:1.0;if(e.t>=22&&e.t<27)bouge(e,e.dir*(q.dur?9:7));if(e.t>=24&&!e.fait){e.fait=1;son("lourd",e.x);porte(e,{d:deg(e)+(S.n>8?1:0),t:"danger"},q.dur?150:196,70);}if(e.t>=40){e.st="chasse";e.danger=0;e.k=0;e.cool=q.repos*df+20;}return;}
  if(e.st==="tir"){e.rate=1;if(e.t<(e.arcq?30:12))versP(e,h.pr,1.1);if(e.arcq){if(e.t<34){e.dir=dx<0?-1:1;}if(e.t>=41&&!e.fait){e.fait=1;var hy=h.flip<0?CE+70:h.y-118,sp=9.5+S.n*.12,y0=FL-122;tire(e,"fleche",e.dir*sp,y0,h.flip<0||h.y<FL-60?clamp((hy-y0)/Math.max(8,ad/sp),-6,3):0);}if(e.t>=46){e.st="chasse";e.k=0;e.cool=q.repos*df+Math.random()*30;}}
    else{if(e.t>=17&&!e.fait){e.fait=1;tire(e,"etoile",e.dir*(8.4+S.n*.1),FL-(Math.random()<.5?112:52));}if(e.t>=24){e.st="chasse";e.k=0;e.cool=q.repos*df;}}return;}
  if(e.st==="fume"){if(e.k===2){fumee(e.x,FL-90,12);son("fumee",e.x);}e.alpha=e.k<30?Math.max(0,e.alpha-.2):Math.min(1,e.alpha+.25);if(e.k===30){e.pr=h.pr;e.x=clamp(h.x-h.dir*110,e.za,e.zb);e.dir=h.x<e.x?-1:1;fumee(e.x,FL-90,10);son("fumee",e.x);}if(e.k>36){e.alpha=1;arme(e,Math.max(13,q.arme*df));}return;}
  // poursuite
  if(!visible()){if(q.arc&&S.n>3&&e.cool<=0&&ad<460&&h.flip<0){e.st="tir";e.arcq=1;e.fait=0;e.k=0;anim(e,"arc",1);return;}e.perdu++;anim(e,"garde");e.rate=1;if(e.perdu>60){e.perdu=0;e.st="cherche";e.k=0;if(e.ar==null||Math.random()<.5)kj("？",e.x,e.y-214,46);}return;}e.perdu=0;
  e.dir=dx<0?-1:1;e.rate=1;var but=q.por*.86,dp=ec(h,e),vP=v*.66;if(h.pr+e.cote*40>PMAX||h.pr+e.cote*40<4)e.cote=-e.cote;versP(e,q.arc||e.cool<14&&jeton()?h.pr:h.pr+e.cote*(38+e.id%3*7),vP);
  if(q.arc){if(ad<210&&bouge(e,-e.dir*v)){anim(e,"avance");}else if(ad>430){bouge(e,e.dir*v);anim(e,"avance");}else anim(e,"garde");if(e.cool<=0&&ad>90&&dp<16){e.st="tir";e.arcq=1;e.fait=0;e.k=0;anim(e,"arc",1);}else if(e.cool<=0){saute(e);}return;}
  if(ad>but){if(bouge(e,e.dir*v)){anim(e,"avance");e.rate=v/2.6;}else anim(e,"garde");}
  else if(ad<70){bouge(e,-e.dir*1.3);anim(e,"garde");}else anim(e,"garde");
  if(e.cool<=0){
    if(ad>200&&ad<470&&dp<26&&q.jet&&Math.random()<.05*q.jet*2){e.st="tir";e.arcq=0;e.fait=0;e.k=0;anim(e,"lance",1);return;}
    if(q.fume&&ad>90&&ad<420&&Math.random()<.03){e.st="fume";e.k=0;anim(e,"garde",1);return;}
    if(ad<q.por+12&&dp<20&&h.y>FL-96&&h.inv<30&&jeton()){if(q.danger&&Math.random()<q.danger){danger(e);return;}e.enc=Math.random()<q.comb*(1+S.n*.02)?(S.n>12&&Math.random()<.4?2:1):0;arme(e,Math.max(12,q.arme*df));}
  }
}
function saute(e){e.st="recule";e.k=0;e.vy=-7.6;e.y-=1;e.rate=1;anim(e,"bondit",1);son("saut",e.x);}

/* un méchant touché par l'étoile ou la flèche d'un autre */
function entreEux(o,t){eclat(o.x,o.y-110,9,7);encre(o.x,o.y-110,t.vx>0?1:-1,8);son("chair",o.x);o.hp-=4;if(o.hp<=0){var d=h.dir;h.dir=t.vx>0?1:-1;bat(o);h.dir=d;dit("Tir ami",o.x,o.y-236,OR);}else{o.st="touche";o.k=0;o.enc=0;o.danger=0;o.rate=1;anim(o,"touche",1);kj("味方！",o.x,o.y-214*o.sz,36);}}
/* ---------- les boss ---------- */
function entreeBoss(){var b=faireBoss(S.n);bs=Persos.mk("agent",L.boss.x1-170,FL,-1);bs.look=b.look;bs.sz=b.sz;bs.hp=bs.max=Math.round(b.hp*(1+.95*(JOU.length-1)));bs.nom=b.nom;bs.pool=b.coups;bs.coups=b.coups.slice(0,S.n<9?1:2);bs.boss=1;bs.st="entree";bs.k=0;bs.cool=40;bs.za=L.boss.x0+60;bs.zb=L.boss.x1-60;bs.red=0;bs.ph=1;bs.enc=0;bs.pr=bs.off=48;OFF=48;anim(bs,"alerte",1);bs.alpha=0;fumee(bs.x,FL-100,18,1.3);bulle({k:"kill",x:0,y:0,a:0,l:130,s:-1,who:bs,ox:-26*bs.sz,oy:-160*bs.sz});son("roulement");son("gong",null,{d:1.45});son("boss",bs.x,{d:1.6});S.boss=b;musique(S.n%10===0?"final":"boss");}
function rage(e){e.ph++;e.st="special";e.q="rage";e.k=0;e.rate=1;e.inv=1;e.enc=0;e.danger=0;e.y=FL;anim(e,"alerte",1);son("boss",e.x,{v:1.1});son("roulement",null,{v:.6});sec=14;esprit(clamp(e.x+(h.x<e.x?-190:190),L.boss.x0+90,L.boss.x1-90));var n=e.pool.filter(function(c){return e.coups.indexOf(c)<0;});if(n.length&&(S.n>4||e.ph===2))e.coups.push(n[0]);if(S.n>5)e.coups=e.coups.filter(function(c){return c!=="sbires";}).concat("sbires");kj("怒！",e.x,Math.max(CE+50,e.y-232*e.sz),64,ROUGE);tous(function(){if((h.x-e.x)*(h.x-e.x)<150*150)h.vx=(h.x<e.x?-1:1)*9;});}
function DB(){return Math.max(0,10-S.n);} // les premiers boss sont plus lents
function boss1(e){
  e.k++;if(e.cool>0)e.cool--;e.wind*=.8;if(e.st==="mort"){foe(e);return;}
  var dx=h.x-e.x,ad=Math.abs(dx),d=1+(Math.random()<.05+S.n*.025?1:0),df=diff()*(e.ph===3?.78:e.ph===2?.9:1),v=(2.6+Math.min(1.2,S.n*.04))*(e.ph>1?1.12:1);
  if(phase==="perdu"){anim(e,"alerte");e.rate=1;if(e.y<FL)e.y=Math.min(FL,e.y+9);e.alpha=1;return;}
  if(e.st==="entree"){e.alpha=Math.min(1,e.alpha+.08);if(e.k>128){e.st="chasse";e.k=0;}return;}
  if(e.st==="touche"){e.vx*=.88;bouge(e,e.vx);if(e.k>22){e.st="chasse";e.cool=8;}return;}
  if(e.st==="sonne"){e.vx*=.86;bouge(e,e.vx);if(e.k>e.ds){e.st="chasse";e.cool=6;}return;}
  if(e.st==="couvre"){e.dir=dx<0?-1:1;if(e.k>e.dg){e.st="chasse";e.cool=Math.min(e.cool,4);}return;}
  if(e.st==="repos"){anim(e,"garde");e.rate=.7;if(e.k>48*df+DB()*3){e.st="chasse";e.k=0;}return;}
  if(e.st==="arme"){versP(e,h.pr,.9);if(e.k<4)e.dir=dx<0?-1:1;if(e.t>=18){e.st="frappe";e.rate=1;e.fait=0;}return;}
  if(e.st==="frappe"){if(e.t<26)bouge(e,e.dir*3.4);if(e.t>=23&&!e.fait){e.fait=1;son("lourd",e.x);porte(e,{d:d,t:e.enc?"lame":"lourd"},128+22*(e.look.w-1));if(e.st!=="frappe")return;}if(e.t>=(e.enc>0?30:40)){if(e.enc>0){e.enc--;e.dir=dx<0?-1:1;arme(e,Math.max(11,20*df));}else{e.st="repos";e.k=0;}}return;}
  if(e.st==="estoc"){if(e.t>=22&&e.t<28)bouge(e,e.dir*10);if(e.t>=24&&!e.fait){e.fait=1;son("lourd",e.x);porte(e,{d:d+1,t:"danger"},170,70);}if(e.t>=40){e.st="repos";e.k=0;e.danger=0;}return;}
  if(e.st==="special"){special(e,dx,ad,d);return;}
  e.dir=dx<0?-1:1;e.rate=1;var cache=!visible();e.att=cache?(e.att||0)+1:0;
  if(cache&&e.att>64){lance(e,"saut");return;}
  if(!cache)versP(e,h.pr,v*.6);if(ad>116&&!cache){bouge(e,e.dir*v);anim(e,"avance");e.rate=v/2.6;}else anim(e,"garde");
  if(e.cool<=0&&!cache){if(Math.random()<(ad>190?.055:.02)){lance(e,pris(e.coups));}else if(ad<140*e.sz&&ec(h,e)<30&&h.y>FL-96&&h.inv<30){if(Math.random()<.16+.05*e.ph){danger(e);return;}e.enc=Math.random()<.25+.18*e.ph-DB()*.03?(e.ph>2&&S.n>6?2:1):0;arme(e,Math.max(13,30*df+DB()));e.cool=18;}}
}
function lance(e,q){if(q==="sbires"&&foes.filter(function(o){return o.st!=="mort";}).length)q="charge";e.st="special";e.q=q;e.k=0;e.rate=1;e.fait=0;var rg=q==="charge"||q==="saut";kj(CNOM[q],e.x,Math.max(CE+40,e.y-222*e.sz),40,rg?ROUGE:null);son("alerte",e.x);son("boss",e.x,{v:.7,d:.1,mini:1.5});e.danger=q==="charge"?1:0;e.dir=h.x<e.x?-1:1;anim(e,q==="charge"?"pointe":q==="saut"?"bondit":q==="lames"?"lance":q==="toupie"?"garde":"alerte",1);}
function fini(e){e.st="repos";e.k=0;e.cool=24+Math.random()*26;e.y=FL;e.rate=1;e.danger=0;}
function special(e,dx,ad,d){var k=e.k;
  if(e.q==="rage"){if(k%12===6)ondes.length||eclat(e.x,e.y-120*e.sz,10,9,ROUGE);if(k>64)fini(e);}
  else if(e.q==="charge"){if(k<30){if(k<22)versP(e,h.pr,2.4);bouge(e,-e.dir*.7);return;}if(k===30)son("lourd",e.x);var ok=bouge(e,e.dir*(8.6+S.n*.08));if(k%4===0)P({x:e.x-e.dir*40,y:FL-8,k:1,l:16,m:26,vx:-e.dir,vy:-.4,r:9,s:k});tous(function(){if((h.x-e.x)*e.dir>-20&&(h.x-e.x)*e.dir<104*e.sz&&ec(h,e)<38&&visible()&&h.y>FL-70&&e.fait!==h){if(recoit({d:d,x:e.x,t:"danger",e:e})==="touche")e.fait=h;}});if(!ok||k>84){if(!ok){sec=10;son("trappe",e.x);}fini(e);}}
  else if(e.q==="saut"){if(k<20)return;if(k===20){e.vy=-12.4;e.vx=clamp(dx/42,-7,7);e.vpr=(h.pr-e.pr)/44;son("saut",e.x,{r:.7});}if(e.y<FL||e.vy<0){e.vy+=.58;e.pr=clamp(e.pr+(e.vpr||0),4,PMAX);e.y=Math.max(212*e.sz-20,e.y+e.vy);bouge(e,e.vx);if(e.y>=FL){e.y=FL;e.vy=0;e.fait=k;anim(e,"ecrase",1);sec=16;son("sol",e.x);eclat(e.x+e.dir*50,FL-4,12,7);ondes.push({x:e.x,v:6.4,l:84,pr:e.pr},{x:e.x,v:-6.4,l:84,pr:e.pr});tous(function(){if(Math.abs(h.x-e.x)<74&&ec(h,e)<46&&h.y>FL-50)recoit({d:d,x:e.x,t:"danger",e:e});if(h.flip<0&&Math.abs(h.x-e.x)<700)tombe();});}}else if(e.fait&&k>e.fait+30)fini(e);}
  else if(e.q==="lames"){var c=k%30,m=e.ph>1?122:92;if(k<m){versP(e,h.pr,1.2);if(c===0){anim(e,"lance",1);e.dir=h.x<e.x?-1:1;}if(c===17)tire(e,"etoile",e.dir*(7.4+S.n*.08),FL-(k%60<30?112:46));}else fini(e);}
  else if(e.q==="fumee"){if(k===8){fumee(e.x,FL-100,16,1.2);son("fumee",e.x);}if(k>10&&k<44)e.alpha=Math.max(0,e.alpha-.25);if(k===44){e.pr=h.pr;e.x=clamp(h.x-h.dir*112,e.za,e.zb);if(Math.abs(e.x-h.x)<80)e.x=clamp(h.x+h.dir*112,e.za,e.zb);e.dir=h.x<e.x?-1:1;fumee(e.x,FL-100,14,1.2);son("fumee",e.x);}if(k>46)e.alpha=Math.min(1,e.alpha+.25);if(k>54){e.alpha=1;e.enc=e.ph>1?1:0;arme(e,20);}}
  else if(e.q==="toupie"){if(k<26)return;if(k===26)anim(e,"frappe",1);e.rate=2.3;if(e.anim==="frappe"){if(e.t>=43){anim(e,"frappe",1);e.fait=0;e.dir=h.x<e.x?-1:1;}bouge(e,e.dir*4.2);versP(e,h.pr,1);if(e.t>=23&&!e.fait){e.fait=1;son("taille",e.x);porte(e,{d:d,t:"lame"},126);if(e.st!=="special")return;}}if(k>120)fini(e);}
  else{if(k===30){var ty=S.n<6?"AR":S.n<14?"RKL":"KOE";for(var i=0;i<(S.n>8?2:1);i++){var x=clamp(e.x+(i?-160:150),e.za+30,e.zb-30),q=mechant(ty[Math.floor(Math.random()*ty.length)],x,-1,e.za+40,e.zb-50);q.hp=q.max=Math.ceil(q.max*.6);q.st="entre";q.alpha=0;q.sbire=1;q.pr=q.off=i?80:16;foes.push(q);fumee(x,FL-90,12);}son("fumee");}if(k>62)fini(e);}
}

/* ---------- salles d'embuscade, pièges, objets ---------- */
function vague(a){var v=a.v[a.vg],n=JOU.length,b=v,R=function(i){var c=b[i%b.length];return {C:"R",E:"R",O:"K",L:"A"}[c]||c;};if(S.n>4)v+=R(0);if(S.n>15)v+="A";if(n>1)v+=R(1);if(n>2)v+=R(0);if(n>3&&S.n>3)v+=R(2);n=v.length;for(var i=0;i<n;i++){var g=i%2?-1:1,o=v[i]==="O"&&Math.random()<.7,x=o?clamp(h.x+(Math.random()-.5)*160,a.x0+90,a.x1-90):g>0?a.x1-80-i*34:a.x0+90+i*34,e=mechant(v[i],x,g>0?-1:1,a.x0+80,a.x1-80);e.pr=e.off=[14,82,48,28,66,92][i%6];OFF=e.pr;e.ar=a;e.za=a.x0+50;e.zb=a.x1-46;if(o){e.pr=e.off=h.pr;e.st="tombe";e.y=CE+190;e.vy=-1;e.k=0;anim(e,"bondit",1);kj("危",x,CE+60,44,ROUGE);}else{e.st="entre";e.k=0;e.alpha=0;fumee(x,FL-90,8);}foes.push(e);}son("fumee");if(a.vg)son("alerte");}
function salles(){
  L.arenes.forEach(function(a){var A=L.herses[a.h[0]],B=L.herses[a.h[1]];
    if(a.st===0&&debout().some(function(b){return b.x>a.x0+150&&b.x<a.x1-60&&(h=b);})){rassemble(a.x0,a.x1);a.st=1;a.vg=0;a.at=40;arene=a;kj("待ち伏せ！",h.x,FL-250,46,ROUGE);son("herse");son("alerte",null,{d:.2});}
    if(a.st===1){A.o=Math.max(0,A.o-.09);B.o=Math.max(0,B.o-.09);var r=foes.filter(function(e){return e.ar===a&&e.st!=="mort";}).length;if(a.at>0){a.at--;if(a.at===0)vague(a);}else if(!r){a.vg++;if(a.vg>=a.v.length){a.st=2;arene=null;kj("突破！",h.x,FL-250,48,OR);son("bonus");points(200,h.x,FL-280,"Salle");OFF=48;coffre(clamp(h.x+110,a.x0+140,a.x1-140));lache_obj("coeur",h.x+60,FL-150,0);OFF=0;son("herse",null,{d:.2});}else a.at=46;}}
    if(a.st===2){A.o=Math.min(1,A.o+.04);B.o=Math.min(1,B.o+.04);}});
  L.autels.forEach(function(a){if(autel!==a&&!a.vu&&debout().some(function(b){return b.x>a.x-20&&b.sol&&(h=b);})){a.vu=1;autel=a;son("coeur");son("gong",null,{v:.35});H.forEach(function(b){if(b.st==="mort"&&b.ko)b.ko=1;else b.hp=Math.min(b.max,b.hp+2);});dit("Étape atteinte",a.x,FL-190,OR);for(var i=0;i<10;i++)P({x:a.x+(Math.random()-.5)*40,y:FL-60,vx:(Math.random()-.5)*2,vy:-1-Math.random()*2,l:40,k:7});}});
  var HB=L.herses[L.herses.length-1];
  if(!bs&&phase==="jeu"&&!bossPret&&debout().some(function(b){return b.x>L.boss.x0+170&&(h=b);})){bossPret=1;rassemble(L.boss.x0+70,L.boss.x1);entreeBoss();son("herse");}
  if(bossPret)HB.o=Math.max(0,HB.o-.08);}
/* les amis ne se marchent pas dessus */
function ecarte(){for(var i=0;i<H.length;i++)for(var j=i+1;j<H.length;j++){var a=H[i],b=H[j],d=b.x-a.x;if(Math.abs(d)<44&&ec(a,b)<17&&Math.abs(a.y-b.y)<60&&a.flip===b.flip&&a.st!=="mort"&&b.st!=="mort"){var s=d>0||d===0&&i%2?1:-1,f=(44-Math.abs(d))*.045+.12;if(!a.att)a.x=mur(a.x,a.x-s*f,a.y,a.pr);if(!b.att)b.x=mur(b.x,b.x+s*f,b.y,b.pr);var t=b.pr>a.pr||b.pr===a.pr&&i%2?1:-1;ligne(a,a.pr-t*.45);ligne(b,b.pr+t*.45);}}}
function pieges(){var vis=function(x){return pres(x,760);};
  L.lames.forEach(function(l){var P=Math.max(92,132-S.n*1.3),c=(tk+l.ph)%P,b=P-56;l.y=c<b?0:c<b+9?(c-b)/9:c<b+22?1:Math.max(0,1-(c-b-22)/28);l.v=c>b-13&&c<b;if(c===Math.floor(b+9)&&vis(l.x))son("trappe",l.x,{v:.8*Math.max(0,1-Math.abs(l.x-h.x)/700)});if(c>b+2&&c<b+22)tous(function(){if(ec(h,l)<27&&Math.abs(h.x-l.x)<25&&h.flip>0&&h.y>FL-(l.y*250-60))recoit({d:1+(S.n>9?1:0),x:l.x+(h.x<l.x?1:-1),t:"piege"});});});
  L.jets.forEach(function(j){var c=(tk+j.ph)%150;j.on=c>96&&c<140?Math.min(1,(c-96)/6,(140-c)/8):0;j.av=c>70&&c<=96;if(c===97&&vis(j.x))son("jet",j.x,{r:.5});if(j.on>.5)tous(function(){if(ec(h,j)<24&&Math.abs(h.x-j.x)<25&&h.flip>0&&h.y>FL-150)recoit({d:1+(S.n>9?1:0),x:j.x+(h.x<j.x?1:-1),t:"piege"});});});
  L.stal.forEach(function(s){if(s.st===0&&H.some(function(b){return Math.abs(b.x-s.x)<56&&ec(b,s)<40&&b.flip>0&&b.st!=="mort";})){s.st=1;s.k=0;son("pas_concrete",s.x);}else if(s.st===1){s.k++;if(s.k>20){s.st=2;s.vy=0;s.y=0;}}else if(s.st===2){s.vy+=.9;s.y+=s.vy;tous(function(){if(ec(h,s)<24&&Math.abs(h.x-s.x)<22&&CE+s.y+s.h>h.y-170&&CE+s.y<h.y-20)recoit({d:1,x:s.x+(h.x<s.x?1:-1),t:"piege"});});if(CE+s.y+s.h>FL){s.st=3;s.k=0;son("jarre",s.x,{r:1.3});OFF=s.pr;eclat(s.x,FL-8,8,6);OFF=0;}}else if(s.st===3){s.k++;if(s.k>240){s.st=0;}}});
  L.masques.forEach(function(m){if(m.tr)m.tr--;if(m.hp<=0||!debout().some(function(b){return b.x>=m.x0-60&&b.x<=m.x-30;}))return;m.k--;if(m.k<=0){m.k=Math.max(54,96-S.n*1.6);m.r=((m.r||0)+1)%3;tirs.push({pr:[48,20,76][m.r],k:"fleche",x:m.x-26,y:FL-(m.b?56:118),vx:-(8.6+S.n*.1),vy:0,t:0});m.b=!m.b&&S.n>4;son("fleche",m.x);}});}
function objets(){var h0=h;for(var i=obj.length-1;i>=0;i--){var o=obj[i];o.t++;h=proche(o.x);OFF=o.pr;if(o.k==="coffre"||o.k==="pouvoir"){if(tresor(o))obj.splice(i,1);continue;}var ty=h.flip<0?CE+80:h.y-80,dx=h.x-o.x,dy=ty-o.y,dq=h.flip<0?0:h.pr-o.pr,d=Math.hypot(dx,dy,dq);
    if(o.libre){o.vy+=.42;o.x+=o.vx;o.y+=o.vy;var s=solEn(o.x,o.y,o.pr);if(o.y>Math.min(s,FL)-12){o.y=Math.min(s,FL)-12;o.vy*=-.42;o.vx*=.7;}if(o.t>620&&o.k==="piece"){obj.splice(i,1);continue;}}
    if(h.st!=="mort"&&(!o.libre||o.t>16)){if(d<(o.k==="piece"?120:80)){o.x+=dx*.17;o.y+=dy*.17;o.pr+=dq*.17;}if(d<44){obj.splice(i,1);
      if(o.k==="piece"){S.pts+=10;stat.pts+=10;stat.pieces++;son("piece",null,{r:1+Math.min(.4,(stat.suiteP=(tk-(stat.tp||0)<40?(stat.suiteP||0)+1:0))*.05),var:.02,mini:.05});stat.tp=tk;}
      else if(o.k==="coeur"){if(h.hp<h.max)h.hp++;else points(50,h.x,h.y-230);son("coeur");for(var q=0;q<8;q++)P({x:h.x+(Math.random()-.5)*50,y:h.y-90,vx:(Math.random()-.5)*2,vy:-1-Math.random()*2,l:34,k:7});}
      else{points(300,h.x,h.y*(h.flip<0?4:1)-(h.flip<0?-120:230),"Rouleau secret");son("achat");}}}}h=h0;OFF=0;}

/* ---------- coffres et super pouvoirs ---------- */
var POUV=[{n:"Feu du dragon",z:"火",c:"#ff7a2c",t:780},{n:"Foudre",z:"雷",c:"#6fd0ff",t:780},{n:"Géant",z:"巨",c:"#8fd16a",t:660},{n:"Clones d’ombre",z:"分",c:"#b48cf0",t:780},{n:"Armure d’or",z:"金",c:"#ffd35a",t:600}],eclairs=[],dernierP=-1;
function coffre(x){obj.push({id:NID++,k:"coffre",x:x,y:FL-230,vx:0,vy:0,pr:48,t:0,libre:1});kj("宝！",x,FL-210,46,OR);son("bonus",x);}
function esprit(x){var k;do k=Math.floor(Math.random()*5);while(k===dernierP);dernierP=k;obj.push({id:NID++,k:"pouvoir",p:k,x:x,x0:x,y:FL-96,vx:0,vy:0,pr:48,t:0,libre:1});son("gong",x,{v:.35,r:1.5});}
function ouvreCoffre(q){var i=obj.indexOf(q),o0=OFF;if(i<0||q.t<20)return;obj.splice(i,1);OFF=q.pr;son("jarre",q.x);son("achat",q.x);fumee(q.x,FL-40,7);for(i=0;i<10+Math.min(8,S.n);i++)lache_obj("piece",q.x,FL-50,(Math.random()-.5)*8);if(Math.random()<.5)lache_obj("coeur",q.x,FL-50);points(150,q.x,FL-130,"Trésor");esprit(q.x+(q.x>h.x?60:-60));OFF=o0;}
/* renvoie vrai quand l'objet disparaît */
function tresor(o){var d=Math.hypot(h.x-o.x,(h.flip<0?0:h.pr-o.pr)*1.2);
  if(o.k==="coffre"){if(o.y<FL-14||o.vy){o.vy+=.5;o.y+=o.vy;if(o.y>=FL-14){o.y=FL-14;o.vy=Math.abs(o.vy)>3?-o.vy*.3:0;son("sol",o.x,{v:.35});}}if(d<48&&h.y>FL-60&&h.st!=="mort")ouvreCoffre(o);return false;}
  // l'esprit se promène : il faut l'attraper avant qu'il s'envole
  var u=o.t*.026;o.x=o.x0+Math.sin(u*1.3)*120;o.pr=49+Math.sin(u*2.1+1)*42;o.y=FL-86+Math.sin(u*3.4)*22;if(arene)o.x=clamp(o.x,arene.x0+70,arene.x1-70);if(o.t>780){fumee(o.x,o.y,5,.6);return true;}
  if(o.t>24&&d<52&&h.st!=="mort"&&h.y>FL-190){donne(o.p);return true;}return false;}
function donne(k){var p=POUV[k];if(h.pouv&&h.pouv.k===2&&k!==2)taillePerso(1);h.pouv={k:k,t:p.t,T:p.t};if(k===2)taillePerso(1.42);OFF=h.pr;kj(p.z,h.x,h.y-230,84,p.c);dit(p.n+" !",h.x,h.y-160,p.c);eclat(h.x,h.y-100,18,10,p.c);son("bonus");son("kiai");son("gong",null,{v:.5});sec=9;stop=8;}
function taillePerso(z){h.sz=(h.perso===3?1.1:h.perso===2?.97:1)*z;h.scarf=null;h.trail=[[],[]];}
function pouvoirTic(){var p=h.pouv;p.t--;if(h.st==="mort"||p.t<=0){if(p.k===2)taillePerso(1);h.pouv=null;fumee(h.x,h.y-90,8);son("menu");return;}if(p.k===0&&tk%3===0)P({x:h.x+(Math.random()-.5)*50,y:h.y-20-Math.random()*130,vx:(Math.random()-.5),vy:-1.6-Math.random()*1.6,l:22,k:8,c:Math.random()<.5?"#ff7a2c":"#ffc24a",r:4+Math.random()*5});if(p.k===2&&h.anim==="course"&&tk%20===0){sec=Math.max(sec,4);son("sol",null,{v:.25});}if(p.k===4&&tk%7===0)P({x:h.x+(Math.random()-.5)*70,y:h.y-20-Math.random()*150,vx:0,vy:-.6,l:26,k:7});}
function foudre(e,u){var l=[],x=e.x,q=e;foes.concat(bs?[bs]:[]).forEach(function(o){if(o!==e&&o.st!=="mort"&&o.st!=="absent"&&o.st!=="entree"&&o.alpha>.5&&Math.abs(o.x-e.x)<330)l.push(o);});l.sort(function(a,b){return Math.abs(a.x-x)-Math.abs(b.x-x);});var pts=[[Math.round(h.x+h.dir*50),Math.round(h.y-120+h.pr)],[Math.round(e.x),Math.round(e.y-110+e.pr)]];
  l.slice(0,3).forEach(function(o){pts.push([Math.round(o.x),Math.round(o.y-110+o.pr)]);var o0=OFF;OFF=o.pr;o.hp-=3;eclat(o.x,o.y-110,7,7,"#6fd0ff");if(o.hp<=0)bat(o);else if(!o.boss&&!o.T.dur&&o.st!=="sol"){o.st="touche";o.k=0;o.danger=0;o.enc=0;o.rate=1;anim(o,"touche",1);}OFF=o0;});eclairs.push({p:pts,l:12});if(NET===1)EV.push(["z",pts]);son("jet",e.x,{r:1.7,v:.7});}
/* ---------- une image de jeu (60 par seconde) ---------- */
function tic(){
  if(!H.length)return;if(NET===2){ticInvite();return;}
  tk++;H.forEach(function(a){if(a.flash>0)a.flash--;});if(stop>0){stop--;if(sec>0)sec*=.86;return;}if(ralenti>0){ralenti--;if(tk%3){return;}}
  ph++;if(phase==="intro"&&ph>80)phase="jeu";if(phase==="jeu"||phase==="intro")duree++;if(comboT>0&&--comboT===0)combo=0;
  var i,p;for(i=0;i<H.length;i++){h=H[i];I=h.I;E=h.E;OFF=h.pr;joueur();h.E={};releve(h);}h=H[moi];OFF=0;if(H.length>1)ecarte();
  foes.forEach(function(e){if(!pres(e.x,960))return;if(!e.cib||e.cib.st==="mort"||tk%50===e.id%50)e.cib=proche(e.x,1);h=H.indexOf(e.cib)<0?proche(e.x):e.cib;OFF=e.pr;foe(e);});OFF=0;foes=foes.filter(function(e){return !(e.st==="mort"&&e.k>60);});if(bs){if(!bs.cib||bs.cib.st==="mort"||tk%240===0&&bs.st==="chasse")bs.cib=proche(bs.x+(Math.random()-.5)*400);h=H.indexOf(bs.cib)<0?proche(bs.x):bs.cib;OFF=bs.pr;boss1(bs);OFF=0;}h=H[moi];
  if(arene&&tk%30===0)H.forEach(function(a){if(a.st!=="mort"&&(a.x<arene.x0-60||a.x>arene.x1+10)){a.x=clamp(a.x,arene.x0+90,arene.x1-90);a.scarf=null;}});
  if(phase!=="perdu"){salles();pieges();}h=H[moi];objets();
  tirs.forEach(function(t){t.t++;t.x+=t.vx;t.y+=t.vy;if(t.vp)t.pr=clamp(t.pr+t.vp,2,PMAX+4);OFF=t.pr;if(t.fini)return;
    if(t.moi){h=t.o&&H.indexOf(t.o)>=0?t.o:H[moi];foes.concat(bs?[bs]:[]).forEach(function(e){if(!t.fini&&e.st!=="mort"&&e.st!=="entree"&&e.alpha>.5&&Math.abs(e.x-t.x)<26*(e.sz||1)&&Math.abs(e.pr-t.pr)<(e.boss?44:26)&&t.y>e.y-230*(e.sz||1)){t.fini=1;var d=h.dir;h.dir=t.vx>0?1:-1;var pk=h.pouv?h.pouv.k:-1;cogne(e,(t.u||5)*(pk===0||pk===2?2:1),t.u?"etoile":"plonge");if(pk===1)foudre(e,2);h.dir=d;}});L.jarres.forEach(function(j){if(t.u&&!t.fini&&!j.ko&&Math.abs(j.x-t.x)<16&&Math.abs(j.pr-t.pr)<20&&t.y>FL-70){t.fini=1;casse(j);}});}
    else{if(t.t>7)foes.forEach(function(o){if(!t.fini&&o!==t.e&&o.st!=="mort"&&o.st!=="entre"&&o.y>=FL-4&&o.alpha>.6&&Math.abs(o.x-t.x)<18&&Math.abs(o.pr-t.pr)<18){t.fini=1;h=proche(o.x);entreEux(o,t);}});
      tous(function(){if(t.fini||t.moi)return;var haut=h.flip<0?[CE,CE+120]:[h.y-(h.anim==="balayette"?90:176),h.y-8];if(Math.abs(t.x-h.x)<22&&Math.abs(t.pr-h.pr)<19&&t.y>haut[0]&&t.y<haut[1]&&h.st!=="monte"){var r=recoit({d:1,x:t.x-t.vx*9,t:"tir",e:t.e});if(r==="pare"){t.moi=1;t.o=h;t.vx*=-1.4;t.vy=0;t.y=FL-118;}else if(r)t.fini=1;}});}
    if(!pres(t.x,900)||t.y<CE||t.y>FL||t.t>200)t.fini=1;for(var k=0;k<L.herses.length;k++)if(L.herses[k].o<.5&&Math.abs(t.x-L.herses[k].x+t.pr*PEN)<14)t.fini=1;});h=H[moi];OFF=0;tirs=tirs.filter(function(t){return !t.fini;});
  ondes.forEach(function(o){o.x+=o.v;o.l--;tous(function(){if(Math.abs(o.x-h.x)<22&&Math.abs(o.pr-h.pr)<34&&h.y>FL-16&&h.flip>0&&h.st!=="monte")recoit({d:1,x:o.x-o.v*9,t:"piege"});});if(o.x<L.boss.x0+40||o.x>L.boss.x1-20)o.l=0;});ondes=ondes.filter(function(o){return o.l>0;});
  effets();profondeur();
  H.forEach(function(a){a.wind=a.vx||0;Persos.step(a);});foes.forEach(function(e){if(pres(e.x,1000))Persos.step(e);});if(bs)Persos.step(bs);
  ambianceSon();
  if(phase==="gagne"){sortie=Math.min(1,sortie+.02);if(ph===30)H.forEach(function(a){if(a.st==="mort"){a.ko=1;releve(a);}});if(ph===60)H.forEach(function(a){a.I.g=a.I.d=a.I.garde=0;});if(ph>60&&ph<140)H.forEach(function(a){if(a.st==="garde")a.st="sol";});if(ph===120){jingle("victoire");}if(ph>=140)H.forEach(function(a){if(a.st!=="salut"&&a.st!=="mort"&&a.sol&&!a.att){a.vx=0;anim(a,"salut",1);a.st="salut";a.dos=1;}});if(ph===240)evt("gagne");}
  if(phase==="perdu"&&ph===100){if(S.vies>0){evt("vie");reprend(false);musique(S.info.zik);}else{jingle("defaite");evt("perdu");}}
}
function profondeur(){H.concat(foes,bs?[bs]:[]).forEach(function(c){var v=c.flip<0?0:c.pr;c.off=c.off==null?v:c.off+(v-c.off)*.4;});for(var i=eclairs.length-1;i>=0;i--)if(--eclairs[i].l<=0)eclairs.splice(i,1);}
function effets(){var i,p;for(i=par.length-1;i>=0;i--){p=par[i];p.x+=p.vx;p.y+=p.vy;if(p.k===0||p.k===5||p.k===6){p.vy+=p.k===6?.4:.28;var fs=p.f||FL-3;if(p.y>fs&&p.k!==0){p.y=fs;p.vy*=-.3;p.vx*=.6;}}else if(p.k!==7&&p.k!==8){p.vx*=.95;p.vy*=.95;}if(--p.l<=0)par.splice(i,1);}
  for(i=kan.length-1;i>=0;i--){p=kan[i];p.a++;if(--p.l<=0)kan.splice(i,1);}for(i=bub.length-1;i>=0;i--){p=bub[i];p.a++;if(--p.l<=0)bub.splice(i,1);}if(sec>0){sec*=.86;if(sec<.3)sec=0;}}
function commande(i,k,v){var a=H[i];if(!a)return;if(k==="garde"&&v&&!a.I.garde)a.E.garde=true;a.I[k]=v;}
function ambianceSon(){var chaud=arene||foes.some(function(e){return e.red>.5&&e.st!=="mort"&&Math.abs(e.x-h.x)<600;});if(chaud)calme=0;else calme++;Son.combat(chaud||calme<90?1:0);}
function musique(n){Son.theme(n);if(NET===1)EV.push(["m",n]);}
function jingle(n){Son.jingle(n);if(NET===1)EV.push(["g",n]);}
/* ---------- à plusieurs : l'hôte envoie des instantanés, les invités les suivent ---------- */
var envoie=function(){},tenu={},R1=function(v){return Math.round(v*10)/10;};
function perso1(a){return [R1(a.x),R1(a.y),a.dir,a.anim,R1(a.t),a.rate==null?1:a.rate,R1(a.wind||0)];}
function instant(){var m={k:tk,ph:phase,p:ph,se:R1(sec),pt:S.pts,vi:S.vies,co:combo,sr:serie,ar:arene?L.arenes.indexOf(arene):-1,vg:arene?arene.vg:0,bp:bossPret,so:R1(sortie),fr:stop>0||ralenti>0?1:0,du:duree,
    H:H.map(function(a){return perso1(a).concat([a.hp,a.max,a.st,Math.round(a.post),a.pm,a.flip,a.inv>0?1:0,a.dos?1:0,a.gT<=11?1:0,a.prise|0,a.pris0||0,a.flash,a.ko,R1(a.pr),a.pouv?a.pouv.k:-1,a.pouv?a.pouv.t:0,JOU[a.num]?JOU[a.num].tues||0:0]);}),
    F:foes.filter(function(e){return pres(e.x,1000);}).map(function(e){return perso1(e).concat([e.id,e.ty,R1(e.alpha),e.hp,e.max,e.st,R1(e.red||0),e.danger?1:0,R1(e.pr)]);}),
    B:bs?perso1(bs).concat([bs.look,bs.nom,R1(bs.alpha),bs.hp,bs.max,bs.st,Math.round(bs.sz*100)/100,bs.danger?1:0,R1(bs.pr)]):0,
    T:tirs.map(function(t){return [t.k,R1(t.x),R1(t.y),R1(t.vx),R1(t.vy),t.moi?1:0,t.t,R1(t.pr),t.vp||0];}),O:ondes.map(function(q){return [R1(q.x),q.v,R1(q.pr)];}),
    X:obj.filter(function(q){return !q.libre;}).map(function(q){return q.id;}),D:obj.filter(function(q){return q.libre;}).map(function(q){return [q.k,R1(q.x),R1(q.y),q.t,q.id,R1(q.pr),q.p||0];}),
    j:L.jarres.map(function(q){return q.ko?1:0;}),m:L.masques.map(function(q){return q.hp;}),s:L.stal.map(function(q){return [q.st,R1(q.y||0)];}),a:L.autels.map(function(q){return q.vu?1:0;}),h:L.herses.map(function(q){return Math.round(q.o*100)/100;}),ev:EV};EV=[];return m;}
function suis(c,q){c.tx=q[0];c.ty2=q[1];if(Math.abs(q[0]-c.x)>150||Math.abs(q[1]-c.y)>150){c.x=q[0];c.y=q[1];c.scarf=null;c.trail=[[],[]];}c.dir=q[2];if(c.anim!==q[3]){Persos.play(c,q[3],1);c.t=q[4];}else if(Math.abs(c.t-q[4])>5)c.t=q[4];c.rate=q[5];c.wind=q[6];}
function recoitInstant(m){
  if(!L||!H.length)return;if(Math.abs(tk-m.k)>4)tk=m.k;phase=m.ph;ph=m.p;sec=Math.max(sec,m.se);S.pts=m.pt;stat.pts=m.pt-(S.pts0||0);S.vies=m.vi;combo=m.co;serie=m.sr;arene=m.ar>=0?L.arenes[m.ar]:null;if(arene)arene.vg=m.vg;bossPret=m.bp;sortie=m.so;ralenti=m.fr;duree=m.du;
  m.H.forEach(function(q,i){var a=H[i];if(!a)return;suis(a,q);a.hp=q[7];a.max=q[8];a.st=q[9];a.post=q[10];a.pm=q[11];if(a.flip!==q[12]){a.flip=q[12];a.x=q[0];a.y=q[1];a.trail=[[],[]];}a.inv=q[13];a.dos=q[14];a.gT=q[15]?0:99;a.prise=q[16];a.pris0=q[17];a.flash=Math.max(a.flash,q[18]);a.ko=q[19];a.pr=q[20];if((a.pouv?a.pouv.k:-1)!==q[21]){var g0=a.pouv&&a.pouv.k===2;a.pouv=q[21]<0?null:{k:q[21],t:q[22],T:POUV[q[21]].t};if(g0!==(q[21]===2)){var hh=h;h=a;taillePerso(q[21]===2?1.42:1);h=hh;}}else if(a.pouv)a.pouv.t=q[22];if(JOU[i])JOU[i].tues=q[23];});
  var vus={};m.F.forEach(function(q){var id=q[7],e=foes.filter(function(f){return f.id===id;})[0];if(!e){e=mechant(q[8],q[0],q[2],0,0);e.id=id;e.y=q[1];Persos.play(e,q[3],1);foes.push(e);}vus[id]=1;suis(e,q);e.alpha=q[9];e.hp=q[10];e.max=q[11];e.st=q[12];e.red=q[13];e.danger=q[14];if(e.neuf==null){e.neuf=0;e.off=q[15];}e.pr=q[15];});foes=foes.filter(function(f){return vus[f.id];});
  if(m.B){var q=m.B;if(!bs){bs=Persos.mk("agent",q[0],q[1],q[2]);bs.boss=1;}bs.look=q[7];bs.nom=q[8];S.boss={nom:q[8]};bs.alpha=q[9];bs.hp=q[10];bs.max=q[11];bs.st=q[12];bs.sz=q[13];bs.danger=q[14];bs.pr=q[15];suis(bs,q);}else bs=null;
  tirs=m.T.map(function(q){return {k:q[0],x:q[1],y:q[2],vx:q[3],vy:q[4],moi:q[5],t:q[6],pr:q[7],vp:q[8]};});ondes=m.O.map(function(q){return {x:q[0],v:q[1],l:9,pr:q[2]};});
  var reste={};m.X.forEach(function(i){reste[i]=1;});obj=obj.filter(function(q){return !q.libre&&reste[q.id];}).concat(m.D.map(function(q){return {k:q[0],x:q[1],y:q[2],t:q[3],id:q[4],pr:q[5],p:q[6],libre:1};}));
  L.jarres.forEach(function(q,i){q.ko=m.j[i];});L.masques.forEach(function(q,i){q.hp=m.m[i];});L.stal.forEach(function(q,i){q.st=m.s[i][0];q.y=m.s[i][1];});L.autels.forEach(function(q,i){q.vu=m.a[i];});L.herses.forEach(function(q,i){q.o=m.h[i];});
  m.ev.forEach(function(e){var c=e[0];if(c==="s")son0(e[1],e[2],e[3]);else if(c==="k")kj(e[1],e[2],e[3],e[4],e[5]||null);else if(c==="d")dit(e[1],e[2],e[3],e[4]||null);else if(c==="e"){OFF=e[6];eclat(e[1],e[2],e[3],e[4],e[5]||null);OFF=0;}else if(c==="i"){OFF=e[5];encre(e[1],e[2],e[3],e[4]);OFF=0;}else if(c==="f"){OFF=e[5];fumee(e[1],e[2],e[3],e[4]);OFF=0;}else if(c==="z")eclairs.push({p:e[1],l:12});else if(c==="p")par.push(e[1]);else if(c==="b"){var w=e[2]<0?bs:H[e[2]];if(w)bub.push({k:e[1],x:w.x,y:w.y,a:0,l:e[5],s:e[6]||undefined,who:w,ox:e[3],oy:e[4]});}else if(c==="m")Son.theme(e[1]);else if(c==="g")Son.jingle(e[1]);});}
function ticInvite(){if(ralenti)return;tk++;ph++;H.forEach(function(a){if(a.flash>0)a.flash--;});
  H.concat(foes,bs?[bs]:[]).forEach(function(c){if(c.tx!=null){c.x+=(c.tx-c.x)*.42;c.y+=(c.ty2-c.y)*.5;}Persos.step(c);});tirs.forEach(function(t){t.x+=t.vx;t.y+=t.vy;t.pr+=t.vp||0;t.t++;});ondes.forEach(function(q){q.x+=q.v;});obj.forEach(function(q){q.t++;});
  L.lames.forEach(function(l){var Pp=Math.max(92,132-S.n*1.3),c=(tk+l.ph)%Pp,b=Pp-56;l.y=c<b?0:c<b+9?(c-b)/9:c<b+22?1:Math.max(0,1-(c-b-22)/28);l.v=c>b-13&&c<b;});L.jets.forEach(function(j){var c=(tk+j.ph)%150;j.on=c>96&&c<140?Math.min(1,(c-96)/6,(140-c)/8):0;j.av=c>70&&c<=96;});effets();profondeur();ambianceSon();}
/* mode : 0 seul, 1 hôte, 2 invité */
function reseau(mode,liste,rang,f){NET=mode;JOU=liste&&liste.length?liste:[{perso:S.perso||0,ach:S.ach,nom:""}];moi=rang||0;envoie=f||function(){};tenu={};EV=[];H=[];}
function part(i){var a=H[i];if(!a||i===0)return;fumee(a.x,FL-90,10);H.splice(i,1);JOU.splice(i,1);H.forEach(function(b,k){b.num=k;});foes.forEach(function(e){e.cib=null;});if(bs)bs.cib=null;if(!debout().length&&phase==="jeu"){h=H[0];S.vies++;h.hp=0;meurt();}h=H[moi];}
function parti(i){H.splice(i,1);JOU.splice(i,1);H.forEach(function(b,k){b.num=k;});if(i<moi)moi--;h=H[moi];}

/* ---------- affichage ---------- */
var vw=700,vh=430,SP={};
function taille(cv,w,H,dpr,port){var z=Math.min(H/(port?440:486),w/(port?600:760))*[1,1,.92,.86,.82][Math.min(4,JOU.length)];vw=w/z;vh=H/z;var k=Math.min(dpr,z*dpr>2?2/z:dpr)*S.q;cv.width=Math.round(w*k);cv.height=Math.round(H*k);S.k=k*z;S.z=z;S.u=clamp(w/760,1,1.5)/z;SP={};}
S.q=1;
function lin(g,x0,y0,x1,y1,c){var q=g.createLinearGradient(x0,y0,x1,y1);c.forEach(function(v,i){q.addColorStop(i/(c.length-1),v);});return q;}
function sprite(n,w,H,f){var s=SP[n];if(!s){s=SP[n]=document.createElement("canvas");var k=Math.max(1,S.k);s.width=Math.ceil(w*k);s.height=Math.ceil(H*k);var g=s.getContext("2d");g.scale(k,k);K.init(g);K.seed(n.length*13,0);f(g);s.w=w;s.h=H;}return s;}
function pose(g,s,x,y){g.drawImage(s,x-s.w/2,y-s.h,s.w,s.h);}
function trace(g,q,c,w,l){fill(g,q,0,c);if(w)line(g,q,w,1,{c:l||INK,j:.3});}
function jarre(j){return sprite("jarre"+j.v,52,64,function(g){g.translate(26,62);var q=M(-10,0).Q(-23,-12,-21,-28).Q(-18,-42,-10,-45).L(-12,-53).L(12,-53).L(10,-45).Q(18,-42,21,-28).Q(23,-12,10,0);trace(g,q,lin(g,-20,0,20,0,["#6c6661","#c9c2b8","#857e77","#4c4743"]),2.2);if(j.v===0){trace(g,M(-21.6,-26).Q(0,-20,21.6,-26).L(21.4,-18).Q(0,-12,-21.4,-18),"#9c2a34",1);}else if(j.v===1){g.fillStyle="#2a2624";g.font="19px "+KF;g.textAlign="center";g.fillText("酒",0,-17);}else{for(var i=0;i<5;i++)line(g,M(-17+i*8,-34).L(-13+i*8,-28).L(-17+i*8,-22),1.2,0,{c:"#2a2624",j:.2});}g.strokeStyle="rgba(255,255,255,.6)";g.lineWidth=2;g.beginPath();g.moveTo(-13,-34);g.quadraticCurveTo(-16,-24,-12,-14);g.stroke();});}
function caisse(c){return sprite("caisse"+c[2],c[1]+8,c[2]+8,function(g){var w=c[1],H=c[2];g.translate(4,6);trace(g,R4(0,0,w,H),lin(g,0,0,w,H,["#a89a88","#6f6458","#473f38"]),2.4);for(var i=1;i<5;i++)line(g,M(9,i*H/5).L(w-9,i*H/5),1,0,{c:"rgba(20,16,14,.6)",j:.3});trace(g,M(9,H-20).L(w-20,9).L(w-9,9).L(w-9,20).L(20,H-9).L(9,H-9),"#8e8172",1.4);[[0,0,w,9],[0,H-9,w,9],[0,9,9,H-18],[w-9,9,9,H-18]].forEach(function(b){trace(g,R4(b[0],b[1],b[2],b[3]),lin(g,0,b[1],0,b[1]+b[3],["#b3a593","#7d7165"]),1.4);});});}
function sAutel(on){return sprite("autel"+(on?1:0),110,170,function(g){g.translate(55,166);trace(g,R4(-36,-16,72,16),lin(g,0,-16,0,0,["#b9b2a8","#6b645c"]),2);trace(g,R4(-28,-26,56,10),"#8d857b",1.6);[-24,16].forEach(function(x){trace(g,R4(x,-108,8,82),lin(g,x,0,x+8,0,["#7e1420","#c8283a","#5e0d18"]),1.6);});trace(g,R4(-20,-84,40,58),on?"#ffe9b8":"#3b3633",1.6);g.fillStyle=on?"#8e1a28":"#8d857b";g.font="26px "+KF;g.textAlign="center";g.fillText("守",0,-46);trace(g,M(-50,-108).Q(-26,-116,-18,-134).L(18,-134).Q(26,-116,50,-108).L(44,-101).L(-44,-101),lin(g,0,-134,0,-101,["#4c4743","#26221f"]),2);trace(g,R4(-21,-140,42,7),"#7e1420",1.4);});}
function sMasque(){return sprite("masque",90,196,function(g){g.translate(45,194);trace(g,R4(-6,-92,12,92),lin(g,-6,0,6,0,["#6f6458","#a89a88","#473f38"]),1.8);trace(g,R4(-18,-8,36,8),"#6f6458",1.6);[-1,1].forEach(function(s){trace(g,M(s*14,-150).Q(s*34,-160,s*28,-186).Q(s*20,-168,s*6,-160),"#f4ead2",1.6);});trace(g,M(-30,-134).C(-30,-164,30,-164,30,-134).C(32,-104,16,-84,0,-82).C(-16,-84,-32,-104,-30,-134),lin(g,-30,-160,30,-84,["#d0293a","#8e1a28","#4a0c14"]),2.4);[-1,1].forEach(function(s){K.solid(g,M(s*5,-128).L(s*24,-138).L(s*22,-124));fill(g,oval(s*14,-129,2.6,2.6),0,"#ffd84a");});K.solid(g,oval(0,-104,13,10));for(var i=0;i<4;i++)fill(g,M(-9+i*5,-112).L(-5+i*5,-112).L(-7+i*5,-105),0,"#fff");});}
function sPic(){return sprite("pic",22,92,function(g){g.translate(11,91);var q=M(-8,0).L(0,-88).L(8,0);trace(g,q,lin(g,-8,0,8,0,["#f7f6f2","#cfccc6","#6f6b66"]),1.5);});}
function sStal(s){return sprite("stal"+s.h+S.info.l,40,s.h+6,function(g){g.translate(20,2);var gl=S.info.l===5,cr=S.info.l===6;trace(g,M(-14,0).L(-6,s.h*.5).L(0,s.h).L(7,s.h*.46).L(14,0),lin(g,-14,0,14,0,cr?["#d7f7ff","#5fc3df","#1f5a6e"]:gl?["#ffffff","#d3e6ee","#8fb0be"]:["#a59e96","#6d6660","#3a3531"]),1.8);});}
function piece(g,o){var w=Math.abs(Math.cos(o.t*.09))*9+1.4,y=o.y+(o.libre?0:Math.sin(o.t*.07)*3);g.save();g.translate(o.x,y);g.fillStyle="rgba(255,214,110,.22)";g.beginPath();g.arc(0,0,16,0,T);g.fill();g.fillStyle="#7c5510";g.beginPath();g.ellipse(1,0,w+1.2,10.2,0,0,T);g.fill();g.fillStyle=OR;g.beginPath();g.ellipse(0,0,w,9.4,0,0,T);g.fill();g.fillStyle="#ffe9a4";g.beginPath();g.ellipse(-w*.25,-1,w*.55,6.6,0,0,T);g.fill();g.fillStyle="#6b480c";g.fillRect(-w*.3,-2.8,w*.6,5.6);g.restore();}
function coeur(g,x,y,z,p,c){g.beginPath();g.moveTo(x,y+z*.95);g.bezierCurveTo(x-z*1.6,y-z*.1,x-z*.95,y-z*1.1,x,y-z*.38);g.bezierCurveTo(x+z*.95,y-z*1.1,x+z*1.6,y-z*.1,x,y+z*.95);g.closePath();g.fillStyle=p?c||ROUGE:"rgba(20,18,18,.55)";g.fill();g.lineWidth=Math.max(1.2,z*.2);g.strokeStyle=p?"#3a0a10":"rgba(255,255,255,.65)";g.stroke();if(p){g.fillStyle="rgba(255,255,255,.55)";g.beginPath();g.ellipse(x-z*.42,y-z*.32,z*.2,z*.13,-.6,0,T);g.fill();}}
function texte(g,s,x,y,z,al,c,o,f){g.font=(z*.86)+"px "+(f||SERRE);g.textAlign=al||"left";g.textBaseline="middle";g.lineJoin="round";if(o!==0){g.strokeStyle=o||"rgba(251,250,247,.95)";g.lineWidth=z*.28;g.strokeText(s,x,y);}g.fillStyle=c||INK;g.fillText(s,x,y);}
function kanji(g,k){var a=k.a,p=Math.min(1,a/5),z=k.z*(1.45-.45*p);g.save();g.globalAlpha=Math.min(1,k.l/12)*Math.min(1,a/2);g.translate(clamp(k.x,cam+40,cam+vw-40),Math.max(k.z*.6+CE,k.y)-a*(k.t?.7:.25));g.rotate(k.r);if(k.t){texte(g,k.t,0,0,z,"center",k.c===OR?"#8a5a08":k.c);}else{g.font=z+"px "+KF;g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";g.strokeStyle=k.c?"#17110f":PAPER;g.lineWidth=z*.26;g.strokeText(k.s,0,0);if(k.c){g.strokeStyle=PAPER;g.lineWidth=z*.1;g.strokeText(k.s,0,0);}g.fillStyle=k.c||INK;g.fillText(k.s,0,0);}g.restore();}
function sCoffre(g,o){var s=sprite("coffre",84,70,function(q){q.translate(42,66);trace(q,R4(-32,-30,64,30),lin(q,0,-30,0,0,["#a5522a","#5e2814"]),2.4);trace(q,M(-34,-30).C(-34,-54,34,-54,34,-30),lin(q,0,-52,0,-30,["#c66a36","#7a3519"]),2.4);[-24,18].forEach(function(x){trace(q,R4(x,-48,7,48),lin(q,x,0,x+7,0,["#b98420","#ffe08a","#9a6a14"]),1.3);});trace(q,R4(-34,-33,68,6),lin(q,0,-33,0,-27,["#ffe08a","#a8741a"]),1.3);trace(q,R4(-7,-36,14,15),"#ffd35a",1.6);fill(q,oval(0,-29,2.4,3),0,INK);});var u=1+Math.sin(tk*.1)*.02,q=g.createRadialGradient(o.x,o.y-24,6,o.x,o.y-24,74);q.addColorStop(0,"rgba(255,220,120,.5)");q.addColorStop(1,"rgba(255,220,120,0)");g.fillStyle=q;g.fillRect(o.x-76,o.y-100,152,152);g.drawImage(s,o.x-42*u,o.y+14-70*u,84*u,70*u);}
function sPouvoir(g,o){var p=POUV[o.p],q=g.createRadialGradient(o.x,o.y,4,o.x,o.y,56);q.addColorStop(0,p.c);q.addColorStop(.35,p.c);q.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle="rgba(8,6,8,.3)";g.beginPath();g.ellipse(o.x,FL+4,20,4,0,0,T);g.fill();if(o.t>640&&tk%14<6)return;g.globalAlpha=.75;g.fillStyle=q;g.beginPath();g.arc(o.x,o.y,56,0,T);g.fill();g.globalAlpha=1;for(var i=0;i<3;i++){var a=tk*.07+i*T/3;g.fillStyle="#fff";g.beginPath();g.arc(o.x+Math.cos(a)*32,o.y+Math.sin(a)*13,3,0,T);g.fill();}g.fillStyle="#17110f";g.strokeStyle="#fff";g.lineWidth=2.6;g.beginPath();g.arc(o.x,o.y,20,0,T);g.fill();g.stroke();g.font="24px "+KF;g.textAlign="center";g.textBaseline="middle";g.fillStyle=p.c;g.fillText(p.z,o.x,o.y+1);}
/* le héros, avec l'aura de son pouvoir */
function heroine(g,a){var p=a.pouv;if(!p){Persos.ninja(g,a);return;}var c=POUV[p.k].c,z=a.sz||1,cy=a.flip<0?a.y+90:a.y-96*z,fin=p.t<150&&tk%16<7;if(!fin){var q=g.createRadialGradient(a.x,cy,12,a.x,cy,128*z);q.addColorStop(0,c);q.addColorStop(1,"rgba(255,255,255,0)");g.globalAlpha=.42+.1*Math.sin(tk*.2);g.fillStyle=q;g.beginPath();g.arc(a.x,cy,128*z,0,T);g.fill();g.globalAlpha=1;}
  if(p.k===3){var al=.4;[-1,1].forEach(function(s){g.save();g.translate(s*(86+Math.sin(tk*.08+s)*6),s*3);g.globalAlpha=al;Persos.ninja(g,a);g.restore();});}
  Persos.ninja(g,a);if(p.k===4&&!fin){g.strokeStyle=c;g.lineWidth=3.4;g.beginPath();g.ellipse(a.x,cy,66*z,106*z,0,0,T);g.stroke();g.strokeStyle="rgba(255,255,255,.7)";g.lineWidth=1.4;g.stroke();}}
function herse(g,H,p){p=p||0;if(p){g.save();g.translate(-p*PEN,p);if(H.o<1){g.save();g.beginPath();g.rect(H.x-26,CE-p-2,66,p+4);g.clip();var s0=SP.herse;if(s0)g.drawImage(s0,H.x-26,CE-p-2-150-H.o*200,s0.w,s0.h);g.restore();}herse(g,H,0);g.restore();return;}var o=H.o,x=H.x;if(o>=1&&H!==L.herses[L.herses.length-1]){g.fillStyle="rgba(20,18,18,.55)";for(var i=0;i<3;i++)g.fillRect(x-14+i*18,CE,5,12);return;}var h0=FL-CE,y=CE-o*(h0-14);g.save();g.beginPath();g.rect(x-26,CE,66,h0);g.clip();var s=sprite("herse",64,h0+14,function(q){for(var k=0;k<7;k++)trace(q,R4(3,18+k*42,56,7),lin(q,0,18+k*42,0,25+k*42,["#a89a88","#5c5249"]),1.4);for(var i=0;i<3;i++){trace(q,M(8+i*18,0).L(8+i*18,h0-14).L(13+i*18,h0+4).L(18+i*18,h0-14).L(18+i*18,0),lin(q,8+i*18,0,18+i*18,0,["#6f6458","#c0b2a0","#4a413a"]),1.7);}trace(q,R4(2,h0*.42,60,12),"#8e1a28",1.6);});g.drawImage(s,x-26,y,s.w,s.h);g.restore();}
function lame(g,l){var y=CE+l.y*(236+l.pr);var m=sprite("lameM",76,20,function(q){trace(q,R4(3,2,70,15),lin(q,0,2,0,17,["#8a8580","#3c3835"]),1.8);});g.drawImage(m,l.x-38,CE-2,m.w,m.h);if(l.y>0){g.strokeStyle="#2a2624";g.lineWidth=3;g.beginPath();[-22,22].forEach(function(s){g.moveTo(l.x+s,CE+12);g.lineTo(l.x+s,y+8);});g.stroke();}var s=sprite("lame",72,66,function(q){q.translate(36,2);trace(q,M(-32,2).L(32,2).L(32,32).L(-32,58),lin(q,0,0,0,56,["#6f6b66","#e9e7e2","#ffffff"]),2.2);line(q,M(-31,50).L(31,25),1.2,0,{c:"rgba(60,60,66,.6)",j:.1});}),dx=l.v?(Math.random()-.5)*2.6:0;g.drawImage(s,l.x-36+dx,y+2,s.w,s.h);}
function jet(g,j){g.fillStyle="#1c1816";g.fillRect(j.x-24,FL-3,48,6);g.fillStyle="#6b645c";for(var i=0;i<5;i++)g.fillRect(j.x-21+i*9.4,FL-3,3,5);var fr=S.info.l===7||S.info.l===8||S.info.l===9||S.info.c===2;if(j.av){g.globalAlpha=.5+.3*Math.sin(tk*.6);g.fillStyle=fr?"#ff8a2c":"#e8f2f4";g.beginPath();g.ellipse(j.x,FL-6,16,5,0,0,T);g.fill();g.globalAlpha=1;}
  if(j.on){var H=196*j.on,q=function(w,c,s){g.fillStyle=c;g.beginPath();g.moveTo(j.x-w,FL-2);for(var i=1;i<=8;i++){var t=i/8;g.lineTo(j.x-w*(1-t*.5)+Math.sin(tk*.5+i*1.7+s)*5*t,FL-2-H*t);}for(i=8;i>=1;i--){t=i/8;g.lineTo(j.x+w*(1-t*.5)+Math.sin(tk*.5+i*1.4+s+2)*5*t,FL-2-H*t*.97);}g.lineTo(j.x+w,FL-2);g.fill();};if(fr){q(22,"rgba(224,72,24,.85)",0);q(15,"rgba(255,150,50,.95)",1);q(7,"#ffeab0",2);}else{q(24,"rgba(236,242,244,.55)",0);q(16,"rgba(248,251,252,.75)",1);q(8,"#fff",2);}}}
function pit(g,p){var w=p[1]-p[0],d=PROF*PEN,y1=FL+PROF;g.save();g.beginPath();g.moveTo(p[0],FL-1);g.lineTo(p[1],FL-1);g.lineTo(p[1]-d,y1);g.lineTo(p[1]-d,BOT);g.lineTo(p[0]-d,BOT);g.lineTo(p[0]-d,y1);g.closePath();g.clip();g.fillStyle=lin(g,0,FL,0,FL+150,["#0d0a09","#030202"]);g.fillRect(p[0]-d,FL-1,w+d,BOT-FL+1);
  g.fillStyle=lin(g,0,FL,0,FL+44,["#6a625a","#17120f"]);g.fillRect(p[0]-d,FL,w+d,44);g.strokeStyle="rgba(10,8,8,.6)";g.lineWidth=1.4;g.beginPath();for(var y=11;y<44;y+=11){g.moveTo(p[0]-d,FL+y);g.lineTo(p[1],FL+y);}g.stroke();
  g.fillStyle=lin(g,p[0]-d,0,p[0]+30,0,["#3a332e","#120e0c"]);g.beginPath();g.moveTo(p[0],FL);g.lineTo(p[0]-d,y1);g.lineTo(p[0]-d,BOT);g.lineTo(p[0]-d+30,BOT);g.lineTo(p[0]+18,FL+44);g.closePath();g.fill();
  var s=sPic();[[34,.44],[62,.54],[94,.66]].forEach(function(q){for(var x=p[0]-q[0]*PEN+8;x<p[1]-q[0]*PEN;x+=15*q[1]*2)g.drawImage(s,x-11*q[1],FL+q[0]+26-92*q[1]*.62,22*q[1],92*q[1]);});g.fillStyle=lin(g,0,FL+60,0,FL+150,["rgba(3,2,2,0)","rgba(3,2,2,.92)"]);g.fillRect(p[0]-d,FL+60,w+d,BOT);g.restore();
  g.strokeStyle="#0c0a09";g.lineWidth=2.6;g.beginPath();g.moveTo(p[0]-d,BOT);g.lineTo(p[0]-d,y1);g.lineTo(p[0],FL-1);g.lineTo(p[1],FL-1);g.lineTo(p[1]-d,y1);g.lineTo(p[1]-d,BOT);g.stroke();}
function ambiance(g){var l=S.info.l,c=S.info.c,k=l===5?"neige":c===1&&[2,6,8].indexOf(l)<0?(l===7?"braises":"pluie"):l===3||l===0&&c===0?"petales":l===7?"braises":l===4?"pluie":l===6?"lueurs":c===2?"cendres":"",i,p,x,y;if(!k)return;var nb=k==="pluie"?56:k==="neige"?52:26;if(!amb.length)for(i=0;i<nb;i++)amb.push([Math.random(),Math.random(),Math.random()]);
  g.save();if(k==="pluie"){g.strokeStyle="rgba(226,236,244,.42)";g.lineWidth=1.3;g.beginPath();for(i=0;i<nb;i++){p=amb[i];y=((p[1]*vh+tk*(10+p[2]*5))%(vh+40))-20;x=((p[0]*vw*1.2-tk*2.8-cam*(.4+p[2]*.6))%(vw+60)+vw+60)%(vw+60)-30;g.moveTo(x,y);g.lineTo(x-5,y+19);}g.stroke();}
  else for(i=0;i<amb.length;i++){p=amb[i];var up=k==="braises"||k==="lueurs"?-1:1,vit=k==="neige"?1.2:k==="petales"?.9:k==="lueurs"?.2:.8;y=(((p[1]*vh+up*tk*vit*(.6+p[2]))%(vh+20))+vh+20)%(vh+20)-10;x=((p[0]*vw+Math.sin(tk*.02+p[2]*9)*22-tk*(c===1?1.6:.2)-cam*(.5+p[2]*.6))%(vw+20)+vw+20)%(vw+20)-10;
    if(k==="petales"){g.fillStyle=l===3?["#f3bcc6","#fbe3e6","#e79cac"][i%3]:["#6f6a62","#d0293a","#8b857b"][i%3];g.beginPath();g.ellipse(x,y,4.6,2.4,tk*.03+p[2]*9,0,T);g.fill();}else if(k==="braises"){g.fillStyle="rgba(255,"+(120+i%3*40)+",50,"+(.5+.4*Math.sin(tk*.1+i))+")";g.beginPath();g.arc(x,y,1.2+p[2]*1.6,0,T);g.fill();}else if(k==="lueurs"){g.fillStyle="rgba(140,232,255,"+(.3+.3*Math.sin(tk*.04+i))+")";g.beginPath();g.arc(x,y,1.2+p[2]*2,0,T);g.fill();}else{g.fillStyle=k==="neige"?"#fff":"rgba(30,20,20,.55)";g.beginPath();g.arc(x,y,1.4+p[2]*2.2,0,T);g.fill();}}
  g.restore();}
var AIDE={1:[[200,560,"Avance vers la droite. Les ennemis ne t’ont pas encore vu."],[560,1000,"Sabres : tranche. Trois coups s’enchaînent."],[1000,1500,"Casse les jarres : pièces et cœurs. Saut : appuie deux fois."],[1500,2600,"Garde : tiens pour bloquer. Appuie juste avant le coup pour parer."],[2600,3300,"Plafond : cache-toi, puis Sabres pour une attaque surprise."]],2:[[300,1100,"Ennemi en garde ? Un coup de Poing brise sa défense."],[1100,1900,"Balayette : fait tomber l’ennemi."]],4:[[300,1200,"危 en rouge : impossible à bloquer. Saute !"]]};
function bande(g,im,v,top){if(!im)return;var W=im.width||im.naturalWidth,H=im.height,r=W/TW,off=((cam*v)%TW+TW)%TW,x=0,y=(top-TOP)*r,sh=Math.min(H-y,vh*r);while(x<vw){var d=Math.min(vw-x,TW-off);g.drawImage(im,off*r,y,Math.max(1,d*r),sh,x,0,d+.6,sh/r);x+=d;off=0;}}
function dessine(cv){
  if(!H.length)return;
  var g=cv.getContext("2d"),k=S.k,i;Persos.image();K.init(g);g.setTransform(k,0,0,k,0,0);g.globalAlpha=1;g.globalCompositeOperation="source-over";
  var but=clamp(h.x+h.dir*50-vw/2,0,L.W-vw),A=arene?[arene.x0,arene.x1]:bossPret?[L.boss.x0,L.boss.x1+50]:null;if(A){var lg=A[1]-A[0];but=lg<=vw?(A[0]+A[1])/2-vw/2:clamp(bs&&bs.st!=="mort"?(h.x+bs.x)/2-vw/2:but,A[0]-20,A[1]+20-vw);but=clamp(but,0,L.W-vw);}cam+=(but-cam)*.09;if(tk<3)cam=but;
  var top=clamp(FL+PMAX+4-(vh-(S.bas||0)/S.z),TOP,6),sx=sec?(Math.random()-.5)*sec:0,sy=sec?(Math.random()-.5)*sec*.7:0;
  g.fillStyle="#1a1614";g.fillRect(0,0,vw,vh);bande(g,D.im.loin,.14,top);bande(g,D.im.moyen,.45,top);
  g.save();g.translate(sx,sy);bande(g,D.im.proche,1,top);g.restore();g.save();g.translate(-cam+sx,-top+sy);
  var vu=function(x,m){return x>cam-(m||120)&&x<cam+vw+(m||120);};
  var Z=[],met=function(p,f){Z.push({p:p,f:f});},a2=function(dy,f){return function(){g.save();g.translate(0,dy);f();g.restore();};};
  // au ras du sol : fosses, zones de danger, ombres
  L.pits.forEach(function(p){if(vu(p[0],340))pit(g,p);});
  foes.concat(bs?[bs]:[]).forEach(function(e){if(!e.danger||!vu(e.x,400))return;var l=e.st==="special"?620:e.ty==="L"?215:190,y=FL+e.pr;g.fillStyle="rgba(208,41,58,"+(.2+.12*Math.sin(tk*.5))+")";g.beginPath();g.moveTo(e.x+18*PEN,y-18);g.lineTo(e.x+e.dir*l+18*PEN,y-18);g.lineTo(e.x+e.dir*l-18*PEN,y+18);g.lineTo(e.x-18*PEN,y+18);g.closePath();g.fill();});
  L.lames.forEach(function(l){if(vu(l.x)){g.fillStyle=l.v||l.y>0?"rgba(208,41,58,.34)":"rgba(10,8,8,.34)";g.beginPath();g.ellipse(l.x,FL+l.pr+1,36,7,0,0,T);g.fill();}});
  L.stal.forEach(function(s){if(vu(s.x)&&(s.st===1||s.st===2)){g.fillStyle="rgba(10,8,8,.5)";g.beginPath();g.ellipse(s.x,FL+s.pr+1,17,4.4,0,0,T);g.fill();}});
  tirs.forEach(function(t){if(vu(t.x)){g.fillStyle="rgba(8,6,8,.3)";g.beginPath();g.ellipse(t.x,FL+t.pr+3,13,2.6,0,0,T);g.fill();}});
  foes.concat(bs?[bs]:[],H).forEach(function(c){var ami=c.kind==="ninja";if(c.alpha<=0||!vu(c.x))return;var s=ami?solEn(c.x,c.flip<0?FL:c.y,c.pr):FL;if(s>800)return;var u=(c.flip<0?.5:Math.max(.35,1-(s-c.y)/260))*(c.sz||1);g.fillStyle="rgba(8,6,8,"+(.44*c.alpha)+")";g.beginPath();g.ellipse(c.x+3,s+4+c.pr,46*u,7*u,0,0,T);g.fill();if(ami&&H.length>1){g.strokeStyle=PERSO[c.perso].col;g.lineWidth=2.6;g.beginPath();g.ellipse(c.x+3,s+4+c.pr,40*u,7.4*u,0,0,T);g.stroke();}});
  // tout le reste, du fond vers l'avant
  L.autels.forEach(function(a){if(vu(a.x))met(-3,function(){if(a.vu){var q=g.createRadialGradient(a.x,FL-60,4,a.x,FL-60,110);q.addColorStop(0,"rgba(255,206,120,.5)");q.addColorStop(1,"rgba(255,206,120,0)");g.fillStyle=q;g.fillRect(a.x-110,FL-170,220,220);}pose(g,sAutel(a.vu),a.x,FL+6);});});
  met(-4,function(){var X=L.porte;if(vu(X)){K.seed(530,0);var pt=M(X-46,FL).L(X-46,FL-150).Q(X-44,FL-208,X,FL-210).Q(X+44,FL-208,X+46,FL-150).L(X+46,FL);fill(g,pt,0,sortie?"#fffbe8":"#3a3431");line(g,pt,3,0,{c:INK,j:.3});if(sortie){g.save();g.globalAlpha=sortie*.8;var q=g.createRadialGradient(X,FL-100,10,X,FL-100,210);q.addColorStop(0,"rgba(255,240,190,.8)");q.addColorStop(1,"rgba(255,240,190,0)");g.fillStyle=q;g.fillRect(X-210,FL-310,420,312);g.restore();}}});
  L.crates.forEach(function(c){if(vu(c[0],200))met(c[3]+10,function(){var s=caisse(c);g.fillStyle="rgba(8,6,8,.35)";g.beginPath();g.ellipse(c[0]+c[1]/2,FL+c[3]+13,c[1]*.62,8,0,0,T);g.fill();g.drawImage(s,c[0]-4,FL-c[2]-6+c[3]+14,s.w,s.h);});});
  L.jets.forEach(function(j){if(vu(j.x))met(j.pr,a2(j.pr,function(){jet(g,j);}));});
  L.stal.forEach(function(s){if(!vu(s.x)||s.st===3)return;var y=s.st===2?s.y:0;met(s.st===2?s.pr:-2,function(){var q=sStal(s);g.drawImage(q,s.x-20+(s.st===1?(Math.random()-.5)*4:0),CE-3+y+s.pr*Math.min(1,y/(FL-CE-s.h)),q.w,q.h);});});
  L.masques.forEach(function(m){if(m.hp>0&&vu(m.x))met(m.pr,a2(m.pr,function(){pose(g,sMasque(),m.x+(m.tr?(Math.random()-.5)*5:0),FL+2);}));});
  L.jarres.forEach(function(j){if(!j.ko&&vu(j.x))met(j.pr,function(){g.fillStyle="rgba(8,6,8,.36)";g.beginPath();g.ellipse(j.x+2,FL+j.pr+2,24,5,0,0,T);g.fill();pose(g,jarre(j),j.x,FL+3+j.pr);});});
  L.lames.forEach(function(l){if(vu(l.x))met(l.y>.15?l.pr:-2,function(){lame(g,l);});});
  L.herses.forEach(function(H){if(vu(H.x,160))[0,31,62,93].forEach(function(p,n){if(n&&H.o>=1)return;met(p,function(){herse(g,H,p);});});});
  foes.forEach(function(e){if(e.ty!=="A"||e.alpha<=0||e.st==="sol"||e.st==="mort"||e.st==="touche"||e.st==="sonne"||!vu(e.x,400))return;met(e.pr-1,a2(e.off,function(){var t=Persos.torch(e),r=e.red>.5,Z=r?200:300;g.save();g.translate(t.x,t.y);g.scale(e.dir,1);g.rotate(t.a+.05);var q=g.createLinearGradient(0,0,Z,0);q.addColorStop(0,r?"rgba(255,120,96,.6)":"rgba(255,246,206,.66)");q.addColorStop(1,r?"rgba(255,120,96,0)":"rgba(255,246,206,0)");g.fillStyle=q;g.beginPath();g.moveTo(0,-5);g.lineTo(Z,-Z*.25);g.lineTo(Z,Z*.25);g.lineTo(0,5);g.fill();g.restore();}));});
  obj.forEach(function(o){if(!vu(o.x))return;met(o.pr,a2(o.k==="rouleau"?0:o.pr,function(){if(o.k==="piece")piece(g,o);else if(o.k==="coeur"){var z=11+Math.sin(o.t*.12)*1.4;g.fillStyle="rgba(208,41,58,.22)";g.beginPath();g.arc(o.x,o.y-4,21,0,T);g.fill();coeur(g,o.x,o.y-4,z,1);}else if(o.k==="coffre")sCoffre(g,o);else if(o.k==="pouvoir")sPouvoir(g,o);else{g.save();g.translate(o.x,o.y+Math.sin(o.t*.06)*3);g.fillStyle="rgba(255,214,110,.3)";g.beginPath();g.arc(0,0,24,0,T);g.fill();trace(g,R4(-13,-9,26,18),"#f4ead2",1.6);trace(g,R4(-17,-11,5,22),"#8e1a28",1.4);trace(g,R4(12,-11,5,22),"#8e1a28",1.4);line(g,M(-7,-3).L(7,-3),1.4);line(g,M(-7,3).L(5,3),1.4);g.restore();}}));});
  foes.concat(bs?[bs]:[]).forEach(function(e){if(e.alpha<=0||!vu(e.x,160))return;met(e.st==="mort"||e.st==="sol"?e.pr-6:e.pr,a2(e.off,function(){if(e.danger){var q=g.createRadialGradient(e.x,e.y-100,10,e.x,e.y-100,150);q.addColorStop(0,"rgba(230,30,40,"+(.4+.15*Math.sin(tk*.5))+")");q.addColorStop(1,"rgba(230,30,40,0)");g.fillStyle=q;g.fillRect(e.x-150,e.y-250,300,250);}g.save();g.globalAlpha=e.alpha;Persos.agent(g,e);g.restore();
    if(e.st==="sonne")for(i=0;i<3;i++){var a=tk*.12+i*T/3;g.fillStyle=OR;g.strokeStyle="#5a3c08";g.lineWidth=1;g.beginPath();for(var s=0;s<10;s++){var b=s*T/10-T/4,rr=s%2?2.6:6;g.lineTo(e.x+e.dir*8+Math.cos(a)*24+Math.cos(b)*rr,e.y-206*e.sz+Math.sin(a)*7+Math.sin(b)*rr);}g.closePath();g.fill();g.stroke();}
    if(!e.boss&&e.st!=="mort"&&e.hp>0&&(e.hp<e.max||e.red>.4)){var hy=e.y-(e.st==="sol"?92:214)*e.sz,v=Math.ceil(e.hp/2),mv=Math.ceil(e.max/2);if(mv<=7)for(i=0;i<mv;i++)coeur(g,e.x-(mv-1)*6+i*12,hy,4.8,i<v,"#f4f1ea");else{g.fillStyle="rgba(16,12,12,.8)";g.fillRect(e.x-37,hy-4,74,8);g.fillStyle="#f4f1ea";g.fillRect(e.x-35,hy-2.4,70*e.hp/e.max,4.8);}}
    if(e.st==="couvre"){g.strokeStyle="rgba(251,250,247,.9)";g.lineWidth=5;g.beginPath();g.arc(e.x+e.dir*8,e.y-104*e.sz,72*e.sz,e.dir>0?-.7:Math.PI-.7,e.dir>0?.7:Math.PI+.7);g.stroke();g.strokeStyle="rgba(23,23,26,.85)";g.lineWidth=1.8;g.stroke();}}));});
  H.forEach(function(a){if(!vu(a.x,260))return;met(a.pr+(a===h?.5:0),a2(a.off,function(){var col=PERSO[a.perso].col;if(!(a.inv>0&&a.st!=="aie"&&a.st!=="mort"&&tk%8<3))heroine(g,a);
    if(a.st==="garde"){var pf=a.gT<=11;g.strokeStyle=pf?OR:"rgba(251,250,247,.85)";g.lineWidth=pf?7:4.4;g.beginPath();g.arc(a.x+a.dir*6,a.y-104,78,a.dir>0?-.72:Math.PI-.72,a.dir>0?.72:Math.PI+.72);g.stroke();}
    if(a.st!=="mort"&&(a.st==="garde"||a.st==="brise"||a.post<a.pm*.98)){var f=a.post/a.pm;g.fillStyle="rgba(16,12,12,.75)";g.fillRect(a.x-32,a.y+10,64,7);g.fillStyle=f<.35?ROUGE:OR;g.fillRect(a.x-30,a.y+11.6,60*f,3.8);}
    if(a.flip<0){g.strokeStyle="rgba(20,18,18,.6)";g.lineWidth=6;g.beginPath();g.arc(a.x-54,CE+34,11,0,T);g.stroke();g.strokeStyle=a.prise<80?ROUGE:"#fff";g.lineWidth=3.6;g.beginPath();g.arc(a.x-54,CE+34,11,-Math.PI/2,-Math.PI/2+T*a.prise/a.pris0);g.stroke();}
    if(H.length>1){var ty=a.flip<0?CE+232:a.st==="mort"?a.y-70:a.y-216;g.fillStyle=col;g.strokeStyle="#fff";g.lineWidth=2.4;g.beginPath();g.moveTo(a.x-9,ty-12);g.lineTo(a.x+9,ty-12);g.lineTo(a.x,ty);g.closePath();g.stroke();g.fill();if(a!==h)texte(g,a.nom||PERSO[a.perso].nom,a.x,ty-24-(a.num%2)*14,15,"center","#fff","rgba(16,12,12,.85)");
      if(a.st==="mort"&&a.ko>0){g.strokeStyle="rgba(16,12,12,.7)";g.lineWidth=8;g.beginPath();g.arc(a.x,a.y-34,20,0,T);g.stroke();g.strokeStyle=OR;g.lineWidth=5;g.beginPath();g.arc(a.x,a.y-34,20,-Math.PI/2,-Math.PI/2+T*(1-a.ko/540));g.stroke();}}}));});
  ondes.forEach(function(o){met(o.pr+4,a2(o.pr+14,function(){K.seed(540,Math.floor(tk/3));var d=o.v>0?1:-1,q=M(o.x-d*30,FL).Q(o.x-d*4,FL-6,o.x+d*4,FL-36).Q(o.x+d*22,FL-26,o.x+d*16,FL-14).Q(o.x+d*24,FL-8,o.x+d*22,FL);fill(g,q,0,"#fff");line(g,q,2.2,0,{j:.6});}));});
  tirs.forEach(function(t){met(t.pr,a2(t.pr,function(){g.save();g.translate(t.x,t.y);if(t.k==="etoile"){g.rotate(t.t*.5);var q=[];for(var i=0;i<8;i++){var a=i*T/8,z=i%2?4.5:14;q.push([Math.cos(a)*z,Math.sin(a)*z]);}K.seed(550,0);fill(g,q,0,t.moi?OR:"#fff");line(g,q,2.2,1,{c:INK,j:.2});}else{g.rotate(Math.atan2(t.vy,t.vx));g.strokeStyle="#fbfaf7";g.lineWidth=5;g.beginPath();g.moveTo(-40,0);g.lineTo(8,0);g.stroke();g.strokeStyle="#5c3b1c";g.lineWidth=2.4;g.stroke();g.fillStyle="#e9e7e2";g.strokeStyle=INK;g.lineWidth=1.2;g.beginPath();g.moveTo(6,-5);g.lineTo(18,0);g.lineTo(6,5);g.closePath();g.fill();g.stroke();g.fillStyle=ROUGE;g.fillRect(-42,-4,12,2.6);g.fillRect(-42,1.6,12,2.6);}g.restore();}));});
  Z.sort(function(a,b){return a.p-b.p;}).forEach(function(z){z.f();});
  eclairs.forEach(function(c){for(var n=0;n<2;n++){g.strokeStyle=n?"#fff":"rgba(80,190,255,.8)";g.lineWidth=n?2.4:8;g.globalAlpha=Math.min(1,c.l/7);g.lineJoin="round";g.beginPath();for(var i=0;i<c.p.length-1;i++){var a=c.p[i],b=c.p[i+1];g.moveTo(a[0],a[1]);for(var s=1;s<7;s++){var t=s/7;g.lineTo(a[0]+(b[0]-a[0])*t+(Math.random()-.5)*24,a[1]+(b[1]-a[1])*t+(Math.random()-.5)*24);}g.lineTo(b[0],b[1]);}g.stroke();}g.globalAlpha=1;});
  par.forEach(function(p){var i,a,z,q;
    if(p.k===1){K.seed(p.s,0);var r=p.r*(1.5-p.l/p.m*.6);q=[];for(i=0;i<18;i++){a=i/18*T;z=r*(1+.13*Math.abs(Math.sin(a*2.5+p.s)));q.push([p.x+Math.cos(a)*z,p.y+Math.sin(a)*z]);}g.globalAlpha=Math.min(1,p.l/14);fill(g,q,0);line(g,q,1.6,1);}
    else if(p.k===2){var s=[],Q=p.r*(1.3-p.l/p.m*.5);for(i=0;i<18;i++){var u=i/18*T+p.s,v=Q*(i%2?.42:.8+.4*K.h(p.s,i));s.push([p.x+Math.cos(u)*v,p.y+Math.sin(u)*v]);}g.globalAlpha=1;fill(g,s,0,p.c||"#fff");line(g,s,2,1,{c:INK});}
    else if(p.k===4){var w=1-p.l/p.m;g.globalAlpha=1;for(var o=0;o<2;o++){g.strokeStyle=o?INK:"#fff";g.lineWidth=o?2:5;g.beginPath();for(i=0;i<4;i++){a=i*T/4+w*1.5;g.moveTo(p.x+Math.cos(a)*4,p.y+Math.sin(a)*4);g.lineTo(p.x+Math.cos(a)*(8+w*12),p.y+Math.sin(a)*(8+w*12));}g.stroke();}}
    else if(p.k===5){g.globalAlpha=Math.min(1,p.l/10);g.fillStyle="#b01e2e";g.beginPath();g.ellipse(p.x,p.y,p.r*1.25,p.r,Math.atan2(p.vy,p.vx),0,T);g.fill();}
    else if(p.k===6){g.globalAlpha=Math.min(1,p.l/10);g.save();g.translate(p.x,p.y);g.rotate(p.s+p.l*.2);g.fillStyle="#8d857b";g.strokeStyle=INK;g.lineWidth=1.2;g.beginPath();g.moveTo(-p.r,-p.r*.4);g.lineTo(p.r*.8,-p.r*.6);g.lineTo(p.r*.3,p.r*.7);g.closePath();g.fill();g.stroke();g.restore();}
    else if(p.k===7){g.globalAlpha=Math.min(1,p.l/14);g.fillStyle="#ffd98a";g.beginPath();g.arc(p.x,p.y,2.4,0,T);g.fill();}
    else if(p.k===8){g.globalAlpha=Math.min(.85,p.l/16);g.fillStyle=p.c;g.beginPath();g.ellipse(p.x,p.y,p.r*.7*(p.l/22+.2),p.r*1.4*(p.l/22+.2),0,0,T);g.fill();}
    else{g.globalAlpha=Math.min(1,p.l/8);g.lineCap="round";g.strokeStyle="#fff";g.lineWidth=4;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*2,p.y-p.vy*2);g.stroke();g.strokeStyle=p.c||INK;g.lineWidth=2;g.stroke();}});g.globalAlpha=1;
  kan.forEach(function(k){kanji(g,k);});bub.forEach(function(b){b.x=b.who.x+b.ox;b.y=Math.max(b.k==="kill"?CE+140:0,b.who.y+b.oy+(b.who.off||0));bubble(g,b);});g.restore();
  if(vh>BOT-top-2){var yb=BOT-top;g.fillStyle=lin(g,0,yb-150,0,yb,["rgba(26,22,20,0)","rgba(26,22,20,.55)","#1a1614"]);g.fillRect(0,yb-150,vw,vh-yb+150);}
  if(!S.sobre){bande(g,D.im.devant,1.3,top);ambiance(g);}
  if(h.flash>0){g.fillStyle="rgba(190,20,34,"+h.flash*.028+")";g.fillRect(0,0,vw,vh);}
  if(h.hp===1&&h.st!=="mort"){var q=g.createRadialGradient(vw/2,vh/2,vh*.42,vw/2,vh/2,vw*.62);q.addColorStop(0,"rgba(170,16,30,0)");q.addColorStop(1,"rgba(170,16,30,"+(.34+.14*Math.sin(tk*.12))+")");g.fillStyle=q;g.fillRect(0,0,vw,vh);}
  tableau(g);
}
function tableau(g){var u=S.u||1,y=19*u,z=8.6*u,mg=(S.marge||0)/S.z,cp=Math.max(6,Math.floor((vw-mg-96*u)/(20*u))),i;g.fillStyle=lin(g,0,0,0,58*u,["rgba(12,9,9,.62)","rgba(12,9,9,0)"]);g.fillRect(0,0,vw,58*u);
  for(i=0;i<h.max;i++)coeur(g,18*u+(i%cp)*20*u,y+Math.floor(i/cp)*20*u,z,i<h.hp);var B="rgba(16,12,12,.85)",W="#fbfaf7",l2=y+Math.floor((h.max-1)/cp)*20*u+22*u;
  texte(g,"×"+S.vies,10*u,l2,18*u,"left",W,B);texte(g,Niveaux.info(S.n).lieu,38*u,l2,16*u,"left","#d9d4ca",B);texte(g,S.pts+"",vw-mg-12*u,y+2*u,23*u,"right","#ffd97a",B);
  if(H.length>1){var ay=l2+24*u;H.forEach(function(a){if(a===h)return;g.fillStyle=PERSO[a.perso].col;g.beginPath();g.arc(17*u,ay,6*u,0,T);g.fill();texte(g,a.nom||PERSO[a.perso].nom,29*u,ay,14*u,"left",W,B);g.fillStyle="rgba(12,9,9,.8)";g.fillRect(96*u,ay-4.5*u,72*u,9*u);g.fillStyle=a.st==="mort"?"#6b645c":ROUGE;g.fillRect(97.5*u,ay-3*u,69*u*(a.st==="mort"?1-a.ko/540:a.hp/a.max),6*u);var hx=a.x-cam;if(hx<-20||hx>vw+20){var bx2=hx<0?20*u:vw-20*u,by2=vh*.45+H.indexOf(a)*26*u;g.fillStyle=PERSO[a.perso].col;g.strokeStyle="#fff";g.lineWidth=2*u;g.beginPath();g.moveTo(bx2+(hx<0?-10:10)*u,by2);g.lineTo(bx2+(hx<0?6:-6)*u,by2-9*u);g.lineTo(bx2+(hx<0?6:-6)*u,by2+9*u);g.closePath();g.fill();g.stroke();}texte(g,(JOU[a.num]&&JOU[a.num].tues||0)+"",176*u,ay,14*u,"left","#ffd97a",B);ay+=20*u;});var mt=JOU[h.num]&&JOU[h.num].tues||0;texte(g,"Toi : "+mt+(mt>1?" battus":" battu"),11*u,ay+2*u,14*u,"left","#ffd97a",B);
    if(h.st==="mort"&&h.ko>0&&phase!=="perdu")texte(g,"À terre… un ami peut te relever",vw/2,vh*.42,24*u,"center",W,B);}
  if(h.pouv){var pw=POUV[h.pouv.k],pxx=vw/2,pyy=vh-(S.bas?26*u:30*u);g.fillStyle="rgba(12,9,9,.72)";g.beginPath();g.arc(pxx,pyy-14*u,24*u,0,T);g.fill();g.strokeStyle=pw.c;g.lineWidth=4.4*u;g.beginPath();g.arc(pxx,pyy-14*u,24*u,-Math.PI/2,-Math.PI/2+T*h.pouv.t/h.pouv.T);g.stroke();g.font=(25*u)+"px "+KF;g.textAlign="center";g.textBaseline="middle";g.fillStyle=pw.c;g.fillText(pw.z,pxx,pyy-13*u);texte(g,pw.n,pxx,pyy-50*u,16*u,"center",pw.c,B);}
  if(combo>2)texte(g,combo+" coups",vw-14*u,y+36*u,21*u,"right",W,B);if(serie>2)texte(g,"points ×"+(1+Math.min(4,Math.floor(serie/3))),vw-14*u,y+(combo>2?60:36)*u,18*u,"right","#ffd97a",B);
  if(bs&&bs.st!=="mort"){var bw=Math.min(340*u,vw*.6),bx=vw/2-bw/2,by=y+58*u;texte(g,bs.nom,vw/2,by-17*u,20*u,"center",W,B);g.fillStyle="rgba(12,9,9,.85)";g.fillRect(bx-2*u,by-5*u,bw+4*u,11*u);g.fillStyle=ROUGE;g.fillRect(bx,by-3*u,bw*Math.max(0,bs.hp/bs.max),7*u);g.fillStyle="rgba(12,9,9,.85)";[.3,.62].forEach(function(f){g.fillRect(bx+bw*f-1,by-3*u,2,7*u);});}
  else if(arene)texte(g,"Vague "+Math.min(arene.vg+1,arene.v.length)+" sur "+arene.v.length,vw/2,y+50*u,20*u,"center",W,B);
  else if(phase==="jeu"){var a=null;(AIDE[S.n]||[]).forEach(function(q){if(h.x>=q[0]&&h.x<q[1])a=q[2];});if(a){if(H.length>1)y+=62*u;a=a.replace(/Sabres/g,PERSO[h.perso].arme);var m=a.split(". "),n=vw<640&&m.length>1?2:1;if(n===2){texte(g,m[0]+".",vw/2,y+50*u,18*u,"center",W,B);texte(g,m.slice(1).join(". "),vw/2,y+73*u,18*u,"center",W,B);}else texte(g,a,vw/2,y+52*u,19*u,"center",W,B);}}
  if(phase==="intro"){var al=Math.max(0,Math.min(1,(80-ph)/16)),I2=S.info;g.save();g.globalAlpha=al;g.fillStyle="rgba(14,10,10,.8)";g.fillRect(0,vh*.34,vw,100);texte(g,"Niveau "+S.n+", "+I2.ch,vw/2,vh*.34+30,22,"center","#ffd97a",0);texte(g,I2.lieu,vw/2,vh*.34+66,Math.min(38,vw/15),"center",W,0,"Titre,"+SERRE);g.restore();}}
function fond(cv,x){var g=cv.getContext("2d"),k=S.k,c0=cam;cam=x;g.setTransform(k,0,0,k,0,0);g.globalAlpha=1;g.fillStyle="#26221f";g.fillRect(0,0,vw,vh);var top=clamp(FL+PMAX+4-(vh-(S.bas||0)/S.z),TOP,6);bande(g,D.im.loin,.14,top);bande(g,D.im.moyen,.45,top);bande(g,D.im.proche,1,top);cam=c0;return {vw:vw,vh:vh,k:k,sol:FL-top};}
return {S:S,fond:fond,charge:charge,tic:tic,dessine:dessine,taille:taille,appuie:function(k){if(NET===2){envoie({a:k});return;}if(H[moi])H[moi].E[k]=true;},tient:function(k,v){v=v?1:0;if(NET===2){if(tenu[k]!==v){tenu[k]=v;envoie({t:k,v:v});}return;}if(H[moi])commande(moi,k,v);},PERSO:PERSO,POUV:POUV,classement:function(){return JOU.map(function(j,i){return {perso:j.perso,tues:j.tues||0,moi:i===moi};}).sort(function(a,b){return b.tues-a.tues;});},sur:function(f){evt=f;},pret:function(){return D.ok>=4;},decor:decor,D:function(){return D;},info:Niveaux.info,
  duree:function(){return Math.round(duree/60);},stat:function(){return stat;},__p:function(k){donne(k);OFF=0;},__c:function(x){coffre(x);},reseau:reseau,instant:instant,recoitInstant:recoitInstant,commande:function(i,m){if(m.a){if(H[i])H[i].E[m.a]=true;}else if(m.t)commande(i,m.t,m.v);},part:part,parti:parti,_:function(){return {h:h,H:H,foes:foes,bs:bs,L:L,I:h&&h.I,tk:tk,EV:EV,phase:phase,ph:ph,tirs:tirs,ondes:ondes,obj:obj,arene:arene,cam:cam};}};
})();
