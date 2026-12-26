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
var RIV=[-79,-69.5],BR=[0,34.4,-34.4,68.8,-68.8,103.2],MO=[94,-142,50,16]; // la rivière, ses six ponts, la montagne (x, z, rayon, hauteur)
var AV=[-103.2,-68.8,-34.4,0,34.4,68.8,103.2],FE=[86,0,21],CZ=-169; // les sept avenues, la place de la fête, le château
var QUAIS=[[32.6,69,36.2,88],[66.8,69,70.8,94],[101.4,69,105,88]],BAIN=[36,-178,8.5,5.5],ETANG=[-87,8.4,5.4,3.4];
var RIZ=[[-122,18,-106,28],[-104,18,-88,28],[-122,30,-112,42],[-122,52,-104,64],[-100,54,-86,64],[-108,32,-90,40]];
var CHEMINS=[{w:4,p:[[82,-93],[94,-92.6]]},{w:5,p:[[94,-92],[94,-95]]},{w:3.8,p:[],m:1},{w:4,p:[[37,-153],[38,-162],[36.4,-171]]},{w:4,p:[[35,-148],[46,-148]]},{w:4,p:[[-40.5,-125],[-56,-126],[-66,-119],[-69,-106],[-68.8,-92]]},{w:3,p:[[-56,-126],[-72,-133.4],[-86,-130],[-98,-138],[-105,-149],[-102,-160]]},{w:4,p:[[-79,60],[-90,49],[-101,46],[-113,46]]},{w:2.6,p:[[-75.6,0],[-95,0]],s:1},{w:2.2,p:[[-84,0],[-85.4,4]],s:1}];
(function(){for(var i=0;i<=28;i++){var t=i/28,a=Math.PI/2-t*Math.PI*1.5,r=48-t*35;CHEMINS[2].p.push([MO[0]+Math.cos(a)*r,MO[1]+Math.sin(a)*r]);}
 // les ruelles, derrière les maisons
 for(i=0;i<6;i++){var x=AV[i]+17.2;if(i>0)CHEMINS.push({w:3.4,p:i===5?[[x,-25],[x,-47]]:[[x,-15.6],[x,-47]],r:1});if(i>0)CHEMINS.push({w:3.4,p:i===5?[[x,25],[x,47]]:[[x,15.6],[x,47]],r:1});else CHEMINS.push({w:3.4,p:[[x,-16.6],[x,-47]],r:1});}})();
