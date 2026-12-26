/* Personnages du jeu Ninja, dessinés au crayon.
   Même squelette animé, mais chaque trait est tracé « à la main » : léger tremblé, reprises, hachures. */
var Persos=(function(){
"use strict";
var D=Math.PI/180,L={thigh:46,shin:45,torso:54,up:29,fore:27};
/*CORE*/
/* ---------- la boîte à crayons ---------- */
var PAPER="#fbfaf7",INK="#17171a",SID=0,BOIL=0,HALO=false,PAT=null;
function h(a,b){var x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x);}
function vn(s,x){var i=Math.floor(x),f=x-i;f=f*f*(3-2*f);return h(s,i)*(1-f)+h(s,i+1)*f-.5;}
function tile(n,fn){var c=document.createElement("canvas");c.width=c.height=n;fn(c.getContext("2d"),n);return c;}
function hatchTile(seed,list,base){return tile(256,function(g,n){var k=seed*1000;if(base){g.fillStyle="rgba(24,24,28,"+base+")";g.fillRect(0,0,n,n);}
  list.forEach(function(q){for(var i=0;i<q[0];i++){k++;var x=h(k,1)*n,y=h(k,2)*n,l=q[2]*(.6+h(k,3)*.8),a=(q[1]+(h(k,4)-.5)*13)*D,dx=Math.cos(a)*l/2,dy=Math.sin(a)*l/2,b=(h(k,5)-.5)*7;g.strokeStyle="rgba(24,24,28,"+q[4]*(.6+h(k,6)*.6)+")";g.lineWidth=q[3]*(.7+h(k,7)*.6);g.lineCap="round";
    for(var u=-1;u<2;u++)for(var v=-1;v<2;v++){g.beginPath();g.moveTo(x-dx+u*n,y-dy+v*n);g.quadraticCurveTo(x+b+u*n,y+b+v*n,x+dx+u*n,y+dy+v*n);g.stroke();}}});});}
function init(g){ // hachures : 1 léger, 2 moyen, 3 croisé, 4 presque noir ; 0 = mine du crayon
  PAT=[[],[],[],[],[]];
  for(var v=0;v<3;v++){
    PAT[0].push(tile(128,function(c,n){c.fillStyle=INK;c.fillRect(0,0,n,n);c.globalCompositeOperation="destination-out";for(var i=0;i<1500;i++){c.fillStyle="rgba(0,0,0,"+(.25+h(i,v)*.55)+")";c.fillRect(h(i,9+v)*n,h(i,19+v)*n,1+h(i,29)*1.3,1+h(i,39)*1.3);}}));
    PAT[1].push(hatchTile(11+v,[[120,-52,86,1.7,.46]]));PAT[2].push(hatchTile(21+v,[[235,-52,90,2,.52]],.05));
    PAT[3].push(hatchTile(31+v,[[250,-52,90,2.3,.6],[170,24,76,2,.5]],.2));PAT[4].push(hatchTile(41+v,[[260,-50,90,3,.72],[120,20,70,2.6,.6]],.66));}
  var m=new DOMMatrix().scale(.38);PAT=PAT.map(function(l){return l.map(function(c){var p=g.createPattern(c,"repeat");p.setTransform(m);return p;});});
}
function pat(n){return PAT[n][0];}
/* réglages de vitesse : cad = une image redessinée sur cad, leger = trait simple */
var REG={cad:2,leger:0},TOI=[],TIC=0;
function Pth(x,y){this.p=[[x,y]];}
Pth.prototype={
 L:function(x,y){var a=this.p[this.p.length-1],n=Math.max(1,Math.round(Math.hypot(x-a[0],y-a[1])/7));for(var i=1;i<=n;i++)this.p.push([a[0]+(x-a[0])*i/n,a[1]+(y-a[1])*i/n]);return this;},
 Q:function(u,v,x,y){return this.C(this.e(0)+(u-this.e(0))*2/3,this.e(1)+(v-this.e(1))*2/3,x+(u-x)*2/3,y+(v-y)*2/3,x,y);},
 C:function(a,b,c,d,x,y){var o=this.p[this.p.length-1],n=Math.max(3,Math.min(12,Math.round((Math.hypot(a-o[0],b-o[1])+Math.hypot(c-a,d-b)+Math.hypot(x-c,y-d))/7)));for(var i=1;i<=n;i++){var t=i/n,s=1-t;this.p.push([s*s*s*o[0]+3*s*s*t*a+3*s*t*t*c+t*t*t*x,s*s*s*o[1]+3*s*s*t*b+3*s*t*t*d+t*t*t*y]);}return this;},
 e:function(k){return this.p[this.p.length-1][k];}
};
function M(x,y){return new Pth(x,y);}
function oval(x,y,rx,ry,r){var p=[],n=Math.max(8,Math.round((rx+ry)*.9)),c=Math.cos(r||0),s=Math.sin(r||0);n=Math.min(n,22);for(var i=0;i<n;i++){var a=i/n*T-1.9,u=Math.cos(a)*rx,v=Math.sin(a)*ry;p.push([x+u*c-v*s,y+u*s+v*c]);}return p;}
function pts(q){return q.p||q;}
function trace(g,p,close){g.beginPath();g.moveTo(p[0][0],p[0][1]);for(var i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);if(close)g.closePath();}
/* un trait de crayon : passage principal, appui plus fort au milieu, reprise plus légère à côté */
function line(g,q,w,closed,o){
  var p=pts(q);SID++;if(HALO){g.moveTo(p[0][0],p[0][1]);for(var ih=1;ih<p.length;ih++)g.lineTo(p[ih][0],p[ih][1]);if(closed)g.closePath();return;} // tous les contours forment un seul tracé, passé en blanc d'un coup
  o=o||{};if(SK&&o.c)o={c:peauT(o.c),j:o.j,a:o.a};if(REG.leger){var sl=SID*7.31+(BOIL%4)*91.7,jl=o.j==null?.62:o.j,nl=p.length,ml=closed?nl+1:nl;g.beginPath();for(var il=0;il<ml;il++){var cl=p[il%nl],xl=cl[0]+jl*2*vn(sl,il*.62),yl=cl[1]+jl*2*vn(sl+40,il*.62);if(il)g.lineTo(xl,yl);else g.moveTo(xl,yl);}g.strokeStyle=o.c||"#242428";g.lineJoin=g.lineCap="round";g.lineWidth=w*1.02;var ag=g.globalAlpha;g.globalAlpha=ag*(o.a||1);g.stroke();g.globalAlpha=ag;return;}var s=SID*7.31+(BOIL%4)*91.7,J=o.j==null?.62:o.j,n=p.length,m=closed?n+2:n;g.strokeStyle=o.c||pat(0);g.lineJoin=g.lineCap="round";
  var al=g.globalAlpha;
  for(var k=0;k<3;k++){if(k===2&&w<1.2)break;var a=k===1?Math.floor(m*(.12+h(s,50)*.3)):0,b=k===1?Math.ceil(m*(.6+h(s,51)*.35)):m,am=k===2?J*2:J;if(b-a<2)continue;
    g.beginPath();for(var i=a;i<b;i++){var c=p[i%n],x=c[0]+am*2*vn(s+k*13*(k===2),i*.62),y=c[1]+am*2*vn(s+40+k*13*(k===2),i*.62);if(closed&&i>=n){x+=.9;y-=.7;}if(i===a)g.moveTo(x,y);else g.lineTo(x,y);}
    g.lineWidth=k===0?w*.82:k===1?w*1.12:w*.42;g.globalAlpha=al*(k===2?.5:.95)*(o.a||1);g.stroke();}
  g.globalAlpha=al;
}
function fill(g,q,lv,c){if(HALO)return;var p=pts(q);if(SK){if(c!==0){var cs=peauF(g,p,!c&&lv>3&&SK.r?"#6e6e6e":c);trace(g,p,1);g.fillStyle=cs;g.fill();if(SK.m)peauD(g,p,c);}if(lv){var as=g.globalAlpha;trace(g,p,1);g.globalAlpha=as*(SK.r?lv>3?.05:.24:.8);g.fillStyle=pat(lv);g.fill();g.globalAlpha=as;}return;}trace(g,p,1);if(c!==0){g.fillStyle=c||PAPER;g.fill();}if(lv){g.fillStyle=pat(lv);g.fill();}}
function shape(g,q,w,lv,o){fill(g,q,lv);line(g,q,w,1,o);}
function shade(g,q,sub,lv){if(HALO)return;g.save();trace(g,pts(q),1);g.clip();trace(g,pts(sub),1);if(SK&&SK.r)g.globalAlpha*=.3;g.fillStyle=pat(lv);g.fill();g.restore();}
function solid(g,q){if(HALO)return;trace(g,pts(q),1);g.fillStyle=INK;g.fill();}
function cap(a,wa,b,wb,bu){var dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,nx=-uy,ny=ux,m=bu||0,t=Math.atan2(uy,ux),q=M(a[0]+nx*wa/2,a[1]+ny*wa/2),i,z;
  q.C(a[0]+ux*l*.33+nx*(wa/2+m),a[1]+uy*l*.33+ny*(wa/2+m),a[0]+ux*l*.66+nx*(wb/2+m),a[1]+uy*l*.66+ny*(wb/2+m),b[0]+nx*wb/2,b[1]+ny*wb/2);
  for(i=1;i<5;i++){z=t+Math.PI/2-i*Math.PI/5;q.p.push([b[0]+Math.cos(z)*wb/2,b[1]+Math.sin(z)*wb/2]);}q.p.push([b[0]-nx*wb/2,b[1]-ny*wb/2]);
  q.C(a[0]+ux*l*.66-nx*(wb/2+m*.6),a[1]+uy*l*.66-ny*(wb/2+m*.6),a[0]+ux*l*.33-nx*(wa/2+m*.6),a[1]+uy*l*.33-ny*(wa/2+m*.6),a[0]-nx*wa/2,a[1]-ny*wa/2);
  for(i=1;i<5;i++){z=t-Math.PI/2-i*Math.PI/5;q.p.push([a[0]+Math.cos(z)*wa/2,a[1]+Math.sin(z)*wa/2]);}return q;}
/* membre : contours, puis papier, puis hachures du côté de l'ombre */
function limb(g,seg,w,base,sh){var i,s,c=[];for(i=0;i<seg.length;i++)c.push(cap.apply(null,seg[i]));for(i=0;i<c.length;i++)line(g,c[i],w*1.7,1);if(HALO)return;
  for(i=0;i<c.length;i++)fill(g,c[i],base,LC||undefined);if(SK&&SK.os&&seg.length)for(i=seg.length===3?1:0;i<seg.length;i++)os(g,seg[i][0],seg[i][2],seg.length===3?4.4:5.6);
  if(sh)for(i=0;i<c.length;i++){s=seg[i];var dx=s[2][0]-s[0][0],dy=s[2][1]-s[0][1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;if(nx*.5+ny*.86<0){nx=-nx;ny=-ny;}var W=Math.max(s[1],s[3])+6,o=.06*W;
    shade(g,c[i],[[s[0][0]+nx*o-dx*.3,s[0][1]+ny*o-dy*.3],[s[2][0]+nx*o+dx*.3,s[2][1]+ny*o+dy*.3],[s[2][0]+nx*W+dx*.3,s[2][1]+ny*W+dy*.3],[s[0][0]+nx*W-dx*.3,s[0][1]+ny*W-dy*.3]],sh);}
}
function mix(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}

/* ---------- ninja, d'après le dessin ---------- */
function bareFoot(g,A0,f,far){g.save();g.translate(A0[0],A0[1]);g.rotate(f);
  var q=M(-4.6,-7).Q(-5,-1,-7.6,3).Q(-8,7.4,-4,7.4).L(5,6.6).L(15.5,7.6).Q(19.6,7.2,18.4,4).Q(17,1.6,13,.6).Q(7,-1.6,5,-7);line(g,q,2,1);fill(g,q,far?2:0,PC?PC.p:undefined);if(!HALO){shade(g,q,[[-9,3],[20,3.6],[20,9],[-9,9]],1);line(g,M(12.6,3.6).Q(13.6,5,13.2,7),.9);line(g,M(15.4,3.4).Q(16.4,5,16,7),.9);line(g,M(9.6,2.6).Q(10.6,4.6,10.2,6.8),.8);line(g,M(-1,-1).Q(.6,.6,-.4,2.4),.8);}g.restore();}
function nLeg(g,q,far){ // pantalon très ample, serré à la cheville, pieds nus
  bareFoot(g,q.A,q.f,far);var m=mix(q.K,q.A,.82);LC=PC&&PC.h;
  limb(g,[[q.H,26,q.K,31,3.4],[q.K,31,m,17,5]],2.1,far?3:1,far?3:2);LC=null;if(HALO)return;
  var dx=q.K[0]-q.H[0],dy=q.K[1]-q.H[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,a=mix(q.H,q.K,.25),b=mix(q.H,q.K,.95),e=mix(q.K,q.A,.3),f=mix(q.K,q.A,.72);
  line(g,M(a[0]+nx*5,a[1]+ny*5).Q((a[0]+b[0])/2+nx*10,(a[1]+b[1])/2+ny*10,b[0]+nx*3,b[1]+ny*3),1.3);
  line(g,M(a[0]-nx*4,a[1]-ny*4).Q((a[0]+b[0])/2-nx*7,(a[1]+b[1])/2-ny*7,b[0]-nx*6,b[1]-ny*6),1);
  var ex=q.A[0]-q.K[0],ey=q.A[1]-q.K[1],el=Math.hypot(ex,ey),mx=-ey/el,my=ex/el;
  line(g,M(e[0]+mx*7,e[1]+my*7).Q(e[0]+ex*.2+mx*9,e[1]+ey*.2+my*9,f[0]+mx*3,f[1]+my*3),1.1);line(g,M(e[0]-mx*3,e[1]-my*3).Q(e[0]+ex*.2-mx*2,e[1]+ey*.2-my*2,f[0]-mx*2,f[1]-my*2),1);
  line(g,M(m[0]+mx*8.6,m[1]+my*8.6).Q(m[0]+ex*.07,m[1]+ey*.07,m[0]-mx*8.6,m[1]-my*8.6),1.6);
}
var EL=0;
function katana(g,W,q){g.save();g.translate(W[0],W[1]);g.rotate(q);
  var b=M(7,-2.3).C(30,-1.6,58,-4.2,84,-12.6).Q(81.5,-6.8,76.5,-4.6).C(54,2,30,3.6,7,2.6);line(g,b,1.5,1,{j:.3});fill(g,b,0,ELE[EL]);
  if(!HALO){g.save();trace(g,b.p,1);g.clip();g.fillStyle="rgba(23,23,26,.8)";trace(g,M(7,-2.5).C(30,-1.8,58,-4.4,84,-13).L(80,-9.4).C(56,-2.6,30,-.2,7,-.7).p,1);g.fill();g.restore();
    var y=M(10,1.2);for(var i=1;i<9;i++)y.Q(10+i*7.6-3.8,1.1-i*i*.075+(i%2?1.2:-.9),10+i*7.6,1.1-i*i*.078);line(g,y,.7,0,{j:.15,a:.7});}
  var a=M(4.5,-2.6).Q(-9,-1.6,-23,1.2).L(-22.4,5.6).Q(-9,3.2,4.5,2.9);line(g,a,1.5,1,{j:.3});fill(g,a,4);
  if(!HALO)for(var k=0;k<5;k++){var x=1.4-k*4.9,v=.3+k*k*.17;g.fillStyle=PAPER;trace(g,[[x-1.9,v],[x,v-1.7],[x+1.9,v],[x,v+1.7]],1);g.fill();}
  shape(g,oval(-23.4,3.5,2,2.9,-.2),1.3,4,{j:.2});shape(g,oval(5.8,.1,1.9,6.3),1.5,2,{j:.2});
  if(!HALO)line(g,M(8.2,-2.4).L(8.4,2.6),1.6,0,{j:.1});g.restore();}
function saya(g,x,y,q){g.save();g.translate(x,y);g.rotate(q);var b=M(0,-3.2).C(24,-2.6,48,-4.4,70,-10).L(71.4,-5.4).C(50,1,26,3.8,0,3.4);line(g,b,1.7,1);fill(g,b,4);
  var a=M(-2,-2.7).Q(-14,-1.8,-25,.6).L(-24.4,5).Q(-12,3,-2,3);line(g,a,1.5,1,{j:.3});fill(g,a,4);if(!HALO)for(var k=0;k<5;k++){var u=-5-k*4.4,v=.3+k*k*.12;g.fillStyle=PAPER;trace(g,[[u-1.8,v],[u,v-1.6],[u+1.8,v],[u,v+1.6]],1);g.fill();}
  shape(g,oval(-.8,.1,1.9,6.2),1.5,1,{j:.2});g.restore();}
function fist(g,W,a,far){g.save();g.translate(W[0],W[1]);g.rotate(a);var q=M(-6.4,-4.6).Q(0,-7.4,5.6,-5).Q(8,0,5.6,5.2).Q(0,7,-5.4,5.2).Q(-7.6,0,-6.4,-4.6);line(g,q,1.9,1);fill(g,q,far?1:0,PC?(PC.g?PC.g[0]:PC.p):undefined);if(PC&&PC.gi===3)[-3.6,0,3.6].forEach(function(u){var v=M(5,u-1.4).L(17,u*1.5).L(5,u+1.4);line(g,v,1.2,1,{j:.1});fill(g,v,0,"#eef2f6");});if(!HALO){line(g,M(6,-2.4).Q(2.4,-3.2,.4,-1.8),1);line(g,M(6.8,.4).Q(3,0,.8,.8),1);line(g,M(6,3).Q(3,2.6,1.2,3.4),1);}g.restore();}
function nArm(g,q,far){ // épaule et biceps nus, brassard quadrillé
  LC=PC&&(PC.k||PC.p);limb(g,[[q.S,17,mix(q.S,q.E,.45),15.5,1.6],[mix(q.S,q.E,.3),15,q.E,11.5,1.8],[q.E,11.5,mix(q.E,q.W,.4),12]],2.1,far?1:0,far?2:1);LC=null;
  var a=mix(q.E,q.W,.2),b=mix(q.E,q.W,.84),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,ux=dx/l,uy=dy/l;
  var c=M(a[0]+nx*7,a[1]+ny*7).Q(a[0]+dx*.4+nx*9.4,a[1]+dy*.4+ny*9.4,b[0]+nx*5,b[1]+ny*5).L(b[0]-nx*5,b[1]-ny*5).Q(a[0]+dx*.4-nx*9,a[1]+dy*.4-ny*9,a[0]-nx*7,a[1]-ny*7);line(g,c,2,1);fill(g,c,far?2:1,PC?(PC.g?PC.g[0]:PC.a?PC.a[0]:"#efe2c8"):undefined);
  if(HALO)return;for(var i=0;i<4;i++){var u=mix(a,b,i/4),v=mix(a,b,(i+1.2)/4.2);line(g,M(u[0]+nx*7,u[1]+ny*7).L(v[0]-nx*6,v[1]-ny*6),.95);line(g,M(u[0]-nx*7,u[1]-ny*7).L(v[0]+nx*6,v[1]+ny*6),.95);}
  var sx=q.E[0]-q.S[0],sy=q.E[1]-q.S[1],sl=Math.hypot(sx,sy),mx=-sy/sl,my=sx/sl;
  line(g,M(q.S[0]+sx*.5+mx*7,q.S[1]+sy*.5+my*7).Q(q.S[0]+sx*.36,q.S[1]+sy*.36,q.S[0]+sx*.42-mx*5,q.S[1]+sy*.42-my*5),1.2);
  line(g,M(q.S[0]+sx*.6-mx*2,q.S[1]+sy*.6-my*2).Q(q.S[0]+sx*.8-mx*4,q.S[1]+sy*.8-my*4,q.S[0]+sx*.95-mx*2,q.S[1]+sy*.95-my*2),1);
}
function drawScarf(g,c){if(!c.scarf)return;if(SK&&(SK.cape||SK.queue)){traine(g,c);return;}for(var s=1;s>=0;s--){var q=c.scarf[s],u=[],d=[],i;for(i=0;i<9;i++){var a=q[Math.max(0,i-1)],b=q[Math.min(8,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,w=1.6+i*.34;u.push([q[i][0]-dy/l*w,q[i][1]+dx/l*w]);d.unshift([q[i][0]+dy/l*w,q[i][1]-dx/l*w]);}var z=u.concat(d);line(g,z,1.8,1);fill(g,z,1,(c.coul||COUL[c.perso||0])[s]);}}
/* tenues : pantalon, ceinture, peau, capuche */
var PAL=[{h:"#6f87b8",c:"#d65560",p:"#f6dcc0",t:"#9db1d6"},{h:"#e6a052",c:"#4f8ed0",p:"#f3d2ae",t:"#fff"},{k:"#8258bd",h:"#a583d6",c:"#e58bb6",p:"#fbe3cf",t:"#fff"},{h:"#86aa6c",c:"#d9a248",p:"#eecaa4",t:"#fff"},{k:"#2d3444",h:"#3c465c",c:"#22b3ab",p:"#f6dcc6",t:"#fff"},{k:"#2b3570",h:"#3c4a94",c:"#ffc928",p:"#f3cfa6",t:"#fff"}],ARMU=[null,["#b9834f","#7a4a24"],["#aab2bd","#4d5866"],["#d8505a","#ffcf5a"],["#ecc25a","#b8322f"]],ELE=["#fff","#ffb98a","#a8e2ff","#fff09a"],LC=null,PC=null;
/* tenues, casques, gants achetés au village */
var TEN=[null,{k:"#30344c",h:"#262a40",c:"#d0293a",t:"#30344c",m:0},{k:"#c2283a",h:"#7a1620",c:"#f0c04a",t:"#c2283a",m:"or",mc:"#f6cf6a"},{k:"#f2a9c0",h:"#c86a8e",c:"#fff2f6",t:"#f2a9c0",m:"fleurs",mc:"#fff"},{k:"#f0a030",h:"#4a3626",c:"#fff3d8",t:"#f0a030",m:"tigre",mc:"#2a1c14"},{k:"#38a874",h:"#1f6a4c",c:"#e9d27a",t:"#38a874",m:"vagues",mc:"#c8f0d8"},{k:"#3a86dc",h:"#1f4f92",c:"#fff",t:"#3a86dc",m:"vagues",mc:"#eaf6ff"},{k:"#f8f1e0",h:"#d8a83c",c:"#b3202e",t:"#f8f1e0",m:"or",mc:"#d8a83c"}],GANT=[null,["#9a6238","#5a3820"],["#b4bcc8","#4d5866"],["#f0a030","#2a1c14"]];
function motifT(g,q,t){if(HALO||!t.m)return;var i,j;g.save();trace(g,pts(q),1);g.clip();g.fillStyle=g.strokeStyle=t.mc;if(t.m==="fleurs")for(i=0;i<14;i++){var x=-18+h(i,3)*38,y=-56+h(i,7)*58;for(j=0;j<5;j++){g.beginPath();g.arc(x+Math.cos(j*T/5)*2.8,y+Math.sin(j*T/5)*2.8,1.7,0,T);g.fill();}}if(t.m==="tigre"){for(i=0;i<8;i++){var s=i%2?1:-1,y1=-52+i*7;g.beginPath();g.moveTo(s*20,y1-3);g.quadraticCurveTo(s*8,y1+1,s*3,y1+5);g.quadraticCurveTo(s*9,y1+4,s*20,y1+3);g.fill();}}if(t.m==="vagues"){g.lineWidth=1.5;for(j=0;j<8;j++)for(i=-3;i<4;i++){g.beginPath();g.arc(i*9+(j%2)*4.5,-50+j*8,4.4,Math.PI,0);g.stroke();}}if(t.m==="or"){g.lineWidth=2.2;for(i=0;i<3;i++){g.beginPath();g.moveTo(-22,-14+i*6);g.quadraticCurveTo(0,-8+i*6,22,-14+i*6);g.stroke();}g.beginPath();g.arc(-8,-36,4.4,0,T);g.stroke();g.beginPath();g.arc(12,-36,4.4,0,T);g.stroke();}g.restore();}
var COUL=[["#d0293a","#8e1a28"],["#2f6fb0","#1c4470"],["#8a58c4","#4a2b70"],["#c98a2c","#7d5414"],["#22b3ab","#0f5f66"],["#ffc928","#b07a00"]];
/* traînée de sabre : traits de vitesse */
/* poudres de l'artificier : la couleur de la traînée des coups */
var TRA=[null,["#ffd6e4","#ff8ab4"],["#fff2b0","#ffb02c","#ff5a2c"],["#e8f8ff","#7fd0ff","#4a8af0"],["#ffe88a","#ffc21c"],["#ff6a6a","#ffc24a","#8ae06a","#5ac0ff","#b48aff"],["#d8b0ff","#7a3ad0"]];
function trails(g,c){var w0=c.kind==="ninja"?(c.ar==null?DEF[c.perso||0]:c.ar):0;if(c.dos||ARMES[w0].c===2||c.civil)return;var f=c.anim==="salto"?.55:1;for(var s=0;s<(ARMES[w0].paire?2:1);s++){var q=c.trail[s],n=q.length,i,k,v=0;if(n<5)continue;for(i=0;i<4;i++)v=Math.max(v,Math.hypot(q[i][0]-q[i+1][0],q[i][1]-q[i+1][1]));if(v<16)continue;
  var al=Math.min(1,(v-16)/18)*f,e=[];for(k=0;k<6;k++){var r=k/5*.92,o=null;for(i=0;i<n;i++){var x=q[i][0]+(q[i][2]-q[i][0])*r,y=q[i][1]+(q[i][3]-q[i][1])*r;if(!o)o=M(x,y);else{var a=q[Math.max(0,i-2)],b=q[i-1],d=q[Math.min(n-1,i+1)],R=function(m){return m[0]+(m[2]-m[0])*r;},S1=function(m){return m[1]+(m[3]-m[1])*r;};o.C(R(b)+(x-R(a))/6,S1(b)+(y-S1(a))/6,x-(R(d)-R(b))/6,y-(S1(d)-S1(b))/6,x,y);}}e.push(o.p);}
  g.save();g.globalAlpha*=al*.8;var z=Math.floor(e[0].length*.55);trace(g,e[0].slice(0,z).concat(e[5].slice(0,z).reverse()),1);if(c.tra&&TRA[c.tra]){var tg=TRA[c.tra];if(tg.length>1){var p0=e[0][0],p1=e[0][Math.max(0,z-1)],lg=g.createLinearGradient(p0[0],p0[1],p1[0],p1[1]);tg.forEach(function(k9,i9){lg.addColorStop(i9/(tg.length-1),k9);});g.fillStyle=lg;}else g.fillStyle=tg[0];}else g.fillStyle=PAPER;g.fill();g.globalAlpha/=.8;
  for(k=0;k<6;k++){var p=e[k];line(g,p.slice(0,Math.max(3,Math.floor(p.length*(1-k*.11-h(k,s+c.t%5)*.16)))),k?1.1:2.2);}g.restore();}}
function frame(g,c,j,f){g.save();g.translate(c.x,c.y);var z=c.sz||1;g.scale(c.dir*z,z*(c.flip||1));if(j.rot){g.translate(j.rot[1],j.rot[2]);g.rotate(j.rot[0]);g.translate(-j.rot[1],-j.rot[2]);}f();g.restore();}
function begin(g,c){if(!PAT)init(g);BOIL=Math.floor(c.age/11);}
function twice(g,z,f){g.beginPath();HALO=true;SID=0;f();HALO=false;g.strokeStyle=PAPER;g.lineJoin=g.lineCap="round";g.lineWidth=8.4*Math.max(.8,z);g.stroke();SID=0;f();}
/* chaque personnage est dessiné dans sa propre toile, liseré blanc compris, puis simplement recopié : bien plus rapide sur iPad */
function toile(c,W,H){var i,b=null;for(i=0;i<TOI.length;i++)if(TOI[i].c===c){b=TOI[i];break;}if(!b){for(i=0;i<TOI.length;i++)if(TOI[i].vu<TIC-3){b=TOI[i];break;}if(!b){b={a:document.createElement("canvas")};TOI.push(b);}b.c=c;b.age=-99;}
  if(b.a.width<W||b.a.height<H||b.a.width>W*1.6){b.a.width=W;b.a.height=H;b.age=-99;}return b;}
function vite(corps){return function(g,c){begin(g,c);var j=joints(c),k=Math.min(2.2,Math.max(.4,g.getTransform().a)),z=c.sz||1,L0=(c.look&&c.look.arme==="lance"?205:186)*Math.max(1,z*.96),Y0=(c.flip<0?70:318)*Math.max(1,z*.97),Y1=(c.flip<0?318:46)*Math.max(1,z*.97),W=Math.ceil(L0*2*k),H=Math.ceil((Y0+Y1)*k),b=toile(c,W,H);
  trails(g,c);b.vu=TIC;
  if(b.age<0||c.age-b.age>=REG.cad||c.age<b.age||b.anim!==c.anim||b.dir!==c.dir||b.flip!==c.flip||b.k!==k){b.age=c.age;b.anim=c.anim;b.dir=c.dir;b.flip=c.flip;b.k=k;
    var q=b.a.getContext("2d"),X=c.x,Y=c.y;q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.globalCompositeOperation="source-over";q.clearRect(0,0,b.a.width,b.a.height);q.setTransform(k,0,0,k,(L0-X)*k,(Y0-Y)*k);twice(q,z,function(){corps(q,c,j);});}
  g.drawImage(b.a,c.x-L0,c.y-Y0,b.a.width/k,b.a.height/k);};}
/* armes des trois autres samouraïs */
function baton(g,W,q){g.save();g.translate(W[0],W[1]);g.rotate(q);plein(g,M(-66,-2.7).L(98,-2.7).L(98,2.7).L(-66,2.7),1,"#c79a5f",1.8);[[-66,-52],[84,98]].forEach(function(e){plein(g,M(e[0],-3.8).L(e[1],-3.8).L(e[1],3.8).L(e[0],3.8),2,EL?ELE[EL]:"#d9d6d2",1.6);});if(!HALO)for(var i=0;i<4;i++)line(g,M(-9+i*5,-2.6).L(-5+i*5,2.6),1.7,0,{c:"#2f6fb0",j:.1});g.restore();}
function etoileM(g,W,q,x){g.save();g.translate(W[0],W[1]);g.rotate(q);g.translate(x||11,-2);var p=[];for(var i=0;i<8;i++){var a=i*T/8+.2,z=i%2?3.8:12;p.push([Math.cos(a)*z,Math.sin(a)*z]);}plein(g,p,1,EL?ELE[EL]:"#eceaf0",1.6);if(!HALO){g.fillStyle=INK;g.beginPath();g.arc(0,0,1.8,0,T);g.fill();}g.restore();}
function marteau(g,W,q){g.save();g.translate(W[0],W[1]);g.rotate(q);plein(g,M(-24,-3).L(66,-3).L(66,3).L(-24,3),1,"#a5793f",1.8);if(!HALO)for(var i=0;i<4;i++)line(g,M(-10+i*5,-2.8).L(-6+i*5,2.8),1.8,0,{c:"#c98a2c",j:.1});
  plein(g,M(58,-27).L(92,-27).Q(95,0,92,27).L(58,27).Q(55,0,58,-27),2,EL?ELE[EL]:"#c8c4c4",2.4);[[-27,-18],[18,27]].forEach(function(e){plein(g,M(56,e[0]).L(94,e[0]).L(94,e[1]).L(56,e[1]),4,"#77717c",1.6);});if(!HALO){line(g,M(62,-12).L(66,12),1.1);line(g,M(84,-13).L(82,11),1.1);}g.restore();}
/*ARMES*/
function ninja0(g,c,j){
  if(c.sk&&SKINS[c.sk]&&!c.civil){SK=SKINS[c.sk];SKT=c.age;if(SK.pl){c=Object.create(c);c.arm=SK.arm;c.gan=SK.gan;c.cas=0;c.ten=0;c.hat=0;}}else SK=null;
  var back=c.anim==="bond"||c.anim==="accroupi",p=c.perso||0,w=c.ar==null?DEF[p]:c.ar,nu=c.civil,pl=c.pal||PAL[p],tn=TEN[c.ten||0];if(tn)pl={k:tn.k,h:tn.h,c:tn.c,p:pl.p,t:tn.t,te:tn};PC={k:pl.k,h:pl.h,c:pl.c,p:pl.p,t:pl.t,a:ARMU[c.arm||0],n:c.arm||0,te:pl.te,g:GANT[c.gan||0],gi:c.gan||0,cq:(c.cas>2&&c.cas!==4&&c.cas!==7)||!c.cas&&c.arm>2};EL=c.el||0;if(SK){PC.te=null;if(SK.pl){PC.k=SK.pl.k;PC.h=SK.pl.h;PC.c=SK.pl.c;PC.p=SK.pl.p;PC.t=SK.pl.t;PC.a=SK.a||null;if(SK.gc)PC.g=SK.gc;PC.cq=1;}}
  if(!nu)drawScarf(g,c);frame(g,c,j,function(){
    var fc=c.anim==="bond",dos=c.dos||nu,ka=c.arm?{epaule:c.arm===1?"pics0":"sode",c:PC.a[1]}:null;
    if(SK&&SK.ailes){g.save();g.translate(j.P[0],j.P[1]);g.rotate(j.lean);g.translate(-8,-42);aile(g,-1,Math.sin(c.age*.12)*9);g.restore();}
    if(dos&&!nu){g.save();g.translate(j.P[0],j.P[1]);g.rotate(j.lean);armeDos(g,w);g.restore();}
    if(p===5&&!nu){g.save();g.translate(j.P[0],j.P[1]);g.rotate(j.lean);anneauP(g,c.age);g.restore();}
    if(back&&!dos)armeH(g,c,j.sF);
    if(!dos&&ARMES[w].paire&&w!==2&&w!==11&&w!==27)arme1(g,w,j.sB.W,j.sB.q);nArm(g,j.sB,fc?0:1);if((w===2||w===11||w===27)&&!dos)arme1(g,w,j.sB.W,j.sB.q);fist(g,j.sB.W,j.sB.q,fc?0:1);if(ka)epauleH(g,j.sB,1);
    if(fc){nArm(g,j.sF,0);fist(g,j.sF.W,j.sF.q,0);}
    nLeg(g,j.B,fc?0:1);nLeg(g,j.F,0);nBody(g,c,j);if(SK&&SK.os){g.save();g.translate(j.P[0],j.P[1]);g.rotate(j.lean);cotes(g,3,-46,14,4);g.restore();}if(p===4&&!c.arm&&!(SK&&SK.pl))colLoup(g,j);if(SK&&SK.tete){g.save();g.translate(j.head[0],j.head[1]);g.rotate(j.tilt);teteSkin(g,SK.tete,c.age);g.restore();}else (p?TETEH[p]:nHead)(g,c,j);if(c.cas){g.save();g.translate(j.head[0],j.head[1]);g.rotate(j.tilt);casque(g,c.cas);g.restore();}else if(c.arm>=3)casqueH(g,j,c.arm);if(c.hat){g.save();g.translate(j.head[0],j.head[1]);g.rotate(j.tilt);var ch=M(-34,-6).Q(-14,-26,2,-40).Q(18,-26,38,-8).Q(4,-16,-34,-6);line(g,ch,2.4,1);fill(g,ch,1,"#e2bb6b");if(!HALO)for(var ci=-3;ci<4;ci++)line(g,M(2,-39).L(2+ci*9,-13+Math.abs(ci)*1.6),1,0,{c:"rgba(110,74,20,.7)",j:.3});g.restore();}
    if(!back&&!dos&&(ARMES[w].c!==2||w===12||w===20||w===21||c.anim!=="jette"||c.t<13))armeH(g,c,j.sF);
    if(!fc){nArm(g,j.sF,0);if(ka)epauleH(g,j.sF,0);fist(g,j.sF.W,j.sF.q,0);}else if(ka)epauleH(g,j.sF,0);
    if(SK)eclats(g,c.age,j.P[0],j.P[1]-86,58,150);
  });PC=null;SK=null;
}
/* pièces d'armure du héros */
function epauleH(g,s,far){var a=PC.a,n=PC.n>1?3:1;g.save();g.translate(s.S[0],s.S[1]);g.rotate(Math.atan2(s.E[0]-s.S[0],s.E[1]-s.S[1])*-.4);for(var i=n-1;i>=0;i--){var y=-11+i*7.6,w=11+i*1.5,q=M(-w,y).Q(0,y-6,w,y).L(w+1,y+9).Q(0,y+5,-w-1,y+9);line(g,q,1.7,1);fill(g,q,far?3:i%2?2:1,a[0]);if(!HALO)line(g,M(-w,y+8).Q(0,y+4,w,y+8),2.1,0,{c:a[1],j:.2});}g.restore();}
function casqueH(g,j,n){var a=ARMU[n];g.save();g.translate(j.head[0],j.head[1]);g.rotate(j.tilt);var q=M(-17,-6).C(-20,-25,-6,-31,3,-31).C(15,-31,20,-21,19,-11).L(25,-8).Q(11,-14,-6,-9).L(-19,-1);line(g,q,2.3,1);fill(g,q,2,a[0]);[[2,-20,-13,-50],[10,-20,27,-49]].forEach(function(h1){var s=h1[2]<0?-1:1,z=M(h1[0]-3,h1[1]).Q(h1[2]*.6+s*4,h1[1]-6,h1[2],h1[3]).Q(h1[2]*.2+s*3,h1[1]-14,h1[0]+3,h1[1]);line(g,z,1.8,1);fill(g,z,1,n===4?"#d0293a":"#e3b341");});line(g,oval(7,-20,4.4,4.4),1.4,1);fill(g,oval(7,-20,4.4,4.4),0,a[1]);g.restore();}
/* casques : dessinés autour du centre de la tête */
function casque(g,n){var q,i;
  if(n===1){q=M(-16,-12).Q(2,-18,18,-11).L(18,-5).Q(2,-11.6,-16,-5.6);line(g,q,1.9,1);fill(g,q,0,"#fbf6ea");[[-32,-18,-27,-9],[-30,-2,-22,3]].forEach(function(u){var z=M(-14,-10).Q(-22,-14,u[0],u[1]).L(u[2],u[3]).Q(-20,-7,-14,-6);line(g,z,1.6,1);fill(g,z,1,"#fbf6ea");});if(!HALO)fill(g,oval(8,-11.2,3.6,3.2),0,"#d0293a");return;}
  if(n===2){q=M(-36,-6).Q(-14,-26,2,-41).Q(18,-26,40,-8).Q(4,-16,-36,-6);line(g,q,2.4,1);fill(g,q,1,"#e8c06a");if(!HALO){for(i=-3;i<4;i++)line(g,M(2,-40).L(2+i*9.4,-13+Math.abs(i)*1.6),1,0,{c:"rgba(110,74,20,.7)",j:.3});line(g,M(-22,-14).Q(4,-24,27,-15),2.6,0,{c:"#8e1a28",j:.2});}return;}
  if(n===7){q=M(-10,-10).L(-13,-34).L(-1,-22).Q(4,-24,9,-22).L(20,-34).L(18,-9).Q(18,4,9,17).Q(6,20,3,17).Q(-8,4,-10,-10);line(g,q,2.2,1);fill(g,q,0,"#fffdf6");if(!HALO){fill(g,M(-10,-29).L(-3,-21).L(-9,-17),0,"#d0293a");fill(g,M(17,-29).L(11,-21).L(16,-17),0,"#d0293a");line(g,M(-5,-4).Q(1,-6,4,0),2.8,0,{j:.1});line(g,M(16,-4).Q(12,-6,10,0),2.8,0,{j:.1});line(g,M(-4,-9).Q(1,-11,5,-7),2,0,{c:"#d0293a",j:.1});line(g,M(16,-9).Q(12,-11,9,-7),2,0,{c:"#d0293a",j:.1});solid(g,oval(7,11,2.4,1.8));line(g,M(-4,6).L(-9,4),1.2,0,{c:"#d0293a",j:.1});line(g,M(-3,9).L(-7,9),1.2,0,{c:"#d0293a",j:.1});fill(g,oval(6,-15,2.6,2.6),0,"#d0293a");}return;}
  if(n===4){q=M(-9,-12).Q(4,-18,17,-12).Q(20,-2,17,8).Q(12,19,6,19).Q(-3,17,-8,8).Q(-11,-2,-9,-12);line(g,q,2.2,1);fill(g,q,1,"#cf2434");[[-4,-15,-14,-38],[13,-15,24,-37]].forEach(function(u){var s=u[2]<0?-1:1,z=M(u[0]-4,u[1]).Q(u[2]-s*1,u[1]-10,u[2],u[3]).Q(u[0]+s*8,u[1]-10,u[0]+4,u[1]-1);line(g,z,1.8,1);fill(g,z,1,"#f0dcae");});if(!HALO){fill(g,M(-4,-5).L(6,-1).L(4,4).L(-3,2),0,"#ffd84a");fill(g,M(17,-5).L(10,-1).L(11,4).L(16,2),0,"#ffd84a");solid(g,oval(3,1,1.5,1.9));solid(g,oval(13,1,1.4,1.9));line(g,M(-6,-9).L(7,-3),2.6);line(g,M(18,-9).L(10,-3),2.4);fill(g,M(-2,9).Q(7,7,16,9).Q(13,15,7,15.4).Q(1,15,-2,9),0,INK);[[0,9,3],[12,9,15]].forEach(function(u){fill(g,M(u[0],9).L(u[2],9).L((u[0]+u[2])/2,16),0,"#fff");});}return;}
  var a=n===3?["#98a2ae","#3c444f"]:n===5?["#b8202e","#ffcf5a"]:["#f0c65a","#b3202e"];
  for(i=2;i>=0;i--){q=M(-8,-6+i*7).L(-19-i*3.4,-1+i*7.4).L(-21-i*3.4,6+i*7.4).L(-8,2+i*7);line(g,q,1.7,1);fill(g,q,i%2?2:1,a[0]);if(!HALO)line(g,M(-20-i*3.4,5+i*7.4).L(-8,1.4+i*7),1.8,0,{c:a[1],j:.2});}
  q=M(-18,-5).C(-21,-25,-7,-33,3,-33).C(16,-33,21,-22,20,-11).L(27,-7).Q(12,-14,-6,-9).L(-20,0);line(g,q,2.3,1);fill(g,q,n===3?1:2,a[0]);if(!HALO){for(i=-1;i<3;i++)line(g,M(1+i*1.4,-32).Q(-4+i*8,-24,-7+i*9,-10),1.2,0,{c:"rgba(20,16,20,.6)",j:.2});line(g,M(-19,-2).Q(-4,-12,27,-8),2.6,0,{c:a[1],j:.2});}
  if(n===3){q=M(0,-26).C(-4,-38,8,-46,17,-44).C(8,-41,7,-34,11,-28).Q(6,-24,0,-26);line(g,q,1.7,1);fill(g,q,0,"#ffe08a");}
  else{[[1,-22,-17,-58],[11,-22,33,-57]].forEach(function(u){var s=u[2]<0?-1:1,z=M(u[0]-3.6,u[1]).Q(u[2]*.7+s*5,u[1]-7,u[2],u[3]).Q(u[2]*.2+s*4,u[1]-16,u[0]+3.6,u[1]);line(g,z,1.9,1);fill(g,z,1,n===5?"#ffd25a":"#fbf6ea");});line(g,oval(7,-22,6,6),1.6,1);fill(g,oval(7,-22,6,6),0,a[1]);if(n===6&&!HALO)for(i=0;i<6;i++)line(g,M(7,-22).L(7+Math.cos(i*T/6)*5,-22+Math.sin(i*T/6)*5),1,0,{c:"#fff0b8",j:.1});}}
/* objet exposé en boutique, posé en (0,0) */
function objet0(g,c,i){var q,j,a;if(c==="miam"){(MIAM[i]||MIAM.ramen)(g);return;}if(c==="deco"){DECO[i](g);return;}
  if(objet2(g,c,i))return;if(c==="ar"&&i>3){EL=0;var pz=[0,0,0,0,[-14,-58,.35,1.3],[0,-22,-1.57,1.12],[0,-74,-1.2,.72],[0,-22,-1.57,1.5],[-18,-22,-1.2,1.35],[2,-76,-1.3,.68],[-22,-36,-.62,.92],[0,-24,-1.57,1.7],[-6,-64,0,1.02],[-14,-28,-1.1,1.12],[-4,-22,-1.35,1.35],[0,-62,0,1.3],[0,-30,-1.57,1.6],[0,-40,-1.57,1.05],[-22,-40,-.7,1.02],[0,-30,-1.57,1.12],[-14,-46,-.5,1.1],[-6,-66,0,.95],[-30,-36,-.6,1],[-34,-30,-.55,1],[0,-26,-1.57,1.05],[0,-62,-.8,.78],[4,-80,-1.3,.62],[0,-34,-1.57,1.45],[-36,-30,-.55,.95]][i],pr2=ARMES[i].paire;(pr2?[-1,1]:[0]).forEach(function(s){g.save();g.translate(pz[0]+s*27,pz[1]);g.scale(s<0?-pz[3]:pz[3],pz[3]);arme1(g,i,[0,0],pz[2]);g.restore();});return;}
  if(c==="arm"){a=ARMU[i];q=M(-3,0).L(-3,-62).L(3,-62).L(3,0);line(g,q,1.6,1);fill(g,q,1,"#8a5a30");
    [-1,1].forEach(function(s){for(j=2;j>=0;j--){q=M(s*25,-112+j*13).Q(s*36,-118+j*13,s*47,-108+j*13).L(s*50,-95+j*13).Q(s*37,-103+j*13,s*25,-98+j*13);line(g,q,1.8,1);fill(g,q,j%2?2:1,a[0]);if(!HALO)line(g,M(s*49,-97+j*13).Q(s*37,-105+j*13,s*26,-100+j*13),2.4,0,{c:a[1],j:.2});}});
    for(j=0;j<4;j++){[-1,0,1].forEach(function(s){q=M(s*19-10,-64+j*10).L(s*19+10,-64+j*10).L(s*20+11,-53+j*10).L(s*20-11,-53+j*10);line(g,q,1.5,1);fill(g,q,j%2?2:1,a[0]);if(!HALO)line(g,M(s*20-10,-54+j*10).L(s*20+10,-54+j*10),2,0,{c:a[1],j:.2});});}
    q=M(-22,-118).Q(-14,-108,-8,-120).L(8,-120).Q(14,-108,22,-118).C(28,-100,28,-80,24,-62).Q(0,-54,-24,-62).C(-28,-80,-28,-100,-22,-118);line(g,q,2.4,1);fill(g,q,1,a[0]);if(!HALO){for(j=0;j<4;j++)line(g,M(-26,-102+j*11).Q(0,-94+j*11,26,-102+j*11),2.2,0,{c:a[1],j:.2});shade(g,q,[[-30,-120],[-14,-118],[-12,-56],[-30,-56]],2);if(i>2){fill(g,oval(0,-90,9,9),0,a[1]);line(g,oval(0,-90,9,9),1.5,1);}}
    q=M(-24,-70).Q(0,-62,24,-70).L(24,-62).Q(0,-54,-24,-62);line(g,q,1.8,1);fill(g,q,0,"#f6efe2");}
  else if(c==="cas"){q=M(-5,0).L(-4,-56).L(4,-56).L(5,0);line(g,q,1.6,1);fill(g,q,1,"#8a5a30");g.save();g.translate(-6,-84);g.scale(1.62,1.62);if(i!==4&&i!==7){q=oval(1,-3,13,16);line(g,q,1.6,1);fill(g,q,2,"#c49a6a");}casque(g,i);g.restore();}
  else if(c==="gan"){a=GANT[i];[-1,1].forEach(function(s){g.save();g.translate(s*21,-44);g.scale(s*1.55,1.55);q=M(-9,24).L(-8,2).Q(-12,-8,-8,-16).L(-5,-20).Q(-2,-24,0,-18).L(1,-21).Q(4,-25,6,-18).L(7,-17).Q(10,-20,11,-13).L(11,0).Q(17,-4,16,4).Q(12,10,9,12).L(9,24);line(g,q,1.6,1);fill(g,q,1,a[0]);q=M(-11,10).L(11,10).L(12,26).L(-12,26);line(g,q,1.6,1);fill(g,q,2,a[0]);if(!HALO){line(g,M(-11,14).L(11,14),1.8,0,{c:a[1],j:.2});line(g,M(-11,21).L(11,21),1.8,0,{c:a[1],j:.2});line(g,M(-1,-17).L(0,-4),1);line(g,M(5,-17).L(5,-4),1);}if(i===3)[-6,0,6].forEach(function(u){var v=M(u-2,-19).L(u+1,-38).L(u+3,-19);line(g,v,1.2,1,{j:.1});fill(g,v,0,"#eef2f6");});g.restore();});}
  else if(c==="ar"||c==="el"){EL=c==="el"?i:0;if(c==="el"||i===0){[-26,26].forEach(function(x){q=M(x-4,0).L(x-4,-58).L(x+4,-58).L(x+4,0);line(g,q,1.6,1);fill(g,q,1,"#7a4a26");});g.save();g.scale(1.24,1.24);katana(g,[-22,-46],-.04);if(c==="ar")katana(g,[-22,-24],-.04);g.restore();if(c==="el"&&!HALO){for(j=0;j<7;j++){var x=-6+j*13,y=-62-h(j,2)*22;if(i===1)fill(g,M(x-5,y+12).Q(x-7,y,x,y-14).Q(x+8,y,x+5,y+12),0,j%2?"#ff7a2c":"#ffc24a");if(i===2){line(g,M(x-6,y).L(x+6,y),1.8,0,{c:"#8ad4ff",j:.1});line(g,M(x-3,y-5).L(x+3,y+5),1.8,0,{c:"#8ad4ff",j:.1});line(g,M(x+3,y-5).L(x-3,y+5),1.8,0,{c:"#8ad4ff",j:.1});}if(i===3)line(g,M(x+3,y-12).L(x-3,y).L(x+3,y+1).L(x-3,y+13),2.4,0,{c:"#ffd83a",j:.1});}}}
    else if(i===1){g.save();g.translate(0,-74);g.scale(.8,.8);baton(g,[-8,0],-1.2);g.restore();}
    else if(i===2)[[-26,-40],[8,-76],[30,-34]].forEach(function(u){g.save();g.translate(u[0],u[1]);g.scale(2,2);etoileM(g,[-11,2],0);g.restore();});
    else{g.save();g.translate(-8,-30);marteau(g,[0,0],-1.25);g.restore();}EL=0;}
  else if(c==="ten"){var t=TEN[i];q=M(-3,0).L(-3,-128).L(3,-128).L(3,0);line(g,q,1.6,1);fill(g,q,1,"#7a4a26");
    q=M(-58,-126).L(-12,-130).Q(0,-124,12,-130).L(58,-126).L(56,-78).L(30,-82).L(28,-14).L(-28,-14).L(-30,-82).L(-56,-78);line(g,q,2.4,1);fill(g,q,1,t.k);
    if(!HALO){g.save();trace(g,pts(q),1);g.clip();g.fillStyle=t.h;g.fillRect(-40,-34,80,24);g.fillRect(-60,-88,14,20);g.fillRect(46,-88,14,20);g.translate(0,-66);g.scale(1.5,1);motifT(g,M(-60,-70).L(60,-70).L(60,60).L(-60,60),t);g.translate(0,56);motifT(g,M(-60,-70).L(60,-70).L(60,60).L(-60,60),t);g.restore();line(g,M(-9,-130).L(5,-98).L(-4,-60),3.4,0,{c:"#fbf6ea",j:.1});line(g,M(9,-130).L(4,-100),3.4,0,{c:"#fbf6ea",j:.1});}
    q=M(-29,-78).L(29,-78).L(29,-62).L(-29,-62);line(g,q,1.8,1);fill(g,q,1,t.c);q=M(-66,-131).L(66,-131).L(66,-126).L(-66,-126);line(g,q,1.6,1);fill(g,q,1,"#7a4a26");}
  else{if(i==="lame"){q=M(-44,-8).L(36,-14).L(46,-30).L(-34,-26);line(g,q,2.2,1);fill(g,q,1,"#9aa0a8");q=M(-44,-8).L(36,-14).L(36,0).L(-44,4);line(g,q,2.2,1);fill(g,q,2,"#6e747c");g.save();g.translate(4,-34);g.scale(1.1,1.1);katana(g,[-24,0],-.32);g.restore();if(!HALO)for(j=0;j<6;j++)line(g,M(34,-52).L(34+Math.cos(j*T/6)*13,-52+Math.sin(j*T/6)*13),1.8,0,{c:"#ffd83a",j:.1});return;}
    if(i==="vent"){[-1,1].forEach(function(s){g.save();g.translate(s*22,-26);g.rotate(s*.14);q=M(-13,20).Q(-17,0,-13,-20).Q(0,-30,13,-20).Q(17,0,13,20).Q(0,28,-13,20);line(g,q,2,1);fill(g,q,1,"#e8c06a");if(!HALO){line(g,M(0,-16).L(-11,2),4,0,{c:"#2f7fd6",j:.2});line(g,M(0,-16).L(11,2),4,0,{c:"#2f7fd6",j:.2});}g.restore();});return;}
    a={coeur:"#d8344a",garde:"#5a6a84",vie:"#d8a83c",flamme:"#e8702c",prise:"#6a4a8a"}[i]||"#d8344a";line(g,M(0,-96).Q(-16,-120,0,-128).Q(16,-120,0,-96),2.6,0,{c:"#f6efe2",j:.2});q=M(-22,-86).L(-12,-98).L(12,-98).L(22,-86).L(24,-16).L(-24,-16);line(g,q,2.4,1);fill(g,q,1,a);if(!HALO){line(g,M(-22,-84).L(22,-84),2.6,0,{c:"#ffe6a0",j:.2});line(g,M(-23,-22).L(23,-22),2.6,0,{c:"#ffe6a0",j:.2});q=M(-13,-76).L(13,-76).L(13,-30).L(-13,-30);fill(g,q,0,"#fff6df");line(g,q,1.4,1);g.fillStyle=INK;g.font="24px 'Yuji Boku','Hiragino Mincho ProN','Noto Serif CJK JP',serif";g.textAlign="center";g.textBaseline="middle";g.fillText({coeur:"心",garde:"守",vie:"命",flamme:"火",prise:"爪"}[i],0,-53);}}
}
var MOI={perso:0};
function objet(g,c,i){init0(g);var p=PC;PC=null;if(c==="sk"){g.save();g.translate(0,4);g.scale(.82,.82);vueH(g,{perso:MOI.perso,sk:i,ar:0},1,0,0);g.restore();PC=p;return;}twice(g,1,function(){objet0(g,c,i);});PC=p;}
function init0(g){if(!PAT)init(g);BOIL=0;}
/* têtes des trois autres samouraïs */
function regard(g,c,fille){if(HALO)return;if((c.age%200)<7){line(g,M(-.6,-2.6).L(6.6,-.6),1.8);line(g,M(10.4,-.8).L(15,-2.8),1.8);return;}
  var e=M(-2.4,-6).Q(3.4,-6.2,7.2,-1.8).Q(3.6,2.8,-1,.2),f=M(16,-6).Q(12.4,-5.6,10,-1.8).Q(12.4,2.4,15.4,0);fill(g,e,0,"#fff");fill(g,f,0,"#fff");line(g,M(-3.4,fille?-7:-8).Q(3.4,fille?-7.6:-6,7.8,-2),2.2,0,{j:.3});line(g,M(16.6,fille?-7:-8).Q(12.2,-6,9.6,-2),2,0,{j:.3});line(g,e,1,1,{j:.3});line(g,f,1,1,{j:.3});solid(g,oval(3.8,-1.9,1.6,2));solid(g,oval(12.7,-1.9,1.3,1.9));if(fille){line(g,M(-3,-6.6).L(-6.4,-8.6),1.4);line(g,M(-3.4,-4.6).L(-6.8,-5.4),1.2);}}
function tete0(g,j,f){g.save();g.translate(j.head[0],j.head[1]);g.rotate(j.tilt);f();g.restore();}
var TETEH=[null,
 function(g,c,j){tete0(g,j,function(){ // Kaito : cheveux en épis, bandeau bleu
   var v=M(-9,8).C(-17,0,-16,-16,0,-18).C(13,-19,18,-9,16.4,1).Q(14.6,11,8.6,18.2).Q(5,20,1,17).Q(-5,13,-9,8);line(g,v,2.4,1);fill(g,v,0,PC?PC.p:"#fbf3ea");if(!HALO){shade(g,v,[[-18,2],[-4,4],[3,18],[-6,20],[-20,10]],1);line(g,M(4,11.6).Q(9,13.4,13.6,10.4),1.8);line(g,M(9.4,2).Q(11.4,5.6,8.8,6.4),1.2);line(g,M(-5,4).L(1,7),1.3);line(g,M(-1.4,3.6).L(-3.4,7.4),1);}regard(g,c);
   if(PC&&PC.cq)return;var k=M(-11,9).L(-19,14).L(-17,4).L(-29,2).L(-19,-5).L(-30,-15).L(-17,-15).L(-22,-31).L(-9,-22).L(-6,-38).L(2,-23).L(12,-33).L(12,-20).L(22,-22).L(16,-11).Q(4,-16,-5,-9).L(-7,0);line(g,k,2.3,1);fill(g,k,4);clairH(g,M(-15,-12).Q(-10,-20,-2,-21));clairH(g,M(3,-21).Q(8,-21,12,-17));
   var b=M(-14,-11).Q(2,-16.6,17,-11).L(17,-5.6).Q(2,-11,-14.6,-5);line(g,b,1.8,1);fill(g,b,1,COUL[1][0]);line(g,oval(8,-10.6,3,2.6),1.2,1);fill(g,oval(8,-10.6,3,2.6),0,"#e3b341");});},
 function(g,c,j){tete0(g,j,function(){ // Hana : longue queue de cheval, masque violet
   ruban(g,c,-10,-17,84,15,"#77717c",0,1);ruban(g,c,-11,-13,64,10,"#77717c",1.7,1);
   var v=M(-9,8).C(-17,0,-16,-17,0,-19).C(13,-20,18,-10,16.4,1).Q(14.6,11,8.6,18.2).Q(5,20,1,17).Q(-5,13,-9,8);line(g,v,2.4,1);fill(g,v,0,PC?PC.p:"#fbf3ea");regard(g,c,1);
   var m=M(-8,4).Q(4,2,16.4,3.6).Q(14.6,12,8.6,18.6).Q(5,20.4,1,17.4).Q(-6,12.6,-8,4);line(g,m,1.8,1);fill(g,m,1,COUL[2][0]);if(!HALO)line(g,M(-4,9).Q(5,8,13,9.6),1.1);
   var k=M(-10,9).C(-23,2,-20,-24,0,-25).C(14,-25.6,20,-15,17.6,-5).Q(14,-14,7,-16).Q(3,-9,-4,-7.4).Q(-7,-2,-6,7);line(g,k,2.3,1);fill(g,k,4);clairH(g,M(-14,-9).Q(-10,-20,2,-21));clairH(g,M(6,-21).Q(11,-19,13,-15));
   if(!HALO)line(g,M(-14.6,-20).L(-9,-11),4.6,0,{c:COUL[2][0],j:.2});var o=oval(-3,-20,2.6,2.6);line(g,o,1.2,1);fill(g,o,0,"#e3b341");});},
 function(g,c,j){tete0(g,j,function(){ // Goro : crâne rasé, chignon, grande barbe
   var n=M(-6,-20).Q(-15,-26,-9,-33).Q(-1,-36,1,-29).Q(1,-23,-1,-20);if(!(PC&&PC.cq)){line(g,n,2,1);fill(g,n,4);}if(!HALO&&!(PC&&PC.cq))line(g,M(-9,-21).L(0,-22),2.6,0,{c:COUL[3][0],j:.2});
   var v=M(-10,8).C(-21,0,-19,-20,0,-21).C(16,-22,21,-10,18.6,1).Q(17,12,9,18).Q(-2,20,-10,8);line(g,v,2.5,1);fill(g,v,0,PC?PC.p:"#fbf0e4");if(!HALO){shade(g,v,[[-22,-18],[-12,-14],[-9,4],[-14,12],[-24,4]],1);line(g,M(10,-1).Q(15,3.4,10.4,4.4),1.7);line(g,M(-13,-3).Q(-17,-1,-14,4),1.5);}regard(g,c);if(!HALO){line(g,M(-4,-10).Q(2,-12,8,-6),4,0,{j:.4});line(g,M(18,-9).Q(14,-10,10,-6),3.6,0,{j:.4});}
   var b=M(-11,2).Q(-7,5,-3,4.6).Q(4,4,9,6.4).Q(14,3.6,18,4.6).Q(20,14,14,20).L(15,31).L(9,25).L(5,36).L(1,26).L(-5,30).L(-5,20).Q(-12,14,-11,2);line(g,b,2.2,1);fill(g,b,3,"#a9a3a3");if(!HALO){line(g,M(5,10).Q(10,12.4,14.6,9.6),1.9);line(g,M(2,14).L(3,24),1.1);line(g,M(9,15).L(8.6,23),1.1);line(g,M(-5,10).L(-3,19),1);}});},teteRen,teteToru];
function clairH(g,q){if(!HALO)line(g,q,1.3,0,{c:"rgba(247,241,230,.7)",j:.3});}
function nBody(g,c,j){
  var a=Math.max(-7,Math.min(7,c.wind*c.dir*1.1));g.save();g.translate(j.P[0],j.P[1]);g.rotate(j.lean);g.scale(1+.34*(c.front||0)+(c.perso===3?.24:0),1);
  var t=M(-10,2).C(-10.5,-10,-15,-22,-17,-36).Q(-18,-49,-8,-54).Q(-3,-56,-3,-60).L(7,-60).Q(8,-56,13,-53).Q(20,-48,18.5,-35).C(17,-22,11.5,-10,11,2);line(g,t,2.4,1);fill(g,t,0,PC?PC.p:undefined);
  if(!HALO){
    shade(g,t,[[-20,-60],[-9,-56],[-10,-30],[-5,4],[-20,4]],2);shade(g,t,[[-8,-31],[2,-28],[4,-33],[17,-31],[15,-22],[0,-21],[-9,-24]],1);
    line(g,M(-12,-38).C(-10,-29,-1,-28,2.6,-34),1.7);line(g,M(4,-34).C(7,-28,15,-29,17,-37),1.7);line(g,M(3.2,-50).Q(2.4,-42,3.2,-35),1);line(g,M(-8,-52).Q(-2,-49,2,-51),1);line(g,M(6,-51).Q(10,-49,14,-51),1);
    line(g,M(3.4,-28).Q(2.8,-16,3,-8),1.1);
    for(var i=0;i<3;i++){var y=-25+i*6;line(g,M(-3,y).L(-.6,y+1.6).L(-3.4,y+3).L(-.8,y+4.6),1.05);line(g,M(9.4,y).L(7,y+1.6).L(9.8,y+3).L(7.2,y+4.6),1.05);}
    line(g,M(-13,-24).Q(-9,-21,-7,-22),1);line(g,M(-12,-17).Q(-9,-15,-7,-16),1);
    // baudrier
    var s=M(-15,-51).Q(-4,-36,12,-8).L(9,-5).Q(-6,-30,-17.6,-47);fill(g,s,4);line(g,s,1.5,1);
  }
  if(PC&&PC.k){var kq=M(-11,2).C(-12,-10,-16,-22,-18,-36).Q(-19,-49,-9,-54).Q(-3,-56,-2,-57).L(4,-44).L(9,-57).Q(20,-50,19,-35).C(18,-22,12.5,-10,12,2);line(g,kq,2.2,1);fill(g,kq,1,PC.k);if(!HALO){line(g,M(-3,-57).L(5,-40).L(-2,-8),2.4,0,{c:"#f6efe2",j:.2});line(g,M(9,-57).L(5,-42),2.4,0,{c:"#f6efe2",j:.2});shade(g,kq,[[-20,-56],[-8,-56],[-9,-26],[-5,4],[-20,4]],2);}}
  if(PC&&PC.te)motifT(g,M(-11,2).C(-12,-10,-16,-22,-18,-36).Q(-19,-49,-9,-54).L(9,-57).Q(20,-50,19,-35).C(18,-22,12.5,-10,12,2),PC.te);
  if(PC&&PC.a){for(var pa=0;pa<4;pa++){var yy=-46+pa*10.4,oo=17.6-Math.abs(pa-.6)*1.3,ql=M(-oo,yy).Q(1,yy+6,oo,yy).L(oo-.6,yy+9).Q(1,yy+15,-oo+.6,yy+9);line(g,ql,1.7,1);fill(g,ql,pa%2?2:1,PC.a[0]);if(!HALO)line(g,M(-oo+1,yy+8).Q(1,yy+14,oo-1,yy+8),2.2,0,{c:PC.a[1],j:.2});}if(PC.n>=3){line(g,oval(2,-38,5.4,5.4),1.4,1);fill(g,oval(2,-38,5.4,5.4),0,PC.a[1]);}}
  // ceinture évasée, bouton rond
  var bk=M(-9,-8).Q(-17,-12,-25-a*.5,-15).Q(-27-a*.6,-4,-20-a*.3,7).L(-8,3);line(g,bk,2.1,1);fill(g,bk,4);
  var fr=M(9,-8).Q(16,-10,24,-13).Q(25,-2,19,7).L(8,3);line(g,fr,2.1,1);fill(g,fr,4);
  var q=M(-21-a*.5,-16).Q(-13,-10,-9,-7.4).Q(3,-4.6,11,-7.8).Q(18,-10,22,-13).Q(23,-2,19-a*.3,10).Q(16-a*.5,20,12-a*.8,23).Q(7,14,5.4,3.4).L(1.4,3.4).Q(-2,13,-8-a*.8,19).Q(-15-a*.6,12,-17-a*.5,-1).Q(-18-a*.5,-10,-21-a*.5,-16);
  line(g,q,2.4,1);fill(g,q,1,PC?PC.c:undefined);if(!HALO){shade(g,q,[[-22,4],[-6,2],[-2,8],[-10,24],[-24,20]],2);shade(g,q,[[6,6],[24,-2],[22,14],[12,26]],2);line(g,M(-14,-7).Q(-9,2,-9,11),1);line(g,M(16,-7).Q(13,4,13,14),1);line(g,M(-5,-3).L(-1,-1),1);line(g,M(7,-1).L(12,-4),1);}
  line(g,oval(3.4,-1,4.4,4.4),2,1);fill(g,oval(3.4,-1,4.4,4.4),0,c.perso?COUL[c.perso][0]:"#e3b341");if(!HALO)line(g,oval(3.2,-1.2,2.2,2.2),.8,1,{j:.3});
  g.restore();
}
function nHead(g,c,j){ // masque lisse à menton pointu, visière ombrée, regard en fente
  g.save();g.translate(j.head[0],j.head[1]);g.rotate(j.tilt);
  line(g,oval(-15.5,-9,3.8,3.2,.5),1.7,1);fill(g,oval(-15.5,-9,3.8,3.2,.5),0,"#d0293a");
  var m=M(-9,8).C(-19,-2,-17,-20,0,-21).C(14,-21.4,18.5,-10,16.4,1).Q(14.6,11,8.6,18.6).Q(6.6,21,4,19).Q(-3.4,14,-9,8);line(g,m,2.6,1);fill(g,m,0,PC?PC.t:undefined);
  if(!HALO){
    shade(g,m,[[-20,-24],[-9,-20],[-9,2],[-2,16],[-6,20],[-22,8]],2);
    var v=M(-5,-3).C(-4,-11,5,-13.6,11,-11.6).C(17,-9,16.4,0,14.6,5).Q(12.4,12,7.4,17).Q(0,11.6,-3.6,5).Q(-5.4,1,-5,-3);fill(g,v,2);line(g,v,1.7,1);
    line(g,M(8.4,-9).Q(10,-1,8.6,9),1.2);line(g,M(1,-.4).Q(8,-2,14.4,-1.6),1.1);
    var bl=(c.age%200)<7,sl=c.anim==="accroupi"||c.anim==="suspendu"?Math.sin(c.age*.05)*1.3:0;
    if(bl){line(g,M(-.6,-2.6).L(6.6,-.6),1.8);line(g,M(10.4,-.8).L(15,-2.8),1.8);}
    else{var e=M(-2.4,-6.8).Q(3.4,-5.2,7.2,-1.8).Q(3.6,2.4,-1,-.2),f=M(16,-6.8).Q(12.4,-5,10,-1.8).Q(12.4,2,15.4,-.4);fill(g,e,0,"#fff");line(g,M(-3,-7.4).Q(3.4,-5.8,7.8,-1.8),2.2,0,{j:.3});line(g,e,1.1,1,{j:.3});fill(g,f,0,"#fff");line(g,M(16.4,-7.4).Q(12.2,-5.4,9.6,-1.8),2,0,{j:.3});line(g,f,1.1,1,{j:.3});solid(g,oval(3.8+sl*.8,-2.2,1.5,1.8));solid(g,oval(12.7+sl*.5,-2.2,1.2,1.7));}
    line(g,M(-8,-14).Q(-1,-19,8,-17.4),.9);line(g,M(-13,-8).Q(-13,-2,-9,3),.9);
  }
  g.restore();
}

/*MECHANTS*/
function lance(g,W,q){g.save();g.translate(W[0],W[1]);g.rotate(q);var a=M(-62,-1.9).L(84,-1.7).L(84,1.7).L(-62,1.9);line(g,a,1.6,1,{j:.25});fill(g,a,3);if(!HALO)for(var i=0;i<4;i++)line(g,M(58+i*6,-2).L(61+i*6,2),1.3,0,{c:PAPER,j:.1});var b=M(84,-3).C(98,-3.4,108,-7,118,-14).Q(115,-3,106,2.6).L(84,3);line(g,b,1.7,1,{j:.25});fill(g,b,0,"#fff");shape(g,oval(84,0,2.2,5.4),1.5,2,{j:.2});if(!HALO){g.fillStyle="#d0293a";g.beginPath();g.moveTo(80,2);g.quadraticCurveTo(78,12,72,17);g.lineTo(80,14);g.closePath();g.fill();}g.restore();}
function arc(g,W,q,t){g.save();g.translate(W[0],W[1]);g.rotate(q);var p=M(-13,-46).C(-4,-34,7,-16,6,0).C(7,18,-3,36,-12,52);line(g,p,4,0,{j:.3});line(g,p,1.6,0,{c:"#b98a4e",j:.2});line(g,M(-13,-46).L(-13-t,3).L(-12,52),1,0,{j:.1});if(t>4){line(g,M(-13-t,3).L(30,0),2,0,{j:.1});solid(g,M(29,-3).L(39,0).L(29,3));}g.restore();}
function torch(c){var j=joints(c),z=c.sz||1;return {x:c.x+(j.head[0]+9)*c.dir*z,y:c.y+(j.head[1]-3)*z,a:.13};}
return {MOI:MOI,SKINS:SKINS,POIS:POIS,poisson:poisson,DEF:DEF,BETES:BETES,bete:bete,vue:vueH,arme:function(g,w,x,y){init0(g);EL=0;twice(g,1,function(){arme1(g,w,[x,y],0);});},ARMES:ARMES,MIAM:MIAM,DECO:DECO,objet:objet,mk:mk,play:play,step:step,ninja:vite(ninja0),agent:vite(mechant0),REG:REG,image:function(){TIC++;},torch:torch,joints:joints,NA:NA,AA:AA,
  k:{M:M,oval:oval,line:line,fill:fill,shape:shape,shade:shade,solid:solid,h:h,vn:vn,PAPER:PAPER,INK:INK,pat:function(n){return PAT[n][0];},init:function(g){if(!PAT)init(g);},seed:function(s,b){SID=s;BOIL=b||0;}}};
})();
