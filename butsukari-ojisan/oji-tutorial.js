/* First match reservation and a read-only, repeatable lesson. */
const SLTutorial=(()=>{
 const key='starterBoutV1'
 const starter=p=>p?.first===0&&p.count===10&&p.starterLesson===1
 const stepOK=n=>[0,1,2].includes(n)
 const indexOf=(r,arr)=>r?.person?arr.findIndex(o=>o.shopPersonId===r.person):Number.isInteger(r?.player)?r.player:-1
 function record(d=data,arr=bag){
  const r=d[key],i=indexOf(r,arr)
  return r?.v===1&&i>=0&&i<arr.length&&stepOK(r.step)&&typeof r.deferred==='boolean'&&r.foe&&
   typeof r.foe.name==='string'&&Number.isFinite(r.foe.kg)&&Array.isArray(r.foe.s)&&r.foe.s.length===6&&r.foe.s.every(Number.isFinite)?r:null
 }
 function strongest(arr,first=0,count=arr.length){
  let best=-1,score=-Infinity
  for(let i=first;i<first+count&&i<arr.length;i++){
   const a=SLleague.score(arr[i]);if(a>score){score=a;best=i}
  }
  return best
 }
 function stageStarter(player){
  const p=data.pending
  if(!starter(p)||!pendingReceipt()||noSave||record())return false
  if(!Number.isInteger(player)||player<p.first||player>=p.first+p.count)return false
  const o=bag[player]
  if(!o||Number.isInteger(p.starterPick)&&player!==p.first+p.starterPick)return false
  const rival=gen()
  rival.s=rival.s.map((val,j)=>Math.round(Math.min(val, Math.max(24,o.s[j]+4))*.82))
  rival.kg=73;rival.shape=0
  if(rival.name===o.name)rival.name+='（対戦相手）'
  const pending={v:1,player,person:o.shopPersonId||null,foe:rival,step:1,deferred:false}
  if(data[key]!==undefined)return false // Unknown future schema: leave old receipt intact.
  const next=OjiShopStore.seedStarterRoom({...data,id:player,[key]:pending},player,p);delete next.pending
  const choice=OjiShopStore.selectEntrant(next,player,data.id)
  if(!choice.ok||!commit(choice.next))return false
  data=choice.next;bag=data.bag;id=player;ten=page=p.first
  return true
 }
 let booked=null,done=false,nextPaint=0,frameNo=0,drawStep=null,layer=null,liveStage=0,reviewStage=1
 function needsResume(){const r=record();return !!(r&&!r.deferred&&!data.pending&&!noSave)}
 function canResume(){return !!(record()&&!data.pending&&!noSave)}
 function resume(){
  if(!canResume())return false
  const r=record(),i=indexOf(r,bag)
  if(r.deferred||data.id!==i){
   const copy={...r,player:i,deferred:false},next={...data,id:i,[key]:copy}
   const choice=OjiShopStore.selectEntrant(next,i,id)
   if(!choice.ok||!commit(choice.next))return false
   data=choice.next;bag=data.bag
  }
  id=i;foe=data[key].foe;legacyMatchRivals.add(foe);booked=data[key]
  SLleague.practice();matchOrigin={route:'home'};tacticsOrigin=null
  fight(true,'starter')
  return true
 }
 function enter(side,fromUser){
  if(firstAfter){firstAfter=null;roomIntroDue=true}
  if(side==='starter'&&booked===record())return booked.step
  // Old saves keep the existing once-only flag. The new guide also replaces the old pop-up.
  booked=null
  if(!fromUser)return 0
  try{return localStorage.ojisanFightHelp2==='seen'?0:1}catch{return 1}
 }
 function reserveStep(step,deferred=false){
  if(!booked)return true
  const r=record()
  if(r!==booked||indexOf(r,bag)!==id||foe!==r.foe)return false
  const copy={...r,player:id,step,deferred},next={...data,[key]:copy}
  if(!commit(next))return false
  data=next;booked=copy
  return true
 }
 function leave(){
  if(mode!=='fight'||!booked)return true
  if(!reserveStep(liveStage,true))return false
  tutorialPause=false;booked=null;liveStage=0
  return true
 }
 function settled(next){
  if(!booked||!next||record()!==booked||indexOf(booked,bag)!==id||foe!==booked.foe)return next
  const clean={...next};delete clean[key]
  return clean
 }
 function committed(ok){if(ok){if(booked)firstAfter={won:!!won&&!drawn};booked=null}}
 // v85: right after the first match (win or lose) the player is guided to the room.
 // Runtime only: nothing extra is saved, and no number or reward changes.
 let firstAfter=null,roomIntroDue=false
 const firstBout=()=>firstAfter
 function trainingNote(){
  if(!firstAfter)return ''
  return '<p class="ojiFirstTrain">訓練では、<wbr>メニューを3つ選んで<wbr>肩力・脚力・体幹・体重を<wbr>伸ばせます。<wbr>レベルが上がるたびに<wbr>1回できます。</p>'
 }
 function resultNote(){
  if(!firstAfter||firstAfter.won)return ''
  return '<section class="ojiFirstLoss"><h2>負けても大丈夫！</h2><p>コインはもらえました。勝ってレベルを上げると、訓練でおじさんを鍛えられます。次はおじリウムへ行ってみよう。</p></section>'
 }
 function resultNav(invite){
  if(!firstAfter||invite)return null
  return row(btn('再戦','fight(false)')+btn('おじリウムへ ›','SLTutorial.toRoom()','big'))
 }
 function toRoom(){
  if(!firstAfter)return false
  firstAfter=null;roomIntroDue=true
  home()
  return true
 }
 // v92: the first visit to the room is a short guided tour. One spotlight at a
 // time (room features → coins → the menu → what the menu holds). While it runs,
 // every other button is held; 「スキップ」 ends it at any step.
 const tourSteps=[
  {kicker:'おじリウム',title:'おじさんを飼える部屋です',text:'迎えたおじさんは、<wbr>ここで暮らします。<wbr>できることを<wbr>順番に紹介します。'},
  {at:'[data-oji-room-entry="feed"]',kicker:'おじリウムでできること',title:'餌やり',text:'おじさんに<wbr>餌をあげられます。'},
  {at:'[data-oji-room-entry="room"]',kicker:'おじリウムでできること',title:'もようがえ',text:'家具や床を置いて、<wbr>部屋を好きに<wbr>飾れます。'},
  {at:'[data-oji-room-entry="shop"]',kicker:'おじリウムでできること',title:'ショップ',text:'<b>ガチャ</b>で<wbr>新しいおじさんを<wbr>迎えられます。<wbr>餌・家具・衣装も<wbr>ここで買えます。'},
  {at:'[data-oji-home-wallet]',kicker:'お買い物',title:'ゲーム内コイン',text:'ショップの品は<wbr><b>ゲーム内コイン</b>で<wbr>買います。<wbr>コインは試合や<wbr>ログインボーナス、<wbr>実績でもらえます。'},
  {at:'.ojiDrawerTrigger',kicker:'メニュー',title:'右上のボタンを<wbr>押してみてください',text:'',tap:true},
  {rows:['gift','login'],kicker:'メニュー',title:'プレゼントと<wbr>ログインボーナス',text:'ここで受け取れます。<wbr><b>赤い点</b>は、<wbr>受け取れるものが<wbr>ある合図です。'},
  {rows:['achievement'],kicker:'メニュー',title:'実績',text:'条件を達成すると、<wbr>コインが<wbr>もらえます。'},
  {rows:['tutorial','help'],kicker:'メニュー',title:'困ったときは',text:'チュートリアルと<wbr>遊び方は、<wbr>ここからいつでも<wbr>見直せます。',last:true}
 ]
 let tour=null
 const tourCard=(k,inMenu)=>{
  const q=tourSteps[k],dots=tourSteps.map((_,i)=>'<i'+(i===k?' class="on"':'')+'></i>').join('')
  return '<div class="ojiTourCard'+(inMenu?' ojiTourInMenu':'')+'" data-oji-tour-card role="group" aria-labelledby="ojiTourTitle">'+
   '<header class="ojiTourHead"><small>'+q.kicker+'</small><span class="ojiTourDots" aria-label="'+(k+1)+' / '+tourSteps.length+'">'+dots+'</span></header>'+
   '<h2 id="ojiTourTitle">'+q.title+'</h2>'+(q.text?'<p>'+q.text+'</p>':'')+
   '<nav class="ojiTourActions">'+(q.last?'':'<button type="button" class="ojiTourSkip" onclick="SLTutorial.closeRoomIntro()">スキップ</button>')+
   (q.tap?'':'<button type="button" class="ojiTourNext" onclick="SLTutorial.tourNext()">'+(q.last?'はじめる':'次へ')+' <span aria-hidden="true">›</span></button>')+'</nav></div>'
 }
 // Only the tour's own card (and, at the menu step, the menu button) can be used.
 function tourGuard(e){
  if(!tour)return
  // Never leave the screen held: if the room was redrawn or left, the tour ends.
  if(mode!=='home'||!tour.layer.isConnected||tourSteps[tour.k]?.rows&&!ui.querySelector('[data-oji-tour-card]')){closeRoomIntro();return}
  const t=e.target,q=tourSteps[tour.k]
  if(e.type==='keydown'&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeRoomIntro();return}
  if(t?.closest?.('[data-oji-tour-card]'))return
  if(q?.tap&&t?.closest?.('[data-oji-tour-hit]')){if(e.type==='click'){e.preventDefault();e.stopImmediatePropagation();tourOpenMenu()}return}
  if(e.type==='keydown'&&e.key==='Tab')return
  e.preventDefault?.();e.stopImmediatePropagation?.()
 }
 const guarded=['pointerdown','pointerup','click','dblclick','contextmenu','keydown','cancel']
 function tourPlace(){
  if(!tour||!tour.layer)return
  const q=tourSteps[tour.k],ring=tour.layer.querySelector('.ojiTourRing'),hit=tour.layer.querySelector('[data-oji-tour-hit]')
  const target=q.at?ui.querySelector(q.at):null
  if(!target){ring.hidden=true;hit.hidden=true;tour.layer.dataset.spot='none';return}
  // On PC the game box is zoomed (OjiDesk.scale); screen pixels are divided back.
  const r=target.getBoundingClientRect(),o=tour.layer.getBoundingClientRect(),pad=6,z=(typeof OjiDesk!=='undefined'&&OjiDesk.scale?.())||1
  for(const n of [ring,hit])Object.assign(n.style,{left:((r.left-o.left)/z-pad)+'px',top:((r.top-o.top)/z-pad)+'px',width:(r.width/z+pad*2)+'px',height:(r.height/z+pad*2)+'px'})
  ring.hidden=false;hit.hidden=!q.tap;tour.layer.dataset.spot='on'
  // The card sits on the far side of the screen from the highlighted button.
  tour.layer.dataset.card=r.top+r.height/2-o.top>o.height*.5?'top':'bottom'
 }
 function tourShow(){
  const q=tourSteps[tour.k]
  if(q.rows)return tourMenuStep()
  const layer=tour.layer
  layer.querySelector('.ojiTourSlot').innerHTML=tourCard(tour.k,false)
  tourPlace()
  ;(layer.querySelector('.ojiTourNext')||layer.querySelector('.ojiTourSkip'))?.focus?.({preventScroll:true})
 }
 function tourMenuStep(){
  const box=ui.querySelector('dialog.ojiRightDrawer')
  if(!box)return closeRoomIntro()
  const q=tourSteps[tour.k]
  box.classList.add('ojiTouring')
  for(const n of box.querySelectorAll('[data-oji-menu-item]'))n.classList.toggle('ojiTourLit',q.rows.includes(n.dataset.ojiMenuItem))
  box.querySelector('[data-oji-tour-card]')?.remove()
  const holder=box.querySelector('.ojiDrawerBody')||box
  holder.insertAdjacentHTML('beforeend',tourCard(tour.k,true))
  // The first lit row is brought to the top; the card is centred on the game screen (v97).
  box.querySelector('.ojiDrawerRow.ojiTourLit')?.scrollIntoView?.({block:'start'})
  tourCentre()
  box.querySelector('[data-oji-tour-card] .ojiTourNext')?.focus?.({preventScroll:true})
 }
 function tourCentre(){
  // Worked out from the menu's resting position, so it is right even while the menu slides in.
  const box=ui.querySelector('dialog.ojiRightDrawer'),card=box?.querySelector('[data-oji-tour-card]')
  if(!card)return
  const z=(typeof OjiDesk!=='undefined'&&OjiDesk.scale?.())||1,u=ui.getBoundingClientRect()
  const left=parseFloat(getComputedStyle(box).left),mid=(Number.isFinite(left)?left:0)+box.offsetWidth/2
  card.style.width=Math.min(u.width/z*.94,440).toFixed(0)+'px'
  card.style.transform='translateX(calc(-50% + '+((u.left+u.width/2)/z-mid).toFixed(1)+'px))'
 }
 function tourOpenMenu(){
  if(!tour)return
  const trigger=ui.querySelector('.ojiDrawerTrigger')
  tour.layer.hidden=true;tour.layer.querySelector('.ojiTourSlot').innerHTML=''
  if(!trigger||!OjiDrawer.open(trigger)){closeRoomIntro();return}
  const box=ui.querySelector('dialog.ojiRightDrawer')
  if(box)for(const k of guarded)box.addEventListener(k,tourGuard,true)
  tour.k++;tourShow()
 }
 function tourNext(){
  if(!tour)return
  if(tourSteps[tour.k].last)return closeRoomIntro()
  OjiUIFeedback.cue?.('uiForward')
  tour.k++;tourShow()
 }
 function roomTour(){
  if(tour||mode!=='home')return
  const layer=document.createElement('section')
  layer.className='ojiTour';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-labelledby','ojiTourTitle')
  layer.innerHTML='<div class="ojiTourShade"></div><div class="ojiTourRing" hidden></div><button type="button" class="ojiTourHit" data-oji-tour-hit aria-label="メニューを開く" hidden></button><div class="ojiTourSlot"></div>'
  ui.appendChild(layer)
  tour={k:0,layer,place:()=>{tourPlace();tourCentre()}}
  for(const k of guarded)document.addEventListener(k,tourGuard,true)
  addEventListener('resize',tour.place)
  OjiUIFeedback.cue?.('uiDrawerOpen')
  tourShow()
 }
 function roomIntro(){
  if(mode!=='home')return
  if(!roomIntroDue&&!firstAfter)return
  roomIntroDue=false;firstAfter=null
  roomTour()
 }
 function closeRoomIntro(){
  if(!tour)return
  const t=tour;tour=null
  for(const k of guarded)document.removeEventListener(k,tourGuard,true)
  removeEventListener('resize',t.place)
  const box=ui.querySelector?.('dialog.ojiRightDrawer')
  if(box){
   for(const k of guarded)box.removeEventListener(k,tourGuard,true)
   box.classList.remove('ojiTouring');box.querySelector('[data-oji-tour-card]')?.remove()
   for(const n of box.querySelectorAll('.ojiTourLit'))n.classList.remove('ojiTourLit')
   OjiDrawer.close(true,false)
  }
  t.layer.remove();OjiUIFeedback.cue?.('uiDrawerClose')
 }
 function homeFight(){return canResume()?resume():SLleague.menu()}
 function clearRoute(m){
  if(mode==='fight'&&m!=='fight'){
   tutorialPause=false;liveStage=0;layer=null
  }
 }
 const pageTitle=['','<span class="ojiTutorPhrase">ぶつかりおじさんの</span><wbr><span class="ojiTutorPhrase">動かし方</span>','<span class="ojiTutorPhrase">相手の体幹ゲージを</span><wbr><span class="ojiTutorPhrase">削ってぶっ倒せ！</span>']
 const nav=(step,preview)=>{
  const call=preview?'SLTutorial.reviewMove':'SLTutorial.move'
  const back=step===2?'<button type="button" onclick="'+call+'(1)" class="ojiTutorQuiet">戻る</button>':
   '<button type="button" class="ojiTutorQuiet" onclick="'+(preview?'OjiChrome.returnTutorial()':'SLTutorial.later()')+'">'+(preview?'設定へ戻る':'あとで見る')+'</button>'
  return '<nav class="ojiTutorActions" aria-label="チュートリアルの操作">'+back+
   '<button type="button" class="ojiTutorNext'+(step===2&&!preview?' ojiTutorStart':'')+'" onclick="'+(step===1?call+'(2)':preview?'OjiChrome.returnTutorial()':'beginAfterGuide()')+'" data-tutor-next>'+
   (step===1?'次へ <span aria-hidden="true">›</span>':preview?'設定に戻る':'試合開始 <span aria-hidden="true">›</span>')+'</button></nav>'
 }
 function ownUltimate(preview){
  const o=preview?bag[id]:P?.o,i=o?ultimateOf(o):0,item=ultimates[i]
  if(!item)return ''
  return '<div id="ojiTutorMyMove" class="ojiTutorOwn" role="region" aria-label="あなたのアルティメット" hidden onkeydown="if(event.key===&quot;Escape&quot;){event.stopPropagation();event.preventDefault();SLTutorial.you(this,false)}"><div class="ojiTutorOwnHead">'+
   '<span>'+ultraIcon(i)+'</span><div><small>'+(o?escapeFighter(o.name)+'のアルティメット':'アルティメットの見本')+'</small><strong>'+escapeFighter(item.name)+'</strong></div></div><p>'+escapeFighter(item.hint)+'</p>'+
   '<button type="button" onclick="SLTutorial.you(this,false)">閉じる</button></div>'
 }
 function you(trigger,show){
  const root=trigger?.closest?.('.ojiTutor'),panel=root?.querySelector?.('.ojiTutorOwn'),button=root?.querySelector?.('[data-tutor-mine]')
  if(!panel||!button||root.dataset.step!=='1'||panel.hidden===!show)return
  panel.hidden=!show;button.setAttribute('aria-expanded',String(show))
  OjiUIFeedback.cue(show?'uiDrawerOpen':'uiDrawerClose')
  ;(show?panel.querySelector('button'):button)?.focus?.({preventScroll:true})
 }
 function body(step,preview){
  const keyboard=typeof OjiDesk!=='undefined'&&OjiDesk.large()&&OjiDesk.supportsKeyboard()&&!(typeof matchMedia==='function'&&matchMedia('(any-pointer:coarse)').matches)
  const controls=step===1?'<svg class="ojiTutorLeader" aria-hidden="true"></svg>'+
   '<div class="fightStick ojiTutorJoystick" aria-hidden="true"><span></span></div>'+
   '<div class="ojiTutorNote" data-tutor-note="move"><b>'+ (keyboard?'WASDで移動':'スワイプして移動') +'</b><small>'+ (keyboard?'方向キーでも<wbr>移動':'左側を<wbr>なぞる') +'</small></div>'+
   '<div class="ojiTutorNote" data-tutor-note="ult"><b>アルティメット</b><small><span class="ojiTutorKeep">おじ固有の必殺技。</span><br><span class="ojiTutorKeep">光ったら'+(keyboard?'クリック（Q）':'タップ')+'。</span></small><button type="button" data-tutor-mine aria-controls="ojiTutorMyMove" aria-expanded="false" onclick="SLTutorial.you(this,this.getAttribute(&quot;aria-expanded&quot;)!==&quot;true&quot;)">あなたの場合</button></div>'+ownUltimate(preview)+
   '<div class="ojiTutorNote" data-tutor-note="def"><b>'+ (keyboard?'右クリックで回避（Z）':'タップで回避') +'</b><small>'+ (keyboard?'右長押しで<wbr>ガード（Space）':'長押しで<wbr>ガード') +'</small></div>'+
   '<div class="ojiTutorNote" data-tutor-note="hit"><b>'+ (keyboard?'左クリックで攻撃（X）':'タップで攻撃') +'</b><small>長押しして<wbr>離すと<wbr>溜め攻撃</small></div>':
   '<div class="ojiTutorMeter" data-meter="enemy"><span>相手の体幹</span></div><div class="ojiTutorMeter" data-meter="player"><span>自分の体幹</span></div>'+
   '<div class="ojiTutorLesson"><p>体幹が0で<wbr>膝をついた相手に、<wbr>もう一押し。</p><p class="ojiTutorExtra">攻撃を受けると<wbr>自分の体幹が減ります。<br>自分の攻撃を<wbr>かわされたときも、<wbr>大きく減ります。</p><p class="ojiTutorTip">コツ：連打は<wbr>空振りしやすい。<wbr>相手が動いた後に、<wbr>近づいて1発。</p></div>'
  return '<header class="ojiTutorHead"><small>初戦ガイド <span>0'+step+' / 02</span>'+ (preview?' <em>見本</em>':'')+'</small><h2 id="ojiTutorTitle">'+pageTitle[step]+'</h2></header>'+controls+nav(step,preview)
 }
 function guide(step){return '<section id="ojiTutor" class="ojiTutor" data-step="'+step+'" role="dialog" aria-modal="true" aria-labelledby="ojiTutorTitle">'+body(step,false)+'</section>'}
 function mark(tutor,step){
  if(!tutor)return
  tutor.dataset.step=String(step);tutor.innerHTML=body(step,tutor.classList.contains('ojiTutorSample'))
  tutor.querySelector?.('[data-tutor-next]')?.focus?.({preventScroll:true})
 }
 function layerForFight(){
  const n=$('#ojiTutor')
  return n&&mode==='fight'&&tutorialPause?n:null
 }
 function lock(s){
  for(const key of ['#shoulderAction','#defenseAction','#ultraAction','.ojiFloatingNav']){
   const n=ui.querySelector?.(key);if(n){n.inert=s;if(s)n.setAttribute?.('aria-hidden','true');else n.removeAttribute?.('aria-hidden')}
  }
 }
 function initial(step){
  liveStage=step;invalidate();lock(!!step)
  if(step)layerForFight()?.querySelector?.('[data-tutor-next]')?.focus?.({preventScroll:true})
 }
 function move(step){
  if(!layerForFight()||![1,2].includes(step)||step===liveStage||!reserveStep(step))return
  liveStage=step
  OjiUIFeedback.cue(step===1?'uiBack':'uiForward')
  mark(layerForFight(),step);invalidate()
 }
 function after(){
  if(mode!=='fight'||!tutorialPause||liveStage!==2||!reserveStep(0))return false
  liveStage=0;lock(false);layerForFight()?.remove?.();layer=null
  return true
 }
 function later(){
  if(!layerForFight()||liveStage!==1||!leave())return
  home()
 }
 function invalidate(){done=false;nextPaint=0;frameNo=0;drawStep=null}
 function bounds(node,base){const r=OjiDesk.logicalRect(node);return r?.width&&r.height?{x:r.left-base.left+r.width*.5,y:r.top-base.top+r.height*.5,w:r.width,h:r.height}:null}
 function set(x,n,y){if(x&&Number.isFinite(n))x.style.setProperty(y,n.toFixed(2)+'px')}
 // v80: the menu sample is a narrow card (drawer / dialog), not the fight screen.
 // Each note is sized to its own label, the three button notes are stacked under the heading
 // without touching each other, and the stick with its note takes the free space on the left
 // (or, if there is none, the free band under the notes). Nothing here runs in the real guide.
 function sampleStep1(root,b,w,h,top,compact=false){
  // compact (v81): 1 = very short card: tighter notes, the move note on one row, every line still shown.
  // 2 = only if even that cannot fit: the small second lines of the move, guard and attack notes are hidden.
  compact=+compact||0
  root.dataset.tight=String(compact)
  const ref=root.parentElement,svg=root.querySelector('.ojiTutorLeader'),sc=OjiDesk.scale?.()||1,gap=6,edge=7
  const textW=n=>{if(!n)return 0;const t=document.createRange?.();t?.selectNodeContents?.(n);return t?t.getBoundingClientRect().width/sc:n.scrollWidth}
  const padOf=n=>{const c=getComputedStyle(n);return parseFloat(c.paddingLeft)+parseFloat(c.paddingRight)+parseFloat(c.borderLeftWidth)+parseFloat(c.borderRightWidth)+2}
  const over=(p,q,m=0)=>p&&q&&p.x-p.w*.5<q.x+q.w*.5+m&&p.x+p.w*.5+m>q.x-q.w*.5&&p.y-p.h*.5<q.y+q.h*.5+m&&p.y+p.h*.5+m>q.y-q.h*.5
  const head=bounds(root.querySelector('.ojiTutorHead'),b),nav=bounds(root.querySelector('.ojiTutorActions'),b)
  const ceil=nav?nav.y-nav.h*.5-gap:h-52
  const headBottom=head?head.y+head.h*.5+gap:top+58
  const m=root.querySelector('[data-tutor-note="move"]'),stick=root.querySelector('.ojiTutorJoystick')
  if(stick)stick.style.removeProperty('width')
  const mw=Math.min(w-edge*2,textW(m?.querySelector('b'))+(compact===1?5+textW(m?.querySelector('small')):0)+(m?padOf(m):16))
  set(m,mw,'--ft-w')
  const mh=OjiDesk.logicalRect(m)?.height||40
  let placed=[],rows=[],floor=headBottom+2
  // The three button notes, stacked top to bottom beside their buttons. widen: use the free width so notes get shorter.
  // start: where the stack may begin (lower when a band is kept free above it for the move note).
  const layNotes=(widen,start)=>{
   placed=[];rows=[];floor=start
   for(const k of ['ult','def','hit']){
    const r=bounds(ref.querySelector('[data-demo="'+k+'"]'),b),item=root.querySelector('[data-tutor-note="'+k+'"]')
    if(!r||!item)continue
    // v81: the ultimate note's two phrases (what it is / when to press) each keep one line, so the width covers the longer one.
    const room=r.x-r.w*.5-12-edge,need=Math.max(textW(item.querySelector('b')),...[...item.querySelectorAll('small .ojiTutorKeep')].map(textW),compact===1?textW(item.querySelector('small')):0)+padOf(item)
    const base=k==='ult'&&room>=180?140:97 // wide (PC) cards: the ultimate note keeps its text on two lines
    const nw=widen?Math.max(Math.min(room,Math.max(need,150)),Math.min(need,room)):Math.max(Math.min(room,Math.max(need,base)),Math.min(need,room))
    item.dataset.wrap=need>room?'1':'0'
    set(item,nw,'--ft-w')
    const height=OjiDesk.logicalRect(item)?.height||43
    const nx=Math.max(edge,r.x-r.w*.5-12-nw),ny=Math.max(floor,r.y-height*.5)
    set(item,nx,'--ft-x');set(item,ny,'--ft-y')
    const at=bounds(item,b);if(!at)continue
    placed.push(at);rows.push([at,r]);floor=at.y+at.h*.5+gap
   }
   return floor-gap<=ceil+.5
  }
  // Left edge of the notes that share a band, so the stick stays clear of them.
  const limit=(y0,y1)=>Math.min(w-edge,...placed.filter(q=>q.y+q.h*.5+gap>y0&&q.y-q.h*.5-gap<y1).map(q=>q.x-q.w*.5-gap))
  const ok=q=>q.y-q.h*.5>=headBottom-.5&&q.y+q.h*.5<=ceil+.5&&q.x-q.w*.5>=edge-.5&&q.x+q.w*.5<=w-edge+.5&&!placed.some(p=>over(q,p,gap-1))
  const fits=([cx,cy,mx,my],R)=>{const mb={x:mx+mw*.5,y:my+mh*.5,w:mw,h:mh},sb={x:cx,y:cy,w:R*2,h:R*2};return ok(mb)&&ok(sb)&&!over(mb,sb,2)}
  // Candidate spots: the usual ones first (they match the real guide), then every height from top to bottom,
  // with the note above, below or to the right of the stick.
  const search=(R,usual)=>{
   const spot=(cy,side)=>{
    const cx=Math.max(edge+R,Math.min(w*.235,limit(cy-R,cy+R)-R))
    if(side==='right')return [cx,cy,cx+R+gap,cy-mh*.5,'right']
    const below=side==='below',my=below?cy+R+gap:cy-R-gap-mh
    const mx=Math.max(edge,Math.min(w-edge-mw,cx-mw*.5,limit(my,my+mh)-mw))
    return [cx,cy,mx,my,side]
   }
   const tries=[]
   if(usual){for(const cy of [h*.736,h*.70,h*.66,h*.77])tries.push(spot(cy,'above'),spot(cy,'below'));tries.push(spot(floor-gap-R,'below'))}
   for(const side of ['above','below','right'])for(let cy=ceil-R;cy>=headBottom+R;cy-=3)tries.push(spot(cy,side))
   return tries.find(t=>fits(t,R))
  }
  const R0=(OjiDesk.logicalRect(stick)?.width||58)*.5
  let R=R0,pick=null
  // Short cards: try the usual layout, then wider notes, then a free band for the move note above the stack,
  // and only then a smaller stick.
  const plans=[[false,headBottom+2,true],[true,headBottom+2,false],[true,headBottom+mh+gap+2,false],[false,headBottom+mh+gap+2,false]]
  for(const [widen,start,usual] of plans){if(layNotes(widen,start)&&(pick=search(R,usual)))break}
  if(!pick){
   for(const [widen,start] of plans.slice(1)){
    R=R0;stick?.style.removeProperty('width')
    if(!layNotes(widen,start))continue
    while(!pick&&R>17&&stick){R-=3;stick.style.width=(R*2).toFixed(1)+'px';pick=search(R,false)}
    if(pick)break
   }
  }
  if(!pick&&compact<2)return sampleStep1(root,b,w,h,top,compact+1)
  if(!pick){layNotes(true,headBottom+2);pick=[edge+R,ceil-R,edge+R*2+gap,ceil-R-mh*.5,'right']}
  const curve=[],dot=[]
  for(const [at,r] of rows){
   const l=at.x+at.w*.5+3,rx=r.x-r.w*.5-3
   curve.push('M'+l.toFixed(1)+' '+at.y.toFixed(1)+'H'+Math.max(l+2,rx-6).toFixed(1)+'L'+rx.toFixed(1)+' '+r.y.toFixed(1))
   dot.push('<circle cx="'+rx.toFixed(1)+'" cy="'+r.y.toFixed(1)+'" r="2"/>')
  }
  const [cx,cy,mx,my,side]=pick,below=side==='below'
  set(root,cx,'--ft-stick-x');set(root,cy,'--ft-stick-y')
  set(m,mx,'--ft-x');set(m,my,'--ft-y')
  const mb=bounds(m,b)
  if(mb){
   const lx=Math.max(mb.x-mb.w*.5+8,Math.min(mb.x+mb.w*.5-8,cx))
   curve.push(side==='right'?'M'+(mb.x-mb.w*.5-3).toFixed(1)+' '+cy.toFixed(1)+'L'+(cx+R+1).toFixed(1)+' '+cy.toFixed(1):below?'M'+lx.toFixed(1)+' '+(mb.y-mb.h*.5-3).toFixed(1)+'L'+cx.toFixed(1)+' '+(cy+R+1).toFixed(1):'M'+lx.toFixed(1)+' '+(mb.y+mb.h*.5+3).toFixed(1)+'L'+cx.toFixed(1)+' '+(cy-R-1).toFixed(1))
  }
  root.dataset.later='0'
  if(svg){svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.innerHTML='<path d="'+curve.join(' ')+'"/>'+dot.join('')}
 }
 function layout(root,preview,g=null){
  if(!root)return
  const b=OjiDesk.logicalRect(root)
  if(!b?.width||!b.height)return
  const w=b.width,h=b.height,top=preview?h*.092:(OjiDesk.logicalRect(ui.querySelector?.('.boutHUD'))?.bottom||b.top+h*.09)-b.top
  set(root,top+9,'--ft-head');set(root,w*.235,'--ft-stick-x');set(root,h*.736,'--ft-stick-y')
  if(root.dataset.step==='1'&&preview){sampleStep1(root,b,w,h,top);return}
  if(root.dataset.step==='1'){
   const ref=preview?root.parentElement:ui,svg=root.querySelector('.ojiTutorLeader')
   const points=[['ult','#ultraAction',w*.855,h*.43],['def','#defenseAction',w*.826,h*.61],['hit','#shoulderAction',w*.839,h*.772]]
   const curve=[],dot=[],nw=Math.max(97,w*.265),placed={}
   // v79: own fighter's screen box (phone only), so the ult note does not hide it.
   const base1=OjiDesk.logicalRect(cv),own=!preview&&!OjiDesk.large()&&g?.bodies?.[0]&&base1?.width?g.bodies[0]:null
   const self=own?{x:base1.left-b.left+own.x*base1.width/W,top:base1.top-b.top+own.top*base1.height/H,bottom:base1.top-b.top+own.bottom*base1.height/H}:null
   if(self)self.half=Math.max(16,(self.bottom-self.top)*.3)
   for(const [k,id,x,y] of points){
    const r=bounds(ref.querySelector(preview?'[data-demo="'+k+'"]':id),b)||{x,y,w:w*.17}
    const item=root.querySelector('[data-tutor-note="'+k+'"]')
    if(!item)continue
    let iw=nw
    set(item,iw,'--ft-w')
    if(k==='ult'&&!OjiDesk.large()){
     // v82: the ultimate note keeps its two phrases (what it is / when to press) on one line each, as in the v81 sample.
     const sc=OjiDesk.scale?.()||1,textW=n=>{const t=document.createRange?.();t?.selectNodeContents?.(n);return t?t.getBoundingClientRect().width/sc:n.scrollWidth}
     const c=getComputedStyle(item),pad=parseFloat(c.paddingLeft)+parseFloat(c.paddingRight)+parseFloat(c.borderLeftWidth)+parseFloat(c.borderRightWidth)+2
     const need=Math.max(...[...item.querySelectorAll('small .ojiTutorKeep')].map(textW))+pad
     iw=Math.max(nw,Math.min(need,r.x-r.w*.5-19));item.dataset.wrap=need>iw+.5?'1':'0';set(item,iw,'--ft-w')
    }
    const height=OjiDesk.logicalRect(item)?.height||43
    let nx=Math.max(7,r.x-r.w*.5-iw-12),ny=Math.max(top+58,Math.min(h-height-52,r.y-height*.5)),above=false
    if(k==='ult'&&self&&nx<self.x+self.half&&nx+iw>self.x-self.half&&ny<self.bottom&&ny+height>self.top){
     // Beside the button it would cover the player's own oji: sit above the button instead.
     nx=Math.max(7,Math.min(w-iw-7,r.x-iw*.5));ny=Math.max(top+58,r.y-(r.h||r.w)*.5-height-12);above=true
    }
    set(item,nx,'--ft-x');set(item,ny,'--ft-y')
    const at=bounds(item,b);placed[k]=at
    if(at&&above){
     const ax=Math.max(at.x-at.w*.5+8,Math.min(at.x+at.w*.5-8,r.x)),ty=r.y-(r.h||r.w)*.5-3
     curve.push('M'+ax.toFixed(1)+' '+(at.y+at.h*.5+3).toFixed(1)+'V'+ty.toFixed(1))
     dot.push('<circle cx="'+ax.toFixed(1)+'" cy="'+ty.toFixed(1)+'" r="2"/>')
    }else if(at){
     const l=at.x+at.w*.5+3,rx=r.x-r.w*.5-3
     curve.push('M'+l.toFixed(1)+' '+at.y.toFixed(1)+'H'+Math.max(l+2,rx-6).toFixed(1)+'L'+rx.toFixed(1)+' '+r.y.toFixed(1))
     dot.push('<circle cx="'+rx.toFixed(1)+'" cy="'+r.y.toFixed(1)+'" r="2"/>')
    }
   }
   const m=root.querySelector('[data-tutor-note="move"]')
   const cx=w*.235,cy=h*.736
   const mx=Math.max(8,cx-Math.min(74,w*.22))
   set(m,mx,'--ft-x');set(m,cy-Math.max(73,h*.108),'--ft-y');set(m,Math.min(148,w*.44),'--ft-w')
   let mb=bounds(m,b)
   // v79: narrow phones: the move note must not run into the dodge note beside it.
   const over=(p,q)=>p&&q&&p.x-p.w*.5<q.x+q.w*.5&&p.x+p.w*.5>q.x-q.w*.5&&p.y-p.h*.5<q.y+q.h*.5&&p.y+p.h*.5>q.y-q.h*.5
   for(const k of ['def','hit']){
    const q=placed[k]
    if(!over(mb,q))continue
    const t=document.createRange?.(),label=m.querySelector('b');t?.selectNodeContents?.(label)
    const need=(t&&label?t.getBoundingClientRect().width/(OjiDesk.scale?.()||1):88)+14
    set(m,Math.max(need,q.x-q.w*.5-6-mx),'--ft-w');mb=bounds(m,b)
   }
   if(mb)curve.push('M'+cx.toFixed(1)+' '+(mb.y+mb.h*.5+4).toFixed(1)+'V'+(cy-37).toFixed(1))
   if(svg){svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.innerHTML='<path d="'+curve.join(' ')+'"/>'+dot.join('')}
   // v79: keep the bottom row off the player's own gauge and its 体幹 caption (short phones).
   root.dataset.later='0';root.style.removeProperty('--ft-nav-r1')
   const pe=g?.player
   if(!preview&&!OjiDesk.large()&&pe?.outer&&base1?.width){
    const rX=base1.width/W,rY=base1.height/H,ox=base1.left-b.left,oy=base1.top-b.top,gy=oy+pe.y*rY
    const gl=ox+pe.outer[0]*rX-46,gr=ox+pe.outer[1]*rX+4,zone={x:(gl+gr)*.5,y:gy,w:gr-gl,h:24}
    const nav=bounds(root.querySelector('.ojiTutorActions'),b),quiet=bounds(root.querySelector('.ojiTutorQuiet'),b),next=bounds(root.querySelector('.ojiTutorNext'),b)
    if(nav&&over(quiet,zone)){
     set(root,nav.y+nav.h*.5-(gy-zone.h*.5-6),'--ft-later-up');root.dataset.later='1'
     // The lifted button must not touch the notes beside it: narrow them from the left, keeping the leader end.
     const lq=bounds(root.querySelector('.ojiTutorQuiet'),b),pad=v=>v&&{x:v.x,y:v.y,w:v.w+12,h:v.h+12}
     for(const k of ['hit','def']){
      const q=placed[k],note=root.querySelector('[data-tutor-note="'+k+'"]')
      if(!lq||!note||!over(pad(lq),q))continue
      const t=document.createRange?.(),label=note.querySelector('b');t?.selectNodeContents?.(label)
      const need=(t&&label?t.getBoundingClientRect().width/(OjiDesk.scale?.()||1):80)+14,right=q.x+q.w*.5
      const nw2=Math.max(need,right-(lq.x+lq.w*.5+8))
      if(nw2<q.w){set(note,right-nw2,'--ft-x');set(note,nw2,'--ft-w');placed[k]=bounds(note,b)}
     }
    }
    if(next&&over(next,zone))set(root,Math.max(4,w*.05-(gr-(next.x-next.w*.5))),'--ft-nav-r1')
   }
   // v79: PC: the heading goes under the opponent gauge in the upper center, not across it.
   if(!preview&&OjiDesk.large()&&g?.enemy&&base1?.width)set(root,Math.max(top+9,base1.top-b.top+g.enemy.y*base1.height/H+22),'--ft-head')
  }else{
   const base=OjiDesk.logicalRect(cv),shape=preview||!g||!base?.width||!base.height?null:{x:base.left-b.left,y:base.top-b.top,rX:base.width/W,rY:base.height/H}
   const pcStep2=!preview&&OjiDesk.large()
   if(pcStep2){
    const enemy=root.querySelector('[data-meter="enemy"]')
    const y=shape&&g?.enemy?shape.y+g.enemy.y*shape.rY:h*.23
    const ring=(bounds(enemy,b)?.h||21)*.5,caption=bounds(enemy?.querySelector('span'),b)?.h||16
    // The opponent meter now occupies the upper-center rail on PC. Read that
    // real rail and reserve space for its caption before placing the lesson title.
    set(root,Math.max(top+13,y+ring+5+caption+13),'--ft-head')
   }
   const titleBox=bounds(root.querySelector('.ojiTutorHead'),b)
   const titleBottom=titleBox?titleBox.y+titleBox.h*.5:top+58
   // The gauge outline tracks the real bar, but its caption may go under it
   // if the upper position would cover the lesson heading.
   let enemyLower=titleBottom
   for(const [name,fx,fy,fw] of [['enemy',.44,.34,.26],['player',.50,.895,.49]]){
    const e=g?.[name],n=root.querySelector('[data-meter="'+name+'"]')
    const y=shape&&e?shape.y+e.y*shape.rY:h*fy
    set(n,shape&&e?shape.x+e.mid*shape.rX:w*fx,'--ft-mx')
    set(n,y,'--ft-my')
    set(n,shape&&e?(e.outer[1]-e.outer[0])*shape.rX+8:w*fw,'--ft-mw')
    if(name==='enemy'&&n){
     const meterH=bounds(n,b)?.h||21,tagH=bounds(n.querySelector('span'),b)?.h||16
     const under=pcStep2||y-meterH*.5-tagH-7<titleBottom+5
     n.dataset.labelBelow=under?'1':'0'
     enemyLower=y+meterH*.5+(under?tagH+7:0)
    }
   }
   const want=Math.max(titleBottom+12,enemyLower+12)
   let lessonTop=Math.min(h*.70,Math.max(h*.36,want))
   // v79: keep the lesson panel off both fighters. PC: a left column beside them.
   // Phone: under them, left of the (dimmed) action buttons, above the nav row.
   const lesson=root.querySelector('.ojiTutorLesson')
   const bodies=shape&&g?.bodies?g.bodies.map(o=>({x:shape.x+o.x*shape.rX,top:shape.y+o.top*shape.rY,bottom:shape.y+o.bottom*shape.rY})):null
   if(lesson&&bodies&&!preview){
    if(pcStep2){
     // Only a fighter level with the panel matters; one standing above it stays visible anyway.
     const span=(bounds(lesson,b)?.h||110)*1.7,near=bodies.filter(o=>o.bottom>lessonTop-8&&o.top<lessonTop+span)
     const edge=near.length?Math.min(...near.map(o=>o.x))-Math.max(64,w*.05):w*.92
     set(root,Math.min(w*.62,Math.max(w*.08,w-edge)),'--ft-lr')
    }else{
     const pads=['#shoulderAction','#defenseAction','#ultraAction'].map(id=>bounds(ui.querySelector(id),b)).filter(Boolean)
     const hit=bounds(ui.querySelector('#shoulderAction'),b),feet=Math.max(...bodies.map(o=>o.bottom))
     const navBox=bounds(root.querySelector('.ojiTutorActions'),b),navH=navBox?.h||48
     const meter=root.querySelector('[data-meter="player"]'),mb=bounds(meter,b),mt=bounds(meter?.querySelector('span'),b)
     // Bottom nav row (same place as step 1) unless it would sit on the highlighted own gauge (short phones).
     const meterTop=Math.min(mb?mb.y-mb.h*.5:h,mt?mt.y-mt.h*.5:h),meterBottom=mb?mb.y+mb.h*.5:h-70
     const compact=h-7-navH<meterBottom+4
     root.dataset.compact=compact?'1':'0'
     if(!compact){
      if(pads.length)set(root,Math.min(w*.45,Math.max(w*.07,w-(Math.min(...pads.map(r=>r.x-r.w*.5))-8))),'--ft-lr')
      const lh=bounds(lesson,b)?.h||120
      lessonTop=Math.max(lessonTop,Math.min(h-7-navH-lh-10,feet+10))
     }else{
      // Short phone: the lesson may pass over the dimmed dodge/ult buttons (inactive in step 2),
      // and the nav row sits right under it, left of the attack button, above the own gauge.
      set(root,w*.07,'--ft-lr')
      const lh=bounds(lesson,b)?.h||110
      const room=Math.min(hit?hit.y-hit.h*.5-6:h,meterTop-8-navH-8)
      lessonTop=Math.max(lessonTop,Math.min(room-lh,feet+8))
      set(root,lessonTop+lh+8,'--ft-nav-top')
      if(hit)set(root,Math.max(w*.05,w-(hit.x-hit.w*.5-8)),'--ft-nav-r')
     }
    }
   }
   set(root,lessonTop,'--ft-lesson')
  }
 }
 function frozen(now){
  if(!tutorialPause||mode!=='fight')return false
  const cur=layerForFight()
  if(!cur)return false
  if(!done||now>=nextPaint&&frameNo<5){
   done=true;frameNo++;nextPaint=now+(frameNo<3?170:420)
   if(!hudFacesDone){
    const p=$('#hudFaceyou'),e=$('#hudFaceenemy')
    if(p?.getContext&&e?.getContext)hudFacesDone=ringScene.fighterHeads(p,e)
   }
   ringScene.draw(0,false);layout(cur,false,ringScene.gaugeProof())
  }else if(drawStep!==liveStage||cur!==layer)layout(cur,false,ringScene.gaugeProof())
  layer=cur;drawStep=liveStage
  return true
 }
 const art='<svg class="ojiTutorMockArt" viewBox="0 0 400 680" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ojiMockFloor" x2="0" y2="1"><stop stop-color="#1b3b4d"/><stop offset="1" stop-color="#10151e"/></linearGradient></defs><path fill="#090f1b" d="M0 0h400v680H0z"/><path fill="url(#ojiMockFloor)" d="M0 170l218-58 182 60v508H0z"/><path fill="none" stroke="#49697d" stroke-width="1.5" d="M0 264l400-34M0 370l400-71M0 480l400-108M105 680l66-551m115 551l-40-553"/><ellipse cx="202" cy="370" rx="168" ry="104" fill="none" stroke="#b49861" stroke-width="2" opacity=".75"/><g fill="#272b35" stroke="#bbcddc" stroke-width="1.7"><path d="M166 322q-18 15-19 69l-7 58 19 1 10-50 12-1 11 50 19-1-7-61q-2-51-23-65l-3-5h-9z"/><ellipse cx="174" cy="304" rx="12" ry="16" fill="#b38770"/><path d="M230 272q-19 14-19 59l-7 52 14 1 11-42 12-1 11 42 15-1-7-52q-2-46-20-58z"/><ellipse cx="235" cy="260" rx="10" ry="14" fill="#ae7e66"/></g></svg>'
 function previewMarkup(){
  reviewStage=1
  const icons=[['ult',ultraIcon(0)],['def',defenseIcon],['hit',attackIcon]].map(([k,v])=>'<span class="ojiTutorDemo" data-demo="'+k+'" aria-hidden="true">'+v+'</span>').join('')
  return '<div class="ojiTutorMock">'+art+icons+'<div class="ojiTutorDemoBars" aria-hidden="true"></div><section class="ojiTutor ojiTutorSample" data-step="1">'+body(1,true)+'</section></div>'
 }
 function reviewMove(step){if(![1,2].includes(step))return;const node=ui.querySelector('.ojiTutorSample');if(!node||reviewStage===step)return;reviewStage=step;OjiUIFeedback.cue(step===1?'uiBack':'uiForward');mark(node,step);refreshPreview()}
 // v80: the sample card is drawn before its drawer/dialog has its final size, so lay it out
 // again whenever the card itself changes size (also after the opening animation).
 function refreshPreview(){
  const node=ui.querySelector('.ojiTutorSample'),card=node?.parentElement
  if(!node)return
  layout(node,true)
  if(card&&!card.ojiTutorWatch&&typeof ResizeObserver==='function'){
   const watch=new ResizeObserver(()=>{const cur=card.querySelector('.ojiTutorSample');if(!card.isConnected||!cur){watch.disconnect();return}layout(cur,true)})
   watch.observe(card);card.ojiTutorWatch=watch
  }
  globalThis.requestAnimationFrame?.(()=>{const cur=card?.querySelector?.('.ojiTutorSample');if(cur?.isConnected)layout(cur,true)})
 }
 function help(){
  const chunks=[
   ['勝ち方','相手を転倒させるか、場外に押し出すと勝ち。時間切れは体幹の残りが多い方、体幹が同じなら円の中央に近い方が勝ちです。並んでいれば延長になることがあります。地下闘技大会は時間無制限で、決着がつくまで戦います。'],
   ['移動','画面左側をスワイプ。上で前、下で後ろ、左右で回り込み、離すと止まります。'],
   ['攻撃','右下をタップすると肩で攻撃。長押しして離すと溜め攻撃になり、約1秒で最大まで溜まります。'],
   ['回避・ガード','右中はタップで回避、長押しでガード。回避は体幹を使い、ガードを続けても体幹が少しずつ減ります。'],
   ['ウルト（必殺技）','右上が金色に光ったらタップ。技の内容はおじごとに異なり、対戦カードの「ウルト・スキルの詳細」から確認できます。'],
   ['体幹・怒り','攻撃を受けたり、自分の攻撃をかわされたりすると体幹が減ります。攻撃を受けず、ガードや回避をしない時間をつくると回復。赤まで削られて追い込まれると、肩が強くなる代わりに、かわされたときの隙も大きくなります。'],
   ['PCの操作','矢印またはWASD：移動。左クリックかX：攻撃（長押しで溜め、離すと攻撃）。右クリックかZ：回避。右ボタンかSpaceの長押し：ガード。Q：ウルト。肩ぜり合いでは対戦画面の左クリックかXを連打。Esc：一時停止してメニュー。']
  ]
  return '<details class="ojiMatchHelp"><summary>遊び方・操作</summary><div class="ojiHelpTopics">'+chunks.map(([title,content])=>'<details><summary>'+title+'</summary><p>'+content+'</p></details>').join('')+'</div></details>'
 }
 globalThis.addEventListener?.('resize',()=>{if(mode==='fight'&&tutorialPause)invalidate();refreshPreview()})
 globalThis.visualViewport?.addEventListener?.('resize',()=>{if(mode==='fight'&&tutorialPause)invalidate();refreshPreview()})
 return Object.freeze({starter,record,strongest,stageStarter,needsResume,canResume,resume,enter,leave,settled,committed,homeFight,clearRoute,guide,initial,move,after,later,invalidate,frozen,previewMarkup,reviewMove,refreshPreview,you,help,firstBout,trainingNote,resultNote,resultNav,toRoom,roomIntro,closeRoomIntro,tourNext,roomTour})
})()
