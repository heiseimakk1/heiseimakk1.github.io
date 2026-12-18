
/* Outfit editor. The extra key is optional and confined to the owned player.
   Existing rolls, save fields and the original wardrobe remain unmodified. */
const SLOutfit=(()=>{
 const swatches=[['いつもの色','#5884a3'],['濡れネズミ','#718998'],['苔','#8a9d69'],['喫茶ココア','#9e7865'],['砂ぼこり','#c3ac89'],['藤ねず','#9c89aa']]
 const rgb=[null,[109,129,140],[119,143,92],[153,115,91],[186,164,122],[143,124,160]]
 const originally=['#343437','#7499c6','#d9d3c9','#66474a','#51564c','#3d6a9c']
 let edit=null
 function tone(o){const v=o?.outfitTone;return Number.isInteger(v)&&v>0&&v<swatches.length?v:0}
 function changed(o,n){const v={...o};if(n)v.outfitTone=n;else delete v.outfitTone;return v}
 function alive(){return !!(edit&&mode==='outfit'&&bag[edit.i]===edit.o&&!pendingReceipt())}
 function colorable(o){return !!o&&!o.ojiLook?.skin}
 function palette(n){return rgb[n]||null}
 function icon(o){return '<span class="outfitDot" aria-hidden="true" style="--shade:'+(tone(o)?swatches[tone(o)][1]:originally[o?.style]||swatches[0][1])+'"></span>'}
 function open(i=id,source='profile'){
  if(!Number.isInteger(i)||!colorable(bag[i])||pendingReceipt()||noSave||
    !(mode==='profile'&&source==='profile'&&i===id||mode==='oji-wardrobe'&&source==='wardrobe'))return false
  const o=bag[i],n=tone(o);edit={i,o,n,view:o,turn:0,source}
  const baseColor=typeof OjisanWardrobe!=='undefined'?OjisanWardrobe.get(o.ojiLook?.outfit)?.cloth:null
  const baseShown=baseColor?'rgb('+baseColor.join(',')+')':originally[o.style]||swatches[0][1]
  const list=swatches.map(([name,color],i)=>'<button type="button" class="outfitSwatch" aria-pressed="'+(i===n)+'" onclick="SLOutfit.pick('+i+')" data-outfit-tone="'+i+'"><i aria-hidden="true" style="--shade:'+(i===0?baseShown:color)+'"></i><span>'+name+'</span></button>').join('')
  start('outfit',topbar('服の色',btn('戻る','SLOutfit.close()'))+foot(
   '<section class="outfitPanel" aria-label="色を選ぶ"><div class="outfitByline"><strong>'+boardNamed(o)+'</strong><span id="outfitState" aria-live="polite">'+swatches[n][0]+'</span></div>'+
   '<div class="outfitGrid">'+list+'</div><div class="outfitNote">服の色だけ変わります。能力やレア度はそのまま。</div></section>'+
   row(btn('キャンセル','SLOutfit.close()','outfitCancel')+'<button class="big outfitApply" type="button" id="outfitApply" onclick="SLOutfit.apply()" disabled>この色にする</button>')))
  ui.querySelector('[data-outfit-tone="'+n+'"]')?.focus({preventScroll:true})
 }
 function pick(n){
  if(!alive()||!swatches[n]||n===edit.n)return
  edit.n=n;edit.view=n===tone(edit.o)?edit.o:changed(edit.o,n)
  for(const b of ui.querySelectorAll('[data-outfit-tone]'))b.setAttribute('aria-pressed',String(Number(b.dataset.outfitTone)===n))
  const label=$('#outfitState'),applyBtn=$('#outfitApply');if(label)label.textContent=swatches[n][0];if(applyBtn)applyBtn.disabled=n===tone(edit.o)
  sound('tap',.54)
 }
 function close(){
  if(mode!=='outfit')return
  const source=edit?.source;edit=null
  if(source==='wardrobe'&&OjiShop.resumeWardrobe())return
  profile();ui.querySelector('.ojiDressLink')?.focus({preventScroll:true})
 }
 function apply(){
  if(!alive()||edit.n===tone(edit.o))return
  const copy=bag.slice(),idx=edit.i,p=edit.view;copy[idx]=p
  const next={...data,bag:copy}
  if(!commit(next)){OjiUIFeedback.cue('uiReject');return}
  data=next;bag=data.bag
  // Keep the room pose/position and story actions; update only the person reference.
  for(const a of men)if(a.i===idx)a.o=p
  close();OjiUIFeedback.cue('uiSuccess');toast('服の色を変更しました')
 }
 function draw(){
  boardBackdrop();if(!alive())return
  const swing=prefersCalm()?.12:.18+.36*sin(t*.83)
  boardStage([[edit.view,210,swing]],{art:1,maxY:.79,maxK:163,poseBudget:2.85,job:'OUTFIT'})
 }
 document.addEventListener('keydown',e=>{if(mode==='outfit'&&e.key==='Escape'){e.preventDefault?.();close()}})
 /* Hand-authored atlas ranges plus color gates. Keep skin, seams, closures, ties,
    shirt logos and bib buckles in the original color. Textural light is preserved. */
 const refs=[52,114,200,50,75,100],power=[.85,.94,.84,.92,.86,.95]
 const ramp=(x,a,b)=>{const v=Math.min(1,Math.max(0,(x-a)/(b-a)));return v*v*(3-2*v)}
 function mask(style,u,v,r,g,b){
  const l=.2126*r+.7152*g+.0722*b,range=Math.max(r,g,b)-Math.min(r,g,b)
  if(style===0){
   return ramp(l,14,32)*(1-ramp(l,80,119))*(1-ramp(range,10,25))
  }
  if(style===1){
   if(u<.33&&v<.216 || u>.443&&u<.684&&v>.862)return 0
   return ramp(l,40,62)*ramp(b-r,16,40)*ramp(b-g,7,18)
  }
  if(style===2){
   if(v>.465)return 0
   return ramp(l,146,168)*(1-ramp(range,10,27))
  }
  if(style===3){
   if(v<.55&&u>.113&&u<.805)return ramp(l,11,23)*ramp(r-b,4,17)
   return ramp(l,11,23)*ramp(r-b,-1,12)*(1-ramp(b-r,10,22))
  }
  if(style===4){
   if(v>.548&&u<.65 || v<.087)return 0
   return ramp(l,17,34)*(1-ramp(r-g,8,23))*(1-ramp(b-r,6,19))
  }
  if(style===5){
   if(v>.424)return 0
   return ramp(l,35,56)*ramp(b-r,12,27)*ramp(b-g,5,12)
  }
  return 0
 }
 function recolor(bytes,w,h,style,n){
  const pal=rgb[n];if(!pal||!refs[style])return
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const off=4*(x+y*w),r=bytes[off],g=bytes[off+1],b=bytes[off+2],a=power[style]*mask(style,(x+.5)/w,(y+.5)/h,r,g,b)
   if(a<.004)continue
   const l=.2126*r+.7152*g+.0722*b,light=Math.min(1.55,Math.max(.35,(l/refs[style])**.84))
   bytes[off]=r+(pal[0]*light-r)*a;bytes[off+1]=g+(pal[1]*light-g)*a;bytes[off+2]=b+(pal[2]*light-b)*a
  }
 }
 return {open,pick,close,apply,draw,tone,icon,recolor,mask,palette,colorable}
})()
