/* Shoulder League | Original scene scores. No second AudioContext, scene timers or gameplay RNG.
   MP3s have 250 ms handles at both ends. Scene beds wrap. Victory is a one-shot. */
const SLscore=(()=>{
 const beds={menu:32,battle:25.6,underground:25.6,room:24,shop:20,victory:0},bank=new Map(),loading=new Map()
 const heavy=new Set(['hit','crush','dash','dodgeClean','readSlip','guardDeflect','guard','chargeFull','chargeBuild','bell','clashMeet','clashFinish','clashRelease','clashGrip','clashResist','ultraReady'])
 let current=null,scene='',track='',ctx=null,away=false,played=false
 function battleBed(key){return key==='battle'||key==='underground'}
 function head(name){return name==='underground'||name==='shop'?.250:beds[name]?.17:0}
 function volume(){return track==='victory'?.44:track==='battle'?.182:track==='underground'?.156:track==='room'?.155:track==='shop'?.17:scene==='result'?.154:.207}
 function quiet(){return !!(away||document.hidden||muted)}
 function go(param,to,sec,when=ctx.currentTime){
  const v=param.value;param.cancelScheduledValues(when);param.setValueAtTime(v,when)
  if(sec)param.linearRampToValueAtTime(to,when+sec)
  else param.setValueAtTime(to,when)
 }
 function stop(hard=false){
  const old=current;if(!old)return
  current=null
  try{
   const release=hard?0:.045
   go(old.level.gain,0,release)
   old.src.stop(ctx.currentTime+release)
  }catch{}
 }
 function soften(name){
  if(!current||!battleBed(current.key)||quiet())return
  if(!heavy.has(name)&&!String(name).startsWith('ult'))return
  try{
   const at=ctx.currentTime,a=current.side.gain
   const deep=['dodgeClean','readSlip','chargeBuild','clashGrip','clashResist'].includes(name)
   go(a,deep?.20:.42,.008,at)
   a.setValueAtTime(deep?.20:.42,at+(name==='chargeBuild'?.40:.104))
   a.linearRampToValueAtTime(1,at+(name==='chargeBuild'?.64:.276))
  }catch{}
 }
 function loopBed(buffer,key){
  if(!beds[key])return buffer
  // Crossfade the last 40 ms against an identical phase before the first loop sample,
  // never fading to zero. Codec delay, padding and sample-rate conversion stay outside.
  const sr=buffer.sampleRate,start=Math.round(sr*head(key)),end=start+Math.round(sr*beds[key]),n=Math.round(sr*.040)
  if(end>buffer.length||start<n)throw Error('incomplete loop')
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
   const a=buffer.getChannelData(ch)
   for(let i=0;i<n;i++){
    const w=.5-.5*Math.cos(Math.PI*(i+1)/n)
    a[end-n+i]=a[end-n+i]*(1-w)+a[start-n+i]*w
   }
  }
  return buffer
 }
 function preload(key){
  if(!ctx||!key||loading.has(key)||bank.has(key)||typeof fetch!=='function')return
  const soundcard=ctx
  const p=fetch('sl-'+key+'.mp3').then(r=>{if(!r.ok)throw Error('missing score');return r.arrayBuffer()})
   .then(bytes=>new Promise((resolve,reject)=>soundcard.decodeAudioData(bytes,resolve,reject)))
   .then(buffer=>{
    bank.set(key,loopBed(buffer,key))
    // v84: keep at most three decoded songs (about 12 MB each) in memory.
    // The oldest one that is not playing is dropped and decoded again if needed.
    for(const old of bank.keys()){if(bank.size<=3)break;if(old!==track&&old!==key&&old!==current?.key)bank.delete(old)}
    if(key===track&&key!=='victory')sync()
   }).catch(()=>{}).finally(()=>loading.delete(key))
  loading.set(key,p)
 }
 function sync(){
  try{
   if(!ctx||!track||muted){stop(muted);return}
   if(current&&current.key!==track)stop()
   if(quiet()){
    if(current&&!current.paused){
     current.paused=true;go(current.level.gain,0,0);current.src.playbackRate.value=0
    }
    return
   }
   if(ctx.state!=='running')return
   if(current){
    if(current.paused){current.paused=false;current.src.playbackRate.value=1}
    if(current.volume!==volume()||current.level.gain.value===0){
     current.volume=volume();go(current.level.gain,current.volume,.125)
    }
    return
   }
   if(track==='victory'){
    // Mark consumed before starting, including the short fallback on a cold/offline cache.
    if(played||age>.13)return
    played=true
    if(!bank.has(track)){Ringside.play(ctx,'win',.86,0,'bgm');return}
   }else if(!bank.has(track)){preload(track);return}
   const src=ctx.createBufferSource(),level=ctx.createGain(),side=ctx.createGain()
   const key=track,offset=head(key),volumeNow=volume()
   src.buffer=bank.get(key);src.loop=!!beds[key]
   {const keep=bank.get(key);bank.delete(key);bank.set(key,keep)}
   if(src.loop){src.loopStart=offset;src.loopEnd=offset+beds[key]}
   src.connect(level);level.connect(side);side.connect(typeof OjiOptions==='undefined'?ctx.destination:OjiOptions.bus(ctx,'bgm'))
   const channel={key,src,level,side,volume:volumeNow,paused:false}
   src.onended=()=>{
    if(current===channel)current=null
    src.disconnect();level.disconnect();side.disconnect()
   }
   const when=ctx.currentTime
   level.gain.setValueAtTime(0,when)
   level.gain.linearRampToValueAtTime(volumeNow,when+(key==='victory'?.004:battleBed(key)?.115:.25))
   src.start(when,offset)
   current=channel
  }catch{/* A missing music backend must never affect the match or the receipt. */}
 }
 function enter(m){
  if(m==='victory'&&scene!==m)played=false
  scene=m
  const matchTrack=typeof SLleague!=='undefined'&&SLleague.isCup()?'underground':'battle'
  track=m==='show'||m==='ko'||!m?'':m==='victory'?'victory':(m==='home'||m==='oji-room-edit')?'room':m==='oji-shop'?'shop':m==='fight'&&!tutorialPause?matchTrack:'menu'
  if(m==='vs'||m==='fight'){preload('victory');preload(matchTrack)}
  sync()
 }
 function wake(){
  try{
   if(!ctx&&!muted)ac??=new (globalThis.AudioContext||globalThis.webkitAudioContext)()
   if(!ac)return
   if(ctx!==ac){ctx=ac;ctx.addEventListener?.('statechange',sync)}
   if(!muted&&(ctx.state==='suspended'||ctx.state==='interrupted'))ctx.resume()?.then?.(sync,()=>{})
   enter(mode)
  }catch{}
 }
 function restore(){
  away=false
  if(!document.hidden&&!muted&&ctx&&ctx.state!=='running'){
   try{ctx.resume()?.then?.(sync,()=>{})}catch{}
  }
  sync()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)sync();else restore()})
 globalThis.addEventListener?.('pagehide',()=>{away=true;sync()})
 globalThis.addEventListener?.('pageshow',restore)
 // On touch-only WebKit the user activation can come on touchend, not pointerdown.
 document.addEventListener('touchend',()=>{if(!ac||ac.state!=='running')wake()},{capture:true,passive:true})
 document.addEventListener('keydown',()=>{if(!ac||ac.state!=='running')wake()},true)
 return {enter,wake,soften}
})()
