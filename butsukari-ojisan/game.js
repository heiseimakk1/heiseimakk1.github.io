const $=s=>document.querySelector(s),cv=$('canvas'),ui=$('#ui'),ink='#161a2a',Y='#ffdf34',W=420,{sin,cos,PI,hypot,abs,round,min,max,random}=Math
let c=cv.getContext('2d')
let H,t=0,age=0,mode='',timer,ac,muted=false,press,bag=[],id=0,ten=0,page=0,men=[],data={bag:[],id:0,coins:0,wins:0},noSave=false
let lastSave=''
try{muted=localStorage.ojisanMuteV1==='off'}catch{}
try{
 lastSave=localStorage.ojisanV1||''
 if(lastSave){
  const raw=JSON.parse(lastSave)
  if(!raw||!Array.isArray(raw.bag)||!raw.bag.every(o=>o&&Array.isArray(o.s)&&o.s.length===6))throw Error('save')
  data=raw
  data.coins=Number.isFinite(raw.coins)?Math.max(0,raw.coins):0;data.wins=raw.wins||0
 }
}catch{noSave=true}
bag=data.bag;id=Number.isInteger(data.id)&&bag[data.id]?data.id:0
function commit(next,quiet=false){
 try{
  if(OjiSaveData.blocking())return false
  if(noSave)throw Error('Read failed')
  if((localStorage.ojisanV1||'')!==lastSave){if(!quiet)toast('別の画面で更新されました。再読み込みしてください');return false}
  const text=JSON.stringify(next)
  if(text!==lastSave)localStorage.ojisanV1=text
  if(localStorage.ojisanV1!==text)throw Error('Not stored')
  lastSave=text;return true
 }catch{if(!quiet)toast('保存できません。容量とブラウザ設定をご確認ください');return false}
}
function save(){data.id=id;return commit(data)}
// Aquarium finding: only the ordinary visible, focused view earns time.
const roomCoinActive=()=>mode==='home'&&!document.hidden&&(!document.hasFocus||document.hasFocus())&&
 !noSave&&!data.pending&&men.length>0&&!OjiChrome.paused()&&!OjiCare.active()&&!menuMeal
