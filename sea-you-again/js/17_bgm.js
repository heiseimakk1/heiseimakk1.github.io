/* ---------- BGM：拍のない、ゆっくり流れる響き ----------
   ・海面近くは無音。深くなるほどゆっくり聞こえてくる
   ・場所や場面ごとに「気分（和音・明るさ・きらめき）」を持ち、数秒かけて溶け合うように切り替える
   ・ボス戦だけは低い刻みと太鼓の入った戦闘曲 */
const mtof=m=>440*Math.pow(2,(m-69)/12);
const MOODS={
  deep:{ch:[[38,45,53,57,64],[36,43,52,55,62],[34,41,50,57,62],[36,45,52,57,64]],cut:650,sp:.06,sc:[62,64,65,69,72,74]},
  descent:{ch:[[41,48,57,60,64],[43,50,55,59,62],[45,52,57,60,64],[40,47,55,59,67]],cut:1500,sp:.18,sc:[64,67,69,71,72,76]},
  lake:{ch:[[40,47,54,59,63],[42,49,54,57,61],[38,45,54,57,62],[40,47,56,59,66]],cut:2100,sp:.35,sc:[71,73,75,76,78,80,83]},
  forest:{ch:[[43,50,57,59,62],[41,48,55,60,64],[45,52,57,60,67],[43,50,55,59,64]],cut:1200,sp:.14,sc:[67,69,71,74,76,79]},
  maze:{ch:[[37,44,51,56],[36,43,50,55],[38,45,50,56],[35,42,50,54]],cut:560,sp:.05,sc:[63,66,68,70]},
  canyon:{ch:[[40,47,52,55,59],[38,45,50,57,60],[36,43,52,55,59]],cut:950,sp:.08,sc:[64,67,69,71]},
  storm:{ch:[[36,43,49,54],[37,44,50,55],[35,42,48,54]],cut:850,sp:.06,sc:[60,63,66,69]},
  garden:{ch:[[41,48,53,57,60,65],[39,46,53,55,62],[44,51,56,60,63],[43,50,55,58,62]],cut:1600,sp:.22,sc:[65,67,68,72,75,77]},
  temple:{ch:[[38,45,51,56],[39,46,51,58],[37,44,52,56]],cut:780,sp:.08,sc:[62,63,68,69]},
  after:{ch:[[41,48,57,60,64],[38,45,53,57,62],[43,50,55,59,62],[36,43,52,55,64]],cut:1300,sp:.2,sc:[64,67,69,72,76]},
  escape:{ch:[[38,45,50,53],[39,46,51,54],[37,44,49,53]],cut:1100,sp:.1,sc:[62,65,69],pulse:4}};
let bgmT=0;
const BGM={bus:null,wet:null,cur:null,layers:[],vol:0,tv:0,sparkT:0,boss:null,want:null,lastSwitch:0};
function bgmIR(sec,ch){const len=AC.sampleRate*sec|0,b=AC.createBuffer(ch||2,len,AC.sampleRate);for(let c=0;c<(ch||2);c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}return b}
function bgmInit(){if(!AC||BGM.bus)return;BGM.bus=AC.createGain();BGM.bus.gain.value=0;const dry=AC.createGain();dry.gain.value=.55;const cv=AC.createConvolver();cv.buffer=bgmIR(1.8,1);const wg=AC.createGain();wg.gain.value=.75;
  BGM.bus.connect(dry).connect(master);BGM.bus.connect(cv).connect(wg).connect(master);BGM.wet=BGM.bus}
/* 1つの気分＝和音を鳴らす声の束。和音はゆっくり滑るように移り変わる */
function bgmLayer(name){const md=MOODS[name],n=AC.currentTime,g=AC.createGain(),f=AC.createBiquadFilter();g.gain.value=0;f.type='lowpass';f.frequency.value=md.cut;f.Q.value=.4;f.connect(g).connect(BGM.bus);
  const lf=AC.createOscillator(),lg=AC.createGain();lf.frequency.value=.03;lg.gain.value=md.cut*.35;lf.connect(lg).connect(f.frequency);lf.start();
  const vs=[];for(let i=0;i<6;i++){const o1=AC.createOscillator(),o2=AC.createOscillator(),vg=AC.createGain();o1.type='sine';o2.type=i<2?'triangle':'sawtooth';o2.detune.value=(i%2?7:-7);
    const g2=AC.createGain();g2.gain.value=i<2?.5:.025;o1.connect(vg);o2.connect(g2).connect(vg);vg.gain.value=0;vg.connect(f);
    const sl=AC.createOscillator(),sg=AC.createGain();sl.frequency.value=.04+i*.017;sg.gain.value=.012;sl.connect(sg).connect(vg.gain);sl.start();o1.start();o2.start();vs.push({o1,o2,vg,sl})}
  let pul=null;if(md.pulse){pul=AC.createOscillator();const pg=AC.createGain();pul.frequency.value=md.pulse;pg.gain.value=.35;pul.connect(pg).connect(g.gain);pul.start()}
  const L={name,md,g,f,vs,lf,pul,ci:0,next:n};bgmChord(L,true);g.gain.setTargetAtTime(1,n,2.2);return L}
