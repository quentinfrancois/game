/* 30 niveaux : 10 lieux, 3 chapitres. Chaque lettre du parcours pose un élément. */
var Niveaux=(function(){
var LIEU=[["Forêt de bambous","aube","grass"],["Marché aux lanternes","marche","concrete"],["Dojo du vieux maître","aube","wood"],["Jardin des cerisiers","aube","grass"],["Port des jonques","ombre","wood"],["Temple sous la neige","ombre","snow"],["Grotte aux cristaux","ombre","concrete"],["Forge du volcan","fureur","concrete"],["Palais des masques","marche","wood"],["Citadelle du Shogun","fureur","concrete"]];
var CH=["L’aube","La tempête","La lune de sang"],ORD=[[0,1,2,3,4,5,6,7,8,9],[3,0,4,6,2,1,7,5,9,8],[5,2,6,1,0,8,3,4,7,9]];
/* A agent  R rônin  K kunoichi  L lancier  T archer  O ombre  C colosse  E élite | g patrouille  e embuscade (vagues)  p pics  l lame  f masque-archer  s stalactite  v jet de feu  c caisse  j jarres  t trésor au plafond  * autel */
var SUITE=[
"g:A j c p e:A,AA * g:AA l t j e:AA,RA * p g:R c j e:RA,RA m",
"g:AA l j p e:RA,RA * t c g:RR l2 j e:RR,AAA * f g:KA p e:KR,RAA",
"g:RK l2 j e:KK,RRA * f c t g:RR p j e:KR,RRK * l2 g:KK f j e:RRA,KKR",
"g:RT p2 j e:KT,RK * l2 c g:LR t j e:LK,RAT * f p g:KL j e:LR,EA"];
var CAL={"5":[2,-0.4],"6":[0,-0.2],"7":[0,-0.7],"8":[2,0.1],"9":[1,-0.9],"10":[1,-0.4],"11":[1,-0.4],"12":[2,-0.4],"13":[0,-0.9],"14":[1,-1.2],"15":[2,1.1],"16":[0,-0.9],"17":[2,0.5],"18":[1,-0.4],"19":[2,0.5],"20":[1,-0.4],"21":[1,-0.4],"22":[1,0.5],"23":[2,-0.9],"24":[2,-2.0],"25":[0,-0.4],"26":[0,-0.9],"27":[0,-0.4],"28":[1,-1.4],"29":[2,-0.9],"30":[0,0]};/*CAL*/
/* poids de chaque adversaire : le total par vague grandit doucement de niveau en niveau */
var PO={A:1,R:1.6,K:1.8,L:1.9,T:1.4,O:2.2,C:3.2,E:3.1},DISPO=[[5,"RKLTKL"],[6,"RKLTC"],[7,"KLTCO"],[9,"KLTCOE"],[99,"RKLTOCE"]];
function rnd(n){return function(){n=(n*16807)%2147483647;return n/2147483647;};}
function suite(n){if(n<=4)return SUITE[n-1];var q0=CAL[n]||[0,0],r=rnd(n*4133+7+q0[0]*977),t=DISPO.filter(function(d){return n<=d[0];})[0][1],p=[],k=n-4,fin=n%10===0?.35:0,pt=["l2","p2","f",n>7?"v2":"l2","s2","p","l"+(n>15?3:2),"v"+(n>18?3:2),"s"+(n>14?3:2)],i,a;
  function groupe(b){var s="",q=0;while(s.length<5){var c=t[Math.floor(r()*t.length)],m=PO[c];if(q+m>b+.45){c="";for(var z in PO)if(t.indexOf(z)>=0&&q+PO[z]<=b+.45&&(!c||PO[z]>PO[c]))c=z;if(!c)break;m=PO[c];}if((c==="C"&&s.indexOf("C")>=0&&n<24)||(c==="E"&&s.split("E").length>(n<22?1:2))){t2++;if(t2>30)break;continue;}s+=c;q+=m;}return s||"R";}
  var t2=0;function tr(){return pt[Math.floor(r()*pt.length)];}
  for(a=0;a<3;a++){var B=3.0+3.0*Math.pow(k/26,.8)+a*.3+fin+q0[1];p.push("g:"+groupe(B));p.push(tr());if(n>13||a===1)p.push(tr());p.push("j");var w=[],nb=2+(a===2?1:0)+(n>20&&a===1?1:0);for(i=0;i<nb;i++){t2=0;w.push(groupe(B-.5+i*.5));}p.push("e:"+w.join(","));if(a<2){p.push("*");if(a===0){p.push("t");p.push("c");}p.push(tr());}}return p.join(" ");}
/* chaque mission finit par un boss ; avant lui : combats, ou course d'agilité une fois sur cinq */
var TYPES=["boss","combat","agilite","combat","combat"],NTYPE={boss:"Boss",combat:"Combat et boss",agilite:"Course et boss"};
function type(n){return TYPES[n%5];}
function info(n){var c=Math.floor((n-1)/10),l=ORD[c][(n-1)%10],L=LIEU[l];return {n:n,type:type(n),ntype:NTYPE[type(n)],c:c,ch:CH[c],l:l,lieu:L[0],nom:L[0]+(c===1?", dans la tempête":c===2?", sous la lune de sang":""),zik:c===2&&L[1]==="aube"?"ombre":L[1],pas:L[2]};}
var ENIG=[["J’ai une carapace et je ne suis jamais pressée. Qui suis-je ?","Tortue","Renard","Grue"],["Plus je sèche, plus je suis mouillée. Qui suis-je ?","Serviette","Pluie","Mer"],["Je tombe sans jamais me faire mal. Qui suis-je ?","Neige","Sabre","Ninja"],["Quel dessin est au centre du drapeau du Japon ?","Soleil","Fleur","Dragon"],["Deux samouraïs ont chacun deux katanas. Combien de katanas ?","4","2","3"],["J’ai des dents mais je ne mords jamais. Qui suis-je ?","Peigne","Tigre","Loup"],["Comment dit-on merci en japonais ?","Arigato","Konnichiwa","Sayonara"],["Comment dit-on bonjour en japonais ?","Konnichiwa","Arigato","Sushi"],["La nuit, je change de forme chaque jour. Qui suis-je ?","Lune","Étoile","Lanterne"],["Je monte et je descends sans jamais bouger. Qui suis-je ?","Escalier","Oiseau","Vent"],["Quelle est la plus haute montagne du Japon ?","Mont Fuji","Mont Blanc","Everest"],["Trois ninjas battent trois ennemis chacun. Combien d’ennemis ?","9","6","3"],["Plus il y en a, moins on y voit. Qui suis-je ?","Brouillard","Lanterne","Étoile"],["Je cours dans la vallée mais je n’ai pas de jambes. Qui suis-je ?","Rivière","Cheval","Ninja"],["Je suis plein de trous mais je garde l’eau. Qui suis-je ?","Éponge","Seau","Tambour"],["Il faut me casser avant de se servir de moi. Qui suis-je ?","Œuf","Arc","Masque"],["Cinq ninjas ont deux étoiles chacun. Combien d’étoiles ?","10","7","12"],["Je grandis sans être vivant et l’eau me tue. Qui suis-je ?","Feu","Arbre","Glace"],["J’ai un chapeau et un pied, mais ni tête ni chaussure.","Champignon","Samouraï","Montagne"],["Qu’est-ce qui monte et ne redescend jamais ?","L’âge","La pluie","Le soleil"],["Combien de pattes ont deux chevaux ?","8","4","6"],["Comment s’appelle le sabre du samouraï ?","Katana","Kimono","Sumo"],["Comment s’appelle l’habit traditionnel du Japon ?","Kimono","Katana","Judo"],["Quelle est la capitale du Japon ?","Tokyo","Pékin","Séoul"],["J’ai huit bras et je vis dans la mer. Qui suis-je ?","Pieuvre","Requin","Tortue"],["Comment compte-t-on un, deux, trois en japonais ?","Ichi ni san","Uno dos tres","One two three"],["Quel plat japonais mélange riz et poisson ?","Sushi","Pizza","Crêpe"],["Je brille le jour et je dors la nuit. Qui suis-je ?","Soleil","Lune","Lanterne"],
["J’ai des feuilles mais je ne suis pas un arbre. Qui suis-je ?","Livre","Nuage","Pont"],["Plus on m’enlève de terre, plus je grandis. Qui suis-je ?","Trou","Colline","Château"],["J’ai des aiguilles mais je ne couds pas. Qui suis-je ?","Horloge","Tailleur","Poisson"],["Quel animal porte sa maison sur son dos ?","Escargot","Renard","Singe"],["Je suis blanc en l’air et jaune quand je tombe. Qui suis-je ?","Œuf","Neige","Citron"],["On me prend sans me toucher. Qui suis-je ?","Photo","Sabre","Pomme"],["J’ai un œil mais je ne vois rien. Qui suis-je ?","Aiguille","Dragon","Hibou"],["Combien de jours y a-t-il dans deux semaines ?","14","12","16"],["Quel fruit porte le nom d’une couleur ?","Orange","Banane","Raisin"],["Je suis toujours devant toi mais tu ne me vois jamais. Qui suis-je ?","L’avenir","Le nez","Le vent"],["Quel arbre fleurit en rose au printemps au Japon ?","Cerisier","Sapin","Bambou"],["Avec quoi mange-t-on au Japon ?","Baguettes","Marteau","Éventail"],["Quel animal rapporte l’argent en levant la patte au Japon ?","Chat","Chien","Singe"],["Comment s’appelle le combat de très gros lutteurs ?","Sumo","Karaté","Origami"],["Comment s’appelle l’art de plier le papier ?","Origami","Sumo","Haïku"],["Je m’ouvre quand la pluie tombe. Qui suis-je ?","Parapluie","Bateau","Lune"],["J’ai quatre pattes mais je ne marche pas. Qui suis-je ?","Table","Cheval","Chat"],["Qu’est-ce qui a un cou mais pas de tête ?","Bouteille","Girafe","Tortue"],["Quand je suis chaud, on dit que je suis frais. Qui suis-je ?","Pain","Glace","Neige"],["Combien de côtés a un triangle ?","3","4","5"],["Un samouraï a 10 étoiles et en lance 4. Combien en reste-t-il ?","6","5","7"],["Quel métal faut-il chauffer pour forger un sabre ?","Fer","Or","Bois"],["Je fais le tour de la maison sans bouger. Qui suis-je ?","Mur","Chien","Vent"],["Quel est le bruit d’un gong ?","Dong","Miaou","Tic tac"],["Combien font trois fois quatre ?","12","7","14"]],G=0;
var GC=["#d62c40","#2f7fd6","#e2a90f","#2f9d4c"],GK=["火","水","金","木"],SY=["日","月","山","波"];
function vide(n){return {n:n,W:0,crates:[],pits:[],lames:[],masques:[],jets:[],stal:[],foes:[],arenes:[],herses:[],jarres:[],pieces:[],autels:[],plats:[],tonn:[],gongs:[],enig:[],lieux:[]};}
function salleBoss(o,x){o.herses.push({x:x+40,o:1});o.boss={x0:x+40,x1:x+1010};o.W=x+1060;o.porte=o.W-84;return o;}
function ferme(o,x){o.herses.push({x:1e6,o:1});o.boss={x0:1e6,x1:1e6+900};o.porte=x;o.W=x+260;return o;}
/* parcours d'agilité : fosses, radeaux, lames, tonneaux, presque pas d'ennemis */
function agile(n){var o=vide(n),r=rnd(n*733+19),x=560,k=0,M=["p","l","r","t","s","v","p2","r2","l2"],nb=11+Math.min(9,Math.floor(n/3)),der="",i,m,w;
  for(k=0;k<nb;k++){do m=M[Math.floor(r()*Math.min(M.length,5+Math.floor(n/3)))];while(m===der);der=m;
    if(k===Math.floor(nb/3)||k===Math.floor(nb*2/3)){o.autels.push({x:x+70});x+=200;}
    if(m[0]==="p"){for(i=0;i<(m[1]?3:2);i++){w=150+Math.round(r()*40)+Math.min(50,n*2);o.pits.push([x+20,x+20+w]);for(var z=0;z<4;z++)o.pieces.push([x+20+w*(z+1)/5,FL-130-(z===1||z===2?34:0)]);x+=w+120;}x+=30;}
    else if(m[0]==="r"){w=m[1]?620:430;o.pits.push([x+20,x+20+w]);if(m[1]){o.plats.push({x0:x+20,x1:x+20+w/2+10,w:128,per:210-n*2,ph:0},{x0:x+20+w/2-10,x1:x+20+w,w:128,per:190-n*2,ph:2.4});}else o.plats.push({x0:x+20,x1:x+20+w,w:138,per:240-n*3,ph:r()*6});for(z=0;z<6;z++)o.pieces.push([x+60+z*(w-80)/5,FL-96]);x+=w+150;}
    else if(m[0]==="l"){for(i=0;i<(m[1]?6:4);i++){o.lames.push({x:x+50,ph:i*(m[1]?26:38),y:0});x+=104;}x+=70;}
    else if(m==="v"){for(i=0;i<5;i++){o.jets.push({x:x+44,ph:i*40});x+=96;}x+=70;}
    else if(m==="s"){for(i=0;i<6;i++)o.stal.push({x:x+50+i*86,h:60+Math.round(r()*24),st:0,k:0,y:0});x+=590;}
    else if(m==="t"){o.tonn.push({x0:x,x1:x+760,per:Math.max(46,92-n*1.5)});for(z=0;z<8;z++)o.pieces.push([x+80+z*80,FL-(z%2?100:30)]);x+=820;}
    if(k%3===1){for(i=0;i<3;i++)o.jarres.push({x:x+i*46,v:i%3});x+=170;}
  }o.autels.push({x:x+70});return salleBoss(o,x+230);}
/* énigmes de la salle d'entraînement : une salle après l'autre, sans fin. v : genre voulu ou "" ; k : numéro de la salle */
var GENRES=["echo","devinette","statues","ordre","calcul"];
function salle(v,k){var r=rnd((k+1)*7919+31+G*97),i,j,q,a,b,c,t=v||GENRES[(k+G)%5],g={type:t,x0:0,x1:1240,st:0,k:0,h:[0,1],g0:0,lit:-1,rep:0,val:[]},go=[],o={g:g,gongs:go},d=Math.min(9,Math.floor(k/(v?1:2)));for(i=0;i<5;i++)r();
  function mel(l){for(var z=l.length-1;z>0;z--){var y=Math.floor(r()*(z+1)),w=l[z];l[z]=l[y];l[y]=w;}return l;}
  function choix(l,sol){g.n=l.length;g.sol=sol;l.forEach(function(x,z){go.push({x:620+(z-(l.length-1)/2)*230,pr:[36,64,36,64][z],c:GC[z%4],lab:"",txt:x});});}
  if(t==="echo"){g.n=4;g.rounds=[3+Math.floor(d/2),4+Math.floor(d/2)];g.seq=[];for(j=0;j<12;j++)g.seq.push(j?(g.seq[j-1]+1+Math.floor(r()*3))%4:Math.floor(r()*4));for(j=0;j<4;j++)go.push({x:320+j*200,pr:[26,66,26,66][j],c:GC[j],lab:GK[j]});}
  else if(t==="devinette"){a=ENIG[(k*(v?1:7)+G*5+G)%ENIG.length];q=mel([1,2,3]);g.txt=a[0];choix(q.map(function(z){return a[z];}),q.indexOf(1));}
  else if(t==="calcul"){a=2+Math.floor(r()*(5+d*2));b=1+Math.floor(r()*(5+d*2));var op=r();if(op<.4||d<1){c=a+b;g.txt=a+" + "+b+" = ?";}else if(op<.7){if(b>a){c=a;a=b;b=c;}c=a-b;g.txt=a+" − "+b+" = ?";}else{a=2+Math.floor(r()*(3+d*.8));b=2+Math.floor(r()*(3+d*.8));c=a*b;g.txt=a+" × "+b+" = ?";}q=[c];while(q.length<3){j=Math.max(0,c+(r()<.5?-1:1)*(1+Math.floor(r()*4)));if(q.indexOf(j)<0)q.push(j);}q=mel(q);choix(q.map(String),q.indexOf(c));}
  else if(t==="ordre"){g.n=Math.min(7,4+Math.floor(d/2));q=[];while(q.length<g.n){j=1+Math.floor(r()*(9+d*5));if(q.indexOf(j)<0)q.push(j);}g.val=q;g.ord=q.map(function(z,y){return y;}).sort(function(x,y){return q[x]-q[y];});for(j=0;j<g.n;j++)go.push({x:620+(j-(g.n-1)/2)*Math.min(200,960/g.n),pr:[24,70][j%2],c:"#d62c40",lab:String(q[j]),cib:1});}
  else{g.n=d>3?4:3;g.but=[Math.floor(r()*4)];for(j=0;j<g.n-1;j++)g.but.push((g.but[j]+1+Math.floor(r()*3))%4);g.val=g.but.map(function(z){return (z+1+Math.floor(r()*3))%4;});for(j=0;j<g.n;j++)go.push({x:620+(j-(g.n-1)/2)*220,pr:[34,60,34,60][j],c:"#8d857b",lab:"",stat:1});}
  return o;}
/* lieux hors mission */
function special(m){var o=vide(1);
  if(m==="champions"){o.arenes=[{x0:240,x1:1140,v:["!","!","!","!","!"],st:0,h:[0,1]}];o.herses=[{x:240,o:1},{x:1140,o:1}];ferme(o,1e6);o.W=1380;}
  else{ferme(o,1e6);o.W=m==="dojo"||m==="cibles"?1300:m==="enigmes"?1240:1200;if(m==="enigmes")o.herses.push({x:1e6,o:1});}return o;}
/* nom, décor, musique, bruit des pas, phrase d'accueil */
var SPEC={dojo:["Mannequins",11,"marche","wood","Frappe un maximum de mannequins"],cibles:["Cibles",11,"marche","wood","Les dorées valent plus, laisse les bleues"],enigmes:["Énigmes",11,"aube","wood","Trois erreurs et c’est fini"],duel:["Combat entre coéquipiers",11,"fureur","wood","Le dernier debout gagne"],champions:["Arène des champions",8,"fureur","wood","Cinq champions à battre"]};
function infoS(m){var q=SPEC[m];return {n:0,type:m,ntype:"",c:0,ch:"",l:q[1],lieu:q[0],nom:q[0],zik:q[2],pas:q[3],acc:q[4]};}
function faire(n){var ty=type(n);if(ty==="agilite")return agile(n);
  var o={n:n,W:0,crates:[],pits:[],lames:[],masques:[],jets:[],stal:[],foes:[],arenes:[],herses:[],jarres:[],pieces:[],autels:[],plats:[],tonn:[],gongs:[],enig:[],lieux:[]},x=560,r=rnd(n*911+5+(CAL[n]?CAL[n][0]:0));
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
  return salleBoss(o,x);}
var FL=330,CE=24;
return {salle:salle,faire:faire,info:info,infoS:infoS,special:special,type:type,graine:function(v){G=v|0;},NTYPE:NTYPE,SY:SY,suite:suite,CH:CH,CAL:CAL,N:30};
})();
