/* ---------- ボス戦BGM：録音版（30秒ループ）に差し替え ----------
   OGGを読み込み、読めない端末はWAVにする。読み込み前にボス戦になったら、これまでの合成音で代用する */
const BBG={buf:null,loading:false,failed:false};
async function bbgLoad(){if(BBG.buf||BBG.loading||BBG.failed||!AC)return;BBG.loading=true;
  for(const ext of['ogg','wav']){try{const r=await fetch('audio/boss_bgm.'+ext);if(!r.ok)continue;const ab=await r.arrayBuffer();BBG.buf=await new Promise((ok,ng)=>{const p=AC.decodeAudioData(ab,ok,ng);if(p&&p.catch)p.catch(ng)});break}catch(e){BBG.buf=null}}
  BBG.loading=false;if(!BBG.buf)BBG.failed=true}
const _bbgStart=bgmBossStart,_bbgTick=bgmBossTick,_bbgStop=bgmBossStop;
bgmBossStart=function(){if(BGM.boss)return;
  if(!BBG.buf){bbgLoad();return _bbgStart()}
  const g=AC.createGain(),n=AC.currentTime;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.62,n+1.5);g.connect(master);
  const s=AC.createBufferSource();s.buffer=BBG.buf;s.loop=true;s.connect(g);s.start(n);
  BGM.boss={g,src:s,step:0,next:0,pad:[]}};
bgmBossTick=function(){const B=BGM.boss;if(B&&B.src)return;
  if(B&&BBG.buf){_bbgStop();bgmBossStart();return}/* 合成音で始まっていても、録音版が読み込めたら入れ替える */
  _bbgTick()};
bgmBossStop=function(){const B=BGM.boss;if(!B)return;if(!B.src)return _bbgStop();
  BGM.boss=null;const n=AC.currentTime;B.g.gain.cancelScheduledValues(n);B.g.gain.setValueAtTime(B.g.gain.value,n);B.g.gain.linearRampToValueAtTime(0,n+2);
  setTimeout(()=>{try{B.src.stop();B.g.disconnect()}catch(e){}},2300)};
/* 最初のタップのあとすぐ、裏で読み込んでおく（ボスへ直接移動しても間に合うように） */
setInterval(()=>{try{if(AC&&!BBG.buf&&!BBG.loading&&!BBG.failed)bbgLoad()}catch(e){}},1500);
/* 神殿の奥に近づいたときも念のため */
const _bbgUpd=bgmUpdate;
bgmUpdate=function(dt){_bbgUpd(dt);try{if(AC&&!BBG.buf&&!BBG.loading&&!BBG.failed){const P=host||soul;if(P&&P.y>3300)bbgLoad()}}catch(e){}};
