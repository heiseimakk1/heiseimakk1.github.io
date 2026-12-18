// Original, small PCM cues, synthesized once per scene cue. The mix never samples gameplay RNG.
const Ringside=(()=>{
const cache=new Map(),buffers=new Map(),when=new Map(),active=new Set(),rate=32000
function mix(name){
 if(cache.has(name))return cache.get(name)
 if(typeof OjiUiAudio!=='undefined'&&OjiUiAudio.has(name)){
  const cue=OjiUiAudio.mix(name);cache.set(name,cue);return cue
 }
 const a=new Float32Array(rate*(/^(gongEnd|finish[ABC]|trainGo[123]|ultReady)$/.test(name)?2.2:1.25))
 let length=1,seed=48
 function voice(start,duration,level,fn,attack=.003,shape=2){
  const pos=(rate*start)|0,n=(rate*duration)|0;length=Math.max(length,pos+n)
  for(let j=0;j<n;j++){
   let t=j/rate,u=j/n
   a[pos+j]+=level*Math.min(1,t/attack)*(1-u)**shape*fn(t,u)
  }
 }
 function note(start,freq,end,span,volume,warm=0,attack=.003){
  const tau=Math.PI*2
  let phi=0
  voice(start,span,volume,(t,u)=>{
   phi+=tau/rate*(end+(freq-end)*(1-u)**5)
   return Math.sin(phi)+warm*Math.sin(phi*2.008)+warm*.43*Math.sin(3.13*phi)
  },attack)
 }
 function rustle(start,span,volume,low,high,attack=.003){
  let bass=0,treble=0
  const l=1-Math.exp(-6.28318*low/rate),h=1-Math.exp(-6.28318*high/rate)
  voice(start,span,volume,(t,u)=>{
   let r=(seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648-1
   treble+=h*(r-treble);bass+=l*(r-bass)
   return (treble-bass)*(1+.16*Math.sin(t*311))
  },attack,1.8)
 }
 const brass=(t,f,d,v)=>{note(t,1.018*f,f,d,v,.24,.008);note(t+.003,2*f,2.001*f,d*.76,v*.18,.04,.01)}
 // v101: a deep body thump (ドゥン) under ordinary contacts
 const doon=(v)=>{note(.003,96,36,.36,.46*v,.06,.004);note(.006,62,30,.42,.30*v,.02,.006);rustle(.004,.20,.20*v,30,260,.006)}
 const knock=(p)=>{rustle(0,.042,.56,800,7900);note(.001,243*p,73*p,.182,.52,.13);note(.02,92*p,42*p,.294,.28);rustle(.013,.246,.47,74,1540)}
 const activation=(bright=false,amount=1)=>{
  // Recognizable rising metal ping, separate from the low-bodied contact cue.
  note(.004,bright?1221:949,bright?1318:1047,.106,.23*amount,.105,.004)
  note(.057,bright?1760:1397,bright?1760:1397,.195,.203*amount,.074,.0038)
  note(.061,bright?2637:2093,bright?2637:2093,.107,.065*amount,.055,.009)
  rustle(.041,.138,.088*amount,1740,7200,.019)
 }
 if(/^ult[0-5]$/.test(name))activation([0,5].includes(+name.slice(-1)),.88)
 switch(name){
 case 'tap':note(0,1160,820,.048,.15,.09,.001);note(.015,540,500,.066,.065);break
 case 'page':rustle(0,.086,.17,1400,4800);note(.02,468,648,.105,.112);break
 case 'profileOpen':note(0,1280,1450,.088,.151,.049,.008);break
 case 'step':note(0,198,98,.085,.25);rustle(.002,.05,.32,800,6900);note(.035,241,134,.06,.07);break
 case 'dash':rustle(0,.18,.34,170,3340,.028);note(.016,213,80,.142,.16,.06);rustle(.075,.145,.14,1100,4900);break
 case 'chargeBuild': {
  const tau=Math.PI*2;let p=0
  // A wind-up, not an attack: the airy grain rises into a thin metallic harmonic.
  voice(.005,.658,.19,(s,u)=>{p+=tau/rate*(236+1220*u*u);return Math.sin(p)+.24*Math.sin(p*2.017)},.045,.68)
  rustle(.006,.62,.21,790,6200,.063);note(.095,352,891,.553,.090,.16,.055)
  break
 }
 case 'chargeFull':note(0,1978,1868,.229,.22,.085,.004);note(.016,2965,2910,.116,.087,.07,.004);note(.037,1246,1240,.191,.116,.07,.012);break
 case 'guard':note(.007,331,162,.155,.24,.14);rustle(0,.128,.36,530,2600);break
 // A successful shoulder block: the low contact reads first, then a short bright rebound.
 case 'guardDeflect':note(0,223,105,.126,.27,.10);rustle(.004,.066,.33,1250,5400,.003);note(.016,1512,915,.081,.18,.12,.004);note(.030,705,455,.113,.094,.08,.008);break
 case 'hit':knock(1.15);doon(.9);break
 // v83 hit sample: the extra layer of a big hit, a dry crack over a short low thump
 case 'hitBig':rustle(0,.035,.5,1900,10500,.0006);note(.001,1180,520,.045,.2,.16,.0012);note(.004,128,52,.2,.4,.1,.004);rustle(.012,.16,.22,90,1100,.01);break
 case 'crush':knock(.86);doon(1.15);rustle(.025,.36,.46,35,500);note(.078,159,48,.24,.177,.11);break
 case 'finishRelease':knock(1.02);note(.017,152,45,.367,.33,.16);rustle(.021,.30,.29,48,850);break
 case 'finishImpact':
  // Four overlapping layers with one onset: bright snap, contact mid,
  // low synth push and a close, short tail. No sample, voice or delayed impact.
  rustle(0,.024,.61,1370,10020,.00065);note(.0007,1510,705,.031,.13,.18,.0013)
  note(.0014,572,210,.067,.238,.22,.00135);rustle(.003,.079,.30,250,3300,.0021)
  note(.003,189,83,.115,.48,.12,.0027);note(.006,109,51,.148,.38,.08,.0044)
  rustle(.011,.159,.23,93,1470,.012);note(.020,152,62,.152,.137,.06,.017)
  break
 // Impact-frame cues (v83 samples). comic: a printed panel slams down; camera: replay cuts;
 // ink: one brush stroke and a wooden seal. All short, under the main finishImpact.
 case 'finishPanel':rustle(0,.018,.42,2400,11000,.0005);note(.004,980,620,.05,.12,.10,.001);note(.010,96,48,.19,.30,.10,.004);break
 case 'finishCut':rustle(0,.012,.40,3000,12000,.0004);note(.002,1320,1180,.03,.09,.05,.001);break
 case 'finishCut1':rustle(0,.010,.36,2600,11000,.0004);note(.002,1180,1040,.028,.085,.05,.001);note(.004,140,70,.09,.16,.06,.003);break
 case 'finishCut2':rustle(0,.010,.36,2200,10000,.0004);note(.002,1040,900,.03,.08,.05,.001);note(.004,118,52,.16,.22,.08,.004);break
 case 'finishBrush':rustle(0,.17,.26,900,6800,.02);rustle(.06,.12,.18,300,2400,.03);break
 case 'finishStamp':note(0,240,118,.10,.34,.30,.002);rustle(0,.03,.30,400,3600,.0015);note(.006,82,46,.20,.30,.10,.006);break
 // GPT-direction samples: a short rise in the dark (tame only), a bright metal カキーン over a
 // low body, then the air of the throw. Original synthesis, no samples.
 case 'finishCharge':for(let i=0;i<6;i++){const t=i*.052;note(t,300+i*125,330+i*135,.075,.055+.05*i,.2,.012);rustle(t,.065,.04+.045*i,700+i*320,3800+i*900,.012)};break
 case 'finishKakin':
  rustle(0,.014,.62,2600,12500,.0004)
  note(.0004,1975,1968,.62,.25,.02,.0006);note(.0004,3140,3131,.44,.15,.02,.0006)
  note(.0006,4230,4219,.30,.085,0,.0008);note(.0008,5830,5810,.20,.05,0,.0008)
  note(.001,1046,700,.11,.2,.12,.001);note(.003,165,70,.2,.3,.1,.003)
  rustle(.004,.09,.2,1200,7000,.003);break
 case 'finishWhoosh':rustle(0,.36,.22,500,4200,.05);rustle(.05,.26,.12,1500,7600,.04);break
 case 'finishWall':rustle(0,.076,.44,650,7800);note(0,433,113,.158,.28,.19);note(.035,114,49,.234,.19,.22);break
 case 'slide':rustle(0,.31,.26,580,2700,.025);note(.041,344,148,.1,.058,.14);break
 case 'rage':rustle(0,.28,.34,180,1450,.048);note(.027,69,114,.31,.14,.24,.049);break
 case 'clashMeet':knock(.96);rustle(.013,.26,.37,590,6900,.013);note(.024,338,143,.229,.22,.18);break
 case 'clashGrip':rustle(0,.094,.23,520,3170,.009);note(.008,183,115,.081,.078,.12);break
 case 'clashResist':rustle(0,.11,.27,450,2150,.021);note(.016,133,85,.087,.085,.05);break
 case 'clashFinish':
  rustle(0,.038,.52,1620,7900,.0025);note(.002,249,71,.158,.36,.18,.002)
  note(.006,89,48,.273,.28,.09,.005);note(.013,1420,438,.102,.102,.13,.006)
  rustle(.038,.16,.20,240,3180,.033);break
 case 'clashRelease':rustle(.03,.139,.22,530,4390,.023);note(.08,318,232,.099,.074);break
 case 'dodgeClean':rustle(0,.14,.31,1250,5600,.015);note(.034,756,912,.082,.114,.06,.011);break
 case 'readSlip':rustle(0,.123,.24,1300,4680,.011);note(.018,492,727,.096,.11,.14,.016);break
 case 'bell':for(const [i,f] of [972,1436,2348,3471].entries())note(0,f,f-2,.75-i*.1,.18/(i+1),.055);rustle(0,.046,.16,1300,6000);break
 case 'win':for(const [i,f] of [329.63,392,523.25,659.26].entries())brass(.113*i,f,i==3?.59:.273,.136);brass(.339,261.6,.55,.086);break
 case 'foul':note(0,156,150,.17,.3,.55,.004);note(.005,311,300,.16,.1,.3,.004);note(.23,156,146,.52,.32,.55,.004);note(.235,311,292,.5,.1,.3,.004);break
 case 'lose':brass(0,220,.36,.116);brass(.17,164.8,.43,.116);break
 case 'floor':note(0,158,58,.241,.29,.22);rustle(.018,.158,.25,230,2000);break
 case 'glass':note(.002,1077,1075,.369,.15,.03);note(0,1722,1720,.181,.059);note(.007,2290,2285,.117,.03);rustle(0,.03,.125,1900,6200);break
 case 'toss':note(0,260,528,.139,.117,.03);rustle(0,.129,.14,200,1400);break
 case 'feed':note(0,237,138,.1,.156,.3);note(.062,330,258,.142,.18,.188);break
 case 'boost':for(const [i,f] of [523.25,659.26,783.99].entries())brass(i*.066,f,.223,.117);break
 // A warm confirmation tick, not an alarm or a descending failure jingle.
 case 'trainMiss':note(0,698.46,698.46,.126,.177,.112,.008);note(.004,1396.92,1396.92,.060,.023,.025,.006);break
 case 'trainSuccess':note(0,587.33,587.33,.19,.167,.14,.007);note(.062,880,880,.204,.152,.08,.006);note(.105,1174.66,1174.66,.166,.085,.075,.01);break
 case 'trainGreat':
  brass(0,261.63,.383,.15)
  for(const [i,f] of [523.25,659.26,783.99,1046.5].entries())brass(.054*i,f,i===3?.349:.208,.142)
  note(.147,1571,1568,.268,.096,.11,.012);rustle(.018,.17,.11,1830,10000,.044);break
 // v101 training: カチャン when a menu goes into a slot
 case 'trainSet':rustle(0,.014,.42,2600,10500,.0005);note(.001,1880,1820,.16,.16,.10,.001);note(.004,2950,2900,.10,.07,.04,.001);note(.055,1240,1200,.22,.13,.12,.002);rustle(.054,.02,.22,2200,9000,.0006);note(.056,190,120,.09,.16,.05,.002);break
 // v101 training start, three candidates (ジャキーン)
 case 'trainGo1':rustle(0,.16,.24,900,9000,.09);note(.15,2350,2350,.9,.17,.06,.002);note(.152,3530,3520,.7,.07,.03,.002);note(.15,1175,1170,.6,.10,.08,.002);rustle(.15,.03,.32,3000,11000,.0005);break
 case 'trainGo2':rustle(0,.012,.45,2400,10000,.0005);note(.001,420,260,.08,.28,.2,.001);rustle(.07,.012,.45,2400,10000,.0005);note(.071,520,300,.08,.26,.2,.001);note(.08,1760,1758,1.0,.18,.05,.002);note(.082,2640,2636,.8,.08,.03,.002);note(.08,880,878,.5,.09,.1,.002);break
 case 'trainGo3':rustle(0,.24,.20,400,6000,.2);note(.02,300,1200,.22,.10,.08,.12);for(const [i,f] of [523.25,783.99,1046.5].entries())brass(.24+i*.012,f,.7-i*.1,.11);note(.24,2093,2090,.8,.06,.02,.002);rustle(.24,.03,.28,3000,11000,.0005);break
 // v101 finishing blow, three candidates (ドギューン)
 case 'finishA':rustle(0,.02,.6,1500,10500,.0006);note(.001,88,34,.6,.62,.10,.002);note(.004,55,28,.8,.36,.02,.004);note(.03,360,1500,.55,.14,.12,.02);note(.03,720,3000,.45,.05,.04,.02);rustle(.03,.5,.16,800,5000,.05);break
 case 'finishB':rustle(0,.02,.6,1500,10500,.0006);note(.001,2600,240,.42,.20,.15,.002);note(.003,1300,120,.42,.12,.1,.002);note(.004,90,32,.7,.6,.08,.003);note(.008,58,27,.9,.34,.02,.006);rustle(.006,.6,.18,60,900,.01);break
 case 'finishC':rustle(0,.03,.7,900,9000,.0006);note(.001,120,30,.9,.66,.18,.002);note(.004,64,26,1.1,.42,.02,.004);rustle(.02,1.0,.26,40,700,.02);note(.25,500,1800,.6,.10,.15,.08);rustle(.25,.5,.12,1500,8000,.1);break
 // v102 ult full: キラーン (a bright glint that rises, then a ringing sparkle)
 case 'ultReady':note(0,1400,2800,.08,.10,.06,.03);note(.05,2637,2637,.75,.15,.05,.002);note(.05,3951,3950,.6,.08,.03,.002);note(.09,5274,5270,.45,.05,.02,.002);rustle(.05,.05,.12,5000,12000,.004);break
 // v101 end of bout: カンカンカンカン
 case 'gongEnd':for(let k=0;k<4;k++){const t=k*.155,v=k===3?1.12:1;for(const [i,f] of [972,1436,2348,3471].entries())note(t,f,f-2,(k===3?.95:.42)-i*.06,v*.17/(i+1),.055,.0015);rustle(t,.03,.14,1400,7000,.0005)}break
 case 'blip':note(0,392,277,.184,.093,.08);break
 case 'ticket':rustle(.015,.34,.26,320,5500,.045);note(0,103,65,.198,.24);note(.071,134,97,.128,.166);break
 case 'ult0':rustle(0,.32,.42,275,3280,.044);note(.10,147,328,.196,.27,.22);break
 case 'ult1':note(0,1215,911,.069,.16,.05);brass(.079,247,.33,.156);break
 case 'ult2':for(const [i,f] of [349.23,523.25,659.25].entries())brass(i*.13,f,.25+i*.027,.11);break
 case 'ult3':rustle(0,.16,.3,570,6040,.026);note(.022,651,318,.13,.17,.09);break
 case 'ult4':knock(.69);note(.15,155,96,.32,.115,.23);break
 case 'ult5':note(0,341,312,.077,.18);note(.089,404,371,.13,.16,.13);break
 case 'ultSecond':rustle(0,.083,.39,790,6460);note(.02,359,103,.218,.26,.11);break
 case 'ultReturn':knock(1.24);note(0,1240,750,.16,.11,.27);break
 case 'ultCueBright':activation(true);break
 case 'ultCueClear':activation();break
 case 'ultCueImpact':
  // Short crunch and a descending low-mid stroke, not another activation ping.
  rustle(0,.051,.36,1040,5450,.0022);rustle(.019,.252,.30,74,1050,.013)
  note(.005,233,69,.212,.45,.13,.003);note(.031,137,56,.305,.25,.06,.013)
  note(.033,524,186,.121,.097,.16,.006);break
 case 'ultCueBrace':
  rustle(0,.041,.26,430,3850,.004);note(.007,286,124,.176,.30,.09,.007)
  note(.034,1098,651,.097,.109,.14,.004);rustle(.022,.151,.14,170,1240,.023);break
 case 'abilitySlip':
  rustle(.006,.151,.26,588,4310,.016);note(.024,813,502,.101,.104,.067,.007);break
 case 'abilityPassive':
  note(0,701,581,.113,.17,.045,.007);note(.021,1068,1047,.088,.083,.06,.006);break
 case 'abilityRecharge':
  note(.003,474,526,.147,.16,.038,.01);note(.049,816,784,.137,.11,.045,.009);break
 case 'ultraReady':note(0,624,641,.085,.83*.12,.07);note(.087,979,974,.21,.106,.07);break
 case 'coin':note(0,1048,1046,.21,.125,.065);note(.062,1568,1567,.32,.125,.05);break
 default:
  if(name.startsWith('entry')){
   const tier=+name.slice(-1)
   note(0,183,92,.252,.24,.15)
   if(tier>0)brass(.027,293.66,.29,.12)
   if(tier>1)brass(.107,440,.339,.124)
   if(tier>2)brass(.187,587.33,.425,.119)
   if(tier>3){brass(.256,739.99,.55,.116);rustle(.08,.54,.135,2300,9700,.124)}
  }
 }
 const out=a.slice(0,Math.min(a.length,length))
 for(let n=0;n<out.length;n++)out[n]=Math.tanh(out[n]*1.22)*.82
 cache.set(name,out)
 return out
}
function play(ctx,name,vol=1,delay=0,group='sfx'){
 const now=ctx.currentTime,at=now+Math.max(0,Math.min(.75,delay))
 if(typeof OjiUiAudio!=='undefined'&&OjiUiAudio.has(name)){
  if(!OjiUiAudio.admit(ctx,name,at))return
 }else{
  if(at-(when.get(name)??-1)<(name==='floor'||name==='glass'?.11:.034))return
  when.set(name,at)
 }
 try{
  const pcm=mix(name)
  if(!buffers.has(name)){const b=ctx.createBuffer(1,pcm.length,rate);b.getChannelData(0).set(pcm);buffers.set(name,b)}
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  gain.gain.value=Math.max(0,Math.min(1,vol))*.73
  src.buffer=buffers.get(name);src.connect(gain);gain.connect(typeof OjiOptions==='undefined'?ctx.destination:OjiOptions.bus(ctx,group))
  src.onended=()=>{active.delete(src);src.disconnect();gain.disconnect()}
  active.add(src);src.start(at)
  return ()=>{
   if(!active.has(src))return
   try{
    const stop=ctx.currentTime+.028
    gain.gain.cancelScheduledValues(ctx.currentTime)
    gain.gain.setValueAtTime(gain.gain.value,ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0,stop)
    src.stop(stop)
   }catch{}
  }
 }catch{}
}
function silence(){for(const source of active){try{source.stop()}catch{}}active.clear()}
return {mix,play,silence,rate}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=Ringside
