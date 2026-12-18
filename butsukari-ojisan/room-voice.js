/* OjiRoom • murmurs, a surprise 「わ！」, wall 「うっ！」 and contact 「いてっ！」. Original synthesis.
 * No recordings, speech API, second audio context, timer, or gameplay RNG.
 * Feed, leave, hold and sound buttons interrupt live audio via the hooks below. */
;(()=>{
'use strict'
const rate=16000, tau=2*Math.PI, clip=x=>Math.min(1,Math.max(0,x)), lerp=(a,b,u)=>a+(b-a)*u
const vowels=[[696,1120,2410],[474,872,2360],[390,1100,2180],[542,1450,2350],[408,1670,2480],[580,1000,2180],[350,1450,2220]]
const onset=[[265,760,2060],[321,965,2300],[408,1510,2370],[285,995,2080],[352,1310,2110]]
const pulse=Float32Array.from({length:1024},(_,i)=>{
 const p=i/1024
 return p<.43?Math.sin(Math.PI*p/.43):p<.60?-2.53*Math.sin(Math.PI*(p-.43)/.17):0
})
// Parallel damped formants. The first three glide independently through each syllable.
function phrase(type,deep,take){
 const effort=type==='wall', scold=type==='argue'||type==='shove', short=type==='shove'
 let seed=0x51bad373^((take+1)*1943)^(deep?0x93db1:0)^(scold?7442:0)^(short?83819:0)
 function draw(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const count=effort?1:short?2+(take%2):4+(take%3)
 const tract=deep?.91:1.04
 const root=(deep?87:113)*(effort?1.02:scold?1.20:1)*(.96+draw()*.08)
 const shape=[],response=take%2
 let length=0,last=1
 for(let i=0;i<count;i++){
  let v=effort?2:(draw()*vowels.length)|0
  if(v===last&&!effort)v=(v+2)%vowels.length
  const dur=effort?.19+.037*draw():(scold?.098:.128)+draw()*.049+(i===count-1?.048:0)
  const c=effort?1:Math.floor(draw()*onset.length)
  const n=Math.round(dur*rate)
  shape.push({n,c,start:effort?[438,1238,2290]:onset[c],mid:effort?[349,1115,2230]:vowels[v],end:effort?[289,921,2080]:vowels[last],
   pitch:scold?.87+draw()*.34:.92+draw()*.18,weight:i===1||i===count-1?1:.72+draw()*.23})
  length+=n;last=v
 }
 let phase=0,jitter=1,smear=1,lpf=0,prev=0,prev2=0,cursor=0,power=0,freq=root,odd=0,volume=0
 const a=new Float32Array(length),bands=[105,143,205,237].map((bw,i)=>{
  const r=Math.exp(-Math.PI*bw/rate)
  return {a:0,r,b:r*r,c:(1-r)*[1,.97,.88,.42][i],y:0,z:0}
 })
 for(let s=0;s<count;s++){
  const {n,c,start,mid,end,pitch,weight}=shape[s]
  let env=0,goal=0
  for(let i=0;i<n;i++,cursor++){
   const u=i/n,p=cursor/length
   if(!(i%16)){
    const t=effort?clip(u*2):clip((u-.045)*3.45),tail=clip((u-.70)*3.33)*(effort?1:.29)
    for(let j=0;j<4;j++){
     const f=j===3?3310:lerp(lerp(start[j],mid[j],t),end[j],tail)
     const z=bands[j];z.a=2*z.r*Math.cos(tau*f*tract/rate)
    }
    const endPitch=clip((p-.70)/.3)*(scold?-.14:response?-.20:.166)
    const rise=Math.sin(Math.PI*p)*.13
    goal=root*(effort?1.34-.88*u+.12*Math.sin(tau*u):pitch+rise+endPitch+(.11-(scold?.22:.12)*u))
    env=effort?clip(u*13)*(1-.37*u)*clip((.99-u)*5.2):weight*((c===3?.13:.26)+.77*clip((u-(c===3?.12:.043))*6.4))*(1-.58*clip((u-.62)*2.9))
   }
   freq+=.0038*(goal-freq)
   phase+=freq*jitter/rate
   if(phase>=1){
    phase-=1;odd=1-odd;jitter=1+(draw()-.5)*(effort?.165:scold?.065:.045)
    smear=(.865+draw()*.26)*(1-odd*(effort?.44:scold?.17:.065))
   }
   const r=draw()*2-1
   const buzz=pulse[phase*1024|0]*smear
   const breath=effort?.18+.25*clip((u-.50)*5):.072+.022*scold
   const air=!effort&&c===3&&u<.22?.32:0
   lpf+=.7*(buzz-lpf)
   const x=lpf*(effort?clip((.66-u)*9):air?.18:1)+r*(breath+air)
   const dx=x-prev2;prev2=prev;prev=x
   let out=0
   for(let j=0;j<4;j++){
    const z=bands[j],y=z.a*z.y-z.b*z.z+z.c*dx
    z.z=z.y;z.y=y;out+=y
   }
   const gate=clip(cursor/(rate*.012))*clip((length-cursor)/(rate*.051))
   volume+=.05*(env-volume)
   const value=(out+.022*lpf+.021*r*air+.05*r*breath)*volume*gate
   a[cursor]=value;power+=value*value
  }
 }
 const normal=.225/Math.sqrt(power/length+1e-9)
 for(let i=0;i<length;i++)a[i]=.82*Math.tanh(normal*a[i])
 return a
}
// ヮ→ア opens from a brief lip-rounded /w/ to an open /a/. An /ɯʔ/ impact
// stays rounded in frequency, catches on a short breath, and has no pitched tail.
const reactionSemitones=[-4,-2,0,2,4]
function reactionProfile(o){
 if(!o||typeof o.name!=='string'||!o.name)return 2
 // Keep the voice tied to the saved person, not their current list position,
 // weight, equipment, face variation or a roll on every reaction.
 const token='room-voice-v1|'+JSON.stringify([o.name,o.seed??null,o.cm??null])
 let h=0x811c9dc5
 for(let i=0;i<token.length;i++)h=Math.imul(h^token.charCodeAt(i),0x01000193)
 h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35)
 return ((h^(h>>>16))>>>0)%reactionSemitones.length
}
function exclaim(grab,profile,take){
 const n=Math.round(rate*((grab?.205:.175)+.011*(take%3))), y=new Float32Array(n)
 const start=grab?[274,762,2312]:[365,1288,2202],end=grab?[743,1370,2563]:[308,1208,2175]
 const ring=[96,135,193,266].map((width,i)=>{
  const r=Math.exp(-Math.PI*width/rate)
  return {r,a:0,b:r*r,g:(1-r)*[1,.76,.51,.26][i],z:0,zz:0}
 })
 // 112 Hz is the middle of the former 99/126 Hz voices. Change only the
 // glottal pulse; hold sample duration and the vowel formants in place.
 const root=112*2**(reactionSemitones[profile]/12),tract=.97
 let seed=(grab?0x12942b21:0xfcb9e734)^((take+5091)*35017)
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1)
 let phase=0,f0=root,env=0,f=0,previous=0,odd=0,power=0
 let w=0,jitter=1,target=root,g=0
 for(let j=0;j<n;j++){
  const u=j/n
  if(!(j%8)){
   const mouth=clip((u-.025)/.39)
   w=grab?mouth*mouth*(3-2*mouth):.30+.70*u
   for(let i=0;i<4;i++){
    const r=ring[i], hz=(i===3?3480:lerp(start[i],end[i],w))*tract
    r.a=2*r.r*Math.cos(tau*hz/rate)
   }
   target=root*(grab?1.03+.44*Math.sin(Math.PI*clip(u*1.07))-.22*u:
    1.08+.19*Math.sin(Math.PI*clip(u*1.9))-.29*u)
   g=grab?(.32+.68*w)*clip(u*36)*clip((.99-u)*9)*(1-.27*u):
    clip(u*23)*clip((.91-u)*6.2)*(1-.59*u)
  }
  f0+=.011*(target-f0)
  phase+=f0*jitter/rate
  if(phase>=1){phase-=1;odd=1-odd;jitter=1+rand()*(grab?.015:.041)}
  const glottal=pulse[phase*1024|0]*(1-odd*(grab?.055:.29))
  const noise=rand()*(grab?.033+.025*w:.071+.19*clip((u-.49)*5))
  const breath=grab?1-.35*clip((u-.82)*5):clip((.80-u)*10)
  f+=.72*(glottal*breath+noise-f)
  const oral=f-previous;previous=f
  let resonant=0
  for(const r of ring){
   const v=r.a*r.z-r.b*r.zz+r.g*oral
   r.zz=r.z;r.z=v;resonant+=v
  }
  env+=.058*(g-env)
  const sample=(resonant+.026*f+.044*noise)*env*clip((1-u)*22)
  y[j]=sample;power+=sample*sample
 }
 const norm=(grab?.246:.207)/Math.sqrt(power/n+1e-9)
 for(let j=0;j<n;j++)y[j]=.82*Math.tanh(y[j]*norm)
 return y
}
// /i/ (narrow), a short unvoiced /t/ release, then /e/ stopped by a glottal
// closure. Pause the voice across /t/ rather than making it a two-note beep.
function hurts(deep,take){
 const dur=.221+.012*(take%3),n=Math.round(dur*rate),a=new Float32Array(n)
 const rings=[98,164,236,260].map((width,i)=>{
  const r=Math.exp(-Math.PI*width/rate)
  return {r,u:0,v:0,p:0,q:r*r,g:(1-r)*[.92,1,.54,.26][i]}
 })
 const base=(deep?111:143)*(.965+.041*(take%3)),tract=deep?.92:1.02
 const iVowel=[323,2180,2950,3700],tStop=[421,2275,2750,3610],eVowel=[534,1840,2570,3530]
 const t=.072+(.003*(take%3)),release=t+.024,voiceE=release+.017
 let seed=0x62f43815^((take+1)*94711)^(deep?0x332dc1:0)
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1)
 let ph=0,jitter=1,odd=0,pitch=base,env=0,lp=0,prior=0,noiseLow=0,power=0
 for(let j=0;j<n;j++){
  const sec=j/rate,first=sec<t,started=sec>voiceE,d=(sec-voiceE)/(dur-voiceE),u=sec/dur
  if(!(j%8)){
   const phase=first?clip(sec/t)**2:clip((sec-release)*27)
   for(let k=0;k<4;k++){
    const f=first?lerp(iVowel[k],tStop[k],phase*.39):lerp(tStop[k],eVowel[k],phase)
    const b=rings[k];b.p=2*b.r*Math.cos(tau*f*tract/rate)
   }
  }
  const root=base*(first?1.05+.12*Math.sin(Math.PI*sec/t):1.11+.18*clip(1-d)-.32*clip(d))
  pitch+=.009*(root-pitch)
  ph+=pitch*jitter/rate
  if(ph>=1){ph-=1;odd=1-odd;jitter=1+rand()*.029}
  const gated=first?clip(sec*180)*clip((t-sec)*187)*.84:started?clip((sec-voiceE)*166)*clip((dur-sec)*110)*(1-.51*clip(d)):0
  env+=.11*(gated-env)
  const white=rand();noiseLow+=.29*(white-noiseLow)
  const consonant=sec>=release&&sec<=voiceE+.011?Math.exp(-Math.max(0,sec-release)*154)*clip((sec-release)*1200):0
  const x=pulse[ph*1024|0]*(1-odd*(deep?.11:.068))*env+white*.057*env+consonant*(white-noiseLow)*.57
  lp+=.76*(x-lp)
  const voiced=lp-prior;prior=lp
  let body=0
  for(const b of rings){
   const q=b.p*b.u-b.q*b.v+b.g*voiced
   b.v=b.u;b.u=q;body+=q
  }
  const out=(body+.037*lp+.024*white*consonant)*clip((1-u)*32)
  a[j]=out;power+=out*out
 }
 const norm=.245/Math.sqrt(power/n+1e-9)
 for(let j=0;j<n;j++)a[j]=.82*Math.tanh(norm*a[j])
 return a
}
// Mixer: one foreground pair (ordinary chatter gives way to an argument) and a
// single effort sound across the room, plus the player’s direct grab cue.
const bank=new Map(),live=new Set()
let ctx,bus,filter,crowd,focus=null,manualMute=false,zoom=.22,dial=-1,sequence=0,lastWall=-1,lastGrab=-1,lastBump=-1,grabs=0,bumps=0
function ready(){
 return !manualMute&&typeof muted!=='undefined'&&!muted&&typeof mode!=='undefined'&&mode==='home'&&
  !document.hidden&&typeof ac!=='undefined'&&ac?.state==='running'
}
function clear(which='all',instant=false){
 for(const rec of live){
  if(rec.stopping&&!instant||which!=='all'&&which!==rec.group)continue
  rec.stopping=true
  try{
   const now=ctx.currentTime,g=rec.level.gain
   g.cancelScheduledValues(now)
   if(instant||rec.start>now){g.setValueAtTime(0,now);rec.src.stop(now)}
   else{g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(0,now+.023);rec.src.stop(now+.025)}
  }catch{}
 }
}
function stop(){
 focus=null;lastWall=lastGrab=lastBump=-1;clear('all',true)
 if(crowd&&ctx){const g=crowd.gain;g.cancelScheduledValues(ctx.currentTime);g.setValueAtTime(1,ctx.currentTime)}
}
function state(){if(ctx?.state!=='running')stop()}
function mute(off){manualMute=!!off;if(manualMute)stop()}
function interrupt(id){
 if(focus&&(id===focus.a||id===focus.b)){clear('pair');focus=null}
}
function tune(){
 if(!bus||Math.abs(zoom-dial)<.003)return
 const at=ctx.currentTime
 const volume=.057+.066*zoom,cut=1820+1820*zoom
 for(const [param,value] of [[bus.gain,volume],[filter.frequency,cut]]){
  if(dial<0)param.value=value
  else{param.cancelScheduledValues(at);param.setTargetAtTime(value,at,.08)}
 }
 dial=zoom
}
function connect(){
 if(!ready())return false
 if(ac!==ctx){
  stop();ctx?.removeEventListener?.('statechange',state)
  bus?.disconnect();filter?.disconnect();crowd?.disconnect();bank.clear()
  ctx=ac;ctx.addEventListener?.('statechange',state)
  bus=ctx.createGain();filter=ctx.createBiquadFilter();crowd=ctx.createGain();crowd.connect(bus)
  filter.type='lowpass';filter.Q.value=-2
  bus.connect(filter);filter.connect(typeof OjiOptions==='undefined'?ctx.destination:OjiOptions.bus(ctx,'voice'))
  dial=-1;tune()
 }
 return true
}
function speak(type,deep,take,actor,at,end,amount,person){
 const reaction=type==='grab'||type==='wall',profile=reaction?reactionProfile(person):null
 const key=type+':'+(reaction?profile:Number(deep))+':'+take
 let b=bank.get(key)
 if(!b){
  const data=type==='bump'?hurts(deep,take):reaction?exclaim(type==='grab',profile,take):phrase(type,deep,take)
  b=ctx.createBuffer(1,data.length,rate);b.getChannelData(0).set(data);bank.set(key,b)
 }
 const src=ctx.createBufferSource(),level=ctx.createGain(),grip=type==='grab',effort=type==='wall',impact=type==='bump'
 const out=grip||effort?(typeof OjiOptions==='undefined'?ctx.destination:OjiOptions.bus(ctx,'voice')):impact?bus:crowd
 const pan=typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():null
 const speed=reaction?1:.963+((actor*13+take*17+(grip?grabs:impact?bumps:sequence)*3)>>>0)%9*.009
 src.buffer=b;src.playbackRate.value=speed
 src.connect(level)
 if(pan){pan.pan.value=effort||grip||impact?0:deep?.135:-.135;level.connect(pan);pan.connect(out)}
 else{amount*=.71;level.connect(out)}
 const start=Math.max(ctx.currentTime+.002,at),finish=Math.min(start+b.duration/speed,end)
 const rec={src,level,start,group:grip?'grab':effort?'wall':impact?'bump':'pair'}
 src.onended=()=>{live.delete(rec);src.disconnect();level.disconnect();pan?.disconnect()}
 const g=level.gain
 g.value=amount
 if(finish<start+b.duration/speed){
  g.setValueAtTime(amount,Math.max(start,finish-.055));g.linearRampToValueAtTime(0,finish)
 }
 src.start(start);src.stop(finish);live.add(rec)
 return finish
}
function run(){
 const q=focus,now=ctx.currentTime
 if(!q||q.end<=now){focus=null;return}
 const chat=q.kind==='talk',shove=q.kind==='shove'
 // Use audio time rather than wall timers. A late frame drops missed turns, never
 // replays them; the end of a gesture bounds all outstanding voice buffers.
 for(let i=0;i<2;i++){
  const at=Math.max(q.next[i],now+.004)
  if(at>now+.09||q.end-at<(shove?.18:.37))continue
  const take=((q.seed+q.count[i]*2)%6+i)%6
  const end=speak(q.kind,Boolean(i^q.flip),take,i?q.b:q.a,at,q.end,chat?1:shove?.77:.88)
  q.count[i]++
  if(chat){q.next[i]=Infinity;q.next[1-i]=end+.095+.021*(take%4)}
  else q.next[i]=end+(shove?.21:.105)+.035*(take%5)
 }
}
function pair(kind,a,b,sec){
 if(!['talk','argue','shove'].includes(kind)||!Number.isFinite(sec)||sec<.36||a===b||!connect())return
 const now=ctx.currentTime
 if(focus&&now<focus.end){
  if(focus.kind!=='talk'||kind==='talk')return
  clear('pair')
 }
 const seed=((++sequence*13+a*7+b*3)>>>0)%6
 focus={kind,a,b,seed,flip:Number(a>b)^(Math.min(a,b)&1),end:now+Math.min(6,sec)-.02,
  count:[0,0],next:[now+.035,kind==='talk'?Infinity:now+(kind==='shove'?.24:.18)+.022*seed]}
 run()
}
function wall(id,strength=1,person){
 if(!connect())return
 const now=ctx.currentTime
 if(now-lastWall<.26)return
 lastWall=now;interrupt(id)
 speak('wall',Boolean(id&1),(++sequence%3),id,now+.018,now+.35,.37+.15*clip(strength),person)
}
function grab(id,person){
 if(!Number.isInteger(id)||id<0||!connect())return
 const now=ctx.currentTime
 if(now-lastGrab<.249)return
 lastGrab=now;interrupt(id)
 // Picking up a player-selected visitor is a foreground action even at full wide.
 // Fixed gain (and no distant low-pass) keeps the feedback clear without ducking music.
 speak('grab',Boolean(id&1),(++grabs%3),id,now+.003,now+.256,.42,person)
}
function bump(id,strength){
 if(!Number.isInteger(id)||id<0||!connect())return
 const now=ctx.currentTime
 if(now-lastBump<.30)return
 lastBump=now
 const g=crowd.gain
 g.cancelScheduledValues(now)
 g.setValueAtTime(g.value,now)
 // Duck only muttering during the exclamation; never interrupt the pair or the score.
 g.linearRampToValueAtTime(.38,now+.026)
 g.setValueAtTime(.38,now+.187)
 g.linearRampToValueAtTime(1,now+.33)
 speak('bump',Boolean(id&1),(++bumps%6),id,now+.028,now+.30,1.57+.44*clip(Number.isFinite(strength)?strength:1))
}
function update(value){
 if(Number.isFinite(value))zoom=clip(value)
 if(!ready()){if(focus)stop();return}
 if(!ctx)return
 if(ctx!==ac){stop();return}
 tune()
 if(focus)run()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
globalThis.addEventListener?.('pagehide',stop)
// A browser without Web Audio must never affect the room simulation.
function safe(fn){return (...args)=>{try{fn(...args)}catch{stop()}}}
globalThis.OjiVoice={pair:safe(pair),wall:safe(wall),grab:safe(grab),bump:safe(bump),update:safe(update),mute,stop,interrupt}
})();
