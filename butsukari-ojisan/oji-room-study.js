 

const OjiRoomStudy=(()=>{
 'use strict'
 const key='ojiRoomStudyV1', meal='ojiMealsV1'
 const MINUTE=60000, HOUR=60*MINUTE, HUNGRY=6*HOUR, MAX_TIME=8640000000000000
 const clock=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX_TIME
 const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
 const person=id=>typeof id==='string'&&/^p\.[a-z0-9]{1,10}$/.test(id)
 const known=(slot,id)=>SLkit.byId(id)?.kind===(slot==='u'?'ultra':'passive')&&SLCombat.supports(id)
 const canTeach=(slot,id)=>known(slot,id)&&!globalThis.OjiBalanceCopy?.ng?.(id)
 const validMeal=x=>x===undefined||!!(exact(x,['v','n','at'])&&x.v===1&&clock(x.at)&&Number.isSafeInteger(x.n)&&x.n>=0&&x.n<=1000000)
 function validOffer(q){
  return q===null||!!(exact(q,['room','from','to','slot','before','after'])&&[0,1,2].includes(q.room)&&
   person(q.from)&&person(q.to)&&q.from!==q.to&&['p','u'].includes(q.slot)&&q.before!==q.after&&
   (q.slot==='p'&&q.before===null||known(q.slot,q.before))&&canTeach(q.slot,q.after))
 }
 function valid(state){
  return state===undefined||!!(exact(state,['v','seen','next','offer'])&&state.v===1&&
   typeof state.seen==='boolean'&&clock(state.next)&&validOffer(state.offer))
 }
 const currentRoom=raw=>raw[OjiShopStore.NS]?.active??0
 const label=slot=>slot==='u'?'ウルト':'常時スキル'
 
 
 function kit(o){
  if(Object.hasOwn(o,'kit')){
   if(!SLkit.saved(o))return null
   return SLkit.activeKit(o.kit)
  }
  const p=specialtyOf(o),u=ultimateOf(o)
  return {v:1,u:SLCombat.meta('U',u)?.id,p:p?SLCombat.meta('P',p)?.id:null}
 }
 
 
 function chance(slot,o,k,decor){
  const meals=Math.min(1,(o[meal]?.n||0)/30),level=(OjiXP.data(o).level-1)/9
  if(slot==='u')return .0004+.0008*meals+.0006*decor+.0022*level
  return (.018+.018*meals+.012*decor+.006*level)*(k.p?1:1.2)
 }
 function roll(raw,residents,served){
  const room=OjiShopStore.current(raw)
  const decor=room&&!room.stock?Math.min(6,new Set(room.props.map(x=>x.id)).size)/6:0
  const members=residents.map(i=>({i,o:raw.bag[i],k:kit(raw.bag[i])})).filter(x=>x.k)
  if(members.length<2)return null
  
  const dice=globalThis.crypto.getRandomValues(new Uint32Array(3))
  let q=dice[0]/4294967296
  for(const slot of ['u','p']){
   let sum=0
   const choices=[]
   for(const target of members){
    if(!served.has(target.i))continue
    const teachers=members.filter(x=>x.i!==target.i&&x.k[slot]!==target.k[slot]&&canTeach(slot,x.k[slot]))
    if(!teachers.length)continue
    sum+=chance(slot,target.o,target.k,decor)
    choices.push({target,teachers,end:sum})
   }
   if(!choices.length)continue
   const rate=sum/choices.length
   if(q>=rate){q-=rate;continue}
   const pick=sum*dice[1]/4294967296
   const {target,teachers}=choices.find(x=>x.end>pick)||choices.at(-1)
   const source=teachers[Math.floor(teachers.length*dice[2]/4294967296)]
   return {slot,from:source.i,to:target.i,before:target.k[slot],after:source.k[slot]}
  }
  return null
 }
 
 
 function pair(raw,offer,active=true){
  if(!offer||!validOffer(offer))return null
  const here=currentRoom(raw)===offer.room
  if(active&&!here)return null
  const room=raw[OjiShopStore.NS]?.rooms?.[offer.room]
  const members=here?OjiShopStore.roomView(raw).indices:room?OjiShopStore.roomIndices(raw,raw.id,room):[]
  const find=id=>members.find(i=>raw.bag[i]?.shopPersonId===id)
  const from=find(offer.from),to=find(offer.to)
  if(from===undefined||to===undefined)return null
  const giver=raw.bag[from],pupil=raw.bag[to]
  if(kit(giver)?.[offer.slot]!==offer.after||kit(pupil)?.[offer.slot]!==offer.before)return null
  return {to,from,pupil,giver}
 }
 function stage(raw,diners,now){
  if(!diners.size||!valid(raw[key])||!clock(now))return raw
  const residents=OjiShopStore.roomView(raw).indices
  const served=new Set(residents.filter(i=>diners.has(i)&&validMeal(raw.bag[i][meal])))
  if(!served.size)return raw
  const state=raw[key]??{v:1,seen:false,next:0,offer:null}
  const people=raw.bag.slice()
  for(const i of served){
   const o=people[i],n=Math.min(1000000,(o[meal]?.n??0)+1)
   people[i]={...o,[meal]:{v:1,n,at:now}}
  }
  let changed={...raw,bag:people},offer=pair(raw,state.offer,false)?state.offer:null,next=state.next
  if(!offer&&residents.length>=2&&now>=next&&SLkit.enabled()){
   next=now+MINUTE
   const hit=roll(changed,residents,served)
   if(hit){
    
    
    if(!people[hit.from].shopPersonId||!people[hit.to].shopPersonId){
     const ready=OjiShopStore.prepare(changed)
     if(ready.ok)changed=ready.next
    }
    const pending={...hit,room:currentRoom(changed),from:changed.bag[hit.from].shopPersonId,to:changed.bag[hit.to].shopPersonId}
    if(pair(changed,pending)){offer=pending;next=now+HOUR}
   }
  }
  return {...changed,[key]:{...state,next,offer}}
 }
 function sync(){
  bag=data.bag
  for(const a of men)if(bag[a.i])a.o=bag[a.i]
  invalidate()
 }
 function enter(){
  invalidate()
  if(noSave||data.pending)return
  
  
  const at=Date.now()
  for(const a of men)if(!Object.hasOwn(a.o,meal))a.o[meal]={v:1,n:0,at}
 }
 function serve(f){
  if(noSave||data.pending||mode!=='home'||f!==food||f.studyCounted)return
  f.studyCounted=true
  const fed=stage(data,f.diners,Date.now())
  
  const out=OjiAchievements.record(fed,{feed:1})
  if(out.next===data||!commit(out.next))return
  data=out.next;sync();OjiAchievements.notice(out.unlocks);OjiDrawer.refreshBadge()
 }
 const glyph=type=>'<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" fill="currentColor">'+(type==='bulb'?
  '<path d="M7.7 13.5a8.3 8.3 0 1 1 15.3 4.4c-1.2 1.9-3.1 3.2-3.1 5.4H12c0-2.1-1.4-3.2-2.8-5.1a8.2 8.2 0 0 1-1.5-4.7ZM12 25h8v2h-8zm1.3 3.5h5.4a3 3 0 0 1-5.4 0Z"/><path d="M16 1v1.7M5 4.7l1.5 1.5M1.6 14h2.7m23.4 0h2.7M25.5 6.2 27 4.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>':
  '<path d="M19 3c6.1-.7 10.7 3.9 10 9.6-.7 5.5-6.6 8.9-11.5 9.6-2.2.3-3.7-.3-5.2-1.6L7.6 25a2.9 2.9 0 1 1-5.4 1.6A3 3 0 1 1 5.8 22l4.6-4.6c-1.2-1.6-1.4-3.5-.8-5.5C10.8 7.2 14.7 3.5 19 3Zm-6 9.2a1.1 1.1 0 0 0 2 1c1.2-2.4 2.6-3.8 5.4-4.6a1.2 1.2 0 0 0-.7-2.3C16.1 7.3 14.1 9.6 13 12.2Z" fill-rule="evenodd"/>')+'</svg>'
 const escape=s=>escapeFighter(s)
 function skillText(o,slot,id){
  if(!id)return {name:'なし',hint:'今は常時スキルを持っていません。'}
  const meta=SLkit.byId(id),v=slot==='u'?ultimates[meta.index]:specialties[meta.index]
  return {name:v.name,hint:slot==='u'?v.hint:SLCombat.passiveHint(o,v)}
 }
 function line(o,slot,id,after){
  const x=skillText(o,slot,id)
  return '<section class="ojiLearnLine'+(after?' is-new':'')+'"><small>'+(after?'教わる'+label(slot):'今の'+label(slot))+
   '</small><strong>'+escape(x.name)+'</strong><p>'+escape(x.hint)+'</p></section>'
 }
 const later='<button type="button" class="ojiLearnLater" data-study="later">あとで</button>'
 function show(offer,trigger){
  if(mode!=='home'||OjiChrome.paused()||OjiCare.active()||data[key]?.offer!==offer||food||roomInspect)return
  const current=pair(data,offer)
  if(!current)return
  const {pupil,giver}=current,first=!data[key].seen
  const title=first?'ひらめき！':label(offer.slot)+'を教わる'
  const html='<div class="ojiLearnBody">'+later+
   '<div class="ojiLearnSource"><span>'+glyph('bulb')+'</span><p><b>'+escape(pupil.name)+'</b>が、同じ部屋の<br><b>'+escape(giver.name)+'</b>から'+label(offer.slot)+'を教われます。</p></div>'+
   (first?'<p class="ojiLearnNote">黄色い電球が出たら、仲間の技を覚えるチャンス。今の技と比べて、覚えるかどうかを選べます。</p>'+
    '<p class="ojiLearnNote">教えたおじの技はそのまま。「あとで」を選ぶと、電球からまた開けます。</p>'+
    '<button type="button" class="ojiLearnYes" data-study="compare" autofocus>技を見比べる</button>':
    line(pupil,offer.slot,offer.before,false)+line(pupil,offer.slot,offer.after,true)+
    '<p class="ojiLearnExplain">'+(offer.before?'覚えると、今の'+label(offer.slot)+'と入れ替わります。':'空いている枠に常時スキルが付きます。')+
    '教えたおじの技は残ります。</p><div class="ojiLearnDecide"><button type="button" data-study="pass">見送る</button>'+
    '<button type="button" data-study="accept" class="ojiLearnYes">覚える</button></div>')+
   '<p class="ojiLearnError" role="alert"></p></div>'
  if(!OjiChrome.lesson(title,html,trigger))return
  const box=ui.querySelector('.ojiLearnBody'),error=box.querySelector('.ojiLearnError')
  function warn(){
   error.textContent='保存できませんでした。再読み込みしてから、もう一度お試しください。'
   for(const b of box.querySelectorAll('[data-study]:not([data-study=later])'))b.disabled=true
  }
  box.querySelector('[data-study=later]').onclick=()=>OjiChrome.close()
  if(first){
   const next={...data,[key]:{...data[key],seen:true}}
   if(!commit(next,true)){warn();return}
   data=next
   box.querySelector('[data-study=compare]').onclick=()=>{
    if(!box.isConnected)return
    OjiChrome.close(false);show(offer,trigger)
   }
  }else{
   function decide(learn){
    if(!box.isConnected||data[key]?.offer!==offer)return
    const live=pair(data,offer)
    if(!live){warn();return}
    const next={...data,[key]:{...data[key],offer:null,next:Date.now()+HOUR}}
    if(learn){
     const o=live.pupil,k=o.kit??kit(o)
     next.bag=data.bag.slice()
     next.bag[live.to]={...o,kit:{...k,[offer.slot]:offer.after}}
     if(!SLkit.saved(next.bag[live.to])){warn();return}
    }
    if(!commit(next,true)){warn();return}
    data=next;OjiChrome.close(false);sync()
    OjiUIFeedback.cue(learn?'uiConfirm':'uiDrawerClose')
    toast(learn?escape(live.pupil.name)+' が「'+escape(skillText(live.pupil,offer.slot,offer.after).name)+'」を覚えました':'今回は見送りました')
   }
   box.querySelector('[data-study=pass]').onclick=()=>decide(false)
   box.querySelector('[data-study=accept]').onclick=()=>decide(true)
  }
  OjiUIFeedback.cue('uiDrawerOpen')
 }
 
 
 const marks=new Map()
 let refresh=0,box=null,lastList=null,lastOffer=null
 function invalidate(){
  for(const m of marks.values())m.node.remove()
  marks.clear();refresh=0;box=null;lastList=null
 }
 function make(a,kind,offer){
  const node=document.createElement('button')
  node.type='button';node.className='ojiThought';node.dataset.thought=kind
  node.setAttribute('aria-label',a.o.name+(kind==='bulb'?'のひらめき。'+label(offer.slot)+'を見比べる':'はおなかがすいています。おじを拡大'))
  if(kind==='bulb')node.setAttribute('aria-haspopup','dialog')
  node.innerHTML='<span>'+glyph(kind)+'</span>'
  const mark={node,kind,x:0,y:0,pressed:false}
  let down
  
  
  node.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return
   down=[e.clientX,e.clientY];mark.pressed=true
   node.setPointerCapture?.(e.pointerId)
  }
  node.onlostpointercapture=node.onpointerup=e=>{if(e.isPrimary)mark.pressed=false}
  node.onpointercancel=()=>{down=null;mark.pressed=false}
  node.onclick=e=>{
   if(mode!=='home'||!node.isConnected||OjiChrome.paused()||OjiCare.active()||food||!men.includes(a))return
   if(e.detail&&(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>12))return
   down=null
   if(kind==='bulb')show(offer,node)
   else roomTapTarget(a)
  }
  ui.appendChild(node)
  return mark
 }
 function refreshMarks(people,offer){
  const now=Date.now(),lesson=pair(data,offer)
  const chosen=new Map()
  if(lesson){
   const pupil=people.find(a=>a.i===lesson.to)
   if(pupil)chosen.set(pupil,'bulb')
  }
  
  
  const hungry=people.filter(a=>!chosen.has(a)&&!TankWorld.isInactive(a)&&a.o[meal]&&validMeal(a.o[meal])&&now-a.o[meal].at>=HUNGRY)
  const turn=hungry.length+chosen.size>2?Math.floor(t/9):0
  for(let i=0;i<hungry.length&&chosen.size<2;i++){
   chosen.set(hungry[(turn+i)%hungry.length],'food')
  }
  for(const [a,m] of marks)if(chosen.get(a)!==m.kind||!m.node.isConnected||lastOffer!==offer){m.node.remove();marks.delete(a)}
  for(const [a,kind] of chosen)if(!marks.has(a))marks.set(a,make(a,kind,offer))
  lastOffer=offer;lastList=people
 }
 function signals(people,hidden){
  if(hidden||noSave||OjiCare.active()||menuMeal||press?.held){
   if(marks.size)invalidate()
   return null
  }
  const now=performance.now(),offer=data[key]?.offer
  if(lastList!==people||offer!==lastOffer||now>=refresh){
   if(ui.querySelector('.ojiTour,.ojiRoomNote')){
    if(marks.size)invalidate()
    lastList=people;lastOffer=offer;refresh=now+250
    return null
   }
   refresh=now+1000;refreshMarks(people,offer)
  }
  return marks.size?marks:null
 }
 function place(){
  if(!box){
   const frame=ui.getBoundingClientRect(),z=OjiDesk.scale()||1
   const top=ui.querySelector('.caseTop')?.getBoundingClientRect().bottom??frame.top
   const bottom=ui.querySelector('.roomMenuGrid')?.getBoundingClientRect().top??frame.bottom
   box={w:frame.width/z,h:frame.height/z,top:(top-frame.top)/z+23,bottom:(bottom-frame.top)/z-23}
   
   
   if(box.bottom<box.top){
    const wallet=ui.querySelector('[data-oji-home-wallet]')?.getBoundingClientRect()
    const feed=ui.querySelector('[data-oji-room-entry=feed]')?.getBoundingClientRect()
    if(wallet&&feed){
     box.right=(wallet.left-frame.left)/z-23
     box.bottom=(feed.top-frame.top)/z-23
    }
   }
  }
  const {w,h,top,bottom,right=w-23}=box
  let prev
  const narrow=box.right!==undefined&&right>=68
  const ordered=[...marks.values()].sort((a,b)=>narrow?a.x-b.x:Number(b.kind==='bulb')-Number(a.kind==='bulb'))
  for(const m of ordered){
   if(m.pressed){prev={x:m.tx+22,y:m.ty+22};continue}
   const px=m.x*w/W,py=m.y*h/H
   let x=clamp(px,23,right),y=Math.max(top,py-24-(m.entrant?11:0))
   if(narrow){
    y=Math.max(top,Math.min(bottom,y))
    if(ordered.length>1)x=prev?Math.max(x,prev.x+45):Math.min(x,right-45)
   }else if(prev&&Math.abs(prev.x-x)<44&&Math.abs(prev.y-y)<44){
    const left=prev.x-45,next=prev.x+45
    x=x>=prev.x&&next<=right||left<23?next:left
   }
   const hide=m.busy||!Number.isFinite(x+y)||px<3||px>w-3||x<22||x>right||y>bottom||y>py-6
   if(m.node.hidden!==hide)m.node.hidden=hide
   if(hide)continue
   const tx=Math.round(x-22),ty=Math.round(y-22)
   if(tx!==m.tx||ty!==m.ty){
    m.node.style.transform='translate3d('+tx+'px,'+ty+'px,0)'
    m.tx=tx;m.ty=ty
   }
   prev={x,y}
  }
 }
 globalThis.addEventListener?.('resize',()=>{box=null})
 globalThis.visualViewport?.addEventListener('resize',()=>{box=null})
 return Object.freeze({key,meal,valid,validMeal,enter,serve,signals,place,invalidate})
})()
