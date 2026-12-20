 

const SLLoading=(()=>{
 let el=null, meter=null, fill=null, label=null, value=0
 const pc=()=>{const n=globalThis.navigator,ua=String(n?.userAgent||'');return !(n?.userAgentData?.mobile||/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(ua)||String(n?.platform||'')==='MacIntel'&&Number(n?.maxTouchPoints)>1)}
 function open(){
  if(el)return
  const poster=pc()?'ojisan-title-poster-wide.webp':'ojisan-title-poster.webp'
  el=document.createElement('div'); el.className='sl-load-screen'
  el.innerHTML='<img class="sl-load-poster" alt="" decoding="async" fetchpriority="high" src="'+poster+'"><div class="sl-load-grade"></div>'+
   '<div class="sl-load-stack"><div class="sl-load-progress" role="progressbar" aria-label="読み込み中" aria-valuemin="0" aria-valuemax="100"><span class="sl-load-fill"></span></div><span class="sl-load-number" aria-hidden="true"></span></div>'
  const img=el.querySelector('.sl-load-poster')
  const show=()=>img.classList.add('in')
  if(img.complete&&img.naturalWidth)show();else img.addEventListener('load',show,{once:true})
  meter=el.querySelector('.sl-load-progress');fill=el.querySelector('.sl-load-fill');label=el.querySelector('.sl-load-number')
  ;(document.body||document.documentElement).appendChild(el)
  set(0)
 }
 function set(n){
  if(!el||!Number.isFinite(n))return
  value=Math.min(100,Math.max(0,Math.round(n)))
  meter.setAttribute('aria-valuenow',String(value))
  fill.style.transform='scaleX('+(value/100)+')'
  label.textContent=value+'%'
 }
 function close(){if(el)el.remove(); el=meter=fill=label=null;value=0}
 return Object.freeze({open,set,close})
})()

const SLWait=(()=>{
 let current=null
 const threshold=300
 function show(job){
  if(current!==job||job.el)return
  const options=typeof OjiOptions==='undefined'?null:OjiOptions
  const n=navigator,light=options?.get().quality==='low'||(n.deviceMemory||8)<=4||(n.hardwareConcurrency||8)<=4||n.connection?.saveData||matchMedia('(prefers-reduced-transparency: reduce)').matches
  const el=job.el=document.createElement('div')
  el.className='sl-wait'+(light?' sl-wait-lite':'')+(options?.reduced()?' sl-wait-still':'')
  el.setAttribute('role','status');el.setAttribute('aria-label',job.label)
  el.innerHTML='<div class="sl-wait-box"><span class="sl-wait-ring" aria-hidden="true"></span></div>'
  document.body.appendChild(el)
  job.long=setTimeout(()=>{
   if(current!==job)return
   const caption=document.createElement('span');caption.textContent=job.label;el.appendChild(caption)
  },1700)
 }
 function release(job){
  if(current!==job)return false
  current=null
  clearTimeout(job.delay);clearTimeout(job.long);cancelAnimationFrame(job.paint)
  job.el?.remove()
  if(job.root){
   if(job.prev===null)job.root.removeAttribute('aria-busy')
   else job.root.setAttribute('aria-busy',job.prev)
  }
  return true
 }
 function cancel(){
  const j=current
  if(j&&release(j))j.abort.abort()
 }
 function run(work,done,label='準備中',fallback=done){
  if(current)return false
  const root=document.querySelector('main'),abort=new AbortController()
  const job=current={abort,label,root,prev:root?.getAttribute('aria-busy')}
  root?.setAttribute('aria-busy','true')
  job.delay=setTimeout(()=>{job.paint=requestAnimationFrame(()=>show(job))},threshold)
  const finish=(fn,v)=>{if(release(job))fn(v)}
  let result
  try{result=work(abort.signal)}catch(err){finish(fallback,err);return true}
  Promise.resolve(result).then(v=>finish(done,v),err=>finish(fallback,err))
  return true
 }
 
 const yieldTask=()=>globalThis.scheduler?.yield?.()??new Promise(r=>setTimeout(r,0))
 function block(e){
  if(!current)return
  if(e.cancelable)e.preventDefault()
  e.stopImmediatePropagation()
 }
 for(const name of ['pointerdown','pointerup','click','dblclick','contextmenu','touchstart','mousedown','keydown','wheel'])
  window.addEventListener(name,block,{capture:true,passive:false})
 window.addEventListener('pagehide',cancel)
 return Object.freeze({run,cancel,yieldTask,busy:()=>!!current})
})()
