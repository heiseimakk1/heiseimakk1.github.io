// One receipt is committed together with the new players. Rendering never rolls or charges.
const scoutTenCost=180
const scoutRosterCap=100
const scoutVacancy=()=>Math.max(0,scoutRosterCap-bag.length)
function scoutRosterCount(){
 return scoutCountLabel.format(bag.length)+' / '+scoutRosterCap+'人'
}
// Until 50-pack pricing is chosen, use the same cost as five paid ten-packs.
const recruitment={single:20,ten:scoutTenCost,fifty:scoutTenCost*5,win:50,lose:20,seconds:1.96}
const scoutCost=count=>count===1?recruitment.single:count===10?recruitment.ten:count===50?recruitment.fifty:null
// Per-player percentages, shared by the generator and the visible offer table.
const scoutRankRates=Object.freeze([49,30,15,5,1])
function scoutRank(q){
 let up=0
 for(let i=scoutRankRates.length-1;i>0;i--){
  up+=scoutRankRates[i]
  if(q<up/100)return i
 }
 return 0
}
const gradeGlow=boardRanks.map(r=>r.key)
let entranceCue=0
const ordinal=n=>String(n).padStart(2,'0')
const scoutCountLabel=new Intl.NumberFormat('ja-JP')
// A valid unclaimed save is empty. The free offer never writes, spends or
// generates a team before the player finishes the swipe or chooses the button.
function intro(){
 if(noSave || data.pending&&!pendingReceipt()){
  start('show',foot(panel('<h2>セーブを読み込めません</h2><p>保存データは変更していません。ブラウザの保存設定を確認して、もう一度お試しください。</p>'+btn('再読み込み','location.reload()','big'))))
  boardBackdrop()
  return
 }
 if(pendingReceipt())return resumeRecruitment()
 if(bag.length)return home()
 SLpack.starter()
}
// Currency stays distinct from the number of recruits, in both copy and layout.
function scoutCoin(count){
 const icon='<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="8.3"/><path d="M12.4 7.2a3.2 3.2 0 1 0 0 5.6"/></svg>'
 return '<span class="scoutCoin">'+icon+'<span class="scoutAmount">'+scoutCountLabel.format(count)+'</span> <span class="scoutDenom">コイン</span></span>'
}
function scout(){
 if(!bag.length)return title()
 if(data.pending)return resumeRecruitment()
 const space=scoutVacancy(),choice=count=>{
  const cost=scoutCost(count),enough=data.coins>=cost,canRecruit=!noSave&&count<=space
  const shortage=Math.max(0,bag.length+count-scoutRosterCap)
  const caption=count===1?'1人が加入':count+'人全員が加入'
  const benefit=count*recruitment.single-cost
  const detail=!canRecruit?(noSave?'セーブを確認':'空きがあと'+scoutCountLabel.format(shortage)+'人分必要'):
   enough?(benefit>0?scoutCountLabel.format(benefit)+'コインお得':''):'あと '+scoutCountLabel.format(cost-data.coins)+' コイン'
  return '<button type="button" '+(canRecruit&&enough?'onclick="drawBatch('+count+')"':'disabled')+' class="offer scoutOffer'+(count>1?' groupOffer':'')+
   (count===50?' scoutBulk':'')+'">'+
   '<span class="scoutDrawName">'+(count===1?'単発':count+'連')+'</span>'+
   '<span class="scoutDrawCount">'+caption+'</span>'+scoutCoin(cost)+
   (detail?'<small class="scoutOfferDetail">'+detail+'</small>':'<small class="scoutOfferDetail" aria-hidden="true"></small>')+'</button>'
 }
 const offers='<div class="rates scoutOffers" role="group" aria-label="引く回数と価格">'+[1,10,50].map(choice).join('')+'</div>'
 const rates='<div class="boardRates" aria-label="1人ごとの提供割合">'+scoutRankRates.map((rate,i)=>'<div>'+boardTier(i)+'<span>'+rate+'%</span></div>').join('')+'</div>'
 const hero='<div class="scoutHero" role="img" aria-label="中央のカードパックを、左右のおじさんが両手で支える"></div>'
 const capacity='<div class="scoutCapacity'+(space?'':' scoutFull')+'"><span>所属 <b>'+scoutRosterCount()+'</b></span>'+
  '<small>'+(space?'空き '+space+'人':bag.length>scoutRosterCap?'上限を超えています':'上限に達しました')+'</small></div>'
 const hint=space>=50?'':'<p class="scoutCapacityHint">'+(space?'空き枠が足りないときは、':'今いるおじはそのまま。')+
  '下の「おじさんを売る」から空きを作れます。</p>'
 const ticketView=ojiGiftView(),ticket=ticketView?.ten>0?
  '<button type="button" class="ojiScoutGiftTicket" '+(space>=10&&!noSave?'onclick="drawBatch(10,0,\'gift-ten\')"':'disabled')+'><b>10連チケットを使う</b><span>'+(space>=10?'チケット '+ticketView.ten+'枚':'空きがあと'+(10-space)+'人必要')+'</span></button>':''
 const wallet='<section class="ticketPanel" aria-label="ガチャの内容">'+
  capacity+ticket+offers+hint+rates+'</section>'
 start('scout','<section class="ojiV53Market ojiV53MarketScout">'+OjiShop.marketHead('scout',bag.length&&!data.pending&&!noSave?btn('戻る','home()','ojiShopBack'):'',data.coins)/* v90: a back route on the gacha tab too */+'<div class="foot scoutSheet">'+hero+wallet+
  SLsell.action()+'</div></section>')
}
const OJI_GIFT_POLICY=Object.freeze({daily:100,monthly:1000,legacyFirst:true})
function ojiGiftView(){return OjiGifts.peek(data,Date.now(),OJI_GIFT_POLICY)}
function claimOjiGift(which){
 if(noSave)return {ok:false,reason:'route'}
 const r=OjiGifts.claim(data,which,Date.now(),OJI_GIFT_POLICY)
 if(!r.ok)return r
 if(!commit(r.next))return {ok:false,reason:'save-conflict'}
 data=r.next;bag=data.bag
 return {ok:true,amount:r.amount}
}
function drawBatch(count,starterDir=0,offer='coins'){
 const free=bag.length===0,price=scoutCost(count)
 if(price===null||noSave||data.pending||!['coins','gift-ten'].includes(offer))return
 const ticket=offer==='gift-ten'
 if(ticket&&(free||count!==10||starterDir!==0||mode!=='scout'))return
 if(free?(count!==10||!SLpack.starting()||![1,-1].includes(starterDir)):(mode!=='scout'||starterDir!==0))return
 if(bag.length+count>scoutRosterCap)return toast('空き枠があと'+scoutCountLabel.format(bag.length+count-scoutRosterCap)+'人分必要です。「おじさんを売る」から枠を空けてください。')
 let request=data
 if(ticket){
  const ticketState=OjiGifts.consumeTen(data)
  if(!ticketState.ok)return toast('10連チケットを確認できませんでした。')
  request=ticketState.next
 }
 const cost=free||ticket?0:price
 if(data.coins<cost)return toast('あと '+scoutCountLabel.format(cost-data.coins)+' コイン。対戦でコインを獲得！')
 const newcomers=[],names=new Set()
 let picks=[],faces=[]
 for(let i=0;i<count;i++){
  // 50 rolls use five of the existing ten-player appearance groups, not
  // new rarity rates or separate payments. All 50 enter one receipt.
  if(count>1&&i%10===0){
   picks=[[0,1],[1,2],[2,2],[3,0],[4,1],[5,3],[],[],[],[]]
   faces=[0,1,2,3,4,5,6,7,-1,-1]
  }
  const args=count>1?picks.splice(r(picks.length),1)[0]:[]
  let a=gen(args[0],args[1],scoutRank)
  for(let tries=0;tries<20&&names.has(a.name);tries++)a=gen(args[0],args[1],scoutRank)
  if(count>1){
   // The first eight face families each have a seat, shuffled independently of rarity.
   const f=faces.splice(r(faces.length),1)[0]
   if(f>=4)distinctFace(a,f)
   else if(f>=0){
    delete a.identity
    a.wh=f===2?1:0;a.hair=pick([[0,2],[1,4,6],[3,7],[5,8]][f])
   }
  }
  if(typeof SLkit!=='undefined')SLkit.attach(a) // new recruit only; sealed receipts are never rerolled.
  names.add(a.name);newcomers.push(a)
 }
 const batch={first:bag.length,count,screen:count===50?'roster':'film'}
 // A new starter's first action is the cut, so the receipt and its opened
 // cursor belong in the SAME transaction. Old unopened receipts still resume.
 if(free){batch.opened=true;batch.cursor=0;batch.starterLesson=1}
 if(!free)globalThis.packPrevEntrant=id // v102: the 戦闘用 oji before this pack (kept unless the player picks a new one)
 const staged={...request,lastTen:count>1?batch.first:data.lastTen,bag:bag.concat(newcomers),coins:data.coins-cost,id:batch.first,pending:batch}
 let next=OjiShop.stampRecruits(free?OjiGifts.stageStarter(data,staged):staged,batch.first)
 if(free&&(!lastSave||OjiSaveData.isFreshReset(data)))next=OjiShopStore.newRooms(next)
 if(!commit(next))return
 data=next;bag=data.bag;id=batch.first;page=ten=id
 if(free)SLpack.open(starterDir);else{OjiUIFeedback.cue('uiConfirm');showOne()}
}
function pendingReceipt(){
 const p=data.pending
 return p&&Number.isInteger(p.first)&&p.first>=0&&scoutCost(p.count)!==null&&p.first+p.count===bag.length
}
function resumeRecruitment(){
 if(!pendingReceipt())return intro()
 ten=page=data.pending.first
 if(data.pending.screen==='roster'){id=clamp(id,ten,bag.length-1);return roster(true)}
 // Resume the same saved batch, never a second free spin or a second payment.
 id=ten;showOne()
}
function newSelection(destination){
 let changed=-1
 if(data.pending){
  const p=data.pending,next={...data,id};delete next.pending
  // The room still renders at most ten. If picking someone from a 50-pack,
  // use the appropriate ten-player group while retaining all fifty in storage.
  if(p.count===50&&id>=p.first&&id<p.first+p.count)next.lastTen=p.first+Math.floor((id-p.first)/10)*10
  const selected=OjiShopStore.selectEntrant(next,id,data.id)
  if(!selected.ok){toast(OjiShop.reason(selected.why));return}
  if(!commit(selected.next))return
  data=selected.next;bag=data.bag;SLpack.leave();changed=selected.evicted
 }
 if(destination==='home')home()
 else if(destination==='stats')profile()
 else if(destination==='scout')scout()
 else SLleague.menu()
 if(changed>=0)roomSwapNotice(changed)
}
function nextOne(){SLpack.act('next')}
function finishReveal(){SLpack.finish()}
function showOne(){SLpack.open()}
function parade(){SLpack.frame()}
function smoothFirm(a,b,x){const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)}
// View-only ordering: player IDs are the original bag indices, never page row numbers.
const rosterSortKey='ojisanRosterSortV1'
const rosterSorts=[['arrival','入手順'],['favorite','お気に入り順'],['room','観賞用のみ'],['rarity','レア度順'],['level','レベル順'],['shoulder','肩力順'],['legs','脚力順'],['core','体幹順']]
function savedRosterSort(){
 try{const value=localStorage.getItem(rosterSortKey);if(rosterSorts.some(([key])=>key===value))return value}catch{}
 return 'arrival'
}
let rosterSort=savedRosterSort(),rosterCardReturn=null
// v102: the oji shown at the top of おじ名簿 (and in おじ詳細 / 訓練) is separate from the 戦闘用 oji (id).
let rosterView=null
function rosterViewed(){return Number.isInteger(rosterView)&&bag[rosterView]?rosterView:id}
const rosterFavoriteTokens=new WeakMap()
let nextRosterFavoriteToken=1
const isRosterFavorite=o=>o?.ojiFavoriteV1===true
function rosterActorKey(o){
 const stable=o.shopPersonId
 if(typeof stable==='string'&&/^p\.[a-z0-9]{1,10}$/.test(stable))return stable
 // A pre-ID save can still toggle the exact in-memory actor object. The
 // actual flag lives on that actor's saved record, never an array slot.
 if(!rosterFavoriteTokens.has(o))rosterFavoriteTokens.set(o,'legacy.'+nextRosterFavoriteToken++)
 return rosterFavoriteTokens.get(o)
}
function boardRosterStar(_n,o){
 const set=isRosterFavorite(o),key=rosterActorKey(o),blocked=!!(data.pending||noSave)
 return '<button type="button" class="boardRosterStar" data-roster-favorite="'+key+'" aria-pressed="'+set+'" aria-label="お気に入り：'+escapeFighter(o.name)+'" title="'+(set?'お気に入りから外す':'お気に入りに追加')+'" '+(blocked?'disabled ':'')+
  'onclick="toggleRosterFavorite(this,event)" onkeydown="if(event.repeat)event.preventDefault()"><svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" focusable="false"><path d="m12 2.6 2.78 5.92 6.46.82-4.73 4.43 1.22 6.42L12 17.06l-5.73 3.13 1.22-6.42-4.73-4.43 6.46-.82L12 2.6Z"/></svg></button>'
}
function toggleRosterFavorite(trigger,event){
 event?.stopPropagation?.()
 const list=ui.querySelector('.rosterDeck .boardRosterScroll')
 if(mode!=='list'||!list||data.pending||noSave||OjiChrome.paused()||!list.contains(trigger))return false
 const key=trigger?.dataset?.rosterFavorite
 if(!key)return false
 const i=bag.findIndex(o=>rosterActorKey(o)===key)
 if(i<0)return false
 const old=bag[i],copy={...old},selected=!isRosterFavorite(old)
 if(selected)copy.ojiFavoriteV1=true;else delete copy.ojiFavoriteV1
 if(rosterFavoriteTokens.has(old))rosterFavoriteTokens.set(copy,key)
 const next=bag.slice();next[i]=copy
 const err=OjiShop.persist({ok:true,next:{...data,bag:next}})
 if(err){toast(err);OjiUIFeedback.cue('uiReject');return false}
 if(rosterSort==='favorite'){
  const top=list.scrollTop,wasPage=page,order=rosterOrder(),at=order.indexOf(i)
  page=at-at%10
  list.innerHTML=boardRosterRows(order,page)
  const counter=ui.querySelector('[data-roster-page]')
  if(counter)counter.textContent=(page/10+1)+' / '+Math.ceil(order.length/10)
  list.scrollTop=page===wasPage?top:0
  const target=list.querySelector('[data-roster-favorite="'+key+'"]')
  target?.focus?.({preventScroll:true})
  if(target){
   const view=OjiDesk.logicalRect(list),r=OjiDesk.logicalRect(target)
   if(view&&r){if(r.bottom>view.bottom)list.scrollTop+=r.bottom-view.bottom;else if(r.top<view.top)list.scrollTop+=r.top-view.top}
  }
 }else{
  trigger.setAttribute('aria-pressed',String(selected))
  trigger.title=selected?'お気に入りから外す':'お気に入りに追加'
 }
 OjiUIFeedback.cue('uiSelect');return true
}
function rosterOrder(){
 const order=bag.map((_,i)=>i)
 if(rosterSort==='arrival')return order
 if(rosterSort==='favorite')return order.sort((a,b)=>Number(isRosterFavorite(bag[b]))-Number(isRosterFavorite(bag[a]))||a-b)
 if(rosterSort==='room'){const r=boardRoomRosterState();return r?order.filter(i=>i===id||r.people.has(r.players[i]?.shopPersonId)):order}
 const ix=['shoulder','legs','core'].indexOf(rosterSort)
 const metric=bag.map(o=>rosterSort==='level'?shownLevel(o):ix<0?(o.rank||0):abilities(o)[ix])
 return order.sort((a,b)=>metric[b]-metric[a]||a-b)
}
function boardRoomRosterState(){
 const S=OjiShopStore,p=S.prepare(data)
 if(!p.ok)return null
 const view=p.next,room=S.current(view)
 const logical=S.roomView(view,id)
 return {people:new Set(logical.indices.map(i=>view.bag[i]?.shopPersonId)),players:view.bag,cap:OjiRoomSize.get(room).cap,locked:!!(data.pending||noSave)}
}
function boardRoomRosterToggle(index){
 if(mode!=='list'||data.pending||noSave||OjiChrome.paused())return false
 const panel=ui.querySelector('.boardRosterScroll'),source=panel?.querySelector('[data-room-resident="'+index+'"]')
 const old=panel?.scrollTop??0,focus=document.activeElement===source
 const p=OjiShopStore.toggleRoomPerson(data,index,id)
 if(!p.ok){
  if(p.why==='occupancy'){
   toast('この部屋は'+OjiRoomSize.get(OjiRoomPlay.openRoom(data)).cap+'人までです。先に住人を外してください。')
  }else toast(p.why==='entrantResident'?'戦闘用のおじは部屋から外せません。':OjiShop.reason(p.why))
  OjiUIFeedback.cue('uiReject');return false
 }
 const error=OjiShop.persist(p)
 if(error){toast(error);OjiUIFeedback.cue('uiReject');return false}
 const room=boardRoomRosterState()
 if(panel){panel.innerHTML=boardRosterRows(rosterOrder(),page,room);panel.scrollTop=old
  if(focus)panel.querySelector('[data-room-resident="'+index+'"]')?.focus({preventScroll:true})
 }
 const badge=ui.querySelector('[data-room-roster-count]')
 if(badge&&room)badge.textContent=room.people.size+' / '+room.cap+'人'
 const top=ui.querySelector('.rosterAvatarBadge')
 if(top&&room){top.dataset.state=rosterState(rosterViewed(),room);top.textContent=rosterStateLabel(rosterViewed(),room)}
 if(p.evicted>=0)roomSwapNotice(p.evicted)
 OjiUIFeedback.cue('uiSelect');return true
}
function boardRosterRows(order,at,room=boardRoomRosterState()){
 return order.slice(at,at+10).map(n=>{
  const player=bag[n],selected=rosterViewed()===n,entrant=id===n
  const label='<span class="boardRowName">'+tier(player)+'<span>'+escapeFighter(player.name)+'</span>'+(ready(player)?'<span class="rosterReady" title="訓練可" aria-label="訓練可">↑</span>':'')+'</span>'+OjiXP.tag(player)
  const fight=btn(label,'rosterPick('+n+')',selected?'on boardRosterRow':'boardRosterRow').replace('<button ','<button data-oji-fighter-select aria-pressed="'+selected+'" title="'+(selected?'もう一度押すと詳しく見られます':'上に表示')+'" ')
  const star=boardRosterStar(n,player)
  if(!room||room.locked)return '<div class="boardRosterEntry has-roster-star" data-chosen="'+selected+'">'+fight+star+'</div>'
  const inside=room.people.has(room.players[n]?.shopPersonId),safe=escapeFighter(player.name)
  const mark=entrant?
   '<span class="boardRoomResident boardRoomEntrant" title="戦闘用のおじは、自動で部屋に入ります" aria-label="戦闘用（自動で部屋にいます）">戦闘用</span>':
   '<button type="button" class="boardRoomResident" data-room-resident="'+n+'" aria-label="おじリウムの住人：'+safe+'" title="'+(inside?'待機中にする':'観賞用にする')+'" aria-pressed="'+inside+'" onclick="boardRoomRosterToggle('+n+')">'+(inside?'観賞用':'待機中')+'</button>'
  return '<div class="boardRosterEntry has-roster-star" data-chosen="'+selected+'" data-entrant="'+entrant+'" data-room="'+inside+'">'+fight+star+mark+'</div>'
 }).join('')
}
function rosterFromSelection(){
 rosterCardReturn=null
 const at=rosterSort==='favorite'?0:Math.max(0,rosterOrder().indexOf(rosterViewed()))
 page=at-at%10
 roster()
}
function changeRosterSort(value){
 if(value===rosterSort||!rosterSorts.some(([k])=>k===value))return
 const deck=ui.querySelector('.rosterDeck'),list=deck?.querySelector('.boardRosterScroll')
 if(mode!=='list'||!list)return
 rosterSort=value
 try{localStorage.setItem(rosterSortKey,rosterSort)}catch{}
 const order=rosterOrder(),at=rosterSort==='favorite'?0:Math.max(0,order.indexOf(rosterViewed()))
 page=at-at%10
 // iOS may still be dismissing the native picker during its change event.
 // Refresh the rows and page counter, never destroy or focus its select.
 list.innerHTML=boardRosterRows(order,page)
 const counter=deck.querySelector('[data-roster-page]')
 if(counter)counter.textContent=(page/10+1)+' / '+Math.ceil(order.length/10)
 list.scrollTop=0
 const chosen=list.querySelector('[data-oji-fighter-select][aria-pressed="true"]')
 if(chosen){const l=OjiDesk.logicalRect(list),r=OjiDesk.logicalRect(chosen);if(r.bottom>l.bottom)list.scrollTop+=r.bottom-l.bottom;else if(r.top<l.top)list.scrollTop+=r.top-l.top}
}