function bgmChord(L,now){const ch=L.md.ch[L.ci%L.md.ch.length],n=AC.currentTime;L.vs.forEach((v,i)=>{const m=ch[i];if(m===undefined){v.vg.gain.setTargetAtTime(0,n,2);return}const fq=mtof(m);
  if(now){v.o1.frequency.value=fq;v.o2.frequency.value=fq}else{v.o1.frequency.setTargetAtTime(fq,n,2.6);v.o2.frequency.setTargetAtTime(fq,n,2.6)}v.vg.gain.setTargetAtTime((i===0?.05:.032)*(m<45?1.1:1),n,now?2:3)});L.ci++;L.next=n+13+Math.random()*5}
function bgmKill(L){const n=AC.currentTime;L.g.gain.cancelScheduledValues(n);L.g.gain.setTargetAtTime(0,n,2.4);setTimeout(()=>{try{L.vs.forEach(v=>{v.o1.stop();v.o2.stop();v.sl.stop()});L.lf.stop();if(L.pul)L.pul.stop();L.g.disconnect()}catch(e){}},12000)}
/* きらめき：ときどき高い音がひとつ、長く響く */
function bgmSpark(md){const n=AC.currentTime,m=md.sc[(Math.random()*md.sc.length)|0]+(Math.random()<.3?12:0),o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=mtof(m);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.028,n+.04);g.gain.exponentialRampToValueAtTime(.0001,n+4.5);o.connect(g).connect(BGM.bus);o.start(n);o.stop(n+4.6)}
/* ボス戦：低い刻み・太鼓・張りつめた和音 */
function bgmBossStart(){if(BGM.boss)return;const g=AC.createGain();g.gain.value=0;g.connect(BGM.bus);g.gain.setTargetAtTime(1,AC.currentTime,.8);BGM.boss={g,step:0,next:AC.currentTime+.1,pad:[]};
  for(const m of[38,39,45,50]){const o=AC.createOscillator(),og=AC.createGain();o.type='sawtooth';o.frequency.value=mtof(m);og.gain.value=.012;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=700;o.connect(f).connect(og).connect(g);o.start();BGM.boss.pad.push(o)}}
function bgmBossTick(){const B=BGM.boss,spb=60/104/2;while(B.next<AC.currentTime+.25){const n=B.next,s=B.step%16,bass=[26,26,38,26,26,37,26,33,26,26,38,26,29,28,26,25][s];
  {const o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();o.type='sawtooth';o.frequency.value=mtof(bass);f.type='lowpass';f.frequency.setValueAtTime(900,n);f.frequency.exponentialRampToValueAtTime(180,n+spb*.9);g.gain.setValueAtTime(.09,n);g.gain.exponentialRampToValueAtTime(.001,n+spb*.95);o.connect(f).connect(g).connect(B.g);o.start(n);o.stop(n+spb)}
  if(s%4===0||s===14){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(110,n);o.frequency.exponentialRampToValueAtTime(38,n+.25);g.gain.setValueAtTime(.28,n);g.gain.exponentialRampToValueAtTime(.001,n+.4);o.connect(g).connect(B.g);o.start(n);o.stop(n+.45)}
  if(s===4||s===12){const len=AC.sampleRate*.25|0,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);const sr=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1400;sr.buffer=buf;g.gain.value=.12;sr.connect(f).connect(g).connect(B.g);sr.start(n)}
  B.next+=spb;B.step++}}
function bgmBossStop(){const B=BGM.boss;if(!B)return;BGM.boss=null;B.g.gain.setTargetAtTime(0,AC.currentTime,1.2);setTimeout(()=>{try{B.pad.forEach(o=>o.stop());B.g.disconnect()}catch(e){}},8000)}
function bgmBoss(on){BGM.bossOn=on}
/* いま流すべき気分と音量を決める */
function bgmPick(){if(state==='title'||state==='title2'||state==='ending'||state==='dead')return[null,0];
  if(BGM.bossOn&&BOSS.on&&!BOSS.done)return['boss',1];
  if(escaping)return['escape',1];if(BOSS.done&&!escaping)return['after',1];
  if(state==='descend')return['descent',1];
  const P=host||soul,y=P.y;if(y<2490){if(state==='cut'||state==='cut2')return['descent',clamp((y-300)/700,0,1)];return['deep',clamp((y-450)/900,0,1)]}
  if(Math.abs(y-LAKE_Y)<230&&P.x>300&&P.x<960)return['lake',1];
  const rg=regionAt(P.x,P.y);return[MOODS[rg]?rg:'deep',1]}
function bgmUpdate(dt){if(!AC)return;bgmInit();const[m,v]=bgmPick(),n=AC.currentTime;
  BGM.bus.gain.setTargetAtTime((m?v:0)*.9*((typeof oneShotBgmOn==='function'&&oneShotBgmOn(n))?0:1),n,m==='boss'?.5:2.5);
  if(m==='boss'){if(!BGM.boss)bgmBossStart();bgmBossTick()}else if(BGM.boss)bgmBossStop();
  const want=m==='boss'?null:m;
  if(want&&want!==BGM.cur&&t-BGM.lastSwitch>4){BGM.lastSwitch=t;for(const L of BGM.layers)bgmKill(L);BGM.layers=[bgmLayer(want)];BGM.cur=want}
  if(!want&&BGM.cur){for(const L of BGM.layers)bgmKill(L);BGM.layers=[];BGM.cur=null}
  for(const L of BGM.layers)if(n>L.next)bgmChord(L,false);
  if(want&&m!=='boss'){BGM.sparkT-=dt;if(BGM.sparkT<=0){BGM.sparkT=(2.5+Math.random()*5)/Math.max(.05,MOODS[want].sp*3);if(v>.2)bgmSpark(MOODS[want])}}}
