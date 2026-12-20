
function bindSupplyTabs(owner,key){
 const rail=ui.querySelector('.supplyTabs')
 if(!rail)return
 const current=rail.querySelector('[aria-current="page"]')
 rail.scrollLeft=owner.railX||0
 const active=current?.textContent
 if(current&&(owner.railActive!==active||owner.railWidth!==rail.clientWidth)){
  const r=rail.getBoundingClientRect(),b=current.getBoundingClientRect()
  if(b.right>r.right)rail.scrollLeft+=b.right-r.right+1
  else if(b.left<r.left)rail.scrollLeft-=r.left-b.left+1
 }
 owner.railActive=active;owner.railWidth=rail.clientWidth
 const list=ui.querySelector('.supplyList')
 const offsets=owner.listOffsets??={}
 if(list)list.scrollTop=offsets[key]||0
 const remember=()=>{if(rail.isConnected){owner.railX=rail.scrollLeft;if(list)offsets[key]=list.scrollTop}}
 remember()
 rail.addEventListener('scroll',remember,{passive:true})
 list?.addEventListener('scroll',remember,{passive:true})
 let press=null,skip=false
 rail.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return
  skip=false;press={id:e.pointerId,x:e.clientX,y:e.clientY,left:rail.scrollLeft}
 })
 rail.addEventListener('pointermove',e=>{
  if(!press||press.id!==e.pointerId)return
  const dx=e.clientX-press.x
  if(!skip&&Math.hypot(dx,e.clientY-press.y)<7)return
  skip=true
  if(e.pointerType==='mouse'){
   if(!rail.hasPointerCapture(e.pointerId))rail.setPointerCapture(e.pointerId)
   rail.scrollLeft=press.left-dx
  }
 })
 rail.addEventListener('pointercancel',()=>{skip=true;press=null})
 rail.addEventListener('pointerup',()=>{press=null;remember()})
 rail.addEventListener('click',e=>{
  if(skip&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
  skip=false
 },true)
}
 
