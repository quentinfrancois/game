function pop(a,life){var o=a<9?1.12-Math.pow(1-a/9,2):1+.12*Math.max(0,1-(a-9)/6);return Math.max(.01,o)*(life<7?life/7:1);}
function bubble(g,b){
  g.save();g.translate(b.x,b.y);var p=pop(b.a,b.l);g.scale(p,p);K.seed(700,Math.floor(b.a/8));var tr=Math.sin(b.a*.9)*(b.a<26?1.1:0),q;
  if(b.k==="dice"){q=M(-8,24).C(-4,16,0,8,0,0).C(5,10,10,20,20,23).C(62,25,104,38,104,66).C(104,98,52,112,0,112).C(-60,112,-106,98,-105,66).C(-104,36,-56,27,-8,24);
    fill(g,q,0,"#fff");line(g,q,3.6,1,{c:INK,j:.8});g.translate(-79+tr,34);g.scale(1.58,1.58);g.fillStyle=INK;g.fill(pD,"evenodd");
  }else{var s=b.s;g.scale(s,1);q=M(0,0).C(12,-4,26,-10,30,-22).C(33,-50,30,-90,31,-112).C(34,-134,82,-134,85,-112).C(88,-40,88,60,86,140).C(84,166,34,166,32,140).C(30,90,32,50,30,24).C(26,10,12,6,0,0);
    fill(g,q,0,"#fff");line(g,q,3,1,{c:INK,j:.8});g.translate(58,-120);g.scale(s,1);g.translate(-15+tr,0);g.fillStyle=g.strokeStyle=INK;g.lineJoin="round";g.lineWidth=.75;g.scale(1,1.015);g.fill(pK,"evenodd");g.stroke(pK);
  }g.restore();}
