/* Le village de Hanamura en 3D : rues, maisons des deux côtés, boutiques où l'on entre, habitants, ma maison. */
var Vil3=(function(){
"use strict";
var X=null,UV=__UV__,FOU=__FOULE__,RAY=null,rendu=null,scene=null,cam=null,toile=null,ok=0,mats={},tex={},dehors=null,piece=null,evt=function(){},T=2*Math.PI;
var P={x:0,z:52,a:0,mv:0,ph:0,lieu:""},cy=0,cyV=0,entree={x:0,y:0},tourne=0,moi=0,J=[],tk=0,jour=0,pres=null,fondu=0,L=[],pays=null,qual=1,vue={w:800,h:600},ETAT=null,bulles=null,noms=null;
var HU=.0118; // un trait du dessin = 1,18 cm
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function h1(n){var x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x);}

/* ---------- plan du village : x vers l'est, z vers le sud ; n = côté où regarde la façade ---------- */
var S=[0,1],N0=[0,-1],E0=[1,0],O0=[-1,0];
var NOMS={porte:"Partir en mission",temple:"Temple des énigmes",dojo:"Salle d’entraînement",arene:"Arène",maison:"Ma maison"};
var MAIS=[];
(function(){
 function m(id,x,z,n,o){MAIS.push(Object.assign({id:id,x:x,z:z,n:n,w:9.4,d:8,et:0,toit:0,cote:0},o||{}));}
 var v=0;function g(x,z,n,o){m("voisin"+v,x,z,n,Object.assign({gen:v%3,et:(v*7%3)?1:0,toit:v%3,cote:v%2},o||{}));v++;}
 var o=-6.6,e=6.6,p=10.3;
 // grande rue, au sud de la place
 g(o,56,E0);m("marche",o,56-p,E0,{toit:1});m("echoppe",o,56-2*p,E0,{et:1,toit:0,cote:1});m("gants",o,56-3*p,E0,{toit:2});
 g(e,56,O0);g(e,56-p,O0);m("casques",e,56-2*p,O0,{et:1,toit:1});m("tailleur",e,56-3*p,O0,{et:1,toit:2,cote:1});
 // grande rue, au nord
 m("arsenal",o,-25,E0,{et:1,toit:1});m("forge",o,-25-p,E0,{toit:0});g(o,-25-2*p,E0);g(o,-25-3*p,E0);
 m("armurerie",e,-25,O0,{et:1,toit:0,cote:1});m("meubles",e,-25-p,O0,{toit:2});g(e,-25-2*p,O0);g(e,-25-3*p,O0);
 // rue de l'est : à manger, puis l'arène
 m("ramen",25,o,S,{toit:1});m("sushi",25+p,o,S,{toit:0,et:1});g(25+2*p,o,S);g(25+3*p,o,S);
 m("the",25,e,N0,{et:1,toit:2});g(25+p,e,N0);g(25+2*p,e,N0);g(25+3*p,e,N0);
 m("arene",70,0,O0,{w:16,d:12,toit:1,et:1});
 // rue de l'ouest : l'entraînement, puis ma maison
 m("dojo",-28.5,o,S,{w:15,d:11,toit:0,et:1});g(-28.5-12.8,o,S);g(-28.5-12.8-p,o,S);
 g(-25,e,N0);g(-25-p,e,N0);g(-25-2*p,e,N0);g(-25-3*p,e,N0);
 m("maison",-70,0,E0,{w:10.5,toit:2,cote:1});
 // au-delà du pont
 m("temple",0,-101,S,{w:12,d:8,toit:1,face:"dojo"});
})();
var RIV=[-79,-69.5]; // la rivière
function solY(x,z){if(Math.abs(x)<2.6&&z<RIV[1]+3&&z>RIV[0]-3){var u=(z-(RIV[0]-3))/(RIV[1]-RIV[0]+6);return 1.35*Math.sin(Math.PI*u);}return 0;}
function rue(x,z){return Math.abs(x)<6.4&&z>-70&&z<66||Math.abs(z)<6.4&&x>-71&&x<71||Math.abs(x)<17&&Math.abs(z)<17||Math.abs(x)<4.4&&z<=-78&&z>-97||Math.abs(x)<9&&z<=-88&&z>-102;}
var DECOR=[],LAMPES=[],MURS=[],RONDS=[],PORCHES=[];
/* objets posés : [case, x, z, hauteur en m, rayon d'obstacle, y] */
function pose(k,x,z,h,r,y){DECOR.push([k,x,z,h,y||0]);if(r)RONDS.push([x,z,r]);}
(function(){var i,k;
 pose("cerisier0",0,-1,11.5,1.1);pose("cerisier1",-12.6,12.6,8.6,.7);pose("cerisier0",12.8,12.4,8.8,.7);pose("cerisier1",12.6,-12.8,8.8,.7);pose("cerisier0",-12.8,-12.6,8.4,.7);
 [[-10.6,-83,"cerisier1",9],[10.4,-84,"cerisier0",9.4],[-13,-96,"cerisier0",8.6],[13.4,-97,"cerisier1",9],[-21,-86,"pin",9],[22,-88,"pin",9.6],[-62,14,"cerisier0",8.8],[-60,-13,"cerisier1",8.4],[-73,-11,"pin",8.6],[-75,12,"bambou",8],[-78,8,"bambou",9],[62,15,"pin",9],[61,-16,"cerisier0",8.6],[-16,58,"pin",9],[17,60,"cerisier1",8.8],[-18,34,"cerisier0",8],[19,30,"pin",8.6],[-19,-46,"cerisier1",8.6],[19,-50,"cerisier0",8.4],[-20,-66,"bambou",8.6],[-23,-64,"bambou",9.4],[20,-66,"bambou",8.6],[24,-63,"bambou",9],[36,18,"cerisier0",8.4],[-40,19,"pin",8.4],[48,-19,"cerisier1",8.4],[-50,-21,"cerisier0",8.6]].forEach(function(q){pose(q[2],q[0],q[1],q[3],.7);});
 for(i=0;i<46;i++){var a=i/46*T,r=84+h1(i)*16;k=["pin","cerisier0","bambou","cerisier1","pin"][i%5];var x=Math.cos(a)*r,z=Math.sin(a)*r-10;if(z>RIV[0]-3&&z<RIV[1]+3||Math.abs(x)<14&&z<-60)continue;pose(k,x,z,8+h1(i+9)*4);}
 [[-3.4,0],[3.4,0],[0,3.2],[0,-3.4]].forEach(function(q,j){pose("fleurs",q[0]*.62,q[1]*.62-1,.7);});
 // étals de la place
 [["etal0",-9.6,9.4,1],["etal1",9.8,9.2,1],["etal2",-9.4,-9.6,1]].forEach(function(q){MURS.push([q[1]-2,q[2]-.7,q[1]+2,q[2]+.7]);});
 pose("ombrelle",10.4,-8.6,3.1,.3);pose("ombrelle",7,-11,2.9,.3);pose("banc",10.4,-7.3,.8,.8);pose("banc",7.2,-9.8,.8,.8);pose("tonneaux",-5.4,15.6,1.7,.8);pose("caisses",5.6,15.4,1.7,.8);pose("panneau",4.8,20.4,2.2,.3);pose("panneau",-4.6,-19.6,2.2,.3);
 pose("tonneaux",17.2,-5.2,1.6,.7);pose("caisses",-5.4,51,1.6,.7);pose("caisses",30.2,5.4,1.5,.7);pose("tonneaux",-5.4,-40.4,1.7,.7);
 pose("carpes",-59.5,7.6,6,.3);pose("carpes",58,7.8,6.4,.3);pose("carpes",14.8,-3,6.6,.3);
 [["ban0",-15.4,7.2],["ban1",60.5,-7.4],["ban1",60.5,7.2],["ban2",18.2,7.4],["ban3",5.4,62.4],["ban3",-5.4,62.4],["ban0",-20,-5.6],["ban0",-37,-5.6],["ban1",7.4,17.4],["ban2",-7.4,17.4]].forEach(function(q){pose(q[0],q[1],q[2],4.4,.25);});
 // lanternes de pierre le long des rues
 [[-5.6,61],[5.6,41],[-5.6,20.6],[5.6,20.2],[-15.6,-15.6],[15.8,15.6],[5.6,-19.4],[-5.6,-50.6],[5.6,-61],[-5.6,-66],[5.6,-66.4],[40.5,5.6],[51,-5.6],[63,5.4],[-18.4,5.6],[-46.5,-5.6],[-60,-5.6],[-62,5.4],[-4.6,-83],[4.6,-83],[-4.6,-91],[4.6,-91],[-8,-97.4],[8,-97.4]].forEach(function(q){pose("toro",q[0],q[1],1.75,.38);LAMPES.push([q[0],q[1],5.6,.9]);});
 for(i=0;i<34;i++){var x2=(h1(i*3+1)-.5)*150,z2=(h1(i*3+2)-.5)*140;if(rue(x2,z2)||z2>RIV[0]-2&&z2<RIV[1]+2||MAIS.some(function(m){return Math.abs(m.x-x2)<12&&Math.abs(m.z-z2)<12;}))continue;pose(i%3?"buisson":"fleurs",x2,z2,i%3?1.3:.8,i%3?.7:0);}
 // torii du temple et de la porte : panneaux fixes, tournés vers la rue
})();
/* ---------- habitants : promeneurs (points de passage) et groupes qui discutent ---------- */
var PASSE=[["rose",[[-3.8,58],[-3.2,-60]],1.15,1],["samourai",[[4.2,50],[4,-62]],1.35,0,"Je garde la rue. Tout est calme ce soir."],["verte",[[2.4,-14],[2.6,48]],1.1,1],["ancien",[[-3,44],[-3.4,20]],.6,0,"Les énigmes ? Va donc au temple, de l’autre côté du pont."],["porteur",[[-1.6,60],[-1.2,8],[-58,3.4]],1.7,0],["moine",[[1.6,-94],[1.2,-20]],.95,0,"La patience ouvre toutes les portes."],["garcon",[[-7,8],[8,9],[9,-8],[-8,-8]],3.4,0],["fillette",[[-8,7],[7,8],[8,-9],[-9,-7]],3.4,0],["chien",[[-9,6],[6,7],[7,-10],[-10,-6]],3.4,0],
 ["voyageur",[[58,2],[20,1.8],[3,12],[3,60]],1.4,1,"J’arrive de loin. Quel beau village !"],["violette",[[20,-2.6],[56,-2.4]],1.1,1],["rose",[[-20,2.8],[-58,2.6]],1.1,1],["samourai",[[-56,-2.6],[56,-3.4]],1.4,0,"À l’arène, seul le meilleur reste debout."],["porteur",[[56,3.4],[18,3.6],[3.4,-18],[3,-62]],1.7,0],["verte",[[-4,-20],[-3.8,-60]],1.05,1],["ancien",[[-22,-2],[-44,-1.8]],.6,0,"Dors bien, et tu seras plus fort demain."],["garcon",[[30,0],[52,1]],3.2,0],["fillette",[[31,1],[53,2]],3.2,0],["moine",[[-56,1],[-18,.8]],.95,0,"Respire. Marche. Le reste suit."],["voyageur",[[2,-62],[1.8,20]],1.3,1],["violette",[[-2.4,52],[-2.2,24]],1.05,0],["verte",[[24,2.4],[60,2.2]],1.1,0],["bavarde0",[[0,0],[1,1]],0,0]].filter(function(q){return q[2];}),
FIXES=[["fruitiere",-9.6,8.5,"Goûte mes pommes !",["Des fruits bien frais !","Les pommes sont sucrées !"]],["cuisinier",9.8,8.3,"Ramen chaud pour les samouraïs !",["Ramen ! Ramen bien chaud !"]],["marchand",-9.4,-10.5,"Des masques, des moulins à vent !",["Qui veut un masque ?"]],["mangeur",9.6,-7,"Mmmh, délicieux !",["Mmmh !"]],["mangeuse",11.2,-7,"Le meilleur thé du pays.",0],["bavarde",-11.6,5,"Tu as vu les nouvelles tenues ?",["Tu as vu le tailleur ?","Oh, vraiment ?"]],["bavard",-10.5,5.1,"Le forgeron vend des lames de feu !",["Le forgeron est très occupé."]],["cliente",-9,11.2,0,["J’en prends trois !"]],["client",10.6,11.2,0,["Hmm, laquelle choisir…"]],["gourmand",7.6,11,"Tu veux de ma pomme d’amour ?",0],["samourai",5,-26,"L’armure rouge me plairait bien…",["Trop chère pour moi…"]],["cliente",5,24,"Le kimono rose est superbe.",["Regarde ce tissu !"]],["bavarde",22,-4.2,0,["On va manger des ramen ?"]],["cliente",23.1,-4.2,0,["Oui, avec plaisir !"]],["bavard",-4.8,-27.4,0,["Dix-sept armes ! Je les veux toutes."]],["samourai",-4.9,-34,"Le forgeron aiguise les lames.",0],["gourmand",34,-4,0,["Je veux des sushis !"]],["bavard",57.6,-3.6,0,["Ce soir, je parie sur toi !"]],["bavarde",57.4,3.8,0,["Bonne chance, samouraï !"]],["samourai",-24,-4,"Au dojo, tu peux te battre contre tes coéquipiers.",["Entraîne-toi tous les jours."]],["garcon",-33,-3.8,0,["J’ai touché la cible dorée !"]],["moine",6.6,-93,"Trois erreurs, et l’énigme gagne.",["Réfléchis avant de frapper."]],["ancien",-6.4,-92,"Ce temple cache des énigmes sans fin.",0],["fillette",2.6,-3.8,0,["Il est grand, ce cerisier !"]],["chat",-2,2.6,"Miaou.",0],["chat",-61.4,-3.2,"Miaou.",["Ronron…"]],["chien",-60.2,3.4,"Ouaf !",0],["client",-4.7,41,0,["Des onigiris tout frais !"]],["bavarde",4.8,33.2,0,["Ce masque fait peur !"]],["voyageur",3.8,61,"La grande porte mène aux missions.",0]];
var GENS=[];
/* ---------- petite fabrique de géométrie ---------- */
function Lot(){this.p=[];this.u=[];this.c=[];this.l=[];this.i=[];this.n=0;}
Lot.prototype={
 /* quatre coins dans l'ordre bas gauche, bas droite, haut droite, haut gauche ; r : case ; k : clair-obscur ; l : lumière des lanternes */
 q:function(a,b,c,d,r,k,l){var v=[a,b,c,d],t=[[r[0],r[3]],[r[2],r[3]],[r[2],r[1]],[r[0],r[1]]],i;for(i=0;i<4;i++){this.p.push(v[i][0],v[i][1],v[i][2]);this.u.push(t[i][0],t[i][1]);var kk=k==null?1:k.length===4?k[i]:k,co=kk.length?kk:[kk,kk,kk];this.c.push(co[0],co[1],co[2]);this.l.push(l==null?0:l.length?l[i]:l);}var n=this.n;this.i.push(n,n+1,n+2,n,n+2,n+3);this.n+=4;},
 mesh:function(mat){var g=new X.BufferGeometry();g.setAttribute("position",new X.Float32BufferAttribute(this.p,3));g.setAttribute("uv",new X.Float32BufferAttribute(this.u,2));g.setAttribute("teint",new X.Float32BufferAttribute(this.c,3));g.setAttribute("lum",new X.Float32BufferAttribute(this.l,1));g.setIndex(this.i);var m=new X.Mesh(g,mat);m.matrixAutoUpdate=false;m.frustumCulled=false;return m;}};
/* repère local d'une maison : a le long de la façade, b vers la rue */
function repere(m){var n=m.n,x=m.x,z=m.z;return function(a,y,b){return [x+n[1]*a+n[0]*b,y,z-n[0]*a+n[1]*b];};}
function bloc(G,f,a0,a1,y0,y1,b0,b1,r,k,l){k=k||[1,1,1];var s=function(v){return [k[0]*v,k[1]*v,k[2]*v];};G.q(f(a0,y0,b1),f(a1,y0,b1),f(a1,y1,b1),f(a0,y1,b1),r,s(1),l);G.q(f(a1,y0,b1),f(a1,y0,b0),f(a1,y1,b0),f(a1,y1,b1),r,s(.8),l);G.q(f(a0,y0,b0),f(a0,y0,b1),f(a0,y1,b1),f(a0,y1,b0),r,s(.8),l);G.q(f(a0,y1,b1),f(a1,y1,b1),f(a1,y1,b0),f(a0,y1,b0),r,s(1.08),l);G.q(f(a1,y0,b0),f(a0,y0,b0),f(a0,y1,b0),f(a1,y1,b0),r,s(.72),l);}
/* un pan de toit de tuiles, répété tous les 4,4 m */
function pan(G,f,a0,a1,y0,b0,y1,b1,r,k,l,sens){var L0=Math.abs(a1-a0),n=Math.max(1,Math.round(L0/4.4)),h=Math.hypot(y1-y0,b1-b0)/4.4,i,v0=r[3]-(r[3]-r[1])*Math.min(1,h);for(i=0;i<n;i++){var u=a0+(a1-a0)*i/n,w=a0+(a1-a0)*(i+1)/n;G.q(f(u,y0,b0),f(w,y0,b0),f(w,y1,b1),f(u,y1,b1),[r[0],v0,r[2],r[3]],k,l);}}
function maison(F,M,m){var f=repere(m),w=m.w,h=w>12?w*.3:w*424/1024,W=w/2,d=m.d,r=UV["f_"+(m.face||(m.gen!=null?"gen"+m.gen:m.id))],c=UV["cote"+m.cote],tu=UV["toit"+m.toit],bs=UV.bois,H=h,k,y2;
 // une grande maison : la porte au milieu, la façade répétée aux deux bouts
 if(w>12){var u0=r[0],u1=r[2],du=u1-u0,mid=w*.62;F.q(f(-mid/2,0,0),f(mid/2,0,0),f(mid/2,h,0),f(-mid/2,h,0),r,1,.75);var c9=UV.cote0;[[-W,-mid/2],[mid/2,W]].forEach(function(z){M.q(f(z[0],0,0),f(z[1],0,0),f(z[1],h,0),f(z[0],h,0),UV["mur_int"],.86,.62);});}
 else F.q(f(-W,0,0),f(W,0,0),f(W,h,0),f(-W,h,0),r,1,.75);
 M.q(f(W,0,0),f(W,0,-d),f(W,h,-d),f(W,h,0),c,.86,.24);M.q(f(-W,0,-d),f(-W,0,0),f(-W,h,0),f(-W,h,-d),c,.86,.24);M.q(f(W,0,-d),f(-W,0,-d),f(-W,h,-d),f(W,h,-d),c,.66,.08);
 // marche de pierre et auvent
 bloc(M,f,-1.9,1.9,0,.14,0,1.15,UV.pierre,[1,1,1],.6);
 pan(M,f,-W-.7,W+.7,H-.28,1.75,H+.16,.8,tu,[1,1,1],.34);pan(M,f,-W-.7,W+.7,H+.16,.8,H+.95,-.35,tu,[.92,.92,.92],.18);M.q(f(-W-.7,H-.42,1.72),f(W+.7,H-.42,1.72),f(W+.7,H-.26,1.76),f(-W-.7,H-.26,1.76),bs,.7,.4);M.q(f(-W-.7,H-.42,1.72),f(-W-.7,H-.1,0),f(W+.7,H-.1,0),f(W+.7,H-.42,1.72),bs,.42,.5);
 [-1,1].forEach(function(s){var a=s*(W+.7);M.q(f(a,H-.42,1.74),f(a,H-.42,-.35),f(a,H+.95,-.35),f(a,H-.24,1.76),UV.bois2,.72,.2);bloc(M,f,s*(W-.25)-.09,s*(W-.25)+.09,0,H-.3,1.36,1.54,bs,[.86,.8,.76],.5);});
 var y=H+.35,b=-.35,W2=W;
 if(m.et){W2=W*.93;y2=H+.7+W2*2*248/1024*.98;k=UV["etage"+m.cote];M.q(f(-W2,H+.5,-.9),f(W2,H+.5,-.9),f(W2,y2,-.9),f(-W2,y2,-.9),k,1,.62);M.q(f(W2,H+.5,-.9),f(W2,H+.5,-d+.4),f(W2,y2,-d+.4),f(W2,y2,-.9),[c[0],c[1],c[2],c[1]+(c[3]-c[1])*.5],.84,.12);M.q(f(-W2,H+.5,-d+.4),f(-W2,H+.5,-.9),f(-W2,y2,-.9),f(-W2,y2,-d+.4),[c[0],c[1],c[2],c[1]+(c[3]-c[1])*.5],.84,.12);M.q(f(W2,H+.5,-d+.4),f(-W2,H+.5,-d+.4),f(-W2,y2,-d+.4),f(W2,y2,-d+.4),[c[0],c[1],c[2],c[1]+(c[3]-c[1])*.5],.64,.05);y=y2-.05;b=-.9;}
 // grand toit à deux pentes, bords relevés
 var r0=b+.95,rm=-d/2,rf=-d-.75+(m.et?.4:0),hy=(r0-rm)*.62,A=W2+1.05,A2=W2+.75;
 [[r0,1],[rf,-1]].forEach(function(z){var q=z[1]>0?function(a,yy,bb){return f(a,yy,bb);}:function(a,yy,bb){return f(-a,yy,bb);},m1=rm+(z[0]-rm)*.55;pan(M,q,-A,A,y-.16,z[0],y+hy*.3,m1,tu,[1.02,1.02,1.02],.1);pan(M,q,-A,A,y+hy*.3,m1,y+hy,rm,tu,[.9,.9,.9],.03);M.q(q(-A,y-.34,z[0]),q(A,y-.34,z[0]),q(A,y-.14,z[0]),q(-A,y-.14,z[0]),bs,.62,.2);M.q(q(-A,y-.34,z[0]),q(-A,y+.02,rm),q(A,y+.02,rm),q(A,y-.34,z[0]),bs,.36,.25);});
 [-1,1].forEach(function(s){var a=s*W2,j=UV.cote1,jj=[j[0],j[1]+.02,j[2],j[1]+.09];M.q(f(a,y-.1,s>0?r0-.9:rf+.9),f(a,y-.1,s>0?rf+.9:r0-.9),f(a,y+hy-.1,rm),f(a,y+hy-.1,rm),jj,.72,.06);});
 bloc(M,f,-A-.1,A+.1,y+hy-.1,y+hy+.26,rm-.24,rm+.24,UV.blanc,[.2,.21,.28],0);[-1,1].forEach(function(s){bloc(M,f,s*(A+.05)-.16,s*(A+.05)+.16,y+hy,y+hy+.62,rm-.3,rm+.3,UV.blanc,[.24,.25,.33],0);});
 // enseigne au-dessus de la porte
 var en=UV["e_"+m.id]||m.id==="temple"&&UV.e_porte;if(en&&m.id!=="temple"){var ew=w>12?2.3:1.85,ey=H+.12;bloc(M,f,-ew-.08,ew+.08,ey-.06,ey+ew*.96,1.36,1.5,bs,[.7,.6,.5],.5);M.q(f(-ew,ey,1.52),f(ew,ey,1.52),f(ew,ey+ew*.9,1.52),f(-ew,ey+ew*.9,1.52),en,1.1,.75);}
 // obstacles, porte, lanternes
 var p0=f(-W-.1,0,.05),p1=f(W+.1,0,-d-.1);MURS.push([Math.min(p0[0],p1[0]),Math.min(p0[2],p1[2]),Math.max(p0[0],p1[0]),Math.max(p0[2],p1[2])]);
 p0=f(-W-.9,0,2);p1=f(W+.9,0,-d-.4);PORCHES.push([Math.min(p0[0],p1[0]),Math.min(p0[2],p1[2]),Math.max(p0[0],p1[0]),Math.max(p0[2],p1[2])]);
 [-1,1].forEach(function(s){var q=f(s*(W-.25),0,1.45);RONDS.push([q[0],q[2],.2]);q=f(s*1.75,0,1.5);DECOR.push([m.gen!=null?"lanterne1":"lanterne0",q[0],q[2],.98,H-1.42]);if(w>8){q=f(s*(W-.9),0,1.62);DECOR.push([m.gen!=null?"lanterne0":"lanterne1",q[0],q[2],.86,H-1.3]);}});
 var pd=f(0,0,1.9);LAMPES.push([pd[0],pd[2],7.4,1]);m.porte=[pd[0],pd[2]];m.sort=f(0,0,2.6);m.h=H;}
/* ---------- matières : images peintes, teinte du soir ou du jour, brume, lumière des lanternes ---------- */
var NUA={soir:{t:[.76,.63,.79],w:[.52,.37,.16],b:[.29,.2,.32],n:26,f:128,h:1},jour:{t:[1.1,1.07,1.03],w:[.0,.0,.0],b:[.84,.88,.9],n:46,f:190,h:.0},dedans:{t:[.86,.8,.78],w:[.3,.22,.1],b:[.1,.07,.07],n:60,f:120,h:1}},U={};
function matieres(){U={teinte:{value:new X.Vector3()},chaud:{value:new X.Vector3()},brume:{value:new X.Vector3()},bn:{value:20},bf:{value:120}};
 var vs="attribute vec3 teint;attribute float lum;varying vec2 vU;varying vec3 vC;varying float vB;uniform vec3 teinte,chaud;uniform float bn,bf;void main(){vU=uv;vC=teint*(teinte+chaud*lum);vec4 m=modelViewMatrix*vec4(position,1.);vB=smoothstep(bn,bf,-m.z);gl_Position=projectionMatrix*m;}",
 fs="uniform sampler2D map;uniform vec3 brume;varying vec2 vU;varying vec3 vC;varying float vB;void main(){vec4 t=texture2D(map,vU);gl_FragColor=vec4(mix(t.rgb*vC,brume,vB),1.);}",
 // panneaux toujours tournés vers la caméra : coin = décalage, place = pied
 vb="uniform float coupe;attribute vec2 coin;attribute float lum;varying vec2 vU;varying vec3 vC;varying float vB;uniform vec3 teinte,chaud;uniform float bn,bf;void main(){vU=uv;vC=teinte+chaud*lum;vec3 d=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec4 m=viewMatrix*modelMatrix*vec4(position,1.);m=viewMatrix*vec4((modelMatrix*vec4(position,1.)).xyz+d*coin.x+vec3(0.,coin.y,0.),1.);vB=smoothstep(bn,bf,-m.z);gl_Position=-m.z<coupe?vec4(2.,2.,2.,1.):projectionMatrix*m;}",
 fb="uniform sampler2D map;uniform vec3 brume;varying vec2 vU;varying vec3 vC;varying float vB;void main(){vec4 t=texture2D(map,vU);if(t.a<.5)discard;gl_FragColor=vec4(mix(t.rgb*vC,brume,vB),1.);}",
 vg="attribute vec2 coin;attribute vec4 lueur;varying vec2 vU;varying vec4 vC;varying float vB;uniform float bn,bf;void main(){vU=uv;vC=lueur;vec4 m=modelViewMatrix*vec4(position,1.);m.xy+=coin;vB=smoothstep(bn,bf,-m.z);gl_Position=projectionMatrix*m;}",
 fg="uniform sampler2D map;uniform float force;varying vec2 vU;varying vec4 vC;varying float vB;void main(){float a=texture2D(map,vU).a;gl_FragColor=vec4(vC.rgb*a*vC.a*(1.-vB)*force,1.);}",
 vo="attribute float alpha;varying vec2 vU;varying float vA;void main(){vU=uv;vA=alpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fo="uniform sampler2D map;varying vec2 vU;varying float vA;void main(){gl_FragColor=vec4(.03,.02,.06,texture2D(map,vU).a*vA);}";
 function u(t,o){return Object.assign({map:{value:t}},U,o||{});}
 mats.maisons=new X.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u(tex.maisons)});mats.murs=new X.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u(tex.murs),side:X.DoubleSide});mats.sol=new X.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u(tex.sol)});mats.herbe=new X.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u(tex.herbe)});mats.eau=new X.ShaderMaterial({vertexShader:vs.replace("vU=uv;","vU=uv+vec2(tps*.02,tps*.008);").replace("uniform float bn","uniform float tps;uniform float bn"),fragmentShader:fs,uniforms:u(tex.eau,{tps:{value:0}})});
 mats.dedans=new X.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u(tex.murs)});
 mats.objets=new X.ShaderMaterial({vertexShader:vb,fragmentShader:fb,uniforms:u(tex.objets,{coupe:{value:3}}),side:X.DoubleSide});mats.fixes=new X.ShaderMaterial({vertexShader:vs,fragmentShader:fb.replace("varying vec3 vC;varying float vB;void","varying vec3 vC;varying float vB;void"),uniforms:u(tex.objets),side:X.DoubleSide});mats.gens=new X.ShaderMaterial({vertexShader:vb,fragmentShader:fb,uniforms:u(tex.foule,{coupe:{value:1.3}}),side:X.DoubleSide});
 mats.lueurs=new X.ShaderMaterial({vertexShader:vg,fragmentShader:fg,uniforms:u(tex.objets,{force:{value:1}}),transparent:true,depthWrite:false,blending:X.AdditiveBlending});
 mats.ombres=new X.ShaderMaterial({vertexShader:vo,fragmentShader:fo,uniforms:{map:{value:tex.objets}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 mats.ciel=new X.ShaderMaterial({vertexShader:"varying vec2 vU;void main(){vU=uv;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}",fragmentShader:"uniform sampler2D map;uniform vec3 brume;varying vec2 vU;void main(){vec3 c=texture2D(map,vec2(vU.x,clamp(vU.y,.004,.996))).rgb;gl_FragColor=vec4(mix(c,brume,smoothstep(.62,.74,vU.y)),1.);}",uniforms:{map:{value:tex.soir},brume:U.brume},side:X.BackSide,depthWrite:false});}
function ambiance(k){var a=NUA[k];U.teinte.value.fromArray(a.t);U.chaud.value.fromArray(a.w);U.brume.value.fromArray(a.b);U.bn.value=a.n;U.bf.value=a.f;mats.lueurs.uniforms.force.value=a.h;mats.ciel.uniforms.map.value=k==="jour"?tex.jour:tex.soir;}
/* billes : lot de panneaux tournés vers la caméra */
function Billes(n,mat,dyn){this.n=n;var g=this.g=new X.BufferGeometry(),i,ix=[];this.pos=new Float32Array(n*12);this.coin=new Float32Array(n*8);this.uv=new Float32Array(n*8);this.lum=new Float32Array(n*4);for(i=0;i<n;i++)ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);
 g.setAttribute("position",new X.BufferAttribute(this.pos,3));g.setAttribute("coin",new X.BufferAttribute(this.coin,2));g.setAttribute("uv",new X.BufferAttribute(this.uv,2));g.setAttribute("lum",new X.BufferAttribute(this.lum,1));if(dyn)["position","uv","coin","lum"].forEach(function(k){g.attributes[k].setUsage(X.DynamicDrawUsage);});g.setIndex(ix);this.m=new X.Mesh(g,mat);this.m.frustumCulled=false;}
Billes.prototype.met=function(i,x,y,z,w,h,r,fl,lum,cx){var p=this.pos,c=this.coin,u=this.uv,k,a=i*12,b=i*8;cx=cx==null?.5:cx;for(k=0;k<4;k++){p[a+k*3]=x;p[a+k*3+1]=y;p[a+k*3+2]=z;this.lum[i*4+k]=lum;}var x0=-w*cx,x1=w*(1-cx),u0=fl?r[2]:r[0],u1=fl?r[0]:r[2];if(fl){x0=-w*(1-cx);x1=w*cx;}c[b]=x0;c[b+1]=0;c[b+2]=x1;c[b+3]=0;c[b+4]=x1;c[b+5]=h;c[b+6]=x0;c[b+7]=h;u[b]=u0;u[b+1]=r[3];u[b+2]=u1;u[b+3]=r[3];u[b+4]=u1;u[b+5]=r[1];u[b+6]=u0;u[b+7]=r[1];};
Billes.prototype.maj=function(tout){var a=this.g.attributes;a.position.needsUpdate=a.uv.needsUpdate=a.coin.needsUpdate=true;if(tout)a.lum.needsUpdate=true;};
var RATIO={};function ratio(k){var r=UV[k];return (r[2]-r[0])/(r[3]-r[1]);}
function lumiere(x,z){var l=0;for(var i=0;i<LAMPES.length;i++){var q=LAMPES[i],d=Math.hypot(q[0]-x,q[1]-z);if(d<q[2])l+=q[3]*Math.pow(1-d/q[2],1.5);}return Math.min(1.25,l);}
/* ombres rondes et lueurs */
function Ronds(n){this.n=n;this.p=new Float32Array(n*12);this.a=new Float32Array(n*4);var g=this.g=new X.BufferGeometry(),r=UV.ombre,u=[],ix=[];for(var i=0;i<n;i++){u.push(r[0],r[1],r[2],r[1],r[2],r[3],r[0],r[3]);ix.push(i*4,i*4+2,i*4+1,i*4,i*4+3,i*4+2);}g.setAttribute("position",new X.BufferAttribute(this.p,3).setUsage(X.DynamicDrawUsage));g.setAttribute("alpha",new X.BufferAttribute(this.a,1).setUsage(X.DynamicDrawUsage));g.setAttribute("uv",new X.Float32BufferAttribute(u,2));g.setIndex(ix);this.m=new X.Mesh(g,mats.ombres);this.m.frustumCulled=false;this.m.renderOrder=1;}
Ronds.prototype.met=function(i,x,y,z,r,a){var p=this.p,k=i*12;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q,j){p[k+j*3]=x+q[0]*r;p[k+j*3+1]=y+.03;p[k+j*3+2]=z+q[1]*r*.8;});for(var j=0;j<4;j++)this.a[i*4+j]=a;};
Ronds.prototype.maj=function(){this.g.attributes.position.needsUpdate=this.g.attributes.alpha.needsUpdate=true;};
function lueurs(l){var n=l.length,p=[],c=[],u=[],q=[],ix=[],r=UV.halo;l.forEach(function(z,i){[[-1,-1,r[0],r[3]],[1,-1,r[2],r[3]],[1,1,r[2],r[1]],[-1,1,r[0],r[1]]].forEach(function(k){p.push(z[0],z[1],z[2]);c.push(k[0]*z[3],k[1]*z[3]);u.push(k[2],k[3]);q.push(z[4][0],z[4][1],z[4][2],z[5]);});ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);});var g=new X.BufferGeometry();g.setAttribute("position",new X.Float32BufferAttribute(p,3));g.setAttribute("coin",new X.Float32BufferAttribute(c,2));g.setAttribute("uv",new X.Float32BufferAttribute(u,2));g.setAttribute("lueur",new X.Float32BufferAttribute(q,4));g.setIndex(ix);var m=new X.Mesh(g,mats.lueurs);m.frustumCulled=false;m.renderOrder=3;return m;}
/* ---------- construction de la rue ---------- */
function construit(){dehors=new X.Group();var F=new Lot(),M=new Lot(),R=new Lot(),H=new Lot(),O=new Lot(),i,j,x,z,ci=2;
 MAIS.forEach(function(m){maison(F,M,m);});
 for(i=-52;i<52;i++)for(j=-58;j<50;j++){x=i*ci;z=j*ci;if(z>=RIV[0]&&z+ci<=RIV[1]+1)continue;var st=rue(x+ci/2,z+ci/2),l=[lumiere(x,z+ci),lumiere(x+ci,z+ci),lumiere(x+ci,z),lumiere(x,z)],G=st?R:H,e=st?3.2:5,u0=x/e,v0=z/e;if(!st&&Math.hypot(x,z)>112)continue;G.q([x,0,z+ci],[x+ci,0,z+ci],[x+ci,0,z],[x,0,z],[u0,v0,u0+ci/e,v0+ci/e],st?.96+.08*h1(i*7+j*13):.92+.16*h1(i*3+j*5),l);
  if(st){var f=function(a,y,b){return [a,y,b];};[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=x+ci/2+d[0]*ci,nz=z+ci/2+d[1]*ci;if(rue(nx,nz)||nz>RIV[0]&&nz<RIV[1]+1)return;var a0=d[0]?x+ci/2+d[0]*ci/2:x,b0=d[1]?z+ci/2+d[1]*ci/2:z;bloc(M,f,d[0]?a0-.13:a0,d[0]?a0+.13:a0+ci,0,.13,d[1]?b0-.13:b0,d[1]?b0+.13:b0+ci,UV.pierre,[1.05,1.04,1.06],l[0]*.8);});}}
 var fw=function(a,y,b){return [a,y,b];};
 // rivière, berges et pont rouge
 var W=new Lot();for(i=-13;i<13;i++)W.q([i*8,-.5,RIV[1]+1],[i*8+8,-.5,RIV[1]+1],[i*8+8,-.5,RIV[0]],[i*8,-.5,RIV[0]],[i*8/6,0,(i*8+8)/6,1.7],1,.25);for(i=-13;i<13;i++){M.q([i*8+8,-.6,RIV[1]+1],[i*8,-.6,RIV[1]+1],[i*8,.02,RIV[1]+1],[i*8+8,.02,RIV[1]+1],UV.pierre,.8,.1);M.q([i*8,-.6,RIV[0]],[i*8+8,-.6,RIV[0]],[i*8+8,.02,RIV[0]],[i*8,.02,RIV[0]],UV.pierre,.8,.1);bloc(M,fw,i*8,i*8+8,0,.22,RIV[1]+1,RIV[1]+1.5,UV.pierre,[1,1,1],.1);}
 var z0=RIV[0]-3,z1=RIV[1]+3,n=16;for(i=0;i<n;i++){var a=z0+(z1-z0)*i/n,b=z0+(z1-z0)*(i+1)/n,ya=1.35*Math.sin(Math.PI*i/n),yb=1.35*Math.sin(Math.PI*(i+1)/n);M.q([-2.6,yb,b],[2.6,yb,b],[2.6,ya,a],[-2.6,ya,a],UV.bois2,1.05,.5);[-2.6,2.6].forEach(function(X0){M.q([X0,yb-.35,b],[X0,ya-.35,a],[X0,ya,a],[X0,yb,b],UV.rouge,.9,.4);[.55,1.02].forEach(function(h){var t=.11;M.q([X0,yb+h,b],[X0,ya+h,a],[X0,ya+h+t,a],[X0,yb+h+t,b],UV.rouge,1.1,.5);});});if(i%2===0)[-2.6,2.6].forEach(function(X0){bloc(M,fw,X0-.1,X0+.1,ya-.3,ya+1.25,a-.1,a+.1,UV.rouge,[1.05,1,1],.5);bloc(M,fw,X0-.13,X0+.13,ya+1.25,ya+1.42,a-.13,a+.13,UV.blanc,[.95,.75,.3],.5);});}
 // torii : la grande porte, le temple
 function fixe(k,x,z,h,cx){var r=UV[k],w=h*ratio(k);O.q([x-w/2,0,z],[x+w/2,0,z],[x+w/2,h,z],[x-w/2,h,z],r,1,.7);}
 fixe("torii",0,65.4,8.4);fixe("torii",0,-64.5,7.2);fixe("torii",0,-84,7.4);fixe("torii",0,-89.5,7.4);
 [["etal0",-9.6,9.4],["etal1",9.8,9.2],["etal2",-9.4,-9.6]].forEach(function(q){fixe(q[0],q[1],q[2]+.6,4.2);fixe(q[0],q[1],q[2]-.6,4.2);LAMPES.push([q[1],q[2],6,.8]);});
 [[-3.6,65.4],[3.6,65.4],[-3.1,-64.5],[3.1,-64.5],[-3.2,-84],[3.2,-84],[-3.2,-89.5],[3.2,-89.5]].forEach(function(q){RONDS.push([q[0],q[1],.6]);});
 dehors.add(F.mesh(mats.maisons),M.mesh(mats.murs),R.mesh(mats.sol),H.mesh(mats.herbe),W.mesh(mats.eau),O.mesh(mats.fixes));
 var D=new Billes(DECOR.length,mats.objets);DECOR.forEach(function(q,i){D.met(i,q[1],q[4],q[2],q[3]*ratio(q[0]),q[3],UV[q[0]],i%2&&/ceris|pin|bamb|buis/.test(q[0]),/lant/.test(q[0])?1.15:q[0]==="toro"?.7:Math.min(.8,lumiere(q[1],q[2])*.8),q[0]==="carpes"?.06:.5);});D.maj(1);dehors.add(D.m);
 var Lu=[];DECOR.forEach(function(q){if(/lanterne/.test(q[0]))Lu.push([q[1],q[4]+.5,q[2],1.5,q[0]==="lanterne0"?[1,.42,.2]:[1,.68,.3],.5]);else if(q[0]==="toro")Lu.push([q[1],q[4]+1.25,q[2],1.4,[1,.72,.36],.5]);});dehors.add(lueurs(Lu));
 // cylindre du ciel, vu de l'intérieur
 var g=new X.CylinderGeometry(50,50,78,40,1,true),uv=g.attributes.uv;for(i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));var c=new X.Mesh(g,mats.ciel);g.translate(0,15,0);c.frustumCulled=false;c.renderOrder=-5;scene.add(c);pays=c;
 // pétales
 var pe=new Billes(70,mats.objets,true);pe.l=[];for(i=0;i<70;i++)pe.l.push([(h1(i)-.5)*34,h1(i+70)*8,(h1(i+140)-.5)*34,h1(i+210)]);dehors.petales=pe;dehors.add(pe.m);
 scene.add(dehors);}
