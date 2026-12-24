/* Les habitants de Hanamura, dessinés au crayon puis rangés sur une seule planche (hors jeu) */
var K=Persos.k,M=K.M,line=K.line,fill=K.fill,oval=K.oval,shade=K.shade,T=2*Math.PI,g,O;
function f(q,c,h){fill(g,q,h||0,c);}
function tr(q,c,w,h){fill(g,q,h||0,c);line(g,q,w||2,1);}
function motif(q,k,c,s){if(!k)return;g.save();var p=q.p||q;g.beginPath();p.forEach(function(a,i){i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]);});g.closePath();g.clip();g.fillStyle=g.strokeStyle=c;var i,j;
  if(k==="fleurs")for(i=0;i<26;i++){var x=-26+K.h(i,3+s)*52,y=-130+K.h(i,7+s)*130;for(j=0;j<5;j++){g.beginPath();g.arc(x+Math.cos(j*T/5)*3,y+Math.sin(j*T/5)*3,1.9,0,T);g.fill();}}
  if(k==="raies"){g.lineWidth=2.2;for(i=-6;i<7;i++){g.beginPath();g.moveTo(i*6,-132);g.lineTo(i*7.4,0);g.stroke();}}
  if(k==="pois")for(i=0;i<60;i++){g.beginPath();g.arc(-30+(i%8)*8+(Math.floor(i/8)%2)*4,-128+Math.floor(i/8)*15,1.7,0,T);g.fill();}
  if(k==="vagues"){g.lineWidth=1.6;for(j=0;j<14;j++)for(i=-4;i<5;i++){g.beginPath();g.arc(i*10+(j%2)*5,-124+j*9,5,Math.PI,0);g.stroke();}}
  if(k==="carreaux"){g.lineWidth=1.8;for(i=-6;i<7;i++){g.beginPath();g.moveTo(i*8,-132);g.lineTo(i*8,0);g.moveTo(-40,-128+(i+6)*10);g.lineTo(40,-128+(i+6)*10);g.stroke();}}
  g.restore();}
function bout(a,b,w,v,c,h){var dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;var q=M(a[0]+nx*w,a[1]+ny*w).L(b[0]+nx*v,b[1]+ny*v).L(b[0]-nx*v,b[1]-ny*v).L(a[0]-nx*w,a[1]-ny*w);tr(q,c,2,h);return q;}
function main1(x,y){tr(oval(x,y,5,4.6),O.p,1.6);}
/* bras : épaule, coude, main ; m = longueur de la manche qui pend */
function bras(S,H,c,m,mo){var ex=(S[0]+H[0])/2-4,ey=(S[1]+H[1])/2+9,E=[ex,ey];main1(H[0],H[1]);if(m){var q=M(S[0]-6,S[1]-3).Q(ex,ey-13,H[0]-3,H[1]-6).L(H[0]-1,H[1]+5+m*.55).L(H[0]-13,H[1]+7+m).Q(ex-5,ey+9,S[0]-7,S[1]+15);tr(q,c,2,0);motif(q,mo,O.k3,5);shade(g,q,[[H[0]-30,H[1]+m*.4],[H[0]+4,H[1]+m*.6],[H[0]+4,H[1]+m+20],[H[0]-30,H[1]+m+20]],1);}
  else{bout(S,E,6.4,5.4,c);bout(E,[H[0]*.86+E[0]*.14,H[1]*.86+E[1]*.14],5.4,4.4,O.nu?O.p:c);}}
