/* Two competition modes. CPU-only event logic; one commit with the actual bout result. */
const SLleague=(()=>{
 const cups=['D','C','B','A','S','SS']
 const previousPrizes=[140,230,360,550,820,1200]
 const prizes=[190,300,460,680,1000,1450]
 const cupWins=[32,36,40,44,48,54]
 const championFor=run=>(run.coinPlan===1?prizes:previousPrizes)[run.rank]
 const winFor=run=>run.coinPlan===1?cupWins[run.rank]:0
 const classicRanges=[[42,55],[49,64],[57,73],[66,82],[75,91],[84,100]]
 // Training is capped at 200, but the 27 available slots and the post-82
 // growth curve put a fully trained SR much lower than 200 in normal play.
 const openRanges=[[42,55],[49,66],[58,77],[71,93],[88,113],[108,133]]
 // The optional training-cap patch leaves the original data schema and field
 // physics intact. A venue initially drawn under an earlier set keeps its rivals.
 const limit=()=>typeof ABILITY_MAX==='number'?ABILITY_MAX:100
 const ranges=()=>limit()>=180?openRanges:classicRanges
 const cupKits=[
  [['U01',null],['U05',null],['U06',null],['U04',null]],
  [['U01','P03'],['U05','P09'],['U04','P18'],['U06','P07']],
  [['U07','P17'],['U08','P27'],['U11','P13'],['U15','P06']],
  [['U09','P14'],['U13','P15'],['U14','P10'],['U12','P22']],
  [['U11','P19'],['U08','P07'],['U10','P24'],['U13','P16']],
  [['U09','P18'],['U10','P25'],['U12','P23'],['U14','P30'],['U15','P04'],['U11','P29']]
 ]
 const kitReady=()=>typeof SLkit!=='undefined'&&SLkit.enabled()
 const rounds=['1回戦','準決勝','決勝'], key='shoulderCircuitV1'
 const isCycle=run=>run?.format==='league4'
 const stageName=(run,round=run?.round)=>isCycle(run)?round===3?'優勝決定戦':'第'+(round+1)+'試合':rounds[round]
 const randomCoins=Object.freeze({win:30,lose:10,draw:10})
 const empty=()=>({v:1,serial:0,unlocked:0,titles:[0,0,0,0,0,0],run:null})
 const proper=n=>Number.isInteger(n)&&n>=0,chr=n=>cups[n]+'ランク'
 let active=null,last=null,origin='home',changing=null
 const validEntrant=o=>o&&typeof o.name==='string'&&Number.isFinite(o.xp)&&o.xp>=0
 const entry=o=>({name:o.name,xp:Number.isFinite(o.xp)?Math.max(o.xp,0):0,...(typeof o.shopPersonId==='string'?{shopPersonId:o.shopPersonId}:{})})
 function inspectRun(v,arr=bag){
  if(v?.coinPlan!==undefined&&v.coinPlan!==1)return null
  if(isCycle(v))return SLRoundRobin.valid(v)&&(v.player===null&&v.status!=='live'||proper(v.player)&&arr[v.player])?v:null
  if(v?.format!==undefined)return null
  if(!v||!proper(v.serial)||!proper(v.rank)||v.rank>=6||!(proper(v.player)&&arr[v.player]||v.player===null&&v.status!=='live'&&validEntrant(v.entrant))||
     !proper(v.round)||v.round>=3||!['live','won','lost'].includes(v.status)||
     !proper(v.salt)||!Array.isArray(v.rivals)||v.rivals.length!==7||
     !v.rivals.every(o=>!!o&&typeof o.name==='string'&&Array.isArray(o.s)&&o.s.length===6&&o.s.every(Number.isFinite))||
     !Array.isArray(v.slots)||v.slots.length!==8||new Set(v.slots).size!==8||!v.slots.every(k=>proper(k)&&k<8)||
     !Array.isArray(v.winners)||v.winners.length!==3)return null
  for(let r=0;r<3;r++){
   if(!Array.isArray(v.winners[r])||v.winners[r].length!==4/(1<<r))return null
   const input=r?v.winners[r-1]:v.slots
   if(v.winners[r].some((k,j)=>k!==-1&&(!proper(k)||k!==input[j*2]&&k!==input[j*2+1])))return null
  }
  return v
 }
 function validSave(v,arr,strict=false){
  if(v===undefined)return true
  if(!v||v.v!==1||!proper(v.serial)||!proper(v.unlocked)||v.unlocked>=6||!Array.isArray(v.titles)||
     v.titles.length!==6||!v.titles.every(proper))return false
  return (!strict&&!v.run||v.run===null)||!!(v.run&&inspectRun(v.run,arr)&&v.serial===v.run.serial&&v.run.rank<=v.unlocked)
 }
 function book(){
  const v=data[key]
  return validSave(v,bag)?v??empty():null
 }
 function score(o){
  const a=abilities(o),mass=Number.isFinite(o.kg)?o.kg:82
  return .43*a[0]+.23*a[1]+.34*a[2]+clamp((mass-82)*.072,-3.2,4)
 }
 function shapes(o,a,b,c){
  const maxStat=limit(),t=x=>clamp(round(x),0,maxStat)
  const feet=t(b),stability=t(c)
  const calm=t(clamp((o.s?.[5]??30),0,69))
  const left=t(stability-2)
  o.s=[t(a),feet,left,feet,t((stability-.27*left-.045*calm)/.73),calm]
  return o
 }
 function randomRival(player){
  const o=gen(),ref=abilities(player),mass=Number.isFinite(player.kg)?player.kg:82
  o.kg=clamp(round(mass+(random()-.5)*34),58,136);o.shape=physique(o.kg)
  const offset=round((random()-.5)*15)
  const wanted=ref.map((a,i)=>a+offset+round((random()-.5)*(i===0?12:16)))
  shapes(o,...wanted)
  // Preserve archetype variety, but reject large effective gaps for very
  // specialized players or at the ends of the fixed stat range.
  if(abs(score(o)-score(player))>10.5)shapes(o,...ref.map((a,j)=>(a+wanted[j])*.5))
  o.xp=Number.isFinite(player.xp)?Math.max(0,Math.floor(player.xp)):0
  if(o.name===player.name)o.name=gen().name
  if(o.name===player.name)o.name+='（対戦相手）'
  if(kitReady())SLkit.attach(o)
  return SLRivalNames.assign(o,['quick',player.seed,data.wins],SLRivalNames.reserve([player]))
 }
 function seedMix(x){x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0}
 const roundCoin=n=>n.toLocaleString('ja-JP')
 const entrant=run=>run.status==='live'?bag[run.player]:validEntrant(run.entrant)?run.entrant:bag[run.player]
 const display=(run,n)=>n<0?null:n===0?entrant(run):run.rivals[n-1]
 const rivalLabel=(run,n)=>SLRivalNames.name(display(run,n))||'未定'
 function npcWinner(run,a,b,r,j){
  if(a<0||b<0||a===0||b===0)return -1
  const diff=score(display(run,a))-score(display(run,b))
  const p=clamp(.50+diff*.021,.18,.82)
  return seedMix(run.salt^((r+1)*31627+j*9467)) / 4294967296 < p ? a : b
 }
 function layer(run,r){return r===0?run.slots:run.winners[r-1]}
 function fill(run,r){
  const a=layer(run,r)
  for(let j=0;j<run.winners[r].length;j++)if(run.winners[r][j]<0){
   run.winners[r][j]=npcWinner(run,a[2*j],a[2*j+1],r,j)
  }
 }
 function rosterProtection(i){
  const run=book()?.run
  return run?.status==='live'&&run.player===i?'大会出場中':''
 }
 function remapRoster(next,gone,remap){
  const v=book()
  if(!v)return false
  const r=v.run
  if(!r||r.player===null)return true
  if(r.status==='live'&&gone.has(r.player))return false
  const player=gone.has(r.player)?null:remap(r.player)
  const historical=r.status==='live'?r.entrant:validEntrant(r.entrant)?r.entrant:entry(bag[r.player])
  if(player!==r.player||historical!==r.entrant)next[key]={...v,run:{...r,player,entrant:historical}}
  return true
 }
 function current(run){
  if(isCycle(run))return SLRoundRobin.current(run)
  if(!run||run.status!=='live')return null
  const a=layer(run,run.round),slot=a.indexOf(0)
  const j=Math.floor(slot/2),opponent=a[slot^1]
  return slot>=0&&opponent>0&&run.winners[run.round][j]===-1?{j,opponent}:null
 }
 function draft(rank,player,serial,count=7){
  const seen=new Set([bag[player].name])
  const [lo,hi]=ranges()[rank],salt=(random()*4294967296)>>>0
  const rivals=Array.from({length:count},(_,i)=>{
   let o=gen()
   for(let k=0;k<12&&seen.has(o.name);k++)o=gen()
   if(seen.has(o.name))o.name+='（'+(i+1)+'）'
   seen.add(o.name)
   const base=lo+(hi-lo)*(.19+.63*random())
   const aim=[0,1,2].map(j=>clamp(base+(random()-.5)*(j===0?10:12),lo,hi))
   shapes(o,...aim)
   o.xp=[0,1,1,3,6,6][rank]
   // Appearance traits stay procedural; near/late tiers carry similar caps.
   o.kg=clamp(round(o.kg+rank*.8),58,136);o.shape=physique(o.kg)
   if(kitReady()){
    const chess=cupKits[rank],offset=seedMix(salt^0x9175af10)%chess.length
    const [u,p]=chess[(i+offset)%chess.length]
    o.kit={v:1,u,p}
   }
   return o
  })
  const used=SLRivalNames.reserve([bag[player]])
  rivals.forEach((o,i)=>SLRivalNames.assign(o,['cup',rank,serial,salt,i],used))
  if(count===3)return SLRoundRobin.make({rank,serial,player,rivals,entrant:entry(bag[player]),cpuSeed:salt,cpuScores:rivals.map(score)})
  const slots=[0,1,2,3,4,5,6,7]
  for(let j=7;j>0;j--){const k=seedMix(salt+j*739)%(j+1);[slots[j],slots[k]]=[slots[k],slots[j]]}
  const run={serial,rank,player,entrant:entry(bag[player]),round:0,status:'live',salt,rivals,slots,winners:[[-1,-1,-1,-1],[-1,-1],[-1]]}
  fill(run,0)
  return run
 }
 function settle(next,won,drawn,grant=(p=>p)){
  const previous=active
  if(!previous)return {next:grant(next,false),detail:null}
  if(previous.kind==='random'){
   next=grant(next,false)
   const gain=won?randomCoins.win:drawn?randomCoins.draw:randomCoins.lose
   return {next:{...next,coins:data.coins+gain},detail:{kind:'random',gain,won,drawn}}
  }
  const v=book(),run=v?.run,pair=current(run)
  if(!pair||run.serial!==previous.serial||run.round!==previous.round||run.player!==id||
     pair.opponent!==previous.opponent||foe!==run.rivals[pair.opponent-1]){
   return {next:null,detail:{kind:'cup',bad:true,gain:0}}
  }
  if(isCycle(run)){
   const stepped=SLRoundRobin.advance(run,drawn?'D':won?'W':'L',pair)
   if(!stepped)return {next:null,detail:{kind:'cup',bad:true,gain:0}}
   const final=stepped.status!=='live',champion=stepped.champion,cupWon=final&&champion===0
   const titles=v.titles.slice(),unlocked=cupWon?Math.max(v.unlocked,Math.min(5,run.rank+1)):v.unlocked
   if(cupWon)titles[run.rank]++
   next=grant(next,cupWon)
   const gain=(won&&!drawn?winFor(run):0)+(cupWon?championFor(run):0),newRun=final?{...stepped,entrant:entry(next.bag[run.player]||bag[run.player])}:stepped
   return {next:{...next,coins:data.coins+gain,[key]:{...v,titles,unlocked,run:newRun}},detail:{kind:'cup',format:'league4',serial:run.serial,rank:run.rank,
    round:run.round,gain,won,drawn,final,cupWon,champion,unlocked:unlocked>v.unlocked}}
  }
  let gain=won&&!drawn?winFor(run):0,final=false
  const staged={...v,titles:v.titles.slice(),run:{...run,winners:run.winners.map(a=>a.slice())}},newRun=staged.run
  if(!drawn){
   newRun.winners[run.round][pair.j]=won?0:pair.opponent
   if(!won){
    newRun.status='lost';final=true
    for(let r=run.round;r<3;r++)fill(newRun,r)
   }else if(run.round===2){
    newRun.status='won';final=true;gain+=championFor(run)
    staged.titles[run.rank]++
    staged.unlocked=Math.max(v.unlocked,Math.min(5,run.rank+1))
   }else {newRun.round++;fill(newRun,newRun.round)}
  }
  next=grant(next,final&&won&&!drawn)
  if(final)newRun.entrant=entry(next.bag[run.player]||bag[run.player])
  return {next:{...next,coins:data.coins+gain,[key]:staged},detail:{kind:'cup',serial:run.serial,rank:run.rank,round:run.round,
   gain,won,drawn,final,cupWon:final&&won&&!drawn,unlocked:staged.unlocked>v.unlocked}}
 }
 function settled(out,ok){last=out.detail?{...out.detail,saved:ok}:null}
 function sessionIsValid(){
  if(active?.kind!=='cup')return true
  const run=book()?.run,pair=current(run)
  return !!(pair&&active.serial===run.serial&&active.round===run.round&&run.player===id&&active.opponent===pair.opponent&&foe===run.rivals[pair.opponent-1])
 }
 function practice(){active=null;last=null;origin='home'}
 function preFight(){
  if(sessionIsValid())return true
  toast('大会の進行を読み直してください。')
  return false
 }
 const html=s=>escapeFighter(s)
 function safe(){return !!(me()&&!noSave&&!pendingReceipt()&&!OjiChrome.paused())}
 function contestant(player,tag){
  return '<div class="leagueContestant"><small>'+html(tag)+'</small><strong>'+html(player.name)+'</strong>'+OjiXP.tag(player)+'</div>'
 }
 function detailsCard(o){
  const meters=abilities(o).map((v,i)=>'<span>'+stats[i]+'<b>'+v+'</b></span>').join('')
  const pc=OjiDesk.large(),key=String(Portrait.mapKey(o))
  // The atlas paints a model, not a photograph to show in a player card.
  const face=pc?'<svg class="leaguePortraitPending" viewBox="0 0 64 64" focusable="false"><circle cx="32" cy="25" r="11"/><path d="M10 58c1-12 10-19 22-19s21 7 22 19z"/></svg>':
   /^\d+(?:-\d+(?:-flush)?)?$/.test(key)?'<img src="portrait-'+key+'.webp" alt="" width="92" height="92" decoding="async">':''
  const measures=(Number.isFinite(o.cm)?'<span>'+o.cm+' cm</span>':'')+(Number.isFinite(o.kg)?'<span>'+o.kg+' kg</span>':'')
  return '<section class="leagueReadout leagueEntryTop" aria-label="戦闘用のおじの詳細">'+
   '<div class="leagueEntryIdentity"><div class="leagueEntryPortrait" aria-hidden="true">'+face+'<canvas width="128" height="128" hidden></canvas></div>'+
   '<div class="leagueEntryText"><div class="leagueReadoutLead"><div><small>戦闘用のおじ</small><strong>'+boardNamed(o)+'</strong></div>'+tier(o)+'</div>'+
   '<div class="leagueReadoutBio"><span>'+html(o.job||'')+'</span>'+OjiXP.tag(o,'leagueEntryLevel')+measures+'</div></div></div>'+
   '<div class="leagueReadoutStats">'+meters+'</div>'+matchQuickSkill(o)+
   btn('<span aria-hidden="true">⇄</span>戦闘用のおじを変える','SLleague.change()','leagueEntryChange')+'</section>'
 }
 function paintEntryPortrait(o){
  const canvas=ui.querySelector('.leagueEntryPortrait canvas')
  if(!canvas?.getContext)return
  const pc=OjiDesk.large()
  const retry=pc?[60,120,240,480,750,1000,1500]:[180,180]
  let attempt=0
  const draw=()=>{
   if(mode!=='league'||!canvas.isConnected||me()!==o)return
   try{
    if(ringScene.roomProfilePortrait(o,canvas,pc)){canvas.hidden=false;canvas.parentElement.classList.add('rendered');return}
   }catch{} // Rendering is optional; the accessible name and stats are always present.
   if(attempt<retry.length)setTimeout(draw,retry[attempt++])
  }
  draw()
 }
 function screen(m,title,back,body,buttons=''){
  start(m,'<section class="leagueFlow">'+matchNavHeader(title,back)+'<div class="leagueDeck"><div class="leaguePanel" role="region" aria-label="'+title+'" tabindex="0">'+body+'</div>'+
   (buttons?'<nav class="leagueActions" aria-label="'+title+'の操作">'+buttons+'</nav>':'')+'</div></section>')
 }
 function menu(){
  if(!safe())return
  if(['home','list','profile','scout'].includes(mode))origin=mode==='list'&&changing?changing:mode
  changing=null
  if(mode!=='result')last=null
  active=null
  const v=book(),run=v?.run,progress=run?.status==='live'?'<span class="leagueLive">'+chr(run.rank)+' '+stageName(run)+' 進行中</span>':''
  const player=me()
  screen('league','対戦','SLleague.back',detailsCard(player)+
   '<div class="leagueModes">'+
   btn('<strong>ランダムバトル</strong><span>実力が近い相手と1試合。勝利で'+randomCoins.win+'コイン、引き分け・負けで'+randomCoins.draw+'コイン。</span>','SLleague.random()','leagueMode')+
   btn('<strong>地下闘技大会</strong><span>DからSSまで。8人のトーナメント。3連勝で優勝です。</span>'+progress,'SLleague.ranks()','leagueMode cup')+
   '</div>'+matchControlsHelp())
  paintEntryPortrait(player)
 }
 // v86: change the entrant from the match menu. The roster's "このおじで対戦へ" comes
 // back here, and the match menu's back button still returns to where it was opened.
 function change(){
  if(mode!=='league'||!safe())return
  changing=origin
  list()
 }
 function back(){
  if(mode!=='league'||OjiChrome.paused())return
  const dest=origin;origin='home'
  if(dest==='scout')scout()
  else if(dest==='list')list()
  else if(dest==='profile')profile()
  else home()
 }
 function ranks(){
  if(!safe()||!['league','cup-ranks','cup-bracket','result'].includes(mode))return
  active=null
  const v=book(),run=v?.run
  if(!v){
   screen('cup-ranks','地下闘技大会','SLleague.menu','<p>大会の保存形式を読み込めません。保存は変更していません。</p>');return
  }
  const resume=run?.status==='live'?btn('進行中の'+chr(run.rank)+'へ ›','SLleague.bracket()','leagueResume big'):''
  const previous=run&&run.status!=='live'?btn('前回の大会結果','SLleague.bracket()','leaguePrevious'):''
  const items=cups.map((r,i)=>{
   const held=run?.status==='live',ok=i<=v.unlocked&&!held
   const status=i>v.unlocked?'解放前':v.titles[i]?'優勝 '+v.titles[i]+' 回':held?'大会進行中':'出場可能'
   const signed=held&&run.rank===i, top=signed?championFor(run):prizes[i], match=signed?winFor(run):cupWins[i]
   return '<button type="button" class="leagueRank'+(ok?'':' locked')+'" '+'aria-label="'+chr(i)+'。'+status+'。優勝賞金'+roundCoin(top)+'コイン'+(match?'。1勝 '+roundCoin(match)+'コイン':'')+'" '+(ok?'onclick="SLleague.startCup('+i+')"':'disabled')+'><b aria-hidden="true">'+r+'</b><span><strong>'+chr(i)+'</strong><small>'+status+'</small></span><span><small>優勝賞金</small><strong>'+roundCoin(top)+' コイン</strong>'+(match?'<small>1勝 ＋'+roundCoin(match)+' コイン</small>':'')+'</span></button>'
  }).join('')
  const signed=run?.status==='live'?entrant(run):me()
  screen('cup-ranks','地下闘技大会','SLleague.menu',contestant(signed,'大会の出場おじ')+
   '<p class="leagueRule"><b>8人トーナメント・3連勝で優勝</b><span>時間無制限で決着まで。負けたらその大会は終了。1勝ごとにコイン、優勝で次のランクを解放。</span></p>'+
   (run?.status==='live'&&run.coinPlan!==1?'<p class="tableNotes">進行中の大会は予約時の賞金です。新しい報酬は次回から適用します。</p>':'')+
   (run?.status==='live'&&isCycle(run)?'<p class="tableNotes">進行中の大会だけ、4人総当たりのまま続けます。</p>':'')+
   '<div class="leagueRanks">'+items+'</div>'+rewards(v),resume||previous)
 }
 // v90: the champion rewards live here, on the cup page, instead of a shop tab.
 function rewards(v){
  const S=typeof OjiShopStore!=='undefined'?OjiShopStore:null
  if(!S)return ''
  const art=id=>'<img src="shop-thumbs/'+id+'.webp" alt="" width="72" height="56" loading="lazy" decoding="async">'
  const rows=cups.map((c,i)=>{
   const list=S.list.filter(o=>o.method==='rank'&&o.rank===c)
   if(!list.length)return ''
   const got=v.titles[i]>0
   return '<li class="cupReward'+(got?' got':'')+(i>v.unlocked?' locked':'')+'"><b class="cupRewardRank">'+c+'</b><span class="cupRewardArt">'+list.map(o=>art(o.id)).join('')+'</span>'+
    '<span class="cupRewardText"><strong>'+list.map(o=>html(o.name)).join('<br>')+'</strong><small>'+(got?'獲得済み':c+'ランク優勝で獲得')+'</small></span></li>'
  }).join('')
  return '<section class="cupRewards" aria-label="優勝報酬"><h3>報酬</h3><p>各ランクで初めて優勝すると、もらえる特別な品物です。お店には並びません。</p><ol>'+rows+'</ol></section>'
 }
 function startCup(rank){
  if(!safe()||mode!=='cup-ranks'||!proper(rank)||rank>=6)return
  const v=book();if(!v||v.run?.status==='live'||rank>v.unlocked||v.serial>=Number.MAX_SAFE_INTEGER-1)return
  // v90: back to the 8-player knockout (the format the cup had before the
  // round robin). Coins per win and the champion prize are unchanged.
  const serial=v.serial+1,run={...draft(rank,id,serial,7),coinPlan:1},next={...data,[key]:{...v,serial,run}}
  if(!commit(next))return
  data=next
  bracket()
 }
 function pairRow(run,r,j){
  const input=layer(run,r),pair=[input[j*2],input[j*2+1]],win=run.winners[r][j]
  const currentPair=run.status==='live'&&run.round===r&&pair.includes(0)
  const label=n=>'<span class="'+(n===0?'leagueOwn ':'')+(win>=0&&n===win?'leagueWon':'')+'" title="'+html(rivalLabel(run,n))+'">'+html(rivalLabel(run,n))+
   (n===0?'<small>自分</small>':'')+(n===win&&n>=0?'<small>勝ち</small>':'')+'</span>'
  return '<li'+(currentPair?' class="leagueCurrentMatch"':'')+'>'+label(pair[0])+'<i aria-hidden="true">VS</i>'+label(pair[1])+'</li>'
 }
 function cycleTable(run,compact=false){
  const rows=SLRoundRobin.table(run).sort((a,b)=>b.points-a.points||a.id-b.id),cap=compact?'戦績速報':'現在の順位と戦績'
  const position=(x)=>1+rows.filter(y=>y.points>x.points).length
  const line=x=>{
   const p=rivalLabel(run,x.id),part=x.id===0?' <small>自分</small>':''
   const row=run.status==='live'?x.played>0&&position(x)===1:SLRoundRobin.winner(run)===x.id
   return '<tr class="'+(x.id===0?'leagueMine ':'')+(row?'leagueLeader':'')+'"><td>'+(x.played?position(x):'—')+'</td><th scope="row" title="'+html(p)+'">'+html(p)+part+
    '</th><td>'+x.points+'</td><td>'+x.w+'</td><td>'+x.d+'</td><td>'+x.l+'</td></tr>'
  }
  return '<table class="leagueTable'+(compact?' compact':'')+'" aria-label="'+cap+'"><thead><tr><th scope="col">位</th><th scope="col">おじ</th><th scope="col">点</th><th scope="col">勝</th><th scope="col">分</th><th scope="col">負</th></tr></thead><tbody>'+
   rows.map(line).join('')+'</tbody></table>'
 }
 function cycleFixtures(run){
  const games=SLRoundRobin.fixtures(run)
  const show=(q,playoff=false)=>{
   const a=rivalLabel(run,q.a),b=rivalLabel(run,q.b)
   const label=q.outcome==='W'?'左の勝ち':q.outcome==='L'?'右の勝ち':q.outcome==='D'?'引き分け':'未対戦'
   return '<div class="cycleFixture'+(q.a===0?' cycleOwner':'')+'" aria-label="'+html((playoff?'優勝決定戦、':'')+a+' 対 '+b+'、'+label)+'"><span title="'+html(a)+'">'+html(a)+
    '</span><b>'+html(label)+'</b><span title="'+html(b)+'">'+html(b)+'</span></div>'
  }
  const base=Array.from({length:3},(_,i)=>'<section class="cycleFixtures" aria-label="第'+(i+1)+'試合"><b>第'+(i+1)+'試合</b>'+
    games.filter(q=>q.round===i).map(q=>show(q)).join('')+'</section>').join('')
  const q=run.playoff
  return base+(q?'<section class="cycleFixtures" aria-label="優勝決定戦"><b>優勝決定戦</b>'+show({a:q.pair[0],b:q.pair[1],outcome:q.outcome},true)+'</section>':'')
 }
 function tieNote(run){
  if(run.round!==3||!run.playoff)return ''
  const v=SLRoundRobin.top(run)
  if(v.tied.length<3)return ''
  const names=ids=>ids.map(i=>html(rivalLabel(run,i))).join('、')
  return '<p class="cycleResolve">首位が'+v.tied.length+'人同点。決定戦：'+names(v.selected)+'。'+
   (v.lotUsed?'同点組内の勝ち点と勝利数でも並んだため、抽選で選出。抽選順：'+names(v.lot.filter(i=>v.tied.includes(i)))+'。':'同点組内の勝ち点、次に勝利数で選出。')+'</p>'
 }
 function showCycle(run){
  const pass=current(run),mine=entrant(run),win=SLRoundRobin.winner(run)
  const state=run.status==='won'?'優勝・賞金 '+roundCoin(championFor(run))+' コイン':
   run.status==='drawn'?'決定戦も引き分け・優勝者なし':run.status==='lost'?'大会終了・優勝 '+rivalLabel(run,win):'次は '+stageName(run)
  const who=pass?'<span>対戦相手：'+html(rivalLabel(run,pass.opponent))+'</span>':''
  const panel=contestant(mine,'大会の出場おじ')+'<div class="leagueBracketLead"><strong>'+html(state)+'</strong>'+who+'</div>'+
   '<h3 class="leagueStackTitle">順位表</h3>'+cycleTable(run)+tieNote(run)+
   '<details class="tableNotes"><summary>試合ごとの戦績とルール</summary><p>全6試合。勝ち2点・引き分け1点・負け0点。首位同点なら優勝決定戦を1試合だけ実施。3人以上の場合は同点組内の勝ち点、勝利数、必要に応じて抽選で2人を選びます。決定戦も同点なら優勝者・賞金・解放はありません。</p>'+cycleFixtures(run)+'</details>'
  const action=pass?btn((id!==run.player?html(mine.name)+'で再開':stageName(run)+'の対戦へ')+' ›','SLleague.cupMatch()','big'):
   btn('ランク選択へ ›','SLleague.ranks()','big')
  screen('cup-bracket',chr(run.rank)+'の順位表','SLleague.ranks',panel,action)
 }

 // v90: the knockout drawn as a tree with each player's face, like a TV
 // bracket: eight faces in a row, lines that turn gold as players advance,
 // the player's own path in orange up to the crown.
 const X=i=>50+100*i, mid=(a,b)=>(a+b)/2
 const C1=j=>mid(X(2*j),X(2*j+1)), C2=k=>mid(C1(2*k),C1(2*k+1))
 // Heights in the same 800-wide space: leaves at the bottom, the crown above Y4.
 const TH=400,Y1=330,Y2=255,Y3=180,Y4=128
 function shown(run,r,j){const w=run.winners[r][j];return w>=0&&(run.status!=='live'||r<run.round)?w:-1}
 function treeView(run,fresh){
  const live=run.status==='live',pass=current(run)
  const out=new Set() // players who lost a match that is shown
  for(let r=0;r<3;r++)for(let j=0;j<run.winners[r].length;j++){
   const w=shown(run,r,j),a=layer(run,r)
   if(w>=0)for(const n of [a[2*j],a[2*j+1]])if(n>=0&&n!==w)out.add(n)
  }
  // Where the player stands: the node they last reached (0 leaf, 1 R1, 2 R2, 3 champion).
  let reach=0;for(let r=0;r<3;r++)if(shown(run,r,run.winners[r].findIndex((_,j)=>layer(run,r)[2*j]===0||layer(run,r)[2*j+1]===0))===0)reach=r+1
  const segs=[]
  const seg=(d,owner,won,r)=>{
   const mine=owner===0,cls=won?(mine?'cupMine':'cupWin'):'cupIdle'
   segs.push('<path class="'+cls+(won&&mine&&fresh&&r===fresh.round?' cupFresh':'')+'" d="'+d+'"/>')
  }
  run.slots.forEach((n,i)=>seg('M'+X(i)+' '+TH+'V'+Y1+'H'+C1(i>>1),n,shown(run,0,i>>1)===n&&n>=0,0))
  for(let j=0;j<4;j++){const n=shown(run,0,j);seg('M'+C1(j)+' '+Y1+'V'+Y2+'H'+C2(j>>1),n,n>=0&&shown(run,1,j>>1)===n,1)}
  for(let k=0;k<2;k++){const n=shown(run,1,k);seg('M'+C2(k)+' '+Y2+'V'+Y3+'H400',n,n>=0&&shown(run,2,0)===n,2)}
  const champ=shown(run,2,0)
  seg('M400 '+Y3+'V'+Y4,champ,champ>=0,3)
  // The road still ahead of the player, dashed, so it reads as "this many wins to the crown".
  let ahead=''
  if(live&&!out.has(0)){
   const leaf=run.slots.indexOf(0),j=leaf>>1,k=j>>1
   const parts=['M'+X(leaf)+' '+TH+'V'+Y1+'H'+C1(j),'M'+C1(j)+' '+Y1+'V'+Y2+'H'+C2(k),'M'+C2(k)+' '+Y2+'V'+Y3+'H400','M400 '+Y3+'V'+Y4]
   ahead=parts.slice(reach).map(d=>'<path class="cupAhead" d="'+d+'"/>').join('')
  }
  const at=pass?[[C1,Y1],[C2,Y2],[()=>400,Y3]][run.round]:null
  const node=at?(()=>{const x=at[0](pass.j>>0),y=at[1];return '<g class="cupNext"><circle cx="'+x+'" cy="'+y+'" r="13"/><text x="'+x+'" y="'+(y+4.5)+'">VS</text></g>'})():''
  const svg='<svg class="cupLines" viewBox="0 0 800 '+TH+'" aria-hidden="true" focusable="false">'+segs.join('')+ahead+node+'</svg>'
  const face=(n,cls,tag)=>'<span class="cupFace'+cls+'"><canvas width="84" height="96" data-cup-face="'+n+'"></canvas>'+(tag?'<b>'+tag+'</b>':'')+'</span>'
  const crown='<div class="cupCrown'+(champ>=0?' decided'+(champ===0?' mine':''):'')+'" aria-hidden="true">'+(champ>=0?face(champ,'',''):
   '<svg viewBox="0 0 48 48"><path d="M8 34 5 15l11 9 8-14 8 14 11-9-3 19z"/><path d="M9 39h30"/></svg>')+'</div>'
  // v90: under each face only the surname fits; when two entrants share one,
  // add the first letter of the given name so they can be told apart.
  const parts=n=>String(rivalLabel(run,n)).split(/[\s\u3000]+/),seen={}
  run.slots.forEach(n=>{const f=parts(n)[0];seen[f]=(seen[f]||0)+1})
  const shortName=n=>{const [f,g='']=parts(n);return seen[f]>1?f+g.slice(0,1):f}
  const leaves=run.slots.map(n=>{
   const me=n===0,foe=pass&&n===pass.opponent,lost=out.has(n),name=rivalLabel(run,n)
   const cls=(me?' me':'')+(foe?' foe':'')+(lost?' out':'')+(champ===n&&n>=0?' champ':'')
   return '<li class="cupLeaf'+cls+'" aria-label="'+html(name+(me?'（自分）':'')+(foe?'（次の相手）':'')+(lost?'（敗退）':''))+'">'+face(n,'',me?'自分':foe?'相手':'')+'<span class="cupName" title="'+html(name)+'">'+html(shortName(n))+'</span></li>'
  }).join('')
  return '<div class="cupTree"><div class="cupStage">'+crown+svg+'</div><ol class="cupLeaves">'+leaves+'</ol></div>'
 }
 function paintTree(run){
  // A finished cup keeps only the player's name and level; their face comes
  // from the roster while they are still in it, otherwise the silhouette stays.
  const faceOf=n=>n===0?(proper(run.player)&&bag[run.player]||null):display(run,n)
  const list=[0,1,2,3,4,5,6,7].map(faceOf).filter(Boolean)
  try{ringScene.prefaces?.(list)}catch{}
  let tries=0
  const paint=()=>{
   if(mode!=='cup-bracket')return
   let left=0
   for(const c of ui.querySelectorAll('canvas[data-cup-face]')){
    if(c.dataset.done)continue
    let ok=false
    const who=faceOf(+c.dataset.cupFace)
    if(!who){c.dataset.done='1';continue}
    try{ok=ringScene.recruitMiniPortrait(who,c)}catch{}
    // A face drawn in the same frame the fight scene is torn down can come out
    // empty; check the middle of the picture and paint it again if so.
    if(ok)try{const d=c.getContext('2d').getImageData(c.width>>2,c.height>>2,c.width>>1,c.height>>1).data;let a=0;for(let i=3;i<d.length;i+=16)a+=d[i];ok=a>0}catch{}
    if(ok){c.dataset.done='1';c.parentElement.classList.add('ready')}else left++
   }
   if(left&&tries<14)setTimeout(paint,[60,120,200,300,400,500,650,800,1000,1200,1500,1800,2200,2600][tries++])
  }
  paint()
 }
 function treeLead(run,pass){
  const left=3-run.round
  if(run.status==='won')return ['優勝！ 賞金 '+roundCoin(championFor(run))+' コイン','3連勝でトーナメントを制覇しました。']
  if(run.status==='lost'){const w=run.winners[2][0];return [rounds[run.round]+'で敗退',w>=0?'優勝は '+rivalLabel(run,w)+'。':'']}
  return [rounds[run.round]+(run.round?'に進出！':'から'),'あと'+left+'勝で優勝'+(pass?'。次の相手は '+rivalLabel(run,pass.opponent)+'。':'。')]
 }
 function bracket(){
  if(!safe()||!['cup-ranks','cup-bracket','vs','result'].includes(mode))return
  const run=book()?.run
  if(!run){ranks();return}
  active=null
  if(isCycle(run)){showCycle(run);return}
  const pass=current(run),mine=entrant(run)
  const fresh=mode==='result'&&last?.kind==='cup'&&last.saved&&last.won&&!last.drawn&&last.serial===run.serial?{round:last.round}:null
  const [head,sub]=treeLead(run,pass)
  const panel=contestant(mine,'大会の出場おじ')+
   '<div class="leagueBracketLead cupLead'+(run.status==='won'?' won':run.status==='lost'?' lost':'')+'"><strong>'+html(head)+'</strong><span>'+html(sub)+'</span></div>'+treeView(run,fresh)+
   '<p class="cupRule">時間無制限・負けたら終了。'+(winFor(run)?'1勝ごとに ＋'+roundCoin(winFor(run))+' コイン、':'')+'優勝で '+roundCoin(championFor(run))+' コイン。</p>'
  const action=pass?btn((id!==run.player?html(mine.name)+'で再開':'試合に進む')+' ›','SLleague.cupMatch()','big'):
   btn('次の大会へ','SLleague.ranks()')+btn('おじリウムへ ›','home()','big')/* v90: same order as the result screen */
  screen('cup-bracket',chr(run.rank)+' トーナメント','SLleague.ranks',panel,action)
  paintTree(run)
 }
 function cupMatch(){
  if(!safe()||!['cup-bracket','result'].includes(mode)||mode==='result'&&last?.kind!=='cup')return
  const run=book()?.run,pair=current(run)
  if(!pair){bracket();return}
  const selected=OjiShopStore.selectEntrant(data,run.player,id)
  if(!selected.ok){toast(OjiShop.reason(selected.why));return}
  if(selected.next!==data){if(!commit(selected.next))return;data=selected.next;bag=data.bag;id=run.player}
  active={kind:'cup',format:run.format,serial:run.serial,round:run.round,rank:run.rank,opponent:pair.opponent}
  last=null;foe=run.rivals[pair.opponent-1];matchOrigin={route:'cup-bracket'}
  versus(true);if(selected.evicted>=0)roomSwapNotice(selected.evicted)
 }
 function quick(){
  if(!safe()||!['league','result'].includes(mode))return
  active={kind:'random'};last=null;foe=randomRival(me());matchOrigin={route:'league'}
  versus(true)
 }
 function cupLabel(){return active?.kind==='cup'?chr(active.rank)+'・'+stageName(active):''}
 function header(){return cupLabel()||(active?.kind==='random'?'ランダムバトル':'')}
 function rewardPreview(){
  if(active?.kind==='random')return '勝利 ＋'+randomCoins.win+'コイン ／ 引き分け・敗北 ＋'+randomCoins.draw+'コイン'
  if(active?.kind==='cup'){
   const run=book()?.run
   if(!run||run.serial!==active.serial||!sessionIsValid())return ''
   const each=winFor(run)
   return (each?'勝利 ＋'+roundCoin(each)+'コイン ／ ':'')+'優勝賞金 '+roundCoin(championFor(run))+'コイン'+(run.coinPlan===1?'':'（予約時の条件）')
  }
  return ''
 }
 function wonCard(){
  if(last?.kind!=='cup')return ''
  if(last.format==='league4'){
   const run=book()?.run
   const msg=!last.saved?'結果は保存されませんでした。同じ試合から再開できます。':last.cupWon?'優勝！ '+(last.unlocked?chr(last.rank+1)+'を解放しました。':''):
    last.final?(run?.status==='drawn'?'決定戦も引き分け。今大会は優勝者なし。':'大会終了・優勝 '+rivalLabel(run,last.champion)):
    (run?.round===3?'同点につき優勝決定戦へ。':'戦績を記録しました。次は '+stageName(run))
   return '<div class="leagueAfterBout leagueAfterBoutCycle"><small>'+html(chr(last.rank)+'・'+stageName(last,last.round))+'</small><strong>'+html(msg)+'</strong>'+
    (last.saved&&isCycle(run)?cycleTable(run,true):'')+'</div>'
  }
  const msg=!last.saved?'大会の結果は未保存です。同じ対戦からやり直せます。':last.drawn?'引き分け。同じ組み合わせで再戦します。':last.final?(last.won?'優勝！ '+(last.unlocked?chr(last.rank+1)+'を解放しました。':''):'この大会は敗退です。'):rounds[last.round+1]+'へ進出！ あと'+(2-last.round)+'勝で優勝'
  return '<div class="leagueAfterBout"><small>'+html(last.bad?'地下闘技大会':chr(last.rank)+'・'+rounds[last.round])+'</small><strong>'+html(msg)+'</strong></div>'
 }
 function resultNav(invite){
  if(last?.kind==='cup'){
   // v90: after a cup bout. While the cup goes on, the bracket shows how far the
   // player got and holds the button for the next match. Once it is over:
   // left 次の大会へ, right おじリウムへ. The ranking table is already on screen.
   const r=book()?.run,go=current(r)
   if(go&&(!last.saved||last.drawn))return row(btn(isCycle(r)?'順位表':'トーナメント表','SLleague.bracket()')+btn('同じ試合へ','SLleague.cupMatch()','big'))
   if(go)return row(btn('おじリウムへ','home()')+btn((isCycle(r)?'順位表':'トーナメント表')+'へ ›','SLleague.bracket()','big'))
   return row(btn('次の大会へ','SLleague.ranks()')+btn('おじリウムへ ›','home()','big'))
  }
  if(last?.kind==='random'&&!invite)return row(btn('おじ名簿','list()')+btn('再戦','fight(false)')+btn('次の相手','SLleague.random()','big'))
  return null
 }
 function resultCoins(){return last?.gain??null}
 return {menu,back,change,random:quick,ranks,startCup,bracket,cupMatch,header,cupLabel,practice,preFight,settle,settled,resultCoins,wonCard,resultNav,rewardPreview,
   venue:()=>active?.kind==='cup'?'underground':'standard',
   isCup:()=>active?.kind==='cup',menuMode:m=>['league','cup-ranks','cup-bracket'].includes(m),
   validSave,rosterProtection,remapRoster,draft,score,randomRival,config:()=>({cups:cups.slice(),prizes:prizes.slice(),cupWins:cupWins.slice(),previousPrizes:previousPrizes.slice(),ranges:ranges().map(a=>a.slice()),randomCoins})}
})()
