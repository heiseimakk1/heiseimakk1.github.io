/* Three editable dry display cases. Drafts never mutate saved furniture or the active room until Save. */
const OjiRoomEdit=(()=>{
 const S=OjiShopStore
 let edit=null,held=null,serial=0
 const ready=()=>mode==='oji-room-edit'&&!!edit,esc=v=>escapeFighter(v)
 const btn=(s,fn,v=[],attrs='')=>'<button type="button" '+attrs+' onclick="OjiRoomEdit.'+fn+'('+v.map(x=>typeof x==='string'?"'"+x+"'":String(x)).join(',')+')">'+s+'</button>'
 const reasons={outside:'ガラスに当たるため置けません。',overlap:'家具と重なります。',blocked:'通り道を広く残してください。',asset:'見本を読み込めませんでした。',notOwned:'所持していない品物が含まれます。',room:'部屋の情報を保存できません。'}
 const clone=p=>({...p,props:p.props.map(x=>({...x})),people:p.people?.slice()??null})
 function spec(id){
  const m=typeof OjiRoomArt!=='undefined'?OjiRoomArt.furniture[id]:null
  return m?{...m,block:m.height!==0}:null
 }
 function seed(){
  OjiShop.avail()
  const p=S.awards(data,{legacy:true})
  if(!p.ok){toast(OjiShop.reason(p.why));return null}
  const s=p.next[S.NS]
  return {p:p.next,index:s.active,original:s.rooms[s.active],draft:clone(s.rooms[s.active]),source:lastSave,selection:null,
   tab:'furniture',filter:'all',full:false,spin:null,note:'',drag:null,ghost:null,view:{az:-.21,elev:.91,zoom:1.02},revision:++serial,confirm:null,page:0,painted:0}
 }
 function open(keepCare=false){
  if(!['home','oji-shop','oji-room-edit'].includes(mode)||!bag.length||noSave||data.pending)return false
  if(mode==='home'&&!keepCare){held=null;OjiShop.clearFacility()}
  // v82: the ten-yen coin timer writes the save when the vivarium closes. Do that before the draft records the save,
  // otherwise the first 保存して使う after leaving the vivarium was refused as "保存内容が変わりました".
  if(mode==='home')roomCoinFlush()
  clearTouch()
  edit=held||seed();held=null
  if(!edit)return false
  show();return true
 }
 function holdCare(){
  if(!ready()||edit.confirm||edit.resizeOffer||edit.previewOnly)return false
  edit.drag=edit.ghost=edit.spin=null;edit.ghostWhy='';held=edit;edit=null;return true
 }
 function exitFromCare(){
  if(mode!=='home'||!held||!open(true))return false
  back();return true
 }
 function useItem(id){
  const o=S.keyOf(id)
  if(mode!=='oji-shop'||o?.personalized||!['furniture','floor'].includes(o?.kind)||!open()||!isOwned(id))return false
  edit.tab=o.kind;edit.page=0
  if(o.kind==='floor'){floor(id);edit.note='床材を試しています。保存すると反映されます。';show()}else furniture(id)
  return true
 }
 function focusPurchased(id){
  const o=S.keyOf(id)
  if(mode!=='oji-shop'||o?.personalized||o?.kind!=='furniture')return false
  const p=S.awards(data,{legacy:true})
  if(!p.ok||!S.isReady(id)||!S.stock(p.next,id)||!open())return false
  edit.full=false;edit.tab='furniture';edit.filter='all';edit.page=0;edit.newPurchase=id
  edit.note='「'+o.name+'」を'+((typeof OjiDesk!=='undefined'&&OjiDesk.large())?'クリック':'タップ')+'すると部屋に置けます。保存するまでは反映されません。';show()
  const row=ui.querySelector?.('[data-new-furniture="true"]')
  row?.focus?.({preventScroll:true});row?.scrollIntoView?.({block:'nearest',inline:'nearest'})
  return true
 }
 function purchaseRefresh(previous){
  if(!held||held.source!==previous)return false
  const p=S.awards(data,{legacy:true});if(!p.ok)return false
  held.p=p.next;held.source=lastSave
  return true
 }
 function previewItem(id){
  const o=S.keyOf(id)
  if(mode!=='oji-shop'||!S.isReady(id)||o?.personalized||!['furniture','floor'].includes(o?.kind))return false
  clearTouch()
  edit=held?{...held,draft:clone(held.draft),view:{...held.view},selection:null,confirm:null,drag:null,ghost:null,spin:null}:seed()
  if(!edit)return false
  edit.previewOnly=id;show()
  edit.note='試し置き中。コインも部屋も変更されません。'
  if(o.kind==='floor'){edit.draft.floor=id;edit.tab='floor';show();return true}
  furniture(id)
  return true
 }
 function dirty(){return ready()&&JSON.stringify(edit.draft)!==JSON.stringify(edit.original)}
 const isPick=(p,k)=>S.propKey(p)===k
 const selected=()=>edit?.draft.props.find(x=>isPick(x,edit.selection))
 const isOwned=id=>S.stock(edit.p,id)&&S.isReady(id)
 function setNote(t=''){const el=$('#ojiRoomMessage');if(el)el.textContent=t;edit.note=t}
 function mark(){edit.revision=++serial}
 const cameraIcon={
  zoom:'<circle cx="10.2" cy="10.2" r="6.4"/><path d="m15 15 5.25 5.25M7.2 10.2h6m-3-3v6"/>',
  fit:'<path d="M8 3H3v5m13-5h5v5m0 8v5h-5M3 16v5h5"/><rect x="8" y="8" width="8" height="8" rx=".8"/>',
  rotate:'<path d="M19.8 8A8 8 0 1 0 20 15.5M20 4v4.6h-4.7"/><path d="M9.3 11.9h5.4m-2.7-2.7v5.4"/>'
 }
 const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+cameraIcon[k]+'</svg>'
 const emptyPeople=Object.freeze([])
 const floorInk={'floor.old-stone':'#576879','floor.grass':'#657a53','floor.wood':'#977357','floor.tatami':'#8b845f','floor.concrete':'#687374','floor.station-tile':'#7a8e90','floor.office-carpet':'#495866','floor.red-carpet':'#874751','floor.marble':'#96a4a4','floor.sand':'#a68c65','floor.dohyo':'#997757'}
 function photo(k){
  const real=typeof OjiShopManifest!=='undefined'&&OjiShopManifest.thumbs.includes(k)
  return '<span class="ojiRoomTileImage" aria-hidden="true">'+(real?
   '<img width="144" height="112" loading="lazy" decoding="async" draggable="false" src="shop-thumbs/'+k+'.webp" alt="">':
   '<svg viewBox="0 0 48 30"><path d="M5 8h38v15H5zM14 8v15m10-15v15m10-15v15M5 15.5h38" fill="none" stroke="currentColor"/></svg>')+'</span>'
 }
 function mapPic(room,i){
  const color=floorInk[room.floor]||floorInk['floor.old-stone']
  let stamps=room.props.map(p=>{
   const q=S.dimension(p,spec);if(!q)return ''
   const {x,z,hx,hz}=q,left=54+x*7.2,top=39+z*5.45,w=hx*14.4,h=hz*10.9
   const v=[left-w/2,top-h/2,w,h].map(n=>n.toFixed(2))
   return '<rect x="'+v[0]+'" y="'+v[1]+'" width="'+v[2]+'" height="'+v[3]+'" rx="1.3" fill="'+(p.person?'#d8ae67':'#c4d6d7')+'"/>'+
    (OjiShopManifest.thumbs.includes(p.id)?'<image x="'+(left-7).toFixed(2)+'" y="'+(top-5).toFixed(2)+'" width="14" height="10" href="shop-thumbs/'+p.id+'.webp" opacity=".91"/>':'')
  }).join('')
  if(room.unset===1){
   return '<svg class="ojiRoomMapPic" viewBox="0 0 108 78" aria-hidden="true"><rect width="108" height="78" fill="#172832"/>'+
    '<rect x="13" y="9" width="82" height="60" rx="3" fill="none" stroke="#bcd2df" stroke-opacity=".55" stroke-dasharray="4 3"/>'+
    '<path d="M54 30v18M45 39h18" stroke="#bcd2df" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/></svg>'
  }
  if(room.stock&&OjiRoomSize.get(room).compact){
   stamps='<g fill="#669f91"><rect x="33" y="28" width="8" height="9" rx="2"/><circle cx="76" cy="22" r="4"/><circle cx="54" cy="17" r="2.5"/></g>'
  }else if(room.stock){
   const aligned=TankWorld.aligned?.(room,i)
   const chairs=aligned?
    '<rect x="26" y="51" width="4" height="16" rx="1"/><rect x="78" y="51" width="4" height="16" rx="1"/>':
    '<rect x="26" y="50" width="4" height="13" rx="1" transform="rotate(-11 28 56)"/><rect x="78" y="50" width="4" height="13" rx="1" transform="rotate(11 80 56)"/>'
   stamps='<g fill="#b69363">'+chairs+'</g><g fill="#b0c98b"><circle cx="26" cy="19" r="4"/><circle cx="82" cy="19" r="4"/><rect x="35" y="13" width="8" height="3" rx="1"/><rect x="65" y="13" width="8" height="3" rx="1"/></g>'
  }
  return '<svg class="ojiRoomMapPic" viewBox="0 0 108 78" aria-hidden="true"><rect width="108" height="78" fill="#172832"/>'+
   '<rect x="13" y="9" width="82" height="60" rx="3" fill="'+color+'" stroke="#bcd2df" stroke-opacity=".8"/>'+
   '<path d="M25 9v60m14-60v60m15-60v60m15-60v60m14-60v60M13 21h82M13 33h82M13 45h82M13 57h82" stroke="#e1eff2" stroke-opacity=".15"/>'+stamps+'</svg>'
 }
 function cameraMarkup(){
  return '<aside class="ojiRoomCamera" role="group" aria-label="部屋の視点操作">'+
   btn(icon(edit.full?'fit':'zoom')+'<span>'+(edit.full?'戻す':'拡大')+'</span>','cameraZoom',[],'class="ojiViewKey" aria-pressed="'+String(edit.full)+'" aria-label="'+(edit.full?'拡大を戻す':'部屋を拡大して見る')+'"')+
   '<button type="button" class="ojiViewKey" aria-label="視点回転。長押しで回し続ける" title="長押しで視点を回す" onpointerdown="OjiRoomEdit.rotateStart(event)" onpointerup="OjiRoomEdit.rotateEnd(event)" onpointercancel="OjiRoomEdit.rotateCancel(event)" onlostpointercapture="OjiRoomEdit.rotateCancel(event)" onclick="if(event.detail===0)OjiRoomEdit.cameraStep()" oncontextmenu="return false">'+icon('rotate')+'<span>視点回転</span></button></aside>'
 }
 function show(){
  if(!edit)return
  edit.spin=null
  const d=edit.draft,w=edit.p[S.NS],sel=selected(),full=edit.full&&!edit.confirm
  const header='<div class="ojiRoomHeader">'+topbar('<span class="ojiV53RoomCrumb">おじリウム</span><span class="ojiV53RoomTitle">'+(edit.previewOnly?'試し置き':'もようがえ')+'</span>',btn('戻る','back'))+(full||edit.previewOnly?'':OjiShop.facilityTabs('room'))+'</div>'
  const tab=[['furniture','家具'],['floor','床材'],['people','住人'],...(edit.previewOnly?[]:[['size','広さ'],['combi','コーデ']])].map(([k,n])=>
   btn(n,'tab',[k],'aria-current="'+(edit.tab===k?'page':'false')+'"')).join('')
  const people=edit.p.bag,active=d.people
  let choices='',cap='',list='ojiRoomChoices'
  if(edit.tab==='size'){
   list+=' ojiRoomSizes'
   const current=OjiRoomSize.get(d).id,offer=edit.resizeOffer
   const fresh=edit.original.unset===1
   choices='<p class="ojiRoomHint">'+(fresh?'未登録の展示室です。家の大きさ（水槽）を選ぶと、その大きさで登録できます。':'水槽の大きさは展示室ごとに選べます。')+'鍵付きの水槽は用品店から購入できます。</p><div class="ojiRoomSizeCards">'+
    OjiRoomSize.choices.map(m=>{
     const isCurrent=(!fresh||edit.regSize)&&m.id===current,open=S.tankUnlocked(edit.p,m.id),selected=offer?.target===m.id
     const scale=OjiRoomSize.get({...edit.original,size:m.id}).scale/Math.max(...OjiRoomSize.choices.map(c=>c.scale)),wide=Math.round(62*scale),deep=Math.round(34*scale)
     const tile='<svg class="ojiSizePic" viewBox="0 0 68 38" aria-hidden="true"><rect x="'+((68-wide)/2)+'" y="'+((38-deep)/2)+'" width="'+wide+'" height="'+deep+'" rx="3"/></svg>'
     return btn(tile+'<b>'+esc(m.label)+'</b><small>'+m.cap+'人まで</small><small class="ojiRoomSizeState">'+(!open?tankLock:'')+(isCurrent?(fresh?'選択中':'使用中'):open?'所持済み':m.price+'コイン')+'</small>',
      'sizePick',[m.id],'class="ojiRoomSizeCard" data-tank-locked="'+String(!open)+'"'+(!open?' aria-label="'+esc(m.label)+'、未購入、'+m.cap+'人まで、'+m.price+'コイン。用品店へ"':'')+' aria-pressed="'+String(selected||!offer&&isCurrent)+'"')
    }).join('')+'</div>'
  }else if(edit.tab==='combi'){
   list+=' ojiRoomCombos'
   choices=w.rooms.map((r,i)=>btn(mapPic(i===edit.index?d:r,i)+'<strong>'+esc((i===edit.index?d:r).name)+'</strong>'+
    '<small>'+(i===edit.index?(d.unset===1?'登録中':'編集中'):r.unset===1?'未登録':r.stock?'標準の部屋':r.props.length+' 点の家具')+'</small>',
    'choose',[i],'class="ojiRoomCodeCard"'+(r.unset===1&&i!==edit.index?' data-unset="true"':'')+' aria-current="'+(i===edit.index?'page':'false')+'"')).join('')+
    (w.rooms.some(r=>r.unset===1)?'<p class="ojiRoomHint">未登録の展示室は、持っている家の大きさ（水槽）を選んで登録できます。</p>':'')+
    '<label class="ojiRoomName"><span>部屋の名前</span><input type="text" maxlength="18" value="'+esc(d.name)+'" onchange="OjiRoomEdit.name(this.value)"></label>'
  }else if(edit.tab==='people'){
   list+=' ojiRoomPeople'
   const per=8,n=Math.max(1,Math.ceil(people.length/per));edit.page=Math.min(edit.page,n-1)
   choices='<p class="ojiRoomHint">編集画面では住人を表示しません。保存後のおじリウムに反映されます。</p>'+
    btn('自動で選ぶ','peopleAuto',[],'class="ojiRoomAuto" aria-pressed="'+String(active===null)+'"')+
    people.slice(edit.page*per,edit.page*per+per).map((o,i)=>{
     const pinned=i+edit.page*per===id
     return btn(esc(o.name)+(pinned?'（戦闘用）':''),'person',[i+edit.page*per],'aria-pressed="'+String(pinned||active?.includes(o.shopPersonId)||false)+'"'+(pinned?' disabled title="戦闘用のおじは、自動で部屋に入ります"':''))
    }).join('')+
    (n>1?'<div class="ojiRoomPager">'+btn('前','page',[-1],edit.page?'':'disabled')+'<span>'+ (edit.page+1)+' / '+n+'</span>'+btn('次','page',[1],edit.page+1<n?'':'disabled')+'</div>':'')
  }else if(edit.tab==='floor'){
   list+=' ojiRoomTiles'
   choices=S.list.filter(x=>x.kind==='floor'&&isOwned(x.id)).map(x=>btn(photo(x.id)+'<strong>'+esc(x.name)+'</strong>','floor',[x.id],
    'class="ojiRoomTile" aria-label="'+esc(x.name)+'" aria-pressed="'+(d.floor===x.id)+'"')).join('')
  }else{
   list+=' ojiRoomTiles'
   const items=S.list.filter(x=>x.kind==='furniture'&&!x.personalized&&isOwned(x.id)).map(x=>[x.id,null,x.name])
   const statues=Object.entries(w.statues).filter(()=>S.isReady('prop.shoulder-king-statue')).map(([k,v])=>['prop.shoulder-king-statue',k,'金像：'+v.person.name])
   if(edit.previewOnly){
    const preview=S.keyOf(edit.previewOnly)
    if(preview?.kind==='furniture'&&!items.some(([id])=>id===preview.id))items.unshift([preview.id,null,preview.name])
   }else{
    cap='<nav class="ojiRoomFilters" aria-label="家具の表示">'+
     btn('持っている家具','filter',['all'],'aria-pressed="'+(edit.filter!=='arranged')+'"')+
     btn('配置中','filter',['arranged'],'aria-pressed="'+(edit.filter==='arranged')+'"')+'</nav>'
   }
   choices=items.concat(statues).map(([k,who,label])=>{
    const key=who?k+'@'+who:k,exists=d.props.some(p=>isPick(p,key))
    if(!exists&&edit.filter==='arranged'&&!edit.previewOnly)return ''
    return btn(photo(k)+'<strong>'+esc(label)+'</strong>'+(exists?' <span class="ojiRoomTileBadge">配置中</span>':''),'furniture',who?[k,who]:[k],
     'class="ojiRoomTile"'+(edit.newPurchase===key?' data-new-furniture="true"':'')+' aria-label="'+esc(label)+(exists?'、配置中':'')+'" aria-pressed="'+(sel&&S.propKey(sel)===key?'true':'false')+'"')
   }).join('')
   if(!choices){
    const emptyOwn=!items.length&&!statues.length&&edit.filter!=='arranged'&&!edit.previewOnly
    choices=emptyOwn?'<section class="ojiV53FurnitureEmpty" aria-label="持っている家具はありません"><strong>持っている家具はありません</strong><p>用品店で買った家具がここに並びます。</p>'+
     btn('用品店で家具を見る','shopFurniture')+'</section>':
     '<p class="ojiRoomHint">'+(edit.previewOnly?'試し置き中。保存はされません。':'まだこの部屋に置いていません。')+'</p>'
   }
  }
  if(!cap)cap='<div class="ojiRoomContext">'+({furniture:'試し置き',floor:'床の素材を選ぶ',people:'この部屋にいる住人',size:'展示室ごとの広さ',combi:'保存した部屋のコーデ'}[edit.tab]||'')+'</div>'
  const transforms=sel&&!edit.resizeOffer&&edit.tab!=='size'?'<div class="ojiRoomTools" role="group" aria-label="選んだ家具の操作">'+
   btn('↶','turn',[-1],'aria-label="左に90度回転" title="家具を左に90度回転"')+btn('↷','turn',[1],'aria-label="右に90度回転" title="家具を右に90度回転"')+
   btn('←','nudge',[-1,0],'aria-label="左へ移動"')+btn('↑','nudge',[0,-1],'aria-label="奥へ移動"')+
   btn('↓','nudge',[0,1],'aria-label="手前へ移動"')+btn('→','nudge',[1,0],'aria-label="右へ移動"')+btn('収納','store')+'</div>':''
  const offer=edit.resizeOffer
  const confirmation=offer?'<div class="ojiRoomConfirm" role="group" aria-label="部屋の広さを変更"><p>'+
   esc(OjiRoomSize.get(offer.target).label)+'に変更。'+(offer.price?' <strong>'+offer.price+'コイン</strong>を使います。':' 無料で切り替えます。')+
   'この部屋の編集も保存します。</p>'+btn('やめる','sizeCancel')+btn('この広さにする','sizeApply',[],'class="big"')+'</div>':edit.confirm?'<div class="ojiRoomConfirm"><p>この部屋の未保存の変更を破棄しますか？</p>'+btn('編集を続ける','cancel')+btn('変更を破棄','discard',[],'class="big"')+'</div>':''
  const cell='<div class="ojiEditField" aria-label="家具を長押しで動かし、タップで回転する" role="group" onpointerdown="OjiRoomEdit.down(event)" onpointermove="OjiRoomEdit.move(event)" onpointerup="OjiRoomEdit.up(event)" onpointercancel="OjiRoomEdit.cancelDrag()" onlostpointercapture="OjiRoomEdit.cancelDrag()"></div>'
  const pcTip=OjiDesk.large()?({furniture:sel?'家具を長押しで移動、クリックで回転。赤は設置できません。':'一覧から家具を選ぶか、部屋の家具を長押しで移動、クリックで回転。',floor:'床材を選ぶとプレビューに反映します。',people:'保存すると住人の選択が反映されます。',size:'広さを選んで、料金と定員を確認できます。',combi:'展示室ごとに配置と名前を保存できます。'}[edit.tab]):null
  const description=edit.previewOnly?'試し置き中。保存はされません。':pcTip||(sel?'家具を長押しで移動、タップで回転。赤は設置できません。':'部屋の家具を長押しで移動、タップで回転。')
  const save=full?btn('編集欄を開く','cameraZoom',[],'class="big"'):edit.previewOnly?btn('商品へ戻る・保存しない','back',[],'class="big"'):
   offer?'':btn('標準に戻す','reset')+btn('保存して使う','save',[],'class="big"')
  start('oji-room-edit',header+cell+cameraMarkup()+'<section class="ojiRoomSheet ojiRoomGallery ojiRoomFixed'+(full?' ojiRoomGalleryFull':'')+'" data-preview="'+String(!!edit.previewOnly)+'" aria-label="部屋の編集">'+
   (full?'<div class="ojiRoomGallerySummary"><span>プレビュー</span><strong>'+esc(d.name)+'</strong></div>':
    '<nav class="ojiRoomTabs" aria-label="もようがえの種類">'+tab+'</nav>'+cap+
    '<div class="'+list+'" aria-label="候補">'+choices+'</div>'+transforms+
    '<p id="ojiRoomMessage" role="status">'+esc(edit.note||description)+'</p>'+confirmation)+
    '<div class="ojiRoomSave">'+save+'</div></section>')
  mark()
 }
 function tab(k){if(ready()&&['furniture','floor','people','combi','size'].includes(k)&&(!edit.previewOnly||!['combi','size'].includes(k))){edit.resizeOffer=null;edit.tab=k;edit.page=0;const early=edit.original.unset===1&&!edit.regSize&&k!=='combi'&&k!=='size';edit.note=early?'先に「広さ」で家の大きさを選ぶと登録できます。':'';show();if(early)OjiUIFeedback.cue('uiReject')}}
 // v82: register an unregistered case with a house size the player owns. Nothing is saved until 保存して使う.
 function register(k){
  const bit=OjiRoomSize.get(k).bit,o=edit.original
  edit.draft.size=k;if(o.sizes!==undefined)edit.draft.sizes=o.sizes|bit
  edit.regSize=k;edit.tab='furniture';edit.page=0
  edit.note=OjiRoomSize.get(k).label+'の展示室として登録します。家具を置いて「保存して使う」で登録が終わります。'
  OjiUIFeedback.cue('uiConfirm');show()
 }
 const tankLock='<svg class="ojiTankLock" viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="8" width="10" height="8" rx="1.6"/><path d="M7 8V5a3 3 0 0 1 6 0v3m-3 3v2"/></svg>'
 function resumeTankShop(){
  if(mode!=='oji-shop'||!held||!open(true))return false
  edit.tab='size';edit.resizeOffer=null;edit.note='';show()
  ui.querySelector?.('.ojiRoomTabs [aria-current="page"]')?.focus?.({preventScroll:true})
  return true
 }
 function sizeOpts(){
  const sameActive=edit.p[S.NS].active===edit.index
  return {room:edit.draft,activate:true,...(sameActive&&men.length?{implicitCount:men.length}:{})}
 }
 const sizeError=p=>({occupancy:'住人が入りきりません。先に住人の人数を減らしてください。',outside:'家具が入りきりません。先に位置を調整してください。',coins:'コインが足りません。部屋は変えていません。',resizeRequired:'先に広さを選んでください。'})[p.why]||reasons[p.why]||OjiShop.reason(p.why)
 function sizePick(k){
  if(!ready()||edit.previewOnly||edit.confirm||edit.tab!=='size'||!OjiRoomSize.has(k))return
  edit.resizeOffer=null
  if(edit.original.unset===1){if(!S.tankUnlocked(edit.p,k)){shop('tank.'+k);return}register(k);return}
  if(k===OjiRoomSize.get(edit.draft).id){edit.note='今使っている広さです。';show();return}
  if(edit.source!==lastSave){edit.note='保存内容が変わりました。いったん戻ってやり直してください。';show();return}
  if(!S.tankUnlocked(edit.p,k)){shop('tank.'+k);return}
  const p=S.resize(data,edit.index,k,spec,sizeOpts())
  if(!p.ok){edit.note=sizeError(p);show();return}
  edit.resizeOffer={target:k,price:p.price,base:data,save:lastSave};edit.note='広さをプレビュー中。確定するまで変わりません。';show()
 }
 function sizeCancel(){if(ready()&&edit.resizeOffer){edit.resizeOffer=null;edit.note='';show()}}
 function sizeApply(){
  if(!ready()||edit.previewOnly||!edit.resizeOffer)return
  const offer=edit.resizeOffer
  edit.resizeOffer=null
  if(offer.base!==data||offer.save!==lastSave||edit.source!==lastSave){edit.note='保存が更新されたため、料金も部屋も変更していません。';show();return}
  const p=S.resize(data,edit.index,offer.target,spec,sizeOpts()),same=edit.p[S.NS].active===edit.index
  if(!p.ok||p.price!==offer.price){edit.note=p.ok?'料金が変わりました。広さを選び直してください。':sizeError(p);show();return}
  const err=OjiShop.persist(p)
  if(err){edit.note=err;show();return}
  OjiRoomPlay.changed(same?{keepActors:true}:undefined);finish();OjiUIFeedback.cue('uiSuccess');toast('部屋の広さを変更しました。')
 }
 function filter(k){if(ready()&&['all','arranged'].includes(k)&&!edit.previewOnly){edit.filter=k;show()}}
 function browse(id){if(ready()&&!edit.previewOnly&&S.keyOf(id)?.kind==='furniture'&&S.keyOf(id).method==='shop'){shop();if(mode==='oji-shop'){OjiShop.category('furniture');OjiShop.pick(id)}}}
 function cameraZoom(){
  if(!ready()||edit.confirm)return
  edit.full=!edit.full;edit.drag=edit.ghost=null;edit.ghostWhy='';show()
  ui.querySelector?.('.ojiRoomCamera button')?.focus?.({preventScroll:true})
 }
 function cameraStep(){
  if(!ready()||edit.confirm||edit.drag)return
  edit.view.az=(edit.view.az+.29)%(Math.PI*2);edit.painted=0
 }
 function rotateStart(event){
  if(!ready()||edit.confirm||edit.drag||edit.spin||event.button!==0||event.isPrimary===false)return
  event.preventDefault?.()
  const stamp=performance.now()
  edit.spin={id:event.pointerId,at:stamp,last:stamp,started:false}
  event.currentTarget?.setPointerCapture?.(event.pointerId)
 }
 function rotateEnd(event){
  if(!ready()||edit.spin?.id!==event.pointerId)return
  const s=edit.spin;edit.spin=null
  if(!s.started)cameraStep()
 }
 function rotateCancel(event){if(ready()&&(!event||edit.spin?.id===event.pointerId))edit.spin=null}
 function orbitFrame(){
  const s=edit.spin
  if(!s)return false
  const now=performance.now()
  if(now-s.at<230)return false
  if(!s.started){s.started=true;s.last=now}
  const dt=Math.min(.058,Math.max(0,(now-s.last)*.001))
  s.last=now
  if(dt<=0)return false
  edit.view.az=(edit.view.az+dt*.95)%(Math.PI*2)
  return true
 }
 function page(d){if(ready()&&[1,-1].includes(d)){edit.page=Math.max(0,edit.page+d);show()}}
 function name(v){if(ready()){edit.draft.name=S.clean(v,18)||S.layout(edit.index).name;mark()}}
 function floor(id){if(ready()&&S.keyOf(id)?.kind==='floor'&&isOwned(id)){edit.draft.floor=id;show()}}
 function peopleAuto(){if(ready()){edit.draft.people=null;show()}}
 function person(i){
  if(!ready()||!edit.p.bag[i])return
  if(i===id){setNote('戦闘用のおじは部屋から外せません。');return}
  const k=edit.p.bag[i].shopPersonId,chosen=edit.p.bag[id]?.shopPersonId,a=edit.draft.people===null?[chosen].filter(Boolean):edit.draft.people.slice()
  const at=a.indexOf(k),cap=OjiRoomSize.get(edit.draft).cap
  if(at>=0)a.splice(at,1)
  if(chosen&&!a.includes(chosen)){if(a.length>=cap){setNote('戦闘用のおじの枠を空けるため、先に別の住人を外してください。');return}a.push(chosen)}
  if(at<0){if(a.length>=cap){setNote('住人は'+cap+'人までです。');return}a.push(k)}
  edit.draft.people=a;show()
 }
 function chooseNow(i){
  edit.index=i;edit.original=edit.p[S.NS].rooms[i];edit.draft=clone(edit.original)
  edit.selection=null;edit.note='';edit.page=0;edit.confirm=null;edit.regSize=null
  if(edit.original.unset===1){edit.tab='size';edit.note=edit.original.name+'はまだ未登録です。家の大きさを選んでください。'}
  show()
 }
 function choose(i){
  if(!ready()||![0,1,2].includes(i)||i===edit.index)return
  if(dirty()){edit.confirm={to:i};show();return}
  chooseNow(i)
 }
 function furniture(id,who){
  if(!ready()||S.keyOf(id)?.kind!=='furniture'||(!S.stock(edit.p,id,who)&&edit.previewOnly!==id)||!S.isReady(id))return
  // An unregistered case takes furniture only after a house size is chosen.
  if(edit.original.unset===1&&!edit.regSize){setNote('先に「広さ」で家の大きさを選ぶと、家具を置けます。');OjiUIFeedback.cue('uiReject');return}
  const p={id,x:0,z:0,turn:0,...(who?{person:who}:{})},k=S.propKey(p)
  edit.newPurchase=null
  if(edit.draft.props.some(q=>isPick(q,k))){edit.selection=k;show();return}
  if(edit.draft.props.length>=S.MAX_PLACED){setNote('家具は'+S.MAX_PLACED+'点まで置けます。');return}
  const other=edit.draft.props
  const spots=[]
  for(let z=-8;z<=8;z++)for(let x=-7;x<=7;x++)spots.push([x,z])
  spots.sort((a,b)=>Math.abs(a[0])+Math.abs(a[1])-Math.abs(b[0])-Math.abs(b[1])||a[1]-b[1])
  const pos=spots.find(([x,z])=>!S.fits({...p,x,z},other,spec,edit.draft))
  if(!pos){setNote('この家具を置く場所がありません。');return}
  p.x=pos[0];p.z=pos[1];edit.draft.stock=false;other.push(p);edit.selection=k;edit.note=edit.previewOnly?'試し置き中。位置や向きを変えて確認できます。':'設置しました。'+((typeof OjiDesk!=='undefined'&&OjiDesk.large())?'長押しで移動、クリックで回転できます。':'長押しで移動、タップで回転できます。');show()
 }
 function ghost(next){
  edit.ghost=next;const why=S.fits(next,edit.draft.props.filter(p=>!isPick(p,edit.selection)),spec,edit.draft)
  edit.ghostWhy=why;mark();return why
 }
 function place(next){
  const old=selected()
  if(!ready()||!old)return false
  const why=ghost(next)
  if(why){reject(next,why);return false}
  const i=edit.draft.props.indexOf(old)
  edit.draft.props[i]=next;edit.ghost=null;edit.ghostWhy='';setNote('');mark();return true
 }
 function nudge(x,z){const p=selected();if(p&&Math.abs(x)+Math.abs(z)===1)place({...p,x:p.x+x,z:p.z+z})}
 function turn(n){const p=selected();if(p&&[1,-1].includes(n))place({...p,turn:(p.turn+n+4)%4})}
 function store(){const p=selected();if(!p)return;edit.draft.props=edit.draft.props.filter(q=>q!==p);edit.selection=null;edit.ghost=null;show()}
 function reset(){if(ready()){edit.draft={...S.layout(edit.index),...(edit.index>0?{stock:false}:{}),...(edit.draft.unset===1?{unset:1}:{}),name:edit.draft.name,size:edit.draft.size,sizes:edit.draft.sizes,...(edit.original.starterCompact===1?{starterCompact:1}:{})};edit.selection=null;edit.ghost=null;edit.note=edit.index>0?'家具を置かない状態に戻しました。元の部屋は保存するまで変わりません。':'標準の配置です。元の部屋は保存するまで変わりません。';show()}}
 function cancel(){if(ready()){edit.confirm=null;show();OjiUIFeedback.cue('uiDrawerClose')}}
 function finish(){edit=held=null;OjiShop.clearFacility();home()}
 function homeRisk(){return ready()&&!!(dirty()||edit.resizeOffer||edit.confirm)}
 function exitToHome(){if(ready())finish()}
 function discard(){if(!ready()||!edit.confirm)return;const to=edit.confirm.to;if(to===false)finish();else chooseNow(to)}
 function back(){if(!ready())return;if(edit.resizeOffer){sizeCancel();return}if(edit.previewOnly){edit=null;OjiShop.resumeProduct();OjiUIFeedback.cue('uiBack');return}if(dirty()){edit.confirm={to:false};show();OjiUIFeedback.cue('uiConfirm')}else{finish();OjiUIFeedback.cue('uiBack')}}
 function shop(product=null){
  if(!ready()||edit.confirm)return
  if(edit.previewOnly){back();return}
  edit.drag=edit.ghost=null;edit.ghostWhy='';held=edit;edit=null
  if(!OjiShop.fromRoom(product)){edit=held;held=null;show()}
 }
 function shopFurniture(){if(!ready()||edit.confirm||edit.previewOnly)return;shop();if(mode==='oji-shop')OjiShop.category('furniture')}
 function exitFacility(){if(!held)return false;if(!open())return false;back();return true}
 function save(){
  if(!ready()||edit.previewOnly||edit.resizeOffer)return
  if(edit.source!==lastSave)return setNote('保存内容が変わりました。いったん戻ってやり直してください。')
  if(edit.original.unset===1&&!edit.regSize){edit.tab='size';edit.note='先に家の大きさを選んでください。';show();OjiUIFeedback.cue('uiReject');return}
  const registered=edit.original.unset===1&&edit.draft.name
  const p=S.saveRoom(data,edit.index,edit.draft,spec)
  const err=p.ok?OjiShop.persist(p):reasons[p.why]||OjiShop.reason(p.why)
  if(err){setNote(err);OjiUIFeedback.cue('uiReject');return}
  OjiRoomPlay.changed();finish();OjiUIFeedback.cue('uiSuccess');if(p.evicted>=0)roomSwapNotice(p.evicted);else toast(registered?registered+'を登録しました。':'もようがえを保存しました。')
 }
 function draw(){
  if(!ready())return
  const turning=orbitFrame(),flashing=edit.reject&&performance.now()<edit.reject.until
  if(edit.reject&&!flashing){edit.reject=null;mark()}
  if(!turning&&!flashing&&edit.painted===edit.revision)return
  const box=cv.getBoundingClientRect(),head=ui.querySelector?.('.ojiRoomHeader')?.getBoundingClientRect(),sheet=ui.querySelector?.('.ojiRoomSheet')?.getBoundingClientRect()
  const z=OjiDesk.scale(),y0=head&&box.height>0?Math.round((head.bottom-box.top+10*z)*H/box.height):H*.11
  const side=OjiDesk.large()&&sheet?.left>=box.right-2*z&&!edit.full
  const y1=side?H-18:sheet&&box.height>0?Math.round((sheet.top-box.top-9*z)*H/box.height):H*.66
  if(sheet&&head&&box.height>0){
   const bot=side?0:Math.max(0,(box.bottom??box.top+box.height)-sheet.top)
   const field=ui.querySelector?.('.ojiEditField'),camera=ui.querySelector?.('.ojiRoomCamera')
   field?.style?.setProperty?.('--oji-room-edit-top',Math.max(0,(head.bottom-box.top)/z+4)+'px')
   field?.style?.setProperty?.('--oji-room-edit-bottom',(bot/z)+'px')
   camera?.style?.setProperty?.('--oji-view-dock',(bot/z)+'px')
  }
  const d=edit.resizeOffer?{...edit.draft,size:edit.resizeOffer.target}:edit.draft,preview={room:d,statues:edit.p[S.NS].statues,aligned:!!TankWorld.aligned?.(d,edit.index),zoomed:edit.full&&!edit.confirm,viewBand:{top:y0,bottom:y1},revision:edit.revision}
  ringScene.vivarium(emptyPeople,null,id,edit.view,null,preview)
  function path(coords,fill,stroke,width){
   c.save();c.beginPath()
   coords.forEach(([x,z],i)=>{const p=ringScene.tankScreen(x,.084,z);if(i)c.lineTo(...p);else c.moveTo(...p)})
   if(coords.length===4)c.closePath()
   if(fill){c.fillStyle=fill;c.fill()}c.strokeStyle=stroke;c.lineWidth=width;c.stroke();c.restore()
  }
  if(!preview.zoomed){
   const scale=OjiRoomSize.get(d).scale,X=S.GRID*8.6*scale,Z=S.GRID*9.2*scale,hx=Math.floor(X/S.GRID),hz=Math.floor(Z/S.GRID)
   for(let j=-hx;j<=hx;j++){const x=j*S.GRID;path([[x,-Z],[x,Z]],null,'#deedcf35',.52)}
   for(let j=-hz;j<=hz;j++){const z=j*S.GRID;path([[-X,z],[X,z]],null,'#deedcf35',.52)}
   path([[-X,-Z],[X,-Z],[X,Z],[-X,Z]],null,'#d8efafe8',1.1)
  }
  const p=edit.ghost||selected(),q=p&&S.dimension(p,spec)
  if(q&&(!preview.zoomed||edit.drag)){const {x,z,hx,hz}=q,bad=!!edit.ghostWhy,up=!!edit.drag?.lifted,pad=up?.05:0
   path([[x-hx-pad,z-hz-pad],[x+hx+pad,z-hz-pad],[x+hx+pad,z+hz+pad],[x-hx-pad,z+hz+pad]],bad?'#d04c3852':up?'#f6ffcf6b':'#def69a57',bad?'#ff8e78':up?'#ffffff':'#e6ff9a',up?2.6:1.8)
  }
  const r=flashing&&S.dimension(edit.reject.p,spec)
  if(r){
   // Red frame with a short shake where the piece could not go.
   const left=(edit.reject.until-performance.now())/620,k=Math.sin(left*Math.PI*9)*.07*left,{x,z,hx,hz}=r
   path([[x-hx+k,z-hz],[x+hx+k,z-hz],[x+hx+k,z+hz],[x-hx+k,z+hz]],'#e0402f'+Math.round(40+70*left).toString(16).padStart(2,'0'),'#ff5a44',2.6)
  }
  edit.painted=edit.revision
 }
 function coords(e){
  if(!ready())return null
  const p=xy(e),a=ringScene.tankScreen(0,.084,0),b=ringScene.tankScreen(1,.084,0),d=ringScene.tankScreen(0,.084,1)
  const ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-a[0],vy=d[1]-a[1],f=ux*vy-uy*vx
  if(!Number.isFinite(p[0])||Math.abs(f)<.001)return null
  const u=p[0]-a[0],v=p[1]-a[1]
  return [(u*vy-v*vx)/f,(v*ux-u*uy)/f]
 }
 // v82: press a furniture piece and hold to lift and move it; a short tap turns it 90°. Dragging straight away still moves it as before.
 // A spot or turn that does not fit flashes the piece's frame red, shakes it and plays the reject sound; the piece stays where it was.
 const HOLD=320,SLOP=7
 function reject(next,why){
  edit.reject={p:next,until:performance.now()+620};edit.ghost=null;edit.ghostWhy=''
  setNote(reasons[why]||reasons.asset);OjiUIFeedback.cue('uiReject');mark()
 }
 function lift(){
  const d=edit?.drag;if(!ready()||!d||d.lifted)return
  d.lifted=true;clearTimeout(d.timer);edit.reject=null
  const sel=selected();if(sel)ghost({...sel})
  setNote((typeof OjiDesk!=='undefined'&&OjiDesk.large())?'持ち上げました。動かして、ボタンをはなすと置きます。':'持ち上げました。動かして指をはなすと置きます。');OjiUIFeedback.cue('uiForward');navigator.vibrate?.(12)
 }
 function down(e){
  if(!ready()||OjiChrome.paused()||edit.resizeOffer||edit.tab==='size'||e.button!==0||edit.confirm||e.isPrimary===false)return
  const p=coords(e);if(!p)return
  const near=edit.draft.props.find(o=>{const q=S.dimension(o,spec);return q&&Math.abs(p[0]-q.x)<q.hx+.12&&Math.abs(p[1]-q.z)<q.hz+.12})
  const sel=near;if(!sel)return
  rotateCancel()
  edit.selection=S.propKey(sel);edit.reject=null
  edit.drag={id:e.pointerId,dx:p[0]-sel.x*S.GRID,dz:p[1]-sel.z*S.GRID,sx:e.clientX,sy:e.clientY,lifted:false,moved:false}
  edit.drag.timer=setTimeout(lift,HOLD)
  e.currentTarget?.setPointerCapture?.(e.pointerId);edit.ghostWhy='';mark()
 }
 function move(e){
  const d=edit?.drag
  if(!ready()||d?.id!==e.pointerId)return
  if(!d.lifted&&!d.moved){
   if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<SLOP)return
   d.moved=true;clearTimeout(d.timer)
  }
  const p=coords(e),sel=selected()
  if(!p||!sel)return
  ghost({...sel,x:Math.round((p[0]-d.dx)/S.GRID),z:Math.round((p[1]-d.dz)/S.GRID)})
 }
 function up(e){
  const d=edit?.drag
  if(!ready()||d?.id!==e.pointerId)return
  clearTimeout(d.timer);edit.drag=null
  const sel=selected()
  if(!d.lifted&&!d.moved){
   // Short tap: turn the piece clockwise by 90°.
   edit.ghost=null;edit.ghostWhy=''
   if(sel){const next={...sel,turn:(sel.turn+1)%4},why=S.fits(next,edit.draft.props.filter(q=>q!==sel),spec,edit.draft)
    if(why)reject(next,why);else{edit.draft.props[edit.draft.props.indexOf(sel)]=next;OjiUIFeedback.cue('uiSelect');edit.note='回しました。長押しで持ち上げると動かせます。'}}
   show();return
  }
  const g=edit.ghost
  if(g&&sel&&(g.x!==sel.x||g.z!==sel.z)){
   const why=S.fits(g,edit.draft.props.filter(q=>q!==sel),spec,edit.draft)
   if(why)reject(g,why);else{place(g);OjiUIFeedback.cue('uiFold')}
  }else if(d.lifted)setNote('')
  edit.ghost=null;edit.ghostWhy='';show()
 }
 function cancelDrag(){if(ready()){clearTimeout(edit.drag?.timer);edit.drag=edit.ghost=null;edit.ghostWhy='';mark()}}
 function resized(){if(ready())mark()}
 globalThis.addEventListener?.('blur',()=>rotateCancel())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)rotateCancel()})
 document.addEventListener('keydown',e=>{if(ready()&&!OjiChrome.paused()&&e.key==='Escape'){e.preventDefault?.();if(edit.resizeOffer)sizeCancel();else if(edit.confirm)cancel();else if(edit.full)cameraZoom();else back()}})
 return Object.freeze({debugSelected:()=>ready()&&selected()?{...selected()}:null,open,previewItem,useItem,focusPurchased,homeRisk,exitToHome,holdCare,exitFromCare,purchaseRefresh,exitFacility,resumeTankShop,tab,filter,browse,cameraZoom,cameraStep,rotateStart,rotateEnd,rotateCancel,page,name,floor,peopleAuto,person,choose,sizePick,sizeCancel,sizeApply,furniture,nudge,turn,store,reset,cancel,discard,back,shop,shopFurniture,save,draw,down,move,up,cancelDrag,resized,spec})
})()
