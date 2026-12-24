/* ---------- les méchants : masses sombres, masques, yeux de braise ---------- */
var SOM="#77717c",MOY="#a29ca6",OS="#efe6d3",FER="#c3bfc4",ROU="#d0293a",ORR="#e3b341";
function plein(g,q,lv,c,w){line(g,q,w||2.1,1);fill(g,q,lv,c);}
function noir(g,q,w){plein(g,q,4,SOM,w);}
function clair(g,q,w,a){if(!HALO)line(g,q,w||1.2,0,{c:"rgba(247,241,230,"+(a||.72)+")",j:.3});}
function bord(g,q,c,w){if(!HALO)line(g,q,w||2.2,0,{c:c,j:.25});}
function dents(q,x1,y1,n,a){var e=q.p[q.p.length-1],x0=e[0],y0=e[1],dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;for(var i=1;i<=n*2;i++){var t=i/(n*2),b=i%2?a*(.6+.8*h(i*3.1,n)):0;q.p.push([x0+dx*t+nx*b,y0+dy*t+ny*b]);}return q;}
function braise(g,x,y,z,inc,c){if(HALO)return;c=c||"#ff4632";g.fillStyle=c;var ag=g.globalAlpha;g.globalAlpha=ag*.22;g.beginPath();g.arc(x,y,5.4*z,0,T);g.fill();g.globalAlpha=ag;g.save();g.translate(x,y);g.rotate(inc||0);g.beginPath();g.moveTo(-4.4*z,-1.5*z);g.quadraticCurveTo(0,-2.2*z,4.2*z,1*z);g.quadraticCurveTo(0,2.6*z,-4.4*z,-1.5*z);g.fill();g.fillStyle="#fff3cf";g.beginPath();g.arc(.4*z,.2*z,1.05*z,0,T);g.fill();g.restore();}
function botte(g,A0,f){g.save();g.translate(A0[0],A0[1]);g.rotate(f);noir(g,M(-6.4,-7).Q(-8,2,-7,7.2).L(17.6,7.2).Q(20.6,3,13.4,.4).Q(7,-2,5.4,-7),1.9);clair(g,M(12.6,1.6).Q(12,4,12.8,6.8),1.1);g.restore();}
function gant(g,W,a){g.save();g.translate(W[0],W[1]);g.rotate(a);noir(g,M(-6.6,-4.8).Q(0,-7.6,5.8,-5.2).Q(8.2,0,5.8,5.4).Q(0,7.2,-5.6,5.4).Q(-7.8,0,-6.6,-4.8),1.8);clair(g,M(6,-2.2).Q(2.6,-3,.6,-1.6),1);clair(g,M(6.4,1.4).Q(3,.8,.8,1.8),1);g.restore();}
function jambeM(g,q,far,k){
  var H=q.H,K=q.K,A=q.A,m=mix(K,A,.62),dx=A[0]-K[0],dy=A[1]-K[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,nx=-uy,ny=ux,z=k.w>1.3?1.3:1,s;botte(g,A,q.f);
  if(k.jambe==="large"){s=cap(m,10,mix(K,A,.96),9);plein(g,s,far?2:1,OS,1.8);if(!HALO)for(var i=0;i<3;i++){var b=mix(K,A,.68+i*.1);line(g,M(b[0]+nx*5,b[1]+ny*5).L(b[0]-nx*5+ux*4,b[1]-ny*5+uy*4),1);}
    var t=M(K[0]+nx*14,K[1]+ny*14).L(m[0]+nx*18+ux*5,m[1]+ny*18+uy*5);dents(t,m[0]-nx*18+ux*3,m[1]-ny*18+uy*3,4,-7);t.L(K[0]-nx*14,K[1]-ny*14);line(g,cap(H,27,K,28,3),2.1,1);line(g,t,2.1,1);fill(g,cap(H,27,K,28,3),4,far?"#5f5a64":SOM);fill(g,t,4,far?"#5f5a64":SOM);
    if(!far){clair(g,M(H[0]+4,H[1]+8).Q((H[0]+K[0])/2+7,(H[1]+K[1])/2,K[0]+3,K[1]+2),1.2);clair(g,M(K[0]+nx*4,K[1]+ny*4).L(m[0]+nx*7,m[1]+ny*7),1.1);clair(g,M(K[0]-nx*5,K[1]-ny*5).L(m[0]-nx*6,m[1]-ny*6),1);}}
  else{s=cap(H,21*z,K,16*z,1.6);var r=cap(K,14*z,mix(K,A,.96),11.5*z,1.4);line(g,s,2.1,1);line(g,r,2.1,1);fill(g,s,4,far?"#5f5a64":SOM);fill(g,r,4,far?"#5f5a64":SOM);
    if(k.jambe==="armure"){var f1=mix(K,A,.12),f2=mix(K,A,.9),p=M(f1[0]-nx*8.6*z,f1[1]-ny*8.6*z).Q((f1[0]+f2[0])/2-nx*11*z,(f1[1]+f2[1])/2-ny*11*z,f2[0]-nx*6.6*z,f2[1]-ny*6.6*z).L(f2[0]+nx*2,f2[1]+ny*2).L(f1[0]+nx*3,f1[1]+ny*3);plein(g,p,far?3:2,far?SOM:MOY,1.5);bord(g,M(f2[0]-nx*6.4*z,f2[1]-ny*6.4*z).L(f2[0]+nx*2.4,f2[1]+ny*2.4),k.c,2.4);
      plein(g,oval(K[0]-nx*2,K[1]-ny*2,8.4*z,7.6*z),far?3:2,far?SOM:MOY,1.6);}
    else if(!HALO)for(i=0;i<4;i++){b=mix(K,A,.14+i*.2);clair(g,M(b[0]+nx*6,b[1]+ny*6).L(b[0]-nx*6+ux*5,b[1]-ny*6+uy*5),1.2,far?.4:.75);}}
}
function brasM(g,q,far,k){var z=k.w>1.3?1.35:1,m=mix(q.E,q.W,.86),n=k.corps==="torse",c=n?(far?"#8b7f7e":"#b9aba6"):far?"#5f5a64":SOM,lv=n?(far?2:1):4;
  var a=cap(q.S,17*z,q.E,13*z,1.6),b=cap(q.E,13*z,m,10.6*z,.8);line(g,a,2.1,1);line(g,b,2.1,1);fill(g,a,lv,c);fill(g,b,lv,c);if(HALO)return;
  var dx=q.W[0]-q.E[0],dy=q.W[1]-q.E[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
  if(k.bras==="bandes"){for(var i=0;i<4;i++){var u=mix(q.E,q.W,.12+i*.2);line(g,M(u[0]+nx*6,u[1]+ny*6).L(u[0]-nx*6+dx*.1,u[1]-ny*6+dy*.1),2.4,0,{c:far?"#a9a194":OS,j:.2});}}
  else{var p=M(q.E[0]-nx*7*z,q.E[1]-ny*7*z).L(m[0]-nx*6.4*z,m[1]-ny*6.4*z).L(m[0]+nx*2,m[1]+ny*2).L(q.E[0]+nx*3,q.E[1]+ny*3);plein(g,p,far?3:2,far?SOM:MOY,1.3);bord(g,M(m[0]-nx*6.4*z,m[1]-ny*6.4*z).L(m[0]+nx*4,m[1]+ny*4),k.c,2.2);}
  if(!far&&!n)clair(g,M(q.S[0]-3,q.S[1]+2).L(mix(q.S,q.E,.9)[0]-3,mix(q.S,q.E,.9)[1]),1.1,.5);}
/* étoffe déchirée qui flotte derrière */
function cape(g,c,n,k){var u=Math.max(-9,Math.min(12,c.wind*c.dir*2.4)),v=Math.sin(c.age*.07)*4,v2=Math.sin(c.age*.09+1)*5,L1=k.boss?118:92,q=M(n[0]-10,n[1]+1).Q(n[0]-28-u,n[1]+44,n[0]-38-u*2.2+v,n[1]+L1);dents(q,n[0]+4-u*1.2+v2,n[1]+L1+4,5,-13);q.Q(n[0]+6-u*.6,n[1]+40,n[0]+11,n[1]+3);plein(g,q,3,k.capc||"#8e2434",2.3);
  if(!HALO){line(g,M(n[0]-12,n[1]+20).Q(n[0]-22-u,n[1]+54,n[0]-25-u*1.7+v,n[1]+L1-12),1.2);line(g,M(n[0]-3,n[1]+22).Q(n[0]-8-u,n[1]+56,n[0]-11-u*1.4+v2,n[1]+L1-10),1.1);}}
function ruban(g,c,x,y,len,w,col,ph,n){var u=.5+Math.max(-.2,Math.min(1,c.wind*c.dir*.16)),A=[],B=[],i;for(i=0;i<8;i++){var t=i/7,xx=x-len*t*(.62+u*.4),yy=y+len*t*t*(.75-u*.62)+Math.sin(c.age*.13+i*.9+ph)*3.4*t,ww=w*(1-t*.35);A.push([xx,yy-ww/2]);B.unshift([xx+(i===7?5:0),yy+ww/2]);}plein(g,A.concat(B),n?4:1,col,1.7);}
function jupe(g,c,j,k){var P=j.P,aF=Math.atan2(j.F.K[0]-j.F.H[0],j.F.K[1]-j.F.H[1]),aB=Math.atan2(j.B.K[0]-j.B.H[0],j.B.K[1]-j.B.H[1]),i,z=k.w>1.3?1.25:1;
  function pan(x,a,l,w){var s=Math.sin(a),o=Math.cos(a),A=[P[0]+x*z,P[1]+3],B=[A[0]+s*l,A[1]+o*l];return {A:A,B:B,s:s,o:o,w:w};}
  if(k.jupe==="plaques")for(i=0;i<4;i++){var p=pan(-13+i*8.6,(aB+(aF-aB)*i/3)*.62,25*z,6.2*z),q=M(p.A[0]-p.w*.86,p.A[1]).L(p.A[0]+p.w*.86,p.A[1]).L(p.B[0]+p.w*1.12,p.B[1]).L(p.B[0]-p.w*1.12,p.B[1]);plein(g,q,3,SOM,1.6);bord(g,M(p.B[0]-p.w,p.B[1]-1.6).L(p.B[0]+p.w,p.B[1]-1.6),k.c,3);var m=mix(p.A,p.B,.5);clair(g,M(m[0]-p.w*.9,m[1]).L(m[0]+p.w*.9,m[1]),1,.5);}
  else if(k.jupe==="tissu"){var u=Math.max(-8,Math.min(8,c.wind*c.dir*1.8));[[-6,aB*.55,40,11,1],[8,aF*.55,34,9,0]].forEach(function(a){var p=pan(a[0],a[1],a[2],a[3]),q=M(p.A[0]-p.w,p.A[1]-2).L(p.A[0]+p.w,p.A[1]-2).L(p.B[0]+p.w*1.2-u,p.B[1]);dents(q,p.B[0]-p.w*1.3-u*1.4,p.B[1]+3,3,-6);plein(g,q,a[4]?4:3,a[4]?SOM:k.c,1.8);});}}
function busteM(g,c,j,k){var z=k.w>1.3?1.22:1,i,y,q;g.save();g.translate(j.P[0],j.P[1]);g.rotate(j.lean);g.scale(z,1);
  var t=M(-13,8).C(-13,-6,-20,-26,-19,-43).Q(-16,-56,-4,-58).L(6,-58).Q(18,-55,19,-43).C(19.5,-26,13.4,-8,14.4,8);
  if(k.corps==="torse"){plein(g,t,1,"#b9aba6",2.4);if(!HALO){shade(g,t,[[-22,-60],[-9,-58],[-9,-28],[-4,10],[-22,10]],2);line(g,M(-12,-38).C(-9,-28,0,-28,3,-34),1.9);line(g,M(4,-34).C(8,-28,15,-29,18,-37),1.9);line(g,M(3,-28).L(3,-8),1.2);for(i=0;i<3;i++){line(g,M(-7,-22+i*6).Q(-2,-19+i*6,2,-22+i*6),1.1);line(g,M(4,-22+i*6).Q(8,-19+i*6,12,-23+i*6),1.1);}bord(g,M(-6,-50).L(12,-30),"#8e1a28",2.6);bord(g,M(0,-50).L(-2,-42),"#8e1a28",1.6);bord(g,M(8,-41).L(5,-34),"#8e1a28",1.6);}
    for(i=0;i<7;i++){var a=i/6;plein(g,oval(-14+a*30,-52+Math.sin(a*Math.PI)*15,3.6,3.6),2,OS,1.3);}
    q=M(-15,-7).Q(0,-1,16,-8).L(15.6,3).Q(0,10,-15,4);plein(g,q,1,"#d9cba6",1.8);if(!HALO)for(i=0;i<6;i++)line(g,M(-12+i*5,-4).L(-8+i*5,5),1.2);}
  else if(k.corps==="do"){noir(g,t,2.4);if(!HALO){for(i=0;i<5;i++){y=-45+i*10.4;var o=17.4-Math.abs(i-.6)*1.1;q=M(-o,y).Q(1,y+6,o,y).L(o-.6,y+8.4).Q(1,y+14,-o+.6,y+8.4);fill(g,q,i%2?3:2,i%2?SOM:MOY);line(g,q,1.2,1);line(g,M(-o+1,y+8).Q(1,y+13.4,o-1,y+8),2.3,0,{c:k.c,j:.2});}
      if(k.or){fill(g,oval(2,-39,5,5),0,ORR);line(g,oval(2,-39,5,5),1.4,1);}clair(g,M(-13,-50).Q(-6,-54,2,-54),1.3);}}
  else{noir(g,t,2.4);if(!HALO){line(g,M(-2,-58).L(10,-36).L(2,-8),2.6,0,{c:OS,j:.3});line(g,M(15,-56).L(8,-36),2.2,0,{c:OS,j:.3});clair(g,M(-14,-46).Q(-16,-30,-10,-12),1.2,.45);clair(g,M(-8,-40).Q(-9,-28,-6,-16),1,.35);
      if(k.ofuda){q=M(-9,-34).L(-1,-35).L(0,-15).L(-8,-14);fill(g,q,0,"#f7eed8");line(g,q,1.1,1);line(g,M(-5,-31).L(-4,-18),1.3,0,{c:ROU});line(g,M(-7.4,-29).L(-2,-29.6),1.1,0,{c:ROU});line(g,M(-7,-25).L(-2,-25.6),1.1,0,{c:ROU});line(g,M(-6.6,-20.6).L(-2,-18),1.1,0,{c:ROU});}}
    q=M(-15.4,-9).Q(0,-4,15.6,-10).L(15.4,2).Q(0,8,-15,3);plein(g,q,1,k.c,1.7);if(!HALO)line(g,M(-14,-3).Q(0,2,15,-4),1);}
  g.restore();}
function epauleM(g,j,k,far){var S0=j[far?"sB":"sF"].S,z=k.w>1.3?1.4:1,i,q;if(!k.epaule)return;g.save();g.translate(S0[0],S0[1]);g.rotate(Math.atan2(j[far?"sB":"sF"].E[0]-S0[0],j[far?"sB":"sF"].E[1]-S0[1])*-.35);g.scale(z,z);
  if(k.epaule==="sode")for(i=2;i>=0;i--){var y=-11+i*9,w=12+i*1.8;q=M(-w,y).Q(0,y-5,w,y).L(w+1,y+10).Q(0,y+6,-w-1,y+10);plein(g,q,far?4:i%2?3:2,far?SOM:i%2?SOM:MOY,1.7);bord(g,M(-w,y+9).Q(0,y+5,w,y+9),k.c,2.4);}
  else if(k.epaule==="pics"){[[-11,-5,-25,-15],[-4,-10,-13,-27],[6,-11,3,-27]].forEach(function(p){plein(g,M(p[0]-4.6,p[1]+3).L(p[2],p[3]).L(p[0]+4.6,p[1]+2),1,OS,1.7);});q=M(-15,3).C(-16,-15,15,-16,15,2).Q(0,10,-15,3);plein(g,q,far?4:3,SOM,2);clair(g,M(-10,-4).Q(-2,-11,8,-8),1.4);}
  else if(k.epaule==="plumes"){for(i=5;i>=0;i--){var a=-1+i*.42;q=M(-4+i*1.4,-6).Q(-14*Math.cos(a)-4,8+6*Math.sin(a),-20+i*7,24-Math.abs(i-2.5)*2).Q(-6+i*3,12,4+i,-4);plein(g,q,i%2?4:3,i%2?SOM:k.c,1.5);}}
  g.restore();}
/* armes sombres */
function nodachi(g,W,q,k,c){g.save();g.translate(W[0],W[1]);g.rotate(q);var l=74*k,w=3.4*(.75+k*.25),b=M(7,-w).C(l*.34,-w-1,l*.7,-w-4*k,l,-13*k).Q(l*.97,-6*k,l*.88,-2.4*k).L(l*.74,1).L(l*.7,-1.4).L(l*.52,3).L(l*.48,.4).L(l*.3,3.8).L(7,w);plein(g,b,3,"#8f8a94",1.7);
  if(!HALO){line(g,M(9,w-.4).L(l*.3,3).L(l*.48,-.2).L(l*.53,2.2).L(l*.7,-2).L(l*.75,.2).L(l*.9,-4*k).L(l*.985,-11.4*k),2,0,{c:"#fbfaf7",j:.15});if(c)line(g,M(12,-w*.4).C(l*.34,-w*.7,l*.66,-w-1,l*.88,-8*k),1.3,0,{c:c,j:.2});}
  noir(g,M(5,-2.5).L(-20,-2.1).L(-21,2.5).L(5,2.6),1.5);if(!HALO)for(var i=0;i<4;i++)line(g,M(-1-i*5,-2).L(-4-i*5,2.2),1.5,0,{c:c||ROU,j:.1});plein(g,M(4,-8).L(8.6,-9).L(8,0).L(8.8,9).L(4,8).L(5,0),2,FER,1.5);g.restore();}
function masse(g,W,q,k){g.save();g.translate(W[0],W[1]);g.rotate(q);k=.82+k*.12;var b=M(-20,-3).L(18*k,-4).C(40*k,-8,70*k,-11,88*k,-10).Q(95*k,0,88*k,10).C(70*k,11,40*k,8,18*k,4).L(-20,3);plein(g,b,4,SOM,2.2);
  for(var i=0;i<4;i++)for(var s=-1;s<2;s++){var x=(38+i*14)*k,y=s*(5.2+i*.9);plein(g,s?M(x-3.2,y).L(x,y+s*8).L(x+3.2,y):oval(x+4,0,2.4,2.4),0,OS,1.2);}if(!HALO)for(i=0;i<4;i++)line(g,M(-16+i*6,-3).L(-13+i*6,3),1.7,0,{c:ROU,j:.1});plein(g,oval(-21,0,4,4),2,FER,1.5);g.restore();}
function griffes(g,W,q){g.save();g.translate(W[0],W[1]);g.rotate(q);for(var i=-1;i<2;i++)plein(g,M(4,i*4-1.6).Q(16,i*6-3,25,i*7+3).Q(14,i*6+1,4,i*4+1.6),0,OS,1.2);g.restore();}
/* têtes et masques, vus de profil trois quarts, regard vers la droite */
function fangs(g,x0,x1,y,n,a,c){if(HALO)return;var q=M(x0,y);for(var i=0;i<n;i++){var w=(x1-x0)/n;q.p.push([x0+w*(i+.5),y+a]);q.p.push([x0+w*(i+1),y]);}fill(g,q,0,c||OS);line(g,q,.9,1,{j:.2});}
function corne(g,x,y,ex,ey,w,b,c){var q=M(x-w,y).Q(x-w+b,(y+ey)/2,ex,ey).Q(x+w+b*1.1,(y+ey)/2+3,x+w,y+1);plein(g,q,1,c||OS,1.8);if(!HALO)for(var i=1;i<4;i++){var t=i/4.6,mx=x+(ex-x)*t*t+b*t*(1-t)*1.4,my=y+(ey-y)*t;line(g,M(mx-w*(1-t),my).L(mx+w*(1-t),my+1.4),1);}}
var TETE={
 sbire:function(g,c,k){noir(g,M(-12,17).C(-26,8,-27,-10,-14,-22).Q(-24,-22,-36,-14).Q(-24,-32,-2,-30).C(14,-30,22,-18,20,-7).L(15,-11).Q(4,-16,-2,-7).Q(-6,4,-1,18),2.4);var v=M(-3,-6).C(1,-15,12,-14,17,-9).L(18,4).L(-3,5);if(!HALO){fill(g,v,0,"#131115");}
   plein(g,M(-4,3).Q(8,-1,18.6,1.6).L(21,8).Q(17,18,8,20.6).Q(0,17,-4,3),2,FER,1.9);fangs(g,2,19,8,4,5);fangs(g,4,17.6,15.4,3,-4);if(!HALO){line(g,M(1,5.6).Q(10,3.6,19,6),1.1);line(g,M(-2,9).L(1,14),1);}clair(g,M(-18,-18).Q(-8,-27,6,-26),1.3);braise(g,5.4,-3.6,1,.25);braise(g,14.2,-3.2,.8,-.1);},
 kasa:function(g,c,k){ruban(g,c,-9,6,58,9,SOM,0,1);ruban(g,c,-8,12,44,7,SOM,2,1);noir(g,M(-10,-8).L(16,-8).L(17,6).Q(14,17,7,19).Q(-6,17,-11,6),2.2);if(!HALO){fill(g,M(-5,8).Q(6,5,17.4,7).Q(14,18,7,19.6).Q(-3,18,-5,8),1,k.c);line(g,M(-5,8).Q(6,5,17.4,7),1.6);line(g,M(-2,12).Q(6,10,15,12),1);}braise(g,12.6,-.6,1.15,.12);
   var q=M(-34,-1).Q(-16,-21,1,-34).Q(19,-22,37,-3);q.L(30,-1).L(27,3).L(21,-.6).L(14,2.6).L(5,.4).L(-4,4).L(-11,.6).L(-19,5).L(-25,.6);plein(g,q,2,"#cfc3ab",2.4);if(!HALO){[-26,-14,-3,9,20,30].forEach(function(x){line(g,M(1,-33).L(x,-1.4),1);});line(g,M(-20,-13).Q(2,-20,22,-13.6),1);line(g,M(-28,-5).Q(2,-12,31,-5.6),1);fill(g,M(-14,-15).L(-7,-20).L(-9,-10),0,"#131115");}},
 renard:function(g,c,k){ruban(g,c,-12,-14,78,12,SOM,0,1);ruban(g,c,-12,-9,60,9,SOM,1.6,1);noir(g,M(-8,12).C(-22,4,-20,-23,0,-23).C(10,-23,14,-18,14,-12).L(4,14),2.2);if(!HALO)line(g,M(-15,-19).L(-11,-6),4.4,0,{c:k.c,j:.2});
   [[-2,-14,-7,-37,7,-19],[9,-18,14,-39,17,-13]].forEach(function(e){plein(g,M(e[0],e[1]).L(e[2],e[3]).L(e[4],e[5]),0,"#fffaf0",1.9);if(!HALO)fill(g,M(e[0]+2,e[1]-3).L(e[2]+1,e[3]+8).L(e[4]-2,e[5]),0,k.c);});
   plein(g,M(-4,-12).Q(7,-21,18,-12).Q(20,-3,18,2).L(25,9).Q(22,13,16,12.4).Q(8,19,2,12).Q(-5,2,-4,-12),0,"#fffaf0",2.2);
   if(!HALO){solid(g,M(-1,-4).Q(5,-8,10,-1).Q(4,1,-1,-4));solid(g,M(19,-4.4).Q(16,-6.4,13,-1).Q(17,.4,19,-4.4));g.fillStyle="#ff4632";g.beginPath();g.arc(5.6,-2.9,1.4,0,T);g.arc(16.2,-2.9,1.1,0,T);g.fill();solid(g,oval(23.4,8.6,2,1.7));line(g,M(24,11).Q(18,13,12,9.6),1.4);[[3,-13,6,-8],[11,-15,12,-9],[1,4,7,6],[1,8,7,8.6]].forEach(function(e){line(g,M(e[0],e[1]).L(e[2],e[3]),2,0,{c:k.c,j:.2});});}},
 jingasa:function(g,c,k){noir(g,M(-20,-4).L(-10,-10).L(-2,12).L(-14,22).L(-25,15),2);if(!HALO){bord(g,M(-22,4).L(-6,1),k.c,2.4);bord(g,M(-23,11).L(-5,8),k.c,2.4);}
   plein(g,M(-6,-10).L(17,-10).L(18,4).Q(17,13,12,20).L(3,20).Q(-6,10,-6,-10),1,"#e6dcc6",2.1);if(!HALO){solid(g,oval(4.6,-2,5,4.6));solid(g,oval(14.6,-2,3,4.2));solid(g,M(10,3).L(12.4,7.6).L(8.6,7.6));line(g,M(1,11).Q(9,9.4,17,11),1.4);for(var i=0;i<5;i++)line(g,M(2.4+i*3,9).L(3+i*2.8,14.4),1.2);line(g,M(-3,-7).Q(3,-10,8,-6.6),1.6);}braise(g,5.2,-1.8,.8,.1);braise(g,14.8,-1.8,.62,0);
   plein(g,M(-28,-7).Q(-8,-20,3,-28).Q(16,-20,31,-8).Q(3,-1,-28,-7),4,SOM,2.4);if(!HALO){fill(g,oval(8,-15,4.6,4.6),0,k.c);line(g,oval(8,-15,4.6,4.6),1.3,1);clair(g,M(-20,-8.4).Q(-4,-18,2,-24.6),1.3);}plein(g,M(0,-26).L(3,-41).L(6.4,-26),1,OS,1.7);},
 tengu:function(g,c,k){[[-14,-6,-38,-22],[-13,-12,-32,-34],[-8,-18,-20,-43],[-2,-21,-6,-45]].forEach(function(e,i){plein(g,M(e[0]-3,e[1]+5).Q((e[0]+e[2])/2-4,(e[1]+e[3])/2+2,e[2],e[3]).Q((e[0]+e[2])/2+5,(e[1]+e[3])/2+3,e[0]+6,e[1]-1),i%2?4:3,i%2?SOM:k.c,1.6);});
   noir(g,M(-11,16).C(-25,4,-20,-24,1,-24).C(14,-24,19,-15,18,-6).L(15,4).Q(10,18,-11,16),2.4);plein(g,M(3,-8).Q(18,-12,24,-5).Q(38,-1,46,10).Q(30,6,20,8).Q(8,9,3,-8),2,"#3f3a3a",2.1);if(!HALO){clair(g,M(12,-6).Q(27,-5,40,5),1.6);line(g,M(18,2).Q(30,2,41,8),1.2,0,{c:"rgba(247,241,230,.4)"});}braise(g,8.6,-6.6,1.25,.3,"#ffb02e");bord(g,M(0,-14).L(14,-9.6),OS,2.4);},
 ombre:function(g,c,k){var w=Math.sin(c.age*.09)*3;noir(g,M(-12,20).C(-30,8,-26,-22,-8,-28).Q(-16,-38+w,-30,-40-w).Q(-10,-50,6,-31).C(20,-26,22,-8,19,4).Q(15,15,7,20),2.4);if(!HALO){fill(g,M(-4,-8).C(0,-20,16,-19,18,-6).Q(17,10,8,16).Q(-4,10,-4,-8),0,"#0b090d");clair(g,M(-19,-14).Q(-14,-24,0,-26),1.2,.5);}braise(g,5,-3.4,1.45,.42);braise(g,14.4,-3,1.1,-.3);},
 oni:function(g,c,k){var col=k.peau||"#a8323a";[[-12,-2,-36,8],[-14,-9,-40,-8],[-12,-16,-34,-26],[-6,-20,-20,-40],[-10,5,-28,24]].forEach(function(e){plein(g,M(e[0]-2,e[1]+7).Q((e[0]+e[2])/2,(e[1]+e[3])/2+5,e[2],e[3]).Q((e[0]+e[2])/2+3,(e[1]+e[3])/2-5,e[0]+5,e[1]-4),1,"#e9e4da",1.7);});
   corne(g,-1,-15,-7,-46,5,-7);corne(g,13,-16,22,-44,4.4,5);
   plein(g,M(-10,8).C(-20,-4,-15,-22,2,-22).C(16,-22,21,-12,20,-3).L(23,3).Q(20,8,19,12).Q(14,23,5,22).Q(-6,19,-10,8),1,col,2.4);
   if(!HALO){line(g,M(-3,-11).Q(4,-10,10,-4),3.2);line(g,M(20,-10).Q(16,-9,12.6,-4),3);solid(g,oval(4.6,-2.4,4.6,3.2,.2));solid(g,oval(16,-2.4,3,3));solid(g,M(-1,9).Q(9,5,20,8).Q(19,17,9,18).Q(1,17,-1,9));fangs(g,2,18,8,4,3.4);fill(g,M(1,14).L(3.6,2).L(6.4,15),0,OS);line(g,M(1,14).L(3.6,2).L(6.4,15),1.2);fill(g,M(14,15).L(17.6,3).L(18.6,13),0,OS);line(g,M(14,15).L(17.6,3).L(18.6,13),1.2);line(g,M(9,1).Q(13,4,17,2.6),1.6);line(g,M(-8,-3).Q(-6,4,-3,6),1.1);}
   braise(g,5,-2.4,1,.2);braise(g,16,-2.4,.8,-.2);},
 kabuto:function(g,c,k){var gd=k.grand?1.25:1;[[0,0],[-2,7],[-4,14]].forEach(function(e,i){noir(g,M(-13+e[0],-8+e[1]).L(-28+e[0]*1.6,-1+e[1]*1.1).L(-26+e[0]*1.4,8+e[1]*1.05).L(-6+e[0],3+e[1]),1.8);bord(g,M(-26+e[0]*1.5,6.4+e[1]*1.05).L(-7+e[0],1.6+e[1]),k.c,2.4);});
   plein(g,M(-7,-6).L(17,-8).L(19.4,1).Q(20,11,14,20).Q(8,24,1,19).Q(-6,10,-7,-6),2,k.or?"#d8a93a":"#5d5862",2.1);if(!HALO){fill(g,M(-4,-9).L(18,-9).L(18.6,1).Q(8,-1,-4,3),0,"#131115");line(g,M(3,4).Q(12,1,20,4),1.2);line(g,M(8,2).L(14,2).L(15,7).L(8,7.6),1.3);fangs(g,4,18,10,4,4.4);line(g,M(6,8.4).Q(-2,8,-7,15),2.6,0,{c:"#fff"});line(g,M(16,8).Q(22,9,25,15),2.4,0,{c:"#fff"});}
   braise(g,5,-3.6,1.1,.3);braise(g,14.6,-3.4,.9,-.2);
   noir(g,M(-17,-4).C(-20,-25,-6,-32,3,-32).C(15,-32,21,-21,20,-10).L(27,-6).Q(12,-13,-6,-7).L(-19,1),2.5);if(!HALO){[-10,-3,4,11].forEach(function(x){line(g,M(2,-31).Q(x*1.3,-22,x*1.35,-10),1.1,0,{c:"rgba(247,241,230,.55)"});});}
   var a=M(3,-19).C(-10,-28,-22*gd,-46*gd,-14*gd,-64*gd).C(-10,-48*gd,2,-38,8,-26),b=M(10,-19).C(24,-27,36*gd,-44*gd,29*gd,-63*gd).C(26,-47*gd,16,-38,9,-26);plein(g,a,1,k.or||k.c===ROU?ORR:OS,2);plein(g,b,1,k.or||k.c===ROU?ORR:OS,2);plein(g,oval(7.6,-20,5,5),0,k.c,1.6);},
 crane:function(g,c,k){corne(g,-6,-14,-22,-40,5,-10,"#5d5862");corne(g,12,-17,26,-42,4.6,8,"#5d5862");plein(g,M(-9,9).C(-21,0,-17,-23,1,-23).C(16,-23,20,-11,18,1).L(14,7).L(14.6,18).L(1,20).L(-1,10),1,"#f3ead7",2.4);if(!HALO){solid(g,M(-1,-7).Q(5,-10,9,-4).Q(8,4,3,3).Q(-2,1,-1,-7));solid(g,M(18,-7).Q(13,-9,11.6,-3.6).Q(13,2.4,16.6,2).Q(18.6,-1,18,-7));solid(g,M(10,3).L(12.6,8).L(8.4,8));for(var i=0;i<5;i++)line(g,M(1.6+i*2.8,10.6).L(1.8+i*2.8,18),1.2);line(g,M(-1,14).L(14.6,13.6),1.1);line(g,M(-8,-14).L(-3,-10).L(-5,-5),1.2);line(g,M(4,-21).L(6,-15),1.1);}braise(g,4.6,-2.6,.95,.2);braise(g,14.8,-2.8,.75,-.1);}
};
function mechant0(g,c,j){
  var k=c.look||{},w=k.w||1,n=j.neck;
  frame(g,c,j,function(){
    if(k.cape)cape(g,c,n,k);
    if(k.echarpe)ruban(g,c,n[0]-6,n[1]+2,64,10,k.c,3);
    if(k.fanion){var fx=n[0]-15,fy=n[1]+18;line(g,M(fx,fy).L(fx-8,fy-104),2.6,0);plein(g,M(fx-8,fy-102).L(fx-34-Math.sin(c.age*.1)*3,fy-98).L(fx-30+Math.sin(c.age*.1)*3,fy-52).L(fx-4,fy-56),1,k.c,1.8);if(!HALO){g.fillStyle="#fff";g.beginPath();g.arc(fx-19,fy-78,6,0,T);g.fill();}}
    var B=j.sB,F=j.sF;
    if(k.deux)nodachi(g,B.W,B.q-.5,.82*w,k.lueur);
    if(k.arme==="arc")arc(g,B.W,B.q,c.anim==="arc"?Math.max(0,Math.min(26,(c.t<41?c.t-8:0)*1.1)):0);
    brasM(g,B,1,k);if(k.arme==="griffes")griffes(g,B.W,B.q);gant(g,B.W,B.q);epauleM(g,j,k,1);
    jambeM(g,j.B,1,k);jambeM(g,j.F,0,k);
    if(k.corps==="robe"){var a=j.B.K,b=j.F.K,P=j.P,s=Math.sin(c.age*.08)*4,x0=Math.min(a[0],b[0])-15,x1=Math.max(a[0],b[0])+13,y=Math.max(a[1],b[1])+20,q=M(P[0]-13,P[1]-8).Q(x0-2,P[1]+20,x0-7+s,y);dents(q,x1+5+s*.6,y-3,6,-13);q.Q(x1,P[1]+18,P[0]+14,P[1]-8);noir(g,q,2.2);clair(g,M(P[0]-5,P[1]+4).Q(x0+9,P[1]+26,x0+8,y-14),1.2,.4);clair(g,M(P[0]+7,P[1]+4).Q(x1-9,P[1]+24,x1-7,y-16),1.2,.4);}
    busteM(g,c,j,k);if(k.jupe)jupe(g,c,j,k);
    g.save();g.translate(n[0],n[1]);g.rotate(j.lean*.7);var co=cap([0,5],w>1.3?17:13,[2,-10],w>1.3?16:12);noir(g,co,2);if(k.echarpe||k.corps==="robe")plein(g,M(-13,4).Q(0,10,14,3).L(12,-7).Q(0,-2,-11,-6),k.corps==="robe"?4:1,k.corps==="robe"?SOM:k.c,1.8);g.restore();
    g.save();g.translate(j.head[0],j.head[1]);g.rotate(j.tilt);var hz=k.th||1;g.scale(hz,hz);(TETE[k.tete]||TETE.sbire)(g,c,k);g.restore();
    if(k.arme==="lance")lance(g,F.W,F.q);else if(k.arme==="masse")masse(g,F.W,F.q,w);else if(k.arme==="griffes")griffes(g,F.W,F.q);else if(k.arme!=="arc")nodachi(g,F.W,F.q,k.arme==="long"?1.08*w:.92*w,k.lueur);
    brasM(g,F,0,k);epauleM(g,j,k,0);gant(g,F.W,F.q);
  });
}