/* ---------- habitants ---------- */
var foule=null,ombres=null,CEL=[204/2448,266.4/2930];
function peuple(){GENS=[];PASSE.forEach(function(q,i){var a=q[1][0],b=q[1][1],u=h1(i*5+2);GENS.push({k:q[0],pts:q[1],s:0,x:a[0]+(b[0]-a[0])*u,z:a[1]+(b[1]-a[1])*u,v:q[2],ach:q[3],t:q[4]||"",cad:i*131,pas:0,fl:0,lieu:""});});FIXES.forEach(function(q,i){GENS.push({k:q[0],x:q[1],z:q[2],t:q[3]||"",cause:q[4]||null,cad:i*97+40,fl:i%2,lieu:""});});}
function gensPiece(l){GENS=GENS.filter(function(q){return !q.lieu;});l.forEach(function(q,i){GENS.push({k:q[0],x:q[1],z:q[2],t:q[3]||"",cause:q[4]||null,cad:i*97+300,fl:q[1]>0?1:0,lieu:P.lieu,qui:q[5]||0});});}
function habitants(dt){var i,q,r=[Math.cos(cy),Math.sin(cy)],n=0,m,HG=2.42;
 GENS.forEach(function(q){if(q.lieu!==P.lieu){return;}var dx=P.x-q.x,dz=P.z-q.z,d=Math.hypot(dx,dz),pro=d<2.3,vx=0,vz=0,mv=0;
  if(q.pts){if(q.stop>0)q.stop-=dt;else if(!(pro&&q.t)){var b=q.pts[(q.s+1)%q.pts.length],ex=b[0]-q.x,ez=b[1]-q.z,l=Math.hypot(ex,ez);if(q.pts.length===2&&q.ret){b=q.pts[0];ex=b[0]-q.x;ez=b[1]-q.z;l=Math.hypot(ex,ez);}if(l<.4){if(q.pts.length===2)q.ret=!q.ret;else{q.s=(q.s+1)%q.pts.length;if(q.s===q.pts.length-1&&q.pts.length===3){q.pts=q.pts.slice().reverse();q.s=0;}}}else{vx=ex/l*q.v;vz=ez/l*q.v;var g=d<1.1?.25:1;q.x+=vx*dt*g;q.z+=vz*dt*g;q.pas+=q.v*dt;mv=1;}if(q.ach&&Math.floor(q.pas/22)!==q.der){q.der=Math.floor(q.pas/22);if(q.der)q.stop=2.4;}}}
  var sx=mv?vx*r[0]+vz*r[1]:pro&&q.t?dx*r[0]+dz*r[1]:0;if(Math.abs(sx)>.25)q.fl=sx<0;q.d=d;
  m=FOU[q.k];if(!m||n>=foule.n)return;var c;if(m[1])c=mv?Math.floor(q.pas*(q.v>2?2.1:2.8))%6:6+Math.floor((tk+q.cad)/44)%2;else c=[0,1,2,1][Math.floor((tk+q.cad)/(q.k==="forgeron"?9:24))%4];c+=m[0];var u0=(c%12)*CEL[0],v0=Math.floor(c/12)*CEL[1],lu=P.lieu?.5:jour?0:Math.min(.9,.22+.6*(q.li==null||mv&&tk%20===0?q.li=lumiere(q.x,q.z):q.li));
  foule.met(n,q.x,solY(q.x,q.z)-.06,q.z,HG*204/266.4,HG,[u0+.0006,v0+.0006,u0+CEL[0]-.0006,v0+CEL[1]-.0012],q.fl,lu);ombres.met(n,q.x,solY(q.x,q.z),q.z,.46,.42);n++;});
 for(i=n;i<foule.n;i++){foule.met(i,0,-50,0,0,0,[0,0,0,0],0,0);ombres.met(i,0,-50,0,0,0);}foule.maj(1);return n;}