// Roster copy only. Full move descriptions and rules remain in profile and battle help.
const rosterUltraBrief=[
 '長い距離を直進。避けられると大きな隙。',
 '構え中に肩を受けた時だけ、強く返す。',
 '約5秒、体幹の自然回復が速くなる。',
 '大きく横へ。肩をかわすと切り返しやすい。',
 '約3秒押されにくいが、歩きは遅くなる。',
 '約1.5秒以内に自分で押す次の肩を強化。'
]
const rosterPassiveBrief=[
 'このおじに固有の常時スキルはなし。',
 '常に怒り状態。肩は強いが、かわされると体幹を失い場外に出やすい。',
 '肩をかわした直後は、差し返せる時間が伸び、次の肩が早い。'
]
function roster(fresh=false){
 fresh=!!(fresh&&pendingReceipt())
 if(fresh&&data.pending.screen==='roster')return SLpack.receipt()
 const order=rosterOrder(),pages=Math.ceil(order.length/10)
 page=clamp(Math.floor(page/10)*10,0,Math.max(0,(pages-1)*10))
 if(!me()){id=order[0]??0;if(!me())return title()}
 const v=rosterViewed(),o=bag[v],desc='おじ名簿',nums=abilities(o),uid=ultimateOf(o),pid=specialtyOf(o),u=ultimates[uid],p=specialties[pid]
 const room=boardRoomRosterState(),grid=boardRosterRows(order,page,room)
 const sort='<label class="rosterSort"><span>並び順</span><select aria-label="並び順" onchange="changeRosterSort(this.value)">'+rosterSorts.map(([k,n])=>'<option value="'+k+'"'+(k===rosterSort?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'
 const paging=pages>1?'<div class="folio">'+btn('‹ 前','page-=10;roster()')+'<span data-roster-page aria-live="polite">'+(page/10+1)+' / '+pages+'</span>'+btn('次 ›','page+=10;roster()')+'</div>':''
 const measure='<span class="rosterMeasurements"><span><b>'+o.cm+'</b> cm</span><span><b>'+o.kg+'</b> kg</span>'+boardGrowthLabel(o)+'</span>'
 const bio='<div class="rosterBio"><span class="rosterJob">'+escapeFighter(o.job)+'</span>'+measure+'</div>'
 const openCard=typeof SLpack.viewOwned==='function'
  ?btn(roomMenuIcon('cards')+'<span>おじカード</span>','boardRosterViewCard('+v+')','rosterCardLink')
  :''
 const brief='<dl class="rosterStats rosterStatsBrief">'+stats.map((label,i)=>'<div data-board-stat="'+i+'"><dt>'+label+'</dt><dd>'+nums[i]+'</dd></div>').join('')+'</dl>'
 const skill=(kind,icon,name,desc)=>'<div class="rosterMiniSkill"><span class="rosterMiniSkillIcon" aria-hidden="true">'+icon+'</span><div><div class="rosterMiniSkillName"><small>'+kind+'</small><b>'+name+'</b></div><p>'+desc+'</p></div></div>'
 const skills='<section class="rosterInlineSkills" aria-label="ウルト・常時スキル">'+
 skill('ウルト',ultraIcon(uid),u.name,rosterUltraBrief[uid]||u.hint)+
 skill('常時スキル',passiveIcon(),p.name,rosterPassiveBrief[pid]||p.hint)+'</section>'
 const identity='<div class="rosterIdentity rosterFigureIdentity"><div class="rosterNameRow"><h2>'+boardNamed(o)+OjiXP.tag(o,'rosterInlineLevel')+'</h2>'+tier(o)+'</div>'+bio+brief+skills+'</div>'
 const figure='<button type="button" class="boardRosterPortrait rosterAvatarButton" aria-label="'+escapeFighter(o.name)+'の全身を見る" onclick="sound(1);RosterFigure.open('+v+')"><span class="rosterAvatarBadge" data-state="'+rosterState(v,room)+'">'+rosterStateLabel(v,room)+'</span><span class="rosterAvatarZoom" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/></svg></span></button>'
 const summary='<section class="boardRosterSummary rosterHasFigure rosterScoutingSummary" aria-label="表示中のおじ"><div class="rosterAvatarColumn">'+figure+(v===id?'<button type="button" class="rosterBattleSet" disabled aria-pressed="true">戦闘用に設定中</button>':btn('戦闘用にする','rosterMakeEntrant()','rosterBattleSet'))+openCard+'</div>'+identity+'</section>'
 const residence=room&&!room.locked?'<div class="boardRoomRosterBar"><b>戦闘用のおじは、自動で部屋に入ります</b><span class="boardRoomRosterHead"><span data-room-roster-count role="status">'+room.people.size+' / '+room.cap+'人</span><b class="boardRoomColumnHead">部屋</b></span></div>':''
 const table='<div class="panel rosterListPanel"><div class="boardRosterTable"><div class="rosterRail"><b>所属おじ <small class="rosterCapacity">'+scoutRosterCount()+'</small></b>'+sort+'</div>'+residence+'<div class="boardRosterScroll" aria-label="所属おじ">'+grid+'</div></div>'+paging+'</div>'
 start('list',topbar(desc,'')+'<div class="foot rosterDeck">'+summary+table+
 row(btn('おじリウムへ',"rosterHome()")+btn('このおじで対戦へ ›',"rosterFight()",'big'))+'</div>')
}
function boardCaptureRoster(launcher){
 const list=ui.querySelector('.rosterDeck .boardRosterScroll'),link=ui.querySelector(launcher)
 rosterCardReturn={page,sort:rosterSort,scroll:list?.scrollTop??0,focus:!!link?.matches(':focus-visible'),launcher}
}
function boardRosterViewCard(n){
 if(mode!=='list'||pendingReceipt()||!Number.isInteger(n)||!bag[n]||typeof SLpack.viewOwned!=='function')return
 boardCaptureRoster('.rosterCardLink')
 // Viewer receives the original stable bag index and never becomes the active participant.
 if(SLpack.viewOwned(n)===false)rosterCardReturn=null
}
function boardResumeRoster(){
 const saved=rosterCardReturn;rosterCardReturn=null
 if(saved){page=saved.page;rosterSort=saved.sort}
 roster()
 if(!saved)return
 const list=ui.querySelector('.rosterDeck .boardRosterScroll')
 if(list)list.scrollTop=saved.scroll
 if(saved.focus)ui.querySelector(saved.launcher)?.focus({preventScroll:true})
}
function roomSwapNotice(n){
 const p=bag[n];if(p)toast('部屋が満員なので、戦闘用のおじを入れるため<br>「'+escapeFighter(p.name)+'」を部屋から外しました。')
}
function rosterState(n,room=boardRoomRosterState()){
 if(n===id)return 'battle'
 return room&&room.people.has(room.players[n]?.shopPersonId)?'room':'wait'
}
function rosterStateLabel(n,room){return {battle:'戦闘用',room:'観賞用',wait:'待機中'}[rosterState(n,room)]}
// v102: a row tap shows that oji at the top; tapping the shown oji again opens おじ詳細.
function rosterPick(n){
 if(mode!=='list'||OjiChrome.paused()||!Number.isInteger(n)||!bag[n])return false
 if(rosterViewed()===n){OjiUIFeedback.cue?.('uiForward');profile();return true}
 rosterView=n
 const old=ui.querySelector('.rosterDeck .boardRosterScroll'),scrolled=old?.scrollTop??0
 roster()
 const next=ui.querySelector('.rosterDeck .boardRosterScroll')
 if(next){next.scrollTop=scrolled;next.querySelector('[data-oji-fighter-select][aria-pressed="true"]')?.focus({preventScroll:true})}
 OjiUIFeedback.cue?.('uiSelect');return true
}
function rosterMakeEntrant(){
 const v=rosterViewed()
 if(v===id)return true
 if(!choose(v))return false
 sound('trainSet',.7);return true
}
function rosterHome(){rosterView=null;home()}
function rosterFight(){
 const v=rosterViewed()
 if(v!==id&&!data.pending&&!choose(v))return
 rosterView=null;newSelection('fight')
}
function choose(n){
 if(mode!=='list'||noSave||data.pending||OjiChrome.paused()||!Number.isInteger(n)||!bag[n])return false
 const selected=OjiShopStore.selectEntrant(data,n,id)
 if(!selected.ok){toast(OjiShop.reason(selected.why));return false}
 if(!commit(selected.next))return false
 data=selected.next;bag=data.bag;id=n
 const old=ui.querySelector('.rosterDeck .boardRosterScroll'),scrolled=old?.scrollTop??0
 const refocus=old?.contains(document.activeElement)
 roster()
 if(selected.evicted>=0)roomSwapNotice(selected.evicted)
 const next=ui.querySelector('.rosterDeck .boardRosterScroll')
 if(next){next.scrollTop=scrolled;if(refocus)next.querySelector('[data-oji-fighter-select][aria-pressed="true"]')?.focus({preventScroll:true})}
 return true
}
// A read-only character view: only the camera-facing angle changes.
const RosterFigure=(()=>{
 let state=null
 const live=()=>mode==='roster-figure'&&!!state
 function open(i){
  if(mode!=='list'||pendingReceipt()||!Number.isInteger(i)||!bag[i])return
  const o=bag[i],focus=!!ui.querySelector('.rosterAvatarButton')?.matches(':focus-visible')
  boardCaptureRoster('.rosterAvatarButton')
  state={i,angle:0,hold:null}
  const surface='<div class="rosterFigureSurface" role="group" tabindex="0" aria-label="おじの全身。左右にドラッグ、または方向キーで回転。" onpointerdown="RosterFigure.hold(event)" onpointermove="RosterFigure.drag(event)" onpointerup="RosterFigure.release(event)" onpointercancel="RosterFigure.release(event)" onlostpointercapture="RosterFigure.release(event)" onkeydown="RosterFigure.key(event)" onblur="RosterFigure.release()"></div>'
  const info='<div class="rosterFigureInfo"><b>'+boardNamed(o)+'</b><small>'+o.cm+' cm　'+o.kg+' kg</small></div>'
  start('roster-figure',topbar('おじの全身',btn('名簿へ','RosterFigure.close()','rosterFigureBack'))+surface+
   '<div class="foot rosterFigureDock">'+info+row(btn('↶ 左へ','RosterFigure.turn(-1)')+btn('正面','RosterFigure.turn(0)')+btn('右へ ↷','RosterFigure.turn(1)'))+'</div>')
  if(focus)ui.querySelector('.rosterFigureSurface')?.focus({preventScroll:true})
 }
 function close(){
  if(!live())return
  release();state=null;boardResumeRoster()
 }
 function tilt(angle){if(live()){state.angle=Math.atan2(Math.sin(angle),Math.cos(angle));const n=ui.querySelector('.rosterFigureSurface');if(n)n.dataset.angle=String(Math.round(state.angle*180/Math.PI))}}
 function turn(dir){
  if(!live())return
  tilt(dir===0?0:state.angle+Math.sign(dir)*Math.PI/6)
 }
 function hold(e){
  if(!live()||state.hold||e.isPrimary===false||e.button!=null&&e.button!==0||!Number.isFinite(e.clientX))return
  e.preventDefault()
  const el=e.currentTarget,w=Math.max(160,el.getBoundingClientRect().width)
  state.hold={id:e.pointerId,x:e.clientX,angle:state.angle,w,el}
  try{el.setPointerCapture?.(e.pointerId)}catch{}
  el.dataset.held='1'
 }
 function drag(e){
  const p=state?.hold
  if(!live()||!p||e.pointerId!==p.id||!Number.isFinite(e.clientX))return
  e.preventDefault();tilt(p.angle+(e.clientX-p.x)/p.w*Math.PI*2)
 }
 function release(e){
  const p=state?.hold
  if(!p||(e&&p.id!==e.pointerId))return
  state.hold=null;p.el.dataset.held='0'
  try{if(p.el.hasPointerCapture?.(p.id))p.el.releasePointerCapture(p.id)}catch{}
 }
 function key(e){
  if(!live()||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.defaultPrevented)return
  const k=e.key
  if(!['Escape','Home','ArrowLeft','ArrowRight'].includes(k))return
  e.preventDefault()
  if(k==='Escape')close()
  else turn(k==='Home'?0:k==='ArrowLeft'?-1:1)
 }
 function paint(){
  boardBackdrop()
  const o=state&&bag[state.i]
  if(!o)return
  boardStage([[o,210,state.angle]],{art:1,maxY:.945,maxK:248,poseBudget:2.72,fitX:1.59})
 }
 globalThis.addEventListener('blur',()=>release())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
 return {open,close,turn,hold,drag,release,key,paint}
})()
function boardRosterPortrait(){
 boardBackdrop()
 const o=bag[rosterViewed()],box=ui.querySelector('.boardRosterPortrait')
 if(!o||!box)return
 const r=box.getBoundingClientRect(),v=cv.getBoundingClientRect()
 if(r.width<20||r.height<20||v.width<20||v.height<20)return
 const xf=W/v.width,yf=H/v.height,x=(r.left-v.left)*xf,y=(r.top-v.top)*yf
 const w=r.width*xf,h=r.height*yf,k=Math.min(w,h)*1.097
 const wash=c.createLinearGradient(x,y,x+w,y+h)
 wash.addColorStop(0,'#28526c');wash.addColorStop(.61,'#244661');wash.addColorStop(1,'#1d354c')
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();rect(x,y,w,h,wash)
 poly('#72b6e61b',0,x+w*.14,y+h,x+w*.68,y,x+w*.91,y,x+w*.45,y+h)
 ringScene.studio([[o,x+w*.485,-.20+.035*sin(t*.70)]],k,y+h*.070+k*2.39)
 const shade=c.createLinearGradient(x,y+h*.78,x,y+h)
 shade.addColorStop(0,'#0b1b2900');shade.addColorStop(1,'#10283975')
 rect(x,y+h*.78,w,h*.22,shade)
 c.restore()
}
