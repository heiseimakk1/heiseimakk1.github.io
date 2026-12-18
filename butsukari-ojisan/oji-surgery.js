/* One-shot local game currency service. Only the requested actor's recipe changes. */
const OjiSurgeryStore=(()=>{
 const KEY='ojiSurgeryV1',PRICE=1000,PRICE_LABEL=PRICE.toLocaleString('ja-JP')+'コイン',own=(o,k)=>o!=null&&Object.hasOwn(o,k)
 const parts=Object.freeze([
  ['eyes','目','細め','標準','ぱっちり'],['brows','眉','下げる','標準','上げる'],
  ['nose','鼻','控えめ','標準','高め'],['mouth','口','小さめ','標準','幅広'],
  ['cheeks','頬','すっきり','標準','ふっくら'],['jaw','あご','細め','標準','がっしり']
 ].map(Object.freeze))
 const hairs=Object.freeze([
  ['slick','なでつけ',0,0],['wavy','柔らかなうねり',0,1],['bed','寝癖',0,2],
  ['short','短い毛束',3,3],['side','横分け',0,4],['gray','白髪',7,-1],
  ['shaved','スキンヘッド',6,-1]
 ].map(Object.freeze))
 const styleId=o=>SLAppearance.styleId(o)
 const byHair=k=>hairs.find(x=>x[0]===k)
 const inFace=f=>f==null||SLFacePicking.ids.includes(f)
 const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 const valid=(x,o)=>plain(x)&&x.v===1&&Object.keys(x).every(k=>k==='v'||k==='face'||k==='hair'||parts.some(t=>t[0]===k))&&
  inFace(x.face)&&(x.hair==null||!!byHair(x.hair))&&parts.every(([k])=>x[k]==null||[-1,0,1].includes(x[k]))
 const memo=new WeakMap()
 function recipe(o){
  const x=o?.[KEY]
  if(!x||typeof o!=='object')return null
  const c=memo.get(o);if(c?.x===x)return c.r
  const r=valid(x,o)?x:null;memo.set(o,{x,r});return r
 }
 const face=o=>recipe(o)?.face||o?.ojiLook?.face||null
 const featured=o=>{const f=recipe(o)?.face;return f?SLFacePicking.resolve(f):null}
 const hair=o=>byHair(recipe(o)?.hair)
 function normalize(x,o){
  if(!valid(x,o))return null
  const r={v:1},baseBrush=styleId({ojiLook:o.ojiLook})
  if(x.face&&x.face!==o.ojiLook?.face)r.face=x.face
  const h=byHair(x.hair),original={...o};delete original[KEY]
  if(h&&(h[2]!==Portrait.baseStyle(original, r.face?SLFacePicking.resolve(r.face):null)||h[3]!==baseBrush))r.hair=h[0]
  for(const [k] of parts)if(x[k])r[k]=x[k]
  return r
 }
 function view(o,draft){
  const n=normalize(draft,o)
  if(!n)return null
  const a={...o}
  if(Object.keys(n).length>1)a[KEY]=n;else delete a[KEY]
  return a
 }
 const lookString=o=>JSON.stringify(normalize(recipe(o)||{v:1},o))
 function compatible(original,next){
  const a=original?.ojiLook?.accessories
  if(!a)return true
  for(const k of ['hat','beard','glasses']){
   const id=a[k]
   if(id&&OjiShopStore.compatible(original,id)&&!OjiShopStore.compatible(next,id))return false
  }
  return true
 }
 function change(raw,index,draft,actor=raw?.bag?.[index]){
  if(!plain(raw)||!Array.isArray(raw.bag)||raw.pending||!Number.isInteger(index)||!actor||raw.bag[index]!==actor)
   return {ok:false,why:'identity'}
  if(raw[OjiShopStore.NS]!==undefined&&!OjiShopStore.goodShop(raw[OjiShopStore.NS]))return {ok:false,why:'save'}
  if(own(actor,KEY)&&!recipe(actor))return {ok:false,why:'version'}
  const target=view(actor,draft)
  if(!target)return {ok:false,why:'option'}
  if(lookString(target)===lookString(actor))return {ok:false,why:'same'}
  if(!compatible(actor,target))return {ok:false,why:'fit'}
  if(!Number.isSafeInteger(raw.coins)||raw.coins<PRICE)return {ok:false,why:'coins'}
  return {ok:true,next:{...raw,coins:raw.coins-PRICE,bag:raw.bag.map((p,i)=>i===index?target:p)},target}
 }
 return Object.freeze({KEY,PRICE,PRICE_LABEL,parts,hairs,recipe,face,featured,hair,view,change,compatible,lookString})
})()