/* ---------- les samouraïs : planche de 24 dessins, dos, face et profil ---------- */
var CW=236,CH=254;
function feuille(q,z){var W=CW*6*z,H=CH*4*z,c=document.createElement("canvas"),g,i,j;c.width=Math.round(W);c.height=Math.round(H);g=c.getContext("2d");function a(n,f){var x=(n%6),y=Math.floor(n/6);g.save();g.beginPath();g.rect(x*CW*z,y*CH*z,CW*z,CH*z);g.clip();g.setTransform(z,0,0,z,(x+.5)*CW*z,((y+1)*CH-14)*z);f(g);g.restore();}
 for(i=0;i<6;i++){a(i,function(g){Persos.vue(g,q,0,i/6,1);});a(6+i,function(g){Persos.vue(g,q,1,i/6,1);});}
 var cad=Persos.REG.cad,leg=Persos.REG.leger;Persos.REG.cad=1;for(i=0;i<8;i++){var e=Persos.mk("ninja",0,0,1);["perso","ar","el","arm","cas","gan","ten"].forEach(function(k){e[k]=q[k];});e.sz=q.perso===3?1.1:q.perso===2?.95:1;e.dos=1;Persos.play(e,"calme",1);e.wind=1;for(j=0;j<30;j++)Persos.step(e);if(i<6){e.wind=4;Persos.play(e,"course",1);for(j=0;j<37+Math.round(i*37/6);j++)Persos.step(e);}else for(j=0;j<(i-6)*60;j++)Persos.step(e);(function(e){a(i<6?12+i:22+i-6,function(g){Persos.image();Persos.ninja(g,e);});})(e);}Persos.REG.cad=cad;Persos.REG.leger=leg;
 a(18,function(g){Persos.vue(g,q,0,0,0);});a(19,function(g){Persos.vue(g,q,0,.25,.12);});a(20,function(g){Persos.vue(g,q,1,0,0);});a(21,function(g){Persos.vue(g,q,1,.25,.12);});return c;}