function pied(x,y,c){tr(M(x-7,y-5).Q(x-6,y-9,x-1,y-8).L(x+9,y-4).Q(x+11,y-2,x+9,y-1.6).L(x-7,y-1.6),O.p,1.6);line(g,M(x-9,y).L(x+11,y),3,0,{c:c||"#6b4526",j:.2});line(g,M(x-4,y).L(x-4,y+2.4),2.4,0,{c:"#4a2e18",j:.1});line(g,M(x+5,y).L(x+5,y+2.4),2.4,0,{c:"#4a2e18",j:.1});}
/* visage de trois quarts */
function visage(x,y,z,cl){var o=O,q=M(x-10*z,y+7*z).C(x-17*z,y,x-15*z,y-15*z,x,y-16*z).C(x+13*z,y-16*z,x+16*z,y-6*z,x+14.4*z,y+3*z).Q(x+13*z,y+11*z,x+6*z,y+15*z).Q(x,y+16*z,x-5*z,y+13*z).Q(x-8*z,y+11*z,x-10*z,y+7*z);tr(q,o.p,2.1);
  shade(g,q,[[x-18*z,y-6*z],[x-7*z,y-2*z],[x-3*z,y+16*z],[x-18*z,y+14*z]],1);
  if(cl||o.rit){line(g,M(x+1*z,y+.6*z).Q(x+4*z,y-3*z,x+6.6*z,y+.4*z),1.8,0,{j:.15});line(g,M(x+9.6*z,y+.4*z).Q(x+11.6*z,y-2.4*z,x+13.4*z,y),1.7,0,{j:.15});}
  else{K.solid(g,oval(x+4*z,y-.4*z,1.7*z,2.4*z));K.solid(g,oval(x+11.4*z,y-.4*z,1.5*z,2.3*z));g.fillStyle="#fff";g.fillRect(x+4*z,y-2*z,1.1*z,1.1*z);g.fillRect(x+11.4*z,y-2*z,1*z,1*z);}
  line(g,M(x+.4*z,y-5.4*z).Q(x+4*z,y-7*z,x+7*z,y-5.4*z),o.sour||1.5,0,{j:.15,c:o.cs||"#2a2226"});line(g,M(x+9.6*z,y-5.6*z).Q(x+12*z,y-6.8*z,x+14*z,y-5*z),o.sour||1.4,0,{j:.15,c:o.cs||"#2a2226"});
  g.fillStyle="rgba(226,92,92,.34)";g.beginPath();g.ellipse(x+1.4*z,y+5*z,3.2*z,2*z,0,0,T);g.fill();g.beginPath();g.ellipse(x+12.6*z,y+4.6*z,2*z,1.7*z,0,0,T);g.fill();
  line(g,M(x+8.4*z,y+1*z).Q(x+10.4*z,y+4*z,x+7.8*z,y+4.4*z),1.1,0,{j:.1});
  if(o.parle)f(oval(x+7.6*z,y+9*z,2.8*z,2.4*z),"#8e2a34");else line(g,M(x+4.4*z,y+8.6*z).Q(x+7.8*z,y+11.4*z,x+11*z,y+8*z),1.7,0,{c:o.t==="f"?"#b8303c":"#3a2226",j:.15});
  line(g,M(x-9*z,y-1*z).Q(x-13*z,y-2*z,x-11.4*z,y+4*z),1.6,0,{j:.2});}
