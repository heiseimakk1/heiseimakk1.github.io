/* ---------- エンディング再設計：赤い魂の群れ→青い光→四方へ散る／小魚は喜んで寄り添う／感情を盛り上げる音楽 ---------- */
const ES={souls:[],hist:[],on:false,sc:-1,scT:0,scatter:0,btn:false,fishAt:0};
const ES_N=100;
function esSeed(h,rx,ry){/* 群れを作る。履歴はクジラの真下へ一直線に敷いておく */
  ES.hist.length=0;for(let i=0;i<260;i++)ES.hist.push({x:h.x,y:h.y+i*1.3});
  for(let i=0;i<ES_N;i++){const s=ES.souls[i]||(ES.souls[i]={});
    s.lag=14+i*1.55+Math.random()*4;s.amp=5+(i*37%11)*2.2;s.ph=Math.random()*6.28;s.sp=.6+Math.random()*.9;s.tw=Math.random()*6.28;
    s.x=rx(i);s.y=ry(i);s.vx=0;s.vy=0;s.a=0;s.show=false;s.dead=0;s.out=false}}
function esProgress(){/* 0=赤 → 1=青 */
  if(EN.sc===0)return Math.min(.35,EN.t/8.4*.35);
  if(EN.sc===1)return .35+.65*Math.min(1,(EN.t-EN.t0)/9);return 1}
function esColor(q,j){const a=Math.max(0,Math.min(1,q+j));/* 赤→桃→青白 */
  const v=(j*83|0)%3,b=a>.5?(a-.5)*2:0;/* 青は水色・白青・淡い紫が混ざる */
  const bl=v===0?[110,215,255]:v===1?[170,235,255]:[150,160,255];
  return[255-a*130+(bl[0]-125)*b|0,60+a*130+(bl[1]-190)*b|0,50+a*205+(bl[2]-255)*b|0]}
{const _se=startEnding;startEnding=function(){_se.apply(this,arguments);try{
  ES.endAt=0;ES.on=true;ES.sc=0;ES.scatter=0;ES.btn=false;ES.fishAt=0;
  /* ソウルイーターに食われていた魂：がれきの山の辺りから立ち上がる */
  esSeed(host,i=>240+Math.random()*320,i=>3560+Math.random()*110);
  const bt=$('toTitle');if(bt){bt.style.display='none';bt.style.opacity=0}
  /* BGMはユーザーが選定するため自動生成の音楽は鳴らさない（esMusic は残してある） */}catch(e){console.log('es',e)}}}
{const _eu=endingUpdate;endingUpdate=function(dt){const sc0=EN.sc;_eu.apply(this,arguments);try{
  if(!ES.on||state!=='ending')return;const h=host,k=EN.t;
  if(sc0!==EN.sc){/* 場面転換：群れをクジラの真後ろへ置き直す */
    if(EN.sc===1){const was=ES.souls.map(s=>s.show);esSeed(h,i=>h.x+(Math.random()-.5)*40,i=>h.y+30+Math.random()*80);ES.souls.forEach((s,i)=>{s.show=!!was[i];s.a=s.show?1:0})}/* 場面が変わっても、すでに出ている数のまま。残りは引き続き少しずつ増える */
    if(EN.sc===2){/* 海溝を出た瞬間：四方へ散る */
      ES.scatter=1;ES.scT=0;ES.souls.forEach((s,i)=>{const a=Math.random()*6.283,sp=1.2+Math.random()*3.2;s.x=h.x+(Math.random()-.5)*14;s.y=h.y+(Math.random()-.5)*14;s.vx=Math.cos(a)*sp;s.vy=Math.sin(a)*sp*.8-.3;s.a=1;s.show=true;s.out=true;s.dead=1+Math.random()*2});
      flash=Math.max(flash,.7);flc=[200,225,255];ES.burstSfx=1}}
  if(EN.endShown&&!ES.endAt)ES.endAt=k;
  /* ENDが出たあと、画面のどこかをタップするとタイトルへ戻る（ボタンは使わない） */
  if(ES.endAt&&!ES.btn&&k-ES.endAt>3.5){ES.btn=true}
  /* 履歴：クジラの動きを毎フレーム記録 */
  ES.hist.unshift({x:h.x,y:h.y});if(ES.hist.length>400)ES.hist.length=400;
  if(EN.sc===2){ES.scT+=dt;
    for(const s of ES.souls){s.vx*=.985;s.vy*=.985;s.x+=s.vx;s.y+=s.vy;s.dead-=dt*.28;s.a=Math.max(0,Math.min(1,s.dead))}
    /* 小魚はうれしそうにクジラの周りをくるくる回る */
    if(COMP.on&&ES.scT>1.2){const s=ES.scT,tx=h.x-10+Math.cos(s*1.7)*20,ty=h.y-4+Math.sin(s*2.3)*13-Math.max(0,Math.sin(s*.6))*6;
      COMP.vx+=(tx-COMP.x)*.006;COMP.vy+=(ty-COMP.y)*.006;COMP.vx*=.94;COMP.vy*=.94;COMP.x+=COMP.vx*.6;COMP.y+=COMP.vy*.6}}
  else{
    const first=k>3.2;/* 小魚が先に来て、少し遅れて魂たちが続く */
    for(let i=0;i<ES.souls.length;i++){const s=ES.souls[i];
      if(!s.show&&first&&k>3.2+i*.14){s.show=true;s.a=0}/* 100体が、14秒ほどかけて1体ずつ増えていく */
      if(!s.show)continue;s.a=Math.min(1,s.a+dt*.8);
      const idx=Math.min(ES.hist.length-1,s.lag|0),p=ES.hist[idx]||{x:h.x,y:h.y};
      const ang=Math.atan2(h.vy||-1,h.vx||0),nx=-Math.sin(ang),ny=Math.cos(ang),w=Math.sin(k*s.sp+s.ph)*s.amp;
      const tx=p.x+nx*w,ty=p.y+ny*w;
      /* 山から立ち上がるときはゆっくり、追いついたら軽やかに */
      const d=Math.hypot(tx-s.x,ty-s.y),g=d>150?.02:.045;
      s.vx+=(tx-s.x)*g*.3;s.vy+=(ty-s.y)*g*.3;s.vx*=.86;s.vy*=.86;s.x+=s.vx;s.y+=s.vy}}
  }catch(e){}}}