function habille(o,q){var c=feuille(q,o.i===moi?1.3:.95);if(o.tex)o.tex.dispose();o.tex=new X.CanvasTexture(c);o.tex.flipY=false;o.tex.colorSpace=X.NoColorSpace;o.tex.generateMipmaps=false;o.tex.minFilter=X.LinearFilter;if(!o.mesh){o.b=new Billes(1,mats.gens.clone(),true);o.b.m.material.uniforms=Object.assign({map:{value:null},coupe:{value:.6}},U);o.mesh=o.b.m;o.mesh.renderOrder=0;scene.add(o.mesh);}o.b.m.material.uniforms.map.value=o.tex;o.q=q;}
function samourai(o,dt){var vis=o.lieu===P.lieu;o.mesh.visible=vis;if(!vis)return;var da=o.a-cy;da=Math.atan2(Math.sin(da),Math.cos(da));var ab=Math.abs(da),v=o.v||0;if(ab<.72)v=0;else if(ab>2.42)v=1;else if(ab>.86&&ab<2.28)v=da>0?2:3;o.v=v;var c;if(o.mv>.05){o.ph+=dt*(v>1?1.75:1.55)*Math.min(1.3,.5+o.mv);c=Math.floor(o.ph*6)%6+(v===0?0:v===1?6:12);}else{var k=Math.floor(tk/46)%2;c=v===0?18+k:v===1?20+k:22+k;}
 var u=1/6,w=1/4,x=(c%6)*u,y=Math.floor(c/6)*w,lu=P.lieu?.5:jour?0:Math.min(.9,.24+.6*lumiere(o.x,o.z));o.b.met(0,o.x,solY(o.x,o.z)-.105,o.z,CW*HU,CH*HU,[x+.001,y+.001,x+u-.001,y+w-.001],v===3,lu);o.b.maj(1);}
