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
  o=o||{};if(REG.leger){var sl=SID*7.31+(BOIL%4)*91.7,jl=o.j==null?.62:o.j,nl=p.length,ml=closed?nl+1:nl;g.beginPath();for(var il=0;il<ml;il++){var cl=p[il%nl],xl=cl[0]+jl*2*vn(sl,il*.62),yl=cl[1]+jl*2*vn(sl+40,il*.62);if(il)g.lineTo(xl,yl);else g.moveTo(xl,yl);}g.strokeStyle=o.c||"#242428";g.lineJoin=g.lineCap="round";g.lineWidth=w*1.02;var ag=g.globalAlpha;g.globalAlpha=ag*(o.a||1);g.stroke();g.globalAlpha=ag;return;}var s=SID*7.31+(BOIL%4)*91.7,J=o.j==null?.62:o.j,n=p.length,m=closed?n+2:n;g.strokeStyle=o.c||pat(0);g.lineJoin=g.lineCap="round";
  var al=g.globalAlpha;
  for(var k=0;k<3;k++){if(k===2&&w<1.2)break;var a=k===1?Math.floor(m*(.12+h(s,50)*.3)):0,b=k===1?Math.ceil(m*(.6+h(s,51)*.35)):m,am=k===2?J*2:J;if(b-a<2)continue;
    g.beginPath();for(var i=a;i<b;i++){var c=p[i%n],x=c[0]+am*2*vn(s+k*13*(k===2),i*.62),y=c[1]+am*2*vn(s+40+k*13*(k===2),i*.62);if(closed&&i>=n){x+=.9;y-=.7;}if(i===a)g.moveTo(x,y);else g.lineTo(x,y);}
    g.lineWidth=k===0?w*.82:k===1?w*1.12:w*.42;g.globalAlpha=al*(k===2?.5:.95)*(o.a||1);g.stroke();}
  g.globalAlpha=al;
}
function fill(g,q,lv,c){if(HALO)return;var p=pts(q);trace(g,p,1);if(c!==0){g.fillStyle=c||PAPER;g.fill();}if(lv){g.fillStyle=pat(lv);g.fill();}}
function shape(g,q,w,lv,o){fill(g,q,lv);line(g,q,w,1,o);}
function shade(g,q,sub,lv){if(HALO)return;g.save();trace(g,pts(q),1);g.clip();trace(g,pts(sub),1);g.fillStyle=pat(lv);g.fill();g.restore();}
function solid(g,q){if(HALO)return;trace(g,pts(q),1);g.fillStyle=INK;g.fill();}
function cap(a,wa,b,wb,bu){var dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,nx=-uy,ny=ux,m=bu||0,t=Math.atan2(uy,ux),q=M(a[0]+nx*wa/2,a[1]+ny*wa/2),i,z;
  q.C(a[0]+ux*l*.33+nx*(wa/2+m),a[1]+uy*l*.33+ny*(wa/2+m),a[0]+ux*l*.66+nx*(wb/2+m),a[1]+uy*l*.66+ny*(wb/2+m),b[0]+nx*wb/2,b[1]+ny*wb/2);
  for(i=1;i<5;i++){z=t+Math.PI/2-i*Math.PI/5;q.p.push([b[0]+Math.cos(z)*wb/2,b[1]+Math.sin(z)*wb/2]);}q.p.push([b[0]-nx*wb/2,b[1]-ny*wb/2]);
  q.C(a[0]+ux*l*.66-nx*(wb/2+m*.6),a[1]+uy*l*.66-ny*(wb/2+m*.6),a[0]+ux*l*.33-nx*(wa/2+m*.6),a[1]+uy*l*.33-ny*(wa/2+m*.6),a[0]-nx*wa/2,a[1]-ny*wa/2);
  for(i=1;i<5;i++){z=t-Math.PI/2-i*Math.PI/5;q.p.push([a[0]+Math.cos(z)*wa/2,a[1]+Math.sin(z)*wa/2]);}return q;}