function esDraw(){if(!ES.on||(state!=='ending'))return;const q=esProgress();
  for(let i=0;i<ES.souls.length;i++){const s=ES.souls[i];if(!s.show||s.a<=.01||!vis(s.x,s.y,24))continue;
    const c=esColor(q,(i%9-4)*.012+i*.001),tw=.75+.25*Math.sin(t*5+s.tw),a=s.a*tw;
    const bl=q>.45?Math.min(1,(q-.45)*2):0;
    eP(s.x,s.y,[255,255,255],.5*a*bl);eP(s.x,s.y,c,1.0*a);eP(s.x+1,s.y,c,.6*a);eP(s.x-1,s.y,c,.6*a);eP(s.x,s.y+1,c,.6*a);eP(s.x,s.y-1,c,.6*a);
    L(s.x,s.y,14+(i%4)*2,c,.6*a);L(s.x,s.y,30,c,.16*a);
    if(bl>0){const tw2=Math.max(0,Math.sin(t*3+s.tw*2));for(let r=2;r<=5;r++){const f=a*bl*tw2*(1-r/6)*.8;eP(s.x+r,s.y,c,f);eP(s.x-r,s.y,c,f);eP(s.x,s.y+r,c,f);eP(s.x,s.y-r,c,f)}}
    /* 尾を引く光 */
    const sp=Math.hypot(s.vx,s.vy);if(sp>.25){for(let j=1;j<=6;j++)eP(s.x-s.vx*j*1.8,s.y-s.vy*j*1.8,c,.4*a*(1-j/7))}}}
{const _pd3=pulseDraw;pulseDraw=function(){_pd3();try{esDraw()}catch(e){}}}
/* ---------- 音楽：場面の長さに合わせて一曲を前もって組む ---------- */
music=function(){};
function esMusic(){if(!AC)return;
  const T0=AC.currentTime+.15;
  /* 残響 */
  const len=AC.sampleRate*3.2|0,ib=AC.createBuffer(2,len,AC.sampleRate);
  for(let c=0;c<2;c++){const d=ib.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}
  const cv=AC.createConvolver();cv.buffer=ib;const rg=AC.createGain();rg.gain.value=.9;cv.connect(rg).connect(master);
  const bus=AC.createGain();bus.gain.value=1;bus.connect(master);const wet=AC.createGain();wet.gain.value=.55;bus.connect(wet).connect(cv);
  const N=(f,s,d,v,ty,at,rel)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ty||'sine';o.frequency.value=f;at=at||.04;rel=rel||d*.6;
    g.gain.setValueAtTime(0,T0+s);g.gain.linearRampToValueAtTime(v,T0+s+at);g.gain.setValueAtTime(v,T0+s+Math.max(at,d-rel));g.gain.linearRampToValueAtTime(0,T0+s+d);
    o.connect(g).connect(bus);o.start(T0+s);o.stop(T0+s+d+.1);return o};
  const bell=(f,s,v)=>{const o=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain();o.type='sine';o2.type='sine';o.frequency.value=f;o2.frequency.value=f*2.76;
    g.gain.setValueAtTime(0,T0+s);g.gain.linearRampToValueAtTime(v,T0+s+.01);g.gain.exponentialRampToValueAtTime(.0001,T0+s+2.6);
    const g2=AC.createGain();g2.gain.value=.25;o.connect(g);o2.connect(g2).connect(g);g.connect(bus);o.start(T0+s);o2.start(T0+s);o.stop(T0+s+2.7);o2.stop(T0+s+2.7)};
  const hz=n=>440*Math.pow(2,(n-69)/12);/* MIDI→Hz */
  /* ---- 0〜8.4s：静けさの中の鼓動と低いうなり。クジラが目覚める ---- */
  N(hz(38),0,9,.06,'sine',2.5,3);N(hz(45),1,8,.04,'sine',3,3);
  [50,53,57,62].forEach((n,i)=>N(hz(n),1.5+i*.35,7.5,.022,'triangle',3,3.5));
  [0,1.2,2.4,3.6,4.8,6,7.2].forEach((s,i)=>{N(hz(33),s,.5,.06+i*.004,'sine',.02,.45);N(hz(33),s+.28,.4,.04,'sine',.02,.35)});
  [[69,2.8],[65,3.8],[74,5],[72,6.4]].forEach(([n,s])=>bell(hz(n),s,.04));
  /* ---- 8.4〜17.4s：魂たちが集い、青く澄みながら上昇。アルペジオが駆け上がる ---- */
  const prog=[[50,53,57,60,64],[46,50,53,57,62],[53,57,60,64,67],[48,52,55,60,64]];
  prog.forEach((c,ci)=>{const b=8.4+ci*2.25;
    N(hz(c[0]-12),b,2.5,.05+ci*.008,'sine',.3,1.1);
    c.forEach((n,i)=>N(hz(n),b,2.6,.017+ci*.003,'triangle',.5,1.3));
    for(let j=0;j<8;j++){const n=c[j%5]+(j>=5?12:0)+12;N(hz(n),b+j*.28,.9,.02+ci*.004+j*.0008,'sine',.01,.8)}
    bell(hz(c[4]+24),b+.1,.03)});
  /* 盛り上げのうねり(ノイズの上昇) */
  {const nb=AC.createBuffer(1,AC.sampleRate*4|0,AC.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   const ns=AC.createBufferSource();ns.buffer=nb;const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=2;f.frequency.setValueAtTime(300,T0+13.2);f.frequency.exponentialRampToValueAtTime(6000,T0+17.3);
   const g=AC.createGain();g.gain.setValueAtTime(0,T0+13.2);g.gain.linearRampToValueAtTime(.05,T0+17.3);g.gain.linearRampToValueAtTime(0,T0+17.5);ns.connect(f).connect(g).connect(bus);ns.start(T0+13.2);ns.stop(T0+17.6)}
  /* ---- 17.4s：海溝を出る。魂が四方へ散る。光の爆発 ---- */
  const B=17.4;
  [53,57,60,65,69,72,76,79].forEach((n,i)=>N(hz(n),B+i*.03,7,.04,'triangle',.05,5.5));
  N(hz(41),B,8,.09,'sine',.05,6);N(hz(29),B,6,.07,'sine',.05,4);
  for(let i=0;i<22;i++)bell(hz(84+[0,2,4,7,9,12][i%6]-(i>10?5:0)),B+.1+i*.16+Math.random()*.1,.03);
  /* ---- 18.5s〜：夜明けのテーマ。クジラと小魚が朝日の方へ ---- */
  const ch=[[53,57,60,65],[48,52,55,60],[50,53,57,62],[46,50,53,58]],mel=[
    [81,.0,1.6],[79,1.5,.8],[77,2.3,1.6],[79,3.9,.7],[81,4.6,2.3],
    [84,6.9,1.4],[81,8.3,.8],[79,9.1,1.6],[77,10.7,.7],[79,11.4,2.3],
    [81,13.7,1.2],[84,14.9,1.2],[88,16.1,2.1],[86,18.2,.9],[84,19.1,1.4],[81,20.5,.8],[79,21.3,.8],[77,22.1,.8],[79,22.9,1.5],[81,24.4,3.5],
    [84,28,1.6],[81,29.6,1.6],[84,31.2,3.8]];
  const M0=B+1.1;
  for(let r=0;r<2;r++)ch.forEach((c,ci)=>{const b=M0+(r*4+ci)*4.6;if(b>B+36)return;
    N(hz(c[0]-12),b,4.8,.05,'sine',.4,2.2);c.forEach(n=>N(hz(n),b,4.8,.022,'triangle',.6,2.4));
    [0,.75,1.5,2.25,3,3.75].forEach((o,j)=>N(hz(c[j%4]+12),b+o,1.2,.012,'sine',.02,1))});
  mel.forEach(([n,s,d])=>{N(hz(n),M0+s,d+.4,.05,'sine',.05,d*.7);N(hz(n+12),M0+s,d+.2,.012,'sine',.05,d*.6);N(hz(n-5),M0+s+.02,d+.3,.016,'triangle',.08,d*.7)});
  /* ---- 終わり：長い余韻 ---- */
  [53,60,65,69,72].forEach((n,i)=>N(hz(n),B+36,9,.03,'sine',1.5,7));bell(hz(96),B+38,.04);bell(hz(91),B+40,.03)}