/* ---------- intérieurs ---------- */
var STYLE={forge:["mur_int","pierre"],arsenal:["mur_int","tatami"],armurerie:["mur_int","sol_bois"],dojo:["mur_int","tatami"],maison:["mur_int2","tatami"],tailleur:["mur_int2","sol_bois"],the:["mur_int2","tatami"],sushi:["mur_int2","sol_bois"]},FORMEDECO={lanterne:[-3.9,-3.6],bonsai:[-1.5,-4.4],sabres:[1.5,-4.5],paravent:[4.6,-3.9],aquarium:[4.7,-1.2],neko:[4.5,1.2],armure:[-4.8,-1.4],coffret:[4.4,3]};
function meubleTex(l,c,W0,H0,f){var a=document.createElement("canvas");a.width=W0*c;a.height=H0*Math.ceil(l.length/c);var g=a.getContext("2d");l.forEach(function(o,i){g.save();g.translate((i%c)*W0,Math.floor(i/c)*H0);f(g,o,i);g.restore();});var t=new X.CanvasTexture(a);t.flipY=false;t.colorSpace=X.NoColorSpace;t.generateMipmaps=false;t.minFilter=X.LinearFilter;return t;}
function places(n){var l=[],i;if(n<=4){for(i=0;i<n;i++)l.push([(i-(n-1)/2)*2.7,-1.7+(i%2?.0:0)]);return l;}if(n<=8){for(i=0;i<n;i++){var c=i%2?1:-1,k=Math.floor(i/2);l.push([c*(n<=6?3.9:4.1),2.4-k*2.15]);}return l;}var col=[-5.2,-2.1,2.1,5.2];for(i=0;i<n;i++)l.push([col[i%4]+(i>=16?1.05:0),2.7-Math.floor(i/4)*1.95]);if(n>16)l[16]=[0,-3.2];return l;}
function entrePiece(id){videPiece();var g=piece=new X.Group(),M=new Lot(),st=STYLE[id]||["mur_int","sol_bois"],mu=UV[st[0]],so=UV[st[1]],W=7.4,D=5.6,H=4.4,i,f=function(a,y,b){return [a,y,b];},m=MAIS.filter(function(q){return q.id===id;})[0],ray=RAY[id],n;piece.obj=[];piece.nomId=id;piece.W=W;piece.D=D;
 for(i=0;i<4;i++)for(n=0;n<3;n++)M.q([-W+i*3.7,0,-D+(n+1)*3.74],[-W+(i+1)*3.7,0,-D+(n+1)*3.74],[-W+(i+1)*3.7,0,-D+n*3.74],[-W+i*3.7,0,-D+n*3.74],so,1,.5);
 for(i=0;i<3;i++)M.q([-W+i*4.933,0,-D],[-W+(i+1)*4.933,0,-D],[-W+(i+1)*4.933,H,-D],[-W+i*4.933,H,-D],mu,1,[.5,.5,.2,.2]);
 for(i=0;i<2;i++){M.q([-W,0,D-i*5.6],[-W,0,D-(i+1)*5.6],[-W,H,D-(i+1)*5.6],[-W,H,D-i*5.6],mu,.88,[.4,.4,.15,.15]);M.q([W,0,-D+i*5.6],[W,0,-D+(i+1)*5.6],[W,H,-D+(i+1)*5.6],[W,H,-D+i*5.6],mu,.88,[.4,.4,.15,.15]);}
 for(i=0;i<4;i++)for(n=0;n<2;n++)M.q([-W+i*3.7,0,D+(n+1)*3.7],[-W+(i+1)*3.7,0,D+(n+1)*3.7],[-W+(i+1)*3.7,0,D+n*3.7],[-W+i*3.7,0,D+n*3.7],so,.8,.4);
 for(i=0;i<2;i++){M.q([-W,0,D+7.4-i*3.7],[-W,0,D+3.7-i*3.7],[-W,H,D+3.7-i*3.7],[-W,H,D+7.4-i*3.7],mu,.7,.3);M.q([W,0,D+i*3.7],[W,0,D+3.7+i*3.7],[W,H,D+3.7+i*3.7],[W,H,D+i*3.7],mu,.7,.3);}
 for(i=0;i<3;i++)M.q([W-i*4.933,0,D],[W-(i+1)*4.933,0,D],[W-(i+1)*4.933,H,D],[W-i*4.933,H,D],mu,.86,.35);
 M.q([1.5,0,D-.03],[-1.5,0,D-.03],[-1.5,3.4,D-.03],[1.5,3.4,D-.03],UV.tissu,.5,.2);
 for(i=0;i<5;i++)bloc(M,f,-W,W,H-.3,H,-D+i*2.6,-D+i*2.6+.24,UV.bois,[.8,.72,.66],.2);bloc(M,f,-W,W,0,.16,-D,-D+.12,UV.bois,[.7,.62,.56],.3);
 for(i=0;i<4;i++)M.q([-W+i*3.7,H,-D],[-W+(i+1)*3.7,H,-D],[-W+(i+1)*3.7,H,D+7.4],[-W+i*3.7,H,D+7.4],UV.bois,[.5,.42,.38],.2);
 // paillasson de sortie
 M.q([-1.3,.02,D-.1],[1.3,.02,D-.1],[1.3,.02,D-1.5],[-1.3,.02,D-1.5],UV.tissu,1,.5);
 var l=[],Lu=[],gens=[];piece.rect=[];
 if(ray){n=ray.obj.length;var pl=places(n);l=ray.obj;var py=ray.obj[0].c==="arm"||ray.obj[0].c==="ten"?.28:.72;
  l.forEach(function(o,i){var p=pl[i];bloc(M,f,p[0]-.62,p[0]+.62,0,py,p[1]-.42,p[1]+.42,UV.bois2,[1,.92,.86],.55);bloc(M,f,p[0]-.68,p[0]+.68,py,py+.07,p[1]-.48,p[1]+.48,UV.tissu,[1,1,1],.7);piece.rect.push([p[0]-.6,p[1]-.4,p[0]+.6,p[1]+.4]);piece.obj.push({o:o,x:p[0],z:p[1],y:py+.07,i:i});Lu.push([p[0],py+.85,p[1]-.1,1.5,[1,.78,.42],.3]);});
  // comptoir et marchand
  bloc(M,f,-2.3,2.3,0,1.05,-4.5,-3.7,UV.bois2,[.92,.82,.74],.6);bloc(M,f,-2.42,2.42,1.05,1.15,-4.6,-3.6,UV.rouge,[1,.9,.9],.7);piece.rect.push([-2.3,-4.6,2.3,-3.7]);gens.push([ray.qui,0,-4.9,ray.dit,[ray.dit],1]);
  var cl={arsenal:[["samourai",-3.6,3.4,"Moi, je prends la massue.",["Quelle belle lame !"]],["garcon",3.8,1.7,0,["Je veux les éventails !"]]],ramen:[["mangeur",-5.6,.6,"Slurp… délicieux !",["Mmmh !"]],["mangeuse",5.4,1.4,0,["Encore un bol !"]]],sushi:[["mangeur",5.4,.8,"Le poisson est très frais.",0],["gourmand",-5.2,1.6,0,["J’adore les makis !"]]],the:[["mangeuse",-5.4,.8,"Ce thé réchauffe le cœur.",0],["bavard",5.2,1.2,0,["Encore un mochi ?"]]],forge:[["samourai",5,1.6,"Bien aiguisée, s’il te plaît.",0]],tailleur:[["rose",-1.6,3.2,0,["J’adore le rose !"]],["violette",1.8,-2.2,0,["Quelle belle soie."]]],echoppe:[["cliente",1.7,1.9,0,["Celui-ci porte chance ?"]],["fillette",-1.6,2.8,0,0]],casques:[["garcon",1.6,1.8,0,["Je veux le masque !"]]],meubles:[["cliente",1.6,2.1,0,["Pour ma maison, je prends ça."]]]}[id];if(cl)gens=gens.concat(cl);}
 else if(id==="maison"){var oc=ETAT.decos();l=oc.map(function(k){return {c:"deco",i:k};});l.forEach(function(o,i){var p=FORMEDECO[o.i];piece.obj.push({deco:1,o:o,x:p[0],z:p[1],y:0,i:i,h:2.5});piece.rect.push([p[0]-.5,p[1]-.35,p[0]+.5,p[1]+.35]);if(o.i==="lanterne")Lu.push([p[0],1.9,p[1],3.4,[1,.7,.34],.8]);});
  bloc(M,f,-4.7,-1.5,0,.26,.5,2.5,UV.bois2,[1,.9,.8],.5);M.q([-4.6,.34,2.4],[-1.6,.34,2.4],[-1.6,.34,.6],[-4.6,.34,.6],UV.futon,1,.6);bloc(M,f,-4.6,-1.6,.24,.325,.6,2.4,UV.blanc,[.92,.9,.88],.5);bloc(M,f,-4.5,-3.9,.34,.52,.85,2.15,UV.blanc,[1,.96,.94],.6);piece.lit=[-3.1,1.5];
  bloc(M,f,-6.9,-5.9,0,2.5,-4.6,-2.6,UV.bois2,[.86,.7,.6],.4);bloc(M,f,-5.92,-5.86,.2,2.3,-3.66,-3.54,UV.blanc,[.3,.2,.14],.4);piece.rect.push([-6.9,-4.6,-5.9,-2.6]);piece.armoire=[-5.3,-3.6];
  bloc(M,f,.4,2.6,0,.5,-1.2,.4,UV.bois2,[1,.86,.74],.5);piece.rect.push([.4,-1.2,2.6,.4]);piece.table=[1.5,.9];Lu.push([1.5,1.1,-.4,2,[1,.72,.38],.6]);gens.push(["chat",3.4,3.4,"Ronron… Bienvenue chez toi.",["Ronron…"],1]);}
 else{ // maison d'un voisin : une famille et un cadeau à trouver
  var v=+id.slice(6)||0,qui=[["ancien","fillette"],["bavarde","garcon"],["violette","client"],["moine","chat"],["cliente","bavard"],["voyageur","chien"]][v%6],mots=["Entre, entre ! Le coffre est pour toi.","Un samouraï chez nous ! Prends ce cadeau.","Reviens demain matin, il y aura une surprise.","Tu as faim ? Va goûter les ramen, rue de l’est."],pz=[-2.6,.5];
  bloc(M,f,-1.4,1.4,0,.5,-1.6,.2,UV.bois2,[1,.86,.74],.5);piece.rect.push([-1.4,-1.6,1.4,.2]);bloc(M,f,-6.9,-5.8,0,1.9,-4,-1,UV.bois2,[.8,.66,.56],.4);piece.rect.push([-6.9,-4,-5.8,-1]);bloc(M,f,3.2,6.4,0,.24,-4.6,-2.6,UV.futon,[1,1,1],.5);piece.rect.push([3.2,-4.6,6.4,-2.6]);
  l=[{c:"deco",i:["lanterne","bonsai","paravent","neko"][v%4]},{c:"deco",i:"coffret"}];piece.obj.push({deco:1,o:l[0],x:-3.8,z:-4.4,y:0,i:0,h:2.4},{cadeau:id,o:l[1],x:4.6,z:1.4,y:0,i:1,h:1.9});piece.rect.push([4.1,1.1,5.1,1.7]);Lu.push([4.6,.7,1.3,1.7,[1,.8,.4],.5]);gens=[[qui[0],-2.6,.9,mots[v%4],[mots[v%4]],1],[qui[1],2.2,-.4,"Bonjour, samouraï !",["Tu es très fort !"],0]];}
 [[-5.4,-3.6],[5.4,-3.6],[0,1]].forEach(function(p,i){Lu.push([p[0],3.4,p[1],2.8,[1,.66,.3],.42]);});
 g.add(M.mesh(mats.dedans));
 // lanternes suspendues
 var D=new Billes(3,mats.objets);[[-5.4,-3.6],[5.4,-3.6],[0,1]].forEach(function(p,i){D.met(i,p[0],3,p[1],1.05*ratio("lanterne1"),1.05,UV[i===2?"lanterne0":"lanterne1"],0,1.1);});D.maj(1);g.add(D.m);
 // objets exposés, et leurs étiquettes
 if(l.length){var co=Math.min(6,l.length),lg=Math.ceil(l.length/co),k=l.length>10?1.05:1.3,CX=206*k,CY=206*k;piece.t1=meubleTex(l,co,CX,CY,function(c,o){c.scale(k,k);c.translate(103,196);if(o.c==="deco")c.scale(1.18,1.18);Persos.objet(c,o.c,o.i);});var b=piece.b=new Billes(l.length,mats.gens.clone(),true);b.m.material.uniforms=Object.assign({map:{value:piece.t1},coupe:{value:.6}},U);piece.cases=[co,lg];g.add(b.m);if(ray){piece.liste=l;etiquettes();}}
 g.add(lueurs(Lu));piece.gens=gens;scene.add(g);}
