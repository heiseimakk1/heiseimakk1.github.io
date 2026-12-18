/* UI cues are semantics, not focus clicks. Gameplay and audio asset mix stay separate. */
const OjiUIFeedback=(()=>{
 'use strict'
 const volumes={uiBack:.76,uiForward:.8,uiDrawerOpen:.88,uiDrawerClose:.79,uiGet:.84,uiCoinAward:.82,uiReject:.62,uiSelect:.67,uiFold:.63,uiConfirm:.76,uiSuccess:.8,uiLevelUp:.79}
 function cue(kind,amount){
  if(!Object.hasOwn(volumes,kind)||muted||document.hidden)return
  if(!ac||ac.state==='suspended'||ac.state==='interrupted')SLscore.wake()
  return sound(kind,amount??volumes[kind])
 }
 function coin(amount){
  // Return true for a real coin award even while muted; do not fall back to a second cue.
  if(!Number.isSafeInteger(amount)||amount<=0)return false
  cue('uiCoinAward',.68+.12*Math.min(1,Math.log10(amount)/3))
  return true
 }
 function button(markup,command){
  const s=markup.replace(/<[^>]*>/g,'').trim()
  if(/^(?:OjiShop\.back|OjiSurgery\.back|OjiRoomEdit\.back|OjiCare\.exit|backFromMatch|backFromTactics)\(/.test(command))return ''
  if(/^toast\(/.test(command))return 'uiReject'
  if(/^(?:閉じる|キャンセル|やめる|あとで閉じる)/.test(s))return 'uiDrawerClose'
  if(/^(?:戻る|前へ|‹|←|おじリウムへ|おじ名簿へ|ガチャへ戻る)|へ戻る$/.test(s))return 'uiBack'
  if(/^(?:次へ|次の|勝負開始|試合開始|訓練を始める|続ける|再戦|スキップ|つづきから|このおじで対戦へ|初戦へ)/.test(s))return 'uiForward'
  if(/^(?:詳しく見る|きせかえ|全身を見る|詳しい|遊び方|ウルト・スキルの詳細|おじ詳細|おじ名簿|順位表|組み合わせ|対戦|ランダムバトル|地下闘技大会)/.test(s))return 'uiDrawerOpen'
  return 'uiSelect'
 }
 function disabled(event){
  if(!event.isTrusted||event.isPrimary===false||(event.button??0)!==0||event.defaultPrevented)return
  const el=event.target?.closest?.('button:disabled,button[aria-disabled="true"]')
  if(!el||!ui.contains?.(el)||el.closest?.('[inert],[hidden]')||
    el.matches?.('#ultraAction,#shoulderAction,#defenseAction,.clashPush'))return
  cue('uiReject')
 }
 function detail(event){
  if(!event.isTrusted||event.defaultPrevented)return
  const s=event.target?.closest?.('summary')
  if(s&&ui.contains?.(s))cue('uiFold')
 }
 function option(event){
  const el=event.target
  if(event.isTrusted&&!event.defaultPrevented&&el?.matches?.('select')&&ui.contains?.(el)&&
   !el.matches('[data-oji-option],.ojiShopActor select,.ojiSurgeryPick select'))cue('uiSelect')
 }
 function levelUp(){
  const panel=ui.querySelector?.('.ojiXpReward')
  if(!panel)return
  setTimeout(()=>{if(mode==='result'&&panel.isConnected&&!OjiChrome.paused())cue('uiLevelUp')},550)
 }
 function achievement(){
  if(['fight','ko','victory','train','grow'].includes(mode))return
  const el=document.querySelector?.('.ojiAchievementToast'),here=mode
  setTimeout(()=>{if(mode===here&&el?.isConnected&&!OjiChrome.paused())cue('uiGet',.68)},140)
 }
 document.addEventListener?.('pointerdown',disabled,true)
 document.addEventListener?.('click',detail,true)
 document.addEventListener?.('change',option)
 return Object.freeze({cue,coin,button,levelUp,achievement})
})()