/* membre : contours, puis papier, puis hachures du côté de l'ombre */
function limb(g,seg,w,base,sh){var i,s,c=[];for(i=0;i<seg.length;i++)c.push(cap.apply(null,seg[i]));for(i=0;i<c.length;i++)line(g,c[i],w*1.7,1);if(HALO)return;
  for(i=0;i<c.length;i++)fill(g,c[i],base);
  if(sh)for(i=0;i<c.length;i++){s=seg[i];var dx=s[2][0]-s[0][0],dy=s[2][1]-s[0][1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;if(nx*.5+ny*.86<0){nx=-nx;ny=-ny;}var W=Math.max(s[1],s[3])+6,o=.06*W;
    shade(g,c[i],[[s[0][0]+nx*o-dx*.3,s[0][1]+ny*o-dy*.3],[s[2][0]+nx*o+dx*.3,s[2][1]+ny*o+dy*.3],[s[2][0]+nx*W+dx*.3,s[2][1]+ny*W+dy*.3],[s[0][0]+nx*W-dx*.3,s[0][1]+ny*W-dy*.3]],sh);}
}
function mix(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}

/* ---------- ninja, d'après le dessin ---------- */
function bareFoot(g,A0,f,far){g.save();g.translate(A0[0],A0[1]);g.rotate(f);
  var q=M(-4.6,-7).Q(-5,-1,-7.6,3).Q(-8,7.4,-4,7.4).L(5,6.6).L(15.5,7.6).Q(19.6,7.2,18.4,4).Q(17,1.6,13,.6).Q(7,-1.6,5,-7);line(g,q,2,1);fill(g,q,far?2:0);if(!HALO){shade(g,q,[[-9,3],[20,3.6],[20,9],[-9,9]],1);line(g,M(12.6,3.6).Q(13.6,5,13.2,7),.9);line(g,M(15.4,3.4).Q(16.4,5,16,7),.9);line(g,M(9.6,2.6).Q(10.6,4.6,10.2,6.8),.8);line(g,M(-1,-1).Q(.6,.6,-.4,2.4),.8);}g.restore();}
function nLeg(g,q,far){ // pantalon très ample, serré à la cheville, pieds nus
  bareFoot(g,q.A,q.f,far);var m=mix(q.K,q.A,.82);
  limb(g,[[q.H,26,q.K,31,3.4],[q.K,31,m,17,5]],2.1,far?3:1,far?3:2);if(HALO)return;
  var dx=q.K[0]-q.H[0],dy=q.K[1]-q.H[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,a=mix(q.H,q.K,.25),b=mix(q.H,q.K,.95),e=mix(q.K,q.A,.3),f=mix(q.K,q.A,.72);
  line(g,M(a[0]+nx*5,a[1]+ny*5).Q((a[0]+b[0])/2+nx*10,(a[1]+b[1])/2+ny*10,b[0]+nx*3,b[1]+ny*3),1.3);
  line(g,M(a[0]-nx*4,a[1]-ny*4).Q((a[0]+b[0])/2-nx*7,(a[1]+b[1])/2-ny*7,b[0]-nx*6,b[1]-ny*6),1);
  var ex=q.A[0]-q.K[0],ey=q.A[1]-q.K[1],el=Math.hypot(ex,ey),mx=-ey/el,my=ex/el;
  line(g,M(e[0]+mx*7,e[1]+my*7).Q(e[0]+ex*.2+mx*9,e[1]+ey*.2+my*9,f[0]+mx*3,f[1]+my*3),1.1);line(g,M(e[0]-mx*3,e[1]-my*3).Q(e[0]+ex*.2-mx*2,e[1]+ey*.2-my*2,f[0]-mx*2,f[1]-my*2),1);
  line(g,M(m[0]+mx*8.6,m[1]+my*8.6).Q(m[0]+ex*.07,m[1]+ey*.07,m[0]-mx*8.6,m[1]-my*8.6),1.6);
}
function katana(g,W,q){g.save();g.translate(W[0],W[1]);g.rotate(q);
  var b=M(7,-2.3).C(30,-1.6,58,-4.2,84,-12.6).Q(81.5,-6.8,76.5,-4.6).C(54,2,30,3.6,7,2.6);line(g,b,1.5,1,{j:.3});fill(g,b,0,"#fff");
  if(!HALO){g.save();trace(g,b.p,1);g.clip();g.fillStyle="rgba(23,23,26,.8)";trace(g,M(7,-2.5).C(30,-1.8,58,-4.4,84,-13).L(80,-9.4).C(56,-2.6,30,-.2,7,-.7).p,1);g.fill();g.restore();
    var y=M(10,1.2);for(var i=1;i<9;i++)y.Q(10+i*7.6-3.8,1.1-i*i*.075+(i%2?1.2:-.9),10+i*7.6,1.1-i*i*.078);line(g,y,.7,0,{j:.15,a:.7});}
  var a=M(4.5,-2.6).Q(-9,-1.6,-23,1.2).L(-22.4,5.6).Q(-9,3.2,4.5,2.9);line(g,a,1.5,1,{j:.3});fill(g,a,4);
  if(!HALO)for(var k=0;k<5;k++){var x=1.4-k*4.9,v=.3+k*k*.17;g.fillStyle=PAPER;trace(g,[[x-1.9,v],[x,v-1.7],[x+1.9,v],[x,v+1.7]],1);g.fill();}
  shape(g,oval(-23.4,3.5,2,2.9,-.2),1.3,4,{j:.2});shape(g,oval(5.8,.1,1.9,6.3),1.5,2,{j:.2});
  if(!HALO)line(g,M(8.2,-2.4).L(8.4,2.6),1.6,0,{j:.1});g.restore();}
function saya(g,x,y,q){g.save();g.translate(x,y);g.rotate(q);var b=M(0,-3.2).C(24,-2.6,48,-4.4,70,-10).L(71.4,-5.4).C(50,1,26,3.8,0,3.4);line(g,b,1.7,1);fill(g,b,4);
  var a=M(-2,-2.7).Q(-14,-1.8,-25,.6).L(-24.4,5).Q(-12,3,-2,3);line(g,a,1.5,1,{j:.3});fill(g,a,4);if(!HALO)for(var k=0;k<5;k++){var u=-5-k*4.4,v=.3+k*k*.12;g.fillStyle=PAPER;trace(g,[[u-1.8,v],[u,v-1.6],[u+1.8,v],[u,v+1.6]],1);g.fill();}
  shape(g,oval(-.8,.1,1.9,6.2),1.5,1,{j:.2});g.restore();}
function fist(g,W,a,far){g.save();g.translate(W[0],W[1]);g.rotate(a);var q=M(-6.4,-4.6).Q(0,-7.4,5.6,-5).Q(8,0,5.6,5.2).Q(0,7,-5.4,5.2).Q(-7.6,0,-6.4,-4.6);line(g,q,1.9,1);fill(g,q,far?1:0);if(!HALO){line(g,M(6,-2.4).Q(2.4,-3.2,.4,-1.8),1);line(g,M(6.8,.4).Q(3,0,.8,.8),1);line(g,M(6,3).Q(3,2.6,1.2,3.4),1);}g.restore();}
function nArm(g,q,far){ // épaule et biceps nus, brassard quadrillé
  limb(g,[[q.S,17,mix(q.S,q.E,.45),15.5,1.6],[mix(q.S,q.E,.3),15,q.E,11.5,1.8],[q.E,11.5,mix(q.E,q.W,.4),12]],2.1,far?1:0,far?2:1);
  var a=mix(q.E,q.W,.2),b=mix(q.E,q.W,.84),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,ux=dx/l,uy=dy/l;
  var c=M(a[0]+nx*7,a[1]+ny*7).Q(a[0]+dx*.4+nx*9.4,a[1]+dy*.4+ny*9.4,b[0]+nx*5,b[1]+ny*5).L(b[0]-nx*5,b[1]-ny*5).Q(a[0]+dx*.4-nx*9,a[1]+dy*.4-ny*9,a[0]-nx*7,a[1]-ny*7);line(g,c,2,1);fill(g,c,far?2:1);
  if(HALO)return;for(var i=0;i<4;i++){var u=mix(a,b,i/4),v=mix(a,b,(i+1.2)/4.2);line(g,M(u[0]+nx*7,u[1]+ny*7).L(v[0]-nx*6,v[1]-ny*6),.95);line(g,M(u[0]-nx*7,u[1]-ny*7).L(v[0]+nx*6,v[1]+ny*6),.95);}
  var sx=q.E[0]-q.S[0],sy=q.E[1]-q.S[1],sl=Math.hypot(sx,sy),mx=-sy/sl,my=sx/sl;
  line(g,M(q.S[0]+sx*.5+mx*7,q.S[1]+sy*.5+my*7).Q(q.S[0]+sx*.36,q.S[1]+sy*.36,q.S[0]+sx*.42-mx*5,q.S[1]+sy*.42-my*5),1.2);
  line(g,M(q.S[0]+sx*.6-mx*2,q.S[1]+sy*.6-my*2).Q(q.S[0]+sx*.8-mx*4,q.S[1]+sy*.8-my*4,q.S[0]+sx*.95-mx*2,q.S[1]+sy*.95-my*2),1);
}
function drawScarf(g,c){if(!c.scarf)return;for(var s=1;s>=0;s--){var q=c.scarf[s],u=[],d=[],i;for(i=0;i<9;i++){var a=q[Math.max(0,i-1)],b=q[Math.min(8,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,w=1.6+i*.34;u.push([q[i][0]-dy/l*w,q[i][1]+dx/l*w]);d.unshift([q[i][0]+dy/l*w,q[i][1]-dx/l*w]);}var z=u.concat(d);line(g,z,1.8,1);fill(g,z,1,s?"#8e1a28":"#d0293a");}}
/* traînée de sabre : traits de vitesse */
function trails(g,c){if(c.dos)return;var f=c.anim==="salto"?.55:1;for(var s=0;s<2;s++){var q=c.trail[s],n=q.length,i,k,v=0;if(n<5)continue;for(i=0;i<4;i++)v=Math.max(v,Math.hypot(q[i][0]-q[i+1][0],q[i][1]-q[i+1][1]));if(v<16)continue;
  var al=Math.min(1,(v-16)/18)*f,e=[];for(k=0;k<6;k++){var r=k/5*.92,o=null;for(i=0;i<n;i++){var x=q[i][0]+(q[i][2]-q[i][0])*r,y=q[i][1]+(q[i][3]-q[i][1])*r;if(!o)o=M(x,y);else{var a=q[Math.max(0,i-2)],b=q[i-1],d=q[Math.min(n-1,i+1)],R=function(m){return m[0]+(m[2]-m[0])*r;},S1=function(m){return m[1]+(m[3]-m[1])*r;};o.C(R(b)+(x-R(a))/6,S1(b)+(y-S1(a))/6,x-(R(d)-R(b))/6,y-(S1(d)-S1(b))/6,x,y);}}e.push(o.p);}
  g.save();g.globalAlpha*=al*.8;var z=Math.floor(e[0].length*.55);trace(g,e[0].slice(0,z).concat(e[5].slice(0,z).reverse()),1);g.fillStyle=PAPER;g.fill();g.globalAlpha/=.8;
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
function ninja0(g,c,j){
  var back=c.anim==="bond"||c.anim==="accroupi";
  drawScarf(g,c);frame(g,c,j,function(){
    var fc=c.anim==="bond",dos=c.dos;
    if(dos){g.save();g.translate(j.P[0],j.P[1]);g.rotate(j.lean);saya(g,13,-66,Math.PI-.72);saya(g,-15,-64,.95);g.restore();}
    if(back&&!dos)katana(g,j.sF.W,j.sF.q);
    if(!dos)katana(g,j.sB.W,j.sB.q);nArm(g,j.sB,fc?0:1);fist(g,j.sB.W,j.sB.q,fc?0:1);
    if(fc){nArm(g,j.sF,0);fist(g,j.sF.W,j.sF.q,0);}
    nLeg(g,j.B,fc?0:1);nLeg(g,j.F,0);nBody(g,c,j);nHead(g,c,j);
    if(!back&&!dos)katana(g,j.sF.W,j.sF.q);
    if(!fc){nArm(g,j.sF,0);fist(g,j.sF.W,j.sF.q,0);}
  });
}
function nBody(g,c,j){
  var a=Math.max(-7,Math.min(7,c.wind*c.dir*1.1));g.save();g.translate(j.P[0],j.P[1]);g.rotate(j.lean);g.scale(1+.34*(c.front||0),1);
  var t=M(-10,2).C(-10.5,-10,-15,-22,-17,-36).Q(-18,-49,-8,-54).Q(-3,-56,-3,-60).L(7,-60).Q(8,-56,13,-53).Q(20,-48,18.5,-35).C(17,-22,11.5,-10,11,2);line(g,t,2.4,1);fill(g,t,0);
  if(!HALO){
    shade(g,t,[[-20,-60],[-9,-56],[-10,-30],[-5,4],[-20,4]],2);shade(g,t,[[-8,-31],[2,-28],[4,-33],[17,-31],[15,-22],[0,-21],[-9,-24]],1);
    line(g,M(-12,-38).C(-10,-29,-1,-28,2.6,-34),1.7);line(g,M(4,-34).C(7,-28,15,-29,17,-37),1.7);line(g,M(3.2,-50).Q(2.4,-42,3.2,-35),1);line(g,M(-8,-52).Q(-2,-49,2,-51),1);line(g,M(6,-51).Q(10,-49,14,-51),1);
    line(g,M(3.4,-28).Q(2.8,-16,3,-8),1.1);
    for(var i=0;i<3;i++){var y=-25+i*6;line(g,M(-3,y).L(-.6,y+1.6).L(-3.4,y+3).L(-.8,y+4.6),1.05);line(g,M(9.4,y).L(7,y+1.6).L(9.8,y+3).L(7.2,y+4.6),1.05);}
    line(g,M(-13,-24).Q(-9,-21,-7,-22),1);line(g,M(-12,-17).Q(-9,-15,-7,-16),1);
    // baudrier
    var s=M(-15,-51).Q(-4,-36,12,-8).L(9,-5).Q(-6,-30,-17.6,-47);fill(g,s,4);line(g,s,1.5,1);
  }
  // ceinture évasée, bouton rond
  var bk=M(-9,-8).Q(-17,-12,-25-a*.5,-15).Q(-27-a*.6,-4,-20-a*.3,7).L(-8,3);line(g,bk,2.1,1);fill(g,bk,4);
  var fr=M(9,-8).Q(16,-10,24,-13).Q(25,-2,19,7).L(8,3);line(g,fr,2.1,1);fill(g,fr,4);
  var q=M(-21-a*.5,-16).Q(-13,-10,-9,-7.4).Q(3,-4.6,11,-7.8).Q(18,-10,22,-13).Q(23,-2,19-a*.3,10).Q(16-a*.5,20,12-a*.8,23).Q(7,14,5.4,3.4).L(1.4,3.4).Q(-2,13,-8-a*.8,19).Q(-15-a*.6,12,-17-a*.5,-1).Q(-18-a*.5,-10,-21-a*.5,-16);
  line(g,q,2.4,1);fill(g,q,1);if(!HALO){shade(g,q,[[-22,4],[-6,2],[-2,8],[-10,24],[-24,20]],2);shade(g,q,[[6,6],[24,-2],[22,14],[12,26]],2);line(g,M(-14,-7).Q(-9,2,-9,11),1);line(g,M(16,-7).Q(13,4,13,14),1);line(g,M(-5,-3).L(-1,-1),1);line(g,M(7,-1).L(12,-4),1);}
  line(g,oval(3.4,-1,4.4,4.4),2,1);fill(g,oval(3.4,-1,4.4,4.4),0,"#e3b341");if(!HALO)line(g,oval(3.2,-1.2,2.2,2.2),.8,1,{j:.3});
  g.restore();
}
function nHead(g,c,j){ // masque lisse à menton pointu, visière ombrée, regard en fente
  g.save();g.translate(j.head[0],j.head[1]);g.rotate(j.tilt);
  line(g,oval(-15.5,-9,3.8,3.2,.5),1.7,1);fill(g,oval(-15.5,-9,3.8,3.2,.5),0,"#d0293a");
  var m=M(-9,8).C(-19,-2,-17,-20,0,-21).C(14,-21.4,18.5,-10,16.4,1).Q(14.6,11,8.6,18.6).Q(6.6,21,4,19).Q(-3.4,14,-9,8);line(g,m,2.6,1);fill(g,m,0);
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

/* ---------- agent secret ---------- */
function shoe(g,A0,f){g.save();g.translate(A0[0],A0[1]);g.rotate(f);var q=M(-6,-5).Q(-8,2,-7,7.2).L(18,7.2).Q(20,2,12,0).Q(6,-2,5,-5.6);line(g,q,2,1);fill(g,q,4);if(!HALO)line(g,M(8,1.4).Q(12.6,1.6,15.4,4),1.3,0,{c:PAPER});g.restore();}
function crease(g,a,b,o){if(!HALO)line(g,M(a[0]+o,a[1]).Q((a[0]+b[0])/2+o+1,(a[1]+b[1])/2,b[0]+o,b[1]),1.1,0,{c:"rgba(251,250,247,.75)"});}
function aLeg(g,q,far){shoe(g,q.A,q.f);limb(g,[[q.H,20,q.K,15,1],[q.K,15,mix(q.K,q.A,.95),13,.8]],2,far?4:3,4);if(!far){crease(g,mix(q.H,q.K,.25),mix(q.H,q.K,.95),2.4);crease(g,mix(q.K,q.A,.08),mix(q.K,q.A,.86),2);}}
function aArm(g,q,far){limb(g,[[mix(q.E,q.W,.6),9.6,mix(q.E,q.W,.95),8.8]],1.8,0,0);limb(g,[[q.S,16,q.E,12.4,.8],[q.E,12.4,mix(q.E,q.W,.78),11,.4]],2.1,far?4:3,4);if(!far)crease(g,mix(q.S,q.E,.2),mix(q.S,q.E,.9),1.6);}
function epee(g,W,q,k){g.save();g.translate(W[0],W[1]);g.rotate(q);
  var l=62*k,w=3.3*(.7+k*.3),b=M(8,-w).L(l-9,-w*.72).L(l,0).L(l-9,w*.72).L(8,w);line(g,b,1.7,1,{j:.35});fill(g,b,0,"#fff");if(!HALO){shade(g,b,[[6,0],[l,0],[l,8],[6,8]],2);line(g,M(10,0).L(l-12,0),.9,0,{j:.2});}
  var a=M(-13,-2.3).L(6,-2.3).L(6,2.3).L(-13,2.3);line(g,a,1.5,1,{j:.3});fill(g,a,4);shape(g,oval(-15.5,0,3,3),1.5,1,{j:.2});
  var r=M(5,-10).Q(8.6,-9,8.4,0).Q(8.6,9,5,10).L(3.6,9).L(4.2,0).L(3.6,-9);line(g,r,1.6,1,{j:.2});fill(g,r,2);g.restore();}
function lance(g,W,q){g.save();g.translate(W[0],W[1]);g.rotate(q);var a=M(-62,-1.9).L(84,-1.7).L(84,1.7).L(-62,1.9);line(g,a,1.6,1,{j:.25});fill(g,a,3);if(!HALO)for(var i=0;i<4;i++)line(g,M(58+i*6,-2).L(61+i*6,2),1.3,0,{c:PAPER,j:.1});var b=M(84,-3).C(98,-3.4,108,-7,118,-14).Q(115,-3,106,2.6).L(84,3);line(g,b,1.7,1,{j:.25});fill(g,b,0,"#fff");shape(g,oval(84,0,2.2,5.4),1.5,2,{j:.2});if(!HALO){g.fillStyle="#d0293a";g.beginPath();g.moveTo(80,2);g.quadraticCurveTo(78,12,72,17);g.lineTo(80,14);g.closePath();g.fill();}g.restore();}
function arc(g,W,q,t){g.save();g.translate(W[0],W[1]);g.rotate(q);var p=M(-13,-46).C(-4,-34,7,-16,6,0).C(7,18,-3,36,-12,52);line(g,p,4,0,{j:.3});line(g,p,1.6,0,{c:"#b98a4e",j:.2});line(g,M(-13,-46).L(-13-t,3).L(-12,52),1,0,{j:.1});if(t>4){line(g,M(-13-t,3).L(30,0),2,0,{j:.1});solid(g,M(29,-3).L(39,0).L(29,3));}g.restore();}
function agent0(g,c,j){
  var k=c.look||{},lampe=!k.boss,w=k.w||1;
  frame(g,c,j,function(){
    if(k.cape){var u=Math.max(-10,Math.min(10,c.wind*2.2)),n=j.neck,cp=M(n[0]-12,n[1]+2).Q(n[0]-30-u,n[1]+50,n[0]-34-u*1.8+Math.sin(c.age*.08)*4,n[1]+112).L(n[0]-14-u*1.2,n[1]+104).L(n[0]+2-u,n[1]+114).L(n[0]+12,n[1]+4);line(g,cp,2.3,1);fill(g,cp,3,k.boss?"#a5404a":0?0:PAPER);if(!HALO){line(g,M(n[0]-14,n[1]+22).Q(n[0]-22-u,n[1]+60,n[0]-22-u*1.4,n[1]+98),1.1);line(g,M(n[0]-4,n[1]+24).Q(n[0]-8-u,n[1]+60,n[0]-8-u,n[1]+98),1);}}
    aLeg(g,j.B,1);aLeg(g,j.F,0);var W=j.sB.W;
    if(lampe&&!k.sans&&c.anim!=="sol"){g.save();g.translate(W[0],W[1]);g.rotate(j.sB.q);var b=M(-10,-4).L(13,-4).L(13,4).L(-10,4);line(g,b,1.9,1);fill(g,b,3);var z=M(12,-5.4).L(22,-7.4).L(22,7.4).L(12,5.4);line(g,z,2,1);fill(g,z,1);g.restore();}
    if(k.deux)epee(g,W,j.sB.q-.5,w*.85);if(k.arme==="arc")arc(g,W,j.sB.q,c.anim==="arc"?Math.max(0,Math.min(26,(c.t<41?c.t-8:0)*1.1)):0);
    aArm(g,j.sB,1);fist(g,W,j.sB.q,1);
    g.save();g.translate(j.P[0],j.P[1]);g.rotate(j.lean);
    var t=M(-14,15).C(-13,-4,-18.6,-26,-18,-43).Q(-16,-55,-4,-57.5).L(6,-57.5).Q(17,-54.6,18,-43).C(18.6,-26,13.4,-8,15.4,14).Q(8,18,5,12.6).Q(-4,19,-14,15);line(g,t,2.5,1);fill(g,t,3);
    if(!HALO){shade(g,t,[[-20,-60],[-7,-60],[-7,-20],[-3,18],[-20,20]],4);
      if(k.armure){for(var i=0;i<5;i++){var y=-46+i*11,pl=M(-15,y).Q(1,y+6,16,y).L(16.6,y+8).Q(1,y+14,-15.6,y+8);fill(g,pl,i%2?1:0);line(g,pl,1.5,1);}line(g,M(1,-42).L(1,6),1);}
      else if(k.corps){ // tenue croisée, ceinture de couleur
        var v=M(1,-58).L(13.4,-56).L(8,-36);fill(g,v,0,"#ecd9c2");line(g,v,1.2,1);line(g,M(0,-58).L(9,-34).L(1,-6),2.2,0,{c:PAPER});line(g,M(15,-56).L(7,-34),2,0,{c:PAPER});
        var ob=M(-15,-8).Q(0,-4,15.6,-9).L(15.4,2).Q(0,7,-14.4,3);fill(g,ob,0,k.c||"#8b8a88");line(g,ob,1.5,1);line(g,M(-14,-2).Q(0,2,15,-3),1,0);}
      else{var s=M(0,-58).L(14.6,-57).L(8.6,-22);fill(g,s,0);line(g,s,1.4,1);solid(g,M(6,-56).L(10.6,-56).L(9.8,-51.6).L(11.6,-31).L(8.8,-25).L(6.6,-31).L(7.4,-51.6));
        line(g,M(-3,-57).L(-4.4,-42).L(3,-29).L(9,-21).L(7,14),1.3,0,{c:PAPER});line(g,M(16,-55).L(17.4,-43).L(13,-32).L(9.4,-22),1.2,0,{c:PAPER});fill(g,oval(5.4,-13.6,1.4,1.4),0);fill(g,oval(5,-2.6,1.4,1.4),0);}}
    g.restore();aHead(g,c,j);chapeau(g,c,j,k);
    if(k.arme==="lance")lance(g,j.sF.W,j.sF.q);else if(k.arme==="katana")katana(g,j.sF.W,j.sF.q);else if(k.arme!=="arc")epee(g,j.sF.W,j.sF.q,w);aArm(g,j.sF,0);
    if(k.armure){var S0=j.sF.S,pa=M(S0[0]-12,S0[1]-8).Q(S0[0],S0[1]-17,S0[0]+12,S0[1]-7).L(S0[0]+11,S0[1]+9).Q(S0[0],S0[1]+13,S0[0]-11,S0[1]+8);line(g,pa,2,1);fill(g,pa,1);if(!HALO)line(g,M(S0[0]-11,S0[1]).Q(S0[0],S0[1]+4,S0[0]+11,S0[1]+1),1.1);}
    fist(g,j.sF.W,j.sF.q,0);
  });
}
function chapeau(g,c,j,k){var t=k.tete;if(!t&&!k.boss)return;g.save();g.translate(j.head[0],j.head[1]);g.rotate(j.tilt);var q;
  if(t==="kasa"){q=M(-31,-6).Q(-14,-20,1,-32).Q(18,-20,33,-7).Q(2,1,-31,-6);line(g,q,2.4,1);fill(g,q,1);if(!HALO)[-20,-9,3,14,24].forEach(function(x){line(g,M(1,-31).L(x,-4.4),.9);});}
  else if(t==="kabuto"){q=M(-20,2).C(-22,-22,-6,-28,2,-28).C(14,-28,20,-18,18,-7).Q(0,-11,-10,-2).L(-22,9);line(g,q,2.5,1);fill(g,q,4);[[1,12],[0,0]].slice(0,1).forEach(function(){var a=M(10,-15).C(24,-20,30,-34,22,-46).C(20,-34,12,-27,3,-22),b=M(4,-17).C(-6,-24,-14,-34,-8,-46).C(-3,-36,4,-30,10,-22);line(g,b,2,1);fill(g,b,0);line(g,a,2,1);fill(g,a,0);});shape(g,oval(8,-17,4,4),1.7,0);if(!HALO)line(g,M(-17,-8).Q(-12,-22,0,-25),1.3,0,{c:PAPER});}
  else if(t==="oni"){q=M(-6,-13).Q(6,-17,17,-11).L(19,4).Q(17,15,7,18).Q(-5,14,-7,2);line(g,q,2.3,1);fill(g,q,1);[[2,-13,-5,-34,9,-15],[11,-14,17,-34,16,-12]].forEach(function(h1){var a=M(h1[0],h1[1]).Q(h1[2]+2,h1[3]+12,h1[2],h1[3]).Q(h1[2]+8,h1[3]+10,h1[4],h1[5]);line(g,a,2,1);fill(g,a,0);});
    if(!HALO){solid(g,M(-2,-5).L(7,-1.6).Q(2,2.6,-2,-5));solid(g,M(16.6,-5).L(10,-1.6).Q(14,2.4,16.6,-5));q=M(0,7).Q(9,12,17,6).Q(14,14,8,14).Q(2,13,0,7);solid(g,q);[[3,8.6],[13,8.4]].forEach(function(f){fill(g,M(f[0]-1.6,f[1]).L(f[0],f[1]+5.4).L(f[0]+1.6,f[1]),0);});}}
  else if(t==="haut"){q=M(-14,-13).L(-12,-44).Q(1,-48,13,-44).L(15,-13);line(g,q,2.4,1);fill(g,q,4);q=M(-22,-13).Q(0,-6,22,-13).Q(0,-19,-22,-13);line(g,q,2.2,1);fill(g,q,4);if(!HALO)line(g,M(-13,-20).Q(0,-15,14,-20),3,0,{c:PAPER});}
  else if(t==="bandana"){q=M(-15,-11).Q(0,-18,15,-12).L(15,-6).Q(0,-12,-15,-5);var w=Math.sin(c.age*.12)*3,b=M(-14,-9).Q(-26,-8+w,-36,-2+w).L(-33,3+w).Q(-24,-2+w,-14,-5);line(g,b,1.8,1);fill(g,b,1);line(g,q,2,1);fill(g,q,0,k.c||PAPER);if(!HALO)solid(g,oval(8,-11,2.4,2.2));}
  else if(t==="crane"){q=M(-9,9).C(-20,0,-16,-21,1,-21).C(15,-21,19,-10,17,1).L(13,6).L(13,15).L(1,16).L(0,8);line(g,q,2.4,1);fill(g,q,0,"#fff");if(!HALO){solid(g,oval(4,-3,4.6,5));solid(g,oval(14,-3,2.7,4.4));solid(g,M(9,3).L(11.4,7).L(8,7));for(var i=0;i<4;i++)line(g,M(3+i*3,9).L(3.2+i*3,15),1);line(g,M(0,9).L(13,8.6),1);}}
  else if(t==="couronne"){q=M(-15,-12).L(-18,-31).L(-8,-22).L(1,-36).L(9,-22).L(19,-31).L(16,-12).Q(0,-7,-15,-12);line(g,q,2.3,1);fill(g,q,0);if(!HALO){solid(g,oval(1,-17,2.5,2.5));solid(g,oval(-9,-16,1.7,1.7));solid(g,oval(11,-16,1.7,1.7));}}
  else if(t==="kuno"){q=M(-9,14).C(-22,4,-20,-23,1,-23).C(14,-23,19,-13,17,-6).L(2,-9).Q(-3,-3,0,3).L(18,2).Q(19,9,14,15).Q(4,19,-9,14);line(g,q,2.3,1);fill(g,q,4);var w=Math.sin(c.age*.1)*4-(c.wind||0)*1.4,q2=M(-13,-15).C(-30,-26,-42+w,-10,-40+w,14).C(-36+w,2,-26,-6,-12,-6);line(g,q2,2,1);fill(g,q2,4);if(!HALO){line(g,M(-15,-17).L(-11,-5),4,0,{c:k.c||"#d0293a",j:.2});fill(g,M(2,-7.6).L(17,-5.8).L(17.6,1.4).L(1.4,2),0,"#f3dcc4");[[7,1.5],[14,1.1]].forEach(function(e){solid(g,oval(e[0],-3,2*e[1]/1.3,1.9));fill(g,oval(e[0]+.5,-3.6,.6,.6),0,"#fff");line(g,M(e[0]-3,-5.4).L(e[0]+2.6,-4.8),1.5,0,{j:.2});});}}
  else if(t==="ombre"){q=M(-10,15).C(-24,3,-21,-25,2,-25).C(17,-25,20,-10,18,2).Q(16,13,8,18).Q(0,19,-10,15);line(g,q,2.4,1);fill(g,q,4);if(!HALO){[[6,1],[14,.8]].forEach(function(e){g.fillStyle="rgba(255,70,50,.35)";g.beginPath();g.arc(e[0],-3,5.4*e[1],0,T);g.fill();fill(g,M(e[0]-4*e[1],-5.4).Q(e[0],-3,e[0]+3.6*e[1],-2).Q(e[0],1,e[0]-4*e[1],-5.4),0,"#ff4a38");});}}
  else if(t==="capuche"){q=M(-10,14).C(-27,2,-22,-28,3,-27).C(17,-26,21,-14,19,-5).Q(8,-15,0,-10).Q(-6,-2,-2,14);line(g,q,2.4,1);fill(g,q,4);}
  else if(t==="chignon"){q=oval(-5,-25,6,6.4);shape(g,q,2,4);if(!HALO)line(g,M(-9,-20).L(0,-20.6),2.2,0,{c:PAPER});}
  if(k.boss&&!HALO&&t!=="crane"&&t!=="ombre"&&c.anim!=="sonne"&&c.anim!=="sol")[[7.4,1],[14.2,.8]].forEach(function(e){g.fillStyle="rgba(255,60,44,.42)";g.beginPath();g.arc(e[0],-2.6,5*e[1],0,T);g.fill();g.fillStyle="#ff4a38";g.beginPath();g.arc(e[0],-2.6,1.6,0,T);g.fill();});
  g.restore();}
function aHead(g,c,j){
  var wow=c.anim==="surpris"||c.anim==="sol"||c.anim==="sonne",mad=!wow&&c.anim!=="patrouille"&&c.anim!=="pause";
  g.save();g.translate(j.neck[0],j.neck[1]);g.rotate(j.lean*.7);var n=cap([1,3],12.4,[2,-9],12.4);line(g,n,2,1);fill(g,n,2);var co=M(-8,1).L(7.4,3.4).L(11.6,-3).L(-6,-5.6);line(g,co,1.3,1);fill(g,co,0);g.restore();
  g.save();g.translate(j.head[0],j.head[1]);g.rotate(j.tilt);
  var f=M(-8,12).C(-17,4,-16,-15,-1,-17).C(10,-18,15,-12,14.5,-5).L(18.4,1.6).Q(18.2,3.6,15.4,3.6).L(15,10).Q(13,16.4,6,16.4).Q(-3,16.8,-8,12);line(g,f,2.4,1);fill(g,f,0);
  if(HALO){g.restore();return;}
  shade(g,f,[[-14,6],[-2,4],[2,12],[16,11],[14,19],[-14,19]],1);
  var hr=M(-9,6).C(-20.4,2,-19.4,-18,-3,-21).C(8,-22.6,16.4,-18,15.2,-9.6).Q(8,-14.6,1,-11.4).Q(-3,-8,-3.4,-1).L(-6,-1).Q(-7,4,-9,6);fill(g,hr,4);line(g,hr,2,1);line(g,M(-12.4,-9).Q(-6,-18,6,-17.6),1.4,0,{c:PAPER});line(g,M(-9.6,-7).Q(-4,-14,5,-14.6),.9,0,{c:PAPER});
  shape(g,oval(-4.6,1.6,3,4),1.4,0);solid(g,oval(-4,1.8,1.6,1.7));var w=M(-4.8,4.4);for(var i=0;i<7;i++)w.L(-6.4-(i%2)*2.4,6+i*2);line(g,w,.9);
  var gl=wow?5.4:0;
  if(wow){shape(g,oval(7.4,-3.4,3.2,3.7),1.2,0);solid(g,oval(8.4,-3.4,1.1,1.4));shape(g,oval(13.8,-3.4,1.9,3.3),1.1,0);solid(g,oval(14.2,-3.4,.8,1.3));line(g,M(3,-10).Q(7,-12.6,10,-10.4),1.9);line(g,M(12.4,-10.4).L(15.4,-10.8),1.7);}
  else if(mad){line(g,M(2,-9.8).L(9.8,-6.4),2.4);line(g,M(12,-6.4).L(15.6,-9),2.2);}else{line(g,M(2,-8.4).L(9.4,-8.2),2);line(g,M(12,-8.2).L(15,-8.4),1.8);}
  line(g,M(-3,-1.6).L(4,-3.6+gl),1.7);
  solid(g,M(2.8,-5.6+gl).L(11.4,-5.7+gl).Q(12,1.6+gl,7.4,2+gl).Q(2.4,1.8+gl,2.8,-5.6+gl));solid(g,M(12,-5.7+gl).L(16.9,-5.6+gl).Q(17.4,1.4+gl,14.6,1.8+gl).Q(11.8,1.6+gl,12,-5.7+gl));
  line(g,M(5,-3.2+gl).L(8,-4+gl),1.3,0,{c:"#fff"});line(g,M(13.4,-3.4+gl).L(15.2,-3.9+gl),1.1,0,{c:"#fff"});
  if(wow)solid(g,oval(11.6,11,2,2.6));
  else if(mad){var s=M(4.8,7.2).Q(11,9.4,15.6,5.4).Q(14.8,12.6,9.6,12.4).Q(6.2,11.6,4.8,7.2);fill(g,s,0);line(g,s,1.5,1,{j:.35});line(g,M(6.4,9.8).Q(11,11,14.8,8.4),.8,0,{j:.3});line(g,M(9.4,8.8).L(9.4,12),.6,0,{j:.2});line(g,M(12,8.4).L(12.2,11.6),.6,0,{j:.2});}
  else line(g,M(8,8.8).Q(11,9.2,14.4,8),1.4);
  g.restore();
}
function torch(c){var j=joints(c),q=j.sB.q,x=j.sB.W[0]+Math.cos(q)*22,y=j.sB.W[1]+Math.sin(q)*22;return {x:c.x+x*c.dir,y:c.y+y,a:q};}
return {mk:mk,play:play,step:step,ninja:vite(ninja0),agent:vite(agent0),REG:REG,image:function(){TIC++;},torch:torch,joints:joints,NA:NA,AA:AA,
  k:{M:M,oval:oval,line:line,fill:fill,shape:shape,shade:shade,solid:solid,h:h,vn:vn,PAPER:PAPER,INK:INK,pat:function(n){return PAT[n][0];},init:function(g){if(!PAT)init(g);},seed:function(s,b){SID=s;BOIL=b||0;}}};
})();