var MAIS=[],NV=0,GENN=["Maison d’un voisin","Maison d’un voisin","Maison d’un voisin","Fleuriste","Potier","Libraire","Marchand de lanternes","Pâtissier","Herboriste","Marchand de jouets"];
(function(){
 function m(id,x,z,n,o){MAIS.push(Object.assign({id:id,x:x,z:z,n:n,w:9.4,d:8,et:0,toit:0,cote:0,y:0},o||{}));}
 function g(x,z,n,o){var k=(NV*7+Math.floor(NV/10)*3)%10;m("voisin"+NV,x,z,n,Object.assign({gen:k,t3:k>2?1:0,et:(NV*5%7)>2?1:0,toit:(NV*5+Math.floor(NV/3))%3,cote:NV%2},o||{}));NV++;}
 var e=6.6,B=55.6,L=[19.7,31.1,42.5],C=[22.2,32.6,42.9];
 // les magasins de la grande rue
 var GR={W1:["gants",{toit:2}],W2:["echoppe",{et:1,cote:1}],W3:["marche",{toit:1}],E1:["tailleur",{et:1,toit:2,cote:1}],E2:["casques",{et:1,toit:1}],E3:["skins",{et:1,toit:0,t3:1}],w1:["arsenal",{et:1,toit:1}],w2:["forge",{toit:0}],w3:["peintre"],e1:["armurerie",{et:1,cote:1}],e2:["meubles",{toit:2}],e3:["artificier",{toit:1,et:1,t2:1}]};
 function gr(k,x,z,n){var q=GR[k];if(q&&q[1])m(q[0],x,z,n,q[1]);else g(x,z,n);}
 for(var i=0;i<3;i++){gr("W"+(i+1),-e,C[i],E0);gr("E"+(i+1),e,C[i],O0);gr("w"+(i+1),-e,-C[i],E0);gr("e"+(i+1),e,-C[i],O0);}
 // les pâtés de maisons : sur la rue du milieu, sur le quai et le long des avenues
 for(i=1;i<6;i++)[1,-1].forEach(function(s){var X0=AV[i],a=X0+e,b=AV[i+1]-e,c1=X0+11.3,c2=X0+23.1,q=s>0?N0:S;
  if(i===1&&s<0)m("dojo",X0+17.2,-e,S,{w:15,d:11,toit:0,et:1});
  else if(i!==5){if(i!==3)g(c1,s*e,q);else m(s>0?"the":"ramen",c2,s*e,q,s>0?{et:1,toit:2}:{toit:1});
   if(i===4&&s<0)m("sushi",c2,s*e,q,{et:1});else if(i!==3&&i!==2)g(c2,s*e,q);}
  if(i===5&&s>0)m("peche",c1,B,S,{toit:0,et:1,t2:1});else g(c1,s*B,s>0?S:N0);g(c2,s*B,s>0?S:N0);
  var R=i===1&&s<0?[23.2,33.2,43]:L;
  if(i!==3)R.forEach(function(z,k){if(i===5&&k===0)return;g(a,s*z,O0);});
  if(i!==2)R.forEach(function(z,k){if(i===5&&k===0)return;g(b,s*z,E0);});});
 // autour de l'arène, à l'est
 m("arene",109.8,0,O0,{w:16,d:12,toit:1,et:1});L.forEach(function(z){g(109.8,z,O0);g(109.8,-z,O0);});
 // ma maison au bout de la rue, le quartier des bêtes, l'avenue de l'ouest
 m("maison",-96.6,0,E0,{w:15,d:10,toit:2,cote:1,et:1});
 m("ecurie",-75.4,L[0],E0,{toit:0,t2:1});m("compagnons",-75.4,L[1],E0,{toit:1,t2:1});g(-75.4,L[2],E0);
 L.forEach(function(z,k){g(-75.4,-z,E0);if(k)g(-96.6,-z,O0);if(k)g(-109.8,-z,E0);});g(-91.9,-B,N0);g(-80.1,-B,N0);
 // le mur du sud, de chaque côté de la grande porte
 [-17.2,-27.6,-38,-48.4,-58.8,-69.2].forEach(function(x){g(x,69.8,N0);});
 // au nord de la rivière : le quai, l'allée des cerisiers, les deux avenues
 g(19.6,-93.4,S);[45.7,57.5,-45.7,-57.5,-80.1,-91.9].forEach(function(x){g(x,-93.4,S);});
 var Q=[-107.2,-117.1,-127,-136.9];Q.forEach(function(z,k){g(11.4,z,O0);g(27.8,z,E0);if(k<3)g(41,z,O0);if(k!==2)g(-41,z,E0);});
 m("temple",-19.6,-112,E0,{w:12,d:8,toit:1,face:"dojo"});
 m("legendes",-30,-154.4,S,{toit:0,et:1,t2:1});g(25.6,-154.4,S);
 m("parchemins",-72,-138,S,{toit:2,t2:1});
 m("saisons",MO[0]+3,MO[1]-6,S,{w:8.4,d:6,toit:2,t2:1,y:MO[3]});
 // lieux à part : le château, la grotte, le marchand qui change de place chaque jour
 MAIS.push({id:"chateau",sans:1,x:0,z:CZ+11,n:S,porte:[0,CZ+12.8],sort:[0,0,CZ+14],h:6,y:0,w:30},{id:"grotte",sans:1,x:48,z:-148,n:O0,porte:[46.4,-148],sort:[45,0,-148],h:5,y:0,w:9},{id:"mystere",sans:1,x:0,z:0,n:S,porte:[0,0],sort:[0,0,0],h:1.6,y:0,w:4});
})();
var MYS=[[-13.6,4.6,S],[86,-14,S],[56,67.4,N0],[-74,60,E0],[-12,-134,E0],[-51.6,-124,S],[70,-91.4,S],[16.4,-148,O0]];
function ici(id){for(var i=0;i<MAIS.length;i++)if(MAIS[i].id===id)return MAIS[i];return null;}
function lisse(t){t=clamp(t,0,1);return t*t*(3-2*t);}
function pontY(x,z){for(var i=0;i<BR.length;i++)if(Math.abs(x-BR[i])<2.6&&z<RIV[1]+3&&z>RIV[0]-3)return 1.35*Math.sin(Math.PI*(z-(RIV[0]-3))/(RIV[1]-RIV[0]+6));return 0;}
function mont(x,z){var d=Math.hypot(x-MO[0],z-MO[1]);return d<MO[2]?MO[3]*lisse((MO[2]-d)/(MO[2]-14)):0;}
function solY(x,z){if(IL)return IL.sol(x,z);return z<-60&&z>-86?pontY(x,z):x>40&&z<-90?mont(x,z):0;}
function rue(x,z){var a=Math.abs(x),b=Math.abs(z),i;if(z>-93.4&&z<RIV[0]+1)return x>-110&&x<106;if(z<-93.4){if(z<-157)return false;return a<4.4||a>28&&a<40.8&&z>-154||a<20&&z<-136||z<-142&&z>-154&&x>-41&&x<37||x>-28&&x<0&&z>-141;}
 if(z<=RIV[1]-.6)return false;if(z>70)return false;if(z>55.8)return x>-80&&x<118;if(z<-55.8)return x>-110&&x<118;if(b<6.4&&x>-76&&x<110||a<17&&b<17||Math.hypot(x-FE[0],z-FE[1])<FE[2])return true;for(i=1;i<7;i++)if(Math.abs(x-AV[i])<6.4)return true;return Math.abs(x-AV[0])<6.4&&z<-17;}
