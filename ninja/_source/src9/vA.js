/* Le village de Hanamura en 3D : un grand monde de quartiers, boutiques où l'on entre, habitants, animaux, secrets, ma maison. */
var Vil3=(function(){
"use strict";
var X=null,UV=__UV__,FOU=__FOULE__,RAY=null,rendu=null,scene=null,cam=null,toile=null,ok=0,mats={},tex={},dehors=null,piece=null,evt=function(){},T=2*Math.PI;
var P={x:0,z:52,a:0,mv:0,ph:0,lieu:"",pano:0},cy=0,cyV=0,entree={x:0,y:0},tourne=0,moi=0,J=[],tk=0,jour=0,pres=null,fondu=0,L=[],pays=null,qual=1,vue={w:800,h:600},ETAT=null,bulles=null,noms=null,zone="",jourN=0,saison=0;
var HU=.0118; // un trait du dessin = 1,18 cm
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function h1(n){var x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x);}

/* ---------- plan du village : x vers l'est, z vers le sud ; n = côté où regarde la façade ---------- */
var S=[0,1],N0=[0,-1],E0=[1,0],O0=[-1,0];
var NOMS={porte:"Partir en mission",temple:"Temple des énigmes",dojo:"Salle d’entraînement",arene:"Arène",maison:"Ma maison",etage:"Ma maison, à l’étage",chateau:"Château du Shogun",grotte:"Grotte du dragon"};
var RIV=[-79,-69.5],BR=[0,98,-66],MO=[100,-150,54,17]; // la rivière, ses trois ponts, la montagne (x, z, rayon, hauteur)
var QUAIS=[[78,69,81.4,88],[96,69,100,94],[114,69,117.4,88]],BAIN=[38,-200,8.5,5.5],ETANG=[-97,9.5,6.4,4.2];
var RIZ=[[-122,18,-100,27],[-98,18,-83,27],[-122,29,-114,42],[-122,50,-101,60],[-98,52,-80,61],[-56,50,-38,60],[-34,40,-22,47],[-50,17,-36,25],[-50,28,-36,38]];
var CHEMINS=[{w:4,p:[[4,-128],[24,-122],[48,-109],[72,-99],[98,-97]]},{w:5,p:[[98,-79],[98,-98]]},{w:3.8,p:[],m:1},{w:4,p:[[19,-184],[30,-186],[42,-182],[45,-170],[46.5,-154]]},{w:4,p:[[-4,-126],[-26,-124],[-46,-132],[-62,-122],[-66,-100],[-66,-79]]},{w:3,p:[[-46,-132],[-70,-141],[-88,-134],[-104,-140],[-112,-156],[-108,-171]]},{w:4,p:[[-66,8],[-66,30],[-78,44],[-100,46],[-110,31]]},{w:3.6,p:[[-66,30],[-54,42],[-34,49],[-24,52]]},{w:2.6,p:[[-83,0],[-108,0]],s:1},{w:2.2,p:[[-92,0],[-94,4]],s:1}];
(function(){for(var i=0;i<=30;i++){var t=i/30,a=Math.PI/2-t*Math.PI*1.5,r=52-t*39;CHEMINS[2].p.push([MO[0]+Math.cos(a)*r,MO[1]+Math.sin(a)*r]);}})();
var MAIS=[],NV=0;
(function(){
 function m(id,x,z,n,o){MAIS.push(Object.assign({id:id,x:x,z:z,n:n,w:9.4,d:8,et:0,toit:0,cote:0,y:0},o||{}));}
 function g(x,z,n,o){m("voisin"+NV,x,z,n,Object.assign({gen:NV%3,et:(NV*7%3)?1:0,toit:NV%3,cote:NV%2},o||{}));NV++;}
 var o=-6.6,e=6.6,p=10.3;
 // grande rue, au sud de la place
 g(o,56,E0);m("marche",o,56-p,E0,{toit:1});m("echoppe",o,56-2*p,E0,{et:1,toit:0,cote:1});m("gants",o,56-3*p,E0,{toit:2});
 g(e,56,O0);g(e,56-p,O0);m("casques",e,56-2*p,O0,{et:1,toit:1});m("tailleur",e,56-3*p,O0,{et:1,toit:2,cote:1});
 // grande rue, au nord
 m("arsenal",o,-25,E0,{et:1,toit:1});m("forge",o,-25-p,E0,{toit:0});g(o,-25-2*p,E0);g(o,-25-3*p,E0);
 m("armurerie",e,-25,O0,{et:1,toit:0,cote:1});m("meubles",e,-25-p,O0,{toit:2});g(e,-25-2*p,O0);g(e,-25-3*p,O0);
 // rue de l'est : à manger, les fusées, puis la place de la fête et l'arène
 m("ramen",25,o,S,{toit:1});m("sushi",25+p,o,S,{toit:0,et:1});g(25+2*p,o,S);g(25+3*p,o,S);
 m("the",25,e,N0,{et:1,toit:2});g(25+p,e,N0);g(25+2*p,e,N0);g(25+3*p,e,N0);
 m("artificier",68.5,o,S,{toit:1,et:1,t2:1});g(68.5,e,N0);
 m("arene",136,0,O0,{w:16,d:12,toit:1,et:1});g(128,-15,S);g(128,17,N0);
 // rue de l'ouest : l'entraînement
 m("dojo",-28.5,o,S,{w:15,d:11,toit:0,et:1});g(-28.5-12.8,o,S);g(-28.5-12.8-p,o,S);
 g(-25,e,N0);g(-25-p,e,N0);g(-25-2*p,e,N0);g(-25-3*p,e,N0);
 // ma maison, au bout du jardin
 m("maison",-110,0,E0,{w:15,d:10,toit:2,cote:1,et:1});
 // rues du port et du nord-est
 g(92.6,-29,E0);g(92.6,-40,E0);g(103.4,-29,O0);g(103.4,-40,O0);g(103.4,-51,O0);
 g(92.6,29,E0);g(92.6,40,E0);g(103.4,29,O0);g(103.4,40,O0);m("peche",80,56,S,{toit:0,et:1,t2:1});g(116,56,S);g(126.6,56,S);
 // quartier des bêtes, au sud-ouest, et rue du nord-ouest
 m("compagnons",-61.4,24,O0,{toit:1,t2:1});m("ecurie",-70.6,24,E0,{toit:0,t2:1});
 g(-61.4,-24,O0);g(-61.4,-35,O0);g(-70.6,-18,E0);g(-70.6,-29,E0);g(-70.6,-40,E0);
 // au-delà des ponts
 m("temple",-23,-101,E0,{w:12,d:8,toit:1,face:"dojo"});
 m("legendes",-20.6,-183,E0,{toit:0,et:1,t2:1});
 m("parchemins",-88,-139,S,{toit:2,t2:1});
 m("saisons",103,-156,S,{w:8.4,d:6,toit:2,t2:1,y:MO[3]});
 // lieux à part : le château, la grotte, le marchand qui change de place chaque jour
 MAIS.push({id:"chateau",sans:1,x:0,z:-196,n:S,porte:[0,-194.2],sort:[0,0,-193],h:6,y:0,w:30},{id:"grotte",sans:1,x:50,z:-152,n:O0,porte:[48.4,-152],sort:[47,0,-152],h:5,y:0,w:9},{id:"mystere",sans:1,x:0,z:0,n:S,porte:[0,0],sort:[0,0,0],h:1.6,y:0,w:4});
})();
var MYS=[[-14,4.6,S],[90,-14,S],[108,63,N0],[-60,12.5,S],[12,-100,O0],[-36,-124.5,S],[60,-106,S],[14,-176,O0]];
function ici(id){for(var i=0;i<MAIS.length;i++)if(MAIS[i].id===id)return MAIS[i];return null;}
function lisse(t){t=clamp(t,0,1);return t*t*(3-2*t);}
function pontY(x,z){for(var i=0;i<3;i++)if(Math.abs(x-BR[i])<2.6&&z<RIV[1]+3&&z>RIV[0]-3)return 1.35*Math.sin(Math.PI*(z-(RIV[0]-3))/(RIV[1]-RIV[0]+6));return 0;}
function mont(x,z){var d=Math.hypot(x-MO[0],z-MO[1]);return d<MO[2]?MO[3]*lisse((MO[2]-d)/(MO[2]-14)):0;}
function solY(x,z){return z<-60&&z>-86?pontY(x,z):x>40&&z<-90?mont(x,z):0;}
function rue(x,z){var a=Math.abs(x),b=Math.abs(z);return a<6.4&&z>-70&&z<66||b<6.4&&x>-84&&x<134||a<17&&b<17||Math.hypot(x-98,z)<21||Math.abs(x-98)<5&&b<70&&z<58||x>66&&x<134&&z>56&&z<70||Math.abs(x+66)<4&&z>-70&&z<9||a<4.4&&z<=-78&&z>-176||a<20&&z<=-172&&z>-196||a<22&&z<=-92&&z>-111;}
function mer(x,z){return z>69.8&&x>44;}
function surChemin(x,z,e){for(var i=0;i<CHEMINS.length;i++){var c=CHEMINS[i],p=c.p,w=c.w/2+(e||0);for(var j=0;j<p.length-1;j++){var ax=p[j][0],az=p[j][1],bx=p[j+1][0]-ax,bz=p[j+1][1]-az,t=clamp(((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz),0,1);if(Math.hypot(x-ax-bx*t,z-az-bz*t)<w)return true;}}return false;}
function dansRiz(x,z,e){return RIZ.some(function(q){return x>q[0]-e&&x<q[2]+e&&z>q[1]-e&&z<q[3]+e;});}
function pris(x,z,e){return rue(x,z)||rue(x+e,z)||rue(x-e,z)||rue(x,z+e)||rue(x,z-e)||z>RIV[0]-2-e*.5&&z<RIV[1]+2+e*.5||surChemin(x,z,e)||dansRiz(x,z,.4)||mer(x,z-e)||Math.hypot((x-BAIN[0])/(BAIN[2]+2+e),(z-BAIN[1])/(BAIN[3]+2+e))<1||Math.hypot((x-ETANG[0])/(ETANG[2]+1+e*.6),(z-ETANG[1])/(ETANG[3]+1+e*.6))<1||MAIS.some(function(m){if(m.sans)return m.id==="chateau"?a2(x)<24&&z<-190&&z>-232:m.id==="grotte"&&Math.hypot(x-m.x,z-m.z)<10;return Math.abs(x-m.x+m.n[0]*m.d/2)<(m.n[0]?m.d:m.w)/2+1+e&&Math.abs(z-m.z+m.n[1]*m.d/2)<(m.n[1]?m.d:m.w)/2+1+e;});}
function a2(x){return Math.abs(x);}
function dansMonde(x,z){if(z>63.4){if(x>66.6&&x<133.4&&z<69.4)return true;for(var i=0;i<3;i++){var q=QUAIS[i];if(x>q[0]+.4&&x<q[2]-.4&&z<q[3]-.4)return true;}return false;}return x>-125&&x<152&&z>-216;}
var DECOR=[],LAMPES=[],MURS=[],RONDS=[],PORCHES=[],PTS=[],LUE=[];
/* objets posés : [case, x, z, hauteur en m, y] ; r : rayon d'obstacle */
function pose(k,x,z,h,r,y){DECOR.push([k,x,z,h,y==null?solY(x,z):y]);if(r)RONDS.push([x,z,r]);}
function point(a,nom,quoi,b,x,z,r,y){PTS.push({a:a,nom:nom,quoi:quoi,b:b,x:x,z:z,r:r||2.4,y:y||0});}
(function(){var i,j,k,x,z;
 function lot(l){l.forEach(function(q){pose(q[2],q[0],q[1],q[3],q[4]==null?.7:q[4]);});}
 pose("cerisier0",0,-1,11.5,1.1);pose("cerisier1",-12.6,12.6,8.6,.7);pose("cerisier0",12.8,12.4,8.8,.7);pose("cerisier1",12.6,-12.8,8.8,.7);pose("cerisier0",-12.8,-12.6,8.4,.7);
 lot([[-16,58,"pin",9],[17,60,"cerisier1",8.8],[-18,34,"cerisier0",8],[19,30,"pin",8.6],[-19,-46,"cerisier1",8.6],[19,-50,"cerisier0",8.4],[-20,-64,"bambou",8.6],[-23,-62,"bambou",9.4],[20,-64,"bambou",8.6],[24,-61,"bambou",9],[36,18,"cerisier0",8.4],[-40,19,"pin",8.4],[48,-19,"cerisier1",8.4],[-50,-21,"cerisier0",8.6],[30,40,"pin",9],[44,34,"cerisier1",8.8],[60,28,"cerisier0",8.6],[74,24,"pin",9],[52,50,"pin",9.4],[36,58,"bambou",9],[40,60,"bambou",8.4],[34,-40,"pin",9],[52,-34,"cerisier0",8.8],[70,-30,"cerisier1",9],[80,-46,"pin",9.4],[44,-56,"bambou",9],[47,-59,"bambou",8.4],[118,-30,"cerisier0",9],[122,-48,"pin",9.4],[140,-30,"pin",9],[118,34,"cerisier1",8.8],[136,38,"pin",9],[146,18,"cerisier0",8.6],[-36,-34,"pin",9],[-44,-48,"cerisier1",8.8],[-84,-26,"pin",9],[-90,-44,"cerisier0",9],[-100,-34,"pin",9.4],[-104,-56,"cerisier1",8.8],[-86,-60,"bambou",9],[-89,-58,"bambou",8.4]]);
 // fontaine de fleurs, étals de la place
 [[-3.4,0],[3.4,0],[0,3.2],[0,-3.4]].forEach(function(q){pose("fleurs",q[0]*.62,q[1]*.62-1,.7);});
 [[-9.6,9.4],[9.8,9.2],[-9.4,-9.6],[86.5,-11.5],[109.5,-11.5],[86.5,12],[109.5,12]].forEach(function(q){MURS.push([q[0]-2,q[1]-.7,q[0]+2,q[1]+.7]);LAMPES.push([q[0],q[1],6,.8]);});
 pose("ombrelle",10.4,-8.6,3.1,.3);pose("ombrelle",7,-11,2.9,.3);pose("banc",10.4,-7.3,.8,.8);pose("banc",7.2,-9.8,.8,.8);
 [["tonneaux",-5.4,15.6],["caisses",5.6,15.4],["tonneaux",17.2,-5.2],["caisses",-5.4,51],["caisses",30.2,5.4],["tonneaux",-5.4,-40.4],["caisses",70,58.4],["tonneaux",72.6,58.2],["caisses",92,58.6],["tonneaux",106,58.4],["caisses",131,58.6],["tonneaux",94,-23],["caisses",102.4,23.6],["caisses",-62.4,-12],["tonneaux",-69.4,-11],["tonneaux",-57,14.6]].forEach(function(q,i){pose(q[0],q[1],q[2],1.65,.75);});
 pose("panneau",4.8,20.4,2.2,.3);pose("panneau",-4.6,-19.6,2.2,.3);pose("panneau",78.6,5,2.2,.3);pose("panneau",-62.6,8.6,2.2,.3);pose("panneau",5.4,-112.6,2.2,.3);pose("panneau",94,-93,2.2,.3);
 pose("carpes",58,7.8,6.4,.3);pose("carpes",14.8,-3,6.6,.3);pose("carpes",80,-9,6.4,.3);pose("carpes",-86,-7,6.4,.3);
 [["ban0",-15.4,7.2],["ban2",18.2,7.4],["ban3",5.4,62.4],["ban3",-5.4,62.4],["ban0",-20,-5.6],["ban0",-37,-5.6],["ban1",7.4,17.4],["ban2",-7.4,17.4],["ban1",80,6],["ban1",118.6,-7.4],["ban1",118.6,7.2],["ban2",80,-6],["ban3",93.6,20.6],["ban3",102.4,20.6],["ban0",93.6,-20.6],["ban0",102.4,-20.6]].forEach(function(q){pose(q[0],q[1],q[2],4.4,.25);});
 [[-7,-175],[7,-175],[-13,-176],[13,-176],[-18,-193],[18,-193]].forEach(function(q){pose("banniere",q[0],q[1],5.4,.25);});
 // lanternes de pierre le long des rues
 [[-5.6,61],[5.6,41],[-5.6,20.6],[5.6,20.2],[-15.6,-15.6],[15.8,15.6],[5.6,-19.4],[-5.6,-50.6],[5.6,-61],[-5.6,-66],[5.6,-66.4],[40.5,5.6],[51,-5.6],[62.6,5.4],[62.6,-5.4],[-18.4,5.6],[-46.5,-5.6],[-58,-5.6],[-58,5.4],[-74,5.4],[-74,-5.4],[-82,3],[-82,-3],[-4.6,-83],[4.6,-83],[-9,-93],[9,-93],[-9,-110],[9,-110],[93.6,-60],[102.4,-60],[93.6,-22.6],[102.4,50],[93.6,50],[102.4,-66.4],[93.6,-66.4],[-62.6,-46],[-69.4,-52],[-62.6,-64],[-69.4,-64],[68,68.6],[88,68.6],[106,68.6],[124,68.6],[132.4,68.6],[-92,2.4],[-100,-2.4],[-105,3.4],[-105,-3.4],[-19,-173],[19,-173],[6,-150],[-6,-164]].forEach(function(q){pose("toro",q[0],q[1],1.75,.38);LAMPES.push([q[0],q[1],5.6,.9]);});
 // allée des mille cerisiers
 for(i=0;i<13;i++){z=-114-i*4.7;pose(i%2?"cerisier0":"cerisier1",-8.4-h1(i)*1.4,z,9.4+h1(i+3)*2,.7);pose(i%2?"cerisier1":"cerisier0",8.4+h1(i+7)*1.4,z+1.6,9.4+h1(i+5)*2,.7);if(i%3===1){[-5.2,5.2].forEach(function(q){pose("toro",q,z+2,1.6,.35);LAMPES.push([q,z+2,5.4,.9]);});}}
 // sanctuaire
 pose("pagode",19,-101,19,2);pose("omikuji",12,-107,3.4,1.3);pose("komainu",-5.6,-91,2.3,.6);pose("komainu",5.6,-91,2.3,.6);pose("puits",14.6,-94.6,2.9,1);lot([[-21,-88,"pin",9],[24,-88,"pin",9.6],[-28,-112,"cerisier0",8.6],[27,-108,"cerisier1",9],[-15,-114,"pin",9],[20,-114,"cerisier0",9]]);
 point("omikuji","Papiers de la chance","Une prédiction par jour","Tirer",12,-105.6,2.4);point("puits","Puits aux vœux","Lance une pièce et fais un vœu","Faire un vœu",14.6,-93.2,2.2);
 // place de la fête
 pose("yagura",98,0,10.5,3.1);pose("pas_tir",98,15.6,1.7,.7);pose("taiko",91.6,5.4,2.6,.9);pose("taiko",104.4,5.4,2.6,.9);
 for(i=0;i<14;i++){var a=i/14*T+.22;if(Math.abs(Math.sin(a))<.33||Math.abs(Math.cos(a))<.33)continue;x=98+Math.cos(a)*19.4;z=Math.sin(a)*19.4;pose("toro",x,z,1.75,.38);LAMPES.push([x,z,5.6,.9]);}
 for(i=0;i<40;i++){var u=i/40*T;var rr=[8.6,14.2][i%2];LUE.push([98+Math.cos(u)*rr,5.2+Math.sin(u*5)*.25,Math.sin(u)*rr,.62,i%3===0?[1,.4,.2]:i%3===1?[1,.76,.34]:[1,.55,.7],.75]);}
 point("taiko","Grand tambour","Frappe en rythme, tout le village t’entend","Frapper",91.6,6.9,2.3);point("taiko","Grand tambour","Frappe en rythme, tout le village t’entend","Frapper",104.4,6.9,2.3);point("fusee","Pas de tir","Allume un feu d’artifice","Allumer",98,17.4,2.4);
 // port
 pose("jonque",72,82,13,0,-1);pose("jonque",107,92,14,0,-1);pose("jonque",132,84,12,0,-1);[[84,78],[93.6,84],[102.6,79],[111,76],[120,80]].forEach(function(q,i){pose("barque",q[0],q[1],1.9,0,-.95);});
 pose("sechoir",88.6,60,3,.9);pose("sechoir",110,61,3,.9);pose("sechoir",121,59.4,3,.9);
 QUAIS.forEach(function(q){for(i=0;i<3;i++){z=q[1]+5+i*7;if(z<q[3]){LUE.push([q[0]+.2,2.1,z,1.2,[1,.72,.36],.5]);DECOR.push(["lanterne1",q[0]+.2,z,.8,1.6]);}}point("peche","Au bord de l’eau","Lance ta ligne et attends que ça morde","Pêcher",(q[0]+q[2])/2,q[3]-1.4,2.6);});
 // rizières et quartier des bêtes
 RIZ.forEach(function(q,n){for(x=q[0]+1.2;x<q[2]-.6;x+=1.9)for(z=q[1]+1;z<q[3]-.5;z+=1.8)DECOR.push(["riz",x+h1(x*3+z)*.3,z,.95+h1(x+z*7)*.3,0]);});
 lot([[-90,38,"epouvantail",2.6,.4],[-44,43,"epouvantail",2.6,.4],[-80,31,"foin",2,1.1],[-79,34,"foin",1.7,1],[-83,33,"foin",2.1,1.1],[-58,36,"foin",1.9,1],[-28,56,"foin",2,1.1],[-25,57.4,"foin",1.7,1],[-108,33.4,"pin",9],[-116,46,"cerisier1",8.8],[-74,58,"cerisier0",9],[-62,56,"pin",9],[-44,14.6,"cerisier0",8.6],[-86,14.6,"pin",9],[-26,28,"cerisier1",8.6],[-30,20,"bambou",8.6],[-33,22,"bambou",9]]);
 pose("roue",-76,49.4,4.6,1.5);point("epouvantail","Épouvantail","Il a l’air de vouloir te dire quelque chose…","Écouter",-90,39.4,2.3);
 // jardin de ma maison
 lot([[-104,12.4,"cerisier0",9.4],[-88.4,12.6,"erable",7.6],[-103,-11,"pin",8.4],[-90,-12,"cerisier1",9],[-96,-9,"bambou",7.6],[-98.6,-10,"bambou",8.4]]);[[-91.6,14],[-103.6,8],[-90.4,7],[-100,15]].forEach(function(q){pose("rocher",q[0],q[1],1.1+h1(q[0])*.6,.6);});[[-98.6,10],[-95,8.4],[-96.4,11.6]].forEach(function(q){pose("lotus",q[0],q[1],.55,0,-.02);});
 point("koi","Bassin aux carpes","Elles viennent quand on leur donne à manger","Nourrir",-94,4.6,2.6);
 // forêt de bambous
 for(i=0;i<330;i++){x=-124+h1(i*3+400)*82;z=-176+h1(i*5+410)*82;if(pris(x,z,1.3)||Math.hypot(x+108,z+175)<7||z>-86)continue;if(x>-42&&h1(i)>.4)continue;pose("bambou",x,z,7.6+h1(i+90)*4,.42);}
 [[-54,-140],[-78,-132],[-98,-146],[-116,-148],[-60,-112],[-36,-120]].forEach(function(q,i){pose("champi",q[0]+3,q[1]-3,.7+h1(i)*.4);pose("toro",q[0],q[1]+(i%2?3.2:-3.4),1.6,.35);LAMPES.push([q[0],q[1]+(i%2?3.2:-3.4),6,.95]);});
 pose("jizo",-111.6,-177,1.7,.45);pose("jizo",-104.4,-177,1.7,.45);pose("jizo",-113.4,-174,1.5,.45);pose("jizo",-102.6,-174,1.5,.45);pose("omikuji",-108,-180.5,3.2,1.5);point("autel","Autel oublié","Personne n’est venu ici depuis longtemps","Prier",-108,-178.4,2.6);LAMPES.push([-108,-178,8,1]);LUE.push([-108,1.6,-179.6,3,[.5,1,.8],.6]);
 // montagne aux mille torii
 for(i=0;i<150;i++){var b=h1(i*7+3)*T,r0=15+h1(i*11+5)*52;x=MO[0]+Math.cos(b)*r0;z=MO[1]+Math.sin(b)*r0;if(pris(x,z,1.8)||x>150||z<-214||x<49||z>-141&&Math.abs(x-101)<26)continue;pose(h1(i+900)<.6?"pin":h1(i)<.5?"erable":"cerisier1",x,z,7+h1(i+20)*3,.7);}
 pose("cloche",92,-147,5.2,1.7);point("cloche","Cloche de la montagne","On l’entend jusqu’au bout du village","Sonner",92,-144.6,2.8,MO[3]);point("pano","Point de vue","Regarde tout le village d’en haut","Regarder",101,-139.4,2.6,MO[3]);pose("banc",101,-141.6,.8,.7);[[88,-154],[109,-146],[96,-158]].forEach(function(q){pose("toro",q[0],q[1],1.75,.38);LAMPES.push([q[0],q[1],6,.9]);});
 // sources chaudes
 for(i=0;i<18;i++){var c=i/18*T;if(c>1.05&&c<2.1)continue;pose("rocher",BAIN[0]+Math.cos(c)*(BAIN[2]+.7),BAIN[1]+Math.sin(c)*(BAIN[3]+.7),1+h1(i)*1.1,.7);}lot([[26,-206,"erable",8],[50,-207,"erable",8.6],[38,-210,"pin",9],[52,-194,"cerisier1",8.6],[27,-194,"erable",7.4]]);point("bain","Source chaude","Un bon bain : un cœur de plus et une garde solide","Se baigner",BAIN[0],BAIN[1]+BAIN[3]+1.6,3.4);[[29,-190],[47,-190]].forEach(function(q){pose("toro",q[0],q[1],1.75,.38);LAMPES.push([q[0],q[1],7,1]);});
 // abords du château
 lot([[-24,-168,"pin",9],[24,-168,"pin",9],[-27,-204,"pin",10],[27,-168,"cerisier1",9],[-32,-190,"cerisier0",9],[-34,-176,"pin",9]]);[-5.4,5.4].forEach(function(q){pose("komainu",q,-190.4,2.6,.6);});
 // grotte
 pose("rocher",46,-146,2.4,1.1);pose("rocher",46.4,-158.6,2.8,1.2);
 // arbres au hasard entre les rues, buissons et fleurs
 for(i=0;i<420;i++){x=-124+h1(i*3+1)*274;z=-214+h1(i*3+2)*276;if(x<-40&&z<-86&&z>-178)continue;if(pris(x,z,i%4?1.4:2.6)||Math.hypot(x-MO[0],z-MO[1])<56)continue;if(RONDS.some(function(q){return Math.abs(q[0]-x)<3.4&&Math.abs(q[1]-z)<3.4;}))continue;if(i%4===0)pose(["pin","cerisier0","erable","cerisier1","pin","bambou"][Math.floor(h1(i+77)*6)],x,z,8+h1(i+9)*2.4,.7);else pose(i%3?"buisson":"fleurs",x,z,i%3?1.3:.8,i%3?.7:0);}
 // lisière : on ne voit jamais le bout du monde
 for(i=0;i<250;i++){var q=i/250*1100;if(q<276){x=-125+q;z=-219;}else if(q<564){x=155;z=-219+(q-276);}else if(q<840){x=155-(q-564);z=66.5;}else{x=-128.5;z=66.5-(q-840)*1.1;}if(x>50&&z>54&&x<154)continue;if(Math.abs(z+74)<8||Math.abs(x)<9&&z>50)continue;k=["pin","cerisier0","pin","bambou","pin"][i%5];var ou=(i%3)*2.6;x+=x<-120?-ou:x>150?ou:0;z+=z<-210?-ou:z>60?ou:0;DECOR.push([k,x,z,8.4+h1(i+9)*4,0]);}
})();
/* secrets : darumas cachés, coffres du jour, animaux */
var DAR=[[-15.6,1.2],[15.6,-1.2],[-9.4,62.4],[13.6,-66],[-46,-23],[62.4,19.8],[134.6,-19],[79.8,87],[131.6,67.6],[-79.4,51.8],[-55.6,57.8],[-106.6,-7.6],[-21.6,-113],[25.4,-97.6],[-20.6,-168.6],[31.2,-206.8],[-119.4,-168],[-74.6,-104],[139,-171],[106.6,-163.4],[63.4,-118.4],[60,-58],[-108.6,56.6],[40,46]];
var COF=[[15,-15.6],[-34,16.4],[33,-18],[62,-16],[75,14.6],[116,-19],[124,30],[70.6,66],[-101,30.6],[-32,37],[-88,46.4],[-104,-14],[-41,-40],[-76,-58],[31,-60],[84,-58],[18,-90],[-17,-95],[13,-160],[-14,-140],[-25,-196],[52,-178],[-52,-100],[-81,-150],[-118,-132],[-96,-164],[70,-128],[128,-120],[118,-184],[84,-176],[104,-143],[36,-108]];
var BETS=[["shiba",-6,5,5,2.4],["shiba",36,2,8,2.4],["shiba",96,46,7,2.4],["shiba",-64,19,4,2.2],["renard",-42,-112,9,2.8],["renard",-96,-128,8,2.8],["renard",122,-106,8,2.8],["kitsune",-110,-168,4,1.6],["tanuki",-62,-136,7,1.8],["tanuki",50,20,8,1.8],["tanuki",-96,47,7,1.8],["singe",31,-196.6,3,1.2],["singe",45.6,-196,3,1.2],["singe",44,-177,5,1.6],["singe",110,-120,8,1.8],["cerf",12,-124,8,1.9],["cerf",-14,-154,7,1.9],["cerf",30,-140,9,1.9],["cerf",-30,-150,8,1.9],["cerf",74,-178,8,1.9],["grue",-46,21,3,.6],["grue",-110,24,4,.6],["grue",-90,56,4,.6],["grue",-99,6.8,1,.2],["grue",22,-83,4,.7],["lapin",-40,30,6,2.6],["lapin",-86,40,7,2.6],["lapin",16,-164,6,2.6],["lapin",138,-60,8,2.6],["lapin",60,-88,8,2.6],["hibou",-73,-137.4,0,0],["hibou",-100,-141,0,0],["hibou",96,-152,0,0]];
var NB={shiba:"Shiba",renard:"Renard",kitsune:"Renard aux neuf queues",tanuki:"Tanuki",singe:"Singe",cerf:"Cerf",grue:"Grue",lapin:"Lapin",hibou:"Hibou",dragonnet:"Petit dragon"};
/* quartiers : [clé, nom, test] */
var ZONES=[["grotte","Grotte du dragon",function(){return P.lieu==="grotte";}],["port","Port des lanternes",function(x,z){return x>64&&z>54;}],["fete","Place de la fête",function(x,z){return x>74&&Math.abs(z)<24;}],["jardin","Jardin de ma maison",function(x,z){return x<-83&&Math.abs(z)<16.5;}],["champs","Rizières dorées",function(x,z){return x<-20&&z>14;}],["onsen","Sources chaudes",function(x,z){return Math.hypot(x-38,z+194)<17;}],["chateau","Château du Shogun",function(x,z){return Math.abs(x)<30&&z<-169;}],["mont","Montagne aux mille torii",function(x,z){return Math.hypot(x-MO[0],z-MO[1])<56;}],["autel","Autel oublié",function(x,z){return Math.hypot(x+108,z+175)<9;}],["bambous","Forêt de bambous",function(x,z){return x<-34&&z<-86;}],["allee","Allée des mille cerisiers",function(x,z){return Math.abs(x)<30&&z<-112;}],["sanct","Sanctuaire",function(x,z){return Math.abs(x)<34&&z<-82;}],["armes","Rue des armuriers",function(x,z){return Math.abs(x)<12&&z<-17&&z>-70;}],["gout","Rue des saveurs",function(x,z){return Math.abs(z)<12&&x>17&&x<74;}],["place","Place du grand cerisier",function(x,z){return Math.abs(x)<18&&Math.abs(z)<18;}]];
function zoneDe(x,z){for(var i=0;i<ZONES.length;i++)if(ZONES[i][2](x,z))return ZONES[i][0];return "";}
