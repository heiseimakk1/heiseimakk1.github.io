/* One menu, one modal, one paused game route. Nested pages never release the pause. */
const OjiDrawer=(()=>{
 'use strict'
 const titles={menu:'メニュー',gift:'プレゼント',login:'ログインボーナス',achievement:'実績',settings:'設定',help:'遊び方',tutorial:'チュートリアル',hints:'ゲームのヒント'}
 const paths={
  menu:'<path d="M4.5 6.5h15m-15 5.5h15m-15 5.5h15"/>',
  gift:'<path d="M3 8h18v4H3zm2 4v9h14v-9M12 8v13m0-13C6.4 8 5.3 3.4 8.5 3.3 10.2 3.3 12 5.4 12 8Zm0 0c5.6 0 6.7-4.6 3.5-4.7C13.8 3.3 12 5.4 12 8Z"/>',
  login:'<path d="M4.5 5.5h15V21h-15zm0 4h15M8 3v5m8-5v5m-8.2 8.1 2.4 2.1 4.8-5.2"/>',
  achievement:'<path d="m9 13.2-3 7.4 3.4-.8 2.2 2.1 1.5-6.4m1.5-2.3 3 7.4-3.4-.8-2.2 2.1"/><circle cx="12" cy="8" r="5.5"/><path d="m12 5.6.7 1.5 1.7.3-1.2 1.2.3 1.8-1.5-.8-1.5.8.3-1.8-1.2-1.2 1.7-.3Z"/>',
  settings:'<path d="M11 2.5h2l.5 2.5 2 .8 2.1-1.4 1.6 1.6-1.4 2.1.8 2 2.4.5v2.2l-2.4.5-.8 2 1.4 2.1-1.6 1.6-2.1-1.4-2 .8-.5 2.4h-2l-.5-2.4-2-.8-2.1 1.4-1.6-1.6 1.4-2.1-.8-2-2.4-.5v-2.2l2.4-.5.8-2-1.4-2.1 1.6-1.6 2.1 1.4 2-.8Z"/><circle cx="12" cy="11.7" r="2.5"/>',
  help:'<path d="M12 6.1c-2.7-2.4-5.7-2.8-9-1.5V19c3.7-1.7 6.7-1.4 9 1 2.3-2.4 5.3-2.7 9-1V4.6c-3.3-1.3-6.3-.9-9 1.5Zm0 0V20m-6-9.5h3m6 0h3"/>',
  tutorial:'<path d="M4 4h16v13H4zm8 13v3m-5.5.5h11M10 8l4.1 2.5L10 13Z"/>',
  hints:'<circle cx="12" cy="12" r="9"/><path d="M9.35 9.1a2.65 2.65 0 0 1 5.3.03c0 2.06-2.65 2.03-2.65 4.16M12 16.54h0"/>',
  arrow:'<path d="m9.5 6.5 5.5 5.5-5.5 5.5"/>',
  back:'<path d="m14.5 6.5-5.5 5.5 5.5 5.5"/>',
  close:'<path d="m6.5 6.5 11 11m0-11-11 11"/>',
  ticket:'<path d="M3.5 7h17v3a2 2 0 0 0 0 4v3h-17v-3a2 2 0 0 0 0-4Zm10.5 0v1.5m0 2.5v2m0 2.5V17"/>'
 }
 const icon=key=>'<svg class="ojiIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(paths[key]||paths.menu)+'</svg>'
 const list=['gift','login','achievement','tutorial','help','hints','settings'],fmt=n=>Number(n).toLocaleString('ja-JP')
 let panel=null,where='menu',origin=null,packHeld=false,message='',heldAt='',modalOpen=false
 const badgeGroups=['gift','login','achievement']
 let badgeTimer=0,claimStamp=''
 function claimView(){
  const x=typeof ojiGiftView==='function'?ojiGiftView():null
  if(!x?.ok)return null
  const can=n=>!!(!noSave&&x.enabled&&n&&Number.isSafeInteger(data.coins+n))
  return {...x,canFirst:can(x.first&&x.firstCoins),canDay:can(x.daily),canMonth:can(x.monthly)}
 }
 const achievementBlocked=()=>!!(noSave||!bag.length||data.pending||OjiSaveData.blocking())
 function status(){
  const x=claimView()
  return {gift:!!x?.canFirst,login:!!(x?.canDay||x?.canMonth),achievement:!!OjiAchievements.unread(data),achievementClaim:OjiAchievements.claimable(data,achievementBlocked()).length>0}
 }
 function label(k,s){
  if(k==='menu'){
   const news=[s.gift?'受け取れるプレゼント':'',s.login?'受け取れるログインボーナス':'',s.achievementClaim?'受け取れる実績報酬':s.achievement?'新しい実績':''].filter(Boolean)
   return news.length?'メニュー（'+news.join('、')+'あり）':'メニュー'
  }
  return titles[k]+(!s[k]?'':k==='achievement'?(s.achievementClaim?'（実績報酬を受け取れます）':'（新しい実績あり）'):'（受け取れます）')
 }
 const badgeOn=(k,s)=>k==='menu'?s.gift||s.login||s.achievement:s[k]
 const badgeReward=(k,s)=>k==='menu'?s.gift||s.login||s.achievementClaim:k==='achievement'?s.achievementClaim:k==='gift'||k==='login'
 const badge=(k,s)=>'<i class="ojiMenuDot'+(badgeReward(k,s)?' ojiMenuDotClaimable':'')+'" data-oji-drawer-dot="'+k+'" aria-hidden="true"'+(badgeOn(k,s)?'':' hidden')+'></i>'
 const button=()=>{const s=status();return '<button type="button" class="ojiIconButton ojiDrawerTrigger" aria-label="'+label('menu',s)+'" aria-haspopup="dialog" aria-expanded="false" title="メニュー" onclick="event.stopPropagation();OjiDrawer.open(this)">'+icon('menu')+badge('menu',s)+'</button>'}
 const floating=()=>'<div class="ojiDrawerFloating">'+button()+'</div>'
 const paused=()=>!!panel
 function refreshBadge(){
  OjiChrome.refreshWallet();const s=status()
  for(const n of ui.querySelectorAll?.('[data-oji-drawer-dot]')||[]){
   const k=n.dataset?.ojiDrawerDot
   n.hidden=!badgeOn(k,s);n.classList?.toggle('ojiMenuDotClaimable',!!badgeReward(k,s))
  }
  for(const n of ui.querySelectorAll?.('.ojiDrawerTrigger')||[])n.setAttribute?.('aria-label',label('menu',s))
  for(const n of ui.querySelectorAll?.('[data-oji-menu-item]')||[]){
   const k=n.dataset?.ojiMenuItem
   if(badgeGroups.includes(k))n.setAttribute?.('aria-label',label(k,s))
  }
 }
 function nextRewardDay(){
  clearTimeout(badgeTimer)
  const now=Date.now(),day=86400000,jst=32400000,next=Math.floor((now+jst)/day+1)*day-jst
  badgeTimer=setTimeout(renewRewards,Math.max(250,next-now+100));badgeTimer?.unref?.()
 }
 function renewRewards(){
  if(document.hidden)return
  refreshBadge();nextRewardDay()
  if(!panel||!['gift','login'].includes(where))return
  const x=claimView(),stamp=giftStamp(x)
  if(stamp!==claimStamp){draw(false);layout()}
 }
 const rows=()=>{const s=status();return '<nav aria-label="メニューの項目" class="ojiDrawerRows">'+list.map(k=>'<button class="ojiDrawerRow" data-oji-menu-item="'+k+'" aria-label="'+label(k,s)+'" type="button" onclick="OjiDrawer.page(\''+k+'\')"><span class="ojiDrawerRowIcon" aria-hidden="true">'+icon(k)+(badgeGroups.includes(k)?badge(k,s):'')+'</span><span>'+titles[k]+'</span>'+icon('arrow')+'</button>').join('')+'</nav>'}
 const giftStamp=x=>[x?.enabled,x?.canFirst,x?.canDay,x?.canMonth,x?.receivedFirst,x?.receivedDay,x?.receivedMonth,x?.ten].join('/')
 const rewardRank={ready:0,held:0,locked:1,received:2,spent:2}
 function giftMarkup(kind){
  const x=claimView()
  claimStamp=giftStamp(x)
  if(!x)return '<p class="ojiDrawerNote">特典のセーブを読み込めません。データは変更していません。</p>'
  const gate=!x.hasRoster?'最初の無料10連を終えると受け取れます。':!x.enabled?'先にガチャの結果を確認してください。':'今は受け取れません。'
  const card=(key,state,html)=>({key,state,html:'<article class="ojiGiftCard" data-oji-reward="'+key+'" data-reward-state="'+state+'">'+html+'</article>'})
  const label=s=>'<p class="ojiGiftState">'+s+'</p>'
  const action=(fn,text)=>'<button type="button" data-oji-reward-action onclick="'+fn+'">'+text+'</button>'
  const claimCard=(key,ico,name,value,ready,received,done='受け取り済み')=>
   card(key,ready?'ready':received?'received':'locked',icon(ico)+'<h3 tabindex="-1">'+name+'</h3><b>'+value+'</b>'+
    (ready?action("OjiDrawer.claim('"+key+"')",'受け取る'):label(received?done:gate)))
  const rows=[]
  if(kind==='gift'){
   rows.push(claimCard('first','gift','初回プレイ特典',fmt(x.firstCoins)+'コイン ＋ 10連チケット1枚',x.canFirst,x.receivedFirst))
   const spent=x.receivedFirst&&x.ten===0
   const canUse=x.ten>0&&x.enabled&&!noSave&&!['fight','ko','victory','brand-title','show','oji-room-edit'].includes(mode)
   const capacity=canUse&&bag.length+10<=scoutRosterCap
   rows.push(card('ten',x.ten>0?'held':spent?'spent':'locked',
    '<div class="ojiGiftTicket">'+icon('ticket')+'<h3 tabindex="-1">10連チケット</h3><b>'+fmt(x.ten)+'枚</b></div>'+
    (x.ten>0?'<p>最初の無料10連とは別に、コインを使わず10連できます。</p>'+
      (capacity?action('OjiDrawer.recruit()','ガチャで使う'):label(canUse?'名鑑に10人分の空きが必要です。':'未使用（いまの画面では使えません）')):
     label(spent?'使用済み':!x.hasRoster||!x.enabled?gate:'初回プレイ特典を受け取ると使えます。'))))
  }else{
   rows.push(claimCard('day','login','毎日の特典','100コイン',x.canDay,x.receivedDay,'本日：受け取り済み'))
   rows.push(claimCard('month','gift','毎月の特典','1,000コイン',x.canMonth,x.receivedMonth,'今月：受け取り済み'))
  }
  return (kind==='login'?'<p class="ojiDrawerNote">日本時間で日付・月が変わると受け取れます。すべてゲーム内コインです。</p>':'')+
   rows.sort((a,b)=>rewardRank[a.state]-rewardRank[b.state]).map(x=>x.html).join('')
 }
 function layout(){
  if(!panel)return
  const box=ui.getBoundingClientRect(),v=globalThis.visualViewport,z=OjiDesk.scale(),toPx=n=>(n/z)+'px'
  const vw=Number(globalThis.innerWidth)||document.documentElement?.clientWidth||box.right||0
  const start=Math.max(Number(v?.offsetTop)||0,box.top||0)
  const end=Math.min((Number(v?.offsetTop)||0)+(Number(v?.height)||Number(globalThis.innerHeight)||box.height),box.bottom??box.height)
  const edge=origin?.getBoundingClientRect?.(),right=Math.min(vw,box.right||vw),w=Math.min(box.width||390,vw)
  // Width belongs to the page; the right edge and menu switch stay anchored.
  const [ratio,min,cap]=({
   menu:[.58,180,318],gift:[.69,232,350],login:[.73,256,374],achievement:[.70,239,374],
   tutorial:[.74,252,390],help:[.69,232,366],hints:[.71,247,374],
   settings:[.79,274,OjiDesk.large()?438:366]
  })[where]||[.69,232,366]
  // Insets create a floating sheet, but never move the existing trigger.
  const xInset=Math.max(0,Math.min(8*z,edge?right-edge.right-3*z:8*z))
  const yInset=Math.max(0,Math.min(8*z,edge?edge.top-start-3*z:8*z))
  const top=start+yInset,foot=end>top?Math.min(8*z,Math.max(0,(end-top-160*z)/4)):0
  const panelWidth=Math.max(1,Math.min(w-xInset*2,cap*z,Math.max(min*z,w*ratio)))
  if(edge){panel.style.setProperty('--oji-drawer-key-top',toPx(Math.max(0,edge.top-top)));panel.style.setProperty('--oji-drawer-key-right',toPx(Math.max(0,right-xInset-edge.right)))}
  if(Number.isFinite(top))panel.style.setProperty('--oji-drawer-top',toPx(top))
  panel.style.setProperty('--oji-drawer-right',toPx(Math.max(0,vw-right)+xInset))
  panel.style.setProperty('--oji-drawer-w',toPx(panelWidth))
  if(end>top)panel.style.setProperty('--oji-drawer-h',toPx(end-top-foot))
 }
 function body(){
  if(where==='menu')return rows()
  if(where==='achievement')return OjiAchievements.text(data,achievementBlocked())
  if(where==='gift'||where==='login')return giftMarkup(where)
  if(where==='tutorial')return SLTutorial.previewMarkup()
  if(where==='hints')return OjiTips.markup()
  if(where==='help')return matchControlsHelp().replace('<details class="ojiMatchHelp">','<details class="ojiMatchHelp" open>')
  return OjiSettings.markup()
 }
 function draw(focus){
  if(!panel)return
  panel.className='ojiDialog ojiRightDrawer'+(where==='tutorial'?' ojiTutorialModal':'')
  panel.dataset.page=where
  const top=where==='menu'?'<span aria-hidden="true"></span>':'<button type="button" class="ojiDrawerBack" aria-label="メニューに戻る" onclick="OjiDrawer.back()">'+icon('back')+'</button>'
  const s=status(),tag=heldAt==='fight'?'<span class="ojiDrawerPause">一時停止中</span>':''
  panel.innerHTML='<header class="ojiDrawerHead">'+top+'<div><h2 id="ojiDrawerTitle">'+titles[where]+'</h2>'+tag+
   '</div><span aria-hidden="true"></span><button type="button" class="ojiIconButton ojiDrawerClose" aria-label="メニューを閉じる" aria-expanded="true" onclick="OjiDrawer.close()">'+icon('menu')+badge('menu',s)+'</button></header>'+
   '<div class="ojiDrawerBody">'+body()+'<p class="ojiDrawerMessage" role="status">'+escapeFighter(message)+'</p></div>'
  if(where==='tutorial')SLTutorial.refreshPreview()
  if(focus){
   const n=panel.querySelector?.(where==='menu'?'.ojiDrawerRow':where==='tutorial'?'[data-tutor-next]':'.ojiDrawerBack')
   n?.focus?.({preventScroll:true})
  }
 }
 function flushInputs(){
  if(mode==='home'){
   clearTouch();const foodChoice=$('#foodChoice')
   if(foodChoice){foodChoice.hidden=true;foodChoice.innerHTML=''}menuMeal=false
  }else if(mode==='oji-room-edit'){
   OjiRoomEdit.rotateCancel();OjiRoomEdit.cancelDrag()
  }else if(mode==='fight'){
   OjiDesk.clear();endFightStick();actionCancel();cancelUltraPress();cancelAttackPress()
   if(keyGuard&&P&&!(P.ultKind===1&&P.ultLeft>0)){P.guard=false;P.charge=0}
   keyGuard=false;press=null
  }
 }
 function open(e){
  if(panel||OjiChrome.localPaused()||document.hidden||!ui?.appendChild)return false
  origin=e||document.activeElement;heldAt=mode;where='menu';message=''
  const node=document.createElement('dialog');panel=node
  node.setAttribute('aria-labelledby','ojiDrawerTitle');node.setAttribute('aria-modal','true')
  flushInputs()
  packHeld=mode==='show'&&SLpack.holdForOjiHome()
  const outside=e=>{const b=node.getBoundingClientRect();return e.target===node&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)}
  let touch=null,backdrop=false,swiped=false
  node.addEventListener('pointerdown',e=>{
   if(swiped||e.isPrimary===false||(e.button??0)!==0)return
   backdrop=outside(e)
   touch=backdrop||e.target?.closest?.('input,select,textarea,[data-oji-no-swipe]')?null:{id:e.pointerId,x:e.clientX,y:e.clientY,axis:''}
  })
  node.addEventListener('pointermove',e=>{
   if(!touch||touch.id!==e.pointerId||touch.axis)return
   const dx=e.clientX-touch.x,dy=e.clientY-touch.y
   if(Math.abs(dy)>=12&&Math.abs(dy)>Math.abs(dx)*.8)touch.axis='y'
   else if(dx>=16&&dx>Math.abs(dy)*1.35)touch.axis='x'
  })
  node.addEventListener('pointercancel',()=>{touch=null;backdrop=false})
  node.addEventListener('pointerup',e=>{
   const s=touch;touch=null
   if(!s||e.pointerId!==s.id||s.axis==='y')return
   const dx=e.clientX-s.x,dy=e.clientY-s.y
   if(dx<56||dx<Math.abs(dy)*1.5)return
   swiped=true;backdrop=false;e.preventDefault?.();e.stopPropagation?.()
   // Keep the modal over the game until the swipe's compatibility click is consumed.
   setTimeout(()=>{if(panel===node&&swiped)close()},140)
  })
  node.addEventListener('click',e=>{
   const exit=swiped||backdrop&&outside(e);backdrop=false
   if(exit){e.preventDefault?.();e.stopImmediatePropagation?.();close()}
  },true)
  node.addEventListener('cancel',e=>{e.preventDefault();back()})
  node.addEventListener('keydown',e=>{
   e.stopPropagation()
   if(e.key==='Escape'){e.preventDefault();back();return}
   if(e.key!=='Tab')return
   const keys=Array.from(node.querySelectorAll('button:not([disabled]),summary,a[href],input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled])')).filter(x=>!x.closest('details:not([open])')||x.matches('details:not([open]) > summary'))
   if(!keys.length){e.preventDefault();return}
   const at=keys.indexOf(document.activeElement)
   if(at<0||e.shiftKey&&at===0||!e.shiftKey&&at===keys.length-1){keys[e.shiftKey?keys.length-1:0].focus();e.preventDefault()}
  })
  draw(false);ui.appendChild(node);layout()
  try{
   if(typeof node.showModal==='function'){node.showModal();modalOpen=true}
   else{node.setAttribute('open','');modalOpen=false}
  }catch{node.setAttribute('open','');modalOpen=false}
  origin?.setAttribute?.('aria-expanded','true')
  refreshBadge();nextRewardDay()
  node.querySelector?.('.ojiDrawerRow')?.focus?.({preventScroll:true})
  OjiUIFeedback.cue('uiDrawerOpen')
  return true
 }
 function close(resume=true,audible=true){
  const node=panel,trigger=origin,pack=packHeld
  if(!node)return
  if(where==='settings')OjiSettings.leave()
  panel=null;origin=null;packHeld=false;where='menu';heldAt='';message=''
  if(modalOpen&&node.open){try{node.close?.()}catch{}}
  modalOpen=false;node.remove?.();trigger?.setAttribute?.('aria-expanded','false')
  if(resume&&pack&&mode==='show')SLpack.resumeAfterOjiHome()
  if(resume&&trigger?.isConnected)trigger.focus?.({preventScroll:true})
  if(resume){last=performance.now();if(audible)OjiUIFeedback.cue('uiDrawerClose')}
 }
 function page(k){
  if(!panel||!Object.hasOwn(titles,k))return false
  if(k===where)return true
  OjiUIFeedback.cue(k==='menu'?'uiBack':'uiForward')
  if(where==='settings'&&k!=='settings')OjiSettings.leave()
  where=k;message=''
  if(where==='achievement')OjiAchievements.mark()
  draw(true);layout();refreshBadge();return true
 }
 function back(){
  if(where==='settings'&&OjiSettings.back())return true
  if(where==='menu')return close()
  return page('menu')
 }
 function settingsRefresh(focus=''){
  if(!panel||where!=='settings')return false
  draw(false);layout()
  if(focus){
   const e=panel.querySelector?.('#'+focus)
   if(e?.matches?.('h3'))e.tabIndex=-1
   e?.focus?.()
   if(!e||e.disabled)panel.querySelector?.('.ojiDrawerBack')?.focus?.()
  }
  return true
 }
 function claim(kind){
  if(!panel||where==='gift'&&kind!=='first'||where==='login'&&!['day','month'].includes(kind)||!['gift','login'].includes(where))return false
  const r=claimOjiGift(kind)
  if(r.ok){if(!OjiUIFeedback.coin(r.amount))OjiUIFeedback.cue('uiGet')}
  else OjiUIFeedback.cue('uiReject')
  message=r.ok?'＋'+fmt(r.amount)+'コインを受け取りました。'+(kind==='first'?' 10連チケット1枚も入りました。':''):
   r.reason==='save-conflict'?'セーブを更新できませんでした。受取状態は変えていません。':
   r.reason==='pending-or-starter'?'先に最初のガチャ結果を確認してください。':'今は受け取れません。'
  draw(false);refreshBadge()
  const same=panel.querySelector?.('[data-oji-reward="'+kind+'"] '+(r.ok?'h3':'button'))
  const next=r.ok&&panel.querySelector?.('[data-oji-reward-action]')
  ;(next||same||panel.querySelector?.('.ojiDrawerBack'))?.focus?.({preventScroll:true})
  return r.ok
 }
 function claimAchievement(id){
  if(!panel||where!=='achievement')return false
  const r=OjiAchievements.claim(id)
  if(!r.ok)OjiUIFeedback.cue('uiReject')
  message=r.ok?'＋'+fmt(r.amount)+'コインを受け取りました。':
   r.reason==='save-conflict'?'セーブを更新できませんでした。受取状態は変えていません。':
   r.reason==='pending-or-starter'?'先に最初のガチャ結果を確認してください。':'今は受け取れません。'
  const y=panel.querySelector?.('.ojiDrawerBody')?.scrollTop
  draw(false);refreshBadge()
  const body=panel.querySelector?.('.ojiDrawerBody')
  if(body&&Number.isFinite(y))body.scrollTop=y
  const same=id==='all'?null:panel.querySelector?.('[data-oji-achievement="'+id+'"] strong')
  if(same&&r.ok)same.tabIndex=-1
  const next=r.ok&&(same||panel.querySelector?.('[data-oji-achievement-claim]'))
  ;(next||panel.querySelector?.('[data-oji-achievement-claim]')||panel.querySelector?.('.ojiDrawerBack'))?.focus?.({preventScroll:true})
  return r.ok
 }
 function recruit(){
  if(!panel||where!=='gift'||['fight','ko','victory','brand-title','show','oji-room-edit'].includes(mode)||
     !(ojiGiftView()?.ten>0)||pendingReceipt()||noSave)return false
  close(true,false);scout();OjiUIFeedback.cue('uiForward');return true
 }
 document.addEventListener?.('visibilitychange',renewRewards)
 globalThis.addEventListener?.('pageshow',renewRewards)
 globalThis.addEventListener?.('focus',renewRewards)
 globalThis.addEventListener?.('resize',layout)
 globalThis.addEventListener?.('scroll',layout)
 globalThis.visualViewport?.addEventListener?.('resize',layout)
 globalThis.visualViewport?.addEventListener?.('scroll',layout)
 return Object.freeze({icon,button,floating,paused,refreshBadge,open,close,back,page,settingsRefresh,relayout:layout,claim,claimAchievement,recruit,route:()=>close(false),tutorial:()=>where==='tutorial'})
})()