function etiquettes(){var l=piece.liste,co=4;if(piece.t2)piece.t2.dispose();piece.t2=meubleTex(l,co,256,92,function(c,o){var e=ETAT.etat(o),t=e.e===2?(o.c==="ach"?"Complet":o.c==="deco"?"Chez toi":o.c==="miam"?"Mangé":"Porté"):e.e===1?"À toi":e.p.toLocaleString("fr-FR");c.fillStyle=e.e===2?"#dcf0d2":"#fbf3df";c.strokeStyle="#1b1715";c.lineWidth=4;c.beginPath();c.rect(4,4,248,84);c.fill();c.stroke();c.textAlign="center";c.textBaseline="middle";c.fillStyle="#1b1715";var z=30;do{c.font=z+"px Texte,Georgia,serif";z-=2;}while(c.measureText(o.n).width>234&&z>14);c.fillText(o.n,128,30);c.font="32px Texte,Georgia,serif";c.fillStyle=e.e===2?"#2f7a3c":e.e===1?"#3a5a9c":e.p<=ETAT.points()?"#a8641a":"#b03a3a";c.fillText(t,128,65);});
 if(!piece.e){piece.e=new Billes(l.length,mats.gens.clone(),true);piece.e.m.material.uniforms=Object.assign({map:{value:piece.t2},coupe:{value:.6}},U);piece.add(piece.e.m);piece.e.m.renderOrder=1;}piece.e.m.material.uniforms.map.value=piece.t2;piece.cases2=[co,Math.ceil(l.length/co)];}
