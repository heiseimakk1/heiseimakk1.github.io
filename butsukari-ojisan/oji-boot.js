/* Real progress: completed local scripts first, then title image decodes if returning.
   A first visit or preserved receipt never loads the returning-title atlas/video. */
const SLBoot=(()=>{
 const total=Number(document.currentScript?.dataset?.bootTotal)||0
 const real=!!(document.body?.appendChild||document.documentElement?.appendChild)
 let loaded=0,core=false,closed=false,assetCount=0
 const seen=new WeakSet()
 if(real)SLLoading.open()
 const bump=e=>{
  const script=e.target,n=Number(script?.dataset?.ojiBoot)
  if(!real||core||!Number.isFinite(n)||n<=0||seen.has(script))return
  seen.add(script);loaded+=n
  SLLoading.set(1+Math.floor(86*Math.min(1,loaded/Math.max(total,1))))
 }
 document.addEventListener('load',bump,true);document.addEventListener('error',bump,true)
 function ready(){
  if(core)return
  core=true
  document.removeEventListener?.('load',bump,true)
  document.removeEventListener?.('error',bump,true)
  if(real&&!closed)SLLoading.set(88)
 }
 function image(){
  if(!real||closed)return
  assetCount++;SLLoading.set(88+Math.min(11,Math.floor(assetCount*11/4)))
 }
 function done(){
  if(!real||closed)return
  closed=true
  SLLoading.set(100)
  // Wait for the new route's first paint, not a minimum duration or an artificial timer.
  requestAnimationFrame(()=>requestAnimationFrame(()=>SLLoading.close()))
 }
 return Object.freeze({ready,image,done})
})()
