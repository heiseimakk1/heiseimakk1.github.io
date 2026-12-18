/* Pure gift staging. No localStorage, network, billing, acknowledgement or clock side effects. */
const OjiGifts=(()=>{
 const KEY='ojiGiftsV1',H=9*3600000,FIRST_COINS=1000
 const reset=()=>({v:1,first:'unmarked',ten:0,day:0,month:0})
 const int=(n,lo=0,hi=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi
 const deny=reason=>({ok:false,reason})
 const policy=p=>({daily:int(p?.daily,1,100000)?p.daily:0,monthly:int(p?.monthly,1,100000)?p.monthly:0,legacyFirst:p?.legacyFirst===true})
 function calendar(now){
  if(!int(now,0,253402268399999))return null
  const d=new Date(now+H),y=d.getUTCFullYear(),m=d.getUTCMonth()+1,k=d.getUTCDate()
  return {day:y*10000+m*100+k,month:y*100+m}
 }
 function markOK(k,day){
  if(k===0)return true
  if(!int(k,1))return false
  const y=Math.floor(k/(day?10000:100)), m=Math.floor(k/(day?100:1))%100
  if(y<1970||y>9999||m<1||m>12)return false
  return !day||k%100>=1&&k%100<=new Date(Date.UTC(y,m,0)).getUTCDate()
 }
 function decode(raw){
  if(!raw||typeof raw!=='object'||!Array.isArray(raw.bag)||!int(raw.coins))return null
  if(!Object.hasOwn(raw,KEY))return reset()
  const b=raw[KEY]
  if(!b||b.v!==1||!['unmarked','ready','received'].includes(b.first)||!int(b.ten,0,1)||b.ten>0&&b.first!=='received'||!markOK(b.day,true)||!markOK(b.month,false))return null
  return b
 }
 function stageStarter(previous,next){
  // Called solely during the exact gratis receipt creation commit.
  if(!decode(previous)||previous.pending||previous.bag.length||!Array.isArray(next?.bag)||next.bag.length!==10||
     next.pending?.first!==0||next.pending?.count!==10||next.pending?.starterLesson!==1)return next
  const b=decode(previous)
  if(b.first!=='unmarked')return next
  return {...next,[KEY]:{...b,first:'ready'}}
 }
 function peek(raw,now,confirmed){
  const b=decode(raw),date=calendar(now),p=policy(confirmed)
  if(!b)return deny('invalid-gift-state')
  const enabled=raw.bag.length>0&&!raw.pending
  return {ok:true,enabled,hasRoster:raw.bag.length>0,ten:b.ten,receivedFirst:b.first==='received',
   receivedDay:!!(date&&date.day===b.day),receivedMonth:!!(date&&date.month===b.month),first:enabled&&(b.first==='ready'||b.first==='unmarked'&&p.legacyFirst),firstCoins:FIRST_COINS,
   daily:enabled&&date&&p.daily&&date.day>b.day?p.daily:0,
   monthly:enabled&&date&&p.monthly&&date.month>b.month?p.monthly:0}
 }
 function claim(raw,which,now,confirmed){
  const b=decode(raw),v=peek(raw,now,confirmed),d=calendar(now)
  if(!v.ok)return v
  if(!v.enabled)return deny('pending-or-starter')
  const delta=which==='first'&&v.first?FIRST_COINS:which==='day'?v.daily:which==='month'?v.monthly:0
  if(!delta)return deny('not-available')
  if(!int(raw.coins+delta))return deny('coin-overflow')
  const gift=which==='first'?{first:'received',ten:1}:which==='day'?{day:d.day}:{month:d.month}
  return {ok:true,amount:delta,next:{...raw,coins:raw.coins+delta,[KEY]:{...b,...gift}}}
 }
 function consumeTen(raw){
  const b=decode(raw)
  if(!b)return deny('invalid-gift-state')
  if(raw.pending||!raw.bag.length)return deny('pending-or-starter')
  if(raw.bag.length+10>100)return deny('capacity')
  if(!b.ten)return deny('no-ticket')
  return {ok:true,next:{...raw,[KEY]:{...b,ten:b.ten-1}}}
 }
 return Object.freeze({KEY,calendar,stageStarter,peek,claim,consumeTen})
})()