function videPiece(){if(!piece)return;scene.remove(piece);piece.traverse(function(o){if(o.geometry)o.geometry.dispose();});if(piece.t1)piece.t1.dispose();if(piece.t2)piece.t2.dispose();piece=null;}
function dessinePiece(){var c=piece.cases;if(!c)return;piece.obj.forEach(function(q){var pr=pres&&pres.q===q,z=(q.deco||q.cadeau?q.h||2.4:q.o.c==="arm"||q.o.c==="ten"?2.15:1.55)*(pr?1.1:1),co=c[0],u=1/co,v=1/c[1],x=(q.i%co)*u,y=Math.floor(q.i/co)*v,dy=pr&&!q.deco?.06+.05*Math.sin(tk*.09):0;if(q.cadeau&&ETAT.pris(q.cadeau))z=0;piece.b.met(q.i,q.x,q.y+dy-z*.045,q.z,z,z,[x+.001,y+.001,x+u-.001,y+v-.001],0,pr?.9:.6);if(piece.e){co=piece.cases2[0];u=1/co;v=1/piece.cases2[1];x=(q.i%co)*u;y=Math.floor(q.i/co)*v;var h=pr?.5:.4,y0=q.o.c==="arm"||q.o.c==="ten"?2.2:1.62;if(q.o.c==="miam"||q.o.c==="gan")y0=1.28;piece.e.met(q.i,q.x,q.y+y0+dy,q.z+.02,h*256/92,h,[x+.002,y+.002,x+u-.002,y+v-.002],0,.55);}});piece.b.maj(1);if(piece.e)piece.e.maj(1);}
/* ---------- déplacement ---------- */
function libre(x,z,r){var i,q;if(P.lieu){if(!piece)return true;if(Math.abs(x)>piece.W-r-.25||z<-piece.D+r+.3||z>piece.D-.2)return false;for(i=0;i<piece.rect.length;i++){q=piece.rect[i];if(x>q[0]-r&&x<q[2]+r&&z>q[1]-r&&z<q[3]+r)return false;}return true;}
 if(Math.hypot(x,z+8)>98||z>64.2)return false;if(z>RIV[0]-.5&&z<RIV[1]+1.4&&Math.abs(x)>2.6-r)return false;if(Math.abs(Math.abs(x)-2.6)<r&&z>RIV[0]-3&&z<RIV[1]+3)return false;
 for(i=0;i<MURS.length;i++){q=MURS[i];if(x>q[0]-r&&x<q[2]+r&&z>q[1]-r&&z<q[3]+r)return false;}for(i=0;i<RONDS.length;i++){q=RONDS[i];if(Math.hypot(x-q[0],z-q[1])<q[2]+r)return false;}return true;}
function avance(dt){var ex=entree.x,ey=entree.y,l=Math.hypot(ex,ey),v0=P.lieu?4.2:6.6;if(l>1){ex/=l;ey/=l;l=1;}
 if(tourne){cy+=tourne*dt;}
 if(l>.12&&fondu<.6){var f=[Math.sin(cy),-Math.cos(cy)],r=[Math.cos(cy),Math.sin(cy)],mx=f[0]*ey+r[0]*ex,mz=f[1]*ey+r[1]*ex,v=v0*l*dt,R=.42;P.a=Math.atan2(mx,-mz);var x=P.x+mx/l*v,z=P.z+mz/l*v;if(libre(x,z,R)){P.x=x;P.z=z;}else if(libre(x,P.z,R))P.x=x;else if(libre(P.x,z,R))P.z=z;else if(!libre(P.x,P.z,R*.5)){P.x+=(P.x>0?-1:1)*v*.5;}P.mv=l;if(!P.lieu){var vr=ex*(ey<-.3?.5:1.25)*(ey>.92?0:1);cy+=vr*dt;}}
 else P.mv=0;cy=Math.atan2(Math.sin(cy),Math.cos(cy));}
function camera(dt,net){var t=[P.x,solY(P.x,P.z)+1.65,P.z],f=[Math.sin(cy),-Math.cos(cy)],d=P.lieu?6.2:7.2,hh=P.lieu?2.7:2.5,asp=vue.w/vue.h;if(asp<1.15){d*=1.12;}var k,x,z;
 if(!P.lieu)for(k=1.2;k<=d;k+=.35){x=P.x-f[0]*k;z=P.z-f[1]*k;if(PORCHES.some(function(q){return x>q[0]&&x<q[2]&&z>q[1]&&z<q[3];})){d=Math.max(1.9,k-.35);hh=.75+Math.max(0,d-1.9)/5.3*1.75;break;}}
 cam.d=cam.d==null||net?d:cam.d+(d-cam.d)*Math.min(1,dt*(d<cam.d?12:3));cam.hh=cam.hh==null||net?hh:cam.hh+(hh-cam.hh)*Math.min(1,dt*5);var by=t[1]+cam.hh-.4;cam.position.set(P.x-f[0]*cam.d,by,P.z-f[1]*cam.d);if(P.lieu&&cam.position.y>4.2)cam.position.y=4.2;cam.lookAt(P.x+f[0]*2.4,t[1]+(P.lieu?-.25:.35),P.z+f[1]*2.4);cam.updateMatrixWorld();}
/* ce qui est à portée de main */
function autour(){var c=null,m=9,k;if(!P.lieu){MAIS.forEach(function(q){var d=Math.hypot(q.porte[0]-P.x,q.porte[1]-P.z);if(d<2.5&&d<m){m=d;c={id:q.id,nom:nomDe(q.id),cle:q.id};}});var d=Math.hypot(P.x,P.z-63);if(d<3.4&&d<m)c={id:"porte",nom:"Grande porte",cle:"porte"};}
 else if(piece){if(P.z>piece.D-1.55&&Math.abs(P.x)<1.9)c={id:"sortie",nom:"Sortie",cle:"sortie"};else{piece.obj.forEach(function(q){if(q.deco||q.cadeau&&ETAT.pris(q.cadeau))return;var d=Math.hypot(q.x-P.x,q.z-P.z);if(d<1.75&&d<m){m=d;c=q.cadeau?{id:"cadeau",de:q.cadeau,cle:"cadeau",q:q}:{id:"obj",o:q.o,cle:q.o.c+q.o.i,q:q};}});if(piece.lit&&Math.hypot(piece.lit[0]-P.x,piece.lit[1]-P.z)<2.2&&(!c||m>1.4))c={id:"lit",nom:"Futon",cle:"lit"};if(piece.armoire&&Math.hypot(piece.armoire[0]-P.x,piece.armoire[1]-P.z)<1.9)c={id:"armoire",nom:"Armoire",cle:"armoire"};}}
 k=c?c.cle:"";if((pres?pres.cle:"")!==k){pres=c;evt(c);}}
function nomDe(id){return NOMS[id]||RAY[id]&&RAY[id].nom||(/^voisin/.test(id)?"Maison d’un voisin":id);}
/* ---------- bulles et noms, en texte net par-dessus l'image ---------- */
var V=null;
function ecran(x,y,z){V.set(x,y,z).project(cam);if(V.z>1||V.z<-1)return null;return [(V.x+1)/2*vue.w,(1-V.y)/2*vue.h,V.z];}
function paroles(){var l=[],n=[];GENS.forEach(function(q){if(q.lieu!==P.lieu||q.d>13)return;var pro=q.d<2.6&&q.t,m=pro?q.t:q.cause&&(tk+q.cad)%620<190?q.cause[Math.floor((tk+q.cad)/620)%q.cause.length]:null;if(!m)return;var p=ecran(q.x,(/garcon|fillette|gourmand/.test(q.k)?1.62:/chat|chien/.test(q.k)?1.05:q.k==="rose"?2.6:2.25)+solY(q.x,q.z),q.z);if(p&&p[0]>40&&p[0]<vue.w-40&&p[1]>50)l.push([pro?0:q.d,m,p]);});l.sort(function(a,b){return a[0]-b[0];});var pl=[];l=l.filter(function(q){if(pl.length>=3)return false;var w=Math.min(230,q[1].length*8.4+26);if(pl.some(function(r){return Math.abs(r[0]-q[2][0])<(r[2]+w)/2&&Math.abs(r[1]-q[2][1])<44;}))return false;pl.push([q[2][0],q[2][1],w]);return true;});
 rempli(bulles,l.map(function(q){var w=Math.min(230,q[1].length*8.4+30)/2+6;return [q[1],[clamp(q[2][0],w,Math.max(w,vue.w-w)),q[2][1]]];}));
 if(!P.lieu)MAIS.forEach(function(m){if(m.gen!=null)return;var d=Math.hypot(m.porte[0]-P.x,m.porte[1]-P.z);if(d>24||d<1.6)return;var p=ecran(m.porte[0],m.h+3.1,m.porte[1]);if(p&&p[0]>20&&p[0]<vue.w-20&&p[1]>40&&!(p[1]<130&&(p[0]<330||p[0]>vue.w-240)))n.push([d,nomDe(m.id),p]);});
 J.forEach(function(o){if(o.i===moi||o.lieu!==P.lieu)return;var p=ecran(o.x,2.55+solY(o.x,o.z),o.z);if(p)n.push([-1,o.nom,p,o.col]);});n.sort(function(a,b){return a[0]-b[0];});rempli(noms,n.slice(0,6).map(function(q){return [q[1],q[2],q[3]];}));}
