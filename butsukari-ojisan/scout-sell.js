/* Local-only market prototype. No change to the economy until a player confirms. */
const SLsell=(()=>{
 const PRICE=Object.freeze([1,3,8,20,50]),PAGE=10,format=n=>scoutCountLabel.format(n)
 let state=null,quote=null,seq=0,working=false
 const live=()=>mode==='scout-sale'&&!!state
 const allowed=()=>!noSave&&!data.pending&&!!bag.length&&!OjiChrome.paused()&&!document.hidden
 const worth=o=>Number.isInteger(o?.rank)?PRICE[o.rank]:undefined
 const pos=i=>Number.isInteger(i)&&i>=0&&i<bag.length
 function lock(i){
  if(!pos(i))return '見つかりません'
  if(bag.length<=1)return '最後の1人'
  if(i===id||i===data.id)return '戦闘用'
  if(i===data.trainingInvite?.id)return '訓練案内中'
  const cup=SLleague.rosterProtection(i);if(cup)return cup
  if(!worth(bag[i]))return '価格を確認できません'
  return ''
 }
 const input=(s,f,attrs='')=>'<button type="button" '+attrs+' onclick="'+f+'">'+s+'</button>'
 function action(){return '<div class="scoutSaleLinks">'+row(btn('対戦でコインを貯める　›','SLleague.menu()','big'))+
  row(btn('おじさんを売る　›','SLsell.open()','scoutSellEntry'))+'</div>'}
 function open(){
  if(mode!=='scout'||!allowed())return false
  state={page:0,sort:'arrival',focus:null,picked:new Map(),notice:'',order:bag.map((o,i)=>i)}
  paintPage('heading');return true
 }
 const end=()=>{if(!live()||quote)return;state=null;scout();ui.querySelector('.scoutSellEntry')?.focus?.({preventScroll:true})}
 function slice(){return state.order.slice(state.page*PAGE,(state.page+1)*PAGE)}
 function total(items){return items.reduce((n,i)=>n+worth(bag[i]),0)}
 function changeSort(k){
  if(!live()||quote||!['arrival','recent','rarity'].includes(k)||k===state.sort)return
  state.sort=k;state.page=0;state.order=bag.map((o,i)=>i)
  if(k==='recent')state.order.reverse()
  if(k==='rarity')state.order.sort((x,y)=>(bag[x].rank??-1)-(bag[y].rank??-1)||x-y)
  paintPage(null,false,true)
 }
 function go(n){
  if(!live()||quote||![1,-1].includes(n))return
  const p=clamp(state.page+n,0,Math.max(0,Math.ceil(state.order.length/PAGE)-1))
  if(p!==state.page){state.page=p;paintPage(n===1?'next':'prev')}
 }
 function toggle(i){
  if(!live()||quote||!allowed()||lock(i)||!slice().includes(i))return
  if(state.picked.has(i))state.picked.delete(i);else state.picked.set(i,bag[i])
  state.focus=i;state.notice='';paintPage('row'+i,true);OjiUIFeedback.cue('uiSelect')
 }
 function togglePage(){
  if(!live()||quote||!allowed())return
  const items=slice().filter(i=>!lock(i))
  const clear=items.every(i=>state.picked.has(i))
  for(const i of items)if(clear)state.picked.delete(i);else state.picked.set(i,bag[i])
  if(!clear&&items.length)state.focus=items[0]
  state.notice='';paintPage('all',true)
 }
 function clear(){
  if(!live()||quote)return
  state.picked.clear();state.notice='';paintPage('heading',true)
 }
 function paintPage(focus,keep=false,keepPicker=false){
  const prior=ui.querySelector('.scoutSaleRows'),scroll=keep?(prior?.scrollTop||0):0
  const local=slice(),available=local.filter(i=>!lock(i)),all=available.length&&available.every(i=>state.picked.has(i))
  const rows=local.map(i=>{
   const o=bag[i],selected=state.picked.has(i),why=lock(i)
   return input('<span class="scoutSaleCheck" aria-hidden="true">'+(selected?'✓':'')+'</span>'+tier(o)+
    '<span class="scoutSaleName">'+boardNamed(o)+OjiXP.tag(o)+'</span>'+
    (why?'<small class="scoutSaleLock">'+why+'</small>':scoutCoin(worth(o))),
    'SLsell.toggle('+i+')','class="scoutSaleRow" data-sell-focus="row'+i+'" aria-pressed="'+selected+'"'+(why?' disabled':''))
  }).join('')
  const count=state.picked.size,pay=total([...state.picked.keys()]),multi=Math.ceil(state.order.length/PAGE)>1
  const sort='<select aria-label="並び順" data-sell-focus="sort" onchange="SLsell.changeSort(this.value)">'+
   [['arrival','入手順'],['recent','新しい順'],['rarity','レア度の低い順']].map(([v,n])=>'<option value="'+v+'"'+(v===state.sort?' selected':'')+'>'+n+'</option>').join('')+'</select>'
  const pagination=multi?'<div class="scoutSalePages" aria-label="ページ切り替え">'+
   input('‹ 前','SLsell.go(-1)','data-sell-focus="prev"'+(state.page?'':' disabled'))+'<span aria-live="polite">'+
   (state.page+1)+' / '+Math.ceil(state.order.length/PAGE)+'</span>'+
   input('次 ›','SLsell.go(1)','data-sell-focus="next"'+(state.page+1<Math.ceil(state.order.length/PAGE)?'':' disabled'))+'</div>':''
  const help='戦闘用・大会出場中・訓練案内中・最後の1人は売れません。'
  let detail=''
  const o=bag[state.focus]
  if(o){
   const values=abilities(o)
   detail='<div class="scoutSaleDetail"><div class="scoutSaleFigure" aria-hidden="true"></div>'+
    '<div><b>'+boardNamed(o)+'</b><dl>'+stats.map((k,i)=>'<div><dt>'+k+'</dt><dd>'+values[i]+'</dd></div>').join('')+'</dl></div></div>'
  }
  const head='<div class="scoutSaleLead"><h2 tabindex="-1" data-sell-focus="heading">売りたいおじを選ぶ</h2><small>試作価格：Nは1コイン、R以上は仮</small><p>'+help+'</p></div>'
  const controls='<div class="scoutSaleToolbar">'+input(all?'このページを解除':'このページを選択','SLsell.togglePage()','data-sell-focus="all"'+(available.length?'':' disabled'))+sort+'</div>'
  const status='<div class="scoutSaleTotals"><span>'+count+'人を選択</span><span>合計 '+scoutCoin(pay)+'</span></div>'
  const ctas='<div class="scoutSaleButtons">'+input('選択を解除','SLsell.clear()','data-sell-focus="clear"'+(count?'':' disabled'))+
   input('売る','SLsell.ask()','class="scoutSaleProceed" data-sell-focus="offer"'+(count?'':' disabled'))+'</div>'
  const notice=state.notice?'<p class="scoutSaleNotice" role="status">'+state.notice+'</p>':''
  const pageSlot=keepPicker?ui.querySelector?.('.scoutSalePagingSlot'):null
  const allKey=keepPicker?ui.querySelector?.('[data-sell-focus="all"]'):null
  if(keepPicker&&prior&&pageSlot&&allKey){
   prior.innerHTML=rows;prior.scrollTop=0;pageSlot.innerHTML=pagination
   allKey.textContent=all?'このページを解除':'このページを選択';allKey.disabled=!available.length
   return
  }
  start('scout-sale',topbar('おじさんを売る',btn('ガチャへ戻る','SLsell.end()','scoutSaleBack'))+
   '<section class="scoutSaleDesk">'+head+detail+controls+'<div class="scoutSaleRows" aria-label="売却するおじ" tabindex="0">'+rows+'</div><div class="scoutSalePagingSlot">'+pagination+'</div>'+
   '<div class="scoutSaleFooter">'+notice+status+ctas+'</div></section>')
  const list=ui.querySelector('.scoutSaleRows')
  if(list)list.scrollTop=scroll
  if(keepPicker)return
  const target=ui.querySelector('[data-sell-focus="'+focus+'"]')
  if(target&&!target.disabled)target.focus?.({preventScroll:true})
  else ui.querySelector('[data-sell-focus="all"]:not(:disabled),.scoutSaleRows')?.focus?.({preventScroll:true})
 }
 function paint(){
  boardBackdrop()
  const o=state&&bag[state.focus],node=ui.querySelector('.scoutSaleFigure'),v=cv.getBoundingClientRect()
  if(!o||!node||v.width<20||v.height<20)return
  const z=node.getBoundingClientRect(),k=Math.min(z.width*W/v.width,z.height*H/v.height)*1.02
  const x=(z.left-v.left)*W/v.width,y=(z.top-v.top)*H/v.height,w=z.width*W/v.width,h=z.height*H/v.height
  if(w<20||h<20)return
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();rect(x,y,w,h,'#28485e')
  ringScene.studio([[o,x+w*.5,-.14]],k,y+h*.06+k*2.38)
  c.restore()
 }
 function ask(){
  if(!live()||quote||!allowed()||!state.picked.size||state.picked.size>=bag.length)return false
  const items=[...state.picked].sort(([a],[b])=>a-b)
  if(items.some(([i,o])=>lock(i)||o!==bag[i]))return false
  const keys=items.map(([i])=>i),pay=total(keys)
  const dialog=document.createElement('dialog')
  if(typeof dialog.showModal!=='function'){toast('このブラウザでは売却確認を表示できません');return false}
  const token=++seq
  dialog.className='ojiDialog scoutSaleDialog';dialog.setAttribute('aria-labelledby','scoutSaleTitle');dialog.setAttribute('aria-describedby','scoutSaleWarning')
  const names=items.map(([,o])=>'<li>'+tier(o)+'<b>'+boardNamed(o)+'</b>'+scoutCoin(worth(o))+'</li>').join('')
  dialog.innerHTML='<h2 id="scoutSaleTitle">'+items.length+'人を売りますか？</h2>'+
   '<ul class="scoutSaleReview" aria-label="売るおじ" tabindex="0">'+names+'</ul>'+
   '<p class="scoutSaleDue"><span>受け取る合計</span>'+scoutCoin(pay)+'</p>'+
   '<p id="scoutSaleWarning">売ったおじは名簿から外れます。<br>元に戻せません。</p>'+
   '<p class="scoutSaleError" role="status" hidden></p><div class="ojiDialogActions">'+
   input('やめる','SLsell.cancel()','class="scoutSaleCancel" autofocus')+
   input('はい、売る','SLsell.confirm('+token+')','class="scoutSaleYes"')+'</div>'
  const back=document.activeElement
  quote={dialog,back,token,items,pay,from:lastSave,source:data,price:items.map(([,o])=>worth(o))}
  dialog.addEventListener('cancel',e=>{e.preventDefault();cancel()})
  dialog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();cancel()}})
  dialog.addEventListener('close',()=>{if(quote?.dialog===dialog)close(true)})
  try{ui.appendChild(dialog);dialog.showModal();dialog.querySelector('[autofocus]')?.focus?.({preventScroll:true})}
  catch{close(true);toast('売却確認を表示できませんでした');OjiUIFeedback.cue('uiReject');return false}
  OjiUIFeedback.cue('uiConfirm');return true
 }
 function close(restore){
  const q=quote;if(!q)return
  quote=null
  if(q.dialog.open)q.dialog.close?.()
  q.dialog.remove?.()
  if(restore&&q.back?.isConnected)q.back.focus?.({preventScroll:true})
 }
 function cancel(){
  if(!live()||working)return false
  close(true);OjiUIFeedback.cue('uiDrawerClose');return true
 }
 function fail(text){
  const e=quote?.dialog.querySelector('.scoutSaleError')
  if(e){e.textContent=text;e.hidden=false}
  OjiUIFeedback.cue('uiReject');return false
 }
 function before(sorted,n){
  let l=0,r=sorted.length
  while(l<r){const m=(l+r)>>>1;if(sorted[m]<n)l=m+1;else r=m}
  return l
 }
 function commitQuote(q){
  if(!live()||quote!==q||!allowed()||data!==q.source||q.from!==lastSave||q.items.some(([i,o],j)=>lock(i)||bag[i]!==o||q.price[j]!==worth(o)))return fail('おじ情報が変わりました。いったん閉じて選び直してください。')
  const keys=q.items.map(([i])=>i),n=bag.length-keys.length,coins=data.coins+q.pay
  if(n<1||!Number.isFinite(coins)||!Number.isSafeInteger(Math.trunc(coins))||!(coins>data.coins))return fail('これ以上コインを保存できないため、売却しませんでした。')
  const gone=new Set(keys),remap=i=>i-before(keys,i);let next={...data,id:remap(id),coins,bag:bag.filter((_,i)=>!gone.has(i))}
  if(Number.isInteger(data.lastTen)&&data.lastTen>=0){
   next.lastTen=n>=10&&data.lastTen+10<=bag.length?clamp(remap(data.lastTen),0,n-10):-1
  }
  if(pos(data.trainingInvite?.id))next.trainingInvite={...data.trainingInvite,id:remap(data.trainingInvite.id)}
  if(!SLleague.remapRoster(next,gone,remap))return fail('大会の保存を読み込めないため、おじとコインは変更していません。')
  next=OjiShopStore.removeSold(next)
  if(!commit(next))return fail('保存できなかったため、おじもコインも変更していません。保存設定を確認するか、別の画面でプレイ中なら再読み込みしてください。')
  const near=clamp(remap(state.focus??0),0,n-1),msg=q.items.length+'人を売却し、'+format(q.pay)+'コインを受け取りました。'
  data=next;bag=next.bag;id=next.id;ten=clamp(remap(ten),0,n-1)
  page=clamp(page,0,Math.floor((n-1)/10)*10)
  // These are ephemeral room references. Rebuild them from the compacted roster.
  men=[];food=null;roomInspect=null;rosterCardReturn=null
  close(false)
  state.picked.clear();state.focus=near;state.notice=msg
  state.order=bag.map((_,i)=>i)
  if(state.sort==='recent')state.order.reverse()
  if(state.sort==='rarity')state.order.sort((x,y)=>(bag[x].rank??-1)-(bag[y].rank??-1)||x-y)
  state.page=clamp(state.page,0,Math.floor((n-1)/PAGE))
  OjiUIFeedback.cue('uiGet');paintPage('heading');return true
 }
 function confirm(token){
  if(!live()||!quote||token!==quote.token||!quote.dialog.open||working||!allowed())return false
  const q=quote;working=true
  const yes=q.dialog.querySelector('.scoutSaleYes')
  if(yes)yes.disabled=true
  function release(){working=false;if(yes&&quote===q)yes.disabled=false}
  function write(){try{return commitQuote(q)}finally{release()}}
  const scope=globalThis.navigator?.locks
  if(!scope?.request)return write()
  // Prevent simultaneous confirmations from two sale screens on browsers with Web Locks.
  // The existing stale-save guard still checks other older write paths.
  try{
   return scope.request('ojisan-v1-player-sale',write).catch(()=>{release();return fail('他の画面で処理が進んでいます。時間をおいてお試しください。')})
  }catch{release();return fail('売却を開始できませんでした。もう一度お試しください。')}
 }
 return {action,open,end,changeSort,go,toggle,togglePage,clear,ask,cancel,confirm,paint}
})()
