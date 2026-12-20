 
const OjiOptions=(()=>{
 const KEY='ojiOptionsV1', defaults=Object.freeze({master:100,bgm:100,sfx:100,voice:100,quality:'auto',fps:'auto',motion:'auto',aspect:'auto'})
 const channels=['bgm','sfx','voice'],unscaled=new WeakMap(),graphs=new Set()
 let values={...defaults},unknown=false
 const enums={quality:['auto','low','standard','high'],fps:['auto','30','60'],motion:['auto','reduce'],aspect:['auto','wide']}
 const valid=(k,v)=>Object.hasOwn(defaults,k)&&(enums[k]?enums[k].includes(v):Number.isInteger(v)&&v>=0&&v<=100)
 try{
  const raw=localStorage[KEY]
  if(raw){const info=JSON.parse(raw);if(info?.v!==1)unknown=true;else for(const k of Object.keys(defaults))if(valid(k,info[k]))values[k]=info[k]}
 }catch{unknown=true}
 function save(next){
  if(unknown)return false
  try{const text=JSON.stringify({v:1,...next});localStorage[KEY]=text;if(localStorage[KEY]!==text)return false}catch{return false}
  values=next
  for(const item of graphs)if(item.ctx.state==='closed'){graphs.delete(item);unscaled.delete(item.ctx)}else sync(item)
  if(typeof document!=='undefined'&&document.documentElement?.dataset){
   document.documentElement.dataset.ojiAspect=values.aspect
   if(values.motion==='reduce')document.documentElement.dataset.ojiMotion='reduce'
   else delete document.documentElement.dataset.ojiMotion
  }
  return true
 }
 function set(k,v){return valid(k,v)&&(values[k]===v||save({...values,[k]:v}))}
 function reset(){return save({...defaults})}
 function sync({ctx,nodes}){
  for(const [k,n] of Object.entries(nodes)){
   const f=values[k]/100,g=n.gain
   if(typeof g.cancelScheduledValues==='function'&&typeof g.setTargetAtTime==='function'){
    g.cancelScheduledValues(ctx.currentTime);g.setTargetAtTime(f,ctx.currentTime,.022)
   }else g.value=f
  }
 }
 function bus(ctx,k){
  if(!ctx||typeof ctx.createGain!=='function'||!channels.includes(k))return ctx?.destination
  let item=unscaled.get(ctx)
  if(!item){
   try{
    const nodes={master:ctx.createGain()}
    nodes.master.connect(ctx.destination)
    for(const name of channels){nodes[name]=ctx.createGain();nodes[name].connect(nodes.master)}
    item={ctx,nodes}
    for(const [name,n] of Object.entries(nodes))n.gain.value=values[name]/100
    unscaled.set(ctx,item);graphs.add(item)
   }catch{return ctx.destination}
  }
  return item.nodes[k]
 }
 function systemMotion(){
  try{return typeof matchMedia==='function'&&!!matchMedia('(prefers-reduced-motion: reduce)').matches}catch{return false}
 }
 const reduced=()=>values.motion==='reduce'||systemMotion()
 const mobileAuto=()=>values.quality==='auto'&&typeof OjiDesk!=='undefined'&&OjiDesk.large&&!OjiDesk.large()
 const edgeSmoothing=()=>values.quality!=='low'&&!mobileAuto()
 function renderRatio(base,webgl){
  
  
  const phone=mobileAuto()
  const f=values.quality==='low'?.72:values.quality==='high'?1.23:phone?.8:1
  if(phone)return Math.max(base*f,Math.min(base,1.2)) 
  return values.quality==='high'?Math.min(Math.max(base,webgl?2.5:1.8),base*f):base*f
 }
 function fightRatio(pit,webgl){
  if(!webgl)return renderRatio(pit?.88:1.25,false)
  
  
  if(values.quality==='low')return pit?1:1.1
  if(mobileAuto())return pit?1.16:1.3
  return renderRatio(pit?1.65:2,true)
 }
 let paintRate='',paintScene='',nextPaint=-Infinity
 function shouldPaint(now,scene){
  const rate=values.fps
  if(rate==='auto')return true
  if(rate!==paintRate||scene!==paintScene||now+500<nextPaint){paintRate=rate;paintScene=scene;nextPaint=now}
  if(now+.30<nextPaint)return false
  const period=1000/Number(rate)
  nextPaint=nextPaint+period
  if(now>=nextPaint)nextPaint=now+period
  return true
 }
 function invalidatePaint(){nextPaint=-Infinity;paintRate=''}
 if(typeof document!=='undefined'&&document.documentElement?.dataset){
  document.documentElement.dataset.ojiAspect=values.aspect
  if(values.motion==='reduce')document.documentElement.dataset.ojiMotion='reduce'
 }
 return Object.freeze({get:()=>({...values}),set,reset,bus,reduced,systemMotion,renderRatio,fightRatio,edgeSmoothing,shouldPaint,invalidatePaint})
})()
