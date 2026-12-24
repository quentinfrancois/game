/* ---------- agent secret ---------- */
function shoe(g,A0,f){g.save();g.translate(A0[0],A0[1]);g.rotate(f);var q=M(-6,-5).Q(-8,2,-7,7.2).L(18,7.2).Q(20,2,12,0).Q(6,-2,5,-5.6);line(g,q,2,1);fill(g,q,4);if(!HALO)line(g,M(8,1.4).Q(12.6,1.6,15.4,4),1.3,0,{c:PAPER});g.restore();}
function crease(g,a,b,o){if(!HALO)line(g,M(a[0]+o,a[1]).Q((a[0]+b[0])/2+o+1,(a[1]+b[1])/2,b[0]+o,b[1]),1.1,0,{c:"rgba(251,250,247,.75)"});}
function aLeg(g,q,far){shoe(g,q.A,q.f);limb(g,[[q.H,20,q.K,15,1],[q.K,15,mix(q.K,q.A,.95),13,.8]],2,far?4:3,4);if(!far){crease(g,mix(q.H,q.K,.25),mix(q.H,q.K,.95),2.4);crease(g,mix(q.K,q.A,.08),mix(q.K,q.A,.86),2);}}
function aArm(g,q,far){limb(g,[[mix(q.E,q.W,.6),9.6,mix(q.E,q.W,.95),8.8]],1.8,0,0);limb(g,[[q.S,16,q.E,12.4,.8],[q.E,12.4,mix(q.E,q.W,.78),11,.4]],2.1,far?4:3,4);if(!far)crease(g,mix(q.S,q.E,.2),mix(q.S,q.E,.9),1.6);}
function epee(g,W,q,k){g.save();g.translate(W[0],W[1]);g.rotate(q);
  var l=62*k,w=3.3*(.7+k*.3),b=M(8,-w).L(l-9,-w*.72).L(l,0).L(l-9,w*.72).L(8,w);line(g,b,1.7,1,{j:.35});fill(g,b,0,"#fff");if(!HALO){shade(g,b,[[6,0],[l,0],[l,8],[6,8]],2);line(g,M(10,0).L(l-12,0),.9,0,{j:.2});}
  var a=M(-13,-2.3).L(6,-2.3).L(6,2.3).L(-13,2.3);line(g,a,1.5,1,{j:.3});fill(g,a,4);shape(g,oval(-15.5,0,3,3),1.5,1,{j:.2});
  var r=M(5,-10).Q(8.6,-9,8.4,0).Q(8.6,9,5,10).L(3.6,9).L(4.2,0).L(3.6,-9);line(g,r,1.6,1,{j:.2});fill(g,r,2);g.restore();}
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