{const b=$('toTitle');if(b)b.addEventListener('click',()=>{location.reload()})}

/* ENDをタップ：ENDがふわっと消え、その場面のままロゴ「SEA YOU AGAIN」が浮かび、少し遅れてSTARTが出る。STARTを押すと最初から */
function endToTitle(){if(ES.tt)return;ES.tt=1;const e=$('end');if(e){e.style.transition='opacity 2.2s';e.style.opacity=0}
  setTimeout(()=>{const T=$('title'),logo=T.querySelector('h1 img'),tap=T.querySelector('.tap');if(!T)return;
    T.style.transition='none';T.style.display='flex';T.style.background='none';T.style.cursor='default';T.style.pointerEvents='none';T.style.opacity=1;
    logo.style.transition='none';logo.style.opacity=0;tap.style.animation='none';tap.style.opacity=0;tap.style.transition='none';void T.offsetWidth;
    logo.style.transition='opacity 3.2s ease-out';logo.style.opacity=1;
    setTimeout(()=>{tap.style.transition='opacity 2.2s ease-out';tap.style.opacity=1;setTimeout(()=>{tap.style.transition='';tap.style.animation='';tap.style.opacity='';ES.tt=2},2300)},3800)},2300)}
addEventListener('pointerdown',()=>{if(ES.on&&ES.btn&&state==='ending'){if(!ES.tt)endToTitle();else if(ES.tt===2){ES.tt=3;const f=$('fade');f.style.transition='opacity 1s';f.style.opacity=1;try{sessionStorage.setItem('seaYouAgain_autostart','1')}catch(e){}setTimeout(()=>location.reload(),1100)}}});
