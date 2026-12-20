 
const OjiChrome=(()=>{
 const paths={
  back:'<path d="M8 3.5 3.5 8 8 12.5M4 8h11.5a5.5 5.5 0 0 1 0 11H8" fill="none"/>',
  home:'<path d="M2.35 10.6 12 2.3l9.65 8.3v10.3H2.35Z" fill="none"/><circle cx="12" cy="11.1" r="2.15" stroke="none" fill="currentColor"/><path d="M8.5 18.9v-1.4a3.5 3.5 0 1 1 7 0v1.4Z" stroke="none" fill="currentColor"/>',
  loud:'<path d="M3.3 9.1h4.1l4.65-4.05v13.9L7.4 14.9H3.3Z" fill="currentColor" stroke="none"/><path d="M15.1 8.7a4.4 4.4 0 0 1 0 6.6m2.7-9a7.65 7.65 0 0 1 0 11.4" fill="none"/>',
  mute:'<path d="M3.3 9.1h4.1l4.65-4.05v13.9L7.4 14.9H3.3Z" fill="currentColor" stroke="none"/><path d="m15.65 9.3 5.4 5.4m0-5.4-5.4 5.4" fill="none"/>',
  gear:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M9.66 2.15h4.68l.52 2.72q.82.3 1.58.8l2.56-.95 2.62 3.92-1.91 1.99q.21.91.21 1.68l1.91 1.99-2.62 3.92-2.67-1a7.9 7.9 0 0 1-1.61.87l-.5 2.76H9.63l-.5-2.76a7.9 7.9 0 0 1-1.61-.87l-2.67 1-2.62-3.92 1.91-1.99q0-.77.21-1.68L2.44 8.64l2.62-3.92 2.56.95q.76-.5 1.58-.8Zm2.34 6.8a2.55 2.55 0 1 0 0 5.1 2.55 2.55 0 0 0 0-5.1Z"/>'
 }
 const svg=name=>'<svg class="ojiIcon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+paths[name]+'</svg>'
 const homeIcon=(inHome=false)=>'<button type="button" class="ojiIconButton ojiHome" title="'+(inHome?'おじリウム（現在地）':'おじリウムへ')+'" aria-label="'+(inHome?'おじリウム（現在地）':'おじリウムへ')+'" '+(inHome?'aria-current="page" ':'')+'onclick="OjiChrome.request()">'+svg('home')+'</button>'
 const speaker=()=>'<button type="button" class="ojiIconButton" data-oji-speaker aria-label="音" aria-pressed="'+String(!muted)+'" title="'+(muted?'音を出す':'音を消す')+'" onclick="OjiChrome.toggleSound()">'+svg(muted?'mute':'loud')+'</button>'
 const gear=()=>'<button type="button" class="ojiIconButton ojiGear" aria-label="設定" title="設定" aria-haspopup="dialog" onclick="OjiChrome.settings(this)">'+svg('gear')+'</button>'
 const headerSlot='<span data-oji-header-slot></span>'
 const settingsSurface=()=>mode==='home'||mode==='brand-title'
 function titleTools(){return '<nav class="ojiTitleTools" aria-label="タイトルの操作">'+speaker()+OjiDrawer.button()+'</nav>'}
 let panel=null,dialogKind='',origin=null,packWasPlaying=false
 const walletFmt=new Intl.NumberFormat('ja-JP')
 function homeWallet(){
  return '<span class="ojiHomeWallet" aria-label="所持コイン" aria-live="polite" aria-atomic="true" data-oji-home-wallet>'+scoutCoin(data.coins)+'</span>'
 }
 function refreshWallet(){
  const c=ui.querySelector?.('[data-oji-home-wallet] .scoutAmount')
  if(c){const amount=walletFmt.format(data.coins);if(c.textContent!==amount)c.textContent=amount}
 }
 function homeTools(){return speaker()+OjiDrawer.button()}
 function protectedHome(m){
  return !bag.length||['home','brand-title','ko','victory'].includes(m)||
   ((m==='show'||m==='list')&&data?.pending?.starterLesson===1)
 }
 function adaptBack(markup){
  const tag=markup.slice(0,markup.indexOf('>'))
  const oldLabel=tag.match(/aria-label="([^"]+)"/)?.[1]||markup.match(/>([^<>]+)<\/button>$/)?.[1]||'戻る'
  let open=tag
  const classAttr=/\bclass="([^"]*)"/
  if(classAttr.test(open)){
   open=open.replace(classAttr,(_full,v)=>'class="'+[...new Set((v+' ojiIconButton ojiContextBack').trim().split(/\s+/))].join(' ')+'"')
  }else open+=' class="ojiIconButton ojiContextBack"'
  if(!/\btype=/.test(open))open+=' type="button"'
  if(!/\baria-label=/.test(open))open+=' aria-label="'+oldLabel+'"'
  if(!/\btitle=/.test(open))open+=' title="'+oldLabel+'"'
  return open+'>'+svg('back')+'</button>'
 }
 function decorate(m,html){
  if(m==='home'||m==='brand-title')return html.replace(headerSlot,'')
  const home=protectedHome(m)?'':homeIcon()
  const at=html.indexOf(headerSlot)
  const bar=at<0?-1:html.lastIndexOf('<div class="bar',at)
  if(at>=0&&bar<0)return html.replace(headerSlot,'') 
  const fixed=['list','profile','oji-wardrobe','oji-room-edit','oji-shop','oji-surgery','scout','league','vs','tactics','train','inspect','cup-bracket'].includes(m)
  const group=(back='',floating=false)=>'<nav class="ojiHeaderTools ojiUnifiedTools'+(floating?' ojiDrawerFloating':'')+'" aria-label="画面の操作">'+(fixed&&!floating?back+home+speaker():speaker()+back+home)+OjiDrawer.button()+'</nav>'
  if(at>=0){
   let head=html.slice(bar,at),back=''
   head=head.replace(/<button\b[^>]*>[\s\S]*?<\/button>/g,markup=>{
    if(back||!/aria-label="戻る"|>(?:戻る|詳細へ|名簿へ|ガチャへ戻る)<\/button>$/.test(markup))return markup
    back=adaptBack(markup);return ''
   })
   head=head.replace('<div class="bar','<div class="bar ojiUnifiedBar')
   return html.slice(0,bar)+head+group(back)+html.slice(at+headerSlot.length)
  }
  return html+group('',true)
 }
 function onRoute(){
  OjiDrawer.route()
  if(panel?.open)panel.close?.()
  panel=null;dialogKind='';origin=null;packWasPlaying=false
 }
 function toggleSound(){
  soundSwitch()
  for(const b of ui.querySelectorAll?.('[data-oji-speaker]')||[]){
   b.innerHTML=svg(muted?'mute':'loud');b.title=muted?'音を出す':'音を消す'
   b.setAttribute('aria-pressed',String(!muted))
  }
  const opt=$('#ojiSoundOption')
  if(opt){opt.textContent=muted?'OFF':'ON';opt.setAttribute?.('aria-pressed',String(!muted))}
 }
 function modal(kind,title,content,trigger=null){
  if(panel||document.hidden)return false
  origin=trigger||document.activeElement
  const room=kind==='room-profile',tutor=kind==='tutorial',el=document.createElement('dialog')
  el.className='ojiDialog'+(room?' ojiRoomProfile':tutor?' ojiTutorialModal':kind==='lesson'?' ojiLearnDialog':'')
  el.setAttribute('aria-labelledby','ojiDialogTitle')
  el.setAttribute('aria-modal','true')
  const heading='<h2 id="ojiDialogTitle">'+title+'</h2>'
  el.innerHTML=room?'<header class="ojiRoomSheetTop">'+heading+
   '<button type="button" autofocus class="ojiRoomClose" aria-label="プロフィールを閉じる" onclick="OjiChrome.closeRoomProfile()"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>'+content:heading+content
  ui.appendChild(el)
  panel=el;dialogKind=kind
  const dismiss=room?closeRoomProfile:tutor?returnTutorial:close
  el.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
  
  el.addEventListener('keydown',e=>{
   e.stopPropagation()
   if(e.key==='Escape'){e.preventDefault();dismiss();return}
   if((!room&&kind!=='lesson')||e.key!=='Tab')return
   const keys=Array.from(el.querySelectorAll('button:not([disabled]),summary'))
   if(!keys.length){e.preventDefault();return}
   const at=keys.indexOf(document.activeElement)
   if(at<0||e.shiftKey&&at===0||!e.shiftKey&&at===keys.length-1){
    keys[e.shiftKey?keys.length-1:0].focus({preventScroll:true});e.preventDefault()
   }
  })
  if(typeof el.showModal==='function')el.showModal()
  else el.setAttribute('open','')
  if(room){
   
   const outside=e=>{const box=el.getBoundingClientRect();return e.target===el&&
    (e.clientY<box.top||e.clientY>box.bottom||e.clientX<box.left||e.clientX>box.right)}
   let backdrop=false
   el.addEventListener('pointerdown',e=>{backdrop=(e.button??0)===0&&outside(e)})
   el.addEventListener('pointercancel',()=>{backdrop=false})
   el.addEventListener('click',e=>{
    const closeIt=backdrop&&outside(e);backdrop=false
    if(closeIt){e.stopPropagation();e.preventDefault();dismiss()}
   })
   roomProfileDock()
  }
  el.querySelector(tutor?'[data-tutor-next]':'[autofocus]')?.focus({preventScroll:true})
  return true
 }
 function close(resume=true){
  if(!panel)return
  const node=panel,key=dialogKind,hadPlay=packWasPlaying
  panel=null;dialogKind='';packWasPlaying=false
  if(node.open)node.close?.()
  node.remove()
  const restore=origin;origin=null
  if(resume&&key==='show'&&hadPlay)SLpack.resumeAfterOjiHome()
  if(resume&&restore?.isConnected)restore.focus({preventScroll:true})
  if(resume)OjiUIFeedback.cue('uiDrawerClose')
 }
 function settings(trigger=null){
  if(!settingsSurface())return false
  const opened=modal('settings','設定','<div class="ojiOption"><span>ゲームの音</span><button type="button" id="ojiSoundOption" aria-label="音" aria-pressed="'+String(!muted)+'" onclick="OjiChrome.toggleSound()">'+(muted?'OFF':'ON')+'</button></div><button type="button" class="ojiGuideLaunch" onclick="OjiChrome.watchTutorial()">チュートリアルを見る</button>'+matchControlsHelp()+'<button class="on ojiDone" type="button" autofocus onclick="OjiChrome.close()">閉じる</button>',trigger)
  if(opened)OjiUIFeedback.cue('uiDrawerOpen')
  return opened
 }
 function watchTutorial(){
  if(!settingsSurface()||dialogKind!=='settings')return false
  const trigger=origin;close(false)
  if(!modal('tutorial','チュートリアル',SLTutorial.previewMarkup(),trigger)){settings(trigger);return false}
  SLTutorial.refreshPreview()
  return true
 }
 function returnTutorial(){
  if(OjiDrawer.tutorial()){OjiDrawer.page('menu');return}
  if(!settingsSurface()||dialogKind!=='tutorial')return
  const trigger=origin;close(false);settings(trigger);panel?.querySelector?.('.ojiGuideLaunch')?.focus?.({preventScroll:true})
 }
 function roomProfileDock(){
  if(dialogKind!=='room-profile'||!panel)return
  const box=ui.getBoundingClientRect(),vv=globalThis.visualViewport,z=OjiDesk.scale()
  const h=Number(vv?.height)||Number(globalThis.innerHeight)||document.documentElement?.clientHeight||0
  const y=(Number(vv?.offsetTop)||0)+h
  if(h>0)panel.style.setProperty('--oji-room-sheet-bottom',(Math.max(0,y-box.bottom)/z)+'px')
  if(box.width>0)panel.style.setProperty('--oji-room-sheet-width',Math.max(166,Math.min(474,box.width/z-14))+'px')
 }
 globalThis.addEventListener?.('resize',roomProfileDock)
 globalThis.visualViewport?.addEventListener('resize',roomProfileDock)
 function roomProfile(n=id,trigger=null){
  if(mode!=='home'||panel||document.hidden||pendingReceipt())return false
  if(!Number.isInteger(n)||!bag[n]||n!==id&&!men.some(a=>a.i===n))return false
  const o=bag[n]
  trigger=trigger||ui.querySelector('.ojiHomeRosterLine')
  const identity='<div class="ojiRoomIdentity"><canvas width="154" height="154" class="ojiRoomPortrait" aria-hidden="true" hidden></canvas>'+
   '<div class="ojiRoomBasics"><div class="ojiRoomName">'+boardNamed(o)+OjiXP.tag(o,'ojiRoomLevel')+tier(o)+'</div>'+
   '<p>'+escapeFighter(o.job||'')+(builds[o.shape]?'・'+builds[o.shape]:'')+'</p>'+
   '<div class="ojiRoomMeasures">'+roomMeasures(o)+boardGrowthLabel(o)+'</div></div></div>'
  const skills='<details class="ojiRoomSkills"><summary>ウルト・常時スキルを見る</summary>'+profileSkillPanel(o)+'</details>'
  const dress='<footer class="ojiRoomProfileActions">'+btn(roomMenuIcon('wardrobe')+'<span>きせかえ</span>','OjiShop.wardrobe('+n+')','ojiDressLink')+'</footer>'
  if(!modal('room-profile',n===id?'戦闘用のおじのプロフィール':'おじプロフィール','<div class="ojiRoomSheetBody">'+identity+meters(o)+skills+'</div>'+dress,trigger))return false
  clearTouch() 
  const face=panel.querySelector('.ojiRoomPortrait')
  try{if(face&&ringScene.roomProfilePortrait(o,face))face.hidden=false}catch{} 
  OjiUIFeedback.cue('uiDrawerOpen',.74)
  return true
 }
 function closeRoomProfile(){
  if(!panel||dialogKind!=='room-profile'||panel.dataset.closing==='1')return
  if(typeof prefersCalm==='function'&&prefersCalm()){close();return}
  const node=panel;node.dataset.closing='1'
  const done=()=>{if(panel===node)close()}
  node.addEventListener('animationend',e=>{if(e.target===node&&e.animationName==='ojiRoomSheetOut')done()})
  setTimeout(done,240)
 }
 function starterChoiceOpen(){return !!panel&&dialogKind==='starter-pick'&&mode==='list'}
 function starterChoice(o,trigger){
  if(mode!=='list'||!o||!SLTutorial.starter(data.pending)||data.pending.screen!=='roster')return false
  if(!modal('starter-pick','このおじさんで戦いますか？','<p class="ojiNote"><b>'+escapeFighter(o.name)+'</b>で、初戦ガイドから始めます。</p><div class="ojiDialogActions"><button type="button" autofocus onclick="OjiChrome.close()">選び直す</button><button type="button" class="big" onclick="SLpack.confirmStarter()">初戦ガイドへ</button></div>',trigger))return false
  OjiUIFeedback.cue('uiDrawerOpen')
  return true
 }
 function request(){
  if(panel||OjiDrawer.paused()||protectedHome(mode))return
  if(mode==='fight'&&(tutorialPause||clash||clashImpact))return
  let harm=''
  if(mode==='fight')harm=SLleague.isCup()?'この試合を中断します。大会は同じ対戦から再開できます。':'この対戦を中断します。勝敗や報酬は記録されません。'
  else if(mode==='show'&&pendingReceipt())harm='開封演出を終了しますか？ 引いたおじは保存済みです。結果を確認してから戻れます。'
  else if(mode==='oji-room-edit'&&OjiRoomEdit.homeRisk())harm='未保存の模様替えや購入確認を閉じます。配置・コインは変更されません。'
  else if((mode==='oji-shop'||mode==='oji-wardrobe')&&OjiShop.homeRisk())harm='いまの試着・購入確認を閉じます。確定していない内容は適用されません。'
  else if(mode==='oji-surgery')harm='整形のプレビューを閉じます。購入していない変更は反映されません。'
  else if(mode==='outfit')harm='確定していない服の色は保存されません。'
  else if(mode==='train'&&slots.some(Number.isInteger))harm='選んだ訓練メニューはまだ実行されていません。'
  else if(mode==='grow'&&trainingReveal?.count<3)harm='訓練は保存済みです。結果表示を終えて戻りますか？'
  if(!harm){OjiUIFeedback.cue('uiBack');go();return}
  const action=mode==='show'?'結果を見る':'おじリウムへ'
  const heading=mode==='show'?'開封を終了しますか？':'おじリウムへ戻りますか？'
  if(!modal(mode,heading,'<p class="ojiNote">'+harm+'</p><div class="ojiDialogActions"><button type="button" autofocus onclick="OjiChrome.close()">続ける</button><button type="button" class="big" onclick="OjiChrome.confirm()">'+action+'</button></div>'))return
  if(mode==='show')packWasPlaying=SLpack.holdForOjiHome()
  if(mode==='fight'){endFightStick();actionCancel();cancelUltraPress();cancelAttackPress();keyGuard=false;if(P){P.guard=false;P.charge=0}}
  OjiUIFeedback.cue('uiDrawerOpen')
 }
 function confirm(){
  if(!panel||dialogKind==='settings'||dialogKind!==mode)return
  const route=mode
  close(false)
  if(route==='fight'&&!SLTutorial.leave())return
  if(route==='show'){SLpack.finish();return}
  OjiUIFeedback.cue('uiForward');go()
 }
 function go(){
  if(protectedHome(mode)||mode==='show')return
  if(mode==='oji-room-edit'){OjiRoomEdit.exitToHome();return}
  if(mode==='oji-surgery'){OjiSurgery.exitToHome();return}
  if(mode==='oji-shop'||mode==='oji-wardrobe'){OjiShop.exitToHome();return}
  if(mode==='list'&&pendingReceipt()){newSelection('home');return}
  if(mode==='grow'||mode==='train'){if(trainingBack!=='room-focus')trainingBack='home';trainingDone();return}
  if(mode==='outfit')SLOutfit.close()
  home()
 }
 function returnButton(label,route,cls){
  return '<button type="button" class="ojiReturn '+cls+'" aria-label="'+label+'" title="'+label+'" onclick="OjiUIFeedback.cue(\'uiBack\');'+route+'">'+svg('back')+'</button>'
 }
 return {lesson:(title,html,trigger)=>modal('lesson',title,html,trigger),backIcon:()=>svg('back'),returnButton,decorate,onRoute,homeTools,homeWallet,refreshWallet,titleTools,toggleSound,settings,watchTutorial,returnTutorial,roomProfile,closeRoomProfile,starterChoice,starterChoiceOpen,request,close,confirm,localPaused:()=>!!panel,paused:()=>!!panel||OjiDrawer.paused()}
})()