function cheveux(x,y,z){var c=O.cv||"#26222a",k=O.co,q;
  if(k==="chignon"){tr(oval(x-9*z,y-20*z,9.5*z,8.6*z),c,1.9,0);q=M(x-10*z,y+6*z).C(x-21*z,y+1*z,x-19*z,y-21*z,x,y-21.6*z).C(x+14*z,y-21.6*z,x+18*z,y-12*z,x+15.4*z,y-6*z).Q(x+10*z,y-13*z,x+4*z,y-13*z).Q(x-5*z,y-11*z,x-7*z,y+1*z);tr(q,c,2);line(g,M(x-16*z,y-27*z).L(x+1*z,y-14*z),2.4,0,{c:"#e3b341",j:.1});for(var i=0;i<5;i++)f(oval(x-1*z+Math.cos(i*T/5)*3.6*z,y-20*z+Math.sin(i*T/5)*3.6*z,2.6*z,2.6*z),O.fl||"#ff8aa8");f(oval(x-1*z,y-20*z,1.7*z,1.7*z),"#ffe08a");line(g,M(x-15*z,y-12*z).Q(x-9*z,y-19*z,x+1*z,y-19*z),1.3,0,{c:"rgba(255,255,255,.4)",j:.2});}
  if(k==="toupet"){tr(M(x-6*z,y-15*z).L(x-9*z,y-25*z).Q(x-1*z,y-31*z,x+8*z,y-24*z).Q(x+1*z,y-23*z,x,y-15*z),c,1.9);q=M(x-9*z,y+4*z).C(x-20*z,y,x-18*z,y-20*z,x-2*z,y-19.6*z).C(x+10*z,y-20*z,x+16*z,y-13*z,x+15*z,y-7*z).Q(x+6*z,y-12*z,x-3*z,y-10*z).Q(x-6*z,y-6*z,x-6.6*z,y+2*z);tr(q,c,2);}
  if(k==="court"){q=M(x-9*z,y+4*z).C(x-21*z,y,x-19*z,y-21*z,x-1*z,y-21*z).C(x+13*z,y-22*z,x+18*z,y-13*z,x+15.6*z,y-6*z).L(x+11*z,y-11*z).L(x+7*z,y-7*z).L(x+2*z,y-12*z).L(x-3*z,y-7*z).Q(x-6*z,y-4*z,x-6.4*z,y+2*z);tr(q,c,2);}
  if(k==="couettes"){for(var s=0;s<2;s++)tr(oval(x-(s?16:-13)*z,y-(s?8:15)*z,6*z,8*z,.4),c,1.8);q=M(x-9*z,y+5*z).C(x-21*z,y,x-19*z,y-21*z,x-1*z,y-21*z).C(x+13*z,y-22*z,x+18*z,y-13*z,x+15.6*z,y-5*z).Q(x+8*z,y-10*z,x+1*z,y-9*z).Q(x-6*z,y-8*z,x-6.4*z,y+3*z);tr(q,c,2);f(oval(x-13*z,y-13*z,3*z,3*z),"#ff6a7a");}
  if(k==="chauve"){q=M(x-9*z,y+5*z).C(x-19*z,y+1*z,x-18*z,y-7*z,x-14*z,y-9*z).L(x-8*z,y-4*z).L(x-7*z,y+4*z);tr(q,c,1.8);}
  if(O.barbe){q=M(x-4*z,y+8*z).Q(x+4*z,y+6*z,x+13*z,y+6*z).Q(x+14*z,y+17*z,x+7*z,y+(O.barbe>1?34:22)*z).Q(x+1*z,y+22*z,x-4*z,y+8*z);tr(q,c,1.8);line(g,M(x+5*z,y+9*z).Q(x+8*z,y+10*z,x+11*z,y+8.4*z),1.4,0,{c:"#3a2226",j:.1});}
  if(O.moust){line(g,M(x+8*z,y+6.6*z).Q(x+2*z,y+6*z,x-1*z,y+10*z),2.6,0,{c:c,j:.2});line(g,M(x+8.6*z,y+6.6*z).Q(x+13*z,y+6*z,x+15*z,y+9*z),2.4,0,{c:c,j:.2});}
  if(O.band){q=M(x-15.6*z,y-10*z).Q(x,y-16*z,x+16*z,y-10*z).L(x+16*z,y-5*z).Q(x,y-11*z,x-16*z,y-4.6*z);tr(q,O.band,1.7);tr(M(x-15*z,y-8*z).L(x-26*z,y-12*z).L(x-23*z,y-4*z),O.band,1.5);f(oval(x+7*z,y-10.4*z,2.6*z,2.6*z),O.band==="#f6efe2"?"#d0293a":"#fff");}
  if(O.kasa){q=M(x-34*z,y-6*z).Q(x-10*z,y-26*z,x+2*z,y-37*z).Q(x+16*z,y-26*z,x+38*z,y-6*z).Q(x+4*z,y-13*z,x-34*z,y-6*z);tr(q,"#dcb468",2.2);for(var i=-4;i<5;i++)line(g,M(x+2*z,y-36*z).L(x+2*z+i*7.6*z,y-11*z+Math.abs(i)*1.1),1,0,{c:"rgba(100,64,18,.65)",j:.3});}
}
/* un habitant : o = allure, w = phase de marche (ou null), a = geste 0..1 */
function habitant(o,w,a){O=o;var s=w==null?0:Math.sin(w*T),c=w==null?0:Math.cos(w*T),b=w==null?-a*.8:-Math.abs(c)*2.6,z=o.z||1,H,I,q,i;g.save();g.scale(z*1.12,z);if(o.vieux){g.transform(1,0,-.16,1,0,0);}
  var ob=o.ob,assis=o.assis;
  if(o.dos_&&!assis){} 
  /* derrière : objets portés sur le dos */
  if(ob==="sac"){q=M(-8,-122+b).C(-34,-128+b,-44,-98+b,-34,-80+b).Q(-22,-68+b,-8,-80+b);tr(q,"#3c7a58",2.2,1);for(i=0;i<5;i++){g.strokeStyle="rgba(240,248,230,.85)";g.lineWidth=1.8;g.beginPath();g.arc(-32+K.h(i,2)*20,-114+K.h(i,4)*28+b,4,0,4.6);g.stroke();}}
  /* bras arrière */
  I=w==null?[13+a*3,-82+b]:[6-s*15,-78+b];if(ob==="panier"||ob==="rouleau")I=[24,-84+b];if(ob==="palanche")I=[-20,-116+b];if(ob==="bol")I=[22,-96+b];if(ob==="parle"||ob==="marchand")I=[10,-84+b];
  bras([-6,-116+b],I,o.k2c||o.k,o.t==="f"?26:0,0);
  /* jambes */
  if(assis){tr(M(-14,-62).L(26,-62).Q(34,-60,33,-50).L(30,-6).L(18,-6).L(17,-44).L(-14,-42),o.h||o.k,2.1,1);pied(25,0);pied(18,0);}
  else if(o.t==="f"||o.robe){pied(-4-s*12,s>0?-1:-2-Math.abs(c)*3);pied(4+s*12,s>0?-2-Math.abs(c)*3:-1);
    q=M(-12,-90+b).Q(-20,-58,-18-Math.abs(s)*5,-9).Q(0,-4,18+Math.abs(s)*7,-9).Q(17,-56,12,-90+b);tr(q,o.k,2.2);motif(q,o.m,o.k3,1);shade(g,q,[[-30,-92],[-8,-92],[-6,-4],[-34,-4]],1);line(g,M(6,-88+b).Q(12,-46,8+s*7,-7),1.7);line(g,M(-20-Math.abs(s)*4,-14).Q(0,-9,20+Math.abs(s)*6,-14),2.2,0,{c:o.k2,j:.2});}
  else if(o.nu){for(i=0;i<2;i++){var u=i?1:-1,x=u*s*15,y=i?(s>0?-3*Math.abs(c):0):(s<0?-3*Math.abs(c):0);bout([u*3-1,-62+b],[x*.62+3,-34+b],8,6.4,O.p,i?0:1);bout([x*.62+3,-34+b],[x,-8+y],6.4,4.4,O.p,i?0:1);pied(x,y);}q=M(-14,-72+b).L(14,-72+b).L(16+s*3,-50).L(-15-s*3,-50);tr(q,o.h||"#f6efe2",2,1);}
  else{for(i=0;i<2;i++){var v=i?1:-1,X=v*s*14,Y=i?(s>0?-3*Math.abs(c):0):(s<0?-3*Math.abs(c):0);pied(X+(w==null?v*6:0),Y);X+=w==null?v*6:0;q=M(-13+(i?4:0),-76+b).L(13,-76+b).Q(X+15,-40,X+15,-10+Y).L(X-13,-10+Y).Q(-14,-44,-13+(i?4:0),-76+b);tr(q,o.h,2.1,i?1:2);line(g,M(2,-70+b).Q(X+4,-40,X+5,-13+Y),1.3);line(g,M(8,-70+b).Q(X+10,-40,X+11,-13+Y),1.1);}}
  /* buste */
  var by=assis?6:0;g.save();g.translate(0,by);
  q=o.t==="f"||o.robe?M(-13,-76+b).Q(-13,-96+b,-17,-112+b).Q(-15,-122+b,-6,-125+b).L(7,-125+b).Q(16,-121+b,16,-110+b).Q(12,-94+b,13,-76+b):M(-15,-60+b).Q(-14,-92+b,-18,-112+b).Q(-16,-122+b,-6,-125+b).L(8,-125+b).Q(17,-121+b,17,-110+b).Q(14,-92+b,16,-60+b);
  tr(q,o.k,2.2);motif(q,o.m,o.k3,2);shade(g,q,[[-26,-126],[-8,-120],[-7,-50],[-26,-50]],1);
  f(M(-4,-126+b).L(8,-126+b).L(4,-106+b),O.p);line(g,M(-5,-126+b).L(5,-104+b).L(-2,-84+b),3,0,{c:o.col||"#fbf6ea",j:.15});line(g,M(9,-126+b).L(5,-104+b),3,0,{c:o.col||"#fbf6ea",j:.15});line(g,M(-7,-126+b).L(4,-103+b).L(-4,-82+b),1.4);line(g,M(11,-125+b).L(6,-106+b),1.4);
  if(o.t==="f"){tr(M(-14,-96+b).Q(0,-92+b,14,-96+b).L(13.4,-77+b).Q(0,-73+b,-14,-77+b),o.k2,2);line(g,M(-14,-86+b).Q(0,-82+b,14,-86+b),2.4,0,{c:"#fff3d0",j:.15});tr(M(-13,-98+b).Q(-30,-106+b,-28,-90+b).Q(-31,-74+b,-13,-78+b),o.k2,2,1);}
  else if(!o.robe||1)tr(M(-15,-80+b).Q(0,-76+b,15,-80+b).L(15,-72+b).Q(0,-68+b,-15,-72+b),o.k2,1.9);
  if(o.tab){q=M(-9,-80+b).L(13,-80+b).L(16,-30).L(-11,-30);tr(q,o.tab,2);line(g,M(-14,-80+b).L(15,-80+b),2.6,0,{c:"#fff",j:.2});}
  if(ob==="sabres"){for(i=0;i<2;i++){line(g,M(12,-80+b+i*4).L(-32,-58+b+i*7),5.4,0,{j:.1});line(g,M(12,-80+b+i*4).L(-32,-58+b+i*7),3,0,{c:i?"#8e1a28":"#2c3a5e",j:.1});line(g,M(12,-80+b+i*4).L(24,-86+b+i*4),4.4,0,{c:"#f0e2c0",j:.1});K.solid(g,oval(13,-80.4+b+i*4,2,4.6));}}
  /* tête */
  var hy=-141+b,hz=o.tz||1;visage(3,hy-(hz-1)*10,hz);cheveux(3,hy-(hz-1)*10,hz);
  /* devant : bras et objet */
  H=w==null?[14+a*4,-80+b-a*2]:[8+s*15,-78+b];
  if(ob==="lanterne")H=[26,-100+b];if(ob==="ombrelle")H=[15,-100+b];if(ob==="panier")H=[27,-80+b];if(ob==="palanche")H=[22,-116+b];if(ob==="canne")H=[29,-78+b];if(ob==="baton")H=[24,-96+b];if(ob==="moulinet"||ob==="pomme")H=[23,-108+b-a*4];if(ob==="eventail")H=[20,-112+b+a*4];if(ob==="bol")H=[20,-108+b-a*14];if(ob==="parle")H=[24+a*4,-94+b-a*20];if(ob==="reflechit")H=[12,-122+b];if(ob==="montre")H=[36,-112+b-a*6];if(ob==="marchand")H=[30,-96+b-a*14];if(ob==="louche")H=[27,-90+b+a*8];if(ob==="forge")H=[20+a*8,-134+b+a*48];if(ob==="rouleau")H=[28,-84+b];if(ob==="sac")H=[9,-112+b];if(ob==="sake")H=[24,-104+b-a*14];
  if(ob==="palanche"){line(g,M(-60,-117+b).Q(0,-126+b,62,-117+b),7,0,{j:.1});line(g,M(-60,-117+b).Q(0,-126+b,62,-117+b),4,0,{c:"#b98a4e",j:.1});[-54,56].forEach(function(x,j){var y=b*(j?1.6:1)+Math.sin((w||0)*T+j)*2;line(g,M(x,-117+b).L(x-12,-74+y),1.3);line(g,M(x,-117+b).L(x+12,-74+y),1.3);for(i=0;i<5;i++)tr(oval(x-10+i*5,-77+y-(i%2)*4,4.6,4.4),j?"#e2574a":"#f0a23c",1.3);tr(M(x-17,-76+y).L(x+17,-76+y).L(x+12,-56+y).L(x-12,-56+y),"#c79a5a",2,1);});}
  if(ob==="ombrelle"){line(g,M(15,-90+b).L(7,-190+b),2.8,0,{c:"#8a5a2c",j:.1});q=M(-46,-172+b).Q(-32,-204+b,8,-207+b).Q(48,-203+b,60,-170+b);for(i=0;i<9;i++)q.p.push([60-i*13.2,-170+b+(i%2?-3:1)-i*.2]);tr(q,o.omb||"#e2475a",2.3);g.strokeStyle="rgba(255,246,228,.85)";g.lineWidth=5;g.beginPath();g.moveTo(-34,-184+b);g.quadraticCurveTo(8,-196+b,50,-183+b);g.stroke();for(i=-3;i<4;i++)line(g,M(8,-206+b).L(7+i*17,-171+b),1.1,0,{c:"rgba(60,14,18,.6)",j:.2});}
  bras([4,-116+b],H,o.k2c||o.k,o.t==="f"?28:0,o.m);
  if(ob==="lanterne"){line(g,M(22,-101+b).L(42,-106+b),3,0,{c:"#8a5a2c",j:.1});line(g,M(41,-106+b).L(41,-96+b),1.2);lum(41,-82+b,44);tr(oval(41,-82+b,10,13),"#ffcf6a",1.9);for(i=-2;i<3;i++)line(g,M(32,-82+b+i*4.6).Q(41,-79+b+i*4.6,50,-82+b+i*4.6),.9,0,{c:"rgba(160,50,10,.6)",j:.1});}
  if(ob==="panier"){for(i=0;i<5;i++)tr(oval(13+i*6,-87+b-(i%2)*4,5,5.4),["#e2574a","#6aa84e","#f0b23c","#e2574a","#8a5ac0"][i],1.4);tr(M(5,-86+b).L(45,-86+b).L(40,-66+b).L(11,-66+b),"#c79a5a",2,1);main1(29,-74+b);}
  if(ob==="canne")line(g,M(29,-84+b).L(35+s*8,-1),3.6,0,{c:"#7a4e28",j:.3});
  if(ob==="baton"){line(g,M(26,-176+b).L(25+s*4,-1),3.6,0,{c:"#8a5a2c",j:.2});for(i=0;i<3;i++)line(g,oval(26+(i-1)*6,-176+b,4.6,6),1.5,1,{c:"#d8a83c",j:.1});}
  if(ob==="moulinet"){line(g,M(23,-100+b).L(29,-138+b),2,0,{c:"#8a5a2c",j:.1});for(i=0;i<4;i++){var an=(w==null?a:w)*T*1+i*T/4;tr(M(29,-138+b).L(29+Math.cos(an)*13,-138+b+Math.sin(an)*13).L(29+Math.cos(an+.7)*8,-138+b+Math.sin(an+.7)*8),["#e2475a","#ffd25a","#4aa0e0","#f6efe2"][i],1.3);}}
  if(ob==="pomme"){line(g,M(23,-104+b).L(25,-122+b),2.2,0,{c:"#e8d4a4",j:.1});tr(oval(26,-128+b,7.4,7.4),"#d8263a",1.6);f(oval(24,-131+b,2,2.4),"rgba(255,255,255,.8)");}
  if(ob==="eventail"){q=M(20,-110+b).L(6,-132+b).Q(24,-146+b,42,-128+b);tr(q,o.ev||"#fff3e0",1.8);f(oval(25,-132+b,4,4),"#d0293a");for(i=0;i<4;i++)line(g,M(20,-110+b).L(11+i*8,-133+b+Math.abs(i-1.5)*2),.9);}
  if(ob==="bol"){tr(M(12,-102+b).L(34,-102+b).Q(32,-90+b,23,-89+b).Q(14,-90+b,12,-102+b),"#b82c38",1.8);line(g,M(20,-108+b-a*14).L(28,-122+b-a*8),1.5,0,{c:"#6a3a18",j:.1});line(g,M(23,-107+b-a*14).L(31,-120+b-a*8),1.5,0,{c:"#6a3a18",j:.1});g.strokeStyle="rgba(255,255,255,.7)";g.lineWidth=2.4;for(i=0;i<2;i++){g.beginPath();g.moveTo(19+i*8,-106+b);g.quadraticCurveTo(14+i*8,-116+b-a*5,20+i*8,-124+b-a*6);g.stroke();}}
  if(ob==="louche"){line(g,M(27,-90+b+a*8).L(44,-70+b+a*6),2.6,0,{c:"#8a5a2c",j:.1});}
  if(ob==="rouleau"){bout([12,-92+b],[50,-88+b],7.4,7.4,o.tis||"#4a90d0",1);tr(oval(50,-88+b,4,7.2),"#fff",1.5);main1(29,-81+b);}
  if(ob==="forge"){line(g,M(H[0],H[1]).L(H[0]+16,H[1]-20),4,0,{c:"#8a5a2c",j:.1});bout([H[0]+9,H[1]-27],[H[0]+25,H[1]-14],6,6,"#8a929e",1);}
  if(ob==="sake"){tr(M(20,-106+b-a*14).L(30,-106+b-a*14).L(28,-98+b-a*14).L(22,-98+b-a*14),"#f6f2ea",1.6);}
  g.restore();g.restore();}