const OjiSurgery=(()=>{
 const S=OjiSurgeryStore,esc=s=>escapeFighter(s),pages=[['face','顔'],['hair','髪型'],['parts','パーツ']]
 let base=null,actor=null,idx=0,draft=null,preview=null,tab='face',quote=null,message='',angle=.22,paintKey='',warm=0,nextFrame=0
 const reasons={
  identity:'おじまたはセーブが更新されました。戻って選び直してください。',save:'対応していないセーブ形式です。変更していません。',
  version:'このおじの外見データを編集できません。',option:'その変更は選べません。',same:'まだ元の外見のままです。',
  fit:'装備中の帽子やひげと合いません。きせかえで外してからお試しください。',coins:S.PRICE_LABEL+'が必要です。試着だけなら無料です。'
 }
 const literal=x=>typeof x==='string'?"'"+x+"'":String(x)
 const btn=(label,act,args=[],attrs='')=>'<button type="button" '+attrs+' onclick="OjiSurgery.'+act+'('+args.map(literal).join(',')+')">'+label+'</button>'
 const ready=()=>mode==='oji-surgery'&&!!actor
 const current=()=>ready()&&base?.source===data&&base?.text===lastSave&&bag[idx]===actor
 function resetActor(i){
  idx=i;actor=bag[i];draft={...(S.recipe(actor)||{v:1})};preview=actor;quote=null;message='';angle=.22
 }
 function open(){
  if(mode!=='oji-shop'||noSave||data.pending||!bag.length)return false
  base={source:data,text:lastSave};tab='face';resetActor(bag[id]?id:0)
  show();return true
 }
 function show(focus,keepPicker=false){
  if(!actor)return
  const priorDeck=ui.querySelector?.('.ojiSurgeryDeck'),priorChoices=ui.querySelector?.('.ojiSurgeryChoices,.ojiSurgeryPartRows')
  const deckTop=priorDeck?.scrollTop||0,choiceClass=priorChoices?.className,choiceTop=priorChoices?.scrollTop||0
  const p=S.change(data,idx,draft,actor),can=!quote&&p.ok&&data===base?.source&&lastSave===base?.text
  const cash=scoutCoin(data.coins)
  const section=(k,name)=>btn(name,'tab',[k],'aria-current="'+(tab===k?'page':'false')+'" data-make-tab="'+k+'"')
  const choose=(name,k,value,selected)=>btn(esc(name),'choose',[k,value], 'aria-pressed="'+String(selected)+'" data-make-option="'+k+':'+String(value??'base')+'"')
  const sections='<nav class="ojiSurgeryTabs" aria-label="変更する箇所">'+pages.map(([k,n])=>section(k,n)).join('')+'</nav>'
  let options=''
  if(tab==='face'){
   const selected=S.face(preview),original=actor.ojiLook?.face??null
   options='<div class="ojiSurgeryChoices" aria-label="顔の種類">'+choose('加入時の顔','face',null,selected===original)+
    SLFacePicking.ids.map((key,i)=>choose(SLAppearance.names[i], 'face',key,key===selected)).join('')+'</div>'
  }else if(tab==='hair'){
   options='<div class="ojiSurgeryChoices" aria-label="髪型の種類">'+choose('加入時の髪型','hair',null,!S.recipe(preview)?.hair)+
    S.hairs.map(([id,n])=>choose(n,'hair',id,S.recipe(preview)?.hair===id)).join('')+'</div>'
  }else{
   options='<div class="ojiSurgeryPartRows" aria-label="顔のパーツ">'+S.parts.map(([k,name,...labels])=>
    '<div class="ojiSurgeryPart" role="group" aria-label="'+name+'"><b>'+name+'</b>'+labels.map((n,i)=>choose(n,k,i-1,(draft[k]??0)===i-1)).join('')+'</div>').join('')+'</div>'
  }
  const head=topbar('整形',btn('戻る','back',[],'class="ojiSurgeryBack"'))
  const selector='<label class="ojiSurgeryPick"><span>変更するおじ</span><select aria-label="変更するおじ" onchange="OjiSurgery.actor(this.value)" '+(quote?'disabled':'')+'>'+
   bag.map((o,i)=>'<option value="'+i+'"'+(i===idx?' selected':'')+'>'+esc(o.name)+'</option>').join('')+'</select></label>'
  const summary='<div class="ojiSurgeryPrice"><p><b>1人 '+S.PRICE_LABEL+'</b><small>プレビューは無料</small></p>'+cash+'</div>'
  const podium='<div class="ojiSurgeryStage"><div class="ojiSurgeryPortrait" role="img" aria-label="'+esc(actor.name)+'の整形後のプレビュー。左右になぞると回せます"></div>'+
   '<span class="ojiSurgeryDragHint" aria-hidden="true">↔ なぞって回す</span>'+
   '<div class="ojiSurgeryRotate" role="group" aria-label="顔を見る向き">'+btn('正面','turn',[0],'aria-pressed="'+(angle===0)+'"')+btn('斜め','turn',[1],'aria-pressed="'+(angle===.52||angle===.22)+'"')+
    btn('横','turn',[2],'aria-pressed="'+(angle===1.34)+'"')+'</div></div>'
  const note='<p class="ojiSurgeryNote" role="status">'+esc(message||(!p.ok&&p.why==='coins'?reasons.coins:'能力・衣装・戦闘用のおじは変わりません。'))+'</p>'
  const bottom=quote?
   '<div class="ojiSurgeryConfirm" role="group" aria-label="支払いの確認"><p><b>'+esc(actor.name)+'</b>の外見を変更し、<strong>'+S.PRICE_LABEL+'</strong>を使いますか？</p>'+
   btn('やめる','cancel',[],'id="ojiSurgeryCancel"')+btn('確定する','confirm',[],'id="ojiSurgeryConfirm" class="big"')+'</div>':
   '<div class="ojiSurgeryApply">'+btn('変更を戻す','reset')+btn('外見を変更する','ask',[],can?'class="big" id="ojiSurgeryAsk"':'class="big" id="ojiSurgeryAsk" disabled')+'</div>'
  paintKey='';warm=0;nextFrame=0
  const contents=podium+summary+sections+'<div class="ojiSurgeryPanel">'+options+'</div>'+note+bottom
  const target=keepPicker?ui.querySelector?.('.ojiSurgeryPickBody'):null
  if(target){target.innerHTML=contents;return}
  start('oji-surgery','<section class="ojiShopFlow ojiSurgeryFlow">'+head+
   '<section class="ojiShopDeck ojiSurgeryDeck" aria-label="整形">'+selector+'<div class="ojiSurgeryPickBody">'+contents+'</div></section></section>')
  const deck=ui.querySelector?.('.ojiSurgeryDeck'),scroller=ui.querySelector?.('.ojiSurgeryChoices,.ojiSurgeryPartRows')
  if(deck)deck.scrollTop=deckTop
  if(scroller&&scroller.className===choiceClass)scroller.scrollTop=choiceTop
  if(focus){const fixed=ui.querySelector?.(focus);fixed?.focus?.({preventScroll:true});if(focus==='#ojiSurgeryCancel'||focus==='#ojiSurgeryAsk')fixed?.scrollIntoView?.({block:'nearest'})}
 }
 function selectActor(value){
  if(!current()||quote||!/^\d+$/.test(String(value))||!bag[Number(value)]||Number(value)===idx)return
  resetActor(Number(value));show(null,true);OjiUIFeedback.cue('uiSelect')
 }
 function pickTab(k){if(!ready()||quote||!pages.some(x=>x[0]===k))return;tab=k;show('[data-make-tab="'+k+'"]')}
 function choose(k,x){
  if(!current()||quote||!['face','hair',...S.parts.map(x=>x[0])].includes(k))return
  if(k==='face'&&x!==null&&!SLFacePicking.ids.includes(x)||k==='hair'&&x!==null&&!S.hairs.some(t=>t[0]===x)||
     !['face','hair'].includes(k)&&![-1,0,1].includes(x))return
  const next={...draft,[k]:x},a=S.view(actor,next),at='[data-make-option="'+k+':'+String(x??'base')+'"]'
  if(!a)return
  if(!S.compatible(actor,a)){message=reasons.fit;show(at);OjiUIFeedback.cue('uiReject');return}
  draft=next;preview=a;message='';show(at);OjiUIFeedback.cue('uiSelect')
 }
 function reset(){if(!current()||quote)return;draft={...(S.recipe(actor)||{v:1})};preview=actor;message='';show()}
 function turn(k){
  if(!ready()||![0,1,2].includes(k))return
  angle=[0,.52,1.34][k];paintKey='';warm=0;nextFrame=0
  for(const [i,b] of Array.from(ui.querySelectorAll?.('.ojiSurgeryRotate button')||[]).entries())b.setAttribute('aria-pressed',String(i===k))
 }
 function ask(){
  if(!current()||quote)return
  const p=S.change(data,idx,draft,actor)
  if(!p.ok){message=reasons[p.why];show();OjiUIFeedback.cue('uiReject');return}
  quote={source:data,prior:lastSave,idx,actor,draft:{...draft}};message='';show('#ojiSurgeryCancel');OjiUIFeedback.cue('uiConfirm')
 }
 function cancel(){if(!ready()||!quote)return;quote=null;message='';show('#ojiSurgeryAsk');OjiUIFeedback.cue('uiDrawerClose')}
 function confirm(){
  if(!ready()||!quote)return
  const q=quote;quote=null
  if(!current()||q.source!==data||q.prior!==lastSave||q.idx!==idx||q.actor!==actor||data.pending||noSave){
   message=reasons.identity;show();OjiUIFeedback.cue('uiReject');return
  }
  const p=S.change(data,idx,q.draft,q.actor)
  if(!p.ok){message=reasons[p.why];show();OjiUIFeedback.cue('uiReject');return}
  if(!commit(p.next)){message='保存できなかったため、コインも外見も変更していません。';show();OjiUIFeedback.cue('uiReject');return}
  data=p.next;bag=data.bag
  for(const a of men)if(a.i===idx)a.o=p.target
  base={source:data,text:lastSave};resetActor(idx);message=S.PRICE_LABEL+'で外見を変更しました。';OjiUIFeedback.cue('uiSuccess');show()
 }
 function exitToHome(){if(!ready())return;quote=null;base=actor=draft=preview=null;OjiShop.clearFacility();home()}
 function back(){
  if(!ready())return
  if(quote){cancel();return}
  base=actor=draft=preview=null
  OjiUIFeedback.cue('uiBack');if(!OjiShop.resumeSurgery())home()
 }
 function draw(){
  const n=ui.querySelector?.('.ojiSurgeryPortrait'),box=cv.getBoundingClientRect?.()
  if(!ready()||!preview)return
  if(!n||!(box?.width>0&&box.height>0)){if(paintKey!=='n'){boardBackdrop();paintKey='n'}return}
  const b=n.getBoundingClientRect(),x=(b.left-box.left)*W/box.width,y=(b.top-box.top)*H/box.height,w=b.width*W/box.width,h=b.height*H/box.height
  if(w<30||h<40||y+h<0||y>H){if(paintKey!=='n'){boardBackdrop();paintKey='n'}return}
  const key=[x,y,w,h,angle].map(v=>Math.round(v*10)).join('/'),now=performance.now()
  if(key===paintKey&&warm>=5||key===paintKey&&now<nextFrame)return
  if(key!==paintKey){paintKey=key;warm=0}warm++;nextFrame=now+210
  boardBackdrop()
  const k=Math.min(w*1.00,h*.95,249)
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  const bg=c.createRadialGradient(x+w*.52,y+h*.47,w*.06,x+w*.51,y+h*.52,w*.61)
  bg.addColorStop(0,'#67757a');bg.addColorStop(1,'#182b39');rect(x,y,w,h,bg)
  ringScene.studio([[preview,x+w*.5,angle]],k,y+h*.14+k*2.43);c.restore()
 }
 // v97: the preview turns under the finger, like the wardrobe.
 let drag=null
 const stageOf=e=>e.target?.closest?.('.ojiSurgeryPortrait')
 document.addEventListener('pointerdown',e=>{if(ready()&&stageOf(e))drag={x:e.clientX,a:angle,id:e.pointerId}})
 document.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id||!ready())return
  const dx=e.clientX-drag.x
  if(Math.abs(dx)<4)return
  angle=Math.max(-1.5,Math.min(1.5,drag.a+dx*.011))
  for(const b of ui.querySelectorAll?.('.ojiSurgeryRotate button')||[])b.setAttribute('aria-pressed','false')
 })
 const dragEnd=e=>{if(drag&&e.pointerId===drag.id)drag=null}
 document.addEventListener('pointerup',dragEnd);document.addEventListener('pointercancel',dragEnd)
 document.addEventListener('keydown',e=>{if(ready()&&e.key==='Escape'){e.preventDefault?.();back()}})
 return Object.freeze({open,actor:selectActor,tab:pickTab,choose,reset,turn,ask,cancel,confirm,back,exitToHome,draw})
})()