function mer(x,z){return z>69.8&&x>15;}
function surChemin(x,z,e){for(var i=0;i<CHEMINS.length;i++){var c=CHEMINS[i],p=c.p,w=c.w/2+(e||0);for(var j=0;j<p.length-1;j++){var ax=p[j][0],az=p[j][1],bx=p[j+1][0]-ax,bz=p[j+1][1]-az,t=clamp(((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz),0,1);if(Math.hypot(x-ax-bx*t,z-az-bz*t)<w)return true;}}return false;}
function dansRiz(x,z,e){return RIZ.some(function(q){return x>q[0]-e&&x<q[2]+e&&z>q[1]-e&&z<q[3]+e;});}
function pris(x,z,e){return rue(x,z)||rue(x+e,z)||rue(x-e,z)||rue(x,z+e)||rue(x,z-e)||z>RIV[0]-2-e*.5&&z<RIV[1]+2+e*.5||surChemin(x,z,e)||dansRiz(x,z,.4)||mer(x,z-e)||Math.hypot((x-BAIN[0])/(BAIN[2]+2+e),(z-BAIN[1])/(BAIN[3]+2+e))<1||Math.hypot((x-ETANG[0])/(ETANG[2]+1+e*.6),(z-ETANG[1])/(ETANG[3]+1+e*.6))<1||MAIS.some(function(m){if(m.sans)return m.id==="chateau"?a2(x)<22&&z<CZ+13&&z>CZ-22:m.id==="grotte"&&Math.hypot(x-m.x,z-m.z)<10;return Math.abs(x-m.x+m.n[0]*m.d/2)<(m.n[0]?m.d:m.w)/2+1+e&&Math.abs(z-m.z+m.n[1]*m.d/2)<(m.n[1]?m.d:m.w)/2+1+e;});}
function a2(x){return Math.abs(x);}
function dansMonde(x,z){if(IL)return IL.dans(x,z);if(z>69.2){for(var i=0;i<3;i++){var q=QUAIS[i];if(x>q[0]+.4&&x<q[2]-.4&&z<q[3]-.4)return true;}return false;}if(z>56)return x>-124&&x<117.4;return x>-124&&x<(z<-92?145:118)&&z>-195;}
var DECOR=[],LAMPES=[],MURS=[],RONDS=[],PORCHES=[],PTS=[],LUE=[];
/* objets posés : [case, x, z, hauteur en m, y] ; r : rayon d'obstacle */
function pose(k,x,z,h,r,y){DECOR.push([k,x,z,h,y==null?solY(x,z):y]);if(r)RONDS.push([x,z,r]);}
function point(a,nom,quoi,b,x,z,r,y){PTS.push({a:a,nom:nom,quoi:quoi,b:b,x:x,z:z,r:r||2.4,y:y||0});}
(function(){var i,j,k,x,z;
 function lot(l){l.forEach(function(q){pose(q[2],q[0],q[1],q[3],q[4]==null?.7:q[4]);});}
 function toro(l){l.forEach(function(q){pose("toro",q[0],q[1],1.75,.38);LAMPES.push([q[0],q[1],5.8,.9]);});}
 /* guirlande de lanternes tendue en travers d'une rue */
 function guirlande(x0,z0,x1,z1,n){for(var i=0;i<n;i++){var t=(i+.5)/n,y=5.3-Math.sin(t*Math.PI)*.75,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,k=(i+Math.round(z0+x0))%3;DECOR.push([k?"lanterne1":"lanterne0",x,z,.62,y]);LUE.push([x,y+.3,z,.95,k?[1,.74,.36]:[1,.45,.24],.42]);}}
 pose("cerisier0",0,-1,11.5,1.1);pose("cerisier1",-12.6,12.6,8.6,.7);pose("cerisier0",12.8,12.4,8.8,.7);pose("cerisier1",12.6,-12.8,8.8,.7);pose("cerisier0",-12.8,-12.6,8.4,.7);
 [[-3.4,0],[3.4,0],[0,3.2],[0,-3.4]].forEach(function(q){pose("fleurs",q[0]*.62,q[1]*.62-1,.7);});
 // étals de la place et de la fête
 [[-9.6,9.4],[9.8,9.2],[-9.4,-9.6],[74.5,-11.5],[97.5,-11.5],[74.5,12],[97.5,12]].forEach(function(q){MURS.push([q[0]-2,q[1]-.7,q[0]+2,q[1]+.7]);LAMPES.push([q[0],q[1],6,.8]);});
 pose("ombrelle",10.4,-8.6,3.1,.3);pose("ombrelle",7,-11,2.9,.3);pose("banc",10.4,-7.3,.8,.8);pose("banc",7.2,-9.8,.8,.8);
 // devant chaque maison : tonneaux, caisses, fleurs, bannière ou banc
 MAIS.forEach(function(m,i){if(m.sans||m.id==="maison"||m.id==="saisons"||m.id==="parchemins"||m.id==="temple")return;var f=function(a,b){return [m.x+m.n[1]*a+m.n[0]*b,m.z-m.n[0]*a+m.n[1]*b];},s=i%2?1:-1,k=i%7,q=f(s*(m.w/2-1.5),2.3),q2=f(-s*(m.w/2-1.2),2.2);
  if(k===0)pose("tonneaux",q[0],q[1],1.6,.7);else if(k===1)pose("caisses",q[0],q[1],1.55,.7);else if(k===2){pose("fleurs",q[0],q[1],.75,.4);pose("fleurs",q2[0],q2[1],.7,.4);}else if(k===3)pose(["ban0","ban1","ban2","ban3"][i%4],q[0],q[1],4,.25);else if(k===4){pose("banc",q[0],q[1],.8,.75);pose("fleurs",q2[0],q2[1],.75,.4);}else if(k===5)toro([q]);});
 // lanternes de pierre aux carrefours, guirlandes au-dessus des rues
 [-34.4,34.4,68.8,-68.8].forEach(function(X){[[-5.4,-7.6],[5.4,7.6],[-5.4,54],[5.4,-54]].forEach(function(q){toro([[X+q[0],q[1]]]);});});toro([[-5.6,-55],[5.6,-55],[-5.6,55],[5.6,55],[-5.6,18],[5.6,-18],[97.6,54],[97.6,-54],[108.6,10],[108.6,-10]]);
 AV.forEach(function(X,i){if(!i)return;[-37,-26.8,26.8,37].forEach(function(z,k){if((i+k)%2===0||X===0)guirlande(X-5.2,z,X+5.2,z,7);});});[-51.6,-23,23,45,57].forEach(function(x){guirlande(x,-5.2,x,5.2,7);});[17,51,-17,-51].forEach(function(x){guirlande(x,-56.6,x,-67,6);});
 // panneaux et carpes
 [[5,20.4],[-5,-19.6],[30,5],[-30,-5],[64,5],[-64,5],[5,-55.6],[-5,-95.6],[39.6,-141],[-40,-93.8],[88,-94.4],[-5,56.4]].forEach(function(q){pose("panneau",q[0],q[1],2.2,.3);});
 pose("carpes",28.8,7.2,6.4,.3);pose("carpes",14.8,-3,6.6,.3);pose("carpes",69.4,-13,6.4,.3);pose("carpes",-77.4,-6.4,6.4,.3);pose("carpes",20,68.6,6.4,.3);
 // promenade de la rivière : une rangée de cerisiers sur chaque rive
 for(i=0;i<21;i++){x=-108+i*11;if(BR.some(function(b){return Math.abs(x-b)<4.4;}))x+=5;pose(i%2?"cerisier0":"cerisier1",x,-67.4,7.8+h1(i)*1.2,.6);if(x<100)pose(i%2?"cerisier1":"cerisier0",x+2.4,-81.4,7.8+h1(i+4)*1.2,.6);if(i%2)toro([[x+4.6,-67.6]]);else if(x<96)toro([[x+7,-81.2]]);}
 // l'allée des mille cerisiers et la place du château
 for(i=0;i<9;i++){z=-97.6-i*4.6;pose(i%2?"cerisier0":"cerisier1",7.6,z,8.6+h1(i+3)*1.4,.6);pose(i%2?"cerisier1":"cerisier0",-7.6,z+1.4,8.6+h1(i+5)*1.4,.6);if(i%2)toro([[-5,z],[5,z+2]]);}
 [[-7,-143],[7,-143],[-15,-144],[15,-144],[-17.6,CZ+14.6],[17.6,CZ+14.6]].forEach(function(q){pose("banniere",q[0],q[1],5.4,.25);});[-5.4,5.4].forEach(function(q){pose("komainu",q,CZ+16.6,2.6,.6);});toro([[-19,-142],[19.4,-143.4],[34,-152.6]]);
 lot([[-23,-166,"pin",9],[23,-168,"pin",9.4],[-24,-180,"pin",10],[-23,-191,"cerisier0",9],[24,-190,"pin",9.6],[-36,-168,"pin",9],[-42,-160,"cerisier1",9]]);
 // le sanctuaire, à côté de l'allée
 pose("pagode",-20,-131,18,2);pose("omikuji",-13,-126,3.4,1.3);pose("puits",-14,-100.4,2.9,1);pose("komainu",-12.6,-106.4,2.2,.6);pose("komainu",-12.6,-117.6,2.2,.6);toro([[-24.6,-96],[-10.4,-120.6],[-24.6,-121.6],[-10.6,-139]]);lot([[-25,-100,"pin",8.6],[-25.6,-138.6,"cerisier1",8.4]]);
 point("omikuji","Papiers de la chance","Une prédiction par jour","Tirer",-13,-124.4,2.4);point("puits","Puits aux vœux","Lance une pièce et fais un vœu","Faire un vœu",-14,-99,2.2);
 // place de la fête
 pose("yagura",86,0,10.5,3.1);pose("pas_tir",86,15.6,1.7,.7);pose("taiko",79.6,5.4,2.6,.9);pose("taiko",92.4,5.4,2.6,.9);
 for(i=0;i<14;i++){var a=i/14*T+.22;if(Math.abs(Math.sin(a))<.36)continue;toro([[86+Math.cos(a)*18.6,Math.sin(a)*18.6]]);}
 for(i=0;i<40;i++){var u=i/40*T,rr=[8.6,14.2][i%2];LUE.push([86+Math.cos(u)*rr,5.2+Math.sin(u*5)*.25,Math.sin(u)*rr,.62,i%3===0?[1,.4,.2]:i%3===1?[1,.76,.34]:[1,.55,.7],.75]);}
 point("taiko","Grand tambour","Frappe en rythme, tout le village t’entend","Frapper",79.6,6.9,2.3);point("taiko","Grand tambour","Frappe en rythme, tout le village t’entend","Frapper",92.4,6.9,2.3);point("fusee","Pas de tir","Allume un feu d’artifice","Allumer",86,17.4,2.4);
 // les portes vers la nature sauvage, et le bateau
 [[-107.6,-61],[115.4,-61]].forEach(function(q){PTS.push({a:"sortirV",nom:"Terres sauvages",quoi:"Au-delà de cette porte commence la nature sauvage",b:"Sortir",x:q[0],z:q[1],r:3.2,y:0,lab:1,h:5.6});});QUAIS.forEach(function(q){PTS.push({a:"partirB",nom:"Mon bateau",quoi:"Prends la mer vers d’autres îles",b:"Partir",x:(q[0]+q[2])/2,z:75.4,r:3.2,y:0,lab:1,h:3.4});});
 // port
 pose("jonque",24,83,13,0,-1);pose("jonque",79,92,14,0,-1);pose("jonque",116,86,12,0,-1);pose("jonque",50,96,12,0,-1);[[39.4,78],[63.6,84],[73.6,79],[98,76],[108,80],[29,76]].forEach(function(q){pose("barque",q[0],q[1],1.9,0,-.95);});
 pose("sechoir",45,66.6,3,.9);pose("sechoir",56.6,66.8,3,.9);pose("sechoir",87,66.6,3,.9);[["caisses",28,66.6],["tonneaux",40.4,67.4],["caisses",63,66.6],["tonneaux",75.4,67.2],["caisses",96,66.8],["tonneaux",111,66.6]].forEach(function(q){pose(q[0],q[1],q[2],1.65,.75);});toro([[20.4,68.4],[51,68.6],[81,68.6],[92,68.6],[114.6,68.6]]);
 QUAIS.forEach(function(q){for(i=0;i<3;i++){z=q[1]+5+i*7;if(z<q[3]){LUE.push([q[0]+.2,2.1,z,1.2,[1,.72,.36],.5]);DECOR.push(["lanterne1",q[0]+.2,z,.8,1.6]);}}point("peche","Au bord de l’eau","Lance ta ligne et attends que ça morde","Pêcher",(q[0]+q[2])/2,q[3]-1.4,2.6);});
 // rizières, juste derrière le quartier des bêtes
 RIZ.forEach(function(q){for(x=q[0]+1.2;x<q[2]-.6;x+=1.9)for(z=q[1]+1;z<q[3]-.5;z+=1.8)DECOR.push(["riz",x+h1(x*3+z)*.3,z,.95+h1(x+z*7)*.3,0]);});
 lot([[-88,43.6,"epouvantail",2.6,.4],[-110,49,"epouvantail",2.6,.4],[-85.6,36,"foin",2,1.1],[-84.6,39.4,"foin",1.7,1],[-83.6,53.6,"foin",2.1,1.1],[-109.6,37,"foin",1.9,1],[-86.6,16.6,"pin",8.6],[-102,48.6,"cerisier1",8.6],[-118,46.4,"pin",9],[-83.4,66,"cerisier0",8.8]]);
 pose("roue",-101.6,42.4,4.4,1.5);point("epouvantail","Épouvantail","Il a l’air de vouloir te dire quelque chose…","Écouter",-88,45,2.3);
 // jardin de ma maison
 lot([[-93,12.6,"cerisier0",8.8],[-79,11.8,"erable",7.2],[-93,-11.4,"pin",8],[-80,-11.6,"cerisier1",8.6],[-86,-10.4,"bambou",7.4],[-88.6,-11.4,"bambou",8]]);[[-81.4,8],[-93.4,7],[-84,12.4]].forEach(function(q){pose("rocher",q[0],q[1],1.1+h1(q[0])*.5,.6);});[[-88.4,9],[-85.4,7.6],[-86.6,10.2]].forEach(function(q){pose("lotus",q[0],q[1],.55,0,-.02);});toro([[-79,2.4],[-84,-2.4],[-90.4,2.6],[-90.4,-2.6]]);
 point("koi","Bassin aux carpes","Elles viennent quand on leur donne à manger","Nourrir",-86,3.9,2.4);
 // ruelles : linge, puits, caisses, fleurs, bûches
 CHEMINS.forEach(function(c,n){if(!c.r)return;var X=c.p[0][0],a=Math.min(c.p[0][1],c.p[1][1])+3,b=Math.max(c.p[0][1],c.p[1][1])-3;for(var i=0;i<4;i++){var z=a+(b-a)*i/3,s=(i+n)%2?1:-1,k=(i*3+n*5)%8;if(k===0)pose("sechoir",X+s*1.5,z,2.6,.6);else if(k===1)pose("puits",X+s*1.3,z,2.4,.8);else if(k===2)pose("caisses",X+s*1.7,z,1.4,.6);else if(k===3)pose("fleurs",X+s*1.8,z,.8,.4);else if(k===4)pose("tonneaux",X+s*1.7,z,1.4,.6);else if(k===5)pose("buisson",X+s*1.8,z,1.2,.6);else if(k===6)pose("foin",X+s*1.6,z,1.5,.7);else toro([[X+s*1.9,z]]);}LAMPES.push([X,(a+b)/2,11,.5]);});
 // forêt de bambous
 for(i=0;i<420;i++){x=-124+h1(i*3+400)*82;z=-194+h1(i*5+410)*92;if(z>-103||pris(x,z,1.2)||Math.hypot(x+102,z+164)<7||x>-51&&z>-146)continue;if(x>-44&&h1(i)>.4)continue;pose("bambou",x,z,7.6+h1(i+90)*4,.42);}
 [[-60,-129],[-80,-126],[-92,-141],[-110,-143],[-72,-113],[-62,-112]].forEach(function(q,i){pose("champi",q[0]+3,q[1]-3,.7+h1(i)*.4);});toro([[-52,-122.6],[-63,-126],[-79,-128.6],[-92,-130],[-102,-139],[-108,-150]]);
 pose("jizo",-105.6,-166,1.7,.45);pose("jizo",-98.4,-166,1.7,.45);pose("jizo",-107.4,-163,1.5,.45);pose("jizo",-96.6,-163,1.5,.45);pose("omikuji",-102,-169.5,3.2,1.5);point("autel","Autel oublié","Personne n’est venu ici depuis longtemps","Prier",-102,-167.4,2.6);LAMPES.push([-102,-167,8,1]);LUE.push([-102,1.6,-168.6,3,[.5,1,.8],.6]);
 // montagne aux mille torii
 for(i=0;i<170;i++){var b=h1(i*7+3)*T,r0=15+h1(i*11+5)*46;x=MO[0]+Math.cos(b)*r0;z=MO[1]+Math.sin(b)*r0;if(pris(x,z,1.8)||x>144||z<-194||x<51||z>-133&&Math.abs(x-95)<24||z>-96)continue;pose(h1(i+900)<.6?"pin":h1(i)<.5?"erable":"cerisier1",x,z,7+h1(i+20)*3,.7);}
 pose("cloche",86,-139,5.2,1.7);point("cloche","Cloche de la montagne","On l’entend jusqu’au bout du village","Sonner",86,-136.6,2.8,MO[3]);point("pano","Point de vue","Regarde tout le village d’en haut","Regarder",95,-131.4,2.6,MO[3]);pose("banc",95,-133.6,.8,.7);toro([[82,-146],[103,-138],[90,-150]]);
 // sources chaudes
 for(i=0;i<18;i++){var c=i/18*T;if(c>1.05&&c<2.1)continue;pose("rocher",BAIN[0]+Math.cos(c)*(BAIN[2]+.7),BAIN[1]+Math.sin(c)*(BAIN[3]+.7),1+h1(i)*1.1,.7);}lot([[24.6,-184,"erable",8],[48,-185,"erable",8.6],[36,-188,"pin",9],[50,-172,"cerisier1",8.6],[25,-172,"erable",7.4],[47,-163,"erable",7.6],[30,-164.6,"pin",8]]);point("bain","Source chaude","Un bon bain : un cœur de plus et une garde solide","Se baigner",BAIN[0],BAIN[1]+BAIN[3]+1.6,3.4);[[27,-168],[45,-168]].forEach(function(q){pose("toro",q[0],q[1],1.75,.38);LAMPES.push([q[0],q[1],7,1]);});
 pose("rocher",45,-142,2.4,1.1);pose("rocher",45.4,-154.6,2.8,1.2);
 // arbres et buissons partout où il reste de l'herbe
 for(i=0;i<640;i++){x=-123+h1(i*3+1)*266;z=-194+h1(i*3+2)*262;if(x<-44&&z<-102||x>117&&z>-92)continue;if(pris(x,z,i%4?1.2:2.4)||Math.hypot(x-MO[0],z-MO[1])<52||Math.abs(x+86.5)<10.6&&Math.abs(z)<14.5)continue;if(RONDS.some(function(q){return Math.abs(q[0]-x)<3&&Math.abs(q[1]-z)<3;}))continue;if(i%4===0)pose(["pin","cerisier0","erable","cerisier1","pin","bambou"][Math.floor(h1(i+77)*6)],x,z,8+h1(i+9)*2.4,.7);else pose(i%3?"buisson":"fleurs",x,z,i%3?1.3:.8,i%3?.7:0);}
 // lisière : on ne voit jamais le bout du monde
 var LI=[[13,74],[10,82],[-12,82],[-76,82],[-127,80],[-127,-198],[148,-198],[148,-90],[122,-90],[122,69]];for(i=0;i<LI.length-1;i++){var p0=LI[i],p1=LI[i+1],dl=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),nb=Math.max(1,Math.round(dl/4.2));for(j=0;j<nb;j++){x=p0[0]+(p1[0]-p0[0])*j/nb;z=p0[1]+(p1[1]-p0[1])*j/nb;if(Math.abs(z+74)<8||Math.abs(x)<8&&z>70)continue;var ou=(j%3)*2.4,ux=(p1[1]-p0[1])/dl,uz=-(p1[0]-p0[0])/dl;DECOR.push([["pin","cerisier0","pin","bambou","pin"][(i+j)%5],x+ux*ou*(i>5?-1:-1),z+uz*ou*-1,8.4+h1(j+i*31)*4,0]);}}
})();
/* secrets : darumas cachés, coffres du jour, animaux */
var DAR=[[-17.2,-34],[17.2,38],[51.6,-30],[-51.6,36],[86,-45],[86,44],[-86,-44],[13.6,67.6],[116.6,-13],[35.6,86.6],[102.2,86.6],[67.6,92.8],[-81,66.6],[-119,49],[-101,-11.8],[-22,-139.6],[-26.4,-94.8],[24.4,-179],[-113,-160],[-62,-150],[133,-163],[100.4,-155.6],[57.4,-112],[116.6,66]];
var COF=[[15,-15.6],[-17.2,28],[17.2,-40],[51.6,42],[-51.6,-38],[86,-31],[86,32],[-86,-26],[62.4,60],[116,58],[-22,66.6],[-103,-52],[-117,44.6],[-88,31],[-104.6,29],[-100,13.4],[-77.6,-13],[112,-66],[-107,-60],[-106,-88],[8.6,-141.4],[-10,-138.6],[19,-143],[-36,-162],[28,-186],[50,-168],[-52,-134],[-78,-150],[-112,-128],[-92,-160],[68,-116],[124,-112],[114,-176],[78,-172],[97,-134.6],[106,-88],[60,-90.6]];
var BETS=[["shiba",-6,5,5,2.4],["shiba",40,2,7,2.4],["shiba",84,60,6,2.4],["shiba",-69,24,4,2.2],["shiba",-34,-20,5,2.2],["renard",-47,-128,6,2.8],["renard",-90,-120,8,2.8],["renard",112,-98,7,2.8],["kitsune",-104,-157,4,1.6],["tanuki",-70,-126,5,1.8],["tanuki",51.6,-28,8,1.8],["tanuki",-98,49,6,1.8],["singe",29,-174.6,3,1.2],["singe",43.6,-174,3,1.2],["singe",40,-160,5,1.6],["singe",104,-112,8,1.8],["cerf",2,-110,7,1.9],["cerf",-15,-134,5,1.9],["cerf",3,-140,8,1.9],["cerf",68,-170,8,1.9],["cerf",60,-104,7,1.9],["grue",-106,22,3,.6],["grue",-96,36,4,.6],["grue",-92,59,4,.6],["grue",-88.6,5.4,1,.2],["grue",20,-80,4,.7],["lapin",-84,50,6,2.6],["lapin",-116,47,5,2.6],["lapin",-86,-34,6,2.6],["lapin",132,-104,8,2.6],["lapin",-14,-121,4,2.6],["hibou",-57,-136.4,0,0],["hibou",-94,-133,0,0],["hibou",90,-144,0,0]];
var NB={shiba:"Shiba",renard:"Renard",kitsune:"Renard aux neuf queues",tanuki:"Tanuki",singe:"Singe",cerf:"Cerf",grue:"Grue",lapin:"Lapin",hibou:"Hibou",dragonnet:"Petit dragon"};
/* quartiers : [clé, nom, test] */
var ZONES=[["grotte","Grotte du dragon",function(){return P.lieu==="grotte";}],["port","Port des lanternes",function(x,z){return x>16&&z>56;}],["fete","Place de la fête",function(x,z){return Math.hypot(x-86,z)<21;}],["jardin","Jardin de ma maison",function(x,z){return x<-76&&Math.abs(z)<14.6;}],["champs","Rizières dorées",function(x,z){return x<-80&&z>14;}],["onsen","Sources chaudes",function(x,z){return Math.hypot(x-36,z+174)<15;}],["chateau","Château du Shogun",function(x,z){return Math.abs(x)<30&&z<-139;}],["mont","Montagne aux mille torii",function(x,z){return Math.hypot(x-MO[0],z-MO[1])<50;}],["autel","Autel oublié",function(x,z){return Math.hypot(x+102,z+164)<9;}],["bambous","Forêt de bambous",function(x,z){return x<-50&&z<-103;}],["allee","Allée des mille cerisiers",function(x,z){return Math.abs(x)<11&&z<-97;}],["sanct","Sanctuaire",function(x,z){return x<-9&&x>-29&&z<-94&&z>-142;}],["armes","Rue des armuriers",function(x,z){return Math.abs(x)<8&&z<-17&&z>-56;}],["gout","Rue des saveurs",function(x,z){return Math.abs(z)<8&&x>17&&x<64;}],["place","Place du grand cerisier",function(x,z){return Math.abs(x)<17&&Math.abs(z)<17;}]];
function zoneDe(x,z){if(IL)return "";for(var i=0;i<ZONES.length;i++)if(ZONES[i][2](x,z))return ZONES[i][0];return "";}