function lum(x,y,r){var q=g.createRadialGradient(x,y,2,x,y,r);q.addColorStop(0,"rgba(255,190,90,.75)");q.addColorStop(1,"rgba(255,150,50,0)");O.lum=[x,y,r,q];}
function chien(w,a){var s=w==null?0:Math.sin(w*T),c="#e09a4c",i;[-1,1].forEach(function(u){for(i=0;i<2;i++){var x=(i?19:-17)+u*s*7,q=M((i?15:-19),-30).L((i?24:-10),-30).L(x+4,-2).L(x-4,-2);tr(q,u<0?"#c07c34":c,1.8,u<0?1:0);f(oval(x,-3,4.4,3),"#fff6e6");}});
  tr(M(-24,-36).C(-42,-40,-44,-62,-28,-64).C(-16,-64,-18,-50,-26,-50).Q(-24,-44,-18,-42),c,2);var q=M(-24,-44).Q(0,-52,20,-46).Q(30,-34,22,-24).Q(0,-18,-22,-24).Q(-30,-34,-24,-44);tr(q,c,2.1);f(M(-14,-26).Q(4,-20,20,-28).Q(6,-34,-14,-26),"#fff6e6");
  var y=-56-Math.abs(s)*1.4-(a||0)*2;tr(M(12,-44).Q(14,y-10,26,y-12).L(24,y-24).L(33,y-15).Q(42,y-12,43,y-2).L(52,y+2).Q(52,y+9,42,y+10).Q(28,y+14,20,-36),c,2.1);tr(M(33,y-15).L(38,y-24).L(41,y-11),c,1.7);f(M(38,y+1).L(51,y+3).Q(51,y+9,41,y+9).Q(33,y+8,38,y+1),"#fff6e6");K.solid(g,oval(51,y+2,2.6,2.2));K.solid(g,oval(37,y-4,1.7,2));line(g,M(43,y+7).Q(46,y+9,49,y+6),1.2);tr(M(15,-46).L(27,-36).L(23,-31).L(12,-40),"#d0293a",1.6);}