const roomCoinRoom=()=>data[OjiShopStore.NS]?.active??0
const roomCoinHere=p=>p.room===roomCoinRoom()&&OjiRoomPlay.coinFloor(p.x,p.z)
const roomCoinLive=OjiRoomCoin.create({
 read:()=>data,clock:()=>performance.now(),eligible:roomCoinActive,here:roomCoinHere,show:roomCoinHere,
 site:old=>old?OjiRoomPlay.coinSite(roomCoinRoom(),men,food,old):roomCoinAfterSquat(),
 write(s,quiet,change){
  const next={...data,[OjiRoomCoin.key]:s,coins:data.coins+change}
  if(!commit(next,quiet))return false
  data=next;return true
 },
 award(){
  OjiUIFeedback.coin(OjiRoomCoin.amount);OjiChrome.refreshWallet();toast('10円玉だ！　+10コイン')
 },
 lock:fn=>globalThis.navigator?.locks?.request?
  navigator.locks.request('ojisan-v1-player-sale',fn):fn()
})
// The ten-yen coin keeps its own timer. Once that timer is due, the next yankee squat that ends
// leaves the coin where he sat; if no squat finishes within 150 s, the old spot is used so it never stalls.
let squatCoinDue=0,squatCoinPoll=-99
function roomCoinAfterSquat(){
 if(!squatCoinDue||t-squatCoinPoll>5)squatCoinDue=t
 squatCoinPoll=t
 const a=men.find(a=>a.squatDone&&t-a.squatDone.at>=0&&t-a.squatDone.at<7)
 let p=null
 if(a){p=OjiRoomPlay.squatCoinSite(roomCoinRoom(),men,food,a);a.squatDone=null}
 if(!p&&t-squatCoinDue>150)p=OjiRoomPlay.coinSite(roomCoinRoom(),men,food,null)
 if(p)squatCoinDue=0
 return p
}
const squatCoinWanted=()=>squatCoinDue>0&&t-squatCoinPoll<5
function roomCoinFlush(){roomCoinLive.suspend();if(!noSave&&mode==='home')roomCoinLive.flush()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)roomCoinFlush()})
globalThis.addEventListener?.('pagehide',roomCoinFlush)
globalThis.addEventListener?.('blur',roomCoinFlush)
function roomCoinMark(x,y,token){
 const button=$('.ojiRoomCoinKey')
 if(!button)return
 button.hidden=!token
 if(token){button.style.left=(x/W*100)+'%';button.style.top=(y/H*100)+'%'}
}
function roomCoinKey(){const token=roomCoinLive.token();if(token&&ringScene.roomCoinHit(null,null)===token)roomCoinLive.pickup(token)}
let drawableLayout=false
function resize(){
 const w=cv.clientWidth,h=cv.clientHeight,next=round(h*W/w)
 if(!(w>0&&h>0&&Number.isFinite(next)&&next>=1&&next<=2200)){drawableLayout=false;return false}
 H=next
 if(cv.width!==840||cv.height!==H*2){cv.width=840;cv.height=H*2}
 c.setTransform(2,0,0,2,0,0);c.lineCap=c.lineJoin='round'
 drawableLayout=true
 if(mode==='fight'){measureFightControls();SLTutorial.invalidate()}
 if(mode==='oji-room-edit')OjiRoomEdit.resized()
 return true
}
resize();onresize=resize; if(typeof visualViewport!=='undefined'){visualViewport?.addEventListener('resize',resize);visualViewport?.addEventListener('scroll',()=>{if(mode==='fight')measureFightControls()})}
function sound(cue='tap',level=1,delay=0){
 if(muted||!ac||document.hidden)return
 SLscore.soften(cue)
 return Ringside.play(ac,typeof cue==='number'?['tap','tap','page','hit'][cue]:cue,level,delay)
}
function soundSwitch(){muted=!muted;try{localStorage.ojisanMuteV1=muted?'off':'on'}catch{}globalThis.OjiVoice?.mute?.(muted);if(muted){Ringside.silence();SLscore.enter(mode)}else{SLscore.wake();sound('page')}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){Ringside.silence();if(mode==='home')clearTouch();else press=null;actionCancel();endFightStick();cancelUltraPress();cancelAttackPress();if(P){keyGuard=false;P.guard=false;P.charge=0}}last=performance.now()})
globalThis.addEventListener?.('blur',()=>{
 if(mode==='home'){clearTouch();return}
 if(mode!=='fight')return
 endFightStick();actionCancel();cancelUltraPress();cancelAttackPress();keyGuard=false
 if(P){P.guard=false;P.charge=0}
})
document.addEventListener('pointerdown',SLscore.wake,true)
function preventGameCallout(e){
 const target=e.target
 // Desktop secondary-click belongs to the active combat canvas only.
 // Keep native menus on dialogs/controls/home; original touch callouts stay scoped.
 if(e.type==='contextmenu'&&OjiDesk.large()&&(e.pointerType==='mouse'||!e.pointerType)){
  if(e.button===2&&target===cv&&combatMouseActive())e.preventDefault?.()
  return
 }
 if(mode==='fight'&&(target===cv||target?.closest?.('#shoulderAction,#ultraAction,#defenseAction,#fightStick,#clashOverlay')))e.preventDefault?.()
 if(mode!=='home'||target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable=false])'))return
 // Only the room's canvas and fixed HUD. Keep pointer events, taps and form inputs.
 if(target===cv||target?.closest?.('main[data-mode=home] :is(.caseTop,.caseControls,.tankHomeActions,.visitHint,#msg)'))e.preventDefault?.()
}
document.addEventListener('contextmenu',preventGameCallout,true)
document.addEventListener('selectstart',preventGameCallout,true)
document.addEventListener('dragstart',preventGameCallout,true)
function toast(s){clearTimeout(timer);$('#msg').innerHTML='<span>'+s+'</span>';timer=setTimeout(()=>$('#msg').innerHTML='',1500)}
const clamp=(x,l,h)=>max(l,min(h,x)),r=n=>Math.floor(random()*n),pick=a=>a[r(a.length)],word=s=>pick(s.split(' ')),array=(n,f)=>Array.from({length:n},(_,i)=>f(i)),me=()=>bag[id]
const LEVEL_XP=Object.freeze([0,1,3,6,10,15,21,28,36,45]),MAX_PLAYER_LEVEL=LEVEL_XP.length
const MAX_TRAIN_GROUPS=MAX_PLAYER_LEVEL-1,TRAIN_SLOTS_PER_GROUP=3
function lvl(o){
 const xp=Number(o?.xp)||0
 for(let i=MAX_TRAIN_GROUPS;i>0;i--)if(xp>=LEVEL_XP[i])return i
 return 0
}
// Keep saved XP and consumed group counts untouched; displayed Lv. starts at 1.
const shownLevel=o=>lvl(o)+1,ready=o=>lvl(o)>(o.used??0)
const remainingTraining=o=>max(0,lvl(o)-(o.used??0))*TRAIN_SLOTS_PER_GROUP
const ranks=['N','R','SR','SSR','UR']
const stats=['肩力','脚力','体幹'],qualities=['当てたとき、相手の体幹をより多く削る','突進と横移動で、より長く踏み込める','距離を取ったときに体幹ゲージが早く戻る。軽い攻撃でひるんだときも、少し早く動き直せる。']
const train=['肩の筋トレ','終電ダッシュ','バランス練習','ラーメン']
const trainFocus=[0,1,2,1,2,2,3],traits=['短気','冷静','仕事人間','臆病','無気力','陽気']
const traitLine=['カチンと来やすい','騒がしくても落ち着いている','手が空くとすぐ仕事','争いよりも平和が好き','暇があるとぼんやりする','よく体を動かす']
const ABILITY_MAX=200,LEGACY_ABILITY_MAX=100,legacyMatchRivals=new WeakSet()
const abilityPercent=v=>clamp(v/ABILITY_MAX*100,0,100)
function abilities(o){
 const a=o.s,cap=legacyMatchRivals.has(o)?LEGACY_ABILITY_MAX:ABILITY_MAX
 // Only newly trained contribution above 100 opens new core headroom.
 // Do not uncap an old save's tiny inherited core bonus by itself.
 const coreLegacy=Math.min(LEGACY_ABILITY_MAX,.73*min(a[4],LEGACY_ABILITY_MAX)+.27*min(a[2],LEGACY_ABILITY_MAX)+a[5]*.045)
 const coreBeyond=.73*max(0,a[4]-LEGACY_ABILITY_MAX)+.27*max(0,a[2]-LEGACY_ABILITY_MAX)
 return [clamp(round(a[0]),0,cap),clamp(round(.61*a[1]+.39*a[3]),0,cap),clamp(round(coreLegacy+coreBeyond),0,cap)]
}
const builds=['標準','重量級','筋肉質','細身'],roles=['営業部長 経理課長 支店長 係長 専務 税理士','自動車整備士 工場長 塗装職人','元ラガーマン 引越し屋 体育教師','喫茶店主 古着屋店長 町内会長','駐輪場管理員 釣具店主 写真家','競歩選手 ジム店長 テニスコーチ']
function physique(kg){return kg>=104?1:kg<68?3:kg>=86?2:0}
for(let o of bag){o.style??=(/部長|課長|専務|支店|主任|教頭|税理士/.test(o.job)?0:o.seed%6);o.shape??=physique(o.kg)}
function gen(style=pick([0,0,1,2,3,4,5]),shape=pick([[0,1,3,0],[1,2,0],[2,2,1,0],[0,3,1],[0,1,1,3],[3,2,0]][style]),rankRoll=null){
let q=random(),rank=rankRoll?rankRoll(q):q<.005?4:q<.05?3:q<.2?2:q<.5?1:0,kg=[68+r(18),104+r(32),86+r(18),55+r(13)][shape],s=array(6,i=>i==5?r(78):29+r(34)+rank*7)
let individual={name:word('佐藤 鈴木 高橋 田中 伊藤 渡辺 山本 中村 小林 加藤 吉田 山田 佐々木 山口 松本 井上 木村 林 斎藤 清水 山崎 森 池田 橋本 阿部 石川 山下 中島 前田 藤田 岡田 長谷川 村上 近藤 石井 坂本 遠藤 青木 藤井 西村 福田 太田 三浦 岡本 松田 原田')+' '+word('誠 博 明 隆 修 勇 勝 茂 進 実 清 豊 浩 健一 正一 和夫 光男 一郎 達也 直樹 健二 秀樹 誠一 俊夫 大輔 剛 和彦 浩二 正人 聡 哲也 仁 亮 昭夫 孝志 裕一 義男 秀雄 健太郎 信夫 敦 淳 幸雄 学'),style,shape,job:word(roles[style]),age:41+r(25),rank,kg,s,cm:157+r(30),xp:0,used:0,talent:r(7),person:r(6),hair:pick([0,0,1,2,3,3,4,5,5,6,7,8]),gray:r(3),eye:r(4),gl:r(3),wh:r(4),tie:r(5),suit:r(5),face:r(4),tone:r(3),seed:r(99)}
// Roll only new wardrobes, without consuming or perturbing the existing generation stream.
let wearHash=0x811c9dc5
for(const c of individual.name+'|'+individual.seed+'|upper-v1')wearHash=Math.imul(wearHash^c.charCodeAt(0),0x01000193)
wearHash=Math.imul(wearHash^(wearHash>>>16),0x85ebca6b);wearHash^=wearHash>>>13
individual.upperWear=wearHash>>>30
const o=random()<.5?distinctFace(individual,4+r(4)):individual
// Uses the same immutable draw identity, not an extra random draw.
o.growthGrade=drawGrowthGrade(o)
return o
}
function distinctFace(o,n) {
 // Only an appearance draw. No modification to kg, traits, stats or rarity.
 o.identity=n
 o.hair=pick([[0,0,1,3,6],[0,1,1,3,7],[0,3,3,6,6],[1,3,6,7,7]][n-4])
 const [lo,hi]=[[41,54],[50,63],[44,59],[56,65]][n-4]
 o.age=lo+o.seed%(hi-lo+1)
 return o
}
function start(m,html=''){globalThis.OjiFinish?.reset?.();if(m!=='ko')globalThis.OjiHits?.reset?.();SLTutorial.clearRoute(m);if(mode==='grow'&&m!=='grow')cancelQueuedTrainingSounds();if(mode==='fight'&&m!=='fight'){if(clash)closeClash();clashImpact=null;clearImpactControls()}if(mode==='home'&&m!=='home'){roomCoinFlush();clearTouch();for(const a of men)if(a.roomEscape)restoreRoomEscape(a);globalThis.OjiVoice?.stop?.()}if(mode==='fight'&&m!=='fight'){actionCancel();endFightStick();cancelUltraPress();cancelAttackPress()}OjiChrome.onRoute();OjiCare.route(m,html);mode=m;document.querySelector('main').dataset.mode=m;age=0;press=null;OjiDesk.clear();ui.innerHTML=OjiChrome.decorate(m,html);$('#msg').innerHTML='';if(OjiDesk.large())resize();boardViewport.route();SLscore.enter(m)}
const btn=(s,f,cl='')=>'<button class="'+cl+'" onclick="'+(OjiUIFeedback.button(s,f)?("OjiUIFeedback.cue('"+OjiUIFeedback.button(s,f)+"');"):'')+f.replace(/"/g,'&quot;')+'">'+s+'</button>',foot=s=>'<div class="foot">'+s+'</div>',row=s=>'<div class="row nav">'+s+'</div>',topbar=(s,b)=>'<div class="bar"><strong>'+s+'</strong>'+b+'<span data-oji-header-slot></span></div>',panel=s=>'<div class="panel">'+s+'</div>',tier=o=>boardTier(o.rank)
function move(x,y,a=0,s=1,sy=s){c.save();c.translate(x,y);c.rotate(a);c.scale(s,sy)}
function end(){c.restore()}
function paint(f,l){if(f){c.fillStyle=f;c.fill()}if(l){c.strokeStyle=ink;c.lineWidth=l;c.stroke()}}
function oval(x,y,w,h,f,l=0){c.beginPath();c.ellipse(x,y,w,h,0,0,7);paint(f,l)}
function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function poly(f,l,...p){c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(f)c.closePath();paint(f,l)}
function line(f,l,...p){c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.strokeStyle=f;c.lineWidth=l;c.stroke()}
function txt(s,x,y,size,f='white',l=0){c.textAlign='center';c.textBaseline='middle';c.font='bold '+Math.round(size)+'px "Noto Sans CJK JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';if(l){c.strokeStyle=ink;c.lineWidth=l;c.strokeText(s,x,y)}c.fillStyle=f;c.fillText(s,x,y)}
function grad(a,b,h=H){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function bg(a,b){rect(0,0,W,H,grad(a,b))}
function rays(y,f,n=35){move(210,y,t*.035);for(let i=0;i<n;i++){c.rotate(2*PI/n);poly(f,0,0,0,1000,0,1000,90)}end()}
function dots(){for(let j=0;j<55;j++)for(let i=0;i<36;i++)oval(i*12+j%2*6,j*12,1.6,1.6,'#14274918')}
let cast=[{...gen(),identity:null,face:2,hair:3,gray:1,gl:1,eye:0,wh:1,suit:2,tie:2},{...gen(),identity:null,face:1,hair:4,gl:0,eye:1,wh:0,suit:3,gray:0,tie:1},{...gen(),identity:null,face:0,hair:0,gl:2,eye:0,wh:2,suit:0,gray:0,tie:0}]
cast.forEach((o,i)=>Object.assign(o,{cm:170,style:[1,3,0][i],shape:[2,3,1][i],kg:[94,61,116][i],tone:0}))
function skyline(y){
for(let i=0;i<12;i++){let h=42+(i*47)%95,x=i*42-18;rect(x,y-h,40,h,i%2?'#688eb6':'#46709c');rect(x,y-h,7,h,'#abcddb');for(let k=1;k<h/12;k++)rect(x+10,y-h+k*11,26,5,'#c0e1eb')}
rect(0,y-12,420,90,'#eceadd');rect(0,y-10,420,5,'#1a2745');rect(0,y+48,420,11,'#ec5035')
for(let i=0;i<9;i++){rect(51*i-5,y+4,43,34,ink);rect(51*i-2,y+7,37,28,'#5983a8');rect(51*i+15,y+7,2,28,ink)}
}
function title(){intro()}
function backdrop(){
 bg('#111a23','#495660')
 let l=c.createRadialGradient(148,H*.3,8,228,H*.36,374)
 l.addColorStop(0,'#d7d2c1');l.addColorStop(.55,'#55636d');l.addColorStop(1,'#101721')
 rect(0,0,W,H,l)
 for(let j=-5;j<6;j++)poly('#0d141b2a',0,j*114,0,j*114+22,0,j*114-300,H,j*114-325,H)
}
function cover(){
 boardCover()
}
let slots=[],results=[]
const abilityTrack=value=>'<i class="abilityTrack" aria-hidden="true"><b style="width:'+abilityPercent(value)+'%"></b></i>'
function meters(o){
 const v=abilities(o)
 return '<div class="stats leanStats" aria-label="能力値・各上限 '+ABILITY_MAX+'">'+stats.map((s,i)=>'<div data-board-stat="'+i+'"><div class="row"><span class="boardStatName">'+s+'</span><b>'+v[i]+'</b></div>'+abilityTrack(v[i])+'</div>').join('')+'</div>'
}
function profileSkillPanel(o){
 const i=ultimateOf(o),move=ultimates[i],passive=specialties[specialtyOf(o)]
 return '<section class="profileSkillPanel" aria-label="ウルト・常時スキル"><h3>ウルト・常時スキル</h3>'+
 '<div class="profileSkillLine"><span class="profileSkillIcon">'+ultraIcon(i)+'</span><div><small>ウルト</small><b>'+move.name+'</b><p>'+move.hint+'</p></div></div>'+
 '<div class="profileSkillLine"><span class="profileSkillIcon pass">'+passiveIcon()+'</span><div><small>常時スキル</small><b>'+passive.name+'</b><p>'+SLCombat.passiveHint(o,passive)+'</p></div></div></section>'
}
function profile(){
 save();const o=bag[rosterViewed()],canTrain=ready(o)
 const progression=OjiXP.profileLine(o)
 const trainLabel=canTrain?'<b>訓練する</b><small>残り'+remainingTraining(o)+'枠</small>':o.used>=MAX_TRAIN_GROUPS?'<b>訓練完了</b>':'<b>訓練する</b><small>レベルアップで訓練枠を解放</small>'
 const trainAction=btn(trainLabel,canTrain?'slots=[];training()':'toast("レベルアップすると訓練枠を3つ解放します。")',canTrain?'big profileTrainAction':'profileTrainAction profileTrainLocked')
 const abilityText='<div class="profileAbilityGuide">'+stats.map((n,i)=>'<p><b>'+n+'</b>　'+qualities[i]+'</p>').join('')+'<p>体重は押され方に影響。重いほど押し出されにくい。</p></div>'
 const details='<details class="profileHelpDetails"><summary>能力の見方</summary>'+abilityText+'</details>'
 const profileFlavor='<span class="profileTalent">得意：'+train[trainFocus[o.talent]??0]+'</span>'
 const info='<div class="profileNameRow"><h2>'+boardNamed(o)+OjiXP.tag(o)+'</h2>'+tier(o)+'</div>'+
 '<div class="boardBio profileBasics"><span>'+escapeFighter(o.job)+'・'+builds[o.shape]+'</span><span class="profileMeasures">'+o.cm+' cm　'+o.kg+' kg '+boardGrowthLabel(o)+'</span></div>'
 // v102: きせかえ sits in the bottom-right corner of the portrait frame
 const dress='<div class="ojiProfileLook ojiProfileLookCorner">'+btn(roomMenuIcon('wardrobe')+'<span>きせかえ</span>','OjiShop.wardrobe('+rosterViewed()+')','ojiDressLink')+'</div>'
 const dock='<div class="foot profileDeck">'+dress+'<div class="profileScroll" role="region" aria-label="おじの能力とスキル" tabindex="0">'+
 '<div class="panel profileSummaryPanel">'+info+'<section class="profileMetrics" aria-label="能力"><h3>能力 <small class="abilityScale">上限 '+ABILITY_MAX+'</small></h3>'+meters(o)+details+'</section>'+
 '<div class="profileProgress">'+profileFlavor+'<span>'+progression+'</span></div></div>'+profileSkillPanel(o)+'</div>'+
 row(btn('名簿にもどる','list()')+trainAction)+'</div>'
 start('profile',topbar('おじ詳細',btn('全身を見る','inspectMan()'))+dock)
}
function list(){rosterFromSelection()}
let spin=0
function inspectMan(){spin=0;const o=bag[rosterViewed()];start('inspect',topbar('全身表示',btn('詳細へ','profile()'))+foot(panel('<h2>'+o.name+'</h2>'+o.job+'　'+builds[o.shape]+'　'+o.cm+'cm　'+o.kg+'kg')+row(btn('↶ 左回転','spin-=.65')+btn('正面','spin=0')+btn('右回転 ↷','spin+=.65'))))}
function portrait(){
if(mode==='roster-figure')return RosterFigure.paint()
if(mode==='profile'){boardBackdrop();const o=bag[rosterViewed()];if(o)boardBroadcast([[o,210,.16+.045*sin(t*.70)]],{bust:true,maxScale:150});return}
if(mode==='grow'){
 const elapsed=SLtraining.elapsed()
 advanceTrainingReveal(elapsed)
 const o=bag[rosterViewed()]
 if(o)SLtraining.draw(o,trainingReveal,prefersCalm(),elapsed)
 else boardBackdrop()
 return
}
if(mode=='inspect'){boardBackdrop();boardStage([[bag[rosterViewed()],210,spin]],{art:1,maxY:.80,maxK:185,poseBudget:2.82});return}
if(mode==='show')return parade()
if(mode==='list'){
 if((pendingReceipt()&&data.pending.screen==='roster')||SLpack.ownedActive())return SLpack.receiptFrame()
 return boardRosterPortrait()
}
let o=(mode==='train'||mode==='grow')?bag[rosterViewed()]:me();boardBackdrop()
if(!o)return
const frameLimit=mode==='train'?.57:.67
boardStage([[o,210,.28*sin(t*.75)]],{art:1,maxY:frameLimit,maxK:147,poseBudget:2.80})
}
const trainingRates=[1.5,1.2,1], trainingNames=[...stats,'体重']
const TRAIN_SOFT_AT=82,TRAIN_SOFT_RATE=.58
const TRAIN_LATE_SCALE=Object.freeze({C:.63,D:.52,E:.45,F:.38,G:.30})
function practiceGain(o,i,j,n){
 const d=round(6*trainingRates[j]*[0,.5,1,2][n])
 // Preserve exactly the original nine slots and the weight routine.
 return i===3||(o.used??0)<3?d:round(d*TRAIN_LATE_SCALE[boardGrowth(o)])
}
function trainStatGain(value,gain){
 // No migration and no downward edits to existing values.
 if(!Number.isFinite(value)||!Number.isFinite(gain)||gain<=0||value>=ABILITY_MAX)return value
 const full=min(gain,max(0,TRAIN_SOFT_AT-value))
 return min(ABILITY_MAX,value+full+round((gain-full)*TRAIN_SOFT_RATE))
}
let trainingBack='profile', trainingSlot=-1, fightRewardSaved=true, fightGrowth=null, fightGrowthShown=false, fightXPQuote=null
function hasTrainingInvite(){
 const p=data.trainingInvite,o=me()
 return !!(o&&p&&p.id===id&&p.level>=1&&p.level<=lvl(o)&&p.level>(o.used??0)&&ready(o))
}
// v90: the invite's buttons can sit at the bottom of the scrolling box (pinned by CSS)
// instead of inside the card, so a long result never hides them below the fold.
const trainingInviteNav=()=>row(btn('あとで訓練','skipTraining()')+btn('訓練する ›','beginTraining()','big'))
function trainingInviteCard(nav=true){
 return '<section class="trainingInvite"><small>レベルアップ</small><h2>訓練枠が3つ解放！</h2>'+SLTutorial.trainingNote()+'<p>今すぐ訓練するか、おじ詳細からあとで訓練できます。</p>'+
 (nav?trainingInviteNav():'')+'</section>'
}
function resumeTrainingInvite(){
 start('train-invite',topbar('試合後の訓練','')+foot('<div class="match report">'+trainingInviteCard(false)+'</div>'+trainingInviteNav()))
}
function beginTraining(){
 if(!hasTrainingInvite())return
 trainingBack=mode==='result'?'result':'train-invite';slots=[];trainingSlot=-1;training()
}
function skipTraining(){
 if(!hasTrainingInvite())return
 const next={...data,id};delete next.trainingInvite
 if(!commit(next))return
 data=next;slots=[];trainingSlot=-1
 if(SLTutorial.toRoom())return
 if(mode==='result')return result()
 profile()
}
function trainingDone(){
 const dest=trainingBack;trainingBack='profile';slots=[];trainingSlot=-1
 if(dest==='result')return result()
 if(dest==='train-invite'&&hasTrainingInvite())return resumeTrainingInvite()
 if(dest==='home')return home()
 profile()
}
function training(){
 const o=bag[rosterViewed()]
 if(!o||!ready(o))return trainingDone()
 if(!slots.length){slots=[null,null,null];trainingSlot=-1}
 const n=slots.filter(Number.isInteger).length
 const firstEmpty=slots.indexOf(null)
 if(trainingSlot<0&&firstEmpty>=0)trainingSlot=firstEmpty
 const card=panel('<div class="trainingPlan"><div class="trEyebrow">訓練メニュー <b>'+n+' / 3 枠</b></div>'+
 '<div class="trSlots">'+slots.map((v,j)=>btn('<small>'+ (j+1)+'枠目</small><b>'+(v===null?'未選択':train[v])+'</b>','trainingSlot='+j+';training()',trainingSlot===j?'on':'')).join('')+'</div>'+
 '<p id="trainChoiceHelp" class="trHint">'+(trainingSlot<0?'3枠選択済み。上の枠を'+((typeof OjiDesk!=='undefined'&&OjiDesk.large())?'クリック':'タップ')+'すると変更できます。':(trainingSlot+1)+'枠目のメニューを選んでください。同じ訓練も選べます。')+'</p>'+
 '<div class="grid trChoices">'+train.map((s,i)=>btn(s+'<br><small>'+(i===trainFocus[o.talent]?'得意 ・ ':'')+(stats[i]||'体重')+'</small>','chooseTraining('+i+')').replace('<button ',trainingSlot<0?'<button disabled aria-describedby="trainChoiceHelp" ':'<button ')).join('')+'</div>'+
 '<details class="rules trDetails"><summary>効果の出方</summary><p>基本の上昇量に、成功度と順番の補正がかかります。得意メニューは大成功しやすくなります。</p><p>1枠目 ×1.5 ／ 2枠目 ×1.2 ／ 3枠目 ×1.0</p><p>基礎能力が82を超える分は伸びがゆるやかになります。肩力・脚力・体幹の上限は'+ABILITY_MAX+'です。</p><p>Lv.5以降に解放される枠は「成長」が高いおじほど伸びやすくなります。体重の伸びは変わりません。</p></details></div>')
 start('train',topbar('訓練 '+((o.used??0)+1)+' / '+MAX_TRAIN_GROUPS,trainingBack==='home'?'':btn('戻る','trainingDone()'))+foot(card+
 '<button class="big trainRun" onclick="grow()"'+(n!==3?' disabled':'')+'>訓練を始める</button>'))
}
function chooseTraining(i){
 if(mode!=='train'||trainingSlot<0||!train[i])return
 slots[trainingSlot]=i;trainingSlot=slots.indexOf(null);sound('trainSet',.8);training()
}
function trainingValues(o){return [...abilities(o),o.kg]}
function trainingTable(a,b,includeAll=false){
 return '<dl class="trDeltas">'+trainingNames.map((name,i)=>{
  const diff=b[i]-a[i],unit=i===3?' kg':'',sign=diff>0?'+':''
  return !diff&&!includeAll?'':'<div><dt>'+name+'</dt><dd>'+a[i]+' → <b>'+b[i]+unit+'</b></dd><dd class="'+(diff>0?'rise':'same')+'">'+(diff?sign+diff+unit:'変化なし')+'</dd></div>'
 }).join('')+'</dl>'
}
const TRAIN_GO_SE='trainGo1' // v102: A に決定
function grow(){
 if(mode!=='train'||slots.length!==3||!slots.every(i=>Number.isInteger(i)&&train[i]))return
 const T=rosterViewed(),old=bag[T];if(!ready(old))return
 sound(TRAIN_GO_SE,.85) // v101: ジャキーン (candidate chosen by the owner)
 const o={...old,s:[...old.s]},talent=trainFocus[o.talent],talents=[[0],[1,3],[2,4]]
 const before=trainingValues(old)
 const log=slots.map((i,j)=>{
  const a=random(),n=a<.03?0:a<.2?1:a<(i===talent?.67:.85)?2:3,d=practiceGain(o,i,j,n)
  const pre=trainingValues(o)
  if(i===3)o.kg=min(146,o.kg+d)
  else for(const index of talents[i])o.s[index]=trainStatGain(o.s[index],d)
  return {i,n,j,pre,post:trainingValues(o)}
 })
 o.used=(o.used??0)+1
 const next={...data,id,bag:bag.map((v,i)=>i===T?o:v)}
 if(hasTrainingInvite())delete next.trainingInvite
 const badges=OjiAchievements.record(next,{train:1})
 if(!commit(badges.next))return
 data=badges.next;bag=data.bag;slots=[];trainingSlot=-1
 OjiAchievements.notice(badges.unlocks)
 const total=trainingTable(before,trainingValues(o),true)
 trainingReveal={log,count:0,fx:null}
 const rows=log.map(({i,n,j,pre,post})=>{
  let delta=trainingTable(pre,post)
  if(!pre.some((v,k)=>v!==post[k]))delta='<p class="trUnchanged">'+trainingNames[i]+' '+pre[i]+(i===3?' kg':'')+' → '+post[i]+(i===3?' kg':'')+'　変化なし</p>'
  const kind=n===3?'great':n===2?'success':'flat'
  return '<section class="trEntry" data-tr-index="'+j+'" data-grade="'+kind+'"><div><small>'+(j+1)+'枠目</small><b>'+train[i]+'</b><span class="trPending">判定待ち</span><strong class="trResultName" hidden>'+TRAIN_GRADE[n]+'</strong></div><div class="trEntryDelta" hidden>'+delta+'</div></section>'
 }).join('')
 start('grow',topbar('訓練結果','')+SLtraining.markup(o,log)+SLtraining.report(panel('<div class="trainingReport"><div class="trEyebrow">訓練結果<b id="trRevealProgress">0 / 3</b></div>'+
 '<p id="trRevealLive" class="trRevealLive" role="status" aria-live="polite"></p><div class="trBreakdown">'+rows+
 '</div><div id="trRevealSkip">'+btn('すべて表示','skipTrainingReveal()','trRevealSkip')+'</div><div id="trRevealTotal" class="trRevealTotal" hidden><div class="trEyebrow">今回の合計<b>3枠 実行済み</b></div>'+total+'</div></div>'))+
 '<div id="trRevealFinish" hidden>'+row(btn('おじ詳細','trainingBack="profile";trainingDone()')+
 (SLTutorial.firstBout()?btn('おじリウムへ ›','SLTutorial.toRoom()||trainingDone()','big'):btn(trainingBack==='result'?'試合結果へ ›':'次へ ›','trainingDone()','big')))+'</div>')
}
const TRAIN_GRADE=['大失敗','失敗','成功','大成功']
let trainingReveal=null
function cancelQueuedTrainingSounds(){
 for(const cancel of trainingReveal?.queuedSounds||[])cancel()
 if(trainingReveal)trainingReveal.queuedSounds=null
}
function advanceTrainingReveal(now=age,skip=false){
 const s=trainingReveal
 if(mode!=='grow'||!s||s.count>=s.log.length)return
 let through=s.count;const timing=SLtraining.reveals()
 while(through<s.log.length&&(skip||now>=timing[through]))through++
 if(through===s.count)return
 if(skip){s.fx=null;cancelQueuedTrainingSounds()}
 // A slow frame may reveal multiple rows, but their short notifications must
 // not double up. Keep the existing final-row success cue right where it is.
 let missDelay=!skip&&through-s.count>1&&s.log[through-1].n>=2?.43:0
 while(s.count<through){
  const j=s.count++,entry=s.log[j],node=$('[data-tr-index="'+j+'"]'),special=!skip&&j===through-1&&entry.n>=2
  node?.setAttribute?.('data-open','1')
  if(special)node?.setAttribute?.('data-live','1')
  const badge=node?.querySelector?.('.trResultName'),pending=node?.querySelector?.('.trPending'),delta=node?.querySelector?.('.trEntryDelta')
  if(badge)badge.hidden=false
  if(pending)pending.hidden=true
  if(delta)delta.hidden=false
  if(special){
   s.fx={kind:entry.n,at:now}
   sound(entry.n===3?'trainGreat':'trainSuccess',entry.n===3?.81:.72)
  }else if(!skip&&entry.n<2){
   const cancel=sound('trainMiss',.60,missDelay)
   if(missDelay>0&&cancel)(s.queuedSounds??=[]).push(cancel)
   missDelay+=.157
  }
 }
 const read=$('#trRevealProgress'),ann=$('#trRevealLive')
 if(read)read.textContent=s.count+' / '+s.log.length
 if(ann)ann.textContent=skip?'3枠の訓練結果を表示しました':s.count+'枠目：'+TRAIN_GRADE[s.log[s.count-1].n]
 if(s.count>=s.log.length){
  const total=$('#trRevealTotal'),finish=$('#trRevealFinish'),fast=$('#trRevealSkip')
  if(total)total.hidden=false
  if(finish)finish.hidden=false
  if(fast)fast.hidden=true
 }
}
function skipTrainingReveal(){advanceTrainingReveal(age,true)}

const mealNames=['焼き鳥','おにぎり','ラーメン']
let tankSize=OjiRoomSize.get()
const defaultView={az:-.25,elev:.73,zoom:1.07}
// Placement state belongs to the diorama, never to the saved athlete or a match.
const caseSeats=TankWorld.caseSeats()
let nextCaseSquabble=0,encounters=0,nextMingle=0,nextRoomShoulder=0,nextCrossWalk=0,roomCrossings=0
let nextRoomHabit=0,habitNumber=0
const roomMotion=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null
const liftHeight=35
function carryHint(carry){
 const tag=$('.visitHint')
 if(tag)tag.innerHTML=carry?'<span>そっと離して置く</span><span>弾いて投げる</span>':OjiDesk.motionText()
}
function benchNear(a,x,y,gx=a.x,gz=a.z){
 if(food)return null
 let match=null,best=28
 const k=ringScene.tankOptions()?.k||30
 for(const s of OjiRoomPlay.roomSeats(caseSeats)){
  if(OjiRoomPlay.busy(s,a))continue
  const [sx,sy]=ringScene.tankScreen(s.x/32,s.top,s.z/32)
  // Either the finger or the projected landing point may be over the seat.
  const groundDist=hypot(gx-s.x,gz-s.z)
  const fingerDist=hypot(sx-x,sy-y)*32/k
  const d=min(groundDist+3,fingerDist)
  if(d<best){match=s;best=d}
 }
 return match
}
function moveLift(p,x,y,dx,dy){
 const a=p.held,k=(ringScene.tankOptions()?.k||30)/32,az=tankView.az
 const side=dx/k,forward=dy/(k*sin(tankView.elev))
 if(a.roomEscape){
  guideRoomEscape(a,p,side*cos(az)+forward*sin(az),-side*sin(az)+forward*cos(az))
  if(!p.moves)p.moves=[];p.moves.push({x,y,ms:p.time});if(p.moves.length>4)p.moves.shift();return
 }
 p.gx=clamp((p.gx??a.x)+side*cos(az)+forward*sin(az),-tankSize.x,tankSize.x)
 p.gz=clamp((p.gz??a.z)-side*sin(az)+forward*cos(az),-tankSize.z,tankSize.z)
 a.y=liftHeight;a.targetSeat=benchNear(a,x,y,p.gx,p.gz)
 if(!a.targetSeat){a.x=p.gx;a.z=p.gz}
 if(!p.moves)p.moves=[]
 p.moves.push({x,y,ms:p.time})
 while(p.moves.length>2&&p.moves[1].ms<p.time-65)p.moves.shift()
}
function releaseLift(p,x,y,stamp){
 const a=p.held,k=(ringScene.tankOptions()?.k||30)/32,az=tankView.az
 if(x!==p.lx||y!==p.ly){
  p.time=stamp
  moveLift(p,x,y,x-p.lx,y-p.ly)
 }
 if(a.roomEscape){
  const spot=TankWorld.escapeReturnSpot(p.gx??a.x,p.gz??a.z,tankSize,men,a)
  carryHint(false)
  if(spot){restoreRoomEscape(a,spot,true);sound('tap',.47)}else resettleRoomEscape(a)
  return
 }
 const lag=stamp-p.time,first=p.moves?.[0]
 const dx=first?x-first.x:0,dy=first?y-first.y:0
 const elapsed=first?max(16,stamp-first.ms):1
 const speed=1000*hypot(dx,dy)/elapsed
 const fling=lag>=0&&lag<=64&&hypot(dx,dy)>=14&&speed>=650
 const target=a.targetSeat&&benchNear(a,x,y,p.gx,p.gz)
 a.held=false;OjiRoomPlay.release(a);a.targetSeat=null;a.chatUntil=0;a.state=2;a.wait=2.1;a.cool=t+2.1
 carryHint(false)
 if(fling){
  a.x=p.gx??a.x;a.z=p.gz??a.z
  const lateral=dx*520/(elapsed*k),depth=dy*520/(elapsed*k*sin(tankView.elev))
  const mag=min(1,485/max(1,hypot(lateral,depth)))
  a.u=clamp(mag*(lateral*cos(az)+depth*sin(az)),-467,467)
  a.w=clamp(mag*(depth*cos(az)-lateral*sin(az)),-467,467)
  a.v=clamp(68+speed*.128,145,370);a.spin=a.u/110;a.launched=true;a.tossContact=false;a.wallVoxUntil=t
  sound('toss',.76)
 }else if(target?.bed&&OjiRoomPlay.reserveLiftBed(a,target)){
  sound('tap',.51)
 }else if(target&&!target.bed){
  a.bench={room:!!target.key,until:Infinity,slot:target,time:t,fromX:a.x,fromZ:a.z,fromDir:a.dir,blend:0}
  a.action='bench';sound('tap',.51)
 }else{
  a.placing=t+.21;a.action='carry'
 }
}
function followBench(a){
 OjiRoomPlay.beforeBench(a)
 const q=a.bench,s=q.slot
 let u=clamp((t-q.time)/.24,0,1);u=u*u*(3-2*u)
 if(q.leave){
  a.x=s.x+cos(s.dir)*28*u;a.z=s.z+sin(s.dir)*28*u
  a.dir=s.dir;a.y=0;q.blend=1-u
  if(u>=1)a.bench=null
 }else{
  a.x=q.fromX+(s.x-q.fromX)*u;a.z=q.fromZ+(s.z-q.fromZ)*u
  a.dir=q.fromDir+Math.atan2(sin(s.dir-q.fromDir),cos(s.dir-q.fromDir))*u
  a.y=liftHeight*(1-u);q.blend=u
 }
 a.action=a.bench?'bench':''
}
let food=null,menuMeal=false,tankView={...defaultView},tapTime=-2,touches=new Map(),pinching=null,pinchLock=false
const roomMenuMarks={
 registry:'<path d="M3.5 5.3a3 3 0 0 1 3-2.8h13v17h-13a3 3 0 0 0 0 3h13M3.5 5.3V20m4-16.3v15.8"/><circle cx="13.4" cy="8" r="2"/><path d="M10.1 14.8v-1a3.3 3.3 0 0 1 6.6 0v1Z"/>',
 cards:'<path d="M7 6h12a1.7 1.7 0 0 1 1.7 1.7v12.5A1.7 1.7 0 0 1 19 22H7a1.7 1.7 0 0 1-1.7-1.8V7.7A1.7 1.7 0 0 1 7 6Z"/><path d="M2.5 15.8V3.3A1.7 1.7 0 0 1 4.2 1.6h12.1M12.9 10.5l2.3 3.5-2.3 3.5-2.3-3.5 2.3-3.5Z"/>',
 train:'<path d="M2.2 10v4m3-6v8m3-11v14m7.6-14v14m3-11v8m3-6v4M8.2 12h7.6"/>',
 wardrobe:'<path d="m8 3-5.3 3.5 3 5.2 2.4-1v10h7.8v-10l2.4 1 3-5.2L16 3a4.3 4.3 0 0 1-8 0Z"/>',
 bag:'<path d="M3.6 8h16.8l1.2 13.1H2.4L3.6 8Z"/><path d="M8.3 10.7V6a3.7 3.7 0 0 1 7.4 0v4.7"/>',
 duel:'<path d="M3 3.1 7 4l9.6 9.5-3.2 3.3L3.8 7 3 3.1Zm10.4 5.9 4-5 3.6-.9-.9 3.8-4.4 4.5M9 14.5l-2.8 2.7m-2-1.8 4.1 4.2m-2-2L3 21m12.5-5.4 4.2 4.2m-2.2-2.1L21 21"/>'
}
let roomInspect=null
let nextLedgeAttempt=0
let nextRoomEscape=0
const roomEscapeOdds=.15
function roomEscapeVisible(x,z,y){
 if(!ringScene.tankOptions()?.k)return false
 // Pickable torso rather than shoes: the footer may cover the very bottom at a deep orbit.
 const [sx,sy]=ringScene.tankScreen(x/32,y/32+.059+1.18,z/32)
 return Number.isFinite(sx+sy)&&sx>20&&sx<W-20&&sy>H*.153&&sy<H*.777
}
function beginRoomEscape(a,s,roll=random()){
 if(roll>=roomEscapeOdds||t<nextRoomEscape||men.some(b=>b!==a&&b.roomEscape)||food||press?.sel===a)return false
 const {nx,nz}=s.wall
 if(nx*sin(tankView.az)+nz*cos(tankView.az)<.24)return false
 let p=null
 for(const slide of [0,-22,22,-39,39]){
  const q=TankWorld.escapeSpot(tankSize,s.wall,a.x,a.z,slide)
  if(q&&roomEscapeVisible(q.x,q.z,q.y)){p=q;break}
 }
 if(!p)return false
 a.roomLedge=null
 a.roomEscape={...p,x0:a.x,z0:a.z,y0:a.y,groundX:s.x,groundZ:s.z,at:t,phase:'climb',nextView:t+2,hiddenAt:null}
 a.roomRestPose=null;a.chatUntil=0;a.partner=null;a.targetSeat=null;a.walk=0;a.tilt=0
 nextRoomEscape=t+65
 return true
}
function restoreRoomEscape(a,point=null,hand=false){
 const s=a.roomEscape;if(!s)return false
 const [x,z]=point||TankWorld.escapeReturnSpot(s.groundX,s.groundZ,tankSize,men,a,true)
 a.roomEscape=null;a.roomLedge=null;a.targetSeat=null;a.held=false;a.roomRestPose=null;a.roomHabit=null
 a.x=x;a.z=z;a.y=hand?liftHeight:0;a.u=a.v=a.w=a.tilt=a.spin=a.walk=0;a.launched=false
 a.placing=hand?t+.21:0;a.wait=1.5;a.state=2;a.cool=t+1.5;a.habitAfter=t+12
 a.action=hand?'carry':''
 return true
}
function resettleRoomEscape(a){
 const s=a.roomEscape;if(!s)return false
 a.held=false;a.targetSeat=null;a.placing=0;a.tilt=a.u=a.v=a.w=a.spin=0
 const beyond=s.nx?a.x*s.nx>=tankSize.paneX*32+4:a.z*s.nz>=tankSize.paneZ*32+4
 Object.assign(s,{phase:'resettle',at:t,x0:a.x,z0:a.z,y0:a.y,returnPoint:null,viaTop:!beyond,hiddenAt:null,nextView:t+.8})
 a.action='carry';return true
}
function roomEscapeStep(a,quiet){
 const s=a.roomEscape;if(!s||a.held)return false
 a.walk=0
 if(s.phase==='climb'){
  const p=TankWorld.escapeFlight(s,t-s.at,tankSize)
  a.x=p.x;a.z=p.z;a.y=p.y;a.action='roomEscapeClimb'
  a.dir=Math.atan2(s.nz,s.nx);a.tilt=0
  if(!p.done)return true
  s.phase='parked';s.nextView=t+.75;s.hiddenAt=null
  sound('floor',.24)
 }
 if(s.phase==='resettle'){
  const age=t-s.at
  if(s.viaTop){
   const p=TankWorld.escapeFlight(s,age,tankSize)
   a.x=p.x;a.z=p.z;a.y=p.y;a.action='carry'
   if(!p.done)return true
  }else{
   const n=clamp(age/.35,0,1),u=n*n*(3-2*n)
   a.x=s.x0+(s.x-s.x0)*u;a.z=s.z0+(s.z-s.z0)*u;a.y=s.y0+(s.y-s.y0)*u
   a.action='carry'
   if(n<1)return true
  }
  s.phase='parked';s.nextView=t+.75;s.hiddenAt=null
 }
 a.x=s.x;a.z=s.z;a.y=s.y;a.action='roomEscapeOutside'
 a.u=a.v=a.w=a.tilt=a.spin=0
 const ang=tankView.az
 turnTank(a,a.x+sin(ang)*48,a.z+cos(ang)*48,quiet?.018:.030,2.0)
 if(t>=s.nextView&&press?.sel!==a){
  s.nextView=t+.6
  const visible=roomEscapeVisible(s.x,s.z,s.y)
  s.hiddenAt=visible?null:s.hiddenAt??t
  if(s.hiddenAt!==null&&t-s.hiddenAt>2.8){restoreRoomEscape(a);return false}
 }
 return true
}
function guideRoomEscape(a,p,dx,dz){
 const s=a.roomEscape,wx=tankSize.paneX*32,wz=tankSize.paneZ*32
 p.gx=clamp((p.gx??a.x)+dx,-wx-27,wx+27)
 p.gz=clamp((p.gz??a.z)+dz,-wz-27,wz+27)
 a.x=p.gx;a.z=p.gz;a.targetSeat=null
 s.returnPoint=TankWorld.escapeReturnSpot(a.x,a.z,tankSize,men,a)
 const edge=Math.min(Math.abs(wx-Math.abs(a.x)),Math.abs(wz-Math.abs(a.z)))
 const near=Math.exp(-((edge/14)**2)),top=((tankSize.paneY??5.19)+.10-.059)*32
 s.liftAim=liftHeight+(top-liftHeight)*near
}

function releaseRoomLedge(a,startled){
 const ledge=a.roomLedge
 if(!ledge)return false
 const {nx,nz}=ledge.wall
 a.roomLedge=null;a.x=clamp(a.x,-tankSize.x+.2,tankSize.x-.2);a.z=clamp(a.z,-tankSize.z+.2,tankSize.z-.2)
 a.u=-nx*31;a.w=-nz*31;a.v=-10;a.spin=.55*(a.i%2?1:-1)
 a.launched=false;a.roomRestPose=null;a.action='air';a.habitAfter=t+14
 // v93: the observing camera keeps following him when he gets off the glass.
 if(startled&&!muted)globalThis.OjiVoice?.grab?.(a.i,a.o)
 return true
}
function roomLedgeStep(a,quiet){
 const s=a.roomLedge
 if(!s){
  const h=a.roomHabit
  if(!h||h.kind!=='wall'||h.started===null||t-h.started<.60||t<nextLedgeAttempt||food||press?.sel===a||men.some(b=>b.roomLedge))return false
  nextLedgeAttempt=t+25+random()*15
  if(hypot(h.wall.x-a.x,h.wall.z-a.z)>2||random()<.38)return false
  a.roomLedge={at:t,wall:h.wall,x:a.x,z:a.z}
  TankWorld.stopHabit(a,t,16)
  return false
 }
 const elapsed=t-s.at
 if(elapsed>6.4||food){releaseRoomLedge(a,false);return false}
 if(elapsed>=2.12&&!s.escapeChecked){
  s.escapeChecked=true
  if(beginRoomEscape(a,s))return roomEscapeStep(a,quiet)
 }
 const {nx,nz}=s.wall,q=clamp(elapsed/.92,0,1),ease=q*q*(3-2*q)
 const pane=(nx?tankSize.paneX:tankSize.paneZ)*32
 const beside=(pane-(.34+(quiet?0:.027*sin(elapsed*3.4)))*32)*ease
 a.x=s.x*(1-ease)+(nx?nx*beside:s.x*ease)
 a.z=s.z*(1-ease)+(nz?nz*beside:s.z*ease)
 a.y=ease*((tankSize.compact?Math.max(38,32*(tankSize.paneY-2)):102)+(quiet?0:2.5*sin(elapsed*4.2)));a.dir=s.wall.targetAngle
 a.u=a.v=a.w=a.tilt=a.spin=a.walk=0
 a.action='glassLedge';return true
}
function roomTapTarget(a){
 if(!a||!men.includes(a))return
 if(releaseRoomLedge(a,true))return
 if(roomInspect===a)return
 roomFocusEnter(a)
 if(!a.held&&!a.placing&&!a.launched&&!a.roomFall&&!a.roomShoulder&&!a.snackSlide&&a.y<2){
  a.noticeAt=t
 }
}
function roomMenuIcon(type){return '<svg class="roomMenuMark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+roomMenuMarks[type]+'</svg>'}
function roomMenuButton(type,label,action,cl=''){return btn(roomMenuIcon(type)+'<span>'+label+'</span>',action,cl)}
// v101: "おじリウム 2/2" — who is in the room against how many it holds.
function roomHeadcount(){
 try{const r=boardRoomRosterState();if(!r)return '';return '<span class="roomHeadcount" aria-label="部屋の人数 '+r.people.size+'人、定員'+r.cap+'人">'+r.people.size+'/'+r.cap+'</span>'}catch{return ''}
}
// v101: once, after the room is first made bigger, say that there is space and where to fill it.
const ROOM_SPACE_NOTE='ojiRoomSpaceNoteV1'
function roomSpaceNote(){
 if(mode!=='home'||noSave||ui.querySelector('.ojiTour,.ojiRoomNote,dialog[open]'))return
 let seen=false;try{seen=localStorage.getItem(ROOM_SPACE_NOTE)==='1'}catch{}
 // v102: also once after each pack that brings new ojis home, when the room has space
 const afterPack=globalThis.roomSpaceAfterPack===true;globalThis.roomSpaceAfterPack=false
 if(seen&&!afterPack)return
 let r=null;try{r=boardRoomRosterState()}catch{}
 if(!r||r.locked||(r.cap<=2&&!afterPack)||r.people.size>=r.cap||bag.length<=r.people.size)return
 try{localStorage.setItem(ROOM_SPACE_NOTE,'1')}catch{}
 const box=document.createElement('section')
 box.className='ojiRoomNote';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','ojiRoomNoteTitle')
 box.innerHTML='<div class="ojiRoomNoteShade"></div><div class="ojiTourCard ojiRoomNoteCard"><header class="ojiTourHead"><small>おじリウム</small></header>'+
  '<h2 id="ojiRoomNoteTitle">部屋に空きがあります</h2><p>部屋に入れられるおじさんの数に空きがあります。<b>おじ名簿</b>から追加できます。</p>'+
  '<nav class="ojiTourActions"><button type="button" class="ojiTourSkip" onclick="closeRoomSpaceNote()">閉じる</button><button type="button" class="ojiTourNext" onclick="closeRoomSpaceNote(true)">おじ名簿へ <span aria-hidden="true">›</span></button></nav></div>'
 ui.appendChild(box);OjiUIFeedback.cue?.('uiDrawerOpen')
 box.querySelector('.ojiTourNext')?.focus?.({preventScroll:true})
}
function closeRoomSpaceNote(go=false){
 ui.querySelector('.ojiRoomNote')?.remove()
 if(go){OjiUIFeedback.cue?.('uiForward');list()}else OjiUIFeedback.cue?.('uiDrawerClose')
}
function homeRosterShortcut(o){
 // v102: left half opens おじ名簿, right half shows the 戦闘用 oji and opens its close-up in the room
 const name=escapeFighter(o.name)
 return '<div class="ojiHomeRoster" role="group" aria-label="おじ名簿と戦闘用のおじ">'+
  '<button type="button" class="ojiHomeRosterOpen" aria-label="おじ名簿を開く" onclick="OjiUIFeedback.cue(\'uiDrawerOpen\');list()">'+roomMenuIcon('registry')+'<b>おじ名簿</b></button>'+
  '<button type="button" class="ojiHomeRosterLine ojiHomeRosterFighter" aria-label="戦闘用：'+name+'、'+OjiXP.accessible(o)+'。部屋で見る" onclick="roomFocusEntrant()">'+
  '<span class="ojiHomeRosterTag">戦闘用</span><span class="ojiHomeRosterCurrent"><strong title="'+name+'">'+name+'</strong>'+OjiXP.tag(o)+'</span></button></div>'
}
function resetRoomAmbience(){
 encounters=roomCrossings=habitNumber=roomHabitTries=0;nextRoomWave=t+11.5+roomWaveRoll()*7;nextRoomHabit=t+4.35;nextCaseSquabble=t+1.25;nextMingle=t+4;nextRoomShoulder=t+.85;nextCrossWalk=t+.57
}
const legacyRoomNotices=new WeakSet()
function home(care=false){
 rosterView=null
 if(!bag.length)return title()
 if(pendingReceipt())return roster(true)
 // A direct launch is read-only, including legacy saves with inferred appearance.
 if(!care&&mode&&mode!=='brand-title')save()
 OjiRoomPlay.activate(data)
 start('home','<header class="caseTop">'+SLTitle.drawRoomBrand()+
 '<div class="caseTools" role="group" aria-label="おじリウムの操作">'+
 OjiChrome.homeTools()+'</div></header>'+
 '<button hidden type="button" class="ojiRoomCoinKey" aria-label="水槽に落ちているものを拾う" onclick="roomCoinKey()">拾う</button>'+
 '<div class="caseControls" role="group" aria-label="視点の調整">'+btn('−','adjustTank(-.21)','zoomKey').replace('<button ','<button aria-label="視点を縮小" ')+btn('＋','adjustTank(.21)','zoomKey').replace('<button ','<button aria-label="視点を拡大" ')+btn('視点を戻す','resetTank()')+'</div>'+
 foot('<p class="visitHint">'+OjiDesk.motionText()+'</p>'+
 '<nav class="tankHomeActions roomMenuGrid" aria-label="メインメニュー">'+OjiCare.roomActions()+homeRosterShortcut(me())+
 roomMenuButton('duel',SLTutorial.canResume()?'初戦へ':'対戦','SLTutorial.homeFight()','big ojiRoomFightButton')+'</nav>')+OjiCare.feedMenu())
 const liveRoom=OjiRoomPlay.openRoom(data),view=OjiShopStore.roomView(data,id,id,liveRoom),group=view.indices
 const assigned=OjiRoomPlay.actualPeople(bag,view.room,men)
 if(assigned){
  if(!men.length&&assigned.length){food=null;tankView={...defaultView};resetRoomAmbience()}
  men=assigned
 }
 else if(group.length!==men.length||group.some((n,j)=>men[j].i!==n||men[j].o!==bag[n]&&(!men[j].o.shopPersonId||men[j].o.shopPersonId!==bag[n].shopPersonId))){
  food=null;tankView={...defaultView}
  resetRoomAmbience()
  // Two foreground visitors and an open center leave space for the first meal.
  const layout=[[-107,-98],[-20,-105],[87,-99],[-103,-20],[21,-14],[105,-21],[-88,71],[24,51],[111,69],[-14,111]]
  men=group.map((num,i)=>({
   o:bag[num],i:num,x:(tankSize.compact?OjiRoomSize.compactSpawns[i][0]:layout[i][0]*tankSize.scale)+r(12)-6,z:(tankSize.compact?OjiRoomSize.compactSpawns[i][1]:layout[i][1]*tankSize.scale)+r(12)-6,y:0,u:0,v:0,w:0,
   dir:[2.42,.94,1.68,.72,2.13,2.62,1.5,.48,2.18,2.8][i],wait:1+random()*5,
   state:i%4,spin:0,tilt:0,walk:0,action:'',seat:-1,held:false,flinch:0,cool:0,bench:null,targetSeat:null,placing:0}))
 }else for(const v of men)v.o=bag[v.i]
 menuMeal=false;tapTime=-2;roomInspect=null
 // v93: coming back to the room always starts from the whole-room view.
 if(roomFocusZoom!=null){tankView.zoom=roomFocusZoom;roomFocusZoom=null}
 tankView.zoomTo=null;tankView.fw=tankView.fx=tankView.fz=0
 if(care)OjiCare.show()
 SLTutorial.roomIntro()
 roomSpaceNote()
 if(liveRoom&&view.evicted>=0&&!legacyRoomNotices.has(liveRoom)){
  legacyRoomNotices.add(liveRoom);const actor=bag[view.evicted]
  if(actor)toast('戦闘用のおじを優先して入室表示しています。「'+escapeFighter(actor.name)+'」は保存せず部屋から外しています。')
 }
}
function tankTraining(){
 if(!me()){list();return}
 if(!ready(me())){profile();return}
 trainingBack='home';slots=[];trainingSlot=-1;training()
}
function mealMenu(){
 if(mode!=='home')return
 if(food)return toast((OjiShopStore.keyOf(food.item)?.name||mealNames[food.n])+'を食べています')
 menuMeal=!menuMeal
 const ui=$('#foodChoice');if(!ui)return
 ui.hidden=!menuMeal
 ui.innerHTML=menuMeal?'<div class="mealOptions"><b>何をあげる？</b><div>'+mealNames.map((name,i)=>btn(name,'feed('+i+')')).join('')+OjiRoomPlay.extraFood(data).map(x=>btn(x.name,"feed('"+x.id+"')")).join('')+'</div></div>':''
}
function compactMealChairs(f,ring){
 const n=ring.length
 let best=null
 const a0=Math.atan2(ring[0][1].z-f.z,ring[0][1].x-f.x)
 for(const rad of [f.radius,f.radius-5,f.radius+4])for(let j=0;j<28;j++){
  const angle=a0+j*PI/14
  const chairs=ring.map((_,i)=>{
   const th=angle+i*2*PI/n
   return [f.x+cos(th)*rad,f.z+sin(th)*rad,th]
  })
  if(chairs.some(([x,z])=>!TankWorld.floorSafe(x,z,tankSize)))continue
  const cost=chairs.reduce((acc,k,i)=>acc+hypot(k[0]-ring[i][1].x,k[1]-ring[i][1].z),0)+Math.abs(rad-f.radius)*.7
  if(!best||cost<best.cost)best={cost,chairs}
 }
 return best
}
function assignSeats(f){
 const awake=men.filter(a=>!TankWorld.isInactive(a))
 f.diners=new Set(awake.map(a=>a.i))
 const count=awake.length
 if(!count)return
 const ring=awake.map(a=>[Math.atan2(a.z-f.z,a.x-f.x),a]).sort((a,b)=>a[0]-b[0])
 const base=ring[0][0]
 let best=tankSize.compact?compactMealChairs(f,ring):null
 if(!best)for(let j=0;j<16;j++){
  const shift=j*2*PI/(16*count)
  let chairs=ring.map(([dir,a],i)=>{
   const th=base+shift+i*2*PI/count,rad=f.radius
   return [f.x+cos(th)*rad,f.z+sin(th)*rad,th]
  })
  const cost=chairs.reduce((acc,k,i)=>acc+hypot(k[0]-ring[i][1].x,k[1]-ring[i][1].z),0)
  if(!best||cost<best.cost)best={cost,chairs}
 }
 for(let i=0;i<count;i++){
  const a=ring[i][1],chair=best.chairs[i]
  a.seatX=chair[0];a.seatZ=chair[1];a.seat=chair[2];a.arrived=false
  a.mealRouteAt=t+.97+(a.i%4)*.062;a.mealRouteDist=hypot(a.x-a.seatX,a.z-a.seatZ)
 }
}
// Ambient ramen variance never consumes the recruitment roll stream.
let ramenMood=0x8ba9867b,nextRamenSpat=0
function rollsRamenSpat(){
 ramenMood=(Math.imul(ramenMood,1664525)+1013904223)>>>0
 return ramenMood/4294967296<.21
}
function mealSeatSpace(f,a,x,z,reserve=false){
 if(!TankWorld.floorSafe(x,z,tankSize))return false
 for(const b of men){
  if(a===b||b.held||b.roomEscape||b.launched||b.y>6)continue
  let dx=x-b.x,dz=z-b.z
  if(TankWorld.isInactive(b)){
   // Same elongated ground footprint as the room-separation solver.
   const ux=sin(b.dir),uz=-cos(b.dir),reach=clamp(dx*ux+dz*uz,-32,32)
   dx-=reach*ux;dz-=reach*uz
  }
  if(hypot(dx,dz)<(b.arrived?26:23))return false
  if(reserve&&f.diners.has(b.i)&&hypot(x-b.seatX,z-b.seatZ)<22)return false
 }
 return true
}
function checkMealRoute(f,a,distance){
 if(t<a.mealRouteAt||distance<4.2)return
 const last=a.mealRouteDist
 a.mealRouteAt=t+.83+(a.i%4)*.062
 a.mealRouteDist=distance
 if(!f.landed||last-distance>6)return
 // If a bench, sleeper or another diner blocks the ring, walk to the next
 // free place. Do not move the blocker or teleport the approaching actor.
 const bearing=Math.atan2(a.z-f.z,a.x-f.x)
 let best=null
 for(const radius of [f.radius,f.radius-8,f.radius+7]){
  for(let i=0;i<24;i++){
   const th=bearing+i*PI/12,x=f.x+cos(th)*radius,z=f.z+sin(th)*radius
   if(hypot(x-a.seatX,z-a.seatZ)<12||!mealSeatSpace(f,a,x,z,true))continue
   const dx=x-a.x,dz=z-a.z
   let score=hypot(dx,dz)+hypot(x-a.seatX,z-a.seatZ)*.18+abs(radius-f.radius)
   for(const u of [.32,.65])if(!mealSeatSpace(f,a,a.x+u*dx,a.z+u*dz))score+=27
   if(!best||score<best.score)best={x,z,th,score}
  }
 }
 if(best){
  a.seatX=best.x;a.seatZ=best.z;a.seat=best.th;a.mealRouteDist=hypot(a.x-best.x,a.z-best.z)
 }
}
function endRamenSpat(f){
 const s=f.spat
 if(!s)return
 f.spat=null;globalThis.OjiVoice?.interrupt?.(s.a.i)
}
function tryRamenSpat(f){
 if(!f.spicy||f.spat||f.eatingFor<.82||f.eatingFor>2.35||t<nextRamenSpat)return
 const diners=men.filter(a=>a.action==='eat'&&!a.held&&!TankWorld.isInactive(a))
 let pair=null,range=Infinity
 for(let i=0;i<diners.length;i++)for(let j=i+1;j<diners.length;j++){
  const a=diners[i],b=diners[j],d=hypot(a.x-b.x,a.z-b.z)
  if(d<range){range=d;pair=[a,b]}
 }
 if(!pair)return
 const [a,b]=pair,span=1.42
 f.spicy=false;f.spat={a,b,end:t+span};nextRamenSpat=t+11.7
 if(!muted)globalThis.OjiVoice?.pair?.('argue',a.i,b.i,span)
}
function feed(n){
 if(mode!=='home')return
 const extra=typeof n==='string'&&OjiRoomPlay.extraFood(data).some(a=>a.id===n)?OjiRoomPlay.makeExtra(n):null
 if(extra)n=2
 if(!Number.isInteger(n)||n<0||n>2)return mealMenu()
 if(food)return toast('まだ食べています')
 const drop=(extra||tankSize.compact)&&OjiRoomPlay.dropPoint()
 if((extra||tankSize.compact)&&!drop)return toast('餌を置ける広い場所がありません。もようがえで空けてください。')
 const choice=$('#foodChoice');if(choice){choice.hidden=true;choice.innerHTML=''}
 menuMeal=false
 TankWorld.whenFed(men);globalThis.OjiVoice?.stop?.()
 for(let a of men){
  if(!TankWorld.isInactive(a))TankWorld.stopHabit(a,t,5)
  a.chatUntil=0;a.partner=null;a.mad=0;a.wait=max(a.wait,1.3);a.targetSeat=null
  if(a.bench){
   a.y=0;a.bench.leave=true;a.bench.time=t
  }
 }
 food={n,y:255,v:0,left:1,x:0,z:14,landed:false,spin:n===0?-.68:.37,chewFor:0,eatingFor:0,placedAt:t,radius:[85,84,91][n]}
 if(extra){food.item=extra.item;food.extra=extra.meta;food.radius=extra.radius;food.stamp=t+.001;[food.x,food.z]=drop}
 if(tankSize.compact){food.roomFoodScale=.55;food.radius=Math.min(45,Math.round(food.radius*.51));[food.x,food.z]=drop}
 assignSeats(food);food.spicy=!extra&&n===2&&food.diners.size>=2&&rollsRamenSpat();sound('feed');OjiAchievements.action({feed:1})
}
function meet(a,b,forceArgue=false){
 const serial=++encounters
 const fresh=t>(a.nextRow?.[b.i]??0)&&(a.mad||0)<=t&&(b.mad||0)<=t
 const serious=fresh&&t>=nextCaseSquabble&&(forceArgue||a.o.person===0||b.o.person===0||serial%3===1)
 const span=serious?3.58+.22*(serial%4):2.32+.19*(serial%3)
 if(serious)nextCaseSquabble=t+3.42
 for(const [m,other] of [[a,b],[b,a]]){
  m.partner=other;m.chatUntil=t+span;m.cool=t+span+1.26;m.state=2;m.wait=span+.32
  m.mad=serious?m.chatUntil:0;m.roomChatKind=serious?'argue':'talk'
  m.nextRow??={};m.nextRow[other.i]=t+span+3.1
 }
 if(!muted)globalThis.OjiVoice?.pair?.(serious?'argue':'talk',a.i,b.i,span)
}
function crossingGoal(a){
 if(t<nextCrossWalk||a.cool>t||a.held||a.bench)return
 let partner=null,near=169
 for(const b of men){
  if(a===b||b.roomHabit||b.state!==1||!b.walk||b.roomShoulder||b.roomFall||b.held||b.bench||b.cool>t||
     (a.roomPairUntil?.[b.i]||0)>t)continue
  const d=hypot(a.x-b.x,a.z-b.z)
  if(d>42&&d<near){partner=b;near=d}
 }
 if(!partner)return
 const bx=partner.goalX??partner.x,bz=partner.goalZ??partner.z
 const walk=hypot(bx-partner.x,bz-partner.z)
 if(walk<17)return
 const q=min(.57,near*.49/walk),x=partner.x+(bx-partner.x)*q,z=partner.z+(bz-partner.z)*q
 a.goalX=clamp(a.x+1.25*(x-a.x),-110,110)
 a.goalZ=clamp(a.z+1.25*(z-a.z),-114,119)
 a.wait=max(a.wait,min(4.8,near/32+1))
 nextCrossWalk=t+1.28
}
function turnTank(a,x,z,dt,k=11){
 const desired=Math.atan2(z-a.z,x-a.x)
 a.dir+=Math.atan2(sin(desired-a.dir),cos(desired-a.dir))*(1-Math.exp(-dt*k))
}
function walkTank(a,x,z,dt,v){
 let dx=x-a.x,dz=z-a.z,d=hypot(dx,dz)
 if(d<.42)return false
 let step=min(d,dt*v)
 a.x+=dx/d*step;a.z+=dz/d*step
 turnTank(a,x,z,dt)
 return step>.40*dt*v
}

 let nextRoomWave=0,roomWaveSeed=0x6a05b123
 const roomWaveRoll=()=>((roomWaveSeed=(Math.imul(1664525,roomWaveSeed)+1013904223)>>>0)/4294967296)
 function lookForRoomWave(){
  if(food||press||t<nextRoomWave||!men.length||men.some(a=>a.roomHabit?.kind==='wave'))return
  const k=ringScene.tankOptions()?.k
  if(!k){nextRoomWave=t+1.5;return}
  const start=Math.floor(roomWaveRoll()*men.length);nextRoomWave=t+4.2
  for(let j=0;j<men.length;j++){
   const a=men[(j+start)%men.length]
   if(a.roomEscape||a.roomLedge||a.held||a.bench||a.furnitureUse||a.roomHabit||a.roomShoulder||a.roomFall||a.roomSnack||a.placing||a.launched||a.chatUntil>t||a.walk>.55)continue
   const [x,y,z]=ringScene.tankScreen(a.x/32,1.37,a.z/32)
   if(!(x>37&&x<W-37&&y>H*.168&&y<H*.70))continue
   if(men.some(b=>{
    if(a===b||b.held||b.roomEscape)return false
    const q=ringScene.tankScreen(b.x/32,1.40+b.y/32,b.z/32)
    return q[2]<z-.007&&Math.hypot(q[0]-x,q[1]-y)<Math.max(12,k*.46)
   }))continue
   if(TankWorld.startHabit(a,'wave',t,tankSize,men,tankView,roomWaveRoll())){
    nextRoomWave=t+23+roomWaveRoll()*15.6;return
   }
  }
 }
 let roomHabitTries=0
 function lookForRoomHabit(){
  if(food||t<nextRoomHabit)return
  const plan=['sleep','sit','squat','pushup','wall','sit','situp','squat','wall'],want=squatCoinWanted()?'squat':plan[habitNumber%plan.length],exercise=want==='pushup'||want==='situp',kind=exercise&&roomHabitTries>=3?'sit':want
  const rest=men.filter(a=>a.roomHabit).length
  if(rest>=min(3,max(1,men.length-1))||men.some(a=>a.roomHabit?.kind===kind)){
   nextRoomHabit=t+1.1;return
  }
  let started=false
  if(men.length){
   const first=(habitNumber*3+r(men.length))%men.length
   for(let j=0;j<men.length;j++){
    const a=men[(first+j)%men.length]
    if(press?.sel===a||a.roomEscape)continue
    if(TankWorld.startHabit(a,kind,t,tankSize,men,tankView,random())){
     started=true;break
    }
   }
  }
  if(started){habitNumber++;roomHabitTries=0;nextRoomHabit=t+6.1+random()*3.9}
  else{if(exercise&&++roomHabitTries>5){habitNumber++;roomHabitTries=0}nextRoomHabit=t+1.22+random()*.58}
 }


function updateTank(dt){
 lookForRoomHabit();lookForRoomWave()
 globalThis.OjiRoomDance?.tick({t,dt,men,bounds:tankSize,food,on:mode==='home'&&!document.hidden&&men.length>1&&!OjiChrome.paused()&&!OjiCare.active()&&!menuMeal&&!press})
 const f=food,quiet=!!roomMotion?.matches
 OjiRoomPlay.tick(f)
 if(f){
  const previousY=f.y
  f.v-=780*dt;f.y+=f.v*dt
  if(TankWorld.snackContact(f,men,previousY,dt,t,quiet,tankSize))sound('hit',.38)
  if(f.y<=0){f.y=0;if(!f.landed){f.landed=true;sound('floor',.68);f.v=max(0,-f.v*.19)}else if(f.v<0)f.v=0}
  else if(f.landed)f.v-=160*dt
 }
 const spat=f?.spat
 if(spat&&(t>=spat.end||[spat.a,spat.b].some(a=>a.held||a.launched||a.placing||a.roomFall||a.roomShoulder||TankWorld.isInactive(a))))endRamenSpat(f)
 let eaters=0
 const roomBefore=men.map(a=>({x:a.x,y:a.y,z:a.z}))
 for(let [i,a] of men.entries()){
  if(![a.x,a.y,a.z,a.u,a.v,a.w,a.dir,a.tilt,a.spin].every(Number.isFinite)){
   if(press?.held===a)clearTouch()
   const th=i*2.39996
   a.x=Number.isFinite(a.x)?clamp(a.x,-tankSize.x,tankSize.x):cos(th)*48
   a.z=Number.isFinite(a.z)?clamp(a.z,-tankSize.z,tankSize.z):sin(th)*49
   a.y=0;a.u=a.v=a.w=a.tilt=a.spin=0;a.dir=Number.isFinite(a.dir)?a.dir:0
   OjiRoomPlay.release(a)
   if(a.roomEscape)restoreRoomEscape(a)
   a.held=a.launched=false;a.wait=1.0;a.chatUntil=0;a.bench=a.targetSeat=a.roomHabit=a.roomRestPose=null;a.placing=0
   roomBefore[i]={x:a.x,y:a.y,z:a.z}
  }
  const diner=!f?.diners||f.diners.has(a.i)
  if(!a.held&&roomEscapeStep(a,quiet))continue
  let fly=a.y>.01||a.held||abs(a.v)>3
  a.walk=0;a.action=''
  if(roomLedgeStep(a,quiet))continue
  if(TankWorld.snackNudge(a,dt,tankSize))continue
  if(TankWorld.roomFallStep(a,t,tankSize))continue
  const collision=TankWorld.shoulderStep(a,t,tankSize)
  if(collision){
   if(collision>0){
    const encounter=a.roomShoulder
    const struck=collision===2?encounter?.a:encounter?.b
    sound('hit',collision===2?.47:.36)
    if(struck&&!muted)globalThis.OjiVoice?.bump?.(struck.i,collision===2?.84:.64)
   }
   continue
  }
  if(a.held){
   a.action='carry'
   if(a.roomEscape)a.y+=( (a.roomEscape.liftAim??liftHeight)-a.y)*(1-Math.exp(-dt*14))
   if(a.targetSeat){
    const b=1-Math.exp(-dt*19)
    a.x+=(a.targetSeat.x-a.x)*b;a.z+=(a.targetSeat.z-a.z)*b
   }
   continue
  }
  if(a.bench){followBench(a);continue}
  if(a.placing){
   const u=clamp((a.placing-t)/.21,0,1)
   a.y=liftHeight*u*u*(3-2*u);a.action='carry'
   if(u<=0){a.placing=0;a.action='';sound('floor',.23)}
   continue
  }
  if(fly||a.u||a.w){
   const prev={x:a.x,y:a.y,z:a.z},mayStrike=a.launched&&!a.tossContact
   a.y+=(a.v-371*dt)*dt;a.v-=742*dt;a.x+=a.u*dt;a.z+=a.w*dt;a.tilt+=a.spin*dt
   const prop=TankWorld.roomContact(a,prev,tankSize)
   if(prop){
    const into=a.u*prop.nx+a.w*prop.nz
    if(into<0){a.u-=1.19*into*prop.nx;a.w-=1.19*into*prop.nz}
    if(into< -79&&t>=(a.propTapUntil||0)){a.propTapUntil=t+.27;sound('floor',min(.43,-into/450))}
   }
   const struck=mayStrike&&TankWorld.roomTossCollision(a,men,prev,tankSize,t,quiet)
   if(struck){
    globalThis.OjiVoice?.interrupt?.(struck.i);sound('hit',.32)
    if(!muted)globalThis.OjiVoice?.bump?.(struck.i,1)
   }
   if(a.y<=0){
    a.y=0
    if(a.v< -81){sound('floor',min(.88,-a.v/358));a.launched=false}
    a.v=a.v< -87?-a.v*.25:0;a.u*=.57;a.w*=.59
    if(!a.v){a.u=a.w=a.spin=0;a.rise=t+.30;a.launched=false;a.tilt=Math.atan2(sin(a.tilt),cos(a.tilt))}
   }
   if(a.y>239){a.y=239;a.v=-abs(a.v)}
   let wall=0
   for(let [key,vel,b] of [['x','u',tankSize.x],['z','w',tankSize.z]])if(abs(a[key])>b){
    wall=max(wall,abs(a[vel]));a[key]=Math.sign(a[key])*b;a[vel]*=-.60
   }
   const hard=wall>76&&t>=(a.wallVoxUntil||0),voiced=hard&&!muted&&!!globalThis.OjiVoice?.wall
   if(wall>31)sound('glass',min(voiced?.34:.81,wall/204))
   if(hard){
    a.wallVoxUntil=t+.26
    if(voiced)globalThis.OjiVoice.wall(a.i,clamp((wall-66)/260,.15,1),a.o)
   }
   a.action='air';continue
  }
  a.tilt*=Math.max(0,1-dt*9)
  if(OjiRoomPlay.snack(a,dt,f)||(!f||OjiRoomPlay.isBedActive(a))&&OjiRoomPlay.drive(a,dt))continue
  const habit=TankWorld.habitStep(a,t,dt,quiet,tankSize,men,tankView)
  if(habit){
   if(habit>0)sound('glass',.082+(tankView.zoom-.72)*.032)
   continue
  }
  if(f&&!diner)continue
  if(f){
   const spat=f.spat
   if(spat&&(spat.a===a||spat.b===a)){
    const other=spat.a===a?spat.b:spat.a
    turnTank(a,other.x,other.z,dt,19);a.action='mad';a.arrived=true
    continue
   }
   checkMealRoute(f,a,hypot(a.x-a.seatX,a.z-a.seatZ))
   const dist=hypot(a.x-a.seatX,a.z-a.seatZ),inside=hypot(a.x-f.x,a.z-f.z)
   // Visitors approaching from the far side go round a meal instead of marching through its center.
   const radial=Math.atan2(a.z-f.z,a.x-f.x),angular=Math.atan2(sin(a.seat-radial),cos(a.seat-radial))
   if(dist>3.4){
    const pace=44+(a.i%4)*3
    if(abs(angular)>.36&&inside>f.radius*.40){
     // Keep making angular progress along a bypass outside the seated ring.
     // A little hysteresis keeps the path from flipping at the ring boundary.
     const rr=f.radius+12+(a.i%3)*2
     const theta=radial+Math.sign(angular)*min(abs(angular),pace*.94*dt/max(48,inside))
     const radius=inside+clamp(rr-inside,-pace*.65*dt,pace*.85*dt)
     const nx=f.x+cos(theta)*radius,nz=f.z+sin(theta)*radius
     turnTank(a,nx,nz,dt);a.x=nx;a.z=nz;a.walk=.83
    }else a.walk=walkTank(a,a.seatX,a.seatZ,dt,pace)?.83:0
   }
   if(dist<=4.1){
    turnTank(a,f.x,f.z,dt,18);a.arrived=true
    const face=Math.abs(Math.atan2(sin(a.dir-Math.atan2(f.z-a.z,f.x-a.x)),cos(a.dir-Math.atan2(f.z-a.z,f.x-a.x))))
    if(f.landed&&f.y<3&&face<.24){a.action='eat';eaters++;OjiRoomPlay.react(a,f)}else a.action='waitFood'
   }else a.arrived=false
   continue
  }
  a.wait-=dt
  if(a.wait<0){
   a.dir+=random()*1.7-.85;a.state=pick([0,1,1,1,2,3,4,5,6,6-a.o.person%2,1]);a.wait=1.4+random()*4.3
   if(a.state===1){
    a.goalX=clamp(a.x+cos(a.dir)*83,-109,109);a.goalZ=clamp(a.z+sin(a.dir)*78,-107,113);crossingGoal(a)
    // In a sparse room an occasional stroll towards company prevents permanent isolation.
    if(men.length<=4&&t>nextMingle&&a.cool<t){
     let near=null,range=200
     for(const b of men){
      if(a===b||b.roomHabit||b.bench||b.held||b.y>0||b.cool>=t)continue
      const d=hypot(b.x-a.x,b.z-a.z)
      if(d>49&&d<range){range=d;near=b}
     }
     if(near){
      const u=min(1,105/range)
      a.goalX=a.x+(near.x-a.x)*u;a.goalZ=a.z+(near.z-a.z)*u
      nextMingle=t+25
     }
    }
   }
  }
  if(a.chatUntil>t&&a.partner&&a.partner.y<5&&!a.partner.held&&!a.partner.roomHabit){
   turnTank(a,a.partner.x,a.partner.z,dt);a.action=a.mad>t?'mad':'talk'
  }else{
   a.chatUntil=0;a.action=a.rise>t?'recover':a.state===4?'rest':a.o.person==2&&a.state!==1?'work':a.state===3?'read':a.state===5?'stretch':a.state===6?'doze':''
   if(a.state===1){
    a.goalX??=clamp(a.x-9,-112,112);a.goalZ??=clamp(a.z+33,-111,112)
    if(walkTank(a,a.goalX,a.goalZ,dt,31+a.i%3*4))a.walk=.66
   }
  }
 }
 // A mild projected-body separation. Holding remains entirely under the finger.
 for(let i=0;i<men.length;i++)for(let j=i+1;j<men.length;j++){
  const a=men[i],b=men[j]
  if(a.held||b.held||a.roomEscape||b.roomEscape||a.roomFall||b.roomFall||a.roomShoulder||b.roomShoulder||a.y>5||b.y>5)continue
  const sleepA=a.roomRestPose?.lie>.29,sleepB=b.roomRestPose?.lie>.29
  const fixedA=a.bench||OjiRoomPlay.fixed(a)||a.roomHabit&&a.action!=='',fixedB=b.bench||OjiRoomPlay.fixed(b)||b.roomHabit&&b.action!==''
  if(fixedA&&fixedB)continue
  // Dance-battle onlookers stand closer together than the usual shove distance. Once one stands in place, shoving would
  // keep latecomers out of the ring, so two onlookers only keep apart while both are still on the way. Dancers always push.
  if(a.roomDance?.role==='crowd'&&b.roomDance?.role==='crowd'&&(a.roomDance.arrived||b.roomDance.arrived))continue
  let dx=b.x-a.x,dz=b.z-a.z
  if(sleepA||sleepB){
   // Steering distance uses the sleeper's long silhouette without pushing the napper around.
   const asleep=sleepA?a:b,axial=asleep.roomRestPose?.bed||asleep.roomRestPose?.exercise,ux=axial?cos(asleep.dir):sin(asleep.dir),uz=axial?sin(asleep.dir):-cos(asleep.dir)
   const reach=clamp(dx*ux+dz*uz,-28,28)
   dx-=ux*reach;dz-=uz*reach
  }
  const range=hypot(dx,dz),distance=(f?23:26)+(a.o.kg+b.o.kg-146)*.036
  if(!f&&!a.roomHabit&&!b.roomHabit&&!OjiRoomPlay.isBedActive(a)&&!OjiRoomPlay.isBedActive(b)&&!a.bench&&!b.bench&&!a.placing&&!b.placing&&!a.launched&&!b.launched&&(a.cool||0)<t&&(b.cool||0)<t&&range<40&&range>17&&t>.8){
   if(a.walk&&b.walk&&t>=nextRoomShoulder){
    const go=roomCrossings%5!==3
    const scuffle=go?TankWorld.beginShoulder(a,b,t,quiet,tankSize):null
    if(scuffle){
     nextRoomShoulder=t+2.29;roomCrossings++;a.walk=b.walk=0
     if(!muted)globalThis.OjiVoice?.pair?.('shove',a.i,b.i,scuffle.duration)
     continue
    }
    if(!go&&range<34){roomCrossings++;meet(a,b,true);a.walk=b.walk=0;continue}
   }
   if((a.walk||b.walk)&&range<30&&t>1.4&&(a.nextRow?.[b.i]||0)<t){meet(a,b);a.walk=b.walk=0}
  }
  if(range<distance&&range>.005){
   if(!f)OjiRoomPlay.beerBump(a,b,range,distance)
   let offset=(distance-range)*min(1,dt*(f?4.9:7.5));const share=fixedA?0:fixedB?1:f&&a.arrived!==b.arrived?(a.arrived?0:1):.5
   a.x-=dx/range*offset*share;a.z-=dz/range*offset*share;b.x+=dx/range*offset*(1-share);b.z+=dz/range*offset*(1-share)
  }
 }
 for(let i=0;i<men.length;i++){
  const a=men[i]
  if(a.held)continue
  if(a.roomLedge||a.roomEscape)continue
 if(!a.bench&&!OjiRoomPlay.fixed(a)&&a.action!=='air')TankWorld.roomContact(a,roomBefore[i],tankSize)
  a.x=clamp(a.x,-tankSize.x,tankSize.x);a.z=clamp(a.z,-tankSize.z,tankSize.z)
 }
 if(f){
  if(f.landed&&eaters>0){
   // One diner is enough. Count time once per meal, never per diner.
   const warm=Math.max(0,.37-f.chewFor)
   f.chewFor+=dt;f.eatingFor+=Math.max(0,dt-warm)
   f.left=f.item==='food.pizza-giant'?1-(f.claimed||0)/OjiRoomArt.foods[f.item].portions:
    1-Math.min(1,f.eatingFor/(f.item?OjiRoomArt.foods[f.item]?.seconds||3.55:3.55))
   tryRamenSpat(f)
  }
  if(f.left<=0||(f.diners?.size===0&&t-f.placedAt>8.3)||
    (f.item==='food.pizza-giant'&&f.claimed&&t-f.lastPickupAt>4.5)||
    (f.item&&t-f.placedAt>15)){
   endRamenSpat(f);food=null
   for(let a of men){a.arrived=false;if(!a.roomHabit){a.state=a.i%2?1:2;a.wait=.6+random()*1.2}}
  }
 }
}
function tank(dt,paint=true){
 if(![tankView.az,tankView.elev,tankView.zoom].every(Number.isFinite))resetTank()
 updateTank(dt)
 globalThis.OjiVoice?.update?.(clamp((tankView.zoom-.72)/1.56,0,1))
 roomFocusGlide(dt)
 if(paint)ringScene.vivarium(men,food,id,tankView,roomInspect)
}
// v93: おじ観察モード. One tap glides the camera to a person and follows him;
// a card at the bottom shows his status and can send him to the fight menu.
let roomFocusZoom=null
// v94: close enough to read the face; the 「－」 button at the far end goes back to the room.
const ROOM_FOCUS_ZOOM=5.4,ROOM_FOCUS_ZOOM_PC=4.2,ROOM_FOCUS_ZOOM_MAX=7,ROOM_FOCUS_ZOOM_MIN=1.5
function roomFocusGlide(dt){
 const a=roomInspect&&men.includes(roomInspect)?roomInspect:null
 if(roomInspect&&!a)return roomFocusExit()
 const k=prefersCalm()?1:1-Math.exp(-Math.max(0,dt)*6.5)
 const tx=a?a.x/32:0,tz=a?a.z/32:0
 tankView.fx=(tankView.fx||0)+(tx-(tankView.fx||0))*k
 tankView.fz=(tankView.fz||0)+(tz-(tankView.fz||0))*k
 tankView.fw=(tankView.fw||0)+((a?1:0)-(tankView.fw||0))*k
 if(Number.isFinite(tankView.zoomTo)){
  tankView.zoom+=(tankView.zoomTo-tankView.zoom)*k
  if(abs(tankView.zoomTo-tankView.zoom)<.004){tankView.zoom=tankView.zoomTo;tankView.zoomTo=null}
 }
}
function roomFocusEnter(a){
 if(mode!=='home'||!a||!men.includes(a)||OjiChrome.paused())return
 const fresh=!roomInspect
 roomInspect=a
 if(fresh){roomFocusZoom=tankView.zoom;tankView.zoomTo=Math.max(tankView.zoom,OjiDesk.large()?ROOM_FOCUS_ZOOM_PC:ROOM_FOCUS_ZOOM)}
 roomFocusCard(a,fresh)
 OjiUIFeedback.cue(fresh?'uiDrawerOpen':'uiSelect',.72)
}
function roomFocusExit(){
 const had=!!ui.querySelector('.ojiFocusCard')
 roomInspect=null
 if(roomFocusZoom!=null){tankView.zoomTo=roomFocusZoom;roomFocusZoom=null}
 ui.querySelector('.ojiFocusCard')?.remove();ui.querySelector('.ojiFocusZoom')?.remove()
 // Back in the whole room the zoom is held within the room's own range.
 if(tankView.zoom>2.28&&tankView.zoomTo==null)tankView.zoomTo=2.28
 if(had)OjiUIFeedback.cue('uiDrawerClose',.7)
}
function roomFocusCard(a,fresh){
 const o=a.o,n=a.i,entrant=n===id,old=ui.querySelector('.ojiFocusCard')
 const box=old||document.createElement('section')
 box.className='ojiFocusCard';box.setAttribute('aria-label',o.name+'のカード')
 const bio=[escapeFighter(o.job||''),builds[o.shape]||'',Number.isFinite(o.cm)?o.cm+' cm':'',Number.isFinite(o.kg)?o.kg+' kg':''].filter(Boolean).map(t=>'<span>'+t+'</span>').join('')
 const fight=SLTutorial.canResume()?'初戦へ':entrant?'対戦へ':'このおじで戦う'
 box.innerHTML='<div class="ojiFocusBody">'+
  '<header class="ojiFocusTop"><canvas width="154" height="154" class="ojiFocusFace" aria-hidden="true" hidden></canvas>'+
  '<div class="ojiFocusWho"><div class="ojiFocusTags"><span class="ojiFocusLv">Lv.'+shownLevel(o)+'</span>'+tier(o)+'</div>'+
  '<div class="ojiFocusName">'+boardNamed(o)+'</div><div class="ojiFocusBio">'+bio+'</div></div></header>'+
  meters(o)+profileSkillPanel(o)+'</div>'+
  // v102: top-right corner — 「戦闘用にする」, which turns into the 「戦闘用」 tab once pressed
  (entrant?'<span class="ojiFocusBattle is-on" role="status">戦闘用</span>':SLTutorial.canResume()||noSave?'':'<button type="button" class="ojiFocusBattle" onclick="roomFocusMakeEntrant('+n+')">戦闘用にする</button>')+
  '<nav class="ojiFocusActions"><button type="button" class="ojiFocusDress" onclick="OjiShop.wardrobe('+n+')">きせかえ</button>'+
  '<button type="button" class="ojiFocusFight big" onclick="roomFocusFight('+n+')">'+fight+' <span aria-hidden="true">›</span></button></nav>'
 if(!old)ui.appendChild(box)
 box.querySelector('.ojiFocusBody').scrollTop=0
 if(!ui.querySelector('.ojiFocusZoom')){
  const z=document.createElement('nav');z.className='ojiFocusZoom';z.setAttribute('aria-label','拡大・縮小')
  z.innerHTML='<button type="button" aria-label="拡大" onclick="roomFocusZoomStep(1)">＋</button><button type="button" aria-label="縮小（いちばん引くと部屋全体）" onclick="roomFocusZoomStep(-1)">－</button>'
  ui.appendChild(z)
 }
 const face=box.querySelector('.ojiFocusFace')
 try{if(face&&ringScene.roomProfilePortrait(o,face))face.hidden=false}catch{}
}
function roomFocusZoomStep(dir){
 if(!roomInspect||OjiChrome.paused())return
 const now=Number.isFinite(tankView.zoomTo)?tankView.zoomTo:tankView.zoom
 if(dir<0&&now<=ROOM_FOCUS_ZOOM_MIN+.01)return roomFocusExit()
 tankView.zoomTo=clamp(dir>0?now*1.3:now/1.3,ROOM_FOCUS_ZOOM_MIN,ROOM_FOCUS_ZOOM_MAX)
 OjiUIFeedback.cue(dir>0?'uiForward':'uiBack',.55)
}
function roomFocusMakeEntrant(n){
 if(mode!=='home'||data.pending||noSave||OjiChrome.paused()||!Number.isInteger(n)||!bag[n]||n===id||SLTutorial.canResume())return false
 const selected=OjiShopStore.selectEntrant(data,n,id)
 if(!selected.ok){toast(OjiShop.reason(selected.why));OjiUIFeedback.cue('uiReject');return false}
 if(!commit(selected.next))return false
 data=selected.next;bag=data.bag;id=n
 sound('trainSet',.7);OjiUIFeedback.cue('uiConfirm')
 const line=ui.querySelector('.ojiHomeRoster')
 if(line)line.outerHTML=homeRosterShortcut(me())
 if(selected.evicted>=0){
  // The room lost a resident to make space: rebuild the room, then look at the same oji again.
  home();roomSwapNotice(selected.evicted)
  const a=men.find(m=>m.i===n);if(a)roomFocusEnter(a)
  return true
 }
 if(roomInspect)roomFocusCard(roomInspect,false)
 return true
}
// v102: the 戦闘用 half of the bottom line opens the room's close-up on that oji
function roomFocusEntrant(){
 if(mode!=='home'||OjiChrome.paused())return
 const a=men.find(m=>m.i===id)
 if(!a){OjiUIFeedback.cue('uiDrawerOpen');list();return}
 roomFocusEnter(a)
}
function roomFocusFight(n){
 if(mode!=='home'||data.pending||OjiChrome.paused()||!Number.isInteger(n)||!bag[n])return
 // While the first bout is still ahead, the button is 初戦へ and the entrant stays as is.
 if(n!==id&&!SLTutorial.canResume()){
  if(noSave)return
  const selected=OjiShopStore.selectEntrant(data,n,id)
  if(!selected.ok){toast(OjiShop.reason(selected.why));return}
  if(!commit(selected.next))return
  data=selected.next;bag=data.bag;id=n
  if(selected.evicted>=0)roomSwapNotice(selected.evicted)
 }
 OjiUIFeedback.cue('uiForward')
 roomFocusExit();SLTutorial.homeFight()
}
const tankZoomMax=()=>roomInspect?ROOM_FOCUS_ZOOM_MAX:2.28
function adjustTank(d){tankView.zoomTo=null;tankView.zoom=clamp(tankView.zoom+d*(roomInspect?2:1),.72,tankZoomMax())}
function resetTank(){clearTouch();roomFocusZoom=null;tankView={...defaultView};tapTime=-2;if(roomInspect)roomFocusExit()}
function dropTankHeld(a){if(!a)return;carryHint(false);if(a.roomEscape){resettleRoomEscape(a);return}a.held=false;a.targetSeat=null;a.u=a.v=a.w=a.spin=0;a.launched=false;a.chatUntil=0;a.y=liftHeight;a.placing=t+.21}
function clearTouch(){
 if(press?.held)dropTankHeld(press.held)
 for(const a of men)if(a.held)dropTankHeld(a)
 touches.clear();pinching=null;pinchLock=false;press=null
}
function getPinch(){
 const [a,b]=touches.values()
 return a&&b?{d:max(12,hypot(b.x-a.x,b.y-a.y)),cx:(a.x+b.x)*.5,cy:(a.y+b.y)*.5}:null
}
function considerLift(){
 if(mode!=='home'||OjiCare.active()||document.hidden||pinchLock||touches.size!==1||!press?.sel||press.held||press.move||t-press.t<.29||!men.includes(press.sel))return
 if(press.sel.roomLedge||press.sel.roomEscape?.phase==='climb')return
 press.held=press.sel
 const a=press.held
 globalThis.OjiVoice?.interrupt?.(a.i)
 TankWorld.stopHabit(a,t,14)
 if(a.partner?.partner===a){a.partner.chatUntil=0;a.partner.partner=null}
 a.held=true;OjiRoomPlay.release(a);if(a.roomEscape){press.gx=a.x;press.gz=a.z;a.roomEscape.liftAim=liftHeight;a.roomEscape.returnPoint=null}else a.y=liftHeight;a.chatUntil=0;a.partner=null;a.u=a.v=a.w=a.tilt=a.spin=0
 a.placing=a.rise=0;a.launched=false;a.bench=null;a.targetSeat=null;a.action='carry'
 press.moves=[{x:press.lx,y:press.ly,ms:max(press.time,press.downStamp+max(0,t-press.t)*1000)}]
 carryHint(true);sound('toss',.39)
 if(!muted)globalThis.OjiVoice?.grab?.(a.i,a.o)
}

let P,E,foe,clock,ai,freeze,fx,call,callT,score,hits,peak,reason,won,cam=0,drawn=false,extraRound=false,untimed=false,walkerFoul=null
// v80: how the player's own oji fought this bout (whiffs, hits into a guard, attacks thrown, presses while it could not attack yet, seconds guarding, seconds in the red, seconds fought), for the loss tip only.
let boutLog={miss:0,guard:0,red:0,blocked:0,swing:0,spam:0,time:0},lastLossTip='',boutTip=''
let clash=null,clashPlayed=false,clashTried=false,lastClash=null,effectGap=0,hitFx=null,clashImpact=null
// v79: one round lasts 60 seconds. Opening-relative timings below keep their v78 offsets.
const ROUND_SECONDS=60
const CLASH={earliestClock:ROUND_SECONDS-2.45,latestClock:1.3,near:.067,appearance:.24,damage:39,time:1.88,intro:.385,minTap:.131,rim:.46}
function canClash(v,u){
 if(clash||clashPlayed||clashTried||tutorialPause||mode!=='fight'||!data.wins||clock>CLASH.earliestClock||clock<CLASH.latestClock)return false
 if(!P.attack||!E.attack||P.touch||E.touch||P.ultIsAttack||E.ultIsAttack||P.guard||E.guard||P.broken>0||E.broken>0||P.down||E.down)return false
 if(min(v,u)<3.05||min(v,u)/max(v,u)<.67)return false
 const d=abs(P.launchAt-E.launchAt)
 if(d>CLASH.near||t-max(P.launchAt,E.launchAt)>.228||t-min(P.launchAt,E.launchAt)<0)return false
 return max(hypot(P.x,P.z),hypot(E.x,E.z))<RING-CLASH.rim
}
function beginClash(v,u,x,z){
 if(!canClash(v,u))return false
 clashTried=true
 if(random()>=CLASH.appearance)return false
 const midX=(P.x+E.x)*.5,midZ=(P.z+E.z)*.5,vel=(v+u)*.5
 clashPlayed=true;clash={age:0,section:0,pos:0,lastTap:-3,taps:0,cpu:0,nextPulse:CLASH.intro+.17,pressAt:-9,pressSide:0,x,z,midX,midZ,speed:vel,clock}
 lastClash=null
 actionCancel();cancelAttackPress();cancelUltraPress();endFightStick()
 keyGuard=false;freeze=0
 for(const a of [P,E]){a.attack=false;a.dash=a.wind=0;a.touch=true;a.guard=false;a.dodgeThrough=0;a.dodgeTap=false;a.vx=a.vz=0;a.pose=.52}
 const m=document.querySelector('main')
 if(m?.dataset)m.dataset.clashing='1'
 if(ui.insertAdjacentHTML)ui.insertAdjacentHTML('beforeend',clashOverlay())
 else ui.innerHTML+=clashOverlay()
 hitFx={x:midX,z:midZ,dx:x,dz:z,t,kind:'clash'};fx=t
 sound('clashMeet',.71)
 return true
}
function tapClash(e){
 if(OjiChrome.paused())return false
 if(!clash||mode!=='fight'||clash.age<CLASH.intro||e?.repeat||e?.button!==undefined&&e.button!==0)return false
 if(clash.age-clash.lastTap<CLASH.minTap)return false
 const strength=.189+P.ability[0]*.00020
 clash.lastTap=clash.age;clash.taps++;clash.pos=clamp(clash.pos+strength,-1,1);clash.pressAt=clash.age;clash.pressSide=1
 e?.preventDefault?.()
 sound('clashGrip',.39)
 if(clash.pos>=1)resolveClash()
 return true
}
function shootClashActors(d){
 const k=clash,shift=k.pos*.18,reach=.54-.044*abs(k.pos),a=P,b=E
 const place=(o,lane)=>{
  const amt=shift+lane*reach
  o.x=k.midX+k.x*amt;o.z=k.midZ+k.z*amt
  const n=hypot(o.x,o.z),lim=RING-.32
  if(n>lim){o.x*=lim/n;o.z*=lim/n}
  o.vx=o.vz=0;o.pose=.49+.11*sin(k.age*11+lane)*(.43+abs(k.pos)*.4)
  o.load=.34+.09*sin(k.age*14+lane*.65);o.guard=false
 }
 place(a,-1);place(b,1)
}
function closeClash(){
 $('#clashOverlay')?.remove?.()
 const m=document.querySelector('main')
 if(m?.dataset)delete m.dataset.clashing
 clash=null
}
function resolveClash(){
 const k=clash;if(!k)return false
 const full=abs(k.pos)>=.999
 const lead=full?(k.pos>0?P:E):null,loser=lead===P?E:lead===E?P:null
 closeClash()
 let loss=0
 if(loser){
  const raw=CLASH.damage+lead.ability[0]*.028
  loss=chip(loser,raw)
  receivePressure(loser,loss)
  ultraGain(lead,loss*1.11)
  loser.impact=.24;loser.stun=max(loser.stun,.24);loser.stagger=.38;loser.duration=.40;loser.knock=2.3;loser.stepCount=1
  loser.hitX=loser.x;loser.hitZ=loser.z
  const sign=loser===E?1:-1
  loser.vx=k.x*sign*1.55;loser.vz=k.z*sign*1.55
  // One visual-only beat, from the same resolution that changed balance.
  // Do not reroll the winner, rehear the finish or reapply damage from frames.
  clashImpact={x:k.midX,z:k.midZ,dx:k.x*sign,dz:k.z*sign,camX:k.x,camZ:k.z,lead:lead===P?'P':'E',t,
    hold:OjiOptions.systemMotion()?.047:.100}
  const arenaMain=document.querySelector('main');if(arenaMain?.dataset)arenaMain.dataset.impactHold='1'
  hitFx=null;fx=t
  $('#postureDock')?.setAttribute?.('aria-valuenow',String(Math.round(P.bal)))
  sound('clashFinish',.78)
 }else sound('clashRelease',.44)
 for(const a of [P,E]){
  a.wait=.22;a.load=0;a.attack=false;a.pose=.26;a.dashWasDucked=false
  if(a!==loser){const sign=a===E?1:-1;a.vx=k.x*sign*.85;a.vz=k.z*sign*.85}
 }
 lastClash={lead:lead===P?'P':lead===E?'E':'tie',full,loss,taps:k.taps,cpu:k.cpu,time:k.age,clock}
 hits++;ai=max(ai,.21);effectGap=t+.20
 measureFightControls()
 return true
}
function advanceClash(d){
 const k=clash;if(!k)return
 k.age+=d
 if(k.age>=k.nextPulse&&k.age<CLASH.intro+CLASH.time&&k.cpu<7){
  const b=E.ability[0]
  k.pos=clamp(k.pos-(.165+b*.00017),-1,1)
  k.nextPulse=k.age+[.27,.30,.28,.26,.30][(k.cpu+(E.o.seed??0))%5]
  k.cpu++;k.pressAt=k.age;k.pressSide=-1
  sound('clashResist',.23)
 }
 shootClashActors(d)
 const beforePush=k.age<CLASH.intro
 if(beforePush){
  const root=$('#clashOverlay'),p=clamp(k.age/CLASH.intro,0,1),tail=clamp((p-.61)/.39,0,1)
  const fade=tail*tail*(3-2*tail)
  root?.style?.setProperty?.('--brush-alpha',String(1-fade))
  root?.style?.setProperty?.('--brush-split',(17*fade).toFixed(2)+'px')
  root?.style?.setProperty?.('--brush-size',String(1+.055*(1-clamp(p*7.8,0,1))))
 }else if(!k.helpReady){
  k.helpReady=true
  const root=$('#clashOverlay'),button=root?.querySelector?.('button')
  root?.setAttribute?.('data-intro','0')
  button?.setAttribute?.('aria-disabled','false')
  button?.focus?.({preventScroll:true})
 }
 if(typeof paintClashUI==='function'&&k.age-(k.lastPaint??-1)>=.035){
  k.lastPaint=k.age
  paintClashUI((k.pos+1)*50,max(0,CLASH.time-max(0,k.age-CLASH.intro)))
 }
 if(abs(k.pos)>=1||k.age>=CLASH.intro+CLASH.time)resolveClash()
}
const stopForClashImpact=()=>Boolean(clashImpact&&t-clashImpact.t<clashImpact.hold)
function clearImpactControls(){
 const node=document.querySelector('main')
 if(node?.dataset?.impactHold)delete node.dataset.impactHold
}
const STANCE_DANGER=30,RECOVER_AFTER=.70,GUARD_BAL_PER_SEC=2.6,SELF_BAL_FLOOR=1
// Spending on stance never sets hit, stagger, collapse or rage.
function spendBodyBalance(a,cost){a.bal=max(min(SELF_BAL_FLOOR,a.bal),a.bal-cost)}
// Stress is not a new resource. 'Rage' is a short state triggered by contact pressure.
const TEMPER=Object.freeze({seconds:3.35,rearmAt:56,dangerAt:STANCE_DANGER,desperateAt:16,nearEdge:.74,pressureSpan:2.25,wind:.075,run:1.09,reachTime:.125,chip:1.175,force:1.065,miss:33,readBonus:.32,readPrep:.064})
const specialties=SLCombat.metadata('P',[
 {name:'なし',hint:'このおじに固有の常時スキルはありません。'},
 {name:'沸点ゼロ',hint:'最初からずっと怒っている。肩は強く長いが、かわされると体幹を余計に失い、勢いで場外へ出やすい。'},
 {name:'見切り',hint:'相手の肩を実際にかわした直後だけ、差し返せる時間が少し長く、次の肩の出が早い。'}
 ])
function specialtyOf(o){
 const saved=SLCombat.saved(o,'P');if(saved!==null&&specialties[saved])return saved
 // Derive from the immutable existing identity. Never migrate or reroll a saved person.
 let hash=0xade1d4a1
 for(const x of (o?.seed??0)+'｜'+(o?.name??'')+'｜specialty-v1')hash=Math.imul(hash^x.charCodeAt(0),0x01000193)
 hash^=hash>>>15;hash=Math.imul(hash,0x2c1b3c6d);hash^=hash>>>12
 const roll=(hash>>>0)%100
 return roll<12?1:roll<34?2:0
}
function rageActive(a){return Boolean(a&&(a.specialty===1||a.rageTime>0)&&!a.down&&!(a.broken>0))}
function receivePressure(a,loss){
 if(!a||loss<4||a.down||a.broken>0)return
 const repeated=t-a.lastPressured<=TEMPER.pressureSpan
 a.lastPressured=t
 if(a.specialty===1||a.rageLatched||a.rageTime>0||a.bal>TEMPER.dangerAt)return
 const deep=a.bal<=TEMPER.desperateAt,edge=hypot(a.x,a.z)>=RING*TEMPER.nearEdge
 if(!(deep||edge||repeated))return
 a.rageTime=TEMPER.seconds;a.rageLatched=true;a.rageFx=t
 sound('rage',a===P?.48:.43)
}
function markSpecialty(o,owner='常時スキル'){
 const a=specialties[specialtyOf(o)]
 return '<span class="stanceTrait"><b>'+owner+'：'+a.name+'</b><br>'+a.hint+'</span>'
}

function instability(a){return a.bal<=STANCE_DANGER?.34+.66*clamp((STANCE_DANGER-a.bal)/STANCE_DANGER,0,1):0}
// Local back-navigation only. Home remains a separate, explicit destination.
let matchOrigin=null,tacticsOrigin=null
const matchArrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M19 12H5m6 6-6-6 6-6"/></svg>'
function matchBackMarkup(action,top=false){
 return '<button type="button" class="'+(top?'ojiIconButton matchBackIcon':'matchBackText')+'" aria-label="戻る" '+(top?'title="戻る" ':'')+
  'onclick="'+(['backFromMatch','backFromTactics'].includes(action)?'':"OjiUIFeedback.cue('uiBack');")+action+'()">'+matchArrow+(top?'':'<span>戻る</span>')+'</button>'
}
function matchNavHeader(title,action){
 return '<div class="bar matchNavHead">'+matchBackMarkup(action,true)+'<strong>'+title+'</strong><span data-oji-header-slot></span></div>'
}
function backFromMatch(){
 if(mode!=='vs'||OjiChrome.paused())return
 const origin=matchOrigin;matchOrigin=tacticsOrigin=null
 OjiUIFeedback.cue('uiBack')
 switch(origin?.route){
  case 'league':SLleague.menu();return
  case 'cup-bracket':SLleague.bracket();return
  case 'result':if(origin.foe){foe=origin.foe;result();return}break
  case 'scout':scout();return
  case 'profile':profile();return
  case 'list':list();return
 }
 home()
}
function matchControlsHelp(){return SLTutorial.help()}
function matchQuickSkill(o){
 const u=ultimateOf(o),s=specialtyOf(o)
 const passive=['<path d="M6 12h12"/>','<path d="m13 2.7-7 10h5l-1 8.6 8-12h-5z"/>','<path d="M2.3 12s3.7-5.2 9.7-5.2c6 0 9.7 5.2 9.7 5.2S18 17.2 12 17.2 2.3 12 2.3 12Z"/><circle cx="12" cy="12" r="2.3"/>']
 const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+passive[s]+'</svg>'
 // v85: each name opens a small note with the same text as the detail page.
 if(quickTipPeople.length>40)quickTipPeople.length=0
 const who=quickTipPeople.push(o)-1
 const line=(k,symbol,name,kind)=>'<div class="matchQuickSkill" role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="false" onclick="quickSkillTip(this,'+who+',\''+kind+'\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();quickSkillTip(this,'+who+',\''+kind+'\')}"><span class="matchQuickIcon">'+symbol+'</span><span class="matchQuickKind">'+k+'</span><b class="matchQuickName">'+escapeFighter(name)+'</b></div>'
 return '<div class="matchQuickSkills">'+line('ウルト',ultraIcon(u),ultimates[u].name,'u')+line('常時',passiveIcon(),specialties[s].name,'p')+'</div>'
}
const quickTipPeople=[]
function closeQuickSkillTip(focus=false){
 const tip=ui.querySelector?.('#matchSkillTip');if(!tip)return false
 const from=tip._from;tip.remove();from?.setAttribute?.('aria-expanded','false')
 document.removeEventListener('pointerdown',quickTipOutside,true)
 if(focus)from?.focus?.({preventScroll:true})
 return true
}
function quickTipOutside(e){
 const tip=ui.querySelector?.('#matchSkillTip')
 if(!tip||tip.contains(e.target)||tip._from?.contains?.(e.target))return
 closeQuickSkillTip()
}
function quickSkillTip(el,who,kind){
 const o=quickTipPeople[who];if(!o||!el)return
 const old=ui.querySelector('#matchSkillTip'),same=old&&old._from===el&&old.dataset.kind===kind
 closeQuickSkillTip()
 if(same){OjiUIFeedback.cue('uiDrawerClose');return}
 let title,text
 if(kind==='u'){const v=ultimates[ultimateOf(o)];title='ウルト：'+v.name;text=v.details||v.hint}
 else{const passive=specialties[specialtyOf(o)];title='常時：'+passive.name;text=SLCombat.passiveHint(o,passive,true)}
 const tip=document.createElement('div')
 tip.id='matchSkillTip';tip.className='matchSkillTip';tip.dataset.kind=kind;tip.setAttribute('role','dialog');tip.setAttribute('aria-label',title)
 tip.innerHTML='<b>'+escapeFighter(title)+'</b><p>'+text+'</p>'
 tip.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();closeQuickSkillTip(true)}}
 tip.onclick=()=>closeQuickSkillTip()
 tip._from=el;ui.appendChild(tip);el.setAttribute('aria-expanded','true')
 const box=ui.getBoundingClientRect(),r=el.getBoundingClientRect(),w=Math.min(box.width-24,330)
 tip.style.width=w+'px'
 const left=Math.max(12,Math.min(box.width-w-12,r.left-box.left+r.width/2-w/2))
 tip.style.left=left+'px'
 const h=tip.offsetHeight,above=r.top-box.top-h-8
 tip.style.top=(above>=8?above:Math.min(box.height-h-8,r.bottom-box.top+8))+'px'
 tip.dataset.side=above>=8?'above':'below'
 OjiUIFeedback.cue('uiDrawerOpen')
 setTimeout(()=>document.addEventListener('pointerdown',quickTipOutside,true),0)
}
function versus(retry=false){
 if(!retry){
  if(mode!=='vs'&&mode!=='tactics')matchOrigin={route:mode,foe}
  tacticsOrigin=null
  foe=gen();foe.s=foe.s.map(v=>round(v*(data.wins==0?.81:min(1.18,.89+data.wins*.023))));if(!data.wins){foe.kg=73;foe.shape=0}
  legacyMatchRivals.add(foe) // Keep direct-match opponent tuning independent of the training ceiling.
  SLRivalNames.assign(foe,['practice',data.wins,me()?.seed],SLRivalNames.reserve([me()]))
 }
 const player=me(),opponent=foe
 // v86: start both faces now, so the match card does not show a black head.
 try{ringScene.prefaces?.([player,opponent])}catch{}
 const identity=(o,team)=>'<small class="boardVersusRole"><span class="boardVersusSide">'+team+'</span><span>'+escapeFighter(o.job)+'</span></small><h2>'+boardNamed(o)+OjiXP.tag(o,'matchVersusLevel')+'</h2><div class="boardPhysical"><span><b>'+o.cm+'</b> cm</span><span><b>'+o.kg+'</b> kg</span>'+boardGrowthLabel(o)+'</div>'+matchQuickSkill(o)
 const card=(o,team)=>'<section>'+identity(o,team)+'</section>'
 const desktopCard=(o,team,i)=>'<section>'+boardMatchFigure(i)+'<div class="boardPcIdentity">'+identity(o,team)+'</div></section>'
 const a=abilities(me()),b=abilities(foe)
 let compare=stats.map((s,i)=>'<div class="compare" data-board-stat="'+i+'" aria-label="自分 '+s+' '+a[i]+'、相手 '+b[i]+'、上限 '+ABILITY_MAX+'"><b>'+a[i]+'</b>'+abilityTrack(a[i])+'<span>'+s+'</span>'+abilityTrack(b[i])+'<b>'+b[i]+'</b></div>').join('')
 const guide=btn('ウルト・スキルの詳細','tacticHelp()','tacticButton')
 const event=SLleague.header(),cup=SLleague.cupLabel(),context=event&&!cup?'<p class="leagueMatchTag">'+event+'</p>':''
 const quote=OjiXP.opponentQuote(me(),foe,SLleague.score)
 const pay=SLleague.rewardPreview(),payNotice=pay?'<p class="leagueMatchTag">'+escapeFighter(pay)+'</p>':''
 const xpNotice=quote.eligible?'<p class="ojiXpUpsetNotice"><strong>格上ボーナス対象</strong><span>勝利で経験値 +2</span></p>':''
 const head=matchNavHeader('対戦カード','backFromMatch')
 const stack=cup?'<section class="matchHeadStack">'+head+'</section><p class="cupCardLabel">'+escapeFighter(cup)+'</p>':head
 ringScene.setMatchVenue?.(SLleague.venue())
 if(OjiDesk.large()){
  const brief=cup?'<small>地下闘技大会</small>'+escapeFighter(cup):escapeFighter(event||'対戦')
  const meta='<div class="boardPcMeta" data-cup="'+(cup?1:0)+'"><strong class="boardPcMode">'+brief+'</strong><div class="boardPcEarn">'+payNotice+xpNotice+'</div></div>'
  start('vs',head+'<div class="foot matchDeck boardPcVersus"><div class="match">'+meta+
   '<div class="pair boardPcPair">'+desktopCard(player,'自分',0)+desktopCard(opponent,'相手',1)+'</div>'+
   '<div class="boardPcStats" aria-label="両者の能力比較">'+compare+'</div></div>'+
   '<nav class="matchNavActions" aria-label="対戦カードの操作">'+guide+btn('勝負開始　❯','fight(true)','start big')+'</nav></div>')
  boardMatchPaint(player,opponent)
  return
 }
 start('vs',stack+'<div class="foot matchDeck"><div class="match"><div class="pair">'+card(me(),'自分')+card(foe,'相手')+'</div>'+compare+xpNotice+payNotice+'<p class="stanceLead">体幹を崩して、あと一押し。</p>'+context+guide+'</div>'+
  '<nav class="matchNavActions" aria-label="対戦カードの操作">'+btn('勝負開始　❯','fight(true)','start big')+'</nav></div>')
}
function backFromTactics(){
 if(mode!=='tactics'||OjiChrome.paused()||!tacticsOrigin)return
 const origin=tacticsOrigin;tacticsOrigin=null;foe=origin.foe
 OjiUIFeedback.cue('uiBack')
 versus(true)
 ui.querySelector('.tacticButton')?.focus?.({preventScroll:true})
}
function tacticHelp(){
 if(mode!=='vs'||OjiChrome.paused()||!me()||!foe)return
 tacticsOrigin={foe}
 const row=(o,enemy)=>{
  const i=ultimateOf(o),v=ultimates[i],passive=specialties[specialtyOf(o)]
  return '<section class="skillCard '+(enemy?'other':'mine')+'"><header><small>'+(enemy?'相手':'自分')+'</small><h2>'+SLRivalNames.withReading(o)+'</h2></header><div class="skillCardRow"><span class="skillIcon">'+ultraIcon(i)+'</span><p><b>ウルト：'+v.name+'</b><br>'+(v.details||v.hint)+'</p></div><div class="skillCardRow">'+'<span class="skillIcon skillIconPassive">'+passiveIcon()+'</span>'+'<p><b>'+passive.name+'</b><br>'+SLCombat.passiveHint(o,passive,true)+'</p></div></section>'
 }
 start('tactics',matchNavHeader('<span class="matchNavPhrase">ウルト・スキル</span><span class="matchNavPhrase">の詳細</span>','backFromTactics')+'<div class="skillPage">'+row(me(),false)+row(foe,true)+'</div>'+
  '')
}
const ultimates=SLCombat.metadata('U',[
 {name:'全力突進',hint:'肩を引き、長い距離を直進。避けられると隙が大きい。',life:1.15,color:'#e9b879'},
 {name:'カウンター',hint:'短く構え、肩を受けた時だけ大きく返す。構えを見て待てば不発。',life:.76,color:'#e5c89b'},
 {name:'体幹回復アップ',hint:'約5秒、体幹の自然回復が速くなる。防御中や回避した直後、攻撃を受けた直後は回復しない。',life:5.3,color:'#a5cdb0'},
 {name:'回り込み',hint:'横へ大きく回り込む。相手の肩を本当にかわすと切り返しやすい。',life:.72,color:'#9ad1d7'},
 {name:'不動の構え',hint:'約3秒、押されにくくなる。発動中は歩きが遅く、相手は待ってから攻められる。',life:3.25,color:'#cfa883'},
 {name:'二連肩打ち',hint:'小さな肩を入れ、約1.5秒以内の次の肩を強くする。二発目は自分で押す。',life:1.75,color:'#cfb1db'}
 ])
// Authored silhouettes: read mass and pose first, small marks second.
const ultraSymbols=[
 '<circle cx="23.3" cy="7.7" r="3.35"/><path d="M11.5 16.4 17 10.6q2.4-2.2 4.5 0l1.6 2.9 4.1-1.8 1.7 2.8-6.3 4.2-4.8-.3-3.0 4.1-4.6 1.0L6 28.1l-3.2-2.0 3.8-6.3 4.0-.9z"/><path class="cut" d="M4 11.5h8.3m-9 4.9h6.6"/>',
 '<path d="M6.5 26.8v-7.9L5 15.3 7.6 13 12 16.4V27z M14.4 27v-9.6l4.5-3.3 2.7 2.9-2.0 3.1V27z"/><path class="cut" d="M13 12.8c-.4-4.5 2.4-7.2 7.2-7.2h5m-2.8-3.1L26 5.8l-3.5 3.0"/>',
 '<path d="M16 3a1.7 1.7 0 0 1 1.7 1.7v.7c4.35.8 6.8 4.2 6.8 8.8v3.2l3.1 3.7H4.4l3.1-3.7v-3.2c0-4.6 2.5-8 6.8-8.8v-.7A1.7 1.7 0 0 1 16 3zM12.6 23.4h6.8a3.4 3.4 0 1 1-6.8 0z"/><path class="cut" d="M3.3 7.6a9.8 9.8 0 0 0-1.8 5.2m27.2-5.2a9.8 9.8 0 0 1 1.8 5.2"/>',
 '<circle cx="19.3" cy="7.1" r="3.11"/><path d="m18.5 11.2 4.9 2.7 4.3-.9.7 2.6-5.7 2.8-3.9-1.4-2.3 3.7 7.5 4.0-1.2 3.6-11.6-4.0 1.5-6.6-3.4 1.5L5.1 17l1.1-2.5 3.0 1.2z"/><path class="cut" d="M11 8.9c-3.7.4-6.3 1.5-8.1 3.1m4.0 9.5-3.6 3.6 4 2.1"/>',
 '<circle cx="16" cy="7.3" r="3.6"/><path d="M11 12c2.8-1.3 7.1-1.3 10 0l4.2 3.6.3 4.3-2.8.4-1.8-2.5-1.6-.6 2.8 4.5 1.8 5.4h-7l.7-4.0-1.6-2.1-1.6 2.1.7 4h-7l1.8-5.4 2.8-4.5-1.6.6-1.8 2.5-2.8-.4.3-4.3z"/><path class="cut" d="M2.5 28.4h5m17 0h5"/>',
 '<path d="m11.5 2 2.0 6.3 5.3-1.7-4.0 4.6 2.0 4.7-5.3-2.6-5.7 2.6 2.4-5-4.0-4.0 5.4 1.0z M22.8 12.8l1.58 5.95 5.8-1.2-4.1 4.6 2.7 4.9-5.8-1.9-4.7 3.1.9-5.9-4.66-2.86 6.2-.58z"/><path class="cut" d="M3.8 22.7l5.2-4.1m-.8 7.4 4.7-3.7"/>'
]
function ultraIcon(i){
 // v100: every ult shares the "ULT" mark; the name tells them apart.
 return OjiIcons.svg('ult','ultraIcon')
}
function passiveIcon(){return OjiIcons.svg('passive','passiveIcon')}
function ultraDetail(o,owner='このおじ'){
 const i=ultimateOf(o),a=ultimates[i]
 return '<span class="ultraDetail"><i>'+ultraIcon(i)+'</i><span><b>'+owner+'：'+a.name+'</b><br>'+a.hint+'</span></span>'
}
function ultimateOf(o){
 const saved=SLCombat.saved(o,'U');if(saved!==null&&ultimates[saved])return saved
 if(Number.isInteger(o?.ultKind)&&o.ultKind>=0&&o.ultKind<6)return o.ultKind
 // No migration write: old candidates always inherit the same move from their original record.
 let hash=2166136261
 for(const char of (o?.name||'')+'|'+(o?.seed??0))hash=Math.imul(hash^char.charCodeAt(0),16777619)
 return (hash>>>0)%6
}
function ultraGain(a,n){
 if(t<a.closedUntil||n<=0||a.ultKind>=6&&a.ultLeft>0)return
 const before=a.ult
 a.ult=min(100,a.ult+n)
 if(a===P&&before<100&&a.ult===100)sound('ultReady',.8) // v102: キラーン
}
function canUltra(a){return !P?.pitFall&&!E?.pitFall&&mode==='fight'&&!tutorialPause&&!clash&&age>.64&&freeze<=0&&a.ult>=100&&a.stun<=0&&a.broken<=0&&a.wind<=0&&a.dash<=0&&a.wait<=0&&!a.down&&a.ultLeft<=0&&SLCombat.allowed(a,a===P?E:P)}
function activateUltra(a){
 if(!a||!canUltra(a))return false
 const type=a.ultKind,pl=ultimates[type]
 if(type>=6)return SLCombat.cast(a,a===P?E:P,type)
 a.ult=0;a.closedUntil=t+.84;a.ultLeft=pl.life;a.ultFx=t;a.ultIsAttack=false;a.ultStep=0
 if(type===0){
  act(a,0,1,false,true)
  a.wind=a.windMax=.435;a.wait=.52;a.ultIsAttack=true
  const other=a===P?E:P;const dir=Math.atan2(other.z-a.z,other.x-a.x)
  a.ultDX=cos(dir);a.ultDZ=sin(dir)
 }else if(type===1){
  a.vx=a.vz=0;a.guard=true;a.charge=0;a.wait=.12
 }else if(type===2){
  a.rest=min(a.rest,.43)
 }else if(type===3){
  const b=a===P?E:P,dir=b.z*a.x-b.x*a.z
  const side=hypot(a.x,a.z)>RING*.50?(dir>0?1:-1):a.lastSide||1
  act(a,side,0);a.ultStep=1
 }else if(type===4){
  // Keeps mass and timer separate from the short contact resistance.
  a.vx*=.46;a.vz*=.46
 }else{
  act(a,0,1,false,true)
  a.wind=a.windMax=.18;a.wait=.40;a.ultStep=1;a.ultIsAttack=true
 }
 sound('ult'+type,.79)
 SLCombat.publish(a,'U',type,'cast')
 return true
}
// v101: charge ring around the ult button. Fills clockwise from 12 o'clock; flashes when full,
// keeps a slow pulse with short sparks while full, and bursts when the ult is used.
const ULTRA_RING_LEN=2*Math.PI*44
function ultraRing(){
 return '<svg class="ultraRing" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'+
  '<circle class="ultraTrack" cx="50" cy="50" r="44"/>'+
  '<circle class="ultraFill" cx="50" cy="50" r="44" transform="rotate(-90 50 50)" stroke-dasharray="'+ULTRA_RING_LEN.toFixed(1)+'" stroke-dashoffset="'+ULTRA_RING_LEN.toFixed(1)+'"/>'+
  '<circle class="ultraHalo" cx="50" cy="50" r="46"/>'+
  '<circle class="ultraWave" cx="50" cy="50" r="44"/></svg>'
}
let ultraShown=-1,ultraWasReady=false
function ultraFlash(b,cls,ms){b.classList.remove(cls);void b.offsetWidth;b.classList.add(cls);clearTimeout(b['_'+cls]);b['_'+cls]=setTimeout(()=>b.classList.remove(cls),ms)}
function useUltra(){if(OjiChrome.paused())return;if(!activateUltra(P))sound('blip',.39)}
function gaugeUltra(){
 const b=$('#ultraAction')
 if(!b?.style?.setProperty)return
 const n=clamp(Math.floor(P.ult),0,100),ready=P.ult>=100,use=canUltra(P)
 b.style.setProperty('--filled',n+'%')
 if(n!==ultraShown){ultraShown=n;b.querySelector('.ultraFill')?.setAttribute('stroke-dashoffset',(ULTRA_RING_LEN*(1-n/100)).toFixed(1));b.classList.toggle('ultraEmpty',n<1)}
 if(ready&&!ultraWasReady)ultraFlash(b,'ultraFull',900)
 if(!ready&&ultraWasReady)ultraFlash(b,'ultraBurst',620)
 ultraWasReady=ready
 b.classList.toggle('ready',ready)
 b.setAttribute('aria-disabled',String(!ready))
 b.setAttribute('aria-label',ultimates[P.ultKind].name+'。ウルト '+n+'%'+(use?'。発動可能。':ready?'。'+(SLCombat.hint(P)||'次の動作で発動可能。'):''))

}
let fightFacesWaited=false
function fighter(o,z){return {o,ability:abilities(o),x:0,z,vx:0,vz:0,bal:100,bruise:100,broken:0,rest:.55,down:false,dash:0,stun:0,guard:false,phase:0,pose:0,load:0,recoil:0,impact:0,side:0,lean:0,knock:0,twist:0,stagger:0,recover:0,stepCount:0,travel:0,fling:null,wind:0,wait:0,charge:0,attack:false,touch:false,threat:false,counter:0,respite:0,ult:0,ultKind:ultimateOf(o),ultLeft:0,ultFx:-1,ultStep:0,ultIsAttack:false,closedUntil:0,lastSide:1,escapeUntil:0,escapeInRange:false,lured:0,specialty:specialtyOf(o),rageTime:0,rageLatched:false,rageFx:-50,rageSwing:false,lastPressured:-50,readWindow:0,readFx:-50,dodgeTap:false,dodgeReady:0,dodgeThrough:0,justSavedAt:-50,dashWasDucked:false,launchAt:-90}}
let tumble
const stanceGlyphs={
  shoulder:'M3.8 16.5c1.7-4.8 5-6.8 8.1-5.9 2.3.5 3.8 1.9 5 4.4M5.2 19.4l2.4-3.1 2.2 1.3m7.2-7.9 4.2.2m-3.1-3.8 1.2 3.2m-5.5-.9 1.8-3.5',
  down:'M7 9.5l5 5 5-5',
  orbit:'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  overhead:'M5 5h14v14H5zM12 9v6m-3-3h6',
  left:'M13.5 5.5L7 12l6.5 6.5M17 12H7',
  right:'M10.5 5.5L17 12l-6.5 6.5M7 12h10',
  rush:'M6 13l6-6 6 6M8 17l4-4 4 4'
}
function glyph(key){return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="'+stanceGlyphs[key]+'"/></svg>'}
function tapStance(key,label,code){
 return '<button type="button" class="stanceTap '+key+'" aria-label="'+label+'" onclick="sound();'+code+'">'+glyph(key)+'</button>'
}
let metroScan=0,canvasHintDone=false,actionPress=null,attackPress=null,ultraPress=null,shoulderFlashUntil=0,tutorialPause=false,fightStick=null,fightControls=[],fightHudLimit=0,playerMeterY=0,hudFacesDone=false,hudFaceRetry=0
function hideStanceHints(){}
function measureFightControls(){
 const base=cv.getBoundingClientRect?.()
 fightControls=[]
 if(!base?.width||!base?.height)return
 const root=cv.parentElement
 const vv=typeof visualViewport!=='undefined'?visualViewport:null
 const cover=vv?.height&&Number.isFinite(base.bottom)?max(0,base.bottom-vv.offsetTop-vv.height):0
 root?.style.setProperty?.('--fight-occlusion',min(120,cover)+'px')
 const rx=W/base.width,ry=H/base.height
 const dock=$('#postureDock')?.getBoundingClientRect?.(),hud=$('.boutHUD')?.getBoundingClientRect?.()
 playerMeterY=dock?.height?clamp((dock.top+(.5*dock.height)-base.top)*ry,H*.69,H-14):H*.925
 fightHudLimit=hud?.bottom?(hud.bottom-base.top)*ry:0
 if(hud?.bottom)root?.style?.setProperty?.('--oji-fight-nav-top',(Math.max(56,hud.bottom-base.top)+5)+'px')
 for(const id of ['#shoulderAction','#ultraAction','#defenseAction']){
  const r=$(id)?.getBoundingClientRect?.()
  if(!r?.width||!r.height)continue
  const x=(r.left-base.left)*rx,y=(r.top-base.top)*ry
  fightControls.push([x,y,x+r.width*rx,y+r.height*ry])
 }
}

const prefersCalm=()=>OjiOptions.reduced()
function cameraSwitch(button){
 const label=ringScene.toggle()
 button.setAttribute('aria-label',label)
 button.innerHTML=glyph(label.includes('真上')?'overhead':'orbit')
}
function escapeFighter(name){return String(name??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
function fighterPlaque(o,enemy){
 const side=enemy?'enemy':'you',label=enemy?'相手':'自分',a=abilities(o),k=ultimateOf(o),name=ultimates[k].name
 const safeName=escapeFighter(SLRivalNames.name(o))
 const values=a.map((v,i)=>'<span aria-label="'+stats[i]+' '+v+'"><small>'+['肩','脚','体幹'][i]+'</small><b>'+v+'</b></span>').join('')
 return '<section class="fighterPlaque '+side+'" aria-label="'+label+'のおじ情報"><canvas id="hudFace'+side+'" class="hudFace" width="112" height="100" aria-hidden="true"></canvas><div class="fighterId"><strong>'+safeName+'</strong><span class="hudUlt" aria-label="ウルト '+name+'">'+ultraIcon(k)+'<span>'+name+'</span></span></div><div class="fixedStats">'+values+'</div></section>'
}
function repaintFightFaces(){
 if(hudFacesDone||!P||!E||t<hudFaceRetry)return
 hudFaceRetry=t+.16
 const a=$('#hudFaceyou'),b=$('#hudFaceenemy')
 if(a?.getContext&&b?.getContext)hudFacesDone=ringScene.fighterHeads(a,b)
}
function fight(fromUser=false,practice=null){
 ultraShown=-1;ultraWasReady=false
 // v90: if a face is still downloading, blur the screen with a spinner and start once it is in.
 if(!fightFacesWaited&&typeof SLWait!=='undefined'){let wait=false;try{wait=!!ringScene.facesReady&&!ringScene.facesReady([me(),foe])}catch{}
  if(wait){if(!SLWait.busy())SLWait.hold(ringScene.prefaces([me(),foe],6000),()=>{fightFacesWaited=true;try{fight(fromUser,practice)}finally{fightFacesWaited=false}});return}}
 if(!SLleague.preFight())return
 fightGrowth=null;fightGrowthShown=false
 endFightStick();actionCancel();cancelUltraPress();cancelAttackPress();shoulderFlashUntil=0
 if(clash)closeClash()
 clashPlayed=false;clashTried=false;lastClash=null;effectGap=0;hitFx=null;clashImpact=null;clearImpactControls()
 P=fighter(me(),2.34);E=fighter(foe,-2.34);fightXPQuote=OjiXP.opponentQuote(P.o,E.o,SLleague.score,practice==='starter');SLCombat.reset();clock=ROUND_SECONDS;untimed=SLleague.isCup();ai=data.wins?.15:.42;freeze=hits=peak=cam=0;boutLog={miss:0,guard:0,red:0,blocked:0,swing:0,spam:0,time:0};boutTip='';fx=null;drawn=extraRound=false
 ringScene.setMatchVenue?.(SLleague.venue())
 ringScene.reset();const label=ringScene.label()
 const lesson=SLTutorial.enter(practice,fromUser)
 tutorialPause=lesson>0
 // v96: passers-by cross the station platform. Not in the underground cup, not in a guided bout.
 walkerFoul=null;OjiWalkers.reset(!SLleague.isCup()&&SLleague.venue()!=='underground'&&!lesson&&!practice)
 hudFacesDone=false;hudFaceRetry=t
 const cup=SLleague.cupLabel(),cupTag=cup?'<p class="cupFightLabel">'+escapeFighter(cup)+'</p>':''
 start('fight','<div class="boutHUD">'+fighterPlaque(P.o,false)+(untimed?'<div class="roundTitle roundUntimed" aria-label="時間無制限・決着まで"></div>':'<div class="roundTitle"><time id="roundClock" aria-label="残り時間 '+ROUND_SECONDS+'秒">'+ROUND_SECONDS+'</time></div>')+fighterPlaque(E.o,true)+cupTag+'</div><div id="postureDock" role="meter" aria-label="自分の体幹" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"></div>'+stickMarkup()+attackMarkup()+actionMarkup()+ultraMarkup(P)+OjiDesk.fightHint()+(lesson?SLTutorial.guide(lesson):''))
 metroScan=0;measureFightControls();canvasHintDone=false;gaugeUltra();SLTutorial.initial(lesson)
 if(!tutorialPause&&OjiDesk.supportsKeyboard())cv.focus?.({preventScroll:true})
 if(!tutorialPause)sound('bell')
 shout('',.0)
}
function beginAfterGuide(){
 if(!SLTutorial.after())return
 tutorialPause=false;age=0;press=null;OjiDesk.clear();endFightStick();actionCancel();cancelUltraPress();cancelAttackPress();keyGuard=false
 if(OjiDesk.supportsKeyboard())cv.focus?.({preventScroll:true})
 try{localStorage.ojisanFightHelp2='seen'}catch{}
 SLscore.enter(mode)
 sound('bell')
}
function ultraMarkup(a){
 const m=ultimates[a.ultKind]
 return '<button type="button" id="ultraAction" class="ultraAction" aria-label="'+m.name+'。ウルト 0%" aria-disabled="true" title="'+m.name+'" onpointerdown="beginUltraPress(event,this)" onpointerup="endUltraPress(event)" onpointermove="moveUltraPress(event)" onpointercancel="cancelUltraPress(event)" onlostpointercapture="cancelUltraPress(event)" onclick="if(event.detail===0)useUltra()">'+ultraRing()+ultraIcon(a.ultKind)+'<span class="ultraName" aria-hidden="true">'+m.name+'</span></button>'
}

function beginUltraPress(e,b){
 if(OjiChrome.paused())return false
 if(stopForClashImpact())return false
 if(mode!=='fight'||tutorialPause||clash||ultraPress||actionPress||attackPress||fightStick?.id===e.pointerId||e.button!==undefined&&e.button!==0)return
 const id=e.pointerId??1
 b.setPointerCapture?.(id);e.preventDefault?.();ultraPress={id,x:e.clientX??0,y:e.clientY??0}
}
function moveUltraPress(e){
 const p=ultraPress
 if(p&&p.id===(e.pointerId??1)&&hypot((e.clientX??p.x)-p.x,(e.clientY??p.y)-p.y)>32)cancelUltraPress(e)
}
function cancelUltraPress(e){
 if(ultraPress&&(!e||ultraPress.id===(e.pointerId??1)))ultraPress=null
}
function endUltraPress(e){
 if(OjiChrome.paused())return false
 if(!ultraPress||ultraPress.id!==(e.pointerId??1))return
 moveUltraPress(e);if(!ultraPress)return
 cancelUltraPress(e);useUltra()
}
function shout(a,d=.56){call=a;callT=d}
function chip(a,amount,{limit=0,contact=true,guarded=false}={}){
 const before=a.bal
 if(a.broken>0||a.down){if(contact)a.rest=max(a.rest,RECOVER_AFTER);return 0}
 a.bal=max(min(limit,before),before-amount)
 a.rest=max(a.rest,contact?RECOVER_AFTER:.50)
 if(a.bal<=0){
  a.broken=1.04;a.stun=max(a.stun,.68);a.guard=false;a.wind=0;a.attack=false
  sound('blip',.89)
 }
 const lost=before-a.bal
 if(contact&&lost>=.35){a.meterHitAt=t;a.meterWas=before;a.meterGuarded=guarded}
 return lost
}
function act(a,side,f,slow=false,fromUltra=false,skill={}){
 if(P?.pitFall||E?.pitFall||mode!=='fight'||tutorialPause||a.stun>0||a.broken>0||freeze>0||age<.63||a.ultKind===1&&a.ultLeft>0)return
 if(a===P)hideStanceHints()
 if(f<0&&a.wind>.012&&SLCombat.earlyBack(a,a===P?E:P))return true
 if(f<0&&a.wind>.012){
  a.wind=0;a.wait=0;a.load=0;a.repeats=0;a.rageSwing=false;sound('slide',.36)
 }
 SLCombat.earlyWalk(a,f,slow)
 if(a.wait>0||a.dash>0||a.wind>0)return
 a.manualChargePower=0
 if(side)a.lastSide=Math.sign(side)
 a.side=side;a.f=f;a.slow=slow;a.boost=a.guard&&a.charge>.31?1.17:(a.counter>0&&f>0?1.18:1)
 a.countered=a.counter>0&&f>0;if(a.ultKind===5&&a.ultLeft>0&&a.ultStep===1&&f>0&&!slow){
  a.ultStep=2;a.ultIsAttack=true;a.boost=max(1.22,a.boost);a.ultFx=t;sound('ultSecond',.80)
 }else if(f>0&&!slow)a.ultIsAttack=false
 const shoulder=f>0&&!slow&&!fromUltra&&!a.ultIsAttack
 a.rageSwing=shoulder&&rageActive(a)
 const read=shoulder&&a.specialty===2&&a.readWindow>0&&a.counter>0
 if(read){a.readWindow=0;a.readFx=t;sound('readSlip',a===P?.46:.32)}
 a.counter=0
 a.guard=false;a.charge=0
 if(!slow&&f>0){a.repeats=(age-(a.lastRush??-10)<1.47)?(a.repeats||0)+1:0;a.lastRush=age}
 else if(side||f<0)a.repeats=0
 const skillTime=SLCombat.control(a,a===P?E:P,{side,f,slow,fromUltra,lean:skill.lean??SLCombat.lean(a,a===P?fightStick?.ux:undefined),charge:skill.charge,chargeMs:skill.chargeMs,dodge:skill.dodge})
 let telegraph=(a===P?0.3:.381+clamp((45-a.ability[1])*.002,-.06,.055))+(a.rageSwing?TEMPER.wind:0)-(read?TEMPER.readPrep:0)
 a.wind=f>0&&!slow?(a.ultIsAttack&&a.ultKind===5?.21:(skillTime?SLCombat.wind(telegraph+min(.07,.019*(a.repeats||0))+skillTime):telegraph+min(.07,.019*(a.repeats||0)))):.00015
 a.windMax=a.wind;a.wait=a.wind+.245
 return true
}
function integrate(a,b,d){
 const feet=a.ability[1],k=a.o.kg,g=hypot(b.x-a.x,b.z-a.z)||1,x=(b.x-a.x)/g,z=(b.z-a.z)/g
 a.wait-=d;a.stun-=d;a.dash-=d;a.counter=max(0,a.counter-d)
 a.rest-=d;a.respite-=d;a.dodgeRecovery=max(0,(a.dodgeRecovery??0)-d)
 a.evadePose=max(0,(a.evadePose??0)-d)
 a.rageTime=max(0,(a.rageTime||0)-d);a.readWindow=max(0,(a.readWindow||0)-d)
 if(a.rageTime<=0&&a.bal>=TEMPER.rearmAt)a.rageLatched=false
 if(a.ultLeft>0){
  a.ultLeft=max(0,a.ultLeft-d)
  if(a.ultKind===1&&a.ultLeft>0&&a.stun<=0){a.guard=true;a.charge=0}
  if(a.ultLeft===0&&a.ultKind===1){a.guard=false;a.wait=max(a.wait,.14)}
 }
 if(a.broken>0&&!a.down){a.broken-=d;if(a.broken<=0){a.broken=0;a.bal=max(a.bal,19);a.rest=.17;a.stun=max(-.1,a.stun);SLCombat.recovered(a);if(a===P)shout('立て直した',.55)}}
 if(a.guard){a.repeats=0;a.charge+=d}
 if(a===P){boutLog.time+=d;if(!a.down){if(a.guard)boutLog.guard+=d;if(a.bal<STANCE_DANGER)boutLog.red+=d}}
 a.lured=max(0,a.lured-d*.034)
 if(!a.down&&a.broken<=0){
  if(a.guard){spendBodyBalance(a,SLCombat.guardSpend(a,d*GUARD_BAL_PER_SEC,d))}
  else if(a.dodgeRecovery<=0&&a.rest<=0&&a.stagger<=0&&(!a.attack||a.dash<=0)){
   const recovery=SLCombat.natural(a,d*(10.7+a.ability[2]*.202)*(a.dash>0?.72:1)*(a.ultKind===2&&a.ultLeft>0?1.87:1))
   a.bal=min(100,a.bal+recovery)
  }
 }
 if(a.bruise>a.bal)a.bruise=max(a.bal,a.bruise-d*43);else a.bruise=a.bal
 if(a.attack&&!a.touch&&a.dash>0&&g<2.78)a.threat=true
 if(a.attack&&a.dash<=0){
  if(!a.touch){
   // A miss lowers balance, but cannot defeat the empty air or reduce it below a sliver.
   const evaded=a.threat&&(a.dashWasDucked||b.escapeInRange&&t<=b.escapeUntil)
   let under=evaded&&a.rageSwing?TEMPER.miss:a.threat?21.0:8.6
   under=SLCombat.miss(a,b,under,evaded)
   chip(a,under,{limit:4,contact:false});a.wait=max(a.wait,a.rageSwing&&evaded?.58:.45)
   if(a===P)boutLog.miss++
   if(evaded){
    b.counter=b.ultKind===3&&b.ultLeft>0?1.23:.64+.0052*b.ability[1]
    if(b.specialty===2){b.counter+=TEMPER.readBonus;b.readWindow=b.counter;b.readFx=t}
    b.reacted=true
    a.lured=min(.29,a.lured+.048)
    ultraGain(b,10)
   }
   if(a.ultIsAttack&&a.ultKind===0){a.wait=max(a.wait,.55);a.ultIsAttack=false}
   if(callT<.57)shout(a===E&&b.counter>0?'かわした！　差し返すなら今':'空振りで体幹が減った',.71)
  }
  a.attack=false;a.rageSwing=false
 }
 if(a.wind>0&&(a.wind-=d)<=0){a.attackRepeat=a.boost===1&&b.bal>STANCE_DANGER?(a.repeats||0):0;
  const sprint=a.ultLeft>0&&a.ultKind===0&&a.ultIsAttack
  const skip=a.ultLeft>0&&a.ultKind===3&&a.ultStep===1
  const rageDrive=a.rageSwing&&!a.ultIsAttack,evade=a.dodgeTap
  const gait=SLCombat.walkDash(a,b)
  const drive=factorMove(a,feet,k)*gait*(sprint?1.28:skip?1.28:rageDrive?TEMPER.run:evade?1.065:1)
  const aim=a.f>0&&!a.slow?SLCombat.launch(a,b,g,drive,x,z):null
  const ax=aim?.x??x,az=aim?.z??z,v=aim?.drive??drive
  a.vx=sprint?a.ultDX*v:(ax*a.f-az*a.side)*v;a.vz=sprint?a.ultDZ*v:(az*a.f+ax*a.side)*v
  if(skip)a.ultStep=2
  if(a===E&&!rageDrive&&hypot(a.x,a.z)>RING*.59){
   const span=a.slow?.33:a.f>0?.57:.39
   if(hypot(a.x+a.vx*span,a.z+a.vz*span)>RING-.34){
    const f=(a.x*a.vx+a.z*a.vz)/max(1,a.x*a.x+a.z*a.z)
    a.vx-=max(0,f+.25)*a.x;a.vz-=max(0,f+.25)*a.z
   }
  }
  // v96: the computer keeps its dashes clear of passers-by.
  if(a===E&&!sprint)OjiWalkers.steer(a,a.slow?.33:a.f>0?.57:.39)
  a.dash=sprint?.394:skip?.39:rageDrive?.278+TEMPER.reachTime:evade?EVADE.quick:a.slow?.304:a.f>0?.278:a.f<0?.27:0.24
  a.attack=!!(!a.slow&&a.f>0&&!a.broken);a.touch=false;a.threat=g<2.80
  a.dashWasDucked=false
  if(a.attack)a.launchAt=t
  if(evade){a.dodgeThrough=t+EVADE.window;a.evadePose=.30;a.evadeSide=a.side}
  a.dodgeTap=false
  a.reacted=false
  if(a.f<0||Math.abs(a.side)>.48){
   a.escapeInRange=g<3.46&&(b.attack||b.wind>.013&&b.f>0)
   a.escapeUntil=t+(.48+feet*.003)
  }else{a.escapeInRange=false;a.escapeUntil=0}
  if(a.attack&&a.boost>1.15)shout('溜め突進',.46)
  sound(a.slow?'step':a.f>0?'dash':'slide',a===P?.87:.54)
 }
 if((a.dash<=0||a.stun>0)&&!a.stickWalk){let drag=a.broken>0?6.2:a.stun>0?4.94:a.guard?17:(5.8+feet*.042)*90/k;a.vx*=Math.exp(-drag*d);a.vz*=Math.exp(-drag*d)}
 a.x+=a.vx*d;a.z+=a.vz*d
 a.phase+=hypot(a.vx,a.vz)*d*2.62
 const winding=a.wind>0&&a.windMax>.1,progress=winding?1-a.wind/a.windMax:0,attack=a.dash>0&&a.f>0&&!a.slow
 a.load=winding?sin(PI*progress)*min(1,(1-progress)*4):max(0,a.load-d*15)
 a.impact=max(0,a.impact-d)
 a.stagger=max(0,a.stagger-d)
 if(a.stagger>0){let dist=hypot(a.x-a.hitX,a.z-a.hitZ)
  a.travel=dist;if(a===E)peak=max(peak,dist);a.recover=1-a.stagger/a.duration
 }else{a.recover=0;a.knock=0;a.travel=0}
 a.recoil=a.impact>0?sin((.28-a.impact)*PI/.28):0
 let target=attack?1:winding?max(0,(progress-.65)/.35)*.63:0
 a.pose+=clamp(target-a.pose,-d*(a.impact?8:6),d*10)
}
function factorMove(a,feet,k){
 const base=a.slow?(a.f<0?2.92+feet*.026:3.22+feet*.019):a.f>0?6.13+feet*.055:a.f<0?4.7+feet*.038:5.8+feet*.052
 return base*(a.f>0&&a.attackRepeat?1-min(.19,a.attackRepeat*0.058) :1)*clamp(1.16-k*.0021,.78,1.07)*a.boost*(a.ultKind===4&&a.ultLeft>0?.76:1)
}
function reach(a){return .392-(abs(a.side)>.5&&a.dash>.075?0.177:0)+( .28+.082*clamp(a.o.kg/88,.6,1.65) )*a.pose}
const JUST_DODGE_CUE={normal:.34,calm:.17,hold:.13,minimum:.43}
function justDodgeCue(forSimulation=false){
 if(mode!=='fight'||tutorialPause||clash||stopForClashImpact()||!P||!E)return null
 const p=P.justSavedAt??-20,e=E.justSavedAt??-20,i=e>p?1:0,at=i?e:p
 const calm=forSimulation?OjiOptions.systemMotion():prefersCalm()
 const life=calm?JUST_DODGE_CUE.calm:JUST_DODGE_CUE.normal,elapsed=t-at
 if(elapsed<0||elapsed>=life)return null
 return {i,a:i?E:P,at,elapsed,life,calm}
}
function dodgeTimeFactor(cue){
 if(!cue||cue.calm)return 1
 const u=clamp((cue.elapsed-JUST_DODGE_CUE.hold)/(cue.life-JUST_DODGE_CUE.hold),0,1)
 return JUST_DODGE_CUE.minimum+(1-JUST_DODGE_CUE.minimum)*u*u*(3-2*u)
}
function perfectDodge(defender,attacker,inward){
 if(defender.dodgeThrough<=t||defender.dash<=0||defender.attack||inward<2.65||attacker.dashWasDucked||attacker.touch)return false
 attacker.dashWasDucked=true;attacker.threat=true
 defender.dodgeThrough=0;defender.justSavedAt=t;defender.escapeInRange=true;defender.escapeUntil=t+.65
 sound('dodgeClean',defender===P?.64:.53)
 SLCombat.just(defender,attacker)
 return true
}
function contactRecovery(a,b,self,other,wound){
 const old=min(.47,a.duration*.72)
 // A successful guard and an actual stance break keep their existing rhythm.
 if(!other.strike||self.guard||a.down||a.broken>0)return {lock:old,cancelWait:null}
 const body=clamp(a.ability[2]/100,0,1)
 // A high-power blow, heavy effective damage or a fast moving shoulder still takes time to shake off.
 const severity=clamp(max((wound-19)/21,(b.ability[0]-50)/50,(other.n-7.6)/6),0,1)
 const relief=(.028+.130*body)*(1-.86*severity)
 return {lock:max(.145,old-relief),cancelWait:.032+severity*.045}
}
function collide(){
 let x=E.x-P.x,z=E.z-P.z,g=hypot(x,z)||.01,gap=reach(P)+reach(E)
 if(g>gap)return
 x/=g;z/=g;const v=P.vx*x+P.vz*z,u=-E.vx*x-E.vz*z
 let pull=(gap+.002-g),mass=P.o.kg+E.o.kg,pp=pull*E.o.kg/mass,ee=pull-pp
 P.x-=x*pp;P.z-=z*pp;E.x+=x*ee;E.z+=z*ee
 if(v+u<1.25||(!P.attack&&!E.attack))return
 const pack=(a,n)=>({guard:a.guard&&!a.broken,strike:a.attack&&!a.touch&&!a.dashWasDucked&&n>1.5,broken:a.broken>0,weak:instability(a),n,raging:a.rageSwing&&a.attack&&!a.ultIsAttack,riposte:a.ultKind===1&&a.ultLeft>0&&a.guard&&!a.broken})
 const p=pack(P,v),e=pack(E,u)
 if(!p.strike&&!e.strike)return
 if(p.strike&&perfectDodge(E,P,v)||e.strike&&perfectDodge(P,E,u))return
 if(p.strike&&e.strike&&beginClash(v,u,x,z))return
 P.touch=E.touch=true
 function impulse(a,p){
  if(p.strike)return (p.n*.53+3.05)*(.82+a.ability[0]*.0038)*clamp(.68+a.o.kg/280,.88,1.2)*(p.raging?TEMPER.force:1)
  if(p.guard)return 5.6+clamp((a.o.kg-77)*.04,-.65,1.57)
  return max(0,p.n*.21)+.45
 }
 const qP=SLCombat.framePlan(P,E,p,e),qE=SLCombat.framePlan(E,P,e,p)
 const l=impulse(P,p),r=impulse(E,e),beforeP=P.bal,beforeE=E.bal
 function push(a,b,self,other,diff,sign,skill){
  const low=self.weak,charging=other.strike&&!self.guard&&a===P&&shoulderChargeView(a)>0
  let wound=0
  if(other.strike)wound=(7.9+b.ability[0]*.09+other.n*1.03)*clamp(.83+diff*.033,.53,1.23)*(self.guard?0.35:1)*(1+low*.11)*(b.countered?1.26:1)
  else if(other.guard&&self.strike)wound=21.0+min(3,self.n*.31)
  if(self.riposte&&other.strike)wound=max(3.5,wound*.42)
  if(other.riposte&&self.strike)wound=28.3+b.ability[0]*.125
  if(other.strike&&b.ultIsAttack&&b.ultLeft>0){
   if(b.ultKind===0)wound*=1.37
   if(b.ultKind===5)wound*=b.ultStep===2?1.36:.79
  }
  if(a===P&&self.strike&&other.guard&&!other.strike)boutLog.blocked++ // v80 loss tip: the player's shoulder landed on a guard
  if(other.strike&&other.raging)wound*=TEMPER.chip
  if(other.strike&&b.manualChargePower>0)wound*=1+SHOULDER_CHARGE.damage*b.manualChargePower
  if(a.ultKind===4&&a.ultLeft>0)wound*=.85
  wound=SLCombat.contactValues(a,b,self,other,skill,wound,diff)
  const before=a.bal,preX=a.x,preZ=a.z
  let taken=0
  if(wound>0){
   if(other.strike&&a===P&&attackPress)cancelAttackPress()
   taken=chip(a,wound,{guarded:self.guard})
   if(other.strike)receivePressure(a,taken)
  }
  if(self.broken&&other.strike){a.down=true;wound=max(10,wound)}
  const forceDiff=sign<0?r*qE.force-l*qP.force:l*qP.force-r*qE.force
  let power=clamp((2.7+forceDiff*.405+low*2.14+a.down*2.6)*clamp(89/a.o.kg,.70,1.22)*(self.guard?.46:1)*(a.ultKind===4&&a.ultLeft>0?.62:self.riposte?.67:1)*(other.riposte?1.21:1),.4,12.5)
  power=clamp(power*skill.resist,.4,12.5)
  if(charging&&!a.down&&a.broken<=0)power=min(12.5,power+.36)
  if(a.broken>0)power=max(power,a.down?7.9:2.9)
  a.knock=power;a.twist=sign*clamp(.27+(a.vx*z-a.vz*x)*.082,-1,1)
  a.duration=.30+.034*power+(low>0?.052+.068*low:0)+(charging&&!a.down&&a.broken<=0?SHOULDER_CHARGE.stumble:0);a.stagger=a.duration;a.recover=0;a.stepCount=power<2.5?0:power<4.7?1:power<8.8?2:3
  a.travel=0;a.hitX=a.x;a.hitZ=a.z;a.impact=.28;a.load=0
  const recovery=contactRecovery(a,b,self,other,wound)
  a.vx=x*sign*power;a.vz=z*sign*power;a.stun=max(a.stun,skill.earlyStun?max(.145,recovery.lock-skill.earlyStun):recovery.lock)
  // The hit already cancelled the old move. Keep its trailing wait from outlasting the new response window.
  if(recovery.cancelWait!==null)a.wait=min(a.wait,a.stun+recovery.cancelWait)
  if(skill.guardDelay)a.wait=max(a.wait,a.stun)+skill.guardDelay
  a.dash=a.wind=0;a.guard=false;a.charge=0;a.attack=false;a.rageSwing=false
  return {taken,before,x:preX,z:preZ,vx:a.vx,vz:a.vz}
 }
 const rivalWasDown=E.down,playerUltAtImpact=p.strike&&P.ultIsAttack&&P.ultLeft>0,playerUltKind=P.ultKind
 const hitP=push(P,E,p,e,r-l,-1,qP),hitE=push(E,P,e,p,l-r,1,qE)
 SLCombat.afterContact(P,E,p,e,qP,hitP);SLCombat.afterContact(E,P,e,p,qE,hitE)
 hits++
 ultraGain(P,(beforeE-E.bal)*1.11);ultraGain(E,(beforeP-P.bal)*1.11)
 for(const [a,b,self,other] of [[P,E,p,e],[E,P,e,p]]){
  if(self.riposte&&other.strike){SLCombat.publish(a,'U',1,'finish');a.ultLeft=0;a.ultFx=t;a.ultReturned=true;b.stun=max(b.stun,.36);sound('ultReturn',.88)}
  if(self.strike&&a.ultIsAttack){
   if(a.ultKind<6)SLCombat.publish(a,'U',a.ultKind,'finish')
   a.ultIsAttack=false
   if(a.ultKind===0)a.ultLeft=min(a.ultLeft,.35)
   if(a.ultKind===5&&a.ultStep===2)a.ultLeft=0
  }
 }
 if(E.knock>3&&data.wins)ai=min(ai,.32)
 const intense=max(P.knock,E.knock),block=p.guard||e.guard
 const guardedP=p.guard&&e.strike&&!P.down&&P.broken<=0,guardedE=e.guard&&p.strike&&!E.down&&E.broken<=0
 const deflected=guardedP?-1:guardedE?1:0,returned=p.riposte&&e.strike||e.riposte&&p.strike
 hitFx={x:(P.x+E.x)*.5,z:(P.z+E.z)*.5,dx:x,dz:z,t,deflected,kind:deflected?'guard':p.strike&&e.strike?'mutual':'hit'}
 freeze=clamp(.033+.0042*intense,.043,.092);fx=t
 if(globalThis.OjiHits?.on&&hitFx.kind!=='guard')try{const v=E.knock>=P.knock?E:P,s=v===E?1:-1
  freeze=globalThis.OjiHits.hit({x:hitFx.x,z:hitFx.z,dx:x*s,dz:z*s,t,intense,victim:v,down:!!(P.down||E.down),broken:P.broken>0||E.broken>0},freeze)}catch{}
 if(P.down||E.down)shout('転倒',.85)
 else if(P.broken>0||E.broken>0)shout(E.broken>0?'体幹が崩れた　もう一押し':'体幹が崩れた　距離を取れ',.84)
 else if(block)shout('踏ん張った　互いに体幹を消耗',.67)
 else shout(abs(l-r)<1.18?'互角':l>r?(E.bal<STANCE_DANGER?'あと一押し':'押し勝ち'):(P.bal<STANCE_DANGER?'土俵際':'押し負け'),.63)
 const lastHit=p.strike&&!e.guard&&!e.riposte&&!rivalWasDown&&E.down
 const impactCue=intense>=8?'crush':'hit',impactLevel=.74+.021*intense
 if(deflected&&!returned)sound('guardDeflect',guardedP?.90:.85)
 else if(!returned&&!lastHit)sound(impactCue,impactLevel)
 // Keep the ordinary sound available if this contact doesn't actually earn a decisive victory.
 if(lastHit)return {x:hitFx.x,z:hitFx.z,dx:x,dz:z,attackerX:P.x,attackerZ:P.z,targetX:E.x,targetZ:E.z,
  ult:!!playerUltAtImpact,ultKind:playerUltAtImpact?playerUltKind:null,plain:returned?null:impactCue,plainLevel:impactLevel};
}
function bot(d){
 if(SLCombat.aiFlow(E,P))return
 if(ai>0||E.stun>0||E.broken>0||E.wind>0||E.dash>0||E.wait>0||E.ultKind===1&&E.ultLeft>0)return
 const q=random(),dist=hypot(P.x-E.x,P.z-E.z),edge=hypot(E.x,E.z)>RING*.65,space=RING-hypot(E.x,E.z)
 const warning=P.wind>0&&P.wind<P.windMax*.88,angryCharge=warning&&P.rageSwing,weak=E.bal<34,opening=P.broken>0||P.rest>.43&&P.wait>.09&&!P.attack
 const habit=min(.48,(P.repeats||0)*.097),fine=E.ability[1]>52?.08:0,heavy=E.o.kg>=95?.11:0
 E.guard=false
 if(E.ult>=100&&data.wins&&clock<ROUND_SECONDS-6){
  const kind=E.ultKind,tryIt=kind===0?dist>1.5&&dist<4.5:kind===1?warning&&dist<3.1:kind===2?weak&&dist>2.1:kind===3?warning&&dist<3.2:kind===4?edge&&dist<3.2:kind===5?dist<2.34:SLCombat.aiCan(E,P,warning,space)
  if(tryIt&&q>.12&&activateUltra(E)){ai=.32;return}
 }
 const direction=edge?(P.z*E.x-P.x*E.z>0?1:-1):(random()<.5?-1:1)
 if(dist>3.85){if(!weak||q>.52)act(E,0,1,true)}
 else if(angryCharge&&dist<3.45&&q<.58){if(!tryDodge(E,edge||q<.32?direction:0)&&E.bal>STANCE_DANGER)E.guard=true}
 else if(E.specialty===2&&E.readWindow>.10&&dist<2.40&&(q<.76||P.bal<STANCE_DANGER))act(E,0,1)
 else if(opening&&(P.bal<39||q<.47)&&dist<3.6)act(E,0,1)
 else if(weak&&dist<2.45&&q<.53){if(edge)act(E,direction,0);else act(E,0,-1)}
 else if(warning&&dist<3.25&&q<.43+heavy+habit)E.guard=true
 else if(warning&&dist<3.5&&q<.63+fine+habit){if(!tryDodge(E,direction)&&E.bal>STANCE_DANGER)E.guard=true}
 else if(!data.wins&&hits===0&&clock>ROUND_SECONDS-2.1&&dist<2.48&&q<.47)E.guard=true
 else if(dist<3.37&&(q>.33+E.lured||P.bal<30))act(E,0,1)
 else if(q<.18+heavy&&dist<2.72)E.guard=true
 else if(E.lured>.06&&dist<3.65&&q<.33+E.lured)act(E,direction,0)
 else if(dist>2.78&&space>1.65)act(E,0,1,true)
 else if(q<.39+fine)act(E,direction,0)
 else if(dist<3.3)act(E,0,1)
 ai=.128+random()*.27+(E.guard?.12:0)+(data.wins?.02:.11)
}
function update(d){
 if(tutorialPause||clash||stopForClashImpact())return
 callT-=d;if(freeze>0){freeze-=d;return}
 if(age<.65)return
 const pit=SLleague.isCup(),inAir=pit&&(P.pitFall||E.pitFall)
 let finishingStrike=null
 if(!inAir){
 clock=max(0,clock-d);ai-=d;ultraGain(P,d*.96);ultraGain(E,d*.96)
 if(actionPress&&!actionPress.held&&elapsedAction(actionPress)>=HOLD_MS){
  actionPress.held=true
 }
 if((actionPress?.held||keyGuard)&&P.stun<=0&&P.dash<=0&&P.wind<=0&&P.broken<=0)P.guard=true
 syncShoulderCharge()
 feedFightStick(d)
 bot(d)
 SLCombat.tick(P,E);SLCombat.tick(E,P)
 integrate(P,E,d);integrate(E,P,d);finishingStrike=collide()
 for(const a of [P,E]){
  const active=a.guard&&a.broken<=0&&!a.down
  if(active&&!a.guardSeen)a.guardBorn=t
  a.guardSeen=active
 }
 if(actionPress?.held)actionPress.element?.setAttribute?.('data-hold',P.guard?'1':'2')
 if(shoulderFlashUntil>0&&t>=shoulderFlashUntil){shoulderFlashUntil=0;$('#shoulderAction')?.removeAttribute?.('data-attack')}
 }
 const drop=pit?SLunderground.dropPair(P,E,RING,d):null
 if(drop?.entering){
  keyGuard=false;endFightStick();cancelUltraPress();cancelAttackPress();actionCancel()
  shout('足場を外れた',.62)
 }
 // A fall is settled only after actual descent; prevent clock/KO from ending an airborne frame.
 if(drop?.pending){if(finishingStrike?.plain)sound(finishingStrike.plain,finishingStrike.plainLevel);return}
 const aOut=drop?.active?drop.outP:(!pit&&hypot(P.x,P.z)>RING)||P.down
 const bOut=drop?.active?drop.outE:(!pit&&hypot(E.x,E.z)>RING)||E.down
 // v96: touching a passer-by ends the bout as a loss for the fighter who touched. A ring-out
 // or fall in the same instant is settled by the usual rules; the passers-by just walk on.
 if(!inAir&&!walkerFoul){
  const touched=OjiWalkers.step(d,P,E,!aOut&&!bOut)
  if(touched&&!aOut&&!bOut){walkerFoul=touched;sound('foul');shout(walkerFoul===P?'通行人に接触　判定負け':'相手が通行人に接触',1.4)}
 }
 const decisive=!!(finishingStrike&&bOut&&!aOut&&E.down&&!E.pitFall)
 if(finishingStrike?.plain&&!decisive)sound(finishingStrike.plain,finishingStrike.plainLevel)
 // v90: tournament bouts have no time limit; a double fall restarts the bout
 // from the centre instead of ending in a draw. The clock still runs down
 // underneath so time-based skills keep their window, but it never ends a bout.
 if(untimed&&aOut&&bOut){
  P=SLCombat.inherit(fighter(me(),1.86),P);E=SLCombat.inherit(fighter(foe,-1.86),E);shout('同時に転倒　仕切り直し',1.2)
  return
 }
 const timeUp=clock===0&&!untimed
 if(!walkerFoul&&(aOut&&bOut||timeUp&&abs(P.bal-E.bal)<.65&&abs(hypot(P.x,P.z)-hypot(E.x,E.z))<.14&&!extraRound)){
  if(!extraRound){
   extraRound=true;P=SLCombat.inherit(fighter(me(),1.86),P);E=SLCombat.inherit(fighter(foe,-1.86),E);clock=8;shout('同点　延長8秒',1.2)
   return
  }
 }
 const foul=walkerFoul&&!aOut&&!bOut?walkerFoul:null
 if(aOut||bOut||timeUp||foul){
  drawn=!foul&&((aOut&&bOut)||(!aOut&&!bOut&&abs(P.bal-E.bal)<.65&&abs(hypot(P.x,P.z)-hypot(E.x,E.z))<.14))
  const byBalance=abs(P.bal-E.bal)>=.65,loser=aOut?P:E
  won=foul?foul===E:!drawn&&(bOut||!aOut&&(byBalance?P.bal>E.bal:hypot(P.x,P.z)<hypot(E.x,E.z)))
  reason=foul?'通行人に接触':aOut||bOut?loser.down&&!loser.pitFall?'転倒':'場外':byBalance?'体幹判定':'中央判定'
  const next={...data,id,wins:data.wins+(won?1:0),coins:data.coins+(won?recruitment.win:recruitment.lose),bag}
  let award=null
  const settlement=SLleague.settle(next,won,drawn,(source,cupWon=false)=>{
   const growth=OjiXP.apply(source,id,won&&!drawn,cupWon,P.o===me()&&E.o===foe?fightXPQuote:null)
   award=growth.info;return growth.next
  })
  if(settlement.next)settlement.next=SLTutorial.settled(OjiShop.settlement(settlement.next))
  const badges=settlement.next?OjiAchievements.record(settlement.next,{bout:1,win:won?1:0,cup:settlement.detail?.cupWon||settlement.detail?.kind==='cup'&&settlement.detail.final&&settlement.detail.won?1:0}):null
  if(badges)settlement.next=badges.next
  fightRewardSaved=!!settlement.next&&commit(settlement.next)
  if(fightRewardSaved){data=settlement.next;bag=data.bag;fightGrowth=award;OjiAchievements.notice(badges?.unlocks)}
  SLleague.settled(settlement,fightRewardSaved);SLTutorial.committed(fightRewardSaved)
  tumble=null
  if(!drawn&&(aOut||bOut)&&loser.knock>0&&!loser.pitFall){
   tumble={a:loser,sim:ringScene.launch(loser,true),startX:loser.hitX,startZ:loser.hitZ,burstX:loser.x,burstZ:loser.z,release:false,wallFx:null}
  }
  keyGuard=false;start('ko')
  let finishShown=false
  if(decisive&&won&&!drawn&&reason==='転倒'){
   // The reward and verdict are final before presentation. A broken renderer can't reopen the bout.
   try{finishShown=!!globalThis.OjiFinish?.start?.(finishingStrike)}catch{}
   if(!finishShown&&finishingStrike.plain)sound(finishingStrike.plain,finishingStrike.plainLevel)
  }
  // v101: every bout ends with カンカンカンカン, after the finishing sound or the foul buzzer
  sound('gongEnd',.72,finishShown?.72:foul?.62:tumble?.35:0);return
 }
 const clockNode=$('#roundClock'),tick=String(Math.ceil(clock))
 if(clockNode&&clockNode.textContent!==tick){clockNode.textContent=tick;clockNode.setAttribute?.('aria-label','残り時間 '+tick+'秒');clockNode.className=clock<6?'expiredSoon':''}
 metroScan-=d
 if(metroScan<=0){metroScan=.085;$('#postureDock')?.setAttribute?.('aria-valuenow',String(Math.round(P.bal)));gaugeUltra()}
}
// v80: one tip on every loss, chosen by how it was lost. Two wordings per case; the same line is
// not shown twice in a row. Wording follows oji-game-tips.js and the guide (no strength values change).
function lossTip(){
 const s=boutLog,pick=list=>{const next=list.find(x=>x!==lastLossTip)||list[0];lastLossTip=next;return next}
 if(reason==='通行人に接触')return pick(['通行人に<wbr>ぶつかると<wbr>判定負け。<wbr>歩いてくる人から<wbr>離れて戦おう。','通行人が<wbr>近くにいる間は、<wbr>突進を控えて<wbr>通り過ぎるのを待とう。'])
 if(reason==='場外')return pick(['端に追い込まれたら、<wbr>押し合わずに<wbr>横へ回り込んで<wbr>中央へ戻ろう。','円の端では、<wbr>横へ動きながら<wbr>回避すると、<wbr>後ろへ下がらずに<wbr>抜けられる。'])
 if(reason==='体幹判定')return pick(['時間切れは<wbr>体幹の残りで決まる。<wbr>終盤は空振りせず、<wbr>体幹を残そう。','残り時間が少ないときは、<wbr>距離を取って<wbr>体幹を回復させよう。'])
 if(reason==='中央判定')return pick(['体幹が並んだら、<wbr>円の中央に<wbr>近い方が勝ち。<wbr>最後は中央へ。','残り数秒は<wbr>円の中央へ。<wbr>体幹が並べば<wbr>中央に近い方が勝つ。'])
 // Mashing: whiffs or hits into a guard, presses while the oji could not attack yet (more than about half as many as the attacks thrown), or attacks thrown more often than about one every two seconds.
 if(s.miss+s.blocked>=3||s.spam>=3&&s.spam>=s.swing*.6||s.swing>=8&&s.swing>=s.time*.45)return pick(['連打より、<wbr>相手が動いた後に<wbr>近づいて1発。','空振りすると<wbr>自分の体幹が<wbr>大きく減る。<wbr>相手が動いた後を<wbr>狙おう。'])
 if(s.guard>=8)return pick(['ガードを続けても<wbr>体幹は減る。<wbr>相手が来ないときは<wbr>ガードを解こう。','ガード中は<wbr>体幹が回復しない。<wbr>踏み込みは<wbr>回避でかわして<wbr>差し返そう。'])
 if(s.red>=5)return pick(['自分が赤くなったら、<wbr>距離を取って<wbr>ガードも回避も<wbr>使わずに立て直そう。','赤いまま<wbr>押し合うと崩れやすい。<wbr>一度離れて<wbr>体幹を戻そう。'])
 return pick(['相手の肩が<wbr>当たる直前に回避すると<wbr>ジャスト回避。<wbr>すきに差し返そう。','相手の体幹を<wbr>赤まで削ると、<wbr>次の肩が<wbr>通りやすくなる。'])
}
function result(){
 if(mode==='ko')sound(drawn||won?'page':'lose')
 const resultPlayer=me(), invite=hasTrainingInvite()
 const metrics=[['衝突回数',hits+' 回'],['最大押し込み',peak.toFixed(1)+' m'],['獲得コイン',fightRewardSaved?'+'+(SLleague.resultCoins()??(won?recruitment.win:recruitment.lose)):'未保存']]
 const reward=fightRewardSaved?(won?'勝利数 +1':''):'試合報酬を保存できませんでした'
 const growth=fightRewardSaved?OjiXP.reward(resultPlayer,fightGrowth,!fightGrowthShown&&!prefersCalm()):''
 const levelCue=fightRewardSaved&&!fightGrowthShown&&fightGrowth?.hit?.level>fightGrowth?.old?.level
 fightGrowthShown=true
 // v91: while the training invite is open, its two buttons are the pinned bottom row
 // (cup buttons return once it is answered, since skip/training both come back here).
 const nav=invite?null:SLTutorial.resultNav(invite)??SLleague.resultNav(invite)
 start('result',topbar('試合結果','')+foot(
  '<div class="match report"><div class="verdict '+(drawn?'drawn':won?'':'lost')+'">'+boardOutcome(drawn?'DRAW':won?'WIN':'LOSE')+'<div><small>'+ (drawn?'引き分け':reason+'　/　'+(won?'勝利':'敗北'))+'</small><h2>'+(drawn?'互角の勝負':boardNamed(resultPlayer))+'</h2></div></div>'+growth+'<div class="metrics">'+metrics.map(([n,v])=>'<div><small>'+n+'</small><b>'+v+'</b></div>').join('')+'</div>'+(reward?'<div class="reward">'+reward+'</div>':'')+(!won&&!drawn?'<p class="reward lossTip">コツ：'+(boutTip||=lossTip())+'</p>':'')+SLTutorial.resultNote()+
  SLleague.wonCard()+(invite?trainingInviteCard(false):row(btn('おじ詳細','profile()')) )+'</div>'+
  (nav??(invite?trainingInviteNav():row(btn('おじ名簿','list()')+btn('再戦','fight(false)')+btn('次の相手','versus(false)','big'))))))
 if(levelCue)OjiUIFeedback.levelUp()
}
const FINISH_FLIGHT={hold:.122,slowEnd:.365,normal:.48}
function arena(d,paint=true,viewDelta=d){
if(mode=='fight'){
 const slow=dodgeTimeFactor(justDodgeCue(true))
 d*=slow;viewDelta*=slow
 if(clash){age=max(0,age-d);advanceClash(d)}
 else if(stopForClashImpact())age=max(0,age-d)
 else{if(clashImpact)clearImpactControls();let stamp=age;for(let i=0;i<4&&mode=='fight';i++){
  age=stamp-d*(3-i)*.25;update(d/4)
  if(clash)break
 }}
}
let ko=mode=='ko'
if(ko){
 freeze=0
 OjiWalkers.step(d,P,E,false) // they keep walking (or falling) behind the verdict
 if(SLleague.isCup()||P.pitFall||E.pitFall){
  SLunderground.stepFall(P,d);SLunderground.stepFall(E,d)
 }
 let winner=won?P:E
 winner.pose=max(0,winner.pose-d*3.2);winner.load=0;winner.stagger=0;winner.recoil=0
 winner.phase+=d*2;winner.vx=winner.vz=0;winner.guard=false
}
if(ko&&tumble&&age>(globalThis.OjiFinish?.flight?.(age)?.hold??FINISH_FLIGHT.hold)){
 const {a,sim,startX,startZ}=tumble,calm=typeof prefersCalm==='function'&&prefersCalm()
 if(!tumble.release){
  tumble.release=true
  if(!globalThis.OjiFinish?.ownsTumble?.())sound('finishRelease',.88)
 }
 const blend=clamp((age-FINISH_FLIGHT.hold)/(FINISH_FLIGHT.slowEnd-FINISH_FLIGHT.hold),0,1),fl=globalThis.OjiFinish?.flight?.(age)
 const stepTime=d*(calm?1:fl?fl.rate:FINISH_FLIGHT.normal+(1-FINISH_FLIGHT.normal)*blend*blend*(3-2*blend)),steps=Math.ceil(stepTime*120)
 for(let j=0;j<steps;j++)dynamics.tick(sim,stepTime/steps)
 if(sim.wallCue){tumble.wallFx={...sim.wallCue,t};sim.wallCue=null;sound('finishWall',.82)}
 a.fling=dynamics.snapshot(sim)
 a.x=a.fling[0];a.z=a.fling[2]
 if(a==E)peak=max(peak,hypot(a.x-startX,a.z-startZ))
}
if(paint)ringScene.draw(viewDelta,ko)
if(ko&&age>(tumble?2.38:1.05)+(reason==='通行人に接触'?1.3:0)+(globalThis.OjiFinish?.flight?.(age)?.extra||0)){
 if(won&&!drawn&&fightRewardSaved)SLvictory.begin()
 else result()
}}
function xy(e){
 const b=cv.getBoundingClientRect()
 if(!(b.width>0&&b.height>0&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)))return [NaN,NaN]
 return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height]
}
const STICK_TRAVEL=43,STICK_DEAD=7
function stickMarkup(){return '<div id="fightStick" class="fightStick" aria-hidden="true" hidden><span></span></div>'}
function startFightStick(e){
 if(stopForClashImpact())return false
 if(!P||tutorialPause||clash||fightStick||actionPress?.id===e.pointerId||attackPress?.id===e.pointerId||ultraPress?.id===e.pointerId||e.button!==undefined&&e.button!==0)return
 const [x,y]=xy(e)
 if(!Number.isFinite(x)||!Number.isFinite(y))return false
 // A thumb can begin anywhere in the left combat area, not the top plaque.
 if(x<0||x>W*.50||y<H*.42||y>H-4)return
 const id=e.pointerId??1,el=$('#fightStick')
 cv.setPointerCapture?.(id);e.preventDefault?.()
 fightStick={id,x,y,ux:0,uy:0,len:0,el}
 if(el){
  el.hidden=false
  el.style.left=(clamp(x,39,W*.50-14)/W*100)+'%'
  el.style.top=(clamp(y,H*.42,H-45)/H*100)+'%'
  el.style.setProperty?.('--stick-x','0px');el.style.setProperty?.('--stick-y','0px')
 }
}
function moveFightStick(e){
 const a=fightStick
 if(!a||a.id!==(e.pointerId??1))return
 const [x,y]=xy(e),dx=x-a.x,dy=y-a.y,n=hypot(dx,dy)
 if(!Number.isFinite(x)||!Number.isFinite(y))return false
 if(x< -11||x>W+11||y< -11||y>H+11){endFightStick(e);return}
 const k=clamp((n-STICK_DEAD)/(STICK_TRAVEL-STICK_DEAD),0,1)/max(1,n),r=min(1,STICK_TRAVEL/max(1,n))
 a.ux=dx*k;a.uy=dy*k;a.len=hypot(a.ux,a.uy)
 const px=cv.getBoundingClientRect().width/(W*OjiDesk.scale())
 a.el?.style.setProperty?.('--stick-x',(dx*r*px*.65)+'px')
 a.el?.style.setProperty?.('--stick-y',(dy*r*px*.65)+'px')
 e.preventDefault?.()
}
function endFightStick(e){
 const a=fightStick
 if(!a||e&&a.id!==(e.pointerId??1))return
 if(a.el)a.el.hidden=true
 fightStick=null
 if(P?.stickWalk&&P.dash<=0&&P.stun<=0&&!P.attack){P.vx=P.vz=0}
 if(P)P.stickWalk=false
}
function feedFightStick(d){
 if(!P)return
 const a=fightStick||OjiDesk.vector(),was=P.stickWalk
 P.stickWalk=false
 if(a?.uy>.28&&P.wind>0&&SLCombat.earlyBack(P,E))return
 if(a?.uy>.28)SLCombat.earlyWalk(P,-1,true)
 if(!a||a.len<.005||P.guard||P.broken>0||P.down||P.stun>0||P.wind>0||P.dash>0||P.wait>0||P.attack){
  if(was&&!P.attack&&P.dash<=0&&P.wind<=0&&P.stun<=0){P.vx=0;P.vz=0}
  return
 }
 const dx=E.x-P.x,dz=E.z-P.z,g=hypot(dx,dz)||1,dirX=dx/g,dirZ=dz/g
 const side=a.ux,f=-a.uy,gait=SLCombat.walk(P,E,side,f),feet=P.ability[1],kg=clamp(1.16-P.o.kg*.0021,.78,1.07)
 const rare=P.ultKind===4&&P.ultLeft>0?.76:1
 const preparing=shoulderChargeView(P)>0?.57:1
 const v=(f<0?2.92+feet*.026:3.22+feet*.019)*kg*rare*preparing,lat=(3.34+feet*.020)*kg*rare*preparing
 const smooth=1-Math.exp(-d*23)
 const forward=f*v*gait.speed*gait.forward,sidestep=side*lat*gait.speed*gait.sideActive
 const lateral=SLCombat.sideAccel(P),accelerate=lateral!==1?1-Math.exp(-d*23*lateral):smooth
 P.vx+=(dirX*forward-dirZ*sidestep-P.vx)*accelerate
 P.vz+=(dirZ*forward+dirX*sidestep-P.vz)*accelerate
 P.f=f;P.side=side;P.slow=true;P.stickWalk=true;P.repeats=0
 if(abs(side)>.48||f<-.49){
  if(abs(side)>.48)P.lastSide=Math.sign(side)
  if(g<3.46&&(E.attack||(E.wind>.013&&E.f>0))){
   P.escapeInRange=true;P.escapeUntil=t+(.48+feet*.003)
  }
 }
 if(t>(P.stickSound??-1)){P.stickSound=t+.19+(.12*(1-a.len));sound('step',.68)}
}
cv.onpointerdown=e=>{
 if(OjiChrome.paused()||mode==='home'&&OjiCare.active())return
 if(mode==='fight'){if(!desktopFightMouse(e))startFightStick(e);return}
 if(mode==='home'&&(e.button!==undefined&&e.button!==0||touches.has(e.pointerId??1)))return
 if(mode!=='home'&&press)return
 const [x,y]=xy(e)
 if(!Number.isFinite(x)||!Number.isFinite(y))return
 if(typeof e.pointerId==='number')cv.setPointerCapture?.(e.pointerId)
 const pointer=e.pointerId??1
 if(mode==='home'){
  touches.set(pointer,{x,y})
  if(touches.size>=2){
   dropTankHeld(press?.held);press=null;pinchLock=true
   const q=getPinch()
   pinching={...q,az:tankView.az,elev:tankView.elev,zoom:tankView.zoom}
   return
  }
  if(pinchLock)return
 }
 const roomMark=mode==='home'?ringScene.tankMarkHit(x,y):null
 const sel=mode==='home'&&!roomMark?ringScene.tankHit(x,y):null
 const coin=mode==='home'&&!roomMark&&!sel?ringScene.roomCoinHit(x,y):0
 press={pointer,x,y,dx:0,dy:0,t,lx:x,ly:y,time:e.timeStamp??0,downStamp:e.timeStamp??0,roomMark,sel,coin,
  az:tankView.az,elev:tankView.elev,move:false,vx:0,vy:0}
}
cv.onpointermove=e=>{
 if(OjiChrome.paused())return
 if(mode==='fight'){moveFightStick(e);return}
 const [x,y]=xy(e),pointer=e.pointerId??1
 if(!Number.isFinite(x)||!Number.isFinite(y))return
 if(mode==='home'&&touches.has(pointer)){
  touches.set(pointer,{x,y})
  if(pinchLock){
   const q=getPinch()
   if(q&&pinching){
    tankView.zoomTo=null;tankView.zoom=clamp(pinching.zoom*q.d/pinching.d,.72,tankZoomMax())
    tankView.az=pinching.az+(q.cx-pinching.cx)*.0046
    tankView.elev=clamp(pinching.elev+(q.cy-pinching.cy)*.00145,.47,1.25)
   }
   return
  }
 }
 if(!press||press.pointer!==pointer)return
 const p=press,dt=max(9,(e.timeStamp??p.time+16)-p.time),dx=x-p.lx,dy=y-p.ly
 p.dx=x-p.x;p.dy=y-p.y;p.vx=(p.vx*.31+dx*1000/dt*.69);p.vy=(p.vy*.31+dy*1000/dt*.69);p.lx=x;p.ly=y;p.time=e.timeStamp??p.time+16
 if(mode!=='home')return
 if(p.held){
  moveLift(p,x,y,dx,dy)
 }else if(p.move||hypot(p.dx,p.dy)>8){
  p.move=true;p.sel=null
  tankView.az=p.az+p.dx*.0082;tankView.elev=clamp(p.elev+p.dy*.0032,.47,1.25)
 }
}
cv.onpointerup=e=>{
 if(OjiChrome.paused())return
 if(mode==='fight'){endFightStick(e);return}
 const pointer=e.pointerId??1
 if(mode==='home'){
  touches.delete(pointer)
  if(pinchLock){if(!touches.size){pinchLock=false;pinching=null}return}
 }
 if(!press||press.pointer!==pointer)return
 const p=press,[x,y]=xy(e),dx=x-p.x,dy=y-p.y,len=hypot(dx,dy);press=null
 if(mode==='home'&&!Number.isFinite(len)){dropTankHeld(p.held);clearTouch();return}
 if(mode==='home'){
  if(p.held){
   releaseLift(p,x,y,e.timeStamp??p.time)
  }else if(!p.move&&len<10&&((e.timeStamp??p.time)-p.downStamp<330)&&t-p.t<.33&&(p.sel||p.roomMark)){
   roomTapTarget(p.roomMark&&p.roomMark===roomInspect?p.roomMark:p.sel)
  }else if(!p.move&&len<10&&t-p.t<.33&&p.coin&&p.coin===ringScene.roomCoinHit(x,y)){
   roomCoinLive.pickup(p.coin)
  }else if(!p.move&&len<10&&!p.sel&&!p.roomMark&&t-p.t<.33){
   if(roomInspect){roomFocusExit();tapTime=-2;return}
   roomInspect=null
   if(t-tapTime<.33){
    sound('tap',.61)
    for(const a of men)if(!a.roomHabit){a.state=2;a.wait=2;turnTank(a,Math.sin(tankView.az)*999,Math.cos(tankView.az)*999,.17)}
   }
   tapTime=t
  }
 }
}
cv.onlostpointercapture=e=>{
 if(mode==='fight'){endFightStick(e);return}
 if(mode==='home'&&touches.has(e.pointerId??1)&&!cv.hasPointerCapture?.(e.pointerId))clearTouch()
}
cv.onpointercancel=e=>{
 if(mode==='fight'){endFightStick(e);return}
 if(mode==='home'){clearTouch();return}
 const pointer=e.pointerId??1
 touches.delete(pointer)
 if(press?.pointer===pointer){dropTankHeld(press.held);press=null}
 if(!touches.size){pinchLock=false;pinching=null}
 if(P&&!actionPress?.held&&!keyGuard){P.guard=false;P.charge=0}
}
cv.onwheel=e=>{if(!OjiChrome.paused()&&!OjiCare.active()&&mode==='home'){e.preventDefault();adjustTank(-Math.sign(e.deltaY)*.15)}}
function walkFight(side,f){if(side)SLCombat.markLean(P,side);act(P,side,f,!!f)}
const attackIcon=OjiIcons.svg('attack','attackMark')
const defenseIcon=OjiIcons.svg('guard','defenseMark')
const guardMark=OjiIcons.svg('hold','guardMark')
function attackMarkup(){
 return '<button type="button" id="shoulderAction" class="shoulderAction" aria-label="タップで肩。長押しして離すと溜め攻撃" onpointerdown="beginAttackPress(event,this)" onpointermove="moveAttackPress(event)" onpointerup="endAttackPress(event)" onpointercancel="cancelAttackPress(event)" onlostpointercapture="attackCaptureLost(event)" onclick="if(event.detail===0&&!event.pointerType)shoulderTap()">'+attackIcon+'<span class="shoulderChargeReady" aria-hidden="true">満タン</span></button>'
}
function actionMarkup(){
 return '<button type="button" id="defenseAction" class="defenseAction" aria-label="タップで回避。長押しで防御" onpointerdown="actionDown(event,this)" onpointerup="actionUp(event)" onpointermove="actionMove(event)" onpointercancel="actionCancel(event)" onlostpointercapture="actionCaptureLost(event)" onclick="if(event.detail===0&&!event.pointerType)tryDodge()">'+defenseIcon+guardMark+'</button>'
}
const SHOULDER_CHARGE={start:320,full:1000,wind:.166,boost:.24,damage:.075,stumble:.073}
function shoulderChargeLevel(ms){
 if(ms<SHOULDER_CHARGE.start)return 0
 return .16+.84*clamp((ms-SHOULDER_CHARGE.start)/(SHOULDER_CHARGE.full-SHOULDER_CHARGE.start),0,1)
}
function shoulderChargeAllowed(a){
 return Boolean(a&&a===P&&mode==='fight'&&!tutorialPause&&!clash&&!stopForClashImpact()&&freeze<=0&&age>=.65&&!a.guard&&!a.down&&a.stun<=0&&a.broken<=0&&a.wind<=0&&a.dash<=0&&a.wait<=0&&!(a.ultKind===1&&a.ultLeft>0))
}
function shoulderChargeView(a=P){
 return attackPress&&shoulderChargeAllowed(a)?shoulderChargeLevel(elapsedAction(attackPress)):0
}
function syncShoulderCharge(){
 const p=attackPress
 if(!p)return
 const q=shoulderChargeView(),n=Math.floor(q*20)
 if(q>0&&!p.chargeSeen){
  p.chargeSeen=true
  p.buildSound=sound('chargeBuild',.69)
 }
 if(q>=1)completeShoulderCharge(p)
 if(p.paint===n)return
 p.paint=n
 p.element?.style?.setProperty?.('--shoulder-charge',String(q))
 if(q>0)p.element?.setAttribute?.('data-charge',q>=1?'2':'1')
 else p.element?.removeAttribute?.('data-charge')
}
function completeShoulderCharge(p){
 if(!p||p.chargeComplete)return
 p.chargeComplete=true
 p.buildSound?.()
 p.buildSound=null
 sound('chargeFull',.82)
}
function beginAttackPress(e,b){
 if(OjiChrome.paused())return false
 if(stopForClashImpact())return false
 if(mode!=='fight'||tutorialPause||clash||attackPress||actionPress||ultraPress||fightStick?.id===e.pointerId||e.button!==undefined&&e.button!==0)return
 if(typeof e.pointerId==='number')b?.setPointerCapture?.(e.pointerId)
 e.preventDefault?.()
 attackPress={id:e.pointerId,time:performance.now(),x:e.clientX??0,y:e.clientY??0,stamp:e.timeStamp??0,element:b,paint:0}
}
function cancelAttackPress(e){
 const p=attackPress
 if(!p||e&&p.id!==e.pointerId||e?.timeStamp>0&&p?.stamp>0&&e.timeStamp<p.stamp)return false
 attackPress=null
 p.buildSound?.();p.buildSound=null
 p.element?.removeAttribute?.('data-charge')
 p.element?.style?.removeProperty?.('--shoulder-charge')
 return true
}
function moveAttackPress(e){
 const p=attackPress
 if(p&&p.id===e.pointerId&&hypot((e.clientX??p.x)-p.x,(e.clientY??p.y)-p.y)>37)cancelAttackPress(e)
}
function endAttackPress(e){
 if(OjiChrome.paused())return false
 const p=attackPress
 if(!p||p.id!==e.pointerId||e.timeStamp>0&&p.stamp>0&&e.timeStamp<p.stamp)return
 moveAttackPress(e)
 if(p!==attackPress)return
 const held=elapsedAction(p,e),q=shoulderChargeLevel(held),allowed=!q||shoulderChargeAllowed(P)
 if(allowed&&q>=1)completeShoulderCharge(p)
 if(cancelAttackPress(e)&&allowed)shoulderTap(q,held)
}
function attackCaptureLost(e){
 const p=attackPress
 if(p&&e.pointerId===p.id&&!p.element?.hasPointerCapture?.(p.id))cancelAttackPress(e)
}
const EVADE={ready:.56,window:.147,quick:.225,cost:6,rest:.49}
function tryDodge(a=P,direction=null){
 if(OjiChrome.paused())return false
 if(stopForClashImpact())return false
 if(!a||P?.pitFall||E?.pitFall||mode!=='fight'||tutorialPause||clash||a.guard||a.dodgeReady>t||a.wind>0||a.dash>0||a.wait>0||a.stun>0||a.broken>0||a.down)return false
 if(effectGap>t)return false
 const cost=SLCombat.dodgeCost(a,EVADE.cost)
 if(a.bal<EVADE.cost+SELF_BAL_FLOOR){if(a===P&&callT<=0)shout('体幹が足りない',.52);return false}
 const vector=fightStick||OjiDesk.vector(),x=a===P?(vector?.ux??0):0,y=a===P?(vector?.uy??0):0
 // Walking does not charge the dodge cost; only this accepted action does.
 const side=direction==null?(abs(x)>.19&&abs(x)>=abs(y)*.78?Math.sign(x):0):Math.sign(direction)
 if(!act(a,side,side?0:-1,false,false,{dodge:true}))return false
 spendBodyBalance(a,cost);SLCombat.enteredDodge(a,EVADE.cost,cost)
 a.dodgeTap=true;a.dodgeReady=t+EVADE.ready;a.dodgeRecovery=EVADE.rest
 return true
}
const HOLD_MS=300
function elapsedAction(p,e){
 const stamp=e?.timeStamp
 if(Number.isFinite(stamp)&&p.stamp>0&&stamp>=p.stamp&&stamp-p.stamp<30000)return stamp-p.stamp
 return Math.max(0,performance.now()-p.time)
}
function shoulderTap(charge=0,chargeMs=0){
 if(OjiChrome.paused())return false
 if(mode!=='fight'||tutorialPause||clash||!P||stopForClashImpact())return false
 if(!act(P,0,1,false,false,{charge,chargeMs})){boutLog.spam++;return false} // v80 loss tip: pressed while the oji could not attack yet
 if(charge>0&&!P.ultIsAttack){
  charge=SLCombat.charge(P,charge,chargeMs)
  P.boost=max(P.boost,1.06+SHOULDER_CHARGE.boost*clamp(charge,0,1))
  P.wind=P.windMax=SHOULDER_CHARGE.wind+(P.rageSwing?.045:0)
  P.wait=P.wind+.245
  P.manualChargeAt=t;P.manualCharge=charge;P.manualChargePower=charge
 }
 boutLog.swing++ // v80 loss tip: attacks the player actually threw
 const key=$('#shoulderAction')
 key?.setAttribute?.('data-attack','1');shoulderFlashUntil=t+.19
 sound('tap',.64)
 return true
}
function actionDown(e,b){
 if(OjiChrome.paused())return false
 if(stopForClashImpact())return false
 if(mode!=='fight'||tutorialPause||clash||actionPress||ultraPress||attackPress||fightStick?.id===e.pointerId||e.button!==undefined&&e.button!==0)return
 if(typeof e.pointerId==='number')b.setPointerCapture?.(e.pointerId)
 e.preventDefault?.()
 actionPress={id:e.pointerId,time:performance.now(),stamp:e.timeStamp??0,x:e.clientX??0,y:e.clientY??0,held:false,element:b}
 b.setAttribute?.('data-hold','0')
 hideStanceHints()
}
function actionMove(e){
 const p=actionPress
 if(!p||e.pointerId!==p.id)return
 if(hypot((e.clientX??p.x)-p.x,(e.clientY??p.y)-p.y)>Math.max(46,p.element?.getBoundingClientRect?.().width*.76||0))actionCancel(e)
}
function actionUp(e){
 if(OjiChrome.paused())return false
 const p=actionPress
 if(!p||e.pointerId!==p.id)return
 const limit=Math.max(46,p.element?.getBoundingClientRect?.().width*.76||0)
 if(hypot((e.clientX??p.x)-p.x,(e.clientY??p.y)-p.y)>limit){actionCancel(e);return}
 const isLong=elapsedAction(p,e)>=HOLD_MS
 actionCancel(e)
 if(!isLong)tryDodge()
}
function actionCaptureLost(e){
 const p=actionPress
 // A previous pointerup may queue lostpointercapture after the next down
 // for the same reused touch identifier. The newly captured press stays live.
 if(p&&e.pointerId===p.id&&!p.element?.hasPointerCapture?.(p.id))actionCancel(e)
}
function actionCancel(e){
 const p=actionPress
 if(!p||e&&p.id!==e.pointerId)return
 if(e?.timeStamp>0&&p.stamp>0&&e.timeStamp<p.stamp)return
 actionPress=null
 p.element?.removeAttribute?.('data-hold')
 if(P&&!keyGuard){P.guard=false;P.charge=0}
}
// PointerEvent represents the whole mouse, so a second button does not
// produce a matching pointerdown/up. Route native MouseEvents per button.
const CANVAS_ATTACK='battle-mouse-left',CANVAS_DEFENSE='battle-mouse-right'
function desktopFightMouse(e){return OjiDesk.large()&&e.pointerType==='mouse'}
function combatMouseActive(){
 return OjiDesk.large()&&mode==='fight'&&!!P&&!document.hidden&&!tutorialPause&&!OjiChrome.paused()
}
function cancelCombatMouse(e){
 if(e&&(!desktopFightMouse(e)||mode!=='fight'))return
 cancelAttackPress({pointerId:CANVAS_ATTACK})
 actionCancel({pointerId:CANVAS_DEFENSE})
}
function canvasMouseSignal(e,id){
 // Mouse aiming is not a finger sliding out of the button's hit box.
 return {pointerId:id,timeStamp:e.timeStamp,preventDefault:()=>e.preventDefault?.()}
}
function canvasMouseDown(e){
 if(!combatMouseActive()||e.defaultPrevented||e.sourceCapabilities?.firesTouchEvents||e.pointerType&&e.pointerType!=='mouse'||OjiDesk.reserved(e)||!(e.button===0||e.button===2))return
 e.preventDefault?.()
 if(clash){if(e.button===0)tapClash(e);return}
 if(stopForClashImpact())return
 if(e.button===2){
  const b=$('#defenseAction');if(!b)return
  // Secondary button wins a mouse chord, without discharging a held attack.
  cancelAttackPress({pointerId:CANVAS_ATTACK})
  actionDown(canvasMouseSignal(e,CANVAS_DEFENSE),b)
 }else if(!(e.buttons&2)){
  const b=$('#shoulderAction')
  if(b)beginAttackPress(canvasMouseSignal(e,CANVAS_ATTACK),b)
 }
}
function canvasMouseUp(e){
 const a=e.button===0&&attackPress?.id===CANVAS_ATTACK,b=e.button===2&&actionPress?.id===CANVAS_DEFENSE
 if(!(a||b)||e.sourceCapabilities?.firesTouchEvents)return
 const sig=canvasMouseSignal(e,a?CANVAS_ATTACK:CANVAS_DEFENSE)
 if(!combatMouseActive()||clash||stopForClashImpact()){
  if(a)cancelAttackPress(sig);else actionCancel(sig)
 }else if(a)endAttackPress(sig)
 else actionUp(sig)
}
function canvasMouseReconcile(e){
 // A release outside the browser may not dispatch mouseup. Never turn
 // that missing event into an attack/dodge when the pointer returns.
 if(e.sourceCapabilities?.firesTouchEvents||!Number.isFinite(e.buttons))return
 if(!(e.buttons&1)&&attackPress?.id===CANVAS_ATTACK)cancelAttackPress({pointerId:CANVAS_ATTACK})
 if(!(e.buttons&2)&&actionPress?.id===CANVAS_DEFENSE)actionCancel({pointerId:CANVAS_DEFENSE})
}
cv.addEventListener('mousedown',canvasMouseDown)
globalThis.addEventListener?.('mouseup',canvasMouseUp,true)
globalThis.addEventListener?.('mousemove',canvasMouseReconcile,true)
globalThis.addEventListener?.('pointercancel',cancelCombatMouse,true)
onkeydown=e=>{
 if(e.key==='Escape'&&mode==='fight')cancelCombatMouse()
 if(OjiChrome.paused()||OjiDesk.reserved(e))return
 if(!e.repeat&&e.key==='Escape'&&(mode==='vs'||mode==='tactics')){
  e.preventDefault?.();if(mode==='vs')backFromMatch();else backFromTactics();return
 }
 if(mode==='victory'&&['Escape','Enter',' '].includes(e.key)){e.preventDefault?.();if(!e.repeat)SLvictory.skip();return}
 if(mode!=='fight')return
 const k=e.key?.toLowerCase()||''
 if(k==='escape'&&!e.repeat&&!document.fullscreenElement){
  const menu=$('.ojiDrawerTrigger');if(menu){e.preventDefault?.();OjiDrawer.open(menu)}return
 }
 if(tutorialPause||e.target?.closest?.('input,select,textarea,[contenteditable]'))return
 if(clash){if(k==='x'||k===' '||k==='enter'){e.preventDefault?.();if(!e.repeat)tapClash(e)}return}
 if(stopForClashImpact()){if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','x','z','q',' '].includes(k))e.preventDefault?.();return}
 if(OjiDesk.down(k)){e.preventDefault?.();if(OjiDesk.targetIsControl(e))cv.focus?.({preventScroll:true});return}
 if(k===' '&&OjiDesk.targetIsControl(e))return
 if(!['x','z','q',' '].includes(k))return
 OjiDesk.keyboard();e.preventDefault?.()
 if(k==='x'&&!e.repeat)beginAttackPress({pointerId:'keyboard',timeStamp:e.timeStamp},$('#shoulderAction'))
 if(k==='z'&&!e.repeat)tryDodge()
 if(k==='q'&&!e.repeat)useUltra()
 if(k===' '){hideStanceHints();keyGuard=true;if(P.stun<=0&&P.wind<=0&&P.dash<=0&&P.broken<=0)P.guard=true}
}
onkeyup=e=>{
 const k=e.key?.toLowerCase()||'';OjiDesk.up(k)
 if(OjiChrome.paused()||mode!=='fight'||!P)return
 if(k==='x'&&attackPress?.id==='keyboard')endAttackPress({pointerId:'keyboard',timeStamp:e.timeStamp})
 if(k===' '){keyGuard=false;if(!actionPress?.held){P.guard=false;P.charge=0}}
}
let keyGuard=false,last=performance.now(),viewDelta=0,viewMode=null
function frame(now){
// Schedule before drawing. A transient invalid canvas can no longer stop the loop.
requestAnimationFrame(frame)
let d=clamp((now-last)/1000,0,.075);last=now
if(mode==='home')roomCoinLive.tick(now,roomCoinActive())
if(document.hidden||OjiChrome.paused()||(!drawableLayout&&!resize())){viewDelta=0;OjiOptions.invalidatePaint();return}
if(mode==='fight'&&tutorialPause){viewDelta=0;OjiOptions.invalidatePaint();SLTutorial.frozen(now);return}
t+=d;age+=d
if(viewMode!==mode){viewMode=mode;viewDelta=0}
viewDelta=Math.min(.075,viewDelta+d)
const paint=OjiOptions.shouldPaint(now,mode), visualD=viewDelta
if(paint)viewDelta=0
// Simulation, controls, timers, settlement and room audio run once per native rAF.
if(mode==='fight'||mode==='ko'){
 if(paint&&mode==='fight')repaintFightFaces()
 arena(d,paint,visualD)
 return
}
if(mode==='home'){considerLift();tank(d,paint);OjiCare.frame();return}
if(mode==='victory'){SLvictory.draw(paint);return}
if(!paint)return
if(mode==='scout')cover()
else if(mode==='scout-sale')SLsell.paint()
else if(mode==='vs'||mode==='result')boardVsResult()
else if(mode==='outfit')SLOutfit.draw()
else if(mode==='oji-surgery')OjiSurgery.draw()
else if(mode==='oji-shop'||mode==='oji-wardrobe')OjiShop.draw()
else if(mode==='oji-room-edit')OjiRoomEdit.draw()
else if(mode==='brand-title'){} // prerecorded title video runs independently
else if(mode==='tactics'||SLleague.menuMode(mode)){boardBackdrop()}
else portrait()
}
if(typeof SLkit!=='undefined')SLkit.connect({catalogVersion:1,ready:!!(globalThis.SLAbilityArt?.icon&&globalThis.SLCombatFx?.cue),supports:SLCombat.supports})
function resumeAtBoot(){
 if(SLTutorial.needsResume()&&SLTutorial.resume())return
 if(hasTrainingInvite()&&!pendingReceipt())resumeTrainingInvite()
 else resumeRecruitment()
}
SLBoot.ready()
if(!SLTitle.returning({count:bag.length,noSave,pending:data.pending||SLTutorial.needsResume(),invite:hasTrainingInvite()})||!SLTitle.launch(resumeAtBoot)){
 resumeAtBoot()
 SLBoot.done()
}
requestAnimationFrame(frame)

/* Shoulder clash HUD. The battle owns timing, outcome and all input outside the button.
   clashOverlay(): insert once per clash. paintClashUI(0..100, seconds): 50=tied, 100=player wins. */
const brushChars=[
 [[10,2,-4], [['M9 10Q24 9 45 6',4.3],['M12 19Q29 16 46 14Q46 19 42 23L13 26',4.7],['M13 17Q13 34 4 40',6.2],['M18 34Q14 48 12 57',5.5],['M17 34Q28 30 43 29Q40 42 40 54Q40 59 35 58L31 56',5.5],['M20 41Q28 40 36 38',3.4],['M18 49Q27 47 34 46',3.4]],'M6 43q5-5 7-11l-2 8zm4 17 2-8 1 3z'],
 [[63,2,-3], [['M4 24Q22 22 48 16',5.2],['M15 10Q15 22 15 33Q15 49 28 48Q39 49 48 46',6],['M35 8Q37 23 31 32Q29 34 24 31',5.4],['M43 4l4 3',3.1],['M51 2l4 3',2.8]],'M48 45l8 0-10 3z'],
 [[121,1,-5], [['M15 9Q11 21 12 31Q13 38 18 32L21 27',5.9],['M37 5Q43 26 37 39Q31 50 23 58',6.2]],'M24 57l7-8-5 9-6 4z'],
 [[166,2,-5], [['M29 5Q23 16 15 22L5 30',6.5],['M29 9Q41 20 54 25',5.4],['M17 28L42 25',4.5],['M15 38L16 53',5.7],['M16 38Q29 35 45 34L42 51L16 54',5.7]],'M3 33l10-10-3 6zm42 1 3 0-3 8z'],
 [[222,2,-3], [['M10 12Q7 25 10 36Q12 46 17 46Q22 44 26 36',6.0],['M37 10Q45 17 51 31',5.4]],'M51 30l4 8-5-4z'],
]
function clashBrush(){
 const char=([p,strokes,torn])=>'<g transform="translate('+p[0]+' '+p[1]+') rotate('+p[2]+' 25 30)">'+
  strokes.map(([d,w])=>'<path d="'+d+'" stroke-width="'+w+'"/>').join('')+'<path d="'+torn+'" fill="currentColor" stroke="none"/></g>'
 return '<svg class="clashInkTitle" viewBox="0 0 288 72" aria-hidden="true" focusable="false">'+
  '<path class="clashInkBed" d="M3 43 44 21 120 17 254 3 285 7 269 31 247 51 127 61 46 67 22 66 30 53z"/>'+
  '<g class="brushLeft">'+brushChars.slice(0,3).map(char).join('')+'</g>'+
  '<g class="brushRight">'+brushChars.slice(3).map(char).join('')+'</g></svg>'
}
function clashOverlay(){
 const desktop=OjiDesk.large()
 return '<section id="clashOverlay" class="clashOverlay" data-intro="1" aria-labelledby="clashTitle">'+
  '<h2 id="clashTitle" class="clashTitleText">肩ぜり合い</h2><div class="clashSplash">'+clashBrush()+'</div>'+
  '<div class="clashDock"><div class="clashReadout"><span>自分</span><span class="clashTime">残り <b class="clashTimeLabel">2.0</b> 秒</span><span>相手</span></div>'+
  '<div class="clashTrack" data-leading="tie" role="meter" aria-label="肩ぜり合いの押し込み" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-valuetext="互角">'+
  '<span class="clashShift"></span><span class="clashCenter"></span><span class="clashMarker"></span></div>'+
  '<button type="button" class="clashPush" aria-disabled="true" aria-label="連打して相手を押し込む'+(desktop?'（左クリックまたはXキー）':'')+'" onpointerdown="if(event.button===0)tapClash(event)" onclick="if(event.detail===0&&!event.pointerType)tapClash(event)"><b>連打</b><small>'+(desktop?'左クリック / X':'タップ')+'</small></button></div></section>'
}
function paintClashUI(pct,left){
 const root=document.getElementById?.('clashOverlay')
 if(!root)return
 const pos=Number.isFinite(pct)?Math.min(100,Math.max(0,pct)):50
 const track=root.querySelector('.clashTrack'), time=root.querySelector('.clashTimeLabel')
 const leading=pos===50?'tie':pos>50?'self':'opponent'
 track.style.setProperty('--clash-pos',pos+'%')
 track.style.setProperty('--clash-from',Math.min(pos,50)+'%')
 track.style.setProperty('--clash-length',Math.abs(pos-50)+'%')
 if(track.dataset.leading!==leading){
  track.dataset.leading=leading
  track.setAttribute('aria-valuetext',leading==='tie'?'互角':leading==='self'?'自分が押している':'相手が押している')
 }
 const v=String(Math.round(pos))
 if(track.getAttribute('aria-valuenow')!==v)track.setAttribute('aria-valuenow',v)
 const text=(Number.isFinite(left)?Math.max(0,Math.ceil(left*10-1e-8)/10):2).toFixed(1)
 if(time.textContent!==text)time.textContent=text
}
