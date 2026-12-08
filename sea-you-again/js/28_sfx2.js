/* ===== 追加の実録音：水面の波・クジラの声・怪物の声（素材集 SEA YOU AGAIN 追加サウンド） =====
   ・波：水面のすぐ下だけ。沈むにつれて高い音を落として小さくし、深いところでは無音
   ・ザトウクジラ：遠くの魚影が横切る深さで、一度だけ
   ・マッコウクジラのクリック音：リヴァイアサンが姿を見せる前の予兆
   ・怪物の声：ドラゴン＝姿が見える前の低いうなり／カニ＝ボスが迫るときの威嚇（読み込めないときは今までのコード音に戻す） */
function sfxMonster(kind){
  const ok=k=>AC&&SFX.buf&&SFX.buf[k];
  if(kind==='levi'){/* 出現そのものは無音。姿が見えた瞬間に roar を一度だけ */}
  else if(kind==='roar'){if(ok('dragon'))sfxOne('dragon',.9,{cd:4,dur:3.4});else{tone(40,3,.25,'sawtooth',28);tone(48,3,.2,'sine',30)}}
  else if(kind==='seen'){if(!SFX.seaRoared){SFX.seaRoared=true;if(ok('dragon'))sfxOne('dragon',.8,{cd:30,dur:4})}}
  else if(kind==='pass'){if(!SFX.seaRoared){SFX.seaRoared=true;if(ok('dragon'))sfxOne('dragon',.8,{cd:10,dur:4})}}
  else if(kind==='boss'){if(ok('dragon'))sfxOne('dragon',.9,{cd:10,dur:4.5});else{tone(40,3,.3,'sawtooth',28);tone(30,3,.25,'sine',20)}}
  else if(kind==='tele'){tone(45,1.2,.12,'sawtooth',60)}}
