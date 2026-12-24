/* 30 niveaux : 10 lieux, 3 chapitres. Chaque lettre du parcours pose un élément. */
var Niveaux=(function(){
var LIEU=[["Forêt de bambous","aube","grass"],["Marché aux lanternes","marche","concrete"],["Dojo du vieux maître","aube","wood"],["Jardin des cerisiers","aube","grass"],["Port des jonques","ombre","wood"],["Temple sous la neige","ombre","snow"],["Grotte aux cristaux","ombre","concrete"],["Forge du volcan","fureur","concrete"],["Palais des masques","marche","wood"],["Citadelle du Shogun","fureur","concrete"]];
var CH=["L’aube","La tempête","La lune de sang"],ORD=[[0,1,2,3,4,5,6,7,8,9],[3,0,4,6,2,1,7,5,9,8],[5,2,6,1,0,8,3,4,7,9]];
/* A agent  R rônin  K kunoichi  L lancier  T archer  O ombre  C colosse  E élite | g patrouille  e embuscade (vagues)  p pics  l lame  f masque-archer  s stalactite  v jet de feu  c caisse  j jarres  t trésor au plafond  * autel */
var SUITE=[
"g:A j c p e:A,AA * g:AA l t j e:AA,RA * p g:R c j e:RA,RA m",
"g:AA l j p e:RA,RA * t c g:RR l2 j e:RR,AAA * f g:KA p e:KR,RAA",
"g:RK l2 j e:KK,RRA * f c t g:RR p j e:KR,RRK * l2 g:KK f j e:RRA,KKR",
"g:RT p2 j e:KT,RRK * l2 c g:LR t j e:LK,RRT * f p g:KLT j e:LRK,EK"];
var CAL={"5":[3,0.9],"6":[1,0.3],"7":[1,-0.9],"8":[2,-0.9],"9":[2,-0.9],"10":[1,0.9],"11":[1,-0.9],"12":[1,-0.9],"13":[1,-0.9],"14":[1,0.9],"15":[3,-0.3],"16":[0,-0.9],"17":[3,-0.9],"18":[2,-0.9],"19":[3,-0.9],"20":[3,-0.9],"21":[1,-0.9],"22":[3,-0.9],"23":[2,-0.9],"24":[3,-0.3],"25":[0,-0.9],"26":[3,-0.3],"27":[1,0.3],"28":[1,-0.3],"29":[0,-0.3],"30":[0,-0.3]};/*CAL*/
/* poids de chaque adversaire : le total par vague grandit doucement de niveau en niveau */
var PO={A:1,R:1.6,K:1.8,L:1.9,T:1.4,O:2.2,C:3.2,E:3.1},DISPO=[[5,"RKLTKL"],[6,"RKLTC"],[7,"KLTCO"],[9,"KLTCOE"],[99,"RKLTOCE"]];
function rnd(n){return function(){n=(n*16807)%2147483647;return n/2147483647;};}
function suite(n){if(n<=4)return SUITE[n-1];var q0=CAL[n]||[0,0],r=rnd(n*4133+7+q0[0]*977),t=DISPO.filter(function(d){return n<=d[0];})[0][1],p=[],k=n-4,fin=n%10===0?.35:0,pt=["l2","p2","f",n>7?"v2":"l2","s2","p","l"+(n>15?3:2),"v"+(n>18?3:2),"s"+(n>14?3:2)],i,a;
  function groupe(b){var s="",q=0;while(s.length<5){var c=t[Math.floor(r()*t.length)],m=PO[c];if(q+m>b+.45){c="";for(var z in PO)if(t.indexOf(z)>=0&&q+PO[z]<=b+.45&&(!c||PO[z]>PO[c]))c=z;if(!c)break;m=PO[c];}if((c==="C"&&s.indexOf("C")>=0&&n<24)||(c==="E"&&s.split("E").length>(n<22?1:2))){t2++;if(t2>30)break;continue;}s+=c;q+=m;}return s||"R";}
  var t2=0;function tr(){return pt[Math.floor(r()*pt.length)];}
  for(a=0;a<3;a++){var B=3.9+2.55*Math.pow(k/26,.55)+a*.3+fin+q0[1];p.push("g:"+groupe(B));p.push(tr());if(n>13||a===1)p.push(tr());p.push("j");var w=[],nb=2+(a===2?1:0)+(n>20&&a===1?1:0);for(i=0;i<nb;i++){t2=0;w.push(groupe(B-.5+i*.5));}p.push("e:"+w.join(","));if(a<2){p.push("*");if(a===0){p.push("t");p.push("c");}p.push(tr());}}return p.join(" ");}
function info(n){var c=Math.floor((n-1)/10),l=ORD[c][(n-1)%10],L=LIEU[l];return {n:n,c:c,ch:CH[c],l:l,lieu:L[0],nom:L[0]+(c===1?", dans la tempête":c===2?", sous la lune de sang":""),zik:c===2&&L[1]==="aube"?"ombre":L[1],pas:L[2]};}
function faire(n){
  var o={n:n,W:0,crates:[],pits:[],lames:[],masques:[],jets:[],stal:[],foes:[],arenes:[],herses:[],jarres:[],pieces:[],autels:[]},x=560,r=rnd(n*911+5+(CAL[n]?CAL[n][0]:0));
  suite(n).split(" ").forEach(function(k){var m=k[0],q=k[1]===":"?0:+(k.slice(1)||1),i,w;
    if(m==="m")x+=160;
    else if(m==="j"){for(i=0;i<3;i++)o.jarres.push({x:x+40+i*46,v:Math.floor(r()*3)});x+=230;}
    else if(m==="c"){w=56+Math.round(r()*14);o.crates.push([x+30,72,w]);for(i=0;i<3;i++)o.pieces.push([x+44+i*22,FL-w-26]);x+=210;}
    else if(m==="p"){for(i=0;i<q;i++){w=112+Math.round(r()*20)+Math.min(40,n*2);o.pits.push([x+20,x+20+w]);for(var z=0;z<3;z++)o.pieces.push([x+20+w*(z+1)/4,FL-118-(z===1?26:0)]);x+=w+(i<q-1?150:130);}}
    else if(m==="l"){for(i=0;i<q;i++){o.lames.push({x:x+50,ph:i*44+Math.floor(r()*20),y:0});x+=118;}x+=60;}
    else if(m==="v"){for(i=0;i<q;i++){o.jets.push({x:x+44,ph:i*52});x+=104;}x+=70;}
    else if(m==="s"){for(i=0;i<q;i++){o.stal.push({x:x+50+i*92,h:60+Math.round(r()*24),st:0,k:0,y:0});}x+=q*92+90;}
    else if(m==="f"){o.masques.push({x:x+520,x0:x,k:40,hp:3});x+=600;}
    else if(m==="t"){for(i=0;i<9;i++)o.pieces.push([x+30+i*44,CE+66]);o.pieces.push([x+30+9*44,CE+66,"rouleau"]);x+=230;}
    else if(m==="*"){o.autels.push({x:x+70});x+=190;}
    else if(m==="g"){w=k.slice(2);var L0=300+w.length*90;for(i=0;i<w.length;i++)o.foes.push({t:w[i],a:x+20,b:x+L0,x:x+L0*(i+1)/(w.length+.6),dir:r()<.7?-1:1});x+=L0+90;}
    else if(m==="e"){o.arenes.push({x0:x,x1:x+900,v:k.slice(2).split(","),st:0});o.herses.push({x:x,o:1},{x:x+900,o:1});o.arenes[o.arenes.length-1].h=[o.herses.length-2,o.herses.length-1];x+=980;}
  });
  o.herses.push({x:x+40,o:1});o.boss={x0:x+40,x1:x+1010};o.W=x+1060;o.porte=o.W-84;return o;}
var FL=330,CE=24;
return {faire:faire,info:info,suite:suite,CH:CH,CAL:CAL,N:30};
})();
