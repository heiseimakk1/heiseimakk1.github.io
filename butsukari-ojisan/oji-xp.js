/* Match XP presentation and one settlement-linked tournament award. No separate save path. */
const OjiXP=(()=>{
 'use strict'
 const WIN=1,CHAMPION=2,UPSET=1,GAP=15,cap=()=>LEVEL_XP.length-1
 const whole=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(Number(v)))):0
 function at(value){
  const total=whole(value),upper=cap()
  let i=upper;while(i>0&&total<LEVEL_XP[i])i--
  if(i===upper)return {i,level:i+1,total,done:true,count:1,span:1,remaining:0,ratio:1}
  const low=LEVEL_XP[i],span=LEVEL_XP[i+1]-low,count=total-low
  return {i,level:i+1,total,done:false,count,span,remaining:span-count,ratio:count/span}
 }
 const data=o=>at(o?.xp)
 const percent=x=>(Math.max(0,Math.min(1,x))*100).toFixed(1)+'%'
 const levelText=x=>'Lv.'+x.level
 const stepText=x=>x.done?'MAX':x.count+'/'+x.span
 const accessible=o=>{const x=data(o);return 'レベル'+x.level+(x.done?'、上限':'、レベル'+(x.level+1)+'までの経験値 '+x.count+' / '+x.span)}
 function tag(o,extra=''){
  const x=data(o)
  return '<span class="ojiXpMini'+(extra?' '+extra:'')+'" role="img" aria-label="'+accessible(o)+'" title="'+(x.done?'レベル上限':'次のレベルまであと '+x.remaining+' 経験値')+'" data-xp-max="'+(+x.done)+'">'+
   '<span class="ojiXpMiniLine" aria-hidden="true"><span>'+levelText(x)+'</span><span class="ojiXpMiniCount">'+stepText(x)+'</span></span>'+
   '<span class="ojiXpTrack" aria-hidden="true"><span style="--xp-fill:'+percent(x.ratio)+'"></span></span></span>'
 }
 function profileLine(o){
  const x=data(o)
  return x.done?'レベル上限に到達':'次のレベルまであと '+x.remaining+' XP'
 }
 function opponentQuote(player,rival,score,starter=false){
  const total=data(player).total
  if(starter||!player||!rival||typeof score!=='function'||Number.MAX_SAFE_INTEGER-total<WIN+UPSET)return Object.freeze({gap:null,eligible:false,extra:0})
  const own=score(player),away=score(rival),gap=Number.isFinite(own)&&Number.isFinite(away)?away-own:null
  const eligible=gap!==null&&gap+1e-9>=GAP
  return Object.freeze({gap,eligible,extra:eligible?UPSET:0})
 }
 function apply(next,index,won,cupWon,quote=null){
  if(!next||!Number.isInteger(index)||!next.bag?.[index])return {next,info:null}
  const actor=next.bag[index],old=data(actor)
  // Lv.10 caps the displayed level and training, not the signed raw XP counter.
  let left=Number.MAX_SAFE_INTEGER-old.total
  const battle=Math.min(won?WIN:0,left);left-=battle
  const upset=Math.min(won&&quote?.eligible&&quote.extra===UPSET?UPSET:0,left);left-=upset
  const champ=Math.min(cupWon?CHAMPION:0,left)
  const credit=battle+upset+champ,hit=at(old.total+credit)
  if(credit){
   next={...next,bag:next.bag.map((p,i)=>i===index?{...p,xp:hit.total}:p)}
   if(hit.level>old.level)next.trainingInvite={id:index,level:hit.i}
  }
  return {next,info:{old,hit,credit,battle,upset,champ}}
 }
 function segments(old,hit){
  const a=[]
  for(let i=old.i;i<=hit.i;i++){
   const level=i+1,low=LEVEL_XP[i]
   if(i===cap()){a.push({level,max:true});break}
   const span=LEVEL_XP[i+1]-low
   const from=Math.max(0,Math.min(span,old.total-low)),to=Math.max(0,Math.min(span,hit.total-low))
   a.push({level,from,to,span})
  }
  return a
 }
 function reward(o,info,animate=false){
  if(!info)return tag(o,'ojiXpResultOnly')
  const {old,hit,credit,battle,upset,champ}=info,up=hit.level>old.level
  const terms=[...(battle?['勝利 +'+battle]:[]),...(upset?['格上ボーナス +'+upset]:[]),...(champ?['優勝ボーナス +'+champ]:[])]
  const label=up?'レベルアップ！ Lv.'+old.level+' → Lv.'+hit.level:hit.done?'レベル上限':'次のレベルまで'
  const ranges=segments(old,hit).map((x,i)=>{
   if(x.max)return '<div class="ojiXpStep ojiXpFull"><span>Lv.'+x.level+'</span><span class="ojiXpTrack" aria-hidden="true"><span style="--xp-fill:100%"></span></span><b>MAX</b></div>'
   const read=x.from===x.to?x.to+'/'+x.span:x.from+'/'+x.span+' → '+x.to+'/'+x.span
   return '<div class="ojiXpStep"><span>Lv.'+x.level+'</span><span class="ojiXpTrack" aria-hidden="true"><span style="--xp-fill:'+percent(x.from/x.span)+'"></span>'+
    '<span class="ojiXpAdded" style="--xp-fill:'+percent((x.to-x.from)/x.span)+';--xp-start:'+percent(x.from/x.span)+';--xp-delay:'+Math.min(i*205,615)+'ms"></span></span><span>'+read+'</span></div>'
  }).join('')
  return '<section class="ojiXpReward" aria-label="獲得経験値" data-xp-levelup="'+(+up)+'" data-xp-animate="'+(animate&&credit>0?1:0)+'">'+
   '<header><strong>'+label+'</strong><b>経験値 +'+credit+'</b></header>'+
   (terms.length?'<p>'+terms.join('・')+'</p>':'')+ranges+'</section>'
 }
 return Object.freeze({at,data,accessible,tag,profileLine,opponentQuote,apply,segments,reward})
})()
