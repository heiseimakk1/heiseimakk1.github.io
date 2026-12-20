 

const SLCombat=(()=>{
 const OLD_U=6,OLD_P=2,MAX_U=14,MAX_P=38
 const fmt=(k,n)=>k+String(n).padStart(2,'0')
 const kitAPI=()=>typeof SLkit!=='undefined'&&SLkit?.byId?SLkit:null
 function meta(k,i){return kitAPI()?.byId(fmt(k,k==='U'?i+1:i))??null}
 function saved(o,k){
  const kit=kitAPI()?.saved?.(o)
  return kit?(k==='U'?kit.ultKind:kit.passiveKind):null
 }
 function metadata(k,previous){
  const cap=k==='U'?MAX_U-1:MAX_P, list=previous.slice()
  for(let i=0;i<=cap;i++){
   const n=meta(k,i)
   if(n&&!list[i])list[i]={...n,name:String(n.name||fmt(k,k==='U'?i+1:i)),hint:String(n.hint||n.desc||n.description||''),details:String(n.effect||n.hint||''),color:n.color||'#cee9ff',life:Number(n.life??n.span??1.15)}
   const copy=n&&globalThis.OjiBalanceCopy?.text?.(n.id);if(copy&&list[i])Object.assign(list[i],copy);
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
  if(k==='U'&&phase==='cast')globalThis.OjiAbilityStateFx?.cast(a,t)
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
  if(!is(a)||kind!==a.ultKind||!allowed(a,b))return false
  const d=state(a),s=d.tracks,life=kind===11?15:meta('U',kind)?.life??1.15
  a.ult=0;a.closedUntil=t+.84;a.ultLeft=life;a.ultFx=t;a.ultStep=0;a.ultIsAttack=false
  if(kind===11){a.compositeBase=(a.matchBase??a.ability).slice();applyComposite(a)}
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
 function applyComposite(a){
  const base=a.matchBase??a.compositeBase;if(!base)return;
  const composite=a.ultKind===11&&a.ultLeft>0?(a.ultLeft>5?1.45:.5):1;
  const scale=composite*(a.rankConfidence??1),atk=a.mountAttack??1;
  a.ability[0]=base[0]*scale*atk;
  a.ability[1]=base[1]*scale;
  a.ability[2]=base[2]*scale;
  if(a.ultLeft<=0)a.compositeBase=null;
 }
 function rankConfidence(a,b){
  return Number.isInteger(a.o.rank)&&Number.isInteger(b.o.rank)&&b.o.rank>a.o.rank?1.04:1;
 }
 function revisionStats(a,b){
  if(a.specialty!==32&&a.specialty!==35)return;
  a.matchBase??=a.ability.slice();
  if(a.specialty===32)a.rankConfidence=rankConfidence(a,b);
  if(a.specialty===35){
   const s=state(a).tracks,me=edge(a),them=edge(b),prior=s.mount||0;
   
   
   const mine=me>=(prior===-1?.77:.83), theirs=them>=(prior===1?.77:.83);
   const recent=t-(s.mountAt??-99)<2.5;
   let next=0;
   if(!mine&&theirs&&(prior===1||recent&&s.mountDir===1))next=1;
   if(mine&&!theirs&&(prior===-1||recent&&s.mountDir===-1))next=-1;
   if(mine&&theirs){s.mountAt=-99;s.mountDir=0}
   s.mount=next;a.mountAttack=1+next*.08;
   if(next&&next!==prior)publish(a,'P',35,'trigger',.36);
  }
  applyComposite(a);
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
   if(!dodge&&!fromUltra&&f<-.24)acceptRetreat(a,f);
   d.walkDash=!dodge&&!!(slow||side)
   if(d.walkDash){const gait=walk(a,b,side,f);d.gait=gait.speed*gait.forward*gait.sideActive*sideAccel(a);if(slow&&f>.34&&abs(side)<.32){s.stepUntil=t+.36;s.lastForward=t+.304}else{s.stepUntil=0}}
   return 0
  }
  d.walkDash=false
  
  
  const plain=!fromUltra&&!a.ultIsAttack&&charge<=0
  const shot=d.shot={plain,charged:charge>0,chargeMs,start:t,launch:0,range:Infinity,u:-1,dx:0,dz:0}
  let time=0
  if(!fromUltra&&a.specialty===8&&s.grudgeReady){shot.grudge=true;s.grudgeReady=false;publish(a,'P',8,'finish',.32)}
  if(!fromUltra&&a.specialty===3&&age<=5.65&&alive(a)){
   if(!d.used.rush){d.used.rush=true;publish(a,'P',3,'trigger',.45)}
   time-=.035
  }
  if(!plain){
   if(a.specialty===4&&!fromUltra&&!a.ultIsAttack&&charge>0)shot.drive=1.07
   return time
  }
  if(useArmed(a,7)&&consume(a,7)){shot.u=7;time+=.12;publish(a,'U',7,'trigger',.47)}
  else if(useArmed(a,8)&&s.returnUntil>t&&consume(a,8)){shot.u=8;publish(a,'U',8,'trigger',.36)}
  else if(useArmed(a,9)&&consume(a,9)){shot.u=9;time+=.06;publish(a,'U',9,'trigger',.41)}
  else if(useArmed(a,12)&&abs(lean)>=.22&&consume(a,12)){
   shot.u=12
   const a0=Math.atan2(b.z-a.z,b.x-a.x)+Math.sign(lean)*.2443460953
   shot.dx=cos(a0);shot.dz=sin(a0);publish(a,'U',12,'trigger',.43,shot)
  }
  const timedUltra=shot.u===7||shot.u===9
  if(a.specialty===4){shot.drive=1.07;publish(a,'P',4,'trigger',.26)}
  if(!timedUltra&&a.specialty===27&&s.closeSince!=null&&t-s.closeSince>=.7&&proc(a,27,'talk')){
   time+=.09;s.closeSince=null
  }
  
  return clamp(time,-.085,.205)
 }
 function wind(time){return time>0?max(.23,time):time}
 function chargeFullTime(a,base){return a?.specialty===36?base*.8:base}
 function charge(a,value,ms){
  if(a.specialty===6&&value>0)publish(a,'P',6,'trigger',.35);return value
 }
 function launch(a,b,g,drive,fallbackX,fallbackZ){
  const s=actors.get(a)?.shot
  if(!s)return {drive,x:fallbackX,z:fallbackZ}
  s.launch=t;s.range=g
  if(s.u===11)mark(a,'plainWalk',.85,.90)
  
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
   if((!previous||previous!==h)&&g<=2&&a.specialty===16&&proc(a,16,'crowd',2.2))mark(a,'sideAcceleration',.18,1.08)
   const vx=-(b.z-a.z)*h,vz=(b.x-a.x)*h
   if(s.walkSide!==h){s.sideAt=t;s.walkSide=h}
   s.lastSideWalk=t
  }else if(t-(s.lastSideWalk??-50)>.08){s.walkSide=0;s.sideAt=t}
  if(back){
   if(edgeRatio<.61&&g>=2.3&&a.specialty===17&&proc(a,17,'early-home',2.8))mark(a,'startOnly',.22,1.07)
  }
  const shoe=typeof a.o?.seed==='number'?(a.o.seed%2?1:-1):-1
  const dirX=(b.x-a.x)/Math.max(.01,g),dirZ=(b.z-a.z)/Math.max(.01,g);
  const towardCentre=a.x*(dirX*f-dirZ*side)+a.z*(dirZ*f+dirX*side)<=.025;
  const edgeBoost=a.specialty===19&&edgeRatio>=.71&&towardCentre?1.09:1;
  const overtime=a.specialty===23?1+.12*clamp((age-.65)/30,0,1):1;
  return {speed:modifier(a,'plainWalk',1)*edgeBoost*overtime*modifier(a,'royalWalk',1),
   sideActive:a.specialty===15?1.08:h&&a.specialty===20?(h===shoe?1.05:.96):1,
   forward:modifier(a,'startOnly',1),tempo:1}
 }
 function passiveHint(o,m,full=false){
  const txt=full&&m?.detailsExplicit?m.details:(full?m?.details:m?.hint)||m?.hint||''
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
 function sideAccel(a){return (a.specialty===15?1.18:1)*clamp(modifier(a,'sideAcceleration'),1,1.08)}
 function acceptRetreat(a,forward){
  if(a.specialty!==34||forward>=-.24)return;
  const d=state(a);
  if(!d.used.retreat){d.used.retreat=true;publish(a,'P',34,'finish',.34)}
 }
 function voluntaryStanceFactor(a){
  return a.specialty===34&&!actors.get(a)?.used.retreat? .85:1;
 }
 function dodgeCost(a,base){
  if(a.specialty===34)return base*voluntaryStanceFactor(a);
  if(a.specialty===18)return max(0,base-1)
  const d=actors.get(a)
  return a.specialty===14&&d?.tracks.tieEscape>t&&!(d.cool.tie>t)?base-1:base
 }
 function enteredDodge(a,base,cost){
  if(!a||!fresh(a))return
  const d=state(a);d.lastDodge=t
  if(cost<base&&a.specialty===18)publish(a,'P',18,'finish',.26)
  if(cost<base&&proc(a,14,'tie',4))d.tracks.tieEscape=0
 }
 function just(a,b){
  if(!a)return
  if(a.specialty===2)publish(a,'P',2,'finish')
  if(!fresh(a)&&!actors.has(a))return
  const d=state(a)
  if(a.specialty===31&&alive(a)){mark(a,'royalWalk',5,1.12);publish(a,'P',31,'trigger',.4)}
  if(t-d.lastDodge>1)return
  if(a.specialty===29&&a.ultLeft<=0&&a.closedUntil<=t&&proc(a,29,'first-perfect',0,true))ultraGain(a,4)
 }
 function miss(a,b,amount,evaded){
  const d=actors.get(a),s=d?.tracks,shot=d?.shot
  if(shot?.drive)amount+=2
  if(a.specialty===26&&a.rageSwing){amount*=.80;publish(a,'P',26,'finish',.32)}
  if(d)d.shot=null
  return amount
 }
 function earlyWalk(a,f,slow){}
 function recovered(a){}
 function natural(a,value){
  return a.specialty===21&&a.bal<45?value*1.08:value;
 }
 function breakTime(a){return a.specialty===13?.80:1}
 function pressure(a,loss){
  if(a.specialty!==1||loss<=0||!alive(a)||!proc(a,1,'rage-first-hit',0,true,.57))return false;
  a.rageTime=10;a.rageLatched=true;a.rageFx=t;a.skillRage=true;
  return true;
 }
 function chargeWound(a,wound){
  if(a.specialty!==6)return wound;
  return wound*1.12;
 }
 function passiveStatus(a){
  const s=actors.get(a)?.tracks;
  return {patience:Math.max(0,(s?.patienceUntil??0)-t),parry:(a.parryUntil??0)>t,royal:Math.max(0,(actors.get(a)?.buff.royalWalk?.end??0)-t),confidence:a.rankConfidence??1,retreat:a.specialty===34&&!actors.get(a)?.used.retreat,mount:(actors.get(a)?.tracks.mount??0),rage:a.rageTime||0,grudge:!!s?.grudgeReady,overtime:a.specialty===23?.12*clamp((age-.65)/30,0,1):0};
 }
 function guardSpend(a,value,dt){
  if(a.specialty===10&&t-(state(a).tracks.stillGuard??t)>=1)value+=.6*dt
  if(a.specialty===30&&modifier(a,'coinBrace',0)!==0)value=max(0,value-1.0*dt)
  return value*voluntaryStanceFactor(a)
 }
 function guardedHit(a,b,input=0){
  if(!alive(a)||!b||b.pitFall)return;
  const s=state(a).tracks;
  if(a.specialty===37&&t>=(s.patienceNext??0)){
   s.patienceUntil=t+2;s.patienceNext=t+3.5;publish(a,'P',37,'trigger',.38);
  }
  if(a.specialty===38&&!s.parryHeld&&t>=(s.parryNext??0)){
   s.parryHeld=true;s.parryNext=t+.8;s.parry={at:t+.085,until:t+.21,input};
  }
 }
 function patienceHit(a,wound){
  if(a.specialty!==37||wound<=0)return wound;
  const s=actors.get(a)?.tracks;
  if(!s||!(t<s.patienceUntil))return wound;
  s.patienceUntil=0;publish(a,'P',37,'finish',.3);return wound*.75;
 }
 function lateralPath(a,b,input,people=[]){
  const dx=b.x-a.x,dz=b.z-a.z,g=hypot(dx,dz);if(g<.12)return null;
  const x=-dz/g,z=dx/g,len=.79;
  const candidates=(input===1||input===-1?[input]:[-1,1]).map(side=>({side,dx:x*side,dz:z*side}));
  let best=null;
  for(const q of candidates){
   const endX=a.x+q.dx*len,endZ=a.z+q.dz*len,edge=hypot(endX,endZ);
   if(edge>RING-.26)continue;
   if([.25,.55,.85,1].some(f=>people.some(w=>!w.hit&&hypot(a.x+q.dx*len*f-w.pose.x,a.z+q.dz*len*f-w.pose.z)<.92)))continue;
   if(!best||edge<best.edge)best={...q,edge,len};
  }
  return best;
 }
 function tickParry(a,b,s){
  if(a.specialty!==38)return;
  if(a===P?!keyGuard&&!actionPress?.held:!a.guard)s.parryHeld=false;
  const p=s.parry;if(!p||t<p.at)return;
  s.parry=null;
  if(t>p.until||!alive(a)||a.pitFall||a.attack||a.wind>0||a===P&&attackPress)return;
  const path=lateralPath(a,b,p.input,typeof OjiWalkers==='undefined'?[]:OjiWalkers.list());
  if(!path)return;
  const dt=.145;
  a.parryUntil=t+dt;a.parryVX=path.dx*path.len/dt;a.parryVZ=path.dz*path.len/dt;
  a.side=path.side;a.evadeSide=path.side;a.evadePose=dt+.07;
  a.guard=false;a.charge=0;a.stickWalk=false;
  publish(a,'P',38,'finish',.4);sound('slide',a===P?.43:.32);
 }
 function tick(a,b){
  if(!a||!b||!fresh(a)&&!actors.has(a))return
  const d=state(a),s=d.tracks
  revisionStats(a,b);tickParry(a,b,s);
  if(a.specialty===22&&a.bal<=20&&proc(a,22,'coffee',0,true,.57))boost(a,18);
  if(a.specialty===25&&alive(a)&&b.rageTime>0&&b.rageFx!==s.copiedAnger&&!b.rageReflection){
   s.copiedAnger=b.rageFx;
   if(a.rageTime<b.rageTime&&proc(a,25,'echo-rage',0,false,.55)){
    a.rageTime=b.rageTime;a.rageFx=t;a.skillRage=true;a.rageLatched=true;a.rageReflection=true;
   }
  }
  if(a.rageTime<=0)a.rageReflection=false;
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
  if(a.down){s.grudgeReady=false;d.shot=null}
  if(s.familyAt>0&&t>=s.familyAt){
   s.familyAt=0
   if(alive(a)&&a.rageTime<=0&&!a.rageLatched){a.rageTime=1;a.rageLatched=true;a.rageFx=t;a.skillRage=true}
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
   if(out.damage===1){
    if(b.specialty===5){
     if(bshot.range<1.8){out.damage=1.06;publish(b,'P',5,'finish',.31)}
     else if(bshot.range>=2.4)out.damage=.95
    }
    if(b.specialty===28&&clock>=5&&clock<=10&&b.bal<=a.bal-5&&proc(b,28,'time-left',0,true)){
     out.damage=max(out.damage,1.05);out.plus=min(out.plus,1.5)
    }
   }
  }
  if(otherStrike.strike&&bshot?.grudge){out.damage=Math.max(out.damage,1.12);out.plus=Infinity}
  return out
 }
 function contactValues(a,b,self,otherStrike,plan,wound,diff){
  let value=wound
  if(plan.damage>1)value=min(wound*plan.damage,wound+plan.plus)
  else if(plan.damage<1)value=wound*plan.damage
  if(otherStrike.strike&&value>0&&a.specialty===9&&a.o.kg>b.o.kg){value*=.92;publish(a,'P',9,'finish',.31)}
  if(!alive(a)||!otherStrike.strike||self.guard||value<=0)return value
  const shot=actors.get(b)?.shot,light=otherStrike.n<9.6&&value<=23&&!(b.manualChargePower>0)&&!b.ultIsAttack&&shot?.u!==9
  plan.light=light
  if(light&&a.specialty===12&&a.bal<35&&proc(a,12,'numb',4))plan.earlyStun=.035
  if(a.specialty===8&&!self.guard)plan.grudge=true
  return value
 }
 function afterContact(a,b,self,otherStrike,plan,{taken,before,x,z,vx,vz}={}){
  if(!a||!b)return
  if(otherStrike.strike&&!self.strike&&taken>0&&!self.guard&&hypot(vx||0,vz||0)>.8){
   for(const [x,dir] of [[a,-1],[b,1]])if(x.specialty===35){
    const q=state(x).tracks;
    q.mountAt=t;q.mountDir=dir;q.mount=0;
   }
  }
  if(!fresh(a)&&!actors.has(a))return
  const d=state(a),s=d.tracks
  if(otherStrike.strike&&taken>0){
   d.lastHit=t
   if(plan.light&&a.ultKind===10&&alive(a))s.light={x,z,at:t,ready:null}
   if(plan.grudge&&alive(a)&&!s.grudgeReady){
    const pushed=hypot(vx||0,vz||0)>.8;
    if(pushed&&t-(s.grudgeAt??-50)<=5){s.grudgeAt=-50;s.grudgeReady=true;publish(a,'P',8,'trigger',.42)}
    else if(pushed)s.grudgeAt=t
   }
   if(a.specialty===24&&before>30&&a.bal<=30&&!s.familyFirst){
    s.familyFirst=true
    if(alive(a)&&!rageActive(a)&&proc(a,24,'family',0,true,.56))s.familyAt=t+.16
   }
  }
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
 const implementedU=new Set(Array.from({length:MAX_U},(_,j)=>fmt('U',j+1)))
 const implementedP=new Set(Array.from({length:MAX_P},(_,j)=>fmt('P',j+1)))
 const supports=id=>implementedU.has(id)||implementedP.has(id)
 return {applyComposite,meta,metadata,saved,icon,reset,inherit,allowed,hint,cast,publish,earlyBack,control,wind,chargeFullTime,charge,launch,walk,sideAccel,walkDash,markLean,lean,passiveHint,
  dodgeCost,acceptRetreat,enteredDodge,just,miss,earlyWalk,recovered,natural,pressure,breakTime,chargeWound,passiveStatus,guardedHit,patienceHit,lateralPath,guardSpend,tick,framePlan,contactValues,afterContact,aiCan,aiFlow,supports}
})()