function sfxExtra(dt){if(!AC||!SFX.bus)return;const P=host||soul,n=AC.currentTime;
  /* 冒頭の恐怖演出：体が沈み始めた瞬間、音が一気にこもって低くなる。魂が体から出たらゆっくり戻る */
  if(fearLP){
    if(state==='intro'&&fearSt===0&&it>=.5){fearSt=1;fearLP.frequency.cancelScheduledValues(n);fearLP.frequency.setValueAtTime(fearLP.frequency.value,n);fearLP.frequency.exponentialRampToValueAtTime(240,n+.7);fearLP.Q.setTargetAtTime(2.2,n,.5);
      tone(190,5.5,.09,'sine',34);tone(95,6.5,.12,'sine',26);tone(52,8,.14,'sine',30);if(SFX.wv)SFX.wv.s.playbackRate.setTargetAtTime(.6,n,.8)}
    if(state==='intro'&&fearSt===1){const o=clamp(1-CORPSE.y/200,0,1);fearLP.frequency.setTargetAtTime(240+5800*o*o,n,.5)}/* 体が水面へ近づくほど、こもりがほどけていく */
    if(state==='intro'&&fearSt===1&&it>=99){fearSt=2;fearLP.frequency.setTargetAtTime(20000,n,4.5);fearLP.Q.setTargetAtTime(.7,n,3);if(SFX.wv)SFX.wv.s.playbackRate.setTargetAtTime(1,n,3)}
    if(state!=='intro'&&state!=='title'&&fearSt===1){fearSt=2;fearLP.frequency.setTargetAtTime(20000,n,1.5);fearLP.Q.setTargetAtTime(.7,n,1);if(SFX.wv)SFX.wv.s.playbackRate.setTargetAtTime(1,n,1)}
    if(state==='title')fearSt=0}
  /* 水面の波：空気中で録った音なので、いつも少しこもらせる。沈むほど小さく・さらにこもる */
  if(SFX.buf.wave&&!SFX.wv){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=SFX.buf.wave;s.loop=true;f.type='lowpass';f.frequency.value=1300;f.Q.value=.5;g.gain.value=0;s.connect(f).connect(g).connect(SFX.bus);s.start(0,Math.random()*10);SFX.wv={s,f,g}}
  const Q=state==='intro'?CORPSE:P;/* 冒頭ムービーは、人間（体）のいる場所を基準に波・カモメの聞こえ方を決める */
  if(SFX.wv){const ds=Q.y-surf(Q.x),off=muted||state==='title'||state==='dead'||state==='ending'||P.y>900,near=1-ramp(ds,60,330);
    SFX.wv.g.gain.setTargetAtTime(off?0:1.1*near,n,.45);SFX.wv.f.frequency.setTargetAtTime(380+920*near,n,.45)}
  /* カモメの声：海面の近くで鳴り、潜るほど遠く小さくなって聞こえなくなる */
  if(SFX.buf.gull&&!SFX.gl){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=SFX.buf.gull;s.loop=true;f.type='lowpass';f.frequency.value=6000;f.Q.value=.5;g.gain.value=0;s.connect(f).connect(g).connect(SFX.bus);s.start(0,Math.random()*20);SFX.gl={s,f,g}}
  if(SFX.gl){const ds=Q.y-surf(Q.x),off=muted||state==='title'||state==='dead'||state==='ending'||ds>340,near=1-ramp(ds,20,300);
    SFX.gl.g.gain.setTargetAtTime(off?0:.9*near*near,n,.5);SFX.gl.f.frequency.setTargetAtTime(500+5500*near,n,.5)}
  /* 大事な場面の単発BGM：泳ぎ始めてしばらく、潜っていくあたりで一度だけ（ゆっくり入り、ゆっくり消える） */
  if(state==='play'){if(P.y>250&&P.y<2000)sfxLazy('wfall');if(P.y>2700)sfxLazy('crypt');if(P.y>3600)sfxLazy('ohm')}/* 曲の先読み */
  if(!SFX.wf&&SFX.buf.wfall&&state==='play'&&!cutDone&&!muted&&P.y>420&&P.y<760){SFX.wf=true;SFX.shotEnd=Math.max(SFX.shotEnd||0,n+SFX.buf.wfall.duration);
    const s=AC.createBufferSource(),g=AC.createGain(),d=SFX.buf.wfall.duration;s.buffer=SFX.buf.wfall;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.55,n+6);g.gain.setValueAtTime(.55,n+d-8);g.gain.linearRampToValueAtTime(0,n+d-.2);s.connect(g).connect(master);s.onended=()=>{if(SFX.buf.wfall){delete SFX.buf.wfall;if(SFX.lz)SFX.lz.wfall=0}};s.start(0)}
  if(state==='title'){SFX.wf=false;SFX.shotEnd=0}
  /* 深海の水面（白い水面）を通った瞬間から：Crypt of Insomnia。クジラの骨の庭に入ったら：OhmLab。どちらも一度だけ、ゆっくり入りゆっくり消える */
  {const bgm=(key,vol,fin,tail)=>{SFX.shotEnd=Math.max(SFX.shotEnd||0,n+SFX.buf[key].duration);const s=AC.createBufferSource(),g=AC.createGain(),d=SFX.buf[key].duration;s.buffer=SFX.buf[key];g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(vol,n+fin);g.gain.setValueAtTime(vol,n+d-tail);g.gain.linearRampToValueAtTime(0,n+d-.2);s.connect(g).connect(master);s.onended=()=>{if(SFX.buf[key]){delete SFX.buf[key];if(SFX.lz)SFX.lz[key]=0}};/* 流し終えた大きな曲は、メモリから外す */s.start(0);return{s,g,vol}};
   if(state==='title'){SFX.b1=SFX.b2=null}
   const bossMus=!!(typeof BGM!=='undefined'&&BGM.bossOn&&BOSS.on&&!BOSS.done);/* ボス戦中は、ほかの単発BGM（降下後の曲・庭の曲）を止めてボス曲だけにする */
   if(bossMus){if(SFX.b1&&!SFX.b1.killed){SFX.b1.killed=1;try{SFX.b1.g.gain.cancelScheduledValues(n);SFX.b1.g.gain.setValueAtTime(SFX.b1.g.gain.value,n);SFX.b1.g.gain.linearRampToValueAtTime(0,n+1.2)}catch(e){}}if(!SFX.b1)SFX.b1={killed:1,g:{gain:{setTargetAtTime(){}}}}}
   if(!SFX.b1&&SFX.buf.crypt&&state==='play'&&G.descended&&!muted&&!bossMus){SFX.b1=bgm('crypt',.5,4,10)}
   /* 鯨骨の庭のOhmLab：1分43秒の曲を、後半(39.5秒〜)でくりかえす。庭にいるあいだ鳴り、出るとゆっくり消える */
   {const inG=!muted&&state!=='title'&&state!=='ending'&&state!=='dead'&&regionAt(P.x,P.y)==='garden'&&!bossMus;
    if(state==='title'&&SFX.oh){try{SFX.oh.s.stop()}catch(e){}SFX.oh=null;SFX.ohmPlayed=0}
    if(inG&&!SFX.oh&&SFX.buf.ohm){
      if(SFX.b1)try{SFX.b1.g.gain.setTargetAtTime(0,n,2)}catch(e){}
      const s=AC.createBufferSource(),g=AC.createGain(),d=SFX.buf.ohm.duration;s.buffer=SFX.buf.ohm;s.loop=true;s.loopStart=39.5;s.loopEnd=Math.min(103.495,d);
      g.gain.setValueAtTime(0,n);g.gain.setTargetAtTime(.5,n,1.8);s.connect(g).connect(master);s.start(0,SFX.ohmPlayed?39.5:0);SFX.ohmPlayed=1;SFX.oh={s,g,leave:0}}
    if(SFX.oh){const o=SFX.oh;SFX.shotEnd=Math.max(SFX.shotEnd||0,n+.6);/* 鳴っているあいだは、ふだんのBGMを止める */
      if(inG){o.leave=0;o.g.gain.setTargetAtTime(.5,n,1.2)}
      else{if(!o.leave)o.leave=n;o.g.gain.setTargetAtTime(0,n,3);if(n-o.leave>14){try{o.s.stop()}catch(e){}SFX.oh=null}}}}}
  /* ダメージを受けたら（宿主のHPが減ったら）水の着弾音を、既存の音に重ねる */
  if(SFX.hadHost&&!host&&state!=='title')sfxOne('pop',.55,{rate:.72,cd:.3});SFX.hadHost=!!host;if(host){if(SFX.lhh===host&&host.hp<SFX.lh)sfxOne('hit',.4,{cd:.15});SFX.lh=host.hp;SFX.lhh=host}else SFX.lhh=null;
  /* 魂から赤い粒子が出て、近くの弱った生き物へ引っ張られるとき：泡の音と薄い「さーっ」。最初はかなり小さく、近づくほど大きく、離れると小さく */
  if(SFX.buf.sbub&&!SFX.bd){const s=AC.createBufferSource(),g=AC.createGain();s.buffer=SFX.buf.sbub;s.loop=true;g.gain.value=0;s.connect(g).connect(SFX.bus);s.start(0,Math.random()*5);
    const nb=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    const ns=AC.createBufferSource();ns.buffer=nb;ns.loop=true;const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=1100;const lp2=AC.createBiquadFilter();lp2.type='lowpass';lp2.frequency.value=5500;const ng=AC.createGain();ng.gain.value=0;ns.connect(hp).connect(lp2).connect(ng).connect(SFX.bus);ns.start();SFX.bd={g,ng}}
  if(SFX.bd){let td=(typeof thrD==='number')?thrD:null,on=td!==null&&!host&&state==='play'&&!muted;
    if(state==='cut'&&!muted&&weak.on){td=Math.hypot(weak.x-soul.x,weak.y-soul.y);on=true}/* 最初のチョウチンアンコウへ乗り移るムービーでも同じ音 */
    const k=on?1-ramp(td,8,state==='cut'?420:110):0;
    const cf=state==='cut'?Math.pow(clamp((cutT-4.4)/5,0,1),1.6):1;/* ムービー中は、赤い粒子が出始めるころから少しずつ */
    SFX.bd.g.gain.setTargetAtTime(on?(.10+.40*k)*cf:0,n,.35);SFX.bd.ng.gain.setTargetAtTime(on?(.005+.022*k)*cf:0,n,.4)}
  /* 遠くを泳ぐ魚影の深さで、ザトウクジラの声を一度だけ */
  if(state==='play'&&P.y>900&&P.y<1350&&!SFX.hp){SFX.hpT=(SFX.hpT||0)+dt;if(SFX.hpT>5){SFX.hp=true;sfxOne('hump',.16,{lp:700,rate:.9,cd:30})}}}
const _sfxUpdate1=sfxUpdate;sfxUpdate=function(dt){_sfxUpdate1(dt);try{sfxExtra(dt)}catch(e){}};

/* 泡の音：魂が体に入るとき・体から出るとき */
{const _p=possess;possess=function(){const had=host;_p.apply(this,arguments);if(host&&host!==had){sfxOne('bub',.4,{lp:3500,cd:.8});sfxOne('sonar',.95,{cd:.5});sfxOne('pop',.7,{cd:.3})}};
 const _l=leaveBody;leaveBody=function(){const had=host;_l.apply(this,arguments);if(had&&!host)sfxOne('bub',.45,{lp:3500,cd:.8})};
 const _h=hostDown;hostDown=function(){const had=host;_h.apply(this,arguments);if(had&&!host)sfxOne('bub',.5,{lp:3500,cd:.8})}}

/* 単発BGM（受け取った曲）が流れている間は、自作のBGMを止める。終わると自然に戻る */
function oneShotBgmOn(n){return n<(SFX.shotEnd||0)}
