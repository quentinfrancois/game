/* ---------- les samouraïs vus de dos et de face, pour se promener dans le village en 3D ----------
 face : 1 de face, 0 de dos ; ph : phase du pas (0 à 1) ; mv : 1 en marche, 0 à l'arrêt */
function vueH(g,c,face,ph,mv){
  if(c.sk&&SKINS[c.sk]){SK=SKINS[c.sk];SKT=ph*60;if(SK.pl){c=Object.create(c);c.arm=SK.arm;c.gan=SK.gan;c.cas=0;c.ten=0;}}else SK=null;
  if(!PAT)init(g);BOIL=Math.floor(ph*4);var p=c.perso||0,pl=PAL[p],tn=TEN[c.ten||0],w=c.ar==null?DEF[p]:c.ar;if(tn)pl={k:tn.k,h:tn.h,c:tn.c,p:pl.p,t:tn.t,te:tn};
  PC={k:pl.k,h:pl.h,c:pl.c,p:pl.p,t:pl.t,a:ARMU[c.arm||0],n:c.arm||0,te:pl.te,g:GANT[c.gan||0],gi:c.gan||0,cq:(c.cas>2&&c.cas!==4&&c.cas!==7)||!c.cas&&c.arm>2};EL=c.el||0;if(SK){PC.te=null;if(SK.pl){PC.k=SK.pl.k;PC.h=SK.pl.h;PC.c=SK.pl.c;PC.p=SK.pl.p;PC.t=SK.pl.t;PC.a=SK.a||null;if(SK.gc)PC.g=SK.gc;PC.cq=1;}}var CP=SK&&SK.pl;
  var a=ph*T,s=Math.sin(a)*mv,s2=Math.abs(Math.cos(a))*mv,by=-3*s2,gr=p===3?1.1:p===2?.95:1,large=p===3?1.2:p===2?.9:1;
  g.save();g.scale(gr,gr);
  twice(g,gr,function(){
    var arme=function(){g.save();g.translate(0,-92+by);armeDos(g,w);g.restore();};
    if(face&&p===5)anneauF(g,by);if(face)arme();if(face){echarpe();ailes();}
    jambe(-1,Math.max(0,s));jambe(1,Math.max(0,-s));
    bras(-1,s);bras(1,-s);corps();
    if(!face){ailes();echarpe();}tete();if(!face)arme();if(!face&&p===5)anneauF(g,by);if(SK)eclats(g,ph*46+(face?20:0),0,-182+by,56,160);
  });g.restore();PC=null;SK=null;
  function ailes(){if(!SK||!SK.ailes)return;[-1,1].forEach(function(d){g.save();g.translate(d*8,-124+by);aile(g,d,s*5);g.restore();});}
  function jambe(d,l){var x=d*10.5*large,y=-l*17,pc=far0(l);
    // pied nu
    if(face||l<.4){var f=M(x+d*3-8.5,y-5).Q(x+d*3-9.5,y+3.5,x+d*3,y+3.4).Q(x+d*3+9.5,y+3.5,x+d*3+8.5,y-5);line(g,f,1.9,1);fill(g,f,l?2:1,PC.p);if(face&&!HALO)for(var i=-1;i<2;i++)line(g,M(x+d*3+i*3.6,y+.4).L(x+d*3+i*3.6,y+3),1,0,{j:.1});}
    else{f=M(x+d*2-7,y-6).Q(x+d*2-8,y+9,x+d*2,y+10).Q(x+d*2+8,y+9,x+d*2+7,y-6);line(g,f,1.9,1);fill(g,f,2,PC.p);}
    var q=M(x-d*10.5,-90+by).C(x+d*13,-90+by,x+d*21,-66,x+d*17,-40+y*.4).Q(x+d*14,-20+y*.8,x+d*10,-10+y).L(x-d*7,-10+y).Q(x-d*13,-34+y*.5,x-d*9,-60).L(x-d*10.5,-90+by);
    line(g,q,2.4,1);fill(g,q,pc,PC.h);if(HALO)return;if(SK&&SK.os){os(g,[x,-84+by],[x+d*4,-50],5.6);os(g,[x+d*4,-46],[x+d*2,-14+y],5);return;}line(g,M(x+d*5,-78+by).Q(x+d*11,-54,x+d*8,-26+y*.7),1.3);line(g,M(x-d*3,-70+by).Q(x-d*6,-48,x-d*2,-24+y*.7),1);line(g,M(x+d*11,-14+y).Q(x+d*2,-11+y,x-d*8,-14+y),1.6);}
  function far0(l){return l>.3?2:1;}
  function bras(d,b){var S0=[d*21*large,-138+by],E0=[d*(30*large+1.5),-112+by+b*5],W=[d*(28*large+(face?-b*2:0)),-86+by+b*9],k=b>0?1:.94;
    var haut=PC.k||(PC.n>1?PC.a[0]:PC.p),h1=cap(S0,PC.k?17:15,E0,PC.k?16:12.5,1.5);line(g,h1,2.1,1);fill(g,h1,1,haut);
    if(PC.k&&!PC.g){var mz=cap([d*(28*large),-122+by+b*3],19,[E0[0]+d,E0[1]+4],21,0);line(g,mz,1.9,1);fill(g,mz,1,haut);}
    var av=cap(E0,12.5,W,10.5,.6);line(g,av,2,1);fill(g,av,1,PC.g?PC.g[0]:PC.p);if(!HALO&&!PC.g)for(var i=0;i<4;i++){var t=(i+.5)/4,x=E0[0]+(W[0]-E0[0])*t,y=E0[1]+(W[1]-E0[1])*t;line(g,M(x-5.4,y-2).L(x+5.4,y+3),1.1);line(g,M(x-5.4,y+3).L(x+5.4,y-2),1.1);}
    if(!HALO&&PC.g){line(g,M(E0[0]-6,E0[1]+5).L(E0[0]+6,E0[1]+5),2.2,0,{c:PC.g[1],j:.2});line(g,M(W[0]-5,W[1]-5).L(W[0]+5,W[1]-5),2.2,0,{c:PC.g[1],j:.2});}
    var f=oval(W[0],W[1]+4,6.6,7);line(g,f,2,1);fill(g,f,1,PC.g?PC.g[0]:PC.p);if(!HALO&&face)line(g,M(W[0]-d*1,W[1]+1).L(W[0]-d*3,W[1]+8),1.1);
    if(SK&&SK.os){os(g,[S0[0],S0[1]+4],E0,4.6);os(g,E0,W,4.2);}
    if(PC.a)for(i=(PC.n>1?2:0);i>=0;i--){var yy=-149+by+i*8.5,ww=11+i*1.6,X=d*(24*large+i*.9),q=M(X-ww,yy+2).Q(X,yy-6,X+ww,yy+2).L(X+ww+1,yy+12).Q(X,yy+6,X-ww-1,yy+12);line(g,q,1.8,1);fill(g,q,i%2?2:1,PC.a[0]);if(!HALO)line(g,M(X-ww,yy+11).Q(X,yy+5,X+ww,yy+11),2.1,0,{c:PC.a[1],j:.2});}}
  function corps(){g.save();g.translate(0,by);g.scale(large,1);
    var t=M(-13,-88).C(-14,-104,-22,-118,-24,-134).Q(-23,-146,-9,-149).L(9,-149).Q(23,-146,24,-134).C(22,-118,14,-104,13,-88);line(g,t,2.4,1);fill(g,t,1,PC.k||PC.p);
    if(!HALO){shade(g,t,[[-26,-150],[-14,-148],[-13,-110],[-7,-86],[-28,-86]],2);
      if(SK&&SK.os){cotes(g,0,-140,17,5);}else if(CP){}else if(PC.k){if(PC.te)motifT2(t);if(face){line(g,M(-8,-149).L(3,-122).L(-2,-90),3,0,{c:"#f6efe2",j:.2});line(g,M(9,-149).L(2,-124),3,0,{c:"#f6efe2",j:.2});}else line(g,M(-9,-147).Q(0,-140,9,-147),3,0,{c:"#f6efe2",j:.2});}
      else if(face){line(g,M(-15,-124).Q(-8,-116,-1,-122),1.8);line(g,M(15,-124).Q(8,-116,1,-122),1.8);line(g,M(0,-142).L(0,-96),1.1);[-112,-104].forEach(function(y){line(g,M(-8,y).L(-2,y+1),1);line(g,M(8,y).L(2,y+1),1);});}
      else{line(g,M(0,-144).L(0,-94),1.4);line(g,M(-16,-136).Q(-9,-122,-5,-126),1.6);line(g,M(16,-136).Q(9,-122,5,-126),1.6);line(g,M(-10,-104).L(-5,-98),1);line(g,M(10,-104).L(5,-98),1);}
      if(!PC.k&&!PC.a){var bd=M(-20,-146).L(14,-94).L(9,-91).L(-24,-140);fill(g,bd,4);line(g,bd,1.5,1);}}
    if(PC.a){for(var i=0;i<4;i++){var y=-140+i*11,o=21.5-i*1.7,q=M(-o,y).Q(0,y+5,o,y).L(o-1,y+10).Q(0,y+15,-o+1,y+10);line(g,q,1.8,1);fill(g,q,i%2?2:1,PC.a[0]);if(!HALO)line(g,M(-o+1,y+9).Q(0,y+14,o-1,y+9),2.3,0,{c:PC.a[1],j:.2});}if(PC.n>=3){line(g,oval(0,-126,6.4,6.4),1.5,1);fill(g,oval(0,-126,6.4,6.4),0,PC.a[1]);}}
    if(p===4&&!c.arm&&!CP){var z=[],z2=[];for(i=0;i<=12;i++){var u=i/12,x=-27+54*u,yy=-140-10*Math.sin(u*Math.PI);z.push([x,yy-(i%2?7:1)]);z2.unshift([x*.88,yy+(i%2?13:6)]);}z=z.concat(z2);line(g,z,2.1,1);fill(g,z,1,"#6b7588");}
    // ceinture et pans
    var pan=M(-20,-94).Q(-26,-78,-19,-64).L(-6,-68).L(0,-80).L(6,-68).L(19,-64).Q(26,-78,20,-94);line(g,pan,2.1,1);fill(g,pan,1,PC.c);var ce=M(-15,-97).Q(0,-92,15,-97).L(16,-85).Q(0,-80,-16,-85);line(g,ce,2.1,1);fill(g,ce,1,PC.c);
    if(!HALO){line(g,M(-13,-82).L(-15,-68),1);line(g,M(13,-82).L(15,-68),1);}
    if(face){line(g,oval(0,-88,5,5),2,1);fill(g,oval(0,-88,5,5),0,CP?"#ffcf5a":p?COUL[p][0]:"#e3b341");}
    else{[-1,1].forEach(function(d){var n=M(0,-90).Q(d*14,-102,d*17,-90).Q(d*14,-80,0,-88);line(g,n,1.7,1);fill(g,n,1,PC.c);var b=M(0,-88).Q(d*6,-72,d*(9+s*3),-58).L(d*(2+s*3),-60).Q(d*1,-74,0,-88);line(g,b,1.7,1);fill(g,b,1,PC.c);});}
    g.restore();}
  function motifT2(t){g.save();g.translate(0,-88);motifT(g,pts(t).map(function(q){return [q[0],q[1]+88];}),PC.te);g.restore();}
  function echarpe(){if(SK&&SK.queue){if(!face){var mq=s*9,qq=M(-8,-92+by).C(-13,-60,-12+mq,-34,-3+mq*1.6,-10).L(5+mq*1.6,-13).C(6+mq,-34,12,-60,8,-92+by);line(g,qq,2.2,1);fill(g,qq,1,SK.queue[0]);for(var iq=0;iq<4;iq++){var yq=-80+iq*17,xq=mq*iq*.34,zq=M(xq-4,yq+4).L(xq,yq-8).L(xq+4,yq+4);line(g,zq,1.4,1);fill(g,zq,0,SK.queue[1]);}}return;}if(SK&&SK.cape){var fc=s*6,e0=face?M(-20,-146+by).C(-36,-110,-38+fc,-60,-34+fc,-26).L(34+fc,-26).C(38+fc,-60,36,-110,20,-146+by):M(-22,-148+by).C(-32,-110,-34+fc,-58,-31+fc,-20).Q(fc,-11,31+fc,-20).C(34+fc,-58,32,-110,22,-148+by);line(g,e0,2.4,1);fill(g,e0,1,SK.cape[face?1:0]);if(!HALO&&!face)[-14,-2,11].forEach(function(xc){line(g,M(xc*.6,-136+by).Q(xc+fc*.5,-80,xc*1.3+fc,-22),1.3);});return;}var C2=COUL[p];[-1,1].forEach(function(d,i){var fx=s*5+d*4,e=M(d*3,-146+by).Q(d*9+fx,-124,d*7+fx*1.5,-96+by-s2*5).L(d*15+fx*1.6,-99+by-s2*5).Q(d*16+fx,-126,d*9,-147+by);line(g,e,1.8,1);fill(g,e,1,C2[i]);});}
  function tete(){g.save();g.translate(0,-164+by);if(face)devant();else derriere();g.restore();}
  function yeux(c1,fille){if(HALO)return;[-1,1].forEach(function(d){var e=M(d*2.6,-1.4).Q(d*6.4,-7,d*13,-6.4).Q(d*12.4,2,d*5.4,1.8);fill(g,e,0,"#fff");line(g,M(d*2.2,-1.6).Q(d*6.4,-7.4,d*13.6,-7.2),2.3,0,{j:.2});line(g,e,1.1,1,{j:.2});solid(g,oval(d*7.6,-2.6,2.2,2.6));if(c1)fill(g,oval(d*7.6,-2.6,1.5,1.8),0,c1);if(fille){line(g,M(d*13,-6.6).L(d*16.4,-9),1.4);}else line(g,M(d*2.6,-7.4).L(d*13.4,-11.4),2.6);});}
  function visage(){var v=M(-16.5,-6).C(-17,-24,17,-24,16.5,-6).Q(16,9,7,17).Q(0,21,-7,17).Q(-16,9,-16.5,-6);line(g,v,2.4,1);fill(g,v,0,PC.p);[-1,1].forEach(function(d){if(p!==4&&p!==2&&p!==5||p===5&&PC.cq){line(g,oval(d*17.4,-1,3,5),1.6,1);fill(g,oval(d*17.4,-1,3,5),1,PC.p);}});}
  function chapeau(){ // casques et masques, vus de face ou de dos
    var n=c.cas||(c.arm>=3?(c.arm===4?6:5):0);if(!n)return;var q,i;
    if(n===1){q=M(-18,-12).Q(0,-17,18,-12).L(18,-5).Q(0,-10,-18,-5);line(g,q,1.9,1);fill(g,q,0,"#fbf6ea");if(face){if(!HALO)fill(g,oval(0,-11,3.8,3.4),0,"#d0293a");}else[-1,1].forEach(function(d){var z=M(0,-9).L(d*(12+s*3),4).L(d*(5+s*3),8);line(g,z,1.6,1);fill(g,z,1,"#fbf6ea");});return;}
    if(n===2){q=M(-40,-4).Q(-17,-22,0,-42).Q(17,-22,40,-4).Q(0,-14,-40,-4);line(g,q,2.4,1);fill(g,q,1,"#e8c06a");if(!HALO){for(i=-3;i<4;i++)line(g,M(0,-40).L(i*11,-11+Math.abs(i)*1.6),1,0,{c:"rgba(110,74,20,.7)",j:.3});line(g,M(-26,-13).Q(0,-24,26,-13),2.6,0,{c:"#8e1a28",j:.2});}return;}
    if(n===4||n===7){if(!face){[-1,1].forEach(function(d){q=n===4?M(d*7,-20).Q(d*15,-28,d*17,-42).Q(d*4,-34,d*2,-22):M(d*16,-14).L(d*17,-36).L(d*4,-23);line(g,q,1.9,1);fill(g,q,1,n===4?"#f0dcae":"#fffdf6");});line(g,M(-17,-5).Q(0,-1,17,-5),3,0,{c:HALO?undefined:"#d0293a",j:.2});return;}
      q=n===4?M(-16,-14).Q(0,-22,16,-14).Q(18,2,11,14).Q(0,24,-11,14).Q(-18,2,-16,-14):M(-17,-12).L(-18,-37).L(-6,-23).Q(0,-25,6,-23).L(18,-37).L(17,-12).Q(16,6,4,19).Q(0,22,-4,19).Q(-16,6,-17,-12);line(g,q,2.2,1);fill(g,q,n===4?1:0,n===4?"#cf2434":"#fffdf6");
      if(n===4)[-1,1].forEach(function(d){var z=M(d*6,-17).Q(d*15,-26,d*16,-42).Q(d*22,-24,d*13,-14);line(g,z,1.8,1);fill(g,z,1,"#f0dcae");});
      if(!HALO)[-1,1].forEach(function(d){if(n===4){fill(g,M(d*3,-1).L(d*13,-6).L(d*12,2).L(d*4,3),0,"#ffd84a");solid(g,oval(d*8,-1,1.6,2));line(g,M(d*2,-4).L(d*14,-10),3);}else{fill(g,M(d*16,-32).L(d*8,-22).L(d*15,-18),0,"#d0293a");line(g,M(d*3.4,-1).Q(d*8,-6,d*13,-5),3,0,{j:.1});line(g,M(d*4,-9).Q(d*9,-13,d*13,-11),2,0,{c:"#d0293a",j:.1});line(g,M(d*6,8).L(d*13,6),1.3,0,{c:"#d0293a",j:.1});}});
      if(!HALO){if(n===4){fill(g,M(-9,9).Q(0,6,9,9).Q(6,16,0,16).Q(-6,16,-9,9),0,INK);[-6,6].forEach(function(x){fill(g,M(x-2,8).L(x+2,8).L(x,16),0,"#fff");});}else{solid(g,oval(0,12,2.6,2));fill(g,oval(0,-17,2.8,2.8),0,"#d0293a");}}return;}
    var A=n===3?["#98a2ae","#3c444f"]:n===5?["#b8202e","#ffcf5a"]:["#f0c65a","#b3202e"];
    if(!face)for(i=2;i>=0;i--){q=M(-19-i*3,-7+i*7).Q(0,-1+i*7,19+i*3,-7+i*7).L(21+i*3,1+i*7).Q(0,7+i*7,-21-i*3,1+i*7);line(g,q,1.8,1);fill(g,q,i%2?2:1,A[0]);if(!HALO)line(g,M(-20-i*3,i*7).Q(0,6+i*7,20+i*3,i*7),2,0,{c:A[1],j:.2});}
    else[-1,1].forEach(function(d){for(i=2;i>=0;i--){q=M(d*13,-6+i*7).L(d*(21+i*3),-3+i*7).L(d*(23+i*3),4+i*7).L(d*14,1+i*7);line(g,q,1.7,1);fill(g,q,i%2?2:1,A[0]);}});
    q=M(-20,-8).C(-22,-34,22,-34,20,-8).Q(0,-15,-20,-8);line(g,q,2.3,1);fill(g,q,1,A[0]);if(!HALO){for(i=-2;i<3;i++)line(g,M(i*2,-28).Q(i*7,-20,i*8.4,-11),1.2,0,{c:"rgba(20,16,20,.6)",j:.2});line(g,M(-20,-8).Q(0,-15,20,-8),2.8,0,{c:A[1],j:.2});}
    if(n===3){q=M(-13,-24).Q(-17,-42,0,-31).Q(17,-42,13,-24).Q(0,-17,-13,-24);line(g,q,1.8,1);fill(g,q,0,"#ffe08a");}
    else{[-1,1].forEach(function(d){var z=M(d*2,-24).Q(d*17,-30,d*25,-58).Q(d*28,-28,d*9,-19);line(g,z,1.9,1);fill(g,z,1,n===5?"#ffd25a":"#fbf6ea");});if(face){line(g,oval(0,-23,6,6),1.6,1);fill(g,oval(0,-23,6,6),0,A[1]);}}}
  function epis(col){var k=M(-17,2).L(-26,-2).L(-19,-10).L(-31,-19).L(-18,-20).L(-21,-35).L(-9,-26).L(-2,-41).L(5,-27).L(17,-37).L(16,-22).L(29,-22).L(19,-11).L(26,-3).L(17,2);return k;}
  function devant(){if(SK&&SK.tete){teteSkinF(g,SK.tete,1,s);return;}
    if(p===0){var k=M(-18,-4).C(-20,-28,20,-28,18,-4).Q(18,10,8,19).Q(0,23,-8,19).Q(-18,10,-18,-4);line(g,k,2.6,1);fill(g,k,0,PC.t);if(!HALO){shade(g,k,[[-22,-28],[-11,-22],[-12,2],[-6,20],[-24,10]],2);var v=M(-14,-5).Q(0,-12,14,-5).Q(13,7,0,12).Q(-13,7,-14,-5);fill(g,v,2);line(g,v,1.7,1);line(g,M(0,12).L(0,20),1);}yeux();}
    else{visage();
      if(p===1){yeux();if(!HALO){line(g,M(0,0).L(-2,6).L(1.6,6.6),1.2);line(g,M(-5,11).Q(1,14.5,7,10),1.8);line(g,M(-13,4).L(-7,8),1.3);}if(!PC.cq){k=M(-17,-2).L(-24,-6).L(-18,-12).L(-28,-24).L(-16,-22).L(-17,-37).L(-6,-26).L(2,-40).L(8,-26).L(20,-34).L(17,-20).L(27,-16).L(17,-3).L(13,-13).L(4,-8).L(-2,-15).L(-8,-7).L(-13,-13);line(g,k,2.3,1);fill(g,k,4);var b=M(-17,-14).Q(0,-19,17,-14).L(17,-7.5).Q(0,-13,-17,-7.5);line(g,b,1.8,1);fill(g,b,1,COUL[1][0]);line(g,oval(0,-13,4,3.4),1.2,1);fill(g,oval(0,-13,4,3.4),0,"#e3b341");}}
      else if(p===2){yeux(0,1);var m=M(-16,3).Q(0,-1,16,3).Q(14,11,7,17.4).Q(0,21.4,-7,17.4).Q(-14,11,-16,3);line(g,m,1.8,1);fill(g,m,1,COUL[2][0]);if(!PC.cq){k=M(-18,10).C(-25,-34,25,-34,18,10).Q(20,-8,12,-14).Q(5,-9,0,-15).Q(-5,-9,-12,-14).Q(-20,-8,-18,10);line(g,k,2.3,1);fill(g,k,4);clairH(g,M(-9,-20).Q(-2,-25,5,-23));}}
      else if(p===3){yeux();if(!HALO&&!PC.cq){line(g,M(-7,-20).Q(0,-23,7,-20),1.2,0,{c:"rgba(255,255,255,.8)"});}if(!PC.cq){var n=oval(0,-28,6,6);line(g,n,2,1);fill(g,n,4);}var bb=M(-17,-2).Q(-10,5,0,5).Q(10,5,17,-2).Q(19,14,12,24).L(8,20).L(4,32).L(0,24).L(-4,32).L(-8,20).L(-12,24).Q(-19,14,-17,-2);line(g,bb,2.2,1);fill(g,bb,3,"#a9a3a3");if(!HALO)line(g,M(-6,11).Q(0,14,6,11),2);}
      else if(p===5){yeux("#ffb800");if(!HALO){line(g,M(-7,11).Q(1,16.5,8.5,9.6),2);fill(g,M(2,13).L(5.4,12.6).L(4,16.4),0,"#fff");eclairPeau(g,-14,2,.85);line(g,M(0,2).L(-1.4,6).L(1.6,6.4),1.2);}if(!PC.cq){k=M(-17,4).L(-22,-4).L(-31,-4).L(-22,-12).L(-34,-22).L(-19,-21).L(-24,-40).L(-9,-28).L(-5,-50).L(4,-30).L(15,-46).L(16,-26).L(32,-30).L(22,-14).L(33,-8).L(22,-4).L(17,4).L(14,-10).L(8,-4).L(4,-13).L(-1,-4).L(-5,-13).L(-10,-5).L(-13,-12);line(g,k,2.4,1);fill(g,k,2,CHV);if(!HALO){fill(g,M(-9,-28).L(-5,-50).L(4,-30).L(-3,-34),0,MEC);fill(g,M(4,-30).L(15,-46).L(16,-26).L(10,-31),0,MEC);fill(g,M(-22,-12).L(-34,-22).L(-19,-21),0,MEC);fill(g,M(16,-26).L(32,-30).L(22,-14),0,MEC);}}}
      else{yeux("#27e0d2");if(!HALO){line(g,M(-6,12).Q(1,16,8,10.5),1.9);[-1,1].forEach(function(d){line(g,M(d*14,3).L(d*8,8),2.5,0,{c:"#22b3ab",j:.2});line(g,M(d*13,7).L(d*8,11),2,0,{c:"#22b3ab",j:.2});});}if(!PC.cq){k=M(-15,-2).L(-15,-15).Q(0,-22,15,-15).L(15,-2).L(11,-12).L(7,-6).L(3,-13).L(-1,-5).L(-5,-13).L(-9,-6).L(-12,-12);line(g,k,1.8,1);fill(g,k,0,"#f2f5f9");capuche(1);}}}
    chapeau();}
  function capuche(f){var cp=f?M(-19,15).C(-29,-6,-25,-26,-15,-29).L(-19,-48).L(-6,-33).Q(0,-35,6,-33).L(19,-48).L(15,-29).C(25,-26,29,-6,19,15).Q(20,-8,13,-15).Q(0,-22,-13,-15).Q(-20,-8,-19,15):M(-20,16).C(-29,-6,-25,-26,-15,-29).L(-19,-48).L(-6,-33).Q(0,-35,6,-33).L(19,-48).L(15,-29).C(25,-26,29,-6,20,16).Q(0,24,-20,16);line(g,cp,2.4,1);fill(g,cp,1,"#4b5568");if(HALO)return;
    if(f){[-1,1].forEach(function(d){fill(g,M(d*17,-42).L(d*9,-31).L(d*15,-28),0,"#1fa39b");line(g,M(d*4,-24).Q(d*8,-23,d*11,-26),2.2,0,{c:"#27e0d2",j:.1});});solid(g,oval(0,-19,3,2.2));}else{line(g,M(0,-30).L(0,14),1.2);[-10,10].forEach(function(x){line(g,M(x,-14).L(x*1.2,-8),1.2);line(g,M(x,0).L(x*1.2,6),1.2);});}}
  function derriere(){var k;if(SK&&SK.tete){teteSkinF(g,SK.tete,0,s);return;}
    if(p===0){k=M(-18,-4).C(-20,-28,20,-28,18,-4).Q(18,10,11,18).Q(0,22,-11,18).Q(-18,10,-18,-4);line(g,k,2.6,1);fill(g,k,0,PC.t);if(!HALO){shade(g,k,[[-22,-28],[-9,-22],[-10,2],[-6,20],[-24,10]],2);line(g,M(-17,-6).Q(0,0,17,-6),2,0,{j:.3});}line(g,oval(0,-3,4,3.6),1.7,1);fill(g,oval(0,-3,4,3.6),0,"#d0293a");}
    else{k=M(-16.5,-6).C(-17,-24,17,-24,16.5,-6).Q(16,9,8,16).L(-8,16).Q(-16,9,-16.5,-6);line(g,k,2.4,1);fill(g,k,p===3?1:2,PC.p);[-1,1].forEach(function(d){if(p===1||p===3){line(g,oval(d*17,0,3,5),1.6,1);fill(g,oval(d*17,0,3,5),1,PC.p);}});
      if(!PC.cq){if(p===1){k=epis();k.Q(9,17,0,18).Q(-9,17,-17,2);line(g,k,2.3,1);fill(g,k,4);var b=M(-18,-13).Q(0,-7,18,-13).L(18,-6).Q(0,0,-18,-6);line(g,b,1.8,1);fill(g,b,1,COUL[1][0]);[-1,1].forEach(function(d){var z=M(0,-6).L(d*(10+s*4),12).L(d*(4+s*4),15);line(g,z,1.6,1);fill(g,z,1,COUL[1][0]);});}
       else if(p===2){k=M(-18,8).C(-25,-34,25,-34,18,8).Q(0,20,-18,8);line(g,k,2.3,1);fill(g,k,4);var qx=s*7,qu=M(-6,-20).C(-14+qx*.4,10,-13+qx,40,-3+qx*1.3,62).C(12+qx,40,14+qx*.4,8,6,-20);line(g,qu,2.2,1);fill(g,qu,4);clairH(g,M(-2,-10).Q(-6+qx*.6,20,-1+qx,44));line(g,oval(0,-18,6,4.4),1.6,1);fill(g,oval(0,-18,6,4.4),0,COUL[2][0]);}
       else if(p===3){var n=M(-6,-20).Q(-11,-33,0,-35).Q(11,-33,6,-20);line(g,n,2,1);fill(g,n,4);if(!HALO)line(g,M(-6,-21).L(6,-21),2.6,0,{c:COUL[3][0],j:.2});}
       else if(p===5){k=M(-15,14).L(-20,4).L(-31,5).L(-22,-5).L(-34,-16).L(-20,-18).L(-25,-38).L(-9,-28).L(-4,-50).L(4,-30).L(16,-45).L(16,-25).L(32,-28).L(22,-12).L(33,-3).L(21,1).L(24,12).L(14,12).Q(7,20,0,14).Q(-7,20,-15,14);line(g,k,2.4,1);fill(g,k,2,CHV);if(!HALO){fill(g,M(-9,-28).L(-4,-50).L(4,-30).L(-3,-34),0,MEC);fill(g,M(4,-30).L(16,-45).L(16,-25).L(10,-31),0,MEC);fill(g,M(-22,-5).L(-34,-16).L(-20,-18),0,MEC);fill(g,M(16,-25).L(32,-28).L(22,-12),0,MEC);line(g,M(-8,-16).Q(-10,-4,-6,8),1.3);line(g,M(7,-18).Q(10,-5,6,8),1.3);}}
       else{capuche(0);var mx=s*6;[[-1,"#eef1f6"],[1,"#d5dbe6"]].forEach(function(u){var z=M(u[0]*2,10).C(u[0]*10+mx*.5,28,u[0]*9+mx,46,u[0]*4+mx*1.4,60).C(u[0]*-2+mx,44,u[0]*-1+mx*.5,28,u[0]*-3,10);line(g,z,1.9,1);fill(g,z,1,u[1]);});}}}
    chapeau();}
}
