/* Combat skills are runtime-only. The saved card assignment is decoded in
   the catalog bridge; no battle timers or charges are written to a save. */
const SLCombat=(()=>{
 const OLD_U=6,OLD_P=2,MAX_U=15,MAX_P=30
 const fmt=(k,n)=>k+String(n).padStart(2,'0')
 const kitAPI=()=>typeof SLkit!=='undefined'&&SLkit?.byId?SLkit:null
 function meta(k,i){return kitAPI()?.byId(fmt(k,k==='U'?i+1:i))??null}
 function saved(o,k){
  const kit=kitAPI()?.saved?.(o)
  return kit?(k==='U'?kit.ultKind:kit.passiveKind):null
 }
 function metadata(k,previous){
  const cap=k==='U'?MAX_U-1:MAX_P, list=previous.slice()
  for(let i=previous.length;i<=cap;i++){
   const n=meta(k,i)
   if(n)list[i]={...n,name:String(n.name||fmt(k,k==='U'?i+1:i)),hint:String(n.hint||n.desc||n.description||''),details:String(n.effect||n.hint||''),color:n.color||'#cee9ff',life:Number(n.life??n.span??1.15)}
  }
  return list
 }
 const artAPI=()=>typeof SLAbilityArt!=='undefined'?SLAbilityArt:globalThis.SLAbilityArt
 function icon(k,i){
  const art=artAPI()
  if(!art?.icon)return null
  const key=fmt(k,k==='U'?i+1:i)
  return art.icon(key)??null
 }
 let actors=new WeakMap()
 function reset(){actors=new WeakMap();globalThis.SLCombatFx?.clear?.()}
 function state(a){
  let d=actors.get(a)
  if(!d){
   d={buff:Object.create(null),cool:Object.create(null),used:Object.create(null),
    tracks:Object.create(null),lastHit:-50,lastGuard:-50,lastDodge:-50,actSeq:0,start:t}
   actors.set(a,d)
  }
  return d
 }
 function inherit(a,prior){
  const old=actors.get(prior)
  if(old){const d=state(a);d.used={...old.used};d.cool={...old.cool};d.start=old.start}
  return a
 }
 function fresh(a){return a.ultKind>=OLD_U||a.specialty>OLD_P}
 const is=role=>mode==='fight'&&!tutorialPause&&!clash&&!stopForClashImpact()&&role&&Number.isFinite(t)
 function other(a){return a===P?E:P}
 function publish(a,k,i,phase='trigger',span=.46,aim=null){
  const m=meta(k,i)
  if(!m||!is(a))return
  const id=fmt(k,k==='U'?i+1:i),b=other(a),f=b?Math.hypot(b.x-a.x,b.z-a.z)||1:1
  globalThis.SLCombatFx?.cue?.({id,kind:k==='U'?'ultra':'passive',side:a===P?'you':'enemy',
   t,x:phase==='finish'&&b?(a.x+b.x)*.5:a.x,z:phase==='finish'&&b?(a.z+b.z)*.5:a.z,
   dx:aim?.dx??(b?(b.x-a.x)/f:0),dz:aim?.dz??(b?(b.z-a.z)/f:1),span,color:m.color,phase,legacy:!!m.legacy,silent:!!m.legacy})
 }
 function mark(a,key,span,value=1){
  const d=state(a),end=t+span
  if(!Number.isFinite(end)||span<=0)return
  d.buff[key]={end,value}
 }
 function modifier(a,key,otherwise=1){
  const f=actors.get(a)?.buff[key]
  return f&&f.end>t?f.value:otherwise
 }
 function alive(a){return a&&!a.down&&!(a.broken>0)}
 function boost(a,amount){if(alive(a)&&Number.isFinite(amount))a.bal=clamp(a.bal+amount,1,100)}
 function lower(a,amount){if(alive(a)&&Number.isFinite(amount))spendBodyBalance(a,amount)}
 function proc(a,i,key,cool=0,once=false,span=.45){
  if(!is(a)||a.specialty!==i||!alive(a))return false
  const d=state(a)
  if(d.cool[key]>t||once&&d.used[key])return false
  d.cool[key]=t+cool
  if(once)d.used[key]=true
  publish(a,'P',i,'trigger',span)
  return true
 }
 function edge(a){return Math.hypot(a.x,a.z)/RING}
 function dist(a,b){return Math.hypot(b.x-a.x,b.z-a.z)}
 function bounds(a,b){
  const p=actors.get(a)?.tracks.light
  if(!p||!Number.isFinite(p.ready)||t-p.ready>.75||a.stagger>0||hypot(a.vx,a.vz)>3)return null
  const dx=p.x-a.x,dz=p.z-a.z,d=hypot(dx,dz)
  if(d<.030)return null
  const length=min(.42,d),x=dx/d*length,z=dz/d*length
  if(hypot(a.x+x,a.z+z)>=RING-.18)return null
  // Test the whole swept step so the opponent can cover it by taking space.
  for(const q of [.33,.66,1])if(hypot(a.x+x*q-b.x,a.z+z*q-b.z)<1.10)return null
  return {x,z}
 }
 function allowed(a,b){
  if(a.ultKind<OLD_U)return true
  if(!meta('U',a.ultKind)||!b)return false
  if(a.ultKind===9)return a.bal>=15&&a.bal<=35
  if(a.ultKind===10)return !!bounds(a,b)
  return true
 }
 function hint(a){
  if(a.ultKind===9)return '体幹15〜35%で発動。'
  if(a.ultKind===10)return '軽い被弾から立て直した直後に発動。'
  return ''
 }
 function cast(a,b,kind){
  if(!is(a)||!allowed(a,b))return false
  const d=state(a),s=d.tracks,life=meta('U',kind)?.life??1.15
  a.ult=0;a.closedUntil=t+.84;a.ultLeft=life;a.ultFx=t;a.ultStep=0;a.ultIsAttack=false
  s.castKind=kind;s.castEnd=t+life;s.castAt=t;s.castSpent=false
  if(kind===10){
   const step=bounds(a,b)
   if(step){a.vx=step.x/.14;a.vz=step.z/.14;a.dash=.14;a.wait=.23;a.slow=true;a.attack=false;a.guard=false;a.f=-1;a.side=0}
   s.castSpent=true;delete s.light
  }
  if(kind===8||kind===13)s.guardWindowEnd=t+.95
  if(kind===6&&a.bal<=4)s.castSpent=true
  publish(a,'U',kind,'cast',clamp(life,.55,1.2))
  return true
 }
 function useArmed(a,kind){
  const s=actors.get(a)?.tracks
  return !!(s?.castKind===kind&&!s.castSpent&&s.castEnd>=t)
 }
 function consume(a,kind){if(useArmed(a,kind)){state(a).tracks.castSpent=true;return true}return false}
 function earlyBack(a,b){
  const d=actors.get(a),shot=d?.shot,s=d?.tracks
  if(!a.wind||a.stun>0||a.dash>0||!shot?.plain||shot.chargeMs>0||t-shot.start>.18||
    a.bal<4||!useArmed(a,6))return false
  if(!consume(a,6))return false
  d.shot=null
  const dx=b.x-a.x,dz=b.z-a.z,g=hypot(dx,dz)||1
  let speed=2.95
  if(hypot(a.x-dx/g*speed*.15,a.z-dz/g*speed*.15)>RING-.12)speed=.83
  a.vx=-dx/g*speed;a.vz=-dz/g*speed;a.dash=.15;a.wind=0;a.wait=.22;a.load=0
  a.f=-1;a.side=0;a.guard=false;a.charge=0;a.attack=false;a.slow=true;a.repeats=0;a.rageSwing=false
  lower(a,3);publish(a,'U',6,'trigger',.40)
  return true
 }
 function control(a,b,{side=0,f=0,slow=false,dodge=false,fromUltra=false,charge=0,chargeMs=0,lean=0}={}){
  if(!a||!b||!fresh(a)&&!actors.has(a))return 0
  const d=state(a),s=d.tracks
  if(f<=0||slow||dodge){
   d.walkDash=!dodge&&!!(slow||side)
   if(d.walkDash){const gait=walk(a,b,side,f);d.gait=gait.speed*gait.forward*gait.sideActive*sideAccel(a);if(slow&&f>.34&&abs(side)<.32){s.stepUntil=t+.36;s.lastForward=t+.304}else{s.stepUntil=0}}
   return 0
  }
  d.walkDash=false
  // Only accepted attacks reach this point. Manual charging is classified
  // before the original code assigns the visible strength of its shoulder.
  const plain=!fromUltra&&!a.ultIsAttack&&charge<=0
  const shot=d.shot={plain,charged:charge>0,chargeMs,start:t,launch:0,range:Infinity,u:-1,dx:0,dz:0}
  let time=0
  if(!plain)return time
  if(useArmed(a,7)&&consume(a,7)){shot.u=7;time+=.12;publish(a,'U',7,'trigger',.47)}
  else if(useArmed(a,8)&&s.returnUntil>t&&consume(a,8)){shot.u=8;publish(a,'U',8,'trigger',.36)}
  else if(useArmed(a,9)&&consume(a,9)){shot.u=9;time+=.06;publish(a,'U',9,'trigger',.41)}
  else if(useArmed(a,11)&&consume(a,11)){shot.u=11;time-=.05;publish(a,'U',11,'trigger',.41)}
  else if(useArmed(a,12)&&abs(lean)>=.22&&consume(a,12)){
   shot.u=12
   const a0=Math.atan2(b.z-a.z,b.x-a.x)+Math.sign(lean)*.2443460953
   shot.dx=cos(a0);shot.dz=sin(a0);publish(a,'U',12,'trigger',.43,shot)
  }else if(useArmed(a,14)&&consume(a,14))shot.u=14
  const timedUltra=shot.u===7||shot.u===9||shot.u===11
  if(!timedUltra&&a.specialty===3&&age<=5&&a.bal>0&&proc(a,3,'rush',0,true))time-=.035
  if(a.specialty===4&&s.forwardAt!=null&&t-s.forwardAt>=.50&&t-(s.lastForward??-50)<.14){
   shot.drive=1.07;s.forwardAt=null
   publish(a,'P',4,'trigger',.26)
  }
  if(!timedUltra&&a.specialty===27&&s.closeSince!=null&&t-s.closeSince>=.7&&proc(a,27,'talk')){
   time+=.09;s.closeSince=null
  }
  // Do not let unrelated small timing perks create an unreadable snap.
  return clamp(time,-.085,.205)
 }
 function wind(time){return time>0?max(.23,time):time}
 function charge(a,value,ms){
  return a.specialty===6&&ms>=550&&ms<=850&&proc(a,6,'sleeve')?min(1,value+.06):value
 }
 function launch(a,b,g,drive,fallbackX,fallbackZ){
  const s=actors.get(a)?.shot
  if(!s||!s.plain)return {drive,x:fallbackX,z:fallbackZ}
  s.launch=t;s.range=g
  if(s.u===11)mark(a,'plainWalk',.85,.90)
  if(s.u===14){
   s.measure=g>=2.4&&g<=3
   if(s.measure)publish(a,'U',14,'trigger',.38)
  }
  // Cap extra length at 0.18 even if a fast character or anger shares a step.
  const extra=s.drive?min(drive*.07,.18/.404):0
  return {drive:drive+extra,x:s.u===12?s.dx:fallbackX,z:s.u===12?s.dz:fallbackZ}
 }
 function walk(a,b,side,f){
  if(!a||!b||!fresh(a)&&!actors.has(a))return {speed:1,sideActive:1,forward:1,tempo:1}
  const d=state(a),s=d.tracks,h=abs(side)>=.22?Math.sign(side):0,going=f>.34&&abs(side)<.32,back=f<-.24&&abs(side)<.40
  const previous=s.walkSide||0,edgeRatio=edge(a),g=dist(a,b)
  if(going){
   if(t-(s.lastForward??-50)>.16&&!(s.forwardAt!=null&&s.stepUntil>=t))s.forwardAt=t
   s.lastForward=t
  }else if(t-(s.lastForward??-50)>.16&&!(s.stepUntil>=t))s.forwardAt=null
  if(h){
   if(t-(s.lastSideWalk??-50)>.18){s.sideAt=t;s.walkSide=h}
   if(previous&&previous!==h&&s.walkSide!==h&&t-(s.sideAt??t)>=.25&&a.specialty===15&&proc(a,15,'small-step',1.4))mark(a,'sideAcceleration',.16,1.08)
   if((!previous||previous!==h)&&g<=2&&a.specialty===16&&proc(a,16,'crowd',2.2))mark(a,'sideAcceleration',.18,1.08)
   const vx=-(b.z-a.z)*h,vz=(b.x-a.x)*h
   if(edgeRatio>=.71&&a.x*vx+a.z*vz<=.01&&a.specialty===19&&proc(a,19,'edge',3))mark(a,'sideAcceleration',.25,1.06)
   if(s.walkSide!==h){s.sideAt=t;s.walkSide=h}
   s.lastSideWalk=t
  }else if(t-(s.lastSideWalk??-50)>.08){s.walkSide=0;s.sideAt=t}
  if(back){
   if(a.specialty===13&&s.recovered&&proc(a,13,'first-reset',0,true)){s.recovered=false;mark(a,'startOnly',.20,1.10)}
   if(edgeRatio<.61&&g>=2.3&&a.specialty===17&&proc(a,17,'early-home',2.8))mark(a,'startOnly',.22,1.07)
  }
  if(going&&a.specialty===25&&s.angerBlocked>t&&proc(a,25,'back-talk',4)){
   s.angerBlocked=0;mark(a,'startOnly',.18,1.07)
  }
  const shoe=typeof a.o?.seed==='number'?(a.o.seed%2?1:-1):-1
  return {speed:modifier(a,'plainWalk',1),sideActive:h&&a.specialty===20?(h===shoe?1.05:.96):1,
   forward:modifier(a,'startOnly',1),tempo:1}
 }
 function passiveHint(o,m,full=false){
  const txt=(full?m?.details:m?.hint)||m?.hint||''
  return m?.id==='P20'?txt+' 得意な方向：'+(typeof o?.seed==='number'&&o.seed%2?'右':'左')+'。':txt
 }
 function markLean(a,side){
  if(a?.ultKind===12&&side){const s=state(a).tracks;s.inputLean=Math.sign(side);s.inputAt=t}
 }
 function lean(a,analog){
  if(Number.isFinite(analog)&&abs(analog)>=.22)return analog
  const s=actors.get(a)?.tracks
  if(t-(s?.inputAt??-50)<.42)return s.inputLean
  return a===E&&a?.ultKind===12?(a.lastSide||1):0
 }
 function walkDash(a){
  const d=actors.get(a)
  if(!d?.walkDash)return 1
  d.walkDash=false;return d.gait??1
 }
 function sideAccel(a){return clamp(modifier(a,'sideAcceleration'),1,1.08)}
 function dodgeCost(a,base){
  const d=actors.get(a)
  return a.specialty===14&&d?.tracks.tieEscape>t&&!(d.cool.tie>t)?base-1:base
 }
 function enteredDodge(a,base,cost){
  if(!a||!fresh(a))return
  const d=state(a);d.lastDodge=t
  if(cost<base&&proc(a,14,'tie',4))d.tracks.tieEscape=0
 }
 function just(a,b){
  if(!a)return
  if(a.specialty===2)publish(a,'P',2,'finish')
  if(!fresh(a)&&!actors.has(a))return
  const d=state(a)
  if(t-d.lastDodge>1)return
  if(a.specialty===18&&proc(a,18,'evade-refund',3))boost(a,1)
  if(a.specialty===29&&a.ultLeft<=0&&a.closedUntil<=t&&proc(a,29,'first-perfect',0,true))ultraGain(a,4)
 }
 function miss(a,b,amount,evaded){
  const d=actors.get(a),s=d?.tracks,shot=d?.shot
  if(!s)return amount
  if(shot?.drive)amount+=2
  if(a.specialty===23&&shot?.charged&&shot.chargeMs>=850&&t>=(d.cool.extra??-1)&&(s.extraCount??0)<2){
   s.extra=t+.56
  }
  if(a.specialty===26&&shot?.plain&&a.rageSwing&&evaded&&t-(actors.get(b)?.lastDodge??-50)<1.3&&
   s.rageMissMark!==a.rageFx&&(s.rageMistakes??0)<2&&proc(a,26,'calm-slip')){
   s.rageMissMark=a.rageFx;s.rageMistakes=(s.rageMistakes||0)+1;amount=max(0,amount-2)
  }
  d.shot=null
  return amount
 }
 function earlyWalk(a,f,slow){
  const d=actors.get(a)
  if(a.specialty!==23||!slow||f>=0||!d||!(d.tracks.extra>t)||(d.cool.extra??-1)>t||
     (d.tracks.extraCount??0)>=2||!(a.wait>0&&a.wait<=.05)||a.wind>0||a.dash>0||a.stun>0||a.guard||a.attack||!alive(a))return
  if(proc(a,23,'extra',4)){
   d.tracks.extraCount=(d.tracks.extraCount||0)+1;d.tracks.extra=0;a.wait=0;a.bal=max(min(4,a.bal),a.bal-2)
  }
 }
 function recovered(a){
  if(a.specialty===13){const d=state(a);if(!d.used['first-reset'])d.tracks.recovered=true}
 }
 function natural(a,value){
  if(!fresh(a)&&!actors.has(a))return value
  const d=state(a),s=d.tracks
  if(s.grudgeUntil)s.grudgeUntil=0
  const started=t-(s.naturalAt??-50)>.15
  s.naturalAt=t
  if(started&&a.bal<45&&a.specialty===21&&proc(a,21,'quiet-breath',4)){
   s.breathUntil=t+1;s.breathExtra=2
  }
  if(started&&a.bal<=20&&a.specialty===22&&proc(a,22,'coffee',0,true))boost(a,4)
  if(s.breathUntil>t&&s.breathExtra>0){
   const more=min(s.breathExtra,value*.08);s.breathExtra-=more;value+=more
  }
  return value
 }
 function guardSpend(a,value,dt){
  if(a.specialty===10&&t-(state(a).tracks.stillGuard??t)>=1)value+=.6*dt
  if(a.specialty===30&&modifier(a,'coinBrace',0)!==0)value=max(0,value-1.0*dt)
  return value
 }
 function tick(a,b){
  if(!a||!b||!fresh(a)&&!actors.has(a))return
  const d=state(a),s=d.tracks
  if(a.guard&&alive(a)){
   if(!s.guard){
    s.guard=true;s.guardAt=t;s.seatedOnce=false
    const g=dist(a,b)||1;s.guardX=(b.x-a.x)/g;s.guardZ=(b.z-a.z)/g
    if(a.specialty===30&&proc(a,30,'coin-defend',3))mark(a,'coinBrace',.8,1)
   }
   if(hypot(a.vx,a.vz)<.37){if(s.stillGuard==null)s.stillGuard=t}
   else s.stillGuard=null
  }else{
   s.guard=false;s.stillGuard=null
   if(d.buff.coinBrace)delete d.buff.coinBrace
  }
  if(s.light&&s.light.ready==null&&a.stun<=0&&a.stagger<=0&&hypot(a.vx,a.vz)<=3)s.light.ready=t
  if(s.light&&t-s.light.at>2.4)delete s.light
  if(a.specialty===27){
   if(dist(a,b)<=1.8&&!(a.wind>0||b.wind>0||a.attack||b.attack)){
    if(s.closeSince==null)s.closeSince=t
   }else if(!a.wind)s.closeSince=null
  }
  if(a.down||a.broken>0){s.grudgeUntil=0;d.shot=null;s.extra=0}
  if(s.familyAt>0&&t>=s.familyAt){
   s.familyAt=0
   if(alive(a)&&a.rageTime<=0&&!a.rageLatched){a.rageTime=1;a.rageLatched=true;a.rageFx=t}
  }
 }
 function framePlan(a,b,self,otherStrike){
  const A=actors.get(a),B=actors.get(b),ashot=A?.shot,bshot=B?.shot
  const ownPlain=!!(ashot?.plain&&self.strike),theirPlain=otherStrike.strike&&(bshot?bshot.plain:!b.ultIsAttack&&!(b.manualChargePower>0))
  const out={force:1,resist:1,guardDelay:0,earlyStun:0,grudge:false,damage:1,plus:Infinity}
  if(!self.strike&&!otherStrike.strike)return out
  if(ownPlain&&theirPlain&&self.n>2.5&&otherStrike.n>2.5&&a.specialty===7&&proc(a,7,'same-hit',3))out.force=1.05
  if(ownPlain&&otherStrike.guard&&ashot.u===7){
   out.force=1.10;publish(a,'U',7,'finish',.41)
  }
  if(otherStrike.strike&&self.guard&&A){
   const u=A.tracks
   const dx=b.x-a.x,dz=b.z-a.z,g=hypot(dx,dz)||1
   const face=u.guardX==null||u.guardX*dx/g+u.guardZ*dz/g>=.77
   const ownGuard=a===P?!!(keyGuard||actionPress?.held):true
   if(useArmed(a,13)&&t<=u.guardWindowEnd&&ownGuard&&face&&consume(a,13)){
    out.resist=.88;out.guardDelay=.18;publish(a,'U',13,'finish',.44)
   }
   if(useArmed(a,8)&&t<=u.guardWindowEnd&&ownGuard&&!(u.returnUntil>t)){
    u.guardWindowEnd=0;u.returnUntil=t+1.15;u.castEnd=max(u.castEnd,u.returnUntil);a.ultLeft=max(a.ultLeft,1.15)
    publish(a,'U',8,'trigger',.55)
   }
   if(a.specialty===10&&theirPlain&&u.stillGuard!=null&&t-u.stillGuard>=1&&!u.seatedOnce){
    u.seatedOnce=true;out.resist=min(out.resist,.95);publish(a,'P',10,'finish',.34)
   }
   if(a.specialty===11&&!b.ultIsAttack){
    const styled=bshot?.charged||b.manualChargePower>0?'charged':'plain'
    if(u.loopType===styled&&t-(u.loopAt??-50)<=4){
     out.resist=min(out.resist,.94);u.loopAt=-50;u.loopType='';publish(a,'P',11,'finish',.33)
    }else{u.loopType=styled;u.loopAt=t}
   }
   if(a.specialty===14&&(bshot?.charged||b.manualChargePower>0))u.tieEscape=t+.9
  }
  if(theirPlain&&!self.guard&&bshot&&!otherStrike.raging){
   if(bshot.u===8){out.damage=1.08;out.plus=3;publish(b,'U',8,'finish',.42)}
   else if(bshot.u===9){out.damage=1.10;out.plus=3;publish(b,'U',9,'finish',.48)}
   else if(bshot.u===14&&bshot.measure){out.damage=1.10;publish(b,'U',14,'finish',.44)}
   if(out.damage===1){
    if(b.specialty===5){
     if(bshot.range<1.8){out.damage=1.06;publish(b,'P',5,'finish',.31)}
     else if(bshot.range>=2.4)out.damage=.95
    }
    if(b.specialty===8&&B.tracks.grudgeUntil>t){
     out.damage=max(out.damage,1.06);out.plus=2;B.tracks.grudgeUntil=0;publish(b,'P',8,'finish',.32)
    }
    if(b.specialty===28&&clock>=5&&clock<=10&&b.bal<=a.bal-5&&proc(b,28,'time-left',0,true)){
     out.damage=max(out.damage,1.05);out.plus=min(out.plus,1.5)
    }
   }
  }
  return out
 }
 function contactValues(a,b,self,otherStrike,plan,wound,diff){
  let value=wound
  if(plan.damage>1)value=min(wound*plan.damage,wound+plan.plus)
  else if(plan.damage<1)value=wound*plan.damage
  if(!alive(a)||!otherStrike.strike||self.guard||value<=0)return value
  const shot=actors.get(b)?.shot,light=otherStrike.n<9.6&&value<=23&&!(b.manualChargePower>0)&&!b.ultIsAttack&&shot?.u!==9&&shot?.u!==14
  plan.light=light
  if(light&&a.specialty===9&&a.o.kg-b.o.kg>=12&&proc(a,9,'presence',3))plan.resist=min(plan.resist,.94)
  if(light&&a.specialty===12&&a.bal<35&&proc(a,12,'numb',4))plan.earlyStun=.035
  if(diff>1&&a.specialty===8)plan.grudge=true
  return value
 }
 function afterContact(a,b,self,otherStrike,plan,{taken,before,x,z,vx,vz}={}){
  if(!a||!b)return
  if(!fresh(a)&&!actors.has(a))return
  const d=state(a),s=d.tracks
  if(otherStrike.strike&&taken>0){
   d.lastHit=t
   if(plan.light&&a.ultKind===10&&alive(a))s.light={x,z,at:t,ready:null}
   if(plan.grudge&&alive(a)){
    if(t-(s.grudgeAt??-50)<=5){s.grudgeAt=-50;s.grudgeUntil=t+4}
    else s.grudgeAt=t
   }
   if(a.specialty===24&&before>30&&a.bal<=30&&!s.familyFirst){
    s.familyFirst=true
    if(alive(a)&&!rageActive(a)&&proc(a,24,'family',0,true,.56))s.familyAt=t+.16
   }
  }
  if(self.strike&&otherStrike.guard&&self.raging&&a.specialty===25)s.angerBlocked=t+.75
  if(self.strike&&d.shot)d.shot=null
 }
 function aiCan(a,b,warning,space){
  if(!allowed(a,b))return false
  const kind=a.ultKind,d=dist(a,b)
  if(kind===6)return warning&&d<3.1
  if(kind===7)return d>1.6&&d<3.5
  if(kind===8||kind===13)return warning&&d<3.35
  if(kind===9)return d<3.4&&a.bal>=15&&a.bal<=35
  if(kind===10)return !!bounds(a,b)
  if(kind===11)return d<3.15
  if(kind===12)return d>1.7&&d<3.35&&edge(a)<.72
  if(kind===14)return d>=2.35&&d<=3.15
  return false
 }
 function aiFlow(a,b){
  const d=actors.get(a),s=d?.tracks
  if(!s||!fresh(a)||!alive(a))return false
  if(useArmed(a,6)&&d.shot?.plain&&a.wind>0&&t-d.shot.start<=.18&&dist(a,b)<3.05&&b.guard)return earlyBack(a,b)
  if((useArmed(a,13)||useArmed(a,8))&&s.guardWindowEnd>=t&&!(s.returnUntil>t)&&
     dist(a,b)<3.35&&(b.attack||b.wind>0)&&a.wind<=0&&a.dash<=0){a.guard=true;return true}
  return false
 }
 const implementedU=new Set(Array.from({length:15},(_,j)=>fmt('U',j+1)))
 const implementedP=new Set(Array.from({length:30},(_,j)=>fmt('P',j+1)))
 const supports=id=>implementedU.has(id)||implementedP.has(id)
 return {meta,metadata,saved,icon,reset,inherit,allowed,hint,cast,publish,earlyBack,control,wind,charge,launch,walk,sideAccel,walkDash,markLean,lean,passiveHint,
  dodgeCost,enteredDodge,just,miss,earlyWalk,recovered,natural,guardSpend,tick,framePlan,contactValues,afterContact,aiCan,aiFlow,supports}
})()