function chat(a){tr(M(-14,0).C(-34,-2,-40,-24+a*8,-30,-30+a*4).L(-26,-27+a*4).C(-32,-18,-26,-8,-12,-8),"#f6efe6",1.8);var q=M(-15,0).C(-20,-24,-10,-40,2,-42).C(14,-40,16,-20,15,0);tr(q,"#f6efe6",2);f(M(-14,-8).C(-18,-24,-8,-34,-2,-30).C(0,-18,-6,-8,-14,-8),"#e09a4c");tr(M(-7,-44).L(-10,-62).L(-1,-55).L(8,-55).L(16,-62).L(17,-44).Q(12,-34,5,-34).Q(-5,-35,-7,-44),"#f6efe6",2);f(M(-6,-50).L(-9,-60).L(-1,-55).L(1,-48),"#e09a4c");line(g,M(1,-46).Q(3.4,-49,6,-46),1.6,0,{j:.1});line(g,M(9,-46).Q(11.4,-49,14,-46),1.6,0,{j:.1});K.solid(g,oval(8,-42,1.4,1.1));tr(M(-6,-36).Q(5,-32,14,-37).L(14,-33).Q(5,-28,-6,-32),"#d0293a",1.4);f(oval(5,-31,2.6,2.6),"#ffd25a");}
/* la liste : m = marcheur (6 images de marche + 2 de repos), sinon 3 images de repos */
var P1="#f6dcc0",P2="#eecaa4",P3="#f9e4d2",GENS=[
 {id:"rose",m:1,t:"f",p:P3,k:"#f29ab4",k2:"#8e2a56",k3:"#fff",m_:"fleurs",co:"chignon",ob:"ombrelle"},
 {id:"samourai",m:1,t:"h",p:P1,k:"#34508a",k2:"#e8dcc0",k3:"#8fb0e0",m_:"raies",h:"#6a6e78",co:"toupet",ob:"sabres",sour:2.4},
 {id:"verte",m:1,t:"f",p:P1,k:"#5aa884",k2:"#e0a83c",k3:"#e6f6ec",m_:"vagues",co:"chignon",ob:"panier",fl:"#fff"},
 {id:"ancien",m:1,t:"h",p:P2,k:"#8a7a66",k2:"#4a3c30",k3:"#c4b498",m_:"carreaux",h:"#55504a",co:"chauve",cv:"#f0ece6",barbe:2,ob:"canne",vieux:1,z:.95,rit:1,cs:"#d8d2c8"},
 {id:"porteur",m:1,t:"h",p:P2,k:"#2f6fb0",k2:"#fff",k3:"#fff",m_:"vagues",nu:1,co:"court",band:"#f6efe2",ob:"palanche"},
 {id:"moine",m:1,t:"h",robe:1,p:P1,k:"#e08a34",k2:"#5a3420",co:"",kasa:1,ob:"baton",col:"#5a3420"},
 {id:"garcon",m:1,t:"h",p:P3,k:"#d83a44",k2:"#fff",k3:"#ffd0a0",m_:"pois",nu:1,co:"court",ob:"moulinet",z:.7,tz:1.34,band:"#f6efe2"},
 {id:"fillette",m:1,t:"f",p:P3,k:"#ffd25a",k2:"#e2574a",k3:"#fff",m_:"fleurs",co:"couettes",ob:"lanterne",z:.68,tz:1.34,rit:1},
 {id:"voyageur",m:1,t:"h",p:P2,k:"#a8703c",k2:"#3a2a20",k3:"#d8a870",m_:"raies",h:"#4e5a4a",co:"court",ob:"sac",moust:1},
 {id:"violette",m:1,t:"f",p:P3,k:"#8a5ac0",k2:"#f0c04a",k3:"#e6d4ff",m_:"fleurs",co:"chignon",ob:"eventail",fl:"#ffe08a"},
 {id:"chien",m:1,bete:"chien"},
 {id:"fruitiere",t:"f",p:P2,k:"#d86a3c",k2:"#5a3420",k3:"#ffe0c0",m_:"carreaux",co:"chignon",tab:"#f6efe2",ob:"marchand",parle:1},
 {id:"cuisinier",t:"h",p:P1,k:"#f6f2ea",k2:"#2f6fb0",h:"#3a4a6a",co:"court",band:"#f6efe2",tab:"#2f5a9c",ob:"louche",moust:1,rit:1},
 {id:"mangeur",t:"h",p:P2,k:"#5f7f4a",k2:"#e8dcc0",k3:"#a8c890",m_:"raies",h:"#4a4440",co:"toupet",ob:"bol",assis:1,rit:1},
 {id:"mangeuse",t:"f",p:P3,k:"#e2708a",k2:"#4a3a6a",k3:"#ffe0ea",m_:"pois",co:"chignon",ob:"bol",assis:1,rit:1},
 {id:"armurier",t:"h",p:P2,k:"#7a2630",k2:"#e0b04e",k3:"#c8606a",m_:"carreaux",h:"#3a3438",co:"toupet",cv:"#8a868c",barbe:1,ob:"marchand",sour:2.4},
 {id:"forgeron",t:"h",p:"#e2b48c",k:"#5a5058",k2:"#8a4a24",h:"#3c3a44",co:"chauve",cv:"#2a2226",barbe:1,band:"#d0293a",tab:"#8a5a34",ob:"forge",nu:0,z:1.08,sour:2.6},
 {id:"tailleuse",t:"f",p:P3,k:"#c84a7e",k2:"#f6e0a0",k3:"#ffd0e2",m_:"fleurs",co:"chignon",ob:"rouleau",tis:"#4a90d0",rit:1},
 {id:"marchand",t:"h",p:P2,k:"#3a7a6a",k2:"#e0a83c",k3:"#90c8b4",m_:"pois",h:"#3a3a44",co:"chauve",cv:"#e8e2da",moust:1,ob:"marchand",rit:1,cs:"#d8d2c8"},
 {id:"bavarde",t:"f",p:P1,k:"#4a90d0",k2:"#f6efe2",k3:"#d6ecff",m_:"vagues",co:"chignon",ob:"parle",parle:1},
 {id:"bavard",t:"h",p:P2,k:"#5a4a7a",k2:"#e0a83c",k3:"#9a8ac0",m_:"raies",h:"#38343e",co:"toupet",ob:"sake",rit:1},
 {id:"gourmand",t:"h",p:P3,k:"#4aa0a0",k2:"#fff",k3:"#d0f0ee",m_:"pois",nu:1,co:"court",ob:"pomme",z:.7,tz:1.34,rit:1},
 {id:"client",t:"h",p:P1,k:"#7a8a4a",k2:"#4a3420",k3:"#c0cc90",m_:"carreaux",h:"#4a4a40",co:"court",ob:"reflechit"},
 {id:"cliente",t:"f",p:P3,k:"#e8a04a",k2:"#a83a3c",k3:"#fff0d0",m_:"fleurs",co:"chignon",ob:"montre",parle:1},
 {id:"chat",bete:"chat"}];
