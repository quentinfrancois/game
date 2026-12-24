/* Bande-son : vrais enregistrements (sabres, coups, cris) et musiques en deux couches, calme et combat */
var Son=(function(){
"use strict";
var AC=window.AudioContext||window.webkitAudioContext,ac=null,sfx=null,zik=null,mst=null,plan=null,buf=null,dec=0,bq={},cours=null,muet=false,der={},att={},SJ=__SONS__,ZJ=__ZIK__,base="sons/";
function dbuf(ab){return new Promise(function(ok,ko){var p=ac.decodeAudioData(ab,ok,ko);if(p&&p.then)p.then(ok,ko);});}
function charge(n){if(!bq[n])bq[n]=fetch(base+n+".mp3?v=5").then(function(r){return r.arrayBuffer();}).then(dbuf).catch(function(){delete bq[n];return null;});return bq[n];}
function init(){if(ac||!AC)return;try{ac=new AC();mst=ac.createDynamicsCompressor();mst.threshold.value=-12;mst.ratio.value=5;mst.attack.value=.003;mst.release.value=.18;var v=ac.createGain();v.gain.value=.95;mst.connect(v);v.connect(ac.destination);sfx=ac.createGain();sfx.gain.value=muet?0:1;sfx.connect(mst);zik=ac.createGain();zik.gain.value=muet?0:.62;zik.connect(mst);
  charge("sons").then(function(b){if(!b)return;var d=b.getChannelData(0),i=0;while(i<d.length&&Math.abs(d[i])<.35)i++;dec=i/b.sampleRate-SJ.repere;if(Math.abs(dec)>.2)dec=0;buf=b;});if(plan){var p=plan;plan=null;theme(p);}}catch(e){ac=null;}}
function reveil(){init();if(ac&&ac.state!=="running")ac.resume();}
function joue(n,o){o=o||{};if(!ac||!buf||muet||ac.state!=="running")return;var l=SJ.s[n];if(!l)return;var t=ac.currentTime;if(att[n]&&t-att[n]<(o.mini||.035))return;att[n]=t;
  var k=Math.floor(Math.random()*l.length);if(l.length>1&&k===der[n])k=(k+1)%l.length;der[n]=k;var s=ac.createBufferSource(),g=ac.createGain(),r=(o.r||1)*(1+(Math.random()-.5)*(o.var==null?.09:o.var));s.buffer=buf;s.playbackRate.value=r;g.gain.value=o.v==null?1:o.v;s.connect(g);
  if(ac.createStereoPanner&&o.p){var p=ac.createStereoPanner();p.pan.value=Math.max(-.8,Math.min(.8,o.p));g.connect(p);p.connect(sfx);}else g.connect(sfx);s.start(t+(o.d||0),l[k][0]+dec,l[k][1]);}
/* musique : la couche de tambours est calée sur le thème et monte pendant les combats */
function boucle(b,d,g,t){var s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.3;s.loopEnd=.3+d;s.connect(g);s.start(t,.35);return s;}
function theme(n){if(!ac){plan=n;return;}if(cours&&cours.n===n)return;var v=cours;if(v){v.g.gain.cancelScheduledValues(ac.currentTime);v.g.gain.setTargetAtTime(0,ac.currentTime,.35);setTimeout(function(){v.s.forEach(function(x){try{x.stop();}catch(e){}});},1800);}cours=null;if(!n)return;Object.keys(bq).forEach(function(k){if(k!=="sons"&&k!==n&&k!==n+"-combat"&&k!=="boss"&&k!=="final"&&k!=="victoire")delete bq[k];});if(n!=="boss"&&n!=="final"){delete bq.final;}var c=cours={n:n,s:[],g:ac.createGain(),k:ac.createGain(),v:0};c.g.gain.value=0;c.k.gain.value=0;c.g.connect(zik);c.k.connect(c.g);
  Promise.all([charge(n),ZJ[n].c?charge(n+"-combat"):null]).then(function(b){if(cours!==c||!b[0])return;var t=ac.currentTime+.06,g=ac.createGain();g.gain.value=1;g.connect(c.g);c.s.push(boucle(b[0],ZJ[n].d,g,t));if(b[1])c.s.push(boucle(b[1],ZJ[n].c,c.k,t));c.g.gain.setTargetAtTime(1,t,.5);});}
function combat(v){if(!cours||cours.v===v)return;cours.v=v;cours.k.gain.setTargetAtTime(v?.95:0,ac.currentTime,v?.25:1.1);}
function jingle(n){theme(null);if(!ac||muet)return;charge(n).then(function(b){if(!b)return;var s=ac.createBufferSource(),g=ac.createGain();g.gain.value=.8;s.buffer=b;s.connect(g);g.connect(sfx);s.start();});}
function coupe(m){muet=m;if(ac){sfx.gain.value=m?0:1;zik.gain.value=m?0:.62;}}
return {reveil:reveil,joue:joue,theme:theme,combat:combat,jingle:jingle,coupe:coupe,pret:function(n){if(ac){charge(n);if(ZJ[n]&&ZJ[n].c)charge(n+"-combat");}},etat:function(){return {ac:ac&&ac.state,buf:!!buf,dec:dec,cours:cours&&cours.n,n:cours?cours.s.length:0};},pause:function(p){if(ac)p?ac.suspend():ac.resume();}};
})();