function rempli(b,l){for(var i=0;i<b.children.length;i++){var e=b.children[i],q=l[i];if(!q){if(!e.hidden)e.hidden=true;continue;}e.hidden=false;if(e.textContent!==q[0])e.textContent=q[0];e.style.transform="translate("+Math.round(q[1][0])+"px,"+Math.round(q[1][1])+"px) translate(-50%,-100%)";e.style.borderColor=q[2]||"";}}
/* ---------- boucle ---------- */
function tic(dt){tk++;if(fondu>0)fondu=Math.max(0,fondu-dt*2.4);if(!piece&&P.lieu||dt<=0)return;var ax=P.x,az=P.z;avance(dt);var o=J[moi];if(o){o.x=P.x;o.z=P.z;o.a=P.a;o.mv=Math.hypot(P.x-ax,P.z-az)>.004?P.mv:0;o.lieu=P.lieu;}
 J.forEach(function(q){if(q.i===moi)return;if(q.tx!=null){var d=Math.hypot(q.tx-q.x,q.tz-q.z);if(d>9){q.x=q.tx;q.z=q.tz;}else{var k=Math.min(1,dt*9);q.x+=(q.tx-q.x)*k;q.z+=(q.tz-q.z)*k;}}});
 autour();}
function dessine(dt){if(!ok)return;camera(dt);var n=habitants(dt);J.forEach(function(o,i){samourai(o,dt);if(o.lieu===P.lieu&&n<ombres.n)ombres.met(n++,o.x,solY(o.x,o.z),o.z,.55,.5);});ombres.maj();if(piece&&P.lieu)dessinePiece();
 mats.eau.uniforms.tps.value=tk*.016;if(!P.lieu){var pe=dehors.petales;pe.l.forEach(function(q,i){q[1]-=dt*(.5+q[3]*.5);q[0]+=dt*(.5+Math.sin(tk*.02+i)*.5);if(q[1]<0){q[1]=7+q[3]*2;q[0]=(h1(i+tk)-.5)*34;q[2]=(h1(i*3+tk)-.5)*34;}var r=UV.cerisier0,u=r[0]+(r[2]-r[0])*.42,v=r[1]+(r[3]-r[1])*.3,s=.11+q[3]*.05;pe.met(i,P.x+((q[0]-P.x+1700)%34)-17,q[1],P.z+((q[2]-P.z+1700)%34)-17,s,s*.7,[u,v,u+.004,v+.004],0,.5);});pe.maj(1);}
 rendu.render(scene,cam);if(tk%3===0||fondu)paroles();toile.style.filter=fondu>0?"brightness("+(1-Math.min(1,fondu)).toFixed(2)+")":"";}
function image(n){return new Promise(function(o){var i=new Image();i.onload=function(){var t=new X.Texture(i);t.flipY=false;t.colorSpace=X.NoColorSpace;t.needsUpdate=true;tex[n]=t;o();};i.onerror=function(){o(1);};i.src="img/"+(n==="foule"?"foule.webp?v=7":"v3-"+n+".webp?v=1");});}
function eau(){var c=document.createElement("canvas"),g,i;c.width=c.height=256;g=c.getContext("2d");g.fillStyle="#3f7fb4";g.fillRect(0,0,256,256);g.lineCap="round";for(i=0;i<46;i++){var x=h1(i)*256,y=Math.floor(h1(i+50)*16)*16+8,w=20+h1(i+90)*46;g.strokeStyle=i%3?"rgba(170,220,250,.5)":"rgba(255,255,255,.6)";g.lineWidth=i%3?3:2.2;[-256,0,256].forEach(function(d){g.beginPath();g.moveTo(x+d,y);g.quadraticCurveTo(x+d+w/2,y-6,x+d+w,y);g.stroke();});}var t=new X.CanvasTexture(c);t.flipY=false;t.colorSpace=X.NoColorSpace;return t;}
/* charge three.js et les planches, une seule fois ; rend une promesse */
var promesse=null,LONG=[];
function prepare(cv,ray,etat){if(promesse)return promesse;toile=cv;RAY=ray;ETAT=etat;[[DECOR,0],[LAMPES,1],[MURS,2],[RONDS,3],[PORCHES,4]].forEach(function(q){if(LONG[q[1]]==null)LONG[q[1]]=q[0].length;else q[0].length=LONG[q[1]];});J=[];piece=null;P.lieu="";return promesse=import(__TROIS__).then(function(m){X=m;return Promise.all(["maisons","murs","objets","sol","herbe","soir","jour","foule"].map(image));}).then(function(r){if(r.some(Boolean))throw new Error("images");V=new X.Vector3();
 rendu=new X.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});rendu.autoClear=true;rendu.outputColorSpace=X.LinearSRGBColorSpace;var an=Math.min(4,rendu.capabilities.getMaxAnisotropy());tex.eau=eau();
 ["maisons","murs","sol","herbe","eau"].forEach(function(k){tex[k].anisotropy=an;});["sol","herbe","eau"].forEach(function(k){tex[k].wrapS=tex[k].wrapT=X.RepeatWrapping;});["soir","jour"].forEach(function(k){tex[k].wrapS=X.RepeatWrapping;tex[k].generateMipmaps=false;tex[k].minFilter=X.LinearFilter;});
 scene=new X.Scene();cam=new X.PerspectiveCamera(50,1.3,.15,400);matieres();construit();foule=new Billes(64,mats.gens,true);ombres=new Ronds(72);scene.add(foule.m,ombres.m);peuple();ok=1;
 cv.addEventListener("webglcontextlost",function(e){e.preventDefault();ok=0;promesse=null;evt({id:"perdu"});});}).catch(function(e){promesse=null;ok=0;throw e;});}
function taille(w,h,dpr){vue={w:w,h:h};if(!rendu)return;rendu.setPixelRatio(Math.min(dpr,1.6)*qual);rendu.setSize(w,h,false);toile.style.width=w+"px";toile.style.height=h+"px";cam.aspect=w/h;cam.fov=w/h<1.15?60:48;cam.updateProjectionMatrix();}
return {prepare:prepare,taille:taille,tic:tic,dessine:dessine,pret:function(){return ok;},MAIS:MAIS,nom:nomDe,
 /* liste : [{perso,ar,…,nom,col}] ; rang : le mien */
 entre:function(liste,rang,j,b,n){moi=rang;if(!P.vu){P.vu=1;P.x=[0,1.7,-1.7,3.2,-3.2][rang]||0;P.z=52+[0,.9,.9,1.8,1.8][rang];}jour=j;bulles=b;noms=n;J.forEach(function(o){if(o.mesh){scene.remove(o.mesh);o.b.g.dispose();o.tex.dispose();}});J=[];ambiance(j?"jour":"soir");if(P.lieu){P.lieu="";videPiece();P.x=P.rue[0];P.z=P.rue[1];cy=P.rue[2];}dehors.visible=pays.visible=true;peuple();liste.forEach(function(q,i){var o={i:i,x:P.x+(i-rang)*1.5,z:P.z+Math.abs(i-rang)*.8,a:P.a,mv:0,ph:0,lieu:"",nom:q.nom,col:q.col};J.push(o);habille(o,q);});P.a=cy;fondu=1;pres=null;tk=0;cam.d=null;},
 place:function(x,z,a){P.x=x;P.z=z;P.a=cy=a||0;fondu=1;pres=null;cam.d=null;},
 va:function(id){if(P.lieu){P.lieu="";videPiece();dehors.visible=pays.visible=true;ambiance(jour?"jour":"soir");}if(id==="porte"){P.x=0;P.z=58;cy=P.a=Math.PI;}else{var m=MAIS.filter(function(q){return q.id===id;})[0];if(!m)return;P.x=m.sort[0]+m.n[0]*1.6;P.z=m.sort[2]+m.n[1]*1.6;cy=P.a=Math.atan2(-m.n[0],m.n[1]);}fondu=1.3;pres=null;cam.d=null;evt(null);},
 ouvre:function(id){P.lieu=id;P.rue=[P.x,P.z,cy];entrePiece(id);gensPiece(piece.gens);dehors.visible=pays.visible=false;scene.background=new X.Color(0x120c0a);ambiance("dedans");P.x=0;P.z=3.4;P.a=cy=0;fondu=1.3;pres=null;cam.d=null;evt(null);},
 sort:function(){if(!P.lieu)return;var m=MAIS.filter(function(q){return q.id===P.lieu;})[0];P.lieu="";gensPiece([]);videPiece();dehors.visible=pays.visible=true;ambiance(jour?"jour":"soir");P.x=m.sort[0]+m.n[0]*.8;P.z=m.sort[2]+m.n[1]*.8;if(m.id==="temple"||m.id==="arene"||m.id==="maison"){P.x+=m.n[0]*6;P.z+=m.n[1]*6;cy=P.a=Math.atan2(m.n[0],-m.n[1]);}else cy=P.a=m.n[0]?(P.z>0?0:Math.PI):P.x>0?-Math.PI/2:Math.PI/2;fondu=1.3;pres=null;cam.d=null;evt(null);},
 lieu:function(){return P.lieu;},moi:function(){return [Math.round(P.x*100)/100,Math.round(P.z*100)/100,Math.round(P.a*100)/100,J[moi]&&J[moi].mv?Math.round(P.mv*10)/10:0,P.lieu];},
 autre:function(i,q){var o=J[i];if(!o||i===moi)return;if(o.lieu!==q[4]){o.x=q[0];o.z=q[1];}o.tx=q[0];o.tz=q[1];o.a=q[2];o.mv=q[3];o.lieu=q[4];},
 part:function(i){var o=J[i];if(!o)return;scene.remove(o.mesh);o.b.g.dispose();o.tex.dispose();J.splice(i,1);if(i<moi)moi--;J.forEach(function(q,k){q.i=k;});},
 equipe:function(i,q){var o=J[i];if(o&&ok)habille(o,Object.assign({},o.q,q));if(piece&&piece.e&&i===moi)etiquettes();},prix:function(){if(piece&&piece.e)etiquettes();},
 refait:function(){if(P.lieu){var id=P.lieu;entrePiece(id);gensPiece(piece.gens);}},
 jour:function(j){jour=j;if(!P.lieu)ambiance(j?"jour":"soir");},temps:function(){return jour;},
 manette:function(x,y){entree.x=x;entree.y=y;},tourne:function(v){tourne=v;},glisse:function(d){cy+=d;},sur:function(f){evt=f;},qualite:function(q){qual=q;},_:function(){return {P:P,J:J,cam:cam,piece:piece,gens:GENS,info:rendu&&rendu.info,libre:libre,scene:scene,U:U,cy:function(v){cy=v;}};}};
})();
