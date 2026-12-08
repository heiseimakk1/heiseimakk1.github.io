/* ---------- 音楽の作り直し：風ノ旅ビト／アビス／Flower／ブレワイの手ざわり ----------
   ・主張しない。ピアノの単音が余韻を残し、チェロのような弦がゆっくり膨らんでは引く
   ・エンディングは専用の曲：静かな目覚め → 光が差す → 夜明けに向けて盛り上がり → 余韻 */
const _es={bus:null};
function esBus(){if(_es.bus)return _es.bus;const b=AC.createGain();b.gain.value=1;const dry=AC.createGain(),cv=AC.createConvolver(),wg=AC.createGain();dry.gain.value=.6;
  const len=AC.sampleRate*3.4|0,ir=AC.createBuffer(2,len,AC.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.2)}
  cv.buffer=ir;wg.gain.value=.9;b.connect(dry).connect(master);b.connect(cv).connect(wg).connect(master);_es.bus=b;return b}
/* ピアノ：やわらかい打鍵と長い余韻 */
function pnote(m,at,vel,dest){const f=mtof(m),o=AC.createOscillator(),o2=AC.createOscillator(),o3=AC.createOscillator(),g=AC.createGain(),lp=AC.createBiquadFilter(),d=Math.max(1.6,4.2-(m-48)*.04);
  o.type='sine';o.frequency.value=f;o2.type='triangle';o2.frequency.value=f*2;o3.type='sine';o3.frequency.value=f*3.01;
  const g2=AC.createGain(),g3=AC.createGain();g2.gain.value=.28;g3.gain.value=.07;lp.type='lowpass';lp.frequency.value=900+vel*3200;lp.Q.value=.3;
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.11*vel,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+d);
  o.connect(g);o2.connect(g2).connect(g);o3.connect(g3).connect(g);g.connect(lp).connect(dest||BGM.bus);[o,o2,o3].forEach(x=>{x.start(at);x.stop(at+d+.1)})}
/* 弦（チェロ／ヴァイオリン風）：ゆっくり立ち上がり、ゆるいビブラート */
function snote(m,at,dur,vol,dest,bright){const f=mtof(m),g=AC.createGain(),lp=AC.createBiquadFilter(),vib=AC.createOscillator(),vg=AC.createGain(),nodes=[];
  lp.type='lowpass';lp.frequency.setValueAtTime(500+(bright||0)*600,at);lp.frequency.linearRampToValueAtTime(900+(bright||0)*2200,at+dur*.6);lp.Q.value=.5;
  const att=Math.min(1.8,dur*.4),rel=Math.min(2.4,dur*.5);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+att);g.gain.setValueAtTime(vol,at+dur-rel);g.gain.linearRampToValueAtTime(0,at+dur);
  vib.frequency.value=4.8+Math.random()*.6;vg.gain.value=0;vg.gain.setValueAtTime(0,at);vg.gain.linearRampToValueAtTime(f*.0035,at+att+.6);vib.connect(vg);
  for(const dt of[-6,0,6]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;vg.connect(o.frequency);const og=AC.createGain();og.gain.value=.34;o.connect(og).connect(lp);o.start(at);o.stop(at+dur+.1);nodes.push(o)}
  lp.connect(g).connect(dest||BGM.bus);vib.start(at);vib.stop(at+dur+.1)}
function bell(m,at,vol,dest){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=mtof(m);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.01);g.gain.exponentialRampToValueAtTime(.0001,at+3.5);o.connect(g).connect(dest||BGM.bus);o.start(at);o.stop(at+3.6)}
function thump(at,vol,dest){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(92,at);o.frequency.exponentialRampToValueAtTime(34,at+.5);g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.0001,at+1.2);o.connect(g).connect(_es.bus||BGM.bus);o.start(at);o.stop(at+1.3)}

/* --- ふだんの曲：きらめきを「ピアノの短い旋律」に。和音が変わるたびにチェロがふくらむ --- */
bgmSpark=function(md){if(!AC||!BGM.bus)return;const n=AC.currentTime+.05,sc=md.sc,len=2+(Math.random()*3|0);let i=(Math.random()*sc.length)|0,at=n;
  for(let k=0;k<len;k++){const m=sc[i]+(Math.random()<.2?12:0);pnote(m,at,.5+Math.random()*.25,BGM.bus);at+=.55+Math.random()*.9;i=Math.max(0,Math.min(sc.length-1,i+(Math.random()<.55?1:-1)*(Math.random()<.7?1:2)))}
  if(Math.random()<.3)bell(sc[(Math.random()*sc.length)|0]+12,at+.3,.012,BGM.bus)};
