/* Visual coordinates and stroke timing come from the customer's supplied parts. */
const SLTitle=(()=>{
 const brand='ぶつかりおじさん列伝'
 // v79: PC wording. The title can draw before oji-v53-desktop.js loads, so fall back to the same UA test.
 const startWord=()=>{const n=globalThis.navigator,ua=String(n?.userAgent||'');const pc=typeof OjiDesk!=='undefined'?OjiDesk.large():!(n?.userAgentData?.mobile||/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(ua)||String(n?.platform||'')==='MacIntel'&&Number(n?.maxTouchPoints)>1);return pc?'クリックしてスタート':'タップしてスタート'}
 const rootClass='brand-title'
 const imageRoot='oji-title-'
 const portrait=Object.freeze({movie:'ojisan-title-fight.mp4',poster:'ojisan-title-poster.webp',inkW:208,inkH:450})
 const landscape=Object.freeze({movie:'ojisan-title-fight-wide.mp4',poster:'ojisan-title-poster-wide.webp',inkW:416,inkH:234,desktop:true})
 const chooseMedia=()=>typeof OjiDesk!=='undefined'&&OjiDesk.large()?landscape:portrait
 const paint={slamIn:1495,impact:1655,land:1795,inkEnd:1945,stamp:1965,stampEnd:2175,sub:2175,subEnd:2785,tap:2775,still:2965}
 const saturate=(x)=>Math.max(0,Math.min(1,x))
 const easing=(x)=>1-(1-saturate(x))**3
 const smooth=x=>{x=saturate(x);return x*x*(3-2*x)}
 function drawRoomBrand(){
  return '<div class="roomBrand"><img src="'+imageRoot+'logo.webp" width="998" height="333" alt="'+brand+'"><h1 class="roomAnnounce">おじリウム'+(typeof roomHeadcount==='function'?roomHeadcount():'')+'</h1></div>'
 }
 function returning(o){return !!(o.count>0&&!o.noSave&&!o.pending&&!o.invite)}
 function states(ms,reduce=false){
  if(reduce)return {elapsed:paint.still,wipe:1,ret:1,retY:0,retX:0,seal:1,sealScale:1,sub:1,tap:true,shakeX:0,shakeY:0,finished:true}
  const fall=saturate((ms-paint.slamIn)/(paint.impact-paint.slamIn))
  const recover=saturate((ms-paint.impact)/(paint.land-paint.impact))
  const hitT=Math.max(0,ms-paint.impact)
  const stampP=saturate((ms-paint.stamp)/(paint.stampEnd-paint.stamp))
  return {elapsed:ms,
   wipe:saturate((ms-paint.impact)/(paint.inkEnd-paint.impact)),
   ret:ms<paint.slamIn?0:ms<paint.impact?1.58-.615*(fall**1.88):.965+.035*easing(recover),
   retY:ms<paint.impact?-180*(1-fall**1.65):0,retX:ms<paint.impact?-151*(1-fall**1.7):0,
   seal:ms>=paint.stamp?1:0,sealScale:1+.205*(1-easing(stampP)),
   sub:smooth((ms-paint.sub)/(paint.subEnd-paint.sub)),
   shakeX:ms<paint.impact||hitT>210?0:Math.sin(hitT*.091)*5.8*(1-hitT/210)**2,
   shakeY:ms<paint.impact||hitT>210?0:-Math.cos(hitT*.070)*5*(1-hitT/210)**2,
   tap:ms>=paint.tap,finished:ms>=paint.still}
 }
 function artImage(path){return new Promise(resolve=>{
  if(typeof Image!=='function'){resolve(null);return}
  const image=new Image()
  let settled=false
  const report=()=>{if(settled)return;settled=true;SLBoot.image()}
  const done=value=>{report();resolve(value)}
  image.onload=()=>{
   // Safari's decode() can reject for an already loaded WebP; naturalWidth is the fallback.
   if(typeof image.decode==='function')image.decode().then(()=>done(image),()=>done(image.naturalWidth?image:null))
   else done(image)
  }
  image.onerror=()=>done(null);image.decoding='async';image.src=path
 })}
 function clipWorkers(fig,order,parts){
  const a=document.createElement('canvas'),b=document.createElement('canvas')
  a.width=b.width=fig.naturalWidth;a.height=b.height=fig.naturalHeight
  const ac=a.getContext('2d',{willReadFrequently:true}),bc=b.getContext('2d',{willReadFrequently:true})
  ac.drawImage(fig,0,0);bc.drawImage(order,0,0)
  return parts.slice(0,22).map(([x,y,w,h])=>{
   const color=ac.getImageData(x,y,w,h),stamp=bc.getImageData(x,y,w,h).data
   const when=new Uint8Array(w*h)
   for(let i=0;i<when.length;i++)when[i]=stamp[i*4]
   return {color,when,screen:ac.createImageData(w,h)}
  })
 }
 function clipPaint(ctx,state,atlas,lut,partial,source){
  const {w,h,parts}=SLTitleAtlas
  ctx.setTransform(ctx.canvas.width/w,0,0,ctx.canvas.height/h,0,0)
  ctx.clearRect(0,0,w,h)
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
  for(let i=0;i<25;i++){
   const p=parts[i], [u,v,sw,sh,x,y,dw,dh,begin,hold]=p
   if(i<22){
    const progress=(state.elapsed-begin)/hold
    if(progress<=0)continue
    if(progress>=1){ctx.drawImage(atlas,u,v,sw,sh,x,y,dw,dh);continue}
    const item=lut[i],dst=item.screen.data,src=item.color.data
    const cutoff=saturate(progress)*260-2
    dst.set(src)
    for(let j=0;j<item.when.length;j++)dst[j*4+3]=src[j*4+3]*saturate((cutoff-item.when[j])/10)
    if(partial.width!==sw||partial.height!==sh){partial.width=sw;partial.height=sh}
    source.putImageData(item.screen,0,0)
    ctx.drawImage(partial,0,0,sw,sh,x,y,dw,dh)
   }else if(i===22){
    if(!state.ret)continue
    const originX=x+dw*.53,originY=y+dh*.51
    ctx.save();ctx.translate(originX+state.retX,originY+state.retY);ctx.scale(state.ret,state.ret);ctx.translate(-originX,-originY)
    ctx.drawImage(atlas,u,v,sw,sh,x,y,dw,dh);ctx.restore()
   }else if(i===23){
    if(state.sub<=0)continue
    ctx.save();ctx.globalAlpha=state.sub;ctx.drawImage(atlas,u,v,sw,sh,x,y,dw,dh);ctx.restore()
   }else{
    if(state.seal<=0)continue
    const originX=2108,originY=569
    ctx.save();ctx.translate(originX,originY);ctx.scale(state.sealScale,state.sealScale);ctx.translate(-originX,-originY)
    ctx.drawImage(atlas,u,v,sw,sh,x,y,dw,dh);ctx.restore()
   }
  }
 }
 function inkPaint(ctx,center,wipe){
  const W=ctx.canvas.width,H=ctx.canvas.height,X=center[0],Y=center[1]
  ctx.globalCompositeOperation='source-over';ctx.fillStyle='#030405';ctx.fillRect(0,0,W,H)
  if(wipe<=0)return
  const e=1-(1-wipe)**1.8
  const radius=Math.hypot(Math.max(X,W-X),Math.max(Y,H-Y))*1.35*e
  ctx.globalCompositeOperation='destination-out'
  ctx.fillStyle='#fff';ctx.beginPath()
  for(let i=0;i<=120;i++){
   const a=(i%120)/120*Math.PI*2
   const b=radius*(1+.116*Math.sin(5*a+.16)+.082*Math.cos(11*a+.4)+.031*Math.sin(23*a-.28)+.020*Math.cos(49*a))
   const x=X+Math.cos(a)*b,y=Y+Math.sin(a)*b
   if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
  }
  ctx.closePath();ctx.fill()
  // Frayed drops just ahead of the main edge; deterministic and light on the phone.
  for(let i=0;i<19;i++){
   const a=i*2.399963+.245,b=radius*(1.085+(i%5)*.037)
   const x=X+Math.cos(a)*b,y=Y+Math.sin(a)*b,r=Math.max(.55,Math.min(W*.035,radius*(.012+(i%5)*.006)))
   ctx.beginPath();ctx.ellipse(x,y,r*1.4,r*.7,a,0,Math.PI*2);ctx.fill()
  }
  ctx.globalCompositeOperation='source-over'
 }
 function markup(media){
  return '<section class="brandTitle" data-title-phase="intro" aria-label="'+brand+' タイトル画面">'+
   '<div class="brandFilm" aria-hidden="true"><img class="brandPoster" alt="" src="'+media.poster+'">'+
   '<video class="brandVideo" muted autoplay playsinline loop preload="none" tabindex="-1" aria-hidden="true"></video>'+
   '<div class="brandFilmGrade"></div></div>'+
   '<canvas class="brandInk" width="'+media.inkW+'" height="'+media.inkH+'" aria-hidden="true"></canvas>'+
   '<div class="brandFrame"><canvas class="brandArt" width="998" height="333" aria-hidden="true"></canvas>'+
   '<img class="brandFlat" width="998" height="333" src="'+imageRoot+'logo.webp" alt="'+brand+'" hidden>'+
   '<div class="brandTextFallback" hidden>'+brand+'</div></div>'+
   '<button type="button" class="brandStartArea" aria-label="タイトル演出をスキップ"><span class="brandTap" hidden>'+startWord()+'</span></button>'+
   OjiChrome.titleTools()+'</section>'
 }
 function launch(onStart){
  if(!ui?.querySelector||typeof SLTitleAtlas==='undefined'||!document.body?.appendChild)return false
  const media=chooseMedia()
  start(rootClass,markup(media))
  const box=ui.querySelector('.brandTitle')
  if(!box)return false
  const film=box.querySelector('.brandFilm'),video=box.querySelector('.brandVideo'),ink=box.querySelector('.brandInk')
  const emblem=box.querySelector('.brandFrame'),art=box.querySelector('.brandArt'),flat=box.querySelector('.brandFlat'),fallback=box.querySelector('.brandTextFallback')
  const hit=box.querySelector('.brandStartArea'),hint=box.querySelector('.brandTap')
  const reduce=typeof OjiOptions==='undefined'?(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches):OjiOptions.reduced()
  const compositor=ink.getContext('2d'),canvas=art.getContext('2d')
  let live=true,ready=false,frameId=0,timer=0,first=null,staticImage=null,finalPaint=null
  const partial=document.createElement('canvas'),source=partial.getContext('2d')
  function ownScreen(){return live&&mode===rootClass}
  function stopStroke(){
   if(frameId&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(frameId)
   frameId=0;clearTimeout(timer);timer=0
  }
  function still(){
   const loaded=staticImage?.naturalWidth||flat.naturalWidth
   flat.hidden=!loaded;fallback.hidden=!!(loaded||finalPaint);art.hidden=!!(loaded||!finalPaint)
   if(loaded&&staticImage?.src&&flat.getAttribute('src')!==staticImage.src)flat.src=staticImage.src
   if(!loaded&&finalPaint)finalPaint()
  }
  function settle(){
   if(!ownScreen()||ready)return
   ready=true;stopStroke()
   film.style.transform=reduce?'':'scale(1.045)';ink.hidden=true
   still()
   box.dataset.titlePhase='ready';const word=startWord();hit.setAttribute('aria-label',word);hint.textContent=word;hint.hidden=false
   SLBoot.done()
  }
  function accept(event){
   if(!ownScreen()||OjiChrome.paused()||(event?.button??0)!==0)return
   // A single tap never both completes the reveal and starts the game.
   if(!ready){settle();return}
   live=false;stopStroke()
   video.pause?.();video.removeAttribute('src');video.load?.()
   onStart()
  }
  hit.addEventListener('click',accept)
  hit.addEventListener('keydown',e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()})
  const saveVideo=media.desktop&&globalThis.navigator?.connection?.saveData
  if(!reduce&&!saveVideo){
   video.muted=true;video.playsInline=true
   video.addEventListener('playing',()=>{if(ownScreen())box.dataset.motionVideo='yes'})
   video.addEventListener('error',()=>{if(ownScreen())delete box.dataset.motionVideo})
   video.preload='auto';video.src=media.movie
   video.play?.()?.catch?.(()=>{})
  }
  const flatPromise=artImage(imageRoot+'logo.webp'),posterPromise=artImage(media.poster)
  flatPromise.then(image=>{if(!ownScreen()||!image)return;staticImage=image;if(ready)still()})
  if(reduce||!canvas||!compositor||!source){
   // Reduced motion starts in the settled state; users do not need a synthetic skip tap.
   settle();return true
  }
  const work=Promise.all([artImage(imageRoot+'color.webp'),artImage(imageRoot+'order.png'),flatPromise,posterPromise])
  Promise.race([work,new Promise(r=>{timer=setTimeout(()=>r(null),4800)})]).then(assets=>{
   if(!ownScreen()||ready)return
   clearTimeout(timer);timer=0
   const [atlas,order,flatImage]=assets||[]
   if(flatImage?.naturalWidth)staticImage=flatImage
   if(!atlas||!order){settle();return}
   let lut
   try{lut=clipWorkers(atlas,order,SLTitleAtlas.parts)}catch{settle();return}
   finalPaint=()=>clipPaint(canvas,states(paint.still,true),atlas,lut,partial,source)
   SLBoot.done()
   const rect=box.getBoundingClientRect(),mark=emblem.getBoundingClientRect()
   const center=[(mark.left-rect.left+mark.width*.817)/Math.max(1,rect.width)*ink.width,
       (mark.top-rect.top+mark.height*.51)/Math.max(1,rect.height)*ink.height]
   inkPaint(compositor,center,0)
   function animate(now){
    if(!ownScreen()||ready)return
    if(first===null)first=now
    const s=states(now-first)
    if(s.finished){settle();return}
    film.style.transform='translate('+s.shakeX.toFixed(2)+'px,'+s.shakeY.toFixed(2)+'px) scale(1.045)'
    if(!ink.hidden){if(s.wipe>=1)ink.hidden=true;else inkPaint(compositor,center,s.wipe)}
    clipPaint(canvas,s,atlas,lut,partial,source)
    frameId=requestAnimationFrame(animate)
   }
   frameId=requestAnimationFrame(animate)
  })
  return true
 }
 return Object.freeze({brand,drawRoomBrand,returning,launch,states})
})()
