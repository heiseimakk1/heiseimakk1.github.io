/* Live aquarium feed sheet. Opening and closing never rebuilds the home route. */
const OjiCare=(()=>{
 'use strict'
 const keys=[['feed','餌やり','meat'],['room','もようがえ','chair'],['shop','ショップ','bag']]
 const paths={
  meat:'<path d="M13.8 15c3 .9 6.4-1.6 7-4.7.7-3.5-2.3-7.5-6.4-7.5-3.7 0-5.8 3.2-5.4 6.3l.6 2.2-3.8 3.6c-2.7-1-4.1 2.1-2.2 3.6-.1 2.5 3 3.1 3.8 1l3.9-3.8 2.5-.7Z"/><path d="M14 6.5c1.3-.7 3 .1 3.9 1.3"/>',
  chair:'<path d="M5.3 14V6.5c0-1.1.7-2 1.8-2h9.8c1.1 0 1.8.9 1.8 2V14M3.3 11.2h2.9l.8 4h10l.8-4h2.9v7H3.3v-7Zm2.7 7.2V21m12-2.6V21"/>',
  rice:'<path d="m4 17 6.1-10.5c.9-1.6 2.9-1.6 3.8 0L20 17c.9 1.5-.1 3-1.8 3H5.8c-1.7 0-2.7-1.5-1.8-3Z"/><path d="M9 20v-5h6v5"/>',
  soup:'<path d="M3.8 11h16.4c-.7 4.5-3.3 7-8.2 7s-7.5-2.5-8.2-7ZM8.2 21h7.6M9 9c-1.9-1.9 1.6-2.5.7-4.7M14 8.5c-.7-1.2 1.3-2 .9-3.1"/>'
 }
 const esc=s=>escapeFighter(s)
 const icon=k=>k==='bag'?roomMenuIcon('bag'):'<svg class="roomMenuMark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(paths[k]||paths.meat)+'</svg>'
 let feeding=false,closing=false,shown='',startFocus=null,locks=[],epoch=0
 const layer=()=>ui.querySelector?.('#ojiCareFeedDialog')
 const opener=()=>ui.querySelector?.('[data-oji-room-entry="feed"]')
 const closeButton=()=>ui.querySelector?.('.ojiCareClose')
 const active=()=>feeding||closing
 function roomActions(){
  return '<div class="ojiRoomDirect" role="group" aria-label="おじリウムの機能">'+OjiChrome.homeWallet()+keys.map(([k,n,i])=>
   '<button type="button" class="ojiRoomDirectKey" data-oji-room-entry="'+k+'"'+(k==='feed'?' aria-haspopup="dialog" aria-expanded="false" aria-controls="ojiCareFeedPane"':'')+
   ' onclick="OjiCare.choose(\''+k+'\',event)">'+icon(i)+'<span>'+n+'</span></button>').join('')+'</div>'
 }
 function tabs(){return ''}
 function restoreInert(){for(const [node,was] of locks)node.inert=was;locks=[]}
 function show(trigger=null){
  if(active()||mode!=='home'||OjiChrome.paused()||document.hidden)return false
  const el=layer();if(!el)return false
  if(press?.held||touches.size||men.some(a=>a.held))return false
  clearTouch();feeding=true;shown='';startFocus=trigger||opener()
  locks=Array.from(ui.children||[]).filter(n=>n!==el).map(n=>[n,!!n.inert])
  for(const [n] of locks)n.inert=true
  opener()?.setAttribute?.('aria-expanded','true')
  el.hidden=false;el.dataset.state='opening';el.getBoundingClientRect?.();el.dataset.state='open'
  closeButton()?.focus?.({preventScroll:true})
  frame();OjiUIFeedback.cue('uiDrawerOpen');return true
 }
 function choose(k,event){
  if(!keys.some(a=>a[0]===k)||OjiChrome.paused()||!['home','oji-room-edit','oji-shop'].includes(mode))return false
  const oldMode=mode,wasFeed=feeding
  if(k==='feed'){
   if(active())return true
   if(oldMode==='home'){
    if(press?.held||touches.size||men.some(a=>a.held))return false
    OjiShop.clearFacility();return show(event?.currentTarget)
   }
   if(oldMode==='oji-room-edit'&&!OjiRoomEdit.holdCare())return false
   if(oldMode==='oji-shop'&&!OjiShop.holdCare())return false
   home(true);return active()
  }
  if(oldMode==='home')clearTouch()
  if(k==='room'){
   if(oldMode==='oji-room-edit')return true
   const ok=oldMode==='oji-shop'?OjiShop.facilityRoom():OjiRoomEdit.open(wasFeed)
   if(ok)OjiUIFeedback.cue('uiDrawerOpen');return ok
  }
  if(oldMode==='oji-shop')return true
  if(oldMode==='oji-room-edit'){OjiRoomEdit.shop();return mode==='oji-shop'}
  const ok=wasFeed?OjiShop.careFromFeed():OjiShop.openMarket()
  if(ok)OjiUIFeedback.cue('uiDrawerOpen');return ok
 }
 function exit(event){
  event?.preventDefault?.();event?.stopPropagation?.()
  if(!feeding||mode!=='home')return false
  const el=layer(),mark=++epoch,focus=startFocus
  feeding=false;closing=true;startFocus=null;shown=''
  if(el)el.dataset.state='closing'
  OjiUIFeedback.cue('uiDrawerClose')
  function done(){
   if(epoch!==mark||!closing)return
   closing=false;restoreInert()
   if(el){el.hidden=true;delete el.dataset.state}
   opener()?.setAttribute?.('aria-expanded','false')
   if(OjiRoomEdit.exitFromCare())return
   OjiShop.clearFacility()
   const target=focus?.isConnected?focus:opener();target?.focus?.({preventScroll:true})
  }
  if(!el||OjiOptions.reduced())done();else setTimeout(done,240)
  return true
 }
 function feedMenu(){
  const base=mealNames.map((name,i)=>({id:i,name,icon:['meat','rice','soup'][i]}))
  const extra=OjiRoomPlay.extraFood(data).map(x=>({id:x.id,name:x.name,icon:x.id.includes('pizza')?'meat':'soup',thumb:OjiShopManifest.thumbs.includes(x.id)}))
  const row=e=>'<button type="button" class="ojiCareMeal" onclick="OjiCare.drop('+(typeof e.id==='number'?e.id:"'"+e.id+"'")+')"'+(food?' disabled':'')+'>'+
   '<span class="ojiCareMealThumb">'+(e.thumb?'<img src="shop-thumbs/'+e.id+'.webp" width="144" height="112" loading="lazy" decoding="async" alt="">':icon(e.icon))+'</span>'+
   '<span><b>'+esc(e.name)+'</b><small>いつでも使えます</small></span><span class="ojiCareMealOp">あげる</span></button>'
  return '<div class="ojiCareFeed" id="ojiCareFeedDialog" hidden><div class="ojiCareBackdrop" aria-hidden="true" onclick="OjiCare.exit(event)"></div>'+
   '<section class="ojiCareFoodPane" id="ojiCareFeedPane" role="dialog" aria-modal="true" aria-labelledby="ojiCareFeedTitle">'+
   '<div class="ojiCareFoodHead"><h2 id="ojiCareFeedTitle">餌やり</h2>'+
   '<button type="button" class="ojiCareClose" aria-label="餌やりを閉じる" onclick="OjiCare.exit(event)"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 9 7 7 7-7"/></svg></button>'+
   '<p id="ojiCareFoodState" role="status"></p>'+
   '<progress id="ojiCareFoodProgress" aria-label="餌の残り" value="100" max="100" hidden></progress></div>'+
   '<div class="ojiCareFoodList" aria-label="あげられる餌">'+base.concat(extra).map(row).join('')+'</div></section></div>'
 }
 function drop(id){
  if(!feeding||closing||mode!=='home'||OjiChrome.paused()||food)return
  const previous=lastSave
  feed(id)
  if(lastSave!==previous)OjiRoomEdit.purchaseRefresh(previous)
  frame();if(food)closeButton()?.focus?.({preventScroll:true})
 }
 function frame(){
  if(!feeding)return
  const left=food?Math.max(0,Math.min(100,Math.ceil(food.left*10)*10)):0
  const snapshot=food?String(food.item??food.n)+':'+left:'free'
  if(snapshot===shown)return
  shown=snapshot
  const line=ui.querySelector?.('#ojiCareFoodState'),prog=ui.querySelector?.('#ojiCareFoodProgress')
  if(line)line.textContent=food?(OjiShopStore.keyOf(food.item)?.name||mealNames[food.n])+'を食べています':'好きな餌を選んでください。'
  if(prog){prog.hidden=!food;if(food)prog.value=left}
  for(const n of ui.querySelectorAll?.('.ojiCareMeal')||[])n.disabled=!!food
 }
 function route(m){
  OjiShop.marketRoute(m);epoch++;restoreInert();feeding=closing=false;shown='';startFocus=null
 }
 document.addEventListener('keydown',e=>{
  if(!active()||e.key!=='Escape'&&e.key!=='Tab')return
  if(e.key==='Escape'){exit(e);e.stopImmediatePropagation?.();return}
  const nodes=Array.from(layer()?.querySelectorAll?.('button:not(:disabled)')||[]);
  if(!nodes.length||closing){e.preventDefault();e.stopImmediatePropagation?.();return}
  const at=nodes.indexOf(document.activeElement)
  if(e.shiftKey?at<=0:at<0||at===nodes.length-1){
   e.preventDefault();nodes[e.shiftKey?nodes.length-1:0]?.focus?.({preventScroll:true})
  }
  e.stopPropagation?.()
 },true)
 return Object.freeze({roomActions,tabs,choose,show,active,exit,feedMenu,drop,frame,route})
})()