const _bgmChord0=bgmChord;bgmChord=function(L,now){_bgmChord0(L,now);if(now||!AC||!BGM.bus)return;const ch=L.md.ch[(L.ci-1+L.md.ch.length)%L.md.ch.length],n=AC.currentTime+.2,r=ch[0]+12;
  if(L.md.pulse)return;snote(r,n,9+Math.random()*3,.018+L.md.sp*.03,BGM.bus,.2);if(ch[2]&&Math.random()<.6)snote(ch[2]+12,n+1.2,7,.012,BGM.bus,.3)};

/* --- エンディング専用の曲（D・Bm・G・A。66拍/分）。場面の長さに合わせて組んである ---
   0〜8秒  目覚め：低い弦とピアノの単音
   8〜17秒  水面へ：分散和音が少しずつ増える
   17秒〜   夜明け：旋律が入り、弦が増え、31〜38秒ごろに頂点
   44秒〜   主和音が長く残り、鐘が降りて静かに終わる */
function endScore(){if(!AC)return;try{if(AC.state!=='running')AC.resume()}catch(e){}const b=esBus(),t0=AC.currentTime+.4,B=60/66,bar=B*4;
  const CH={D:[50,57,62,66,69],A:[45,52,61,64,69],Bm:[47,54,62,66,71],G:[43,55,59,62,67]};
  const prog=['D','D','Bm','Bm','G','A','D','A','Bm','G','G','A','D','D'],vol=[.35,.35,.5,.55,.65,.7,.95,1,1.15,1.2,.85,.65,.55,.4];
  prog.forEach((nm,i)=>{const at=t0+i*bar,c=CH[nm],v=vol[i];
    snote(c[0],at,bar*1.15,.05*v,b,v*.4);snote(c[0]+12,at+.1,bar*1.1,.03*v,b,v*.5);
    if(i>=2){for(let k=1;k<c.length;k++)snote(c[k],at+k*.08,bar*1.1,.016*v*(i>=6?1.5:1),b,v*.8)}
    /* ピアノの分散和音：2小節目から密に */
    if(i<2){if(i===0){pnote(62,at+1.4,.45,b);pnote(69,at+3.4,.4,b);pnote(66,at+5.4,.4,b)}else{pnote(74,at+.8,.4,b);pnote(69,at+2.7,.38,b);pnote(62,at+5,.35,b)}}
    else if(i<6){const seq=[c[1],c[2],c[3],c[4]],n=i<4?4:8,st=bar/n;for(let k=0;k<n;k++)pnote(seq[k%4]+(k>=4?12:0),at+k*st,.38+v*.2,b)}
    else if(i<10){for(let k=0;k<8;k++)pnote([c[2],c[3],c[4],c[3]][k%4]-0+(k&1?12:0)*0,at+k*bar/8,.3+v*.12,b)}
    if(i===6||i===8)thump(at,.12*v,b);if(i===9)thump(at,.16,b);
    if(i>=8&&i<=9)for(const k of[0,1,2,3])bell(c[4]+12+(k%2)*5,at+k*B+.2,.012,b)});
  /* 旋律（ピアノ＋高い弦）：頂点に向かって音域が上がる */
  const MEL=[[6,0,69,1.5],[6,1.5,74,1],[6,2.5,78,1.5],[7,0,76,1.5],[7,1.5,73,1],[7,2.5,76,1.5],[8,0,74,1],[8,1,78,1],[8,2,83,2],[9,0,81,1.5],[9,1.5,79,1],[9,2.5,86,1.5],[10,0,78,2],[10,2,81,2],[11,0,76,2],[11,2,73,2],[12,0,74,6]];
  for(const[bi,bt,m,d]of MEL){const at=t0+bi*bar+bt*B,v=vol[bi];pnote(m,at,.55+.2*Math.min(1,v),b);snote(m,at,Math.max(1.6,d*B*1.1),.028*v,b,.9);if(bi>=8&&bi<=9)pnote(m-12,at,.4,b)}
  /* 余韻：鐘が降りて消える */
  [86,81,78,74,69,66,62].forEach((m,i)=>bell(m,t0+12.6*bar+i*.9,.016*(1-i*.1),b));
  _es.end=t0+prog.length*bar}
const _startEnding0=startEnding;startEnding=function(){_startEnding0();try{endScore()}catch(e){}};
function music(){}   // 旧エンディング曲は使わない