var LC=170,HC=222,KC=1.2,NC=12;
function planche(){var n=0,map={};GENS.forEach(function(o){map[o.id]=[n,o.m?1:0];n+=o.m?8:3;});var R=Math.ceil(n/NC),A=document.createElement("canvas");A.width=NC*LC*KC;A.height=R*HC*KC;var G=A.getContext("2d");
  GENS.forEach(function(o,y){o.m0=o.m;var nb=o.m0?8:3;o.m=o.m_;for(var i=0;i<nb;i++){var c=document.createElement("canvas");c.width=LC*KC;c.height=HC*KC;g=c.getContext("2d");K.init(g);g.scale(KC,KC);g.translate(LC/2-2,HC-10);K.seed(y*400,i);var w=o.m0&&i<6?i/6:null,a=w==null?(o.m0?(i-6):i/2):0;O=o;o.lum=null;if(o.bete==="chien")chien(w,a);else if(o.bete==="chat")chat(a);else habitant(o,w,a);
    /* liseré blanc comme les héros, puis halo des lanternes */
    var b=document.createElement("canvas");b.width=c.width;b.height=c.height;var q=b.getContext("2d");for(var k=0;k<14;k++)q.drawImage(c,Math.cos(k*T/14)*2.9*KC,Math.sin(k*T/14)*2.9*KC);q.globalCompositeOperation="source-in";q.fillStyle="#fbfaf7";q.fillRect(0,0,b.width,b.height);q.globalCompositeOperation="source-over";q.drawImage(c,0,0);
    var N=map[o.id][0]+i,X=(N%NC)*LC*KC,Y=Math.floor(N/NC)*HC*KC;G.save();G.beginPath();G.rect(X,Y,LC*KC,HC*KC);G.clip();if(o.lum){var z=(o.z||1)*KC;G.save();G.translate(X+(LC/2-2)*KC,Y+(HC-10)*KC);G.scale(z,z);var r=G.createRadialGradient(o.lum[0],o.lum[1],2,o.lum[0],o.lum[1],o.lum[2]);r.addColorStop(0,"rgba(255,190,90,.8)");r.addColorStop(1,"rgba(255,150,50,0)");G.fillStyle=r;G.fillRect(-90,-230,190,240);G.restore();}G.drawImage(b,X,Y);G.restore();}});
  return {url:A.toDataURL("image/png"),map:map,n:n};}
