/* Four-person round robin. No DOM, random draws, coin writes, or dependency on saved bracket v1. */
const SLRoundRobin=(()=>{
 'use strict'
 const schedule=Object.freeze([
  Object.freeze([1,2,3]),Object.freeze([2,1,3]),Object.freeze([3,1,2])
 ]) // [owner opponent, CPU left, CPU right]
 const W='W',D='D',L='L', pts={W:[2,0],D:[1,1],L:[0,2]}
 const uint=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max
 const has=x=>x===W||x===D||x===L
 const mix=x=>{x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0}
 const unit=(seed,salt)=>mix(seed^salt)/4294967296
 function sim(seed,scores,a,b,salt) {
  const f=unit(seed,salt),d=Math.min(24,Math.abs(scores[a-1]-scores[b-1]))
  const tie=.135-.004*d,p=Math.max(.17,Math.min(.83,.5+.018*(scores[a-1]-scores[b-1])))
  return f<tie?D:(f-tie)/(1-tie)<p?W:L
 }
 function order(seed){
  const a=[0,1,2,3]
  for(let i=3;i>0;i--){let k=Math.floor(unit(seed,0x4e1825ab+i*7559)*(i+1));[a[k],a[i]]=[a[i],a[k]]}
  return a
 }
 function make({rank,serial,player,rivals,entrant,cpuSeed,cpuScores}){
  const run={format:'league4',rank,serial,player,entrant,rivals,cpuSeed,cpuScores,round:0,status:'live',results:[],playoff:null,champion:null}
  if(!valid(run))throw new Error('Invalid league4 event')
  return run
 }
 function fixtures(run){
  return schedule.flatMap(([opp,a,b],i)=>[{round:i,a:0,b:opp,outcome:run.results[i]?.own??null},{round:i,a,b,outcome:run.results[i]?.cpu??null}])
 }
 function calc(run){
  const rows=Array.from({length:4},(_,id)=>({id,points:0,w:0,d:0,l:0,played:0})), games=fixtures(run)
  for(const {a,b,outcome:r} of games){
   if(!has(r))continue
   const left=rows[a],right=rows[b],p=pts[r]
   left.points+=p[0];right.points+=p[1];left.played++;right.played++
   if(r===D){left.d++;right.d++}else if(r===W){left.w++;right.l++}else{left.l++;right.w++}
  }
  return {rows,games}
 }
 function table(run){
  const {rows}=calc(run),lots=order(run.cpuSeed)
  return rows.sort((a,b)=>b.points-a.points||lots.indexOf(a.id)-lots.indexOf(b.id))
 }
 function top(run){
  const {rows,games}=calc(run),p=Math.max(...rows.map(x=>x.points)), tied=rows.filter(x=>x.points===p).map(x=>x.id)
  if(tied.length<=2)return {tied,selected:tied.slice(),mini:null,lot:order(run.cpuSeed)}
  const mini=Array(4).fill(0),lot=order(run.cpuSeed)
  for(const {a,b,outcome} of games)if(tied.includes(a)&&tied.includes(b)&&has(outcome)){
   mini[a]+=pts[outcome][0];mini[b]+=pts[outcome][1]
  }
  const ranked=tied.slice().sort((a,b)=>mini[b]-mini[a]||rows[b].w-rows[a].w||lot.indexOf(a)-lot.indexOf(b))
  const lotUsed=mini[ranked[1]]===mini[ranked[2]]&&rows[ranked[1]].w===rows[ranked[2]].w
  return {tied,selected:ranked.slice(0,2),mini,lot,lotUsed}
 }
 function resolve(run,champion) {
  return {...run,status:champion===0?'won':champion===null?'drawn':'lost',champion}
 }
 function bracketFinish(run){
  const {selected}=top(run)
  if(selected.length===1)return resolve(run,selected[0])
  // If player qualifies, the scheduled playoff is a real fight. Left = owner.
  const pair=selected.includes(0)?[0,selected.find(i=>i!==0)]:selected.slice()
  const withPlayoff={...run,playoff:{pair,outcome:null}}
  if(pair[0]===0)return withPlayoff
  const outcome=sim(run.cpuSeed,run.cpuScores,pair[0],pair[1],0x52e051af)
  return resolve({...withPlayoff,playoff:{pair,outcome}},outcome===D?null:pair[outcome===W?0:1])
 }
 function derived(run){
  const state={...run,status:'live',champion:null,playoff:null}
  if(run.round!==3)return state
  const setup=bracketFinish(state)
  if(setup.status!=='live'||!setup.playoff||!has(run.playoff?.outcome))return setup
  const {pair}=setup.playoff,r=run.playoff.outcome
  return resolve({...setup,playoff:{pair,outcome:r}},r===D?null:pair[r===W?0:1])
 }
 function valid(r){
  if(!r||r.format!=='league4'||!uint(r.serial)||!uint(r.rank,5)||!uint(r.cpuSeed,0xffff_ffff)||
    !uint(r.round,3)||!(uint(r.player)||r.player===null&&r.status!=='live')||
    !r.entrant||typeof r.entrant.name!=='string'||!Number.isFinite(r.entrant.xp)||r.entrant.xp<0||
    !Array.isArray(r.rivals)||r.rivals.length!==3||!r.rivals.every(x=>x&&typeof x.name==='string'&&Array.isArray(x.s)&&x.s.length===6&&x.s.every(Number.isFinite))||
    !Array.isArray(r.cpuScores)||r.cpuScores.length!==3||!r.cpuScores.every(x=>Number.isFinite(x)&&x>=0&&x<=250)||
    !Array.isArray(r.results)||r.results.length!==r.round)return false
  if(!r.results.every((row,i)=>row&&has(row.own)&&row.cpu===sim(r.cpuSeed,r.cpuScores,schedule[i][1],schedule[i][2],0x4e18dca7+18373*i)))return false
  const check=derived(r)
  if(check.status!==r.status||check.champion!==r.champion)return false
  if(check.playoff===null)return r.playoff===null
  const p=r.playoff,q=check.playoff
  return !!p&&Array.isArray(p.pair)&&p.pair.length===2&&p.pair[0]===q.pair[0]&&p.pair[1]===q.pair[1]&&p.outcome===q.outcome
 }
 function current(r){
  if(!valid(r)||r.status!=='live')return null
  if(r.round===3)return {opponent:r.playoff.pair[1],round:3,tiebreak:true}
  return {opponent:schedule[r.round][0],round:r.round,tiebreak:false}
 }
 function advance(r,outcome,expect=null){
  const live=current(r)
  if(!live||!has(outcome)||expect&&(expect.round!==live.round||expect.opponent!==live.opponent))return null
  if(live.tiebreak){
   const pair=r.playoff.pair
   return resolve({...r,playoff:{pair,outcome}},outcome===D?null:pair[outcome===W?0:1])
  }
  const i=r.round,[,a,b]=schedule[i]
  const delta={...r,round:i+1,results:r.results.concat({own:outcome,cpu:sim(r.cpuSeed,r.cpuScores,a,b,0x4e18dca7+18373*i)})}
  return i===2?bracketFinish(delta):delta
 }
 return Object.freeze({make,valid,current,advance,fixtures,table,top,order,winner:r=>valid(r)?r.champion:null})
})()