const OjiShop=(()=>{
 const S=OjiShopStore,num=new Intl.NumberFormat('ja-JP'),esc=v=>escapeFighter(v)
 const groups=[['furniture','家具'],['floor','家'],['food','餌'],['outfit','衣装'],['accessory','小物'],['skin','限定'],['surgery','整形']]
 const nameOf=kind=>kind==='tank'?'家':groups.find(([k])=>k===kind)?.[1]||'品物'
 const hint={furniture:'配置して模様替え。おじさんが自分から使うものもあります。',floor:'部屋の床を変更。プリセットごとに選べます。',tank:'購入後はすべての展示室で使えます。',food:'一度手に入れれば何度でも。能力は変わりません。',outfit:'買うと全員が着用できます。能力や当たり判定は同じです。',accessory:'全員が使える小物。見た目だけ変わります。',skin:'本人の顔のまま着られる特別な衣装です。'}
 const actions={'sit-paper':'座って新聞を読む','sit-folded':'腕を組んで座る',lounge:'横になる・ふんぞり返る',gather:'囲んでくつろぐ',sleep:'中で休む','buy-drink':'飲み物を買う',watch:'座って画面を見る',work:'机で仕事する',lift:'筋トレ',run:'走る',putt:'パター練習',water:'水やり',shade:'木陰で休む',meet:'集まって会議','sit-executive':'足を組んで座る',idle:'飾りとして楽しむ','slurp-group':'一斉に麺をすする','carry-slice':'一切れずつ持ち帰る','stagger-cosmetic':'ほろ酔いで足元がふらつく'}
 const paths={surgery:'M12 2.8c-3.9 0-6.6 3-6.6 7.5 0 5.4 3 10.9 6.6 10.9s6.6-5.5 6.6-10.9C18.6 5.8 15.9 2.8 12 2.8zM9.2 9.7v1.4m5.6-1.4v1.4m-2.6.6-1 3h1.7m-3.3 2.4q2.1 1.4 4.2 0',furniture:'M4 9V6q0-1 1-1h14q1 0 1 1v3M5 19v-2m14 2v-2M3 10h3v3h12v-3h3v6H3z',floor:'M2.7 7.1h18.6v11.8H2.7zm6.2 0v11.8m6.2-11.8v11.8M3 13h18',food:'M4 10h16q0 8-8 8t-8-8zm5 1q-1-3 1-6m3 5q-1-3 1-7m-6 17h8',outfit:'m8 4-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3q-2.5 3-4 .1Q10 7 8 4Z',accessory:'M2.5 10l2 5h5l2.1-5H3zm9.6 0h8.9l-2 5h-5zM8.7 11h4.3m7.6-1 1-2',skin:'m12 3 2.5 5.7 6.2.7-4.8 4.2 1.3 6.2-5.2-3.3-5.2 3.3 1.3-6.2 4.8-4.2-6.2-.7z',rank:'M7 3h10v6q0 4-5 4T7 9zm0 2H3q0 5 5 5m9-5h4q0 5-5 5m-4 3v5m-4 2h8'}
 const glyph=(key)=>'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'
 let ctx=null,facility=null,quote=null,preview=null,lookKey=null,lookModel=null,lookActor=null,marketHold=null
 function facilityTabs(which){return OjiCare.tabs(which)}
 const marketChoices=[['scout','ガチャ','cards'],['supplies','用品店','bag']]
 const marketTabKey='ojisanMarketTabV1'
 let lastMarketTab=''
 function preferredMarketTab(){
  if(lastMarketTab)return lastMarketTab
  try{
   const value=localStorage.getItem(marketTabKey)
   if(value==='scout'||value==='supplies')return (lastMarketTab=value)
  }catch{}
  return 'scout'
 }
 function rememberMarketTab(which){
  
  
  lastMarketTab=which
  try{localStorage.setItem(marketTabKey,which)}catch{}
 }
 function openMarket(){
  if(mode!=='home'||!bag.length||data.pending||noSave||OjiChrome.paused())return false
  const which=preferredMarketTab()
  if(which==='supplies'){if(!open())return false}
  else scout()
  const opened=which==='supplies'?mode==='oji-shop':mode==='scout'
  if(opened)ui.querySelector?.('[data-market-tab="'+which+'"]')?.focus?.({preventScroll:true})
  return opened
 }
 function marketRail(active){
  return '<nav class="ojiMarketRail" aria-label="ショップの種類">'+marketChoices.map(([key,label,mark])=>{
   const attr='data-market-tab="'+key+'"',body=roomMenuIcon(mark)+'<span>'+label+'</span>'
   return key===active?'<span class="ojiMarketKey" '+attr+' aria-current="page" tabindex="-1">'+body+'</span>':
    button(body,'market','class="ojiMarketKey" '+attr,[key])
  }).join('')+'</nav>'
 }
 function marketHead(which,back='',coins=null){
  const title=which==='scout'?'ガチャ':'用品店'
  return '<header class="ojiV53MarketHead">'+topbar(title,back)+marketRail(which)+
   '<div class="ojiV53MarketWallet">'+(Number.isFinite(coins)?'<span>所持</span>'+scoutCoin(coins):'')+'</div></header>'
 }
 function market(which){
  if(!bag.length||data.pending||noSave||OjiChrome.paused())return false
  if(which==='scout'&&mode==='oji-shop'&&ctx?.hub){
   const actor=bag[ctx.actor],scroll=ui.querySelector?.('.ojiShopDeck')?.scrollTop??0
   ctx.offer=null;quote=null;preview=null;lookModel=null;lookActor=null
   marketHold={ctx,actor,scroll};scout()
   if(mode!=='scout')return false
   rememberMarketTab('scout');OjiUIFeedback.cue('uiForward')
   ui.querySelector?.('[data-market-tab="scout"]')?.focus?.({preventScroll:true})
   return true
  }
  if(which!=='supplies'||mode!=='scout')return false
  const saved=marketHold;marketHold=null
  if(!saved){
   if(!open())return false
   rememberMarketTab('supplies');OjiUIFeedback.cue('uiForward');ui.querySelector?.('[data-market-tab="supplies"]')?.focus?.({preventScroll:true})
   return true
  }
  const person=saved.actor,found=bag.findIndex(o=>o===person||person?.shopPersonId&&o.shopPersonId===person.shopPersonId)
  ctx=saved.ctx;ctx.actor=found>=0?found:id;ctx.offer=null;facility=ctx;quote=null
  show('[data-market-tab="supplies"]')
  if(mode!=='oji-shop')return false
  rememberMarketTab('supplies');OjiUIFeedback.cue('uiForward')
  const deck=ui.querySelector?.('.ojiShopDeck')
  if(deck)deck.scrollTop=saved.scroll
  return true
 }
 function marketRoute(to){
  if(!marketHold||to==='scout'||to==='scout-sale'||(['show','list'].includes(to)&&pendingReceipt()))return
  marketHold=null
 }
 function holdCare(){
  if(mode!=='oji-shop'||ctx?.origin!=='home')return false
  quote=null;facility=ctx;return true
 }
 function careFromFeed(){
  if(mode!=='home'||!bag.length||noSave||data.pending)return false
  if(facility){ctx=facility;quote=null;show();return true}
  return open()
 }
 function clearFacility(){facility=marketHold=null}
 function facilityRoom(){if(mode==='oji-shop'&&ctx?.origin==='home'){quote=null;facility=ctx;return OjiRoomEdit.open()}}
 function fromRoom(tank=null){
  if(mode!=='oji-room-edit'||tank&&S.keyOf(tank)?.kind!=='tank')return false
  if(facility){
   ctx=facility;ctx.hub=false;quote=null
   if(tank)Object.assign(ctx,{cat:'floor',item:tank,tankReturn:true,page:0,notice:'',offer:null})
   show(tank?'.ojiShopProductTop button':null);return true
  }
  return open(tank?'floor':'furniture',tank)
 }
 const uri=(id)=>'shop-thumbs/'+id+'.webp'
 const assets=()=>typeof OjiShopManifest==='object'?OjiShopManifest:null
 const avail=()=>{if(assets())S.acceptAssets(assets().ready)}
 const frameId=()=>['oji-shop','oji-wardrobe'].includes(mode)
 const handle=(fn,...v)=>'OjiShop.'+fn+'('+v.map(x=>typeof x==='string'?"'"+x+"'":String(x)).join(',')+')'
 const button=(label,fn,attr='',args=[])=>'<button type="button" '+attr+' onclick="'+handle(fn,...args)+'">'+label+'</button>'
 const read=()=>{avail();return S.awards(data,{legacy:true})}
 function reason(why){return ({asset:'この品物はまだ使えません。',coins:'コインが足りません。',owned:'この品物はすでに持っています。',notOwned:'まだ持っていない品物です。',save:'おじ情報を読み込めません。',shopVersion:'このショップのセーブ形式には対応していません。既存のデータは変更していません。',identity:'おじを選び直してください。',lookVersion:'このおじの外見データには対応していません。',fit:'この髪型や衣装には合いません。別のおじで試せます。'})[why]||'保存できませんでした。'}
 function persist(p){
  if(!p.ok)return reason(p.why)
  if(noSave||data.pending||!commit(p.next))return '保存できませんでした。おじとコインは変更していません。'
  data=p.next;bag=data.bag
  for(const a of men)if(bag[a.i])a.o=bag[a.i]
  return ''
 }
 const fetchState=()=>ctx?.state?.next
 const isDressed=o=>ctx?.role==='wear'&&o&&o.id===ctx.actor
 function open(category='furniture',tank=null){
  if(!['home','scout','profile','oji-shop','oji-wardrobe','oji-room-edit'].includes(mode)||!bag.length||data.pending||noSave)return false
  const prev=mode==='oji-wardrobe'&&ctx?.role==='wear'?ctx:null
  ctx={role:'buy',origin:prev?'wardrobe':mode==='profile'?'profile':'home',returnWear:prev,hub:!prev&&['home','scout'].includes(mode),cat:groups.some(([k])=>k===category)?category:'furniture',actor:prev?.actor??id,item:tank&&S.keyOf(tank)?.kind==='tank'?tank:null,tankReturn:!!tank,page:0,notice:'',state:read()}
  if(ctx.origin==='home')facility=ctx
  quote=null;show(tank?'.ojiShopProductTop button':null);return true
 }
 function wardrobe(n=id){
  const from=mode
  if(!['home','profile','oji-shop','oji-wardrobe'].includes(from)||!Number.isInteger(n)||!bag[n]||data.pending||noSave||
     from==='home'&&n!==id&&!men.some(a=>a.i===n))return false
  ctx={role:'wear',origin:from==='home'?'room':'profile',originActor:n,cat:'outfit',actor:n,item:null,page:0,notice:'',state:read()}
  quote=null;show();return true
 }
 function show(focus,keepPicker=false){
  if(!ctx)return
  if(ctx.role==='wear')return showWear(focus,keepPicker)
  ctx.state=read()
  quote=quote?.base===lastSave?quote:null
  const b=fetchState(),wear=ctx.role==='wear',pageMode=wear?'oji-wardrobe':'oji-shop'
  const title=wear?'きせかえ':'おじさん用品店'
  const back=btn('戻る','OjiShop.back()','ojiShopBack')
  const isMarket=!wear&&ctx.hub
  const flow='<section class="ojiShopFlow'+(isMarket?' ojiV53Market':'')+'">'
  const header=coins=>isMarket?marketHead('supplies',back,coins):topbar(title,back)
  if(!b){
   start(pageMode,flow+header(null)+'<section class="ojiShopDeck"><p role="status">'+reason(ctx.state?.why)+'</p>'+'</section></section>');return
  }
  seenSet(b)
  const selected=S.keyOf(ctx.item),top=b.bag[ctx.actor],wallet='<div class="ojiShopWallet">'+scoutCoin(b.coins)+'</div>'
  const needsActor=wear||['outfit','accessory','skin'].includes(selected?.kind||ctx.cat)
  const actual=[
   isMarket?'':'<div class="ojiShopIntro'+(wear?'':' ojiShopStockBar')+'">'+(wear?'<div><p>CLOTHING ROOM</p><h2>今日、何を着せる？</h2></div>':'')+wallet+'</div>',
   needsActor?'<label class="ojiShopActor"><span>'+(wear?'着せ替えるおじ':'試着するおじ')+'</span><select onchange="OjiShop.actor(this.value)" aria-label="'+(wear?'着せ替えるおじ':'試着するおじ')+'">'+b.bag.map((o,i)=>'<option value="'+i+'"'+(i===ctx.actor?' selected':'')+'>'+esc(o.name)+'</option>').join('')+'</select></label>':''
  ].join('')
  const tabs=(wear?groups.filter(([k])=>['outfit','accessory','skin'].includes(k)):groups).map(([k,txt])=>button(glyph(k)+'<span>'+txt+'</span>','category','class="ojiShopCategory" aria-current="'+(k===ctx.cat?'page':'false')+'" data-cat="'+k+'"',[k])).join('')
  const color=wear&&SLOutfit.colorable(top)
  const acts=wear?'<div class="ojiShopChangeBar">'+button('元に戻す','reset')+
    (color?button('服の色','colors','class="ojiColorLink"'):'')+button('衣装のショップ','open','',[ctx.cat])+'</div>'+
    (color?'':'<p class="ojiShopSmall">限定衣装は専用色です。通常衣装では服の色を選べます。</p>'):''
  const stock=selected&&(selected.personalized?Object.keys(b[S.NS].statues).length>0:S.stock(b,selected.id))
  const detail=selected?details(selected,top,stock,wear):''
  let rows=S.list.filter(o=>((o.kind===ctx.cat||ctx.cat==='floor'&&o.kind==='tank')&&o.method!=='rank')&&(o.method!=='starter'||ctx.cat==='food'||o.kind==='furniture'||o.kind==='tank'))
  if(wear){
   rows=S.list.filter(o=>o.kind===ctx.cat&&['outfit','skin','accessory'].includes(o.kind)&&(S.stock(b,o.id)||OjiShopStore.personLook(top).initialOutfit===o.id||OjiShopStore.personLook(top).initialAccessories?.[o.slot]===o.id))
  }
  const cards=selected?'':rows.map(o=>{
   const mat=o.personalized?Object.keys(b[S.NS].statues).length>0:S.stock(b,o.id),availMark=S.isReady(o.id),worn=wear&&S.wearing(top,o.id)
   const status=worn?'着用中':o.method==='rank'?mat?'獲得済み':o.rank+'ランク':o.method==='starter'||o.startOwned?'最初から':mat?'購入済み':availMark?num.format(o.price)+' コイン':'準備中'
   return button(thumb(o)+'<span><strong>'+esc(o.name)+'</strong><small>'+status+'</small></span>','pick','class="ojiShopCard'+(worn?' wearing':'')+'" aria-label="'+esc(o.name)+'、'+status+'" data-item="'+o.id+'"',[o.id])
  }).join('')
  const remove=wear&&ctx.cat==='accessory'?'<div class="ojiShopChangeBar">'+S.slots.filter(k=>S.wornAccessory(S.personLook(top),k)).map(k=>button(esc(S.keyOf(S.wornAccessory(S.personLook(top),k))?.name||'小物')+'を外す','remove','',[k])).join('')+'</div>':''
  const content=selected?detail:'<div class="ojiShopTiles">'+cards+(cards?'':'<p class="ojiShopEmpty">まだ使える'+nameOf(ctx.cat)+'がありません。</p>')+'</div>'+remove
  const note=ctx.notice?'<p class="ojiShopNotice" role="status">'+esc(ctx.notice)+'</p>':''
  const report=ctx.cat==='rank'&&b[S.NS].legacyMissing?'<p class="ojiShopSmall">過去の優勝者の外見が保存されていない像は復元できません。確認できるランク報酬は受け取れます。</p>':''
  const contents=(selected?'':'<nav class="ojiShopCats supplyTabs" aria-label="商品カテゴリ">'+tabs+'</nav><div class="supplyList">')+acts+report+note+content+(selected?'':'</div>')
  preview=selected&&['outfit','skin','accessory'].includes(selected.kind)&&S.isReady(selected.id)&&S.compatible(top,selected.id)?selected.id:null
  
  const target=keepPicker&&needsActor&&mode===pageMode?ui.querySelector?.('.ojiShopPickBody'):null
  if(target){target.innerHTML=contents;bindSupplyTabs(ctx,ctx.cat);return}
  const wrap='<section class="ojiShopDeck'+(selected?' detail':' supplyShelf')+'" aria-label="'+title+'">'+actual+
    '<div class="ojiShopPickBody">'+contents+'</div></section>'
  start(pageMode,flow+header(b.coins)+wrap+'</section>')
  if(!selected)bindSupplyTabs(ctx,ctx.cat)
  if(focus&&!keepPicker)ui.querySelector?.(focus)?.focus?.({preventScroll:true})
 }

 
 
 const slotNames={glasses:'メガネ',hat:'帽子',beard:'ひげ',body:'胸もと',wrist:'手首',waist:'腰'}
 const wearTabs=[['now','着用中'],['outfit','衣装'],['accessory','小物'],['skin','限定']]
 const frames=[['full','全身'],['upper','上半身'],['face','顔']]
 
 
 
 const seenKey='ojisanWearSeenV1',wearKinds=['outfit','accessory','skin']
 let seenCache=null
 function seenSet(b){
  if(seenCache)return seenCache
  try{const raw=localStorage.getItem(seenKey);if(raw){const a=JSON.parse(raw);if(Array.isArray(a))seenCache=new Set(a.filter(x=>typeof x==='string'))}}catch{}
  if(!seenCache){seenCache=new Set(S.list.filter(o=>wearKinds.includes(o.kind)&&S.stock(b,o.id)).map(o=>o.id));saveSeen()}
  return seenCache
 }
 function saveSeen(){try{localStorage.setItem(seenKey,JSON.stringify([...seenCache]))}catch{}}
 const isNew=(b,o)=>wearKinds.includes(o.kind)&&!!S.stock(b,o.id)&&!seenSet(b).has(o.id)
 function markSeen(id){if(seenCache&&!seenCache.has(id)){seenCache.add(id);saveSeen()}}
 const newDot='<i class="ojiWearDot" aria-label="新しく手に入れた"></i>'
 const lookSig=o=>{const l=S.personLook(o);return JSON.stringify([l.outfit||'',l.skin||'',S.slots.map(k=>S.wornAccessory(l,k))])}
 function draftOf(){
  const saved=bag[ctx.actor]
  if(!ctx.draft||ctx.draftFor!==ctx.actor||ctx.draftBase!==saved){ctx.draft=saved;ctx.draftFor=ctx.actor;ctx.draftBase=saved;ctx.compare=false}
  return ctx.draft
 }
 const wearDirty=()=>ctx?.role==='wear'&&!!ctx.draft&&ctx.draftFor===ctx.actor&&ctx.draftBase===bag[ctx.actor]&&lookSig(ctx.draft)!==lookSig(bag[ctx.actor])
 const itemName=id=>esc(S.keyOf(id)?.name||'')
 function wearChanges(){
  const a=S.personLook(bag[ctx.actor]),d=S.personLook(ctx.draft),out=[]
  const body=l=>l.skin||l.outfit||''
  if(body(a)!==body(d))out.push('<span><b>'+(d.skin?'限定':'衣装')+'</b>'+(body(a)?itemName(body(a))+' → ':'')+itemName(body(d))+'</span>')
  for(const k of S.slots){
   const x=S.wornAccessory(a,k),y=S.wornAccessory(d,k)
   if(x!==y)out.push('<span><b>'+slotNames[k]+'</b>'+(y?(x?itemName(x)+' → ':'＋')+itemName(y):itemName(x)+'を外す')+'</span>')
  }
  return out
 }
 function takeOffLocal(o,slot){
  const lk=S.personLook(o);if(!lk.accessories?.[slot])return o
  const accessories={...lk.accessories};delete accessories[slot]
  return {...o,ojiLook:{...lk,v:1,accessories}}
 }
 function wearRows(b,top,draft){
  const look=S.personLook(top),own=o=>S.stock(b,o.id)||look.initialOutfit===o.id||look.initialAccessories?.[o.slot]===o.id
  if(ctx.cat==='now'){
   const l=S.personLook(draft)
   return [l.skin||l.outfit,...S.slots.map(k=>S.wornAccessory(l,k))].filter(Boolean).map(S.keyOf).filter(Boolean)
  }
  return S.list.filter(o=>o.kind===ctx.cat&&own(o)&&(ctx.cat!=='accessory'||!ctx.slot||ctx.slot==='all'||o.slot===ctx.slot))
 }
 function showWear(focus,keepPicker){
  ctx.state=read() 
  const b=fetchState(),back=btn('戻る','OjiShop.back()','ojiShopBack')
  if(!b){start('oji-wardrobe','<section class="ojiShopFlow">'+topbar('きせかえ',back)+'<section class="ojiShopDeck"><p role="status">'+reason(ctx.state?.why)+'</p></section></section>');return}
  if(!wearTabs.some(([k])=>k===ctx.cat))ctx.cat='outfit'
  preview=null
  const top=b.bag[ctx.actor],draft=draftOf(),dirty=wearDirty(),frame=frames.some(([k])=>k===ctx.frame)?ctx.frame:(ctx.frame='full')
  const actorRow='<label class="ojiWearActor"><span>着せ替えるおじ</span><select onchange="OjiShop.actor(this.value)" aria-label="着せ替えるおじ">'+b.bag.map((o,i)=>'<option value="'+i+'"'+(i===ctx.actor?' selected':'')+'>'+esc(o.name)+'</option>').join('')+'</select></label>'
  const frameBtns='<div class="ojiWearFrames" role="group" aria-label="見え方">'+frames.map(([k,t])=>button(t,'wearFrame','aria-pressed="'+String(k===frame)+'"',[k])).join('')+'</div>'
  const compare=dirty?'<button type="button" class="ojiWearCompare" onpointerdown="OjiShop.wearCompare(true,event)" onpointerup="OjiShop.wearCompare(false)" onpointerleave="OjiShop.wearCompare(false)" onpointercancel="OjiShop.wearCompare(false)" oncontextmenu="return false">押して<b>変更前</b>を見る</button>':''
  const colorOk=SLOutfit.colorable(draft)
  const palette='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 3.2c-5 0-9 3.7-9 8.3 0 4.3 3.5 7.9 7.7 7.9 1.3 0 1.9-.8 1.9-1.7 0-1.2-1-1.5-1-2.6 0-1 .8-1.7 1.9-1.7h2.3c2.6 0 4.9-2 4.9-4.6C20.7 5.9 16.8 3.2 12 3.2Z"/><circle cx="7.6" cy="11.2" r="1.2"/><circle cx="10.6" cy="7.4" r="1.2"/><circle cx="15.2" cy="7.6" r="1.2"/></svg>'
  const bar='<div class="ojiWearBar">'+button('<span aria-hidden="true">↶</span> 取り消す','wearUndo',dirty?'class="ojiWearUndo"':'class="ojiWearUndo" disabled')+
   (colorOk?button(palette+'<span>色を変える</span>','wearColors','class="ojiColorLink ojiWearColor"'):'<span class="ojiWearNoColor">限定衣装は専用色</span>')+
   button('これでOK！','wearCommit',dirty?'class="big ojiWearOk"':'class="big ojiWearOk" disabled')+'</div>'
  const ch=dirty?wearChanges():[]
  const warn=ctx.warn?'<em class="ojiWearWarn">'+esc(ctx.warn)+'</em>':'';ctx.warn=''
  const changes='<div class="ojiWearChanges" aria-live="polite">'+warn+(ch.length?'<small>変更</small>'+ch.join(''):'<small class="ojiWearSaved">'+(ctx.notice?esc(ctx.notice):'アイテムをタップすると、すぐ上で試着できます')+'</small>')+'</div>'
  seenSet(b)
  const fresh=S.list.filter(o=>isNew(b,o))
  const tabs='<nav class="ojiWearTabs" aria-label="アイテムの種類">'+wearTabs.map(([k,t])=>button(t+(fresh.some(o=>o.kind===k)?newDot:''),'wearTab','aria-current="'+(k===ctx.cat?'page':'false')+'" data-cat="'+k+'"',[k])).join('')+'</nav>'
  const subs=ctx.cat==='accessory'?'<nav class="ojiWearSubs" aria-label="小物の場所">'+[['all','全部'],...S.slots.map(k=>[k,slotNames[k]])].map(([k,t])=>button(t+(fresh.some(o=>o.kind==='accessory'&&(k==='all'||o.slot===k))?newDot:''),'wearSlot','aria-current="'+((ctx.slot||'all')===k?'page':'false')+'"',[k])).join('')+'</nav>':''
  
  const rows=wearRows(b,top,draft).map((o,i)=>[o,i]).sort((x,y)=>(isNew(b,y[0])-isNew(b,x[0]))||x[1]-y[1]).map(x=>x[0]),saved=bag[ctx.actor]
  let tiles=rows.map(o=>{
   const on=S.wearing(draft,o.id),fit=S.isReady(o.id)&&(on||S.compatible(draft,o.id)),was=S.wearing(saved,o.id)
   const tag=on&&!was?'試着中':on?'着用中':!fit?'合わない':''
   return button(thumb(o)+'<span class="ojiWearName">'+esc(o.name)+'</span>'+(tag?'<small>'+tag+'</small>':'')+(isNew(b,o)?newDot:''),'tryOn','class="ojiWearTile'+(on?' on':'')+(on&&!was?' fresh':'')+'" aria-pressed="'+String(on)+'" data-item="'+o.id+'"'+(fit?'':' disabled'),[o.id])
  }).join('')
  if(ctx.cat==='accessory'&&ctx.slot&&ctx.slot!=='all'){
   const worn=S.wornAccessory(S.personLook(draft),ctx.slot)
   tiles=button('<span class="ojiWearNone" aria-hidden="true">×</span><span class="ojiWearName">'+slotNames[ctx.slot]+'を外す</span>','wearOff','class="ojiWearTile"'+(worn?'':' disabled'),[ctx.slot])+tiles
  }
  if(ctx.cat!=='now')tiles+=button('<span class="ojiWearNone" aria-hidden="true">＋</span><span class="ojiWearName">ショップで探す</span>','open','class="ojiWearTile ojiWearShop"',[ctx.cat==='skin'?'skin':ctx.cat])
  const grid='<div class="ojiWearGrid">'+(tiles||'<p class="ojiShopEmpty">まだ使える'+nameOf(ctx.cat)+'がありません。</p>')+'</div>'
  const view='<div class="ojiWearStage"><div class="ojiTryWindow ojiWearView" role="img" aria-label="'+esc(top?.name)+'の試着" onpointerdown="OjiShop.wearDrag(event,0)" onpointermove="OjiShop.wearDrag(event,1)" onpointerup="OjiShop.wearDrag(event,2)" onpointercancel="OjiShop.wearDrag(event,3)" oncontextmenu="return false"></div>'+(ctx.spun?'':'<span class="ojiWearSpinHint" aria-hidden="true">⟷ なぞって回す</span>')+frameBtns+compare+'</div>'
  start('oji-wardrobe','<section class="ojiShopFlow">'+topbar('きせかえ',back)+'<section class="ojiShopDeck ojiWear" aria-label="きせかえ">'+actorRow+view+'<div class="ojiWearSide">'+changes+tabs+subs+grid+bar+'</div></section></section>')
  if(focus)ui.querySelector?.(focus)?.focus?.({preventScroll:true})
 }
 function wearOnly(){return mode==='oji-wardrobe'&&ctx?.role==='wear'&&!OjiChrome.paused()}
 function tryOn(id){
  if(!wearOnly())return
  const item=S.keyOf(id),d=draftOf()
  if(!item||!S.isReady(id)){OjiUIFeedback.cue('uiReject');return}
  markSeen(id)
  if(item.kind==='accessory'&&S.wearing(d,id))ctx.draft=takeOffLocal(d,item.slot)
  else{if(!S.compatible(d,id)){OjiUIFeedback.cue('uiReject');return};ctx.draft=S.tryLook(d,id)}
  
  ctx.frame=item.kind==='accessory'?(['glasses','hat','beard'].includes(item.slot)?'face':'upper'):'full'
  ctx.notice='';ctx.leaving=false;show('[data-item="'+id+'"]');OjiUIFeedback.cue('uiSelect')
 }
 function wearOff(slot){if(!wearOnly()||!S.slots.includes(slot))return;ctx.draft=takeOffLocal(draftOf(),slot);ctx.leaving=false;show();OjiUIFeedback.cue('uiSelect')}
 function wearTab(k){if(!wearOnly()||!wearTabs.some(([x])=>x===k))return;ctx.cat=k;ctx.slot='all';show('[data-cat="'+k+'"]');OjiUIFeedback.cue('uiSelect')}
 function wearSlot(k){if(!wearOnly()||k!=='all'&&!S.slots.includes(k))return;ctx.slot=k;show();OjiUIFeedback.cue('uiSelect')}
 function wearFrame(k){
  if(!wearOnly())return
  const i=frames.findIndex(([x])=>x===ctx.frame)
  ctx.frame=k&&frames.some(([x])=>x===k)?k:frames[(i+1)%frames.length][0]
  for(const b of ui.querySelectorAll('.ojiWearFrames button'))b.setAttribute('aria-pressed',String(b.textContent===frames.find(([x])=>x===ctx.frame)[1]))
  OjiUIFeedback.cue('uiSelect',.5)
 }
 function wearDrag(e,step){
  if(!wearOnly())return
  const g=ctx.drag
  if(step===0){
   if(e.isPrimary===false||(e.button??0)!==0)return
   
   const sw=prefersCalm()?0:Math.sin(t*.62)
   ctx.drag={id:e.pointerId,x:e.clientX,spin:ctx.spun?(ctx.spin||0):(prefersCalm()?-.09:sw*.36),moved:false}
   try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
   return
  }
  if(!g||g.id!==e.pointerId)return
  const dx=e.clientX-g.x
  if(step===1){
   if(!g.moved&&Math.abs(dx)>7){g.moved=true;if(!ctx.spun){ctx.spun=true;ui.querySelector('.ojiWearSpinHint')?.remove()}}
   if(g.moved){e.preventDefault?.();ctx.spin=g.spin+dx*.0125}
   return
  }
  ctx.drag=null
  if(step===2&&!g.moved)wearFrame()
 }
 function wearCompare(on,e){if(!wearOnly())return;if(on)e?.preventDefault?.();ctx.compare=!!on&&wearDirty()}
 function wearUndo(){if(!wearOnly()||!wearDirty())return;ctx.draft=bag[ctx.actor];ctx.leaving=false;ctx.notice='変更を取り消しました。';show();OjiUIFeedback.cue('uiBack')}
 
 function wearCommit(){
  if(!wearOnly()||!wearDirty())return true
  const target=S.personLook(ctx.draft),i=ctx.actor
  let cur=data,why=''
  const look=()=>S.personLook(cur.bag[i])
  const step=(id,slot=null)=>{if(!cur)return;const p=S.equip(cur,i,id,slot);if(p.ok)cur=p.next;else{why=p.why;cur=null}}
  if(look().skin&&!target.skin)step(target.outfit||null)
  if(cur&&target.outfit&&look().outfit!==target.outfit)step(target.outfit)
  for(const k of S.slots){
   if(!cur)break
   const want=S.wornAccessory(target,k),have=S.wornAccessory(look(),k)
   if(want===have)continue
   if(!want)step(null,k)
   else if(S.compatible(cur.bag[i],want))step(want)
  }
  if(cur&&target.skin&&look().skin!==target.skin)step(target.skin)
  const err=cur?persist({ok:true,next:cur}):reason(why)
  ctx.notice=err?'':'保存しました。';ctx.warn=err||'';ctx.leaving=false
  if(!err)ctx.draft=bag[i]
  OjiUIFeedback.cue(err?'uiReject':'uiSuccess')
  show();return !err
 }
 function wearColors(){if(!wearOnly())return;if(wearDirty()&&!wearCommit())return;SLOutfit.open(ctx.actor,'wardrobe')}
 function drawWear(){
  const n=ui.querySelector?.('.ojiWearView'),saved=bag[ctx.actor],box=cv.getBoundingClientRect()
  if(!saved||!n||!(box.width>0&&box.height>0))return
  const person=ctx.compare?saved:draftOf()
  const area=n.getBoundingClientRect(),x=(area.left-box.left)*W/box.width,y=(area.top-box.top)*H/box.height,w=area.width*W/box.width,h=area.height*H/box.height
  if(w<30||h<35)return
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  const paper=c.createRadialGradient(x+w*.5,y+h*.42,w*.08,x+w*.5,y+h*.5,Math.max(w,h)*.7)
  paper.addColorStop(0,ctx.compare?'#4c5358':'#6c6a5f');paper.addColorStop(1,ctx.compare?'#1b2328':'#232c30')
  rect(x,y,w,h,paper)
  const sw=prefersCalm()?0:Math.sin(t*.62),turn=ctx.spun?(ctx.spin||0)+.21:prefersCalm()?.12:.21+sw*.36,f=ctx.frame
  if(f==='face'){const k=Math.min(w*1.05,h*.86,250);ringScene.studio([[person,x+w*.5,turn]],k,y+h*.17+k*2.41,null)}
  else if(f==='upper'){const k=Math.min(w*.74,h*1.0,214);ringScene.studio([[person,x+w*.5,turn]],k,y+h*.63+k*1.6,null)}
  else{const k=Math.min(w*.46,h*.35,160);oval(x+w*.5,y+h*.92,Math.min(w*.26,k*.62),Math.max(5,k*.11),'#17232795');ringScene.studio([[person,x+w*.5,turn]],k,y+h*.94,null)}
  if(ctx.compare){c.fillStyle='#0b1620d9';c.fillRect(x+8,y+8,62,22);c.fillStyle='#f1e3c3';c.font='700 12px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillText('変更前',x+17,y+19)}
  c.restore()
 }
 function tankThumb(o){
  const s=OjiRoomSize.get(o.tankSize),top=Math.max(...OjiRoomSize.choices.map(c=>c.scale)),w=Math.round(58*s.scale/top),h=Math.round(24*s.scale/top),x=(68-w)*.5,z=27+h*.18
  return '<svg class="ojiTankProductIcon" viewBox="0 0 68 42" fill="none" aria-hidden="true" focusable="false">'+
   '<path d="M'+x+' '+(z-3)+'h'+w+'v4H'+x+'z" fill="#ba9571" stroke="#edc89a" stroke-width=".8"/>'+
   '<rect x="'+x+'" y="'+(z-h-3)+'" width="'+w+'" height="'+h+'" rx="1.5" fill="#31586e" fill-opacity=".64" stroke="#d1e8f4" stroke-width="1.15"/>'+
   '<path d="M'+(x+3)+' '+(z-h-1)+'v'+Math.max(5,h*.53)+'" stroke="#c6eefb" stroke-width="1.2" stroke-linecap="round"/></svg>'
 }
 function thumb(o){
  if(o.kind==='tank')return '<span class="ojiShopThumb material-tank" data-art="'+o.id+'">'+tankThumb(o)+'</span>'
  const product=o.kind==='accessory'?OjiAccessoryIcons.draw(o.id):''
  if(product)return '<span class="ojiShopThumb material-accessory ojiAccessoryProduct" data-art="'+o.id+'">'+product+'</span>'
  const has=assets()?.thumbs?.includes(o.id)
  return '<span class="ojiShopThumb material-'+o.kind+'" data-art="'+o.id+'">'+(has?'<img src="'+uri(o.id)+'" alt="" width="144" height="160" loading="lazy" decoding="async">':glyph(o.kind))+'</span>'
 }
 function details(o,actor,owned,wear){
  const b=fetchState(),ready=S.isReady(o.id),fit=S.compatible(actor,o.id),skin=['outfit','skin','accessory'].includes(o.kind),usable=skin&&fit&&(owned||S.personLook(actor).initialOutfit===o.id||S.personLook(actor).initialAccessories?.[o.slot]===o.id)
  const buyMode=!wear&&o.method==='shop',allow=buyMode&&ready&&!owned&&b.coins>=o.price
  const offer=(buyMode||o.method==='starter')&&ready&&owned&&o.kind==='furniture'&&ctx.origin==='home'&&roomOffer(o.id)
  const act=quote?'<div class="ojiShopConfirm" role="group" aria-label="購入の確認"><p><b>'+esc(o.name)+'</b>を <strong>'+num.format(o.price)+' コイン</strong>で購入しますか？</p>'+
    button('やめる','cancel')+button('購入を確定','confirm','id="ojiConfirm" class="big"')+'</div>':
   (allow?button(num.format(o.price)+' コインで買う','ask','class="big"'):
    buyMode&&ready&&!owned?'<p class="ojiShopSmall">あと '+num.format(o.price-b.coins)+' コイン必要です。</p>':'')+
   (usable&&ready?button(S.wearing(actor,o.id)?'着用中':'このおじに着せる','wear',S.wearing(actor,o.id)?'disabled':'class="big"'):'')+
   (o.kind==='tank'&&ready&&owned&&ctx.origin==='home'?button('もようがえの広さへ','useTank','class="big" data-tank-receipt'):'')+
   (offer?button('もようがえで使う','edit','class="big" data-furniture-receipt'):
    ready&&owned&&o.personalized&&ctx.origin==='home'?button('もようがえで像を選ぶ','facilityRoom','class="big"'):'')
  const model=skin&&ready&&fit?'<div class="ojiTryWindow" role="img" aria-label="'+esc(actor?.name)+'の試着"><span>試着中</span></div>':
   '<div class="ojiMerchWindow">'+thumb(o)+'</div>'
  const rankText=o.method==='rank'?'<p class="ojiShopSmall">'+o.rank+'ランク優勝報酬。通常販売には並びません。</p>':''
  const productHint=o.kind==='tank'?o.capacity+'人まで。'+hint.tank+'変更は「もようがえ」から選べます。':actions[o.effect]||hint[o.kind]
  const wearNote=typeof productHint==='string'&&productHint.startsWith('買うと全員が着用できます。')
  const productState=!ready?'現在は展示のみです。':!fit?'このおじの髪型や衣装には合いません。':owned?'所持済み':''
  const count=o.personalized?Object.values(b[S.NS].statues).map(s=>'<li>'+esc(s.person?.name)+'</li>').join(''):''
  return '<div class="ojiShopProduct"><div class="ojiShopProductTop">'+button(OjiChrome.backIcon()+'一覧へ','unpick')+'<span>'+nameOf(o.kind)+'</span></div>'+
   model+'<div class="ojiShopProductBody"><h3>'+esc(o.name)+'</h3>'+rankText+(count?'<ul>'+count+'</ul>':'')+'<p'+(wearNote?' class="ojiShopWearNote"':'')+'>'+esc(productHint)+'</p>'+
   (productState?'<p class="ojiShopSmall">'+productState+'</p>':'')+
   '<div class="ojiShopActions">'+act+'</div></div></div>'
 }
 function category(k){if(!ctx||!groups.some(([id])=>id===k))return;if(k==='surgery'){if(mode==='oji-shop')OjiSurgery.open();return}ctx.cat=k;ctx.item=null;ctx.offer=null;ctx.notice='';quote=null;show('[data-cat="'+k+'"]');OjiUIFeedback.cue('uiSelect')}
 function actor(i){if(!ctx||!frameId()||OjiChrome.paused()||!/^\d+$/.test(String(i))||!bag[Number(i)]||ctx.actor===Number(i))return;
  if(ctx.role==='wear'&&wearDirty()&&ctx.pendActor!==Number(i)){ctx.pendActor=Number(i);ctx.warn='保存していない変更があります。もう一度選ぶと取り消して切り替えます。';show(null,false);OjiUIFeedback.cue('uiReject');return}
  ctx.pendActor=null;ctx.actor=Number(i);ctx.notice='';quote=null;show(null,true);OjiUIFeedback.cue('uiSelect')}
 function pick(k){if(!frameId()||!ctx||!S.keyOf(k))return;ctx.listOffsets??={};ctx.listOffsets[ctx.cat]=ui.querySelector('.supplyList')?.scrollTop||0;ctx.item=k;ctx.offer=null;quote=null;ctx.notice='';show('.ojiShopProductTop button');OjiUIFeedback.cue('uiDrawerOpen')}
 function unpick(){if(!ctx)return;const item=ctx.item;ctx.item=null;ctx.offer=null;quote=null;show('[data-item="'+item+'"]');OjiUIFeedback.cue('uiBack')}
 function ask(){
  const item=S.keyOf(ctx?.item)
  if(!frameId()||ctx.role!=='buy'||!item)return
  ctx.offer=null
  const p=S.buy(data,item.id)
  if(!p.ok){ctx.notice=reason(p.why);show();OjiUIFeedback.cue('uiReject');return}
  quote={base:lastSave,source:data,item:item.id,price:item.price};show('#ojiConfirm');OjiUIFeedback.cue('uiConfirm')
 }
 function cancel(){if(!ctx||!quote)return;quote=null;show();OjiUIFeedback.cue('uiDrawerClose')}
 function confirm(){
  if(!quote||!frameId()||ctx.item!==quote.item||quote.source!==data||quote.base!==lastSave||S.keyOf(quote.item)?.price!==quote.price)return
  const old=quote;quote=null;const err=persist(S.buy(data,old.item))
  ctx.notice=err||(S.keyOf(old.item)?.kind==='tank'?'購入しました。すべての展示室で使えます。':'購入しました。何度でも使用できます。')
  if(!err){
   OjiRoomEdit.purchaseRefresh(old.base)
   if(ctx.origin==='home'&&S.keyOf(old.item)?.kind==='furniture')ctx.offer={id:old.item,saved:lastSave,source:data}
   OjiUIFeedback.cue('uiGet')
  }else OjiUIFeedback.cue('uiReject')
  show(ctx.offer?'[data-furniture-receipt]':!err&&S.keyOf(old.item)?.kind==='tank'?'[data-tank-receipt]':undefined)
 }
 function apply(id,removeSlot=null){
  if(!frameId()||!ctx)return
  const err=persist(S.equip(data,ctx.actor,id,removeSlot))
  ctx.notice=err||(id?'着せ替えました。':removeSlot?'小物を外しました。':'元の外見に戻しました。')
  OjiUIFeedback.cue(err?'uiReject':'uiSuccess')
  show()
 }
 function wear(){if(!ctx)return;const st=fetchState();if(st)seenSet(st);markSeen(ctx.item);apply(ctx.item)}
 function remove(slot){if(ctx?.role==='wear'&&S.slots.includes(slot))apply(null,slot)}
 function reset(){if(ctx?.role==='wear')apply(null)}
 function colors(){if(mode==='oji-wardrobe'&&ctx?.role==='wear')SLOutfit.open(ctx.actor,'wardrobe')}
 function resumeWardrobe(){if(mode==='outfit'&&ctx?.role==='wear'){show('.ojiColorLink');return true}return false}
 function roomOffer(id){const o=ctx?.offer;return !!o&&o.id===id&&o.saved===lastSave&&o.source===data}
 function edit(){
  const o=S.keyOf(ctx?.item)
  if(mode!=='oji-shop'||OjiChrome.paused()||ctx?.origin!=='home'||o?.kind!=='furniture'||!roomOffer(o.id))return false
  const state=read();if(!state.ok||!S.stock(state.next,o.id))return false
  quote=null;facility=ctx
  if(!OjiRoomEdit.focusPurchased(o.id))return false
  ctx.offer=null;return true
 }
 function useTank(){
  const item=S.keyOf(ctx?.item)
  if(mode!=='oji-shop'||OjiChrome.paused()||item?.kind!=='tank'||!S.stock(data,item.id))return false
  quote=null;ctx.tankReturn=false
  if(OjiRoomEdit.resumeTankShop())return true
  if(!facilityRoom())return false
  OjiRoomEdit.tab('size');return true
 }
 function resumeProduct(){if(ctx&&mode==='oji-room-edit')show()}
 function resumeSurgery(){if(mode!=='oji-surgery'||ctx?.role!=='buy')return false;show('[data-cat="surgery"]');return true}
 function homeRisk(){return frameId()&&!!(quote||ctx?.role==='wear'&&(ctx?.item||wearDirty()))}
 function exitToHome(){
  if(!ctx||!frameId())return
  quote=null;ctx=null;preview=null;clearFacility()
  
  if(!OjiRoomEdit.exitFacility())home()
 }
 function exit(){
  if(!ctx||!frameId())return
  const was=ctx;quote=null;ctx=null;preview=null
  if(was.returnWear){ctx=was.returnWear;show();return}
  if(was.origin==='profile'){profile();ui.querySelector?.('.ojiProfileLook .ojiDressLink')?.focus?.({preventScroll:true});return}
  
  if(was.origin==='room'){home();const who=men.find(m=>m.i===was.originActor);if(who&&typeof roomFocusEnter==='function')roomFocusEnter(who);return}
  clearFacility()
  if(was.origin==='home'&&OjiRoomEdit.exitFacility())return
  home()
 }
 function back(){if(!ctx||!frameId())return;if(quote){cancel();return}
  if(wearDirty()&&!ctx.leaving){ctx.leaving=true;ctx.notice='';ctx.warn='保存していない変更があります。もう一度「戻る」で取り消して戻ります。';show();OjiUIFeedback.cue('uiReject');return}
 if(ctx.tankReturn&&OjiRoomEdit.resumeTankShop()){ctx.tankReturn=false;OjiUIFeedback.cue('uiBack');return}if(ctx.item){unpick();return}OjiUIFeedback.cue('uiBack');exit()}
 const wristShot={
  yaw:0,elevation:.16,perform(m){
   const l=m.parts.find(x=>x.j===-1);if(!l)return
   l.arm.rotation.set(-.64,.08,-.29);l.lower.rotation.set(-.48,-.11,.15)
  }
 }
 function draw(){
  boardBackdrop()
  if(mode==='oji-wardrobe'&&ctx?.role==='wear')return drawWear()
  if(!frameId()||!ctx||!preview)return
  const n=ui.querySelector?.('.ojiTryWindow'),ob=bag[ctx.actor],box=cv.getBoundingClientRect()
  if(!ob||!n||!(box.width>0&&box.height>0))return
  const area=n.getBoundingClientRect(),x=(area.left-box.left)*W/box.width,y=(area.top-box.top)*H/box.height,w=area.width*W/box.width,h=area.height*H/box.height
  if(w<30||h<35)return
  const slot=S.keyOf(preview)?.slot
  const faceOnly=slot==='glasses'||slot==='hat'||slot==='beard'
  const zoom=slot==='waist'?'waist':slot==='wrist'?'wrist':slot==='body'&&preview!=='accessory.id-badge'?'torso':''
  const k=zoom?Math.min(w*.78,h*(zoom==='wrist'?1.16:1.06),214):Math.min(w*(faceOnly?1.10:.53),h*(faceOnly?.92:.354),faceOnly?240:151),who=S.personLook(ob)
  const cache=ob.shopPersonId+'|'+ctx.actor+'|'+preview+'|'+JSON.stringify(who)
  if(cache!==lookKey||ob!==lookActor||!lookModel){lookModel=S.tryLook(ob,preview);lookKey=cache;lookActor=ob}
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  const paper=c.createRadialGradient(x+w*.52,y+h*.52,w*.14,x+w*.52,y+h*.53,w*.63)
  paper.addColorStop(0,'#62645c');paper.addColorStop(1,'#1e2b30')
  rect(x,y,w,h,paper)
  if(!faceOnly&&!zoom)oval(x+w*.5,y+h*.91,Math.min(w*.28,k*.65),Math.max(5,k*.12),'#17232795')
  const sw=prefersCalm()?0:Math.sin(t*.62)
  const center=zoom==='waist'?1.365:zoom==='wrist'?1.371:preview==='accessory.shoulder-patch'?1.832:preview==='accessory.sling-bag'?1.570:1.73
  const turn=zoom==='wrist'?.39+sw*.19:preview==='accessory.shoulder-patch'?.45+sw*.29:prefersCalm()?.12:.21+sw*.41
  ringScene.studio([[lookModel,x+w*(zoom==='wrist'?.67:.5),turn]],k,
   faceOnly?y+h*.11+k*2.41:zoom?y+h*.54+k*center:y+h*.968,zoom==='wrist'?wristShot:null)
  c.restore()
 }
 function recruit(o){
  avail()
  if(typeof SLAppearance==='undefined'&&!S.list.some(a=>a.kind==='outfit'&&S.isReady(a.id)))return o
  const look={v:1};let n=0x811c9dc5
  for(const c of String(o.seed)+'|'+o.name+'|'+o.style+'|style-v1')n=Math.imul(n^c.charCodeAt(0),16777619)>>>0
  const draw=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  const r=draw(),novel=r<.65?0:r<.90?1:r<.99?2:3
  const normal=['f01','f02','f04','f05','f06','f09','f15','f16','f17','f20'], unusual=['f03','f07','f08','f10','f11','f12','f13','f14','f18','f19']
  const pool=novel>0?unusual:normal
  const face='face.'+pool[Math.floor(draw()*pool.length)],p=SLFacePicking.resolve(face)
  if(p){look.face=face;o.hair=p.hair;o.wh=p.wh;if(p.identity===null)delete o.identity;else o.identity=p.identity}
  const hairN=Math.min(5,SLAppearance.hairNames.length)
  if(hairN&&novel>0)look.hair='hair.h'+String(1+Math.floor(draw()*hairN)).padStart(2,'0')
  const opts=S.list.filter(a=>a.kind==='outfit'&&S.isReady(a.id))
  const ar=opts.filter(a=>typeof OjisanWardrobe!=='undefined'&&OjisanWardrobe.get(a.id)?.family===o.style)
  const set=novel<2&&ar.length?ar:opts
  const e=set[Math.floor(draw()*set.length)]
  if(e)look.initialOutfit=look.outfit=e.id
  look.variety=['classic','individual','rare','miracle'][novel]
  if(novel>=2){
   const glasses=['accessory.glass-round','accessory.glass-square','accessory.glass-gold','accessory.glass-aviator'].filter(S.isReady)
   if(glasses.length&&(novel===3||draw()<.6))look.accessories={glasses:glasses[Math.floor(draw()*glasses.length)]}
   if(novel===3&&p?.canBeard&&S.isReady('accessory.chin'))look.accessories={...look.accessories,beard:'accessory.chin'}
   if(look.accessories)look.initialAccessories={...look.accessories}
  }
  o.ojiLook=look
  return o
 }
 function stampRecruits(next,first){
  avail()
  if(!S.list.some(a=>S.isReady(a.id)&&a.method==='shop'))return next
  for(let i=first;i<next.bag.length;i++)recruit(next.bag[i])
  const p=S.prepare(next)
  return p.ok?p.next:next
 }
 function settlement(next){
  const c0=data.shoulderCircuitV1?.titles,c1=next?.shoulderCircuitV1?.titles
  if(!c1?.some((n,i)=>n>(c0?.[i]??0)))return next
  const p=S.awards(next,{legacy:true,witness:id});return p.ok?p.next:next
 }
 document.addEventListener('keydown',e=>{if(frameId()&&e.key==='Escape'){e.preventDefault?.();back()}})
 return Object.freeze({wearDrag,tryOn,wearOff,wearTab,wearSlot,wearFrame,wearCompare,wearUndo,wearCommit,wearColors,open,openMarket,wardrobe,market,marketRail,marketHead,marketRoute,facilityTabs,facilityRoom,fromRoom,holdCare,careFromFeed,clearFacility,exit,exitToHome,homeRisk,resumeWardrobe,category,actor,pick,unpick,ask,cancel,confirm,wear,remove,reset,colors,edit,useTank,resumeProduct,resumeSurgery,back,draw,stampRecruits,settlement,avail,reason,persist})
})()
