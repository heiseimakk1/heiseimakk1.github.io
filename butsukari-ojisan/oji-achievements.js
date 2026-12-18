/* Achievements are recorded on play; v2 coin rewards are received explicitly. */
const OjiAchievements=(()=>{
 'use strict'
 const KEY='ojiAchievementsV1'
 const lines=[
  ['feed','餌やり','餌を置く',[[1,'最初のひと皿',10],[5,'おかわり常連',30],[20,'いつもの食卓',90],[50,'大皿ふるまい',200],[100,'おじリウム食堂',400]]],
  ['bout','対戦','試合を最後まで遊ぶ',[[1,'土俵に上がる',20],[5,'肩ならし完了',45],[20,'名勝負の常連',110],[50,'肩で語る男',250],[100,'百戦錬磨',500]]],
  ['win','勝利','試合に勝つ',[[1,'最初の勝ち星',30],[5,'勝ちグセ',65],[15,'連なる勝ち星',140],[40,'盤石の肩',320],[80,'肩の伝説',650]]],
  ['train','訓練','訓練を1セット終える',[[1,'肩の鍛え始め',20],[5,'稽古の積み重ね',60],[15,'道場の顔',150],[30,'一生現役',320]]],
  ['cup','地下闘技大会','大会で優勝する',[[1,'地下の勝ち名乗り',85],[3,'地下の顔役',220],[10,'地下闘技の金字塔',650]]]
 ]
 const all=lines.flatMap(([kind,title,desc,goals])=>goals.map(([goal,label,coins])=>({id:kind+'.'+goal,kind,title,desc,goal,label,coins})))
 const byId=new Map(all.map(a=>[a.id,a]))
 const countMax=Object.fromEntries(lines.map(([k,,,goals])=>[k,goals[goals.length-1][0]]))
 const own=(o,k)=>o!=null&&Object.hasOwn(o,k),plain=o=>o&&typeof o==='object'&&!Array.isArray(o)
 const blank=()=>({v:2,n:Object.fromEntries(lines.map(([k])=>[k,0])),earned:[],unread:[],claimed:[]})
 let noticeTimer=0,noticeOrder=0
 function read(raw){
  if(!own(raw,KEY))return blank()
  const a=raw[KEY], list=b=>Array.isArray(b)&&new Set(b).size===b.length&&b.every(id=>byId.has(id))
  if(!plain(a)||![1,2].includes(a.v)||!plain(a.n)||!list(a.earned)||!list(a.unread)||a.unread.some(id=>!a.earned.includes(id))||
     (a.v===2&&(!list(a.claimed)||a.claimed.some(id=>!a.earned.includes(id))))||
     !lines.every(([k])=>Number.isSafeInteger(a.n[k])&&a.n[k]>=0&&a.n[k]<=countMax[k])||
     all.some(x=>a.earned.includes(x.id)!==(a.n[x.kind]>=x.goal)))return null
  // Every v1 earned id was credited in the same historical transaction, even if unread.
  return a.v===1?{...a,v:2,claimed:[...a.earned]}:a
 }
 const unclaimed=a=>a.earned.filter(id=>!a.claimed.includes(id))
 function record(raw,delta){
  const a=read(raw),out={next:raw,unlocks:[],coins:0}
  if(!a||!Number.isSafeInteger(raw?.coins)||raw.coins<0||!plain(delta))return out
  const n={...a.n};let progressed=false
  for(const [key] of lines){
   if(!Number.isSafeInteger(delta[key])||delta[key]<1)continue
   const value=Math.min(countMax[key],n[key]+delta[key])
   if(value!==n[key]){n[key]=value;progressed=true}
  }
  if(!progressed)return out
  const unlocks=all.filter(x=>a.n[x.kind]<x.goal&&n[x.kind]>=x.goal),ids=unlocks.map(a=>a.id)
  return {next:{...raw,[KEY]:{...a,n,earned:a.earned.concat(ids),unread:a.unread.concat(ids)}},unlocks,coins:0}
 }
 function unread(raw){const a=read(raw);return a?new Set([...a.unread,...unclaimed(a)]).size:0}
 function claimable(raw,blocked=false){
  const a=read(raw)
  if(blocked||!a||!Number.isSafeInteger(raw?.coins)||raw.coins<0)return []
  return unclaimed(a).filter(k=>Number.isSafeInteger(raw.coins+byId.get(k).coins))
 }
 function prepareClaim(raw,id){
  const a=read(raw)
  if(!a||!Number.isSafeInteger(raw?.coins)||raw.coins<0)return {ok:false,reason:'bad-achievements'}
  if(id!=='all'&&!byId.has(id))return {ok:false,reason:'invalid-id'}
  const keys=unclaimed(a).filter(k=>id==='all'||k===id)
  if(!keys.length)return {ok:false,reason:'not-claimable'}
  const picked=new Set(keys),amount=keys.reduce((sum,k)=>sum+byId.get(k).coins,0),balance=raw.coins+amount
  if(!Number.isSafeInteger(balance))return {ok:false,reason:'balance-overflow'}
  return {ok:true,amount,count:keys.length,next:{...raw,coins:balance,
   [KEY]:{...a,claimed:a.claimed.concat(keys),unread:a.unread.filter(k=>!picked.has(k))}}}
 }
 function claim(id){
  if(!bag.length||noSave||data.pending)return {ok:false,reason:'pending-or-starter'}
  const r=prepareClaim(data,id)
  if(!r.ok)return r
  if(!commit(r.next))return {ok:false,reason:'save-conflict'}
  data=r.next
  try{OjiUIFeedback.coin?.(r.amount)}catch{}
  return {ok:true,amount:r.amount,count:r.count}
 }
 function clearUnread(raw){const a=read(raw);return a?.unread.length?{...raw,[KEY]:{...a,unread:[]}}:raw}
 function mark(){
  const next=clearUnread(data)
  if(next===data)return true
  if(!commit(next))return false
  data=next;return true
 }
 function action(delta){
  if(!bag.length||noSave||data.pending)return false
  const out=record(data,delta)
  if(out.next===data||!commit(out.next))return false
  data=out.next;notice(out.unlocks);OjiDrawer.refreshBadge();return true
 }
 function amount(coins,sign='＋'){return '<span class="ojiAchievementAmount">'+sign+scoutCoin(coins)+'</span>'}
 function text(raw,blocked=false){
  const a=read(raw)
  if(!a)return '<p class="ojiDrawerNote">実績データを表示できません。セーブ内容は変更していません。</p>'
  const eligible=new Set(claimable(raw,blocked))
  const sections=lines.map(([key,title,desc,goals])=>
   '<section class="ojiAchievementGroup"><h3>'+title+'</h3>'+goals.map(([goal,label,coins])=>{
    const id=key+'.'+goal,earned=a.earned.includes(id),claimed=a.claimed.includes(id),ready=eligible.has(id),meter=Math.min(a.n[key],goal)
    return '<article class="ojiAchievementRow'+(earned?' earned':'')+(ready?' claimable':'')+(claimed?' claimed':'')+'" data-oji-achievement="'+id+'"><div><strong>'+label+'</strong><small>'+desc+'・'+goal.toLocaleString('ja-JP')+'回</small></div>'+
     '<span class="ojiAchievementReward"><b>'+amount(coins)+'</b><small>'+ (claimed?'受取済み':ready?'受取可能':earned?'受取保留中':meter+'/'+goal)+'</small></span>'+
     (ready?'<button type="button" class="ojiAchievementClaim" data-oji-achievement-claim onclick="OjiDrawer.claimAchievement(\''+id+'\')" aria-label="'+label+'のコインを受け取る">受け取る</button>':'')+
     '<progress aria-label="'+label+'の進み具合" value="'+meter+'" max="'+goal+'"></progress></article>'
   }).join('')+'</section>').join('')
  const pending=unclaimed(a).length,ready=eligible.size,allReady=ready===pending&&ready>1&&prepareClaim(raw,'all').ok
  return '<div class="ojiAchievementSummary"><b>'+a.earned.length+' / '+all.length+' 解除</b><p>'+(pending?(ready?'受け取れる報酬 '+ready+'件':'今は報酬を受け取れません。'):'解除した実績の報酬をここで受け取れます。')+'</p>'+
   (allReady?'<button type="button" class="ojiAchievementClaim" data-oji-achievement-claim onclick="OjiDrawer.claimAchievement(\'all\')">まとめて受け取る</button>':'')+'</div>'+sections
 }
 function notice(items){
  if(!items?.length)return
  // first wait one tick: the finish starts right after the rewards are saved
  if(!items.waited){items.waited=1;setTimeout(()=>notice(items),0);return}
  if(globalThis.OjiFinish?.busy?.()&&items.waited++<2400){setTimeout(()=>notice(items),250);return}
  const main=document.querySelector?.('main')
  if(!main?.appendChild)return
  const previous=main.querySelector?.('.ojiAchievementToast');previous?.remove?.()
  const el=document.createElement('aside'),first=items[0],idx=++noticeOrder
  clearTimeout(noticeTimer)
  el.className='ojiAchievementToast';el.setAttribute('role','status');el.setAttribute('aria-live','polite')
  el.innerHTML='<span class="ojiAchievementToastIcon">'+OjiDrawer.icon('achievement')+'</span><div><small>実績解除・報酬あり</small><b>'+first.label+(items.length>1?' ほか'+(items.length-1)+'件':'')+'</b></div><strong>報酬 '+amount(items.reduce((a,b)=>a+b.coins,0),'')+'</strong>'
  main.appendChild(el)
  OjiUIFeedback.achievement()
  noticeTimer=setTimeout(()=>{if(idx===noticeOrder)el.remove?.()},3100)
 }
 return Object.freeze({KEY,validSave:raw=>read(raw)!==null,record,unread,mark,clearUnread,text,action,notice,prepareClaim,claim,claimable})
})()
