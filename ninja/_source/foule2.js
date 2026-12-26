/* Les habitants des autres îles : fourrures, turbans, heaumes, fleurs, masques de renard, casques à cornes */
var chev0=cheveux;cheveux=function(x,y,z){var o=O,q,i;
  if(o.fourrure){q=M(x-22*z,y+12*z).C(x-34*z,y-20*z,x-14*z,y-34*z,x+2*z,y-32*z).C(x+22*z,y-32*z,x+26*z,y-10*z,x+20*z,y+4*z).L(x+13*z,y-10*z).Q(x,y-20*z,x-10*z,y-8*z).L(x-10*z,y+12*z);tr(q,o.fourrure,2.2);for(i=0;i<11;i++)f(oval(x-13*z+i*2.8*z,y-14*z-Math.sin(i/10*Math.PI)*7*z,4.6*z,4.2*z),"#fdf6ea");for(i=0;i<5;i++)f(oval(x-13*z,y-10*z+i*5*z,4.4*z,4*z),"#fdf6ea");return;}
  chev0(x,y,z);
  if(o.turban){q=M(x-18*z,y-6*z).C(x-24*z,y-26*z,x-4*z,y-36*z,x+4*z,y-34*z).C(x+22*z,y-32*z,x+20*z,y-12*z,x+17*z,y-7*z).Q(x,y-14*z,x-18*z,y-6*z);tr(q,o.turban,2.2);line(g,M(x-18*z,y-14*z).Q(x,y-24*z,x+17*z,y-13*z),1.6);line(g,M(x-16*z,y-22*z).Q(x+2*z,y-28*z,x+16*z,y-21*z),1.4);tr(oval(x+8*z,y-18*z,3.6*z,4*z),"#3fd6ff",1.5);tr(M(x-17*z,y-8*z).L(x-26*z,y+18*z).L(x-14*z,y+20*z).L(x-11*z,y-4*z),o.turban,1.8);}
  if(o.heaume){q=M(x-15*z,y+14*z).L(x-17*z,y-8*z).C(x-17*z,y-28*z,x+17*z,y-28*z,x+17*z,y-8*z).L(x+16*z,y+14*z).Q(x,y+22*z,x-15*z,y+14*z);tr(q,"#c8d0da",2.3);f(M(x-2*z,y-5*z).L(x+16.6*z,y-5*z).L(x+16.6*z,y+1*z).L(x-2*z,y+1*z),"#12141a");for(i=0;i<4;i++)K.solid(g,oval(x+3*z+i*3.6*z,y+8*z,.9*z,1.6*z));line(g,M(x-16*z,y-9*z).L(x+17*z,y-9*z),2.4,0,{c:"#e0b040",j:.1});tr(M(x-2*z,y-24*z).C(x-8*z,y-46*z,x-30*z,y-40*z,x-34*z,y-22*z).Q(x-20*z,y-28*z,x-2*z,y-24*z),o.heaume,1.9);}
  if(o.couronne){for(i=0;i<8;i++){var a=-15+i*4.4,b=-11-Math.sin(i/7*Math.PI)*8;tr(oval(x+a*z,y+b*z,4.4*z,4.4*z),["#ff6a8a","#ffd35a","#fff","#ff9a4a"][i%4],1.3);f(oval(x+a*z,y+b*z,1.5*z,1.5*z),"#ffe08a");}}
  if(o.roi){q=M(x-16*z,y-9*z).L(x-19*z,y-30*z).L(x-9*z,y-20*z).L(x,y-34*z).L(x+9*z,y-20*z).L(x+19*z,y-30*z).L(x+16*z,y-9*z).Q(x,y-14*z,x-16*z,y-9*z);tr(q,"#ffcf3a",2.2);[-9,0,9].forEach(function(k,j){tr(oval(x+k*z,y-15*z,2.6*z,2.6*z),["#d0293a","#3f8fe0","#2f9d4c"][j],1.2);});}
  if(o.cornes){[-1,1].forEach(function(s){tr(M(x+s*13*z,y-14*z).Q(x+s*28*z,y-18*z,x+s*27*z,y-38*z).Q(x+s*16*z,y-30*z,x+s*7*z,y-22*z),"#f4e8cc",1.9);});q=M(x-17*z,y-7*z).C(x-18*z,y-28*z,x+18*z,y-28*z,x+17*z,y-7*z).Q(x,y-13*z,x-17*z,y-7*z);tr(q,"#6a6470",2.2);line(g,M(x-17*z,y-9*z).Q(x,y-14*z,x+17*z,y-9*z),3,0,{c:"#ff7a2c",j:.1});}
  if(o.masque){q=M(x-14*z,y-12*z).L(x-13*z,y-34*z).L(x-2*z,y-18*z).L(x+7*z,y-18*z).L(x+16*z,y-34*z).L(x+17*z,y-10*z).Q(x+18*z,y+6*z,x+6*z,y+17*z).Q(x-10*z,y+8*z,x-14*z,y-12*z);tr(q,"#fffaf2",2.2);f(M(x-11*z,y-16*z).L(x-11*z,y-28*z).L(x-5*z,y-18*z),"#ff6a9a");f(M(x+10*z,y-18*z).L(x+14*z,y-28*z).L(x+14*z,y-14*z),"#ff6a9a");line(g,M(x-6*z,y-6*z).Q(x-1*z,y-1*z,x+3*z,y-3*z),3,0,{c:"#d0293a",j:.1});line(g,M(x+9*z,y-4*z).Q(x+12*z,y-2*z,x+15*z,y-7*z),3,0,{c:"#d0293a",j:.1});K.solid(g,oval(x+6*z,y+8*z,2*z,1.6*z));[0,1].forEach(function(j){line(g,M(x-9*z,y+2*z+j*4*z).L(x-3*z,y+3*z+j*4*z),1.4,0,{c:"#d0293a",j:.1});});}
  if(o.lampeF){tr(oval(x+3*z,y-20*z,6*z,6*z),"#ffe06a",1.8);f(oval(x+3*z,y-20*z,2.8*z,2.8*z),"#fff");}
  if(o.chapeau){tr(M(x-22*z,y-10*z).Q(x,y-20*z,x+24*z,y-10*z).Q(x,y-5*z,x-22*z,y-10*z),o.chapeau,2);tr(M(x-13*z,y-12*z).L(x-9*z,y-34*z).Q(x+2*z,y-40*z,x+12*z,y-32*z).L(x+14*z,y-12*z),o.chapeau,2);line(g,M(x-12*z,y-15*z).Q(x,y-20*z,x+14*z,y-15*z),3,0,{c:"#d0293a",j:.1});tr(M(x-8*z,y-22*z).Q(x-26*z,y-40*z,x-24*z,y-52*z).Q(x-10*z,y-44*z,x-5*z,y-24*z),"#fff",1.6);}
};
LC=170;HC=222;KC=1.02;
GENS=[
 {id:"trappeur",m:1,t:"h",p:P1,k:"#9a5a3a",k2:"#e8d8c0",k3:"#c88a60",m_:"carreaux",h:"#5a4a44",co:"court",fourrure:"#8a5a3c",ob:"sac",moust:1},
 {id:"dameneige",m:1,t:"f",p:P3,k:"#7ab8e8",k2:"#f0f6ff",k3:"#fff",m_:"pois",co:"court",fourrure:"#5a8ac0",ob:"lanterne",rit:1},
 {id:"petitneige",m:1,t:"h",p:P3,k:"#e05a5a",k2:"#fff",k3:"#ffd0d0",m_:"raies",h:"#4a5a7a",co:"court",fourrure:"#c84a4a",z:.7,tz:1.34,rit:1},
 {id:"pecheur",m:1,t:"h",p:"#c88a5a",k:"#3fb0a0",k2:"#ffd35a",k3:"#fff",m_:"vagues",nu:1,h:"#ffd35a",co:"court",couronne:1,ob:"palanche"},
 {id:"danseuse",m:1,t:"f",p:"#d89a6a",k:"#ff7a5a",k2:"#ffe08a",k3:"#fff0a0",m_:"fleurs",co:"chignon",couronne:1,ob:"eventail",rit:1},
 {id:"gamin",m:1,t:"h",p:"#d09060",k:"#ffd35a",k2:"#3fb0a0",k3:"#ff9a4a",m_:"pois",nu:1,h:"#3fb0a0",co:"court",z:.68,tz:1.34,ob:"moulinet",rit:1},
 {id:"nomade",m:1,t:"h",robe:1,p:"#c8905c",k:"#f0e2c0",k2:"#c8283a",k3:"#d8b878",m_:"raies",co:"",turban:"#3f68b8",barbe:1,cv:"#2a2226",ob:"baton"},
 {id:"marchande",m:1,t:"f",p:"#d8a070",k:"#a83a8a",k2:"#ffcf5a",k3:"#ffd0f0",m_:"pois",co:"chignon",turban:"#e8b030",ob:"panier"},
 {id:"chevalierP",m:1,t:"h",p:P1,k:"#aab6c4",k2:"#2f5ac8",k3:"#dfe6ee",m_:"",h:"#8a96a4",co:"court",heaume:"#d0293a",ob:"baton"},
 {id:"paysanne",m:1,t:"f",p:P3,k:"#4f8a5a",k2:"#f6e8d0",k3:"#c8e8c0",m_:"carreaux",co:"couettes",cv:"#c88a3a",ob:"panier",tab:"#fff8ea",rit:1},
 {id:"troubadour",m:1,t:"h",p:P1,k:"#8a3ab0",k2:"#ffcf5a",k3:"#d8a0f0",m_:"carreaux",h:"#d0293a",co:"court",cv:"#a86a34",chapeau:"#3f8a4a",rit:1},
 {id:"mineur",m:1,t:"h",p:"#d0a07a",k:"#6a4a3a",k2:"#ffb04a",k3:"#8a6a50",m_:"",h:"#3a3438",co:"court",cornes:1,barbe:2,cv:"#c8502a",ob:"sac"},
 {id:"kitsuneP",m:1,t:"f",p:P3,k:"#f6efff",k2:"#d0293a",k3:"#b090f0",m_:"vagues",co:"chignon",cv:"#f0f0fa",masque:1,ob:"lanterne"},
 {id:"esprit",m:1,t:"h",robe:1,p:"#d8fff4",k:"#7ad8d0",k2:"#3a6ab0",k3:"#d8fffa",m_:"vagues",co:"chauve",cv:"#5a8ac0",masque:1,z:.86},
 {id:"forgeronne",t:"f",p:"#d8a880",k:"#4a3a44",k2:"#ff8a2c",k3:"#6a5a64",m_:"",co:"chignon",cv:"#c83a2a",cornes:1,tab:"#8a5a34",ob:"marchand",parle:1},
 {id:"roi",t:"h",robe:1,p:P1,k:"#a81c34",k2:"#fff6e0",k3:"#ffcf5a",m_:"pois",co:"court",cv:"#e8e2da",barbe:2,roi:1,ob:"marchand",cs:"#d8d2c8"},
 {id:"doyenne",t:"f",p:P2,k:"#5a78a8",k2:"#f0f6ff",k3:"#c8dcf0",m_:"vagues",co:"court",fourrure:"#6a5a8a",ob:"marchand",rit:1,vieux:1},
 {id:"cheffe",t:"f",p:"#c8885a",k:"#ffb03a",k2:"#d0293a",k3:"#fff",m_:"fleurs",co:"chignon",couronne:1,ob:"marchand",parle:1},
 {id:"vizir",t:"h",robe:1,p:"#c08850",k:"#2f8a7a",k2:"#ffcf5a",k3:"#8ad8c8",m_:"carreaux",co:"",turban:"#fff3d8",barbe:2,cv:"#3a2a24",ob:"marchand"},
 {id:"sage",t:"h",robe:1,p:P3,k:"#6a4ab0",k2:"#8affe8",k3:"#c8a8ff",m_:"pois",co:"chauve",cv:"#fff",barbe:2,masque:0,ob:"marchand",lampeF:1,cs:"#fff"}];
