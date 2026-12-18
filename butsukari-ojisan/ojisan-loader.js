/* v90: startup loading shows the opening's first frame (title poster) with a percentage bar.
   Loading UI only; no timers or startup logic. Same device test as the title screen. */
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
/* v90: mid-game wait. Blurs the screen and shows a spinner in a rounded square,
   only when the wait is actually noticeable (not on a fast load), then runs next(). */
const SLWait=(()=>{
 let el=null,shownAt=0,timer=0,busy=false
 function show(){
  if(el)return
  el=document.createElement('div');el.className='sl-wait';el.setAttribute('role','status');el.setAttribute('aria-label','読み込み中')
  el.innerHTML='<div class="sl-wait-box"><span class="sl-wait-ring"></span></div>'
  ;document.body.appendChild(el);shownAt=performance.now()
 }
 function hide(){clearTimeout(timer);timer=0;if(el)el.remove();el=null}
 function hold(promise,next,delay=160){
  if(busy)return false
  busy=true;timer=setTimeout(show,delay)
  const finish=()=>{
   const left=el?Math.max(0,320-(performance.now()-shownAt)):0
   setTimeout(()=>{hide();busy=false;next()},left)
  }
  Promise.resolve(promise).then(finish,finish)
  return true
 }
 return Object.freeze({hold,busy:()=>busy})
})()
