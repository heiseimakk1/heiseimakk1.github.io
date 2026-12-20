 
const OjiSaveData=(()=>{
 'use strict'
 const KEY='ojisanV1',FORMAT='makki-games.ojisan-impact.save',VERSION=1,MAX_BYTES=1024*1024,
  MARK='saveTransferRevisionV1',ALLOWED=new Set(['bag','id','coins','wins','nextOjiArrival','lastTen','pending','trainingInvite','starterBoutV1','shoulderCircuitV1','ojiShopV1','ojiGiftsV1','ojiAchievementsV1',MARK]),
  badKey=new Set(['__proto__','constructor','prototype']),own=(o,k)=>o!=null&&Object.hasOwn(o,k),
  plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype,
  int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max,
  num=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max,
  clean=(text,min,max)=>typeof text==='string'&&text.length>=min&&text.length<=max&&!/[\x00-\x1f\x7f]/.test(text),
  safeName=(text,max=100)=>clean(text,1,max)&&!/[<>&"']/.test(text),
  ident=k=>typeof k==='string'&&/^p\.[a-z0-9]{1,10}$/.test(k),
  exactly=(o,ks)=>plain(o)&&Object.keys(o).every(k=>ks.includes(k)),
  err=why=>Object.freeze({ok:false,why});
 ALLOWED.add(OjiRoomCoin.key)
 ALLOWED.add(OjiRoomStudy.key)
 const tokens=new WeakMap()
 let reloadRequired=false
 function bounded(o){
  const pending=[[o,0]];let nodes=0;
  while(pending.length){
   const [v,d]=pending.pop();if(++nodes>80000||d>18)return false;
   if(v===null||typeof v==='boolean')continue;
   if(typeof v==='number'){if(!Number.isFinite(v))return false;continue;}
   if(typeof v==='string'){if(!clean(v,0,400))return false;continue;}
   if(Array.isArray(v)){if(v.length>400)return false;for(const x of v)pending.push([x,d+1]);continue;}
   if(!plain(v))return false;
   const keys=Object.keys(v);if(keys.length>400)return false;
   for(const k of keys){if(badKey.has(k)||!clean(k,1,96))return false;pending.push([v[k],d+1]);}
  }
  return true
 }
 function decode(text){
  if(typeof text!=='string'||text.length>MAX_BYTES)return err('tooLarge')
  if((typeof TextEncoder!=='undefined'?new TextEncoder().encode(text).length:[...text].reduce((n,c)=>n+(c.codePointAt(0)<128?1:c.codePointAt(0)<2048?2:c.codePointAt(0)<65536?3:4),0))>MAX_BYTES)return err('tooLarge')
  try{
   if(text.charCodeAt(0)===0xfeff)text=text.slice(1)
   const value=JSON.parse(text),frames=[];let last=null;
   const symbols=/"(?:[^"\\]|\\.)*"|[{}\[\],:]|[^{}\[\],:\s]+/g;
   for(const {0:t} of text.matchAll(symbols)){
    if(t==='{'||t==='[')frames.push(t==='{'?new Set():null);
    else if(t==='}'||t===']')frames.pop();
    else if(t===':'){
     const f=frames.at(-1),key=JSON.parse(last);if(!f||f.has(key))return err('invalidJSON');f.add(key);
    }
    if(frames.length>19)return err('invalidSave');
    last=t;
   }
   return bounded(value)?{ok:true,value}:err('invalidSave')
  }catch{return err('invalidJSON')}
 }
 function actorLook(o){
  const lk=o.ojiLook;if(lk===undefined)return true
  if(!exactly(lk,['v','face','hair','outfit','initialOutfit','skin','accessories','initialAccessories','variety'])||lk.v!==1)return false
  const S=OjiShopStore,kind=(id,k)=>S.keyOf(id)?.kind===k;
  if(lk.face!==undefined&&!SLFacePicking.resolve(lk.face)||lk.hair!==undefined&&!/^hair\.h(?:0[1-9]|[1-9]\d)$/.test(lk.hair)||
     lk.outfit!==undefined&&!kind(lk.outfit,'outfit')||lk.initialOutfit!==undefined&&!kind(lk.initialOutfit,'outfit')||
     lk.skin!==undefined&&lk.skin!=='skin.none'&&!kind(lk.skin,'skin')||
     lk.variety!==undefined&&!['classic','individual','rare','miracle'].includes(lk.variety))return false
  for(const k of ['accessories','initialAccessories']){
   const a=lk[k];if(a!==undefined&&(!plain(a)||Object.keys(a).some(slot=>!S.slots.includes(slot)||S.keyOf(a[slot])?.slot!==slot)))return false;
  }
  return true
 }
 function appearance(o,statue=false){
  if(!plain(o)||!safeName(o.name)||!num(o.kg,30,300)||!num(o.cm,115,250))return false;
  if(!OjiRoomStudy.validMeal(o[OjiRoomStudy.meal]))return false;
  if(own(o,'baseKg')&&!num(o.baseKg,30,o.kg))return false;
  if(!statue&&(!safeName(o.job)||!Array.isArray(o.s)||o.s.length!==6||!o.s.every(n=>num(n,0,200))))return false;
  const numeric={age:[20,120],rank:[0,4],style:[0,5],shape:[0,3],hair:[0,8],gray:[0,2],eye:[0,3],gl:[0,2],wh:[0,3],tie:[0,4],suit:[0,4],face:[0,3],tone:[0,2],seed:[0,0xffffffff],
   ojiArrival:[1,Number.MAX_SAFE_INTEGER-300],identity:[0,8],talent:[0,6],person:[0,5],upperWear:[0,3],outfitTone:[0,5],xp:[0,Number.MAX_SAFE_INTEGER],used:[0,200]};
  for(const [k,r] of Object.entries(numeric))if(own(o,k)&&!int(o[k],...r))return false;
  if(['age','hair','gl','wh','face','tone','seed'].some(k=>!own(o,k)))return false;
  if(!statue&&(!own(o,'rank')||!own(o,'talent')||!own(o,'person')))return false;
  if(own(o,'growthGrade')&&!['C','D','E','F','G'].includes(o.growthGrade))return false;
  if(own(o,'kit')&&!SLkit.saved(o)||own(o,'ojiSurgeryV1')&&!OjiSurgeryStore.recipe(o))return false;
  if(own(o,'rivalDisplayV1')&&!SLRivalNames.read(o))return false;
  return actorLook(o)&&(!own(o,'shopPersonId')||ident(o.shopPersonId))
 }
 function receipt(p,d){
  if(!exactly(p,['first','count','screen','opened','cursor','starterLesson','starterPick'])||!int(p.first,0,d.bag.length-1)||
     ![1,10,50].includes(p.count)||p.first+p.count!==d.bag.length||!['film','roster'].includes(p.screen)||
     own(p,'opened')&&typeof p.opened!=='boolean'||own(p,'cursor')&&!int(p.cursor,0,p.count-1)||
     own(p,'starterLesson')&&(p.starterLesson!==1||p.first!==0||p.count!==10)||
     own(p,'starterPick')&&(p.starterLesson!==1||p.screen!=='roster'||!int(p.starterPick,0,p.count-1)))return false
  return true
 }
 function shop(d){
  const S=OjiShopStore,sh=d[S.NS];if(sh===undefined)return true;if(!S.goodShop(sh))return false
  const players=new Set(d.bag.map(p=>p.shopPersonId));if(players.has(undefined)||players.size!==d.bag.length)return false
  for(const [id,value] of Object.entries(sh.owned)){
   const spec=S.keyOf(id);if(!spec||spec.method!==value||!['shop','rank'].includes(value)||spec.personalized)return false;
  }
  for(const [id,value] of Object.entries(sh.statues)){
   if(!ident(id)||!exactly(value,['person','serial'])||!int(value.serial,1)||!appearance(value.person,true)||value.person.shopPersonId!==id)return false;
  }
  for(const r of [...sh.rooms,...(sh.coordinates||[]).filter(Boolean)]){
   if(r.stock&&r.props.length||r.people?.some(k=>!players.has(k))||!S.stock(d,r.floor))return false;
   const keys=r.props.map(S.propKey);if(new Set(keys).size!==keys.length||r.props.some(p=>!S.stock(d,p.id,p.person)))return false;
  }
  return true
 }
 function iso(s){return typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s}
 function valid(d){
  try{
   if(!plain(d)||Object.keys(d).some(k=>!ALLOWED.has(k))||!Array.isArray(d.bag)||d.bag.length>300||
      !int(d.id,0,Math.max(0,d.bag.length-1))||!int(d.coins)||!int(d.wins)||!d.bag.every(o=>appearance(o)))return false;
   const people=d.bag.filter(o=>own(o,'shopPersonId')).map(o=>o.shopPersonId);
   if(new Set(people).size!==people.length||!shop(d))return false;
   if(own(d,'nextOjiArrival')&&!int(d.nextOjiArrival,0,Number.MAX_SAFE_INTEGER-300))return false;
   if(own(d,'lastTen')&&(!int(d.lastTen,-1,Math.max(-1,d.bag.length-10))))return false;
   if(own(d,'pending')&&!receipt(d.pending,d))return false;
   if(own(d,'trainingInvite')&&(!exactly(d.trainingInvite,['id','level'])||!int(d.trainingInvite.id,0,d.bag.length-1)||!int(d.trainingInvite.level,1,25)))return false;
   if(own(d,'starterBoutV1')){
    const r=d.starterBoutV1;if(!exactly(r,['v','player','person','foe','step','deferred'])||!SLTutorial.record(d,d.bag)||!appearance(r.foe)||
      !int(r.player,0,d.bag.length-1)||r.person!==null&&(!ident(r.person)||!people.includes(r.person)))return false;
   }
   if(!SLleague.validSave(d.shoulderCircuitV1,d.bag,true)||d.shoulderCircuitV1?.run?.rivals.some(o=>!appearance(o)))return false;
   if(!OjiGifts.peek(d,Date.now(),{}).ok||!OjiAchievements.validSave(d)||!OjiRoomCoin.valid(d[OjiRoomCoin.key])||!OjiRoomStudy.valid(d[OjiRoomStudy.key]))return false;
   const z=d[MARK];if(z!==undefined&&(!exactly(z,['v','epoch','action'])||z.v!==1||typeof z.epoch!=='string'||!/^\w{24,64}$/.test(z.epoch)||!['reset','restore'].includes(z.action)))return false;
   return true
  }catch{return false}
 }
 function parseImport(text){
  const f=decode(text);if(!f.ok)return f
  let value=f.value,savedAt=null,legacy=true;
  if(plain(value)&&(own(value,'format')||own(value,'version')||own(value,'payload'))){
   if(value.format!==FORMAT)return err('wrongGame');
   if(value.version!==VERSION)return err('wrongVersion');
   if(!exactly(value,['format','version','savedAt','payload'])||!iso(value.savedAt))return err('badEnvelope');
   savedAt=value.savedAt;value=value.payload;legacy=false;
  }
  
  completeRankPassives(value)
  return valid(value)?{ok:true,value,savedAt,legacy}:err('invalidSave')
 }
 function storageText(){
  try{return {ok:true,text:localStorage.getItem(KEY)??''}}
  catch{return err('storage')}
 }
 function overview(value,savedAt,legacy=false){
  return Object.freeze({count:value?.bag.length??null,coins:value?.coins??null,wins:value?.wins??null,
   savedAt,legacy,pending:!!value?.pending,cupLive:value?.shoulderCircuitV1?.run?.status==='live'})
 }
 function current(){
  const q=storageText();if(!q.ok)return q
  if(q.text!==lastSave)return err('stale')
  return q
 }
 function modifyReason(kind='import'){
  if(reloadRequired)return 'reload';
  if(typeof OjiDrawer!=='object'||!OjiDrawer.paused())return 'route';
  if(!['home','list','brand-title'].includes(mode)&&!(mode==='show'&&noSave))return 'route';
  if(data.pending)return 'pending';
  if(kind!=='reset'&&data.shoulderCircuitV1?.run?.status==='live')return 'cup';
  if(data.starterBoutV1&&!data.starterBoutV1.deferred||data.trainingInvite||fightRewardSaved===false)return 'busy';
  return ''
 }
 const canModify=(kind='import')=>!modifyReason(kind);
 function exportCurrent(){
  if(reloadRequired)return err('reload')
  const q=current();if(!q.ok)return q
  if(!q.text)return err('empty')
  const r=decode(q.text);if(!r.ok)return err('invalidSave')
  completeRankPassives(r.value)
  if(!valid(r.value))return err('invalidSave')
  const stamp=new Date().toISOString(),text=JSON.stringify({format:FORMAT,version:VERSION,savedAt:stamp,payload:r.value},
   (key,v)=>key==='kit'?SLkit.activeKit(v):v,2);
  
  if(!decode(text).ok)return err('tooLarge')
  return {ok:true,text,filename:'butsukari-ojisan-'+stamp.slice(0,10)+'.json',summary:overview(r.value,stamp)}
 }
 function quote(kind,text){
  const why=modifyReason(kind);if(why)return err(why)
  const q=current();if(!q.ok)return q
  const prior=decode(q.text),details=overview(prior.ok&&valid(prior.value)?prior.value:null,null)
  const live=data.shoulderCircuitV1?.run?.status==='live'||prior.ok&&prior.value?.shoulderCircuitV1?.run?.status==='live'
  const currentSummary=live&&!details.cupLive?Object.freeze({...details,cupLive:true}):details;
  if(kind==='reset'&&!q.text)return err('empty')
  const r=kind==='import'?parseImport(text):{ok:true,value:{bag:[],id:0,coins:0,wins:0},savedAt:null,legacy:false};
  if(!r.ok)return r
  const token=Object.freeze({});
  tokens.set(token,{kind,expected:q.text,next:r.value});
  return {ok:true,token,summary:overview(r.value,r.savedAt,r.legacy),currentSummary}
 }
 function epoch(){
  const bytes=new Uint8Array(16);globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')
 }
 function apply(token){
  const held=tokens.get(token);if(!held)return err('confirmation')
  tokens.delete(token)
  const why=modifyReason(held.kind);if(why)return err(why)
  const q=current();if(!q.ok)return q
  if(q.text!==held.expected)return err('stale')
  let text;
  try{
   text=JSON.stringify({...held.next,[MARK]:{v:1,epoch:epoch(),action:held.kind==='reset'?'reset':'restore'}})
   if(!decode(text).ok)return err('tooLarge')
  }catch{return err('storage')}
  
  
  const check=current();if(!check.ok||check.text!==held.expected)return err(check.why||'stale')
  try{localStorage.setItem(KEY,text)}catch{return err('write')}
  const after=storageText();
  if(!after.ok||after.text!==text){
   reloadRequired=true;return err(after.ok&&after.text===held.expected?'readback':'uncertain')
  }
  reloadRequired=true;return {ok:true,reload:true}
 }
 const isFreshReset=d=>!!(d?.[MARK]&&Array.isArray(d.bag)&&d.bag.length===0&&
  (d[MARK].action==='reset'||d[MARK].action==='restore'&&!own(d,'ojiShopV1')))
 const previewImport=text=>quote('import',text),previewReset=()=>quote('reset'),
  cancel=token=>tokens.delete(token),blocking=()=>reloadRequired;
 return Object.freeze({MAX_BYTES,maxBytes:MAX_BYTES,previewImport,previewReset,exportCurrent,canModify,modifyReason,apply,cancel,blocking,isFreshReset})
})();
