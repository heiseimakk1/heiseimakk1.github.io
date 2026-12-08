/* ---------- 詰み防止：動きが止まったとき、最後のセーブ地点へ戻る ----------
   ・ずっとエラーが続いて止まったら、画面の真ん中に「戻る」ボタンを出す（撃破ムービー中だけは、勝った後なので自動で先へ進める）
   ・設定にも「行き詰まったら」の項目を置く */
var ERRN=0;
function stuckRecover(){
  try{const ed=document.getElementById('err');if(ed)ed.textContent=''}catch(e){}
  try{const rb=document.getElementById('rescueBtn');if(rb)rb.style.display='none'}catch(e){}
  flash=0;shake=0;vshake=0;SLOW=1;ZMT=1;joy.on=false;joy.x=joy.y=0;
  try{GS.on=false;FIN.mouth=null;FIN.ek=1;FIN.ecol=null;FIN.aw=0;FIN.cu=0;FIN.ap=0;FIN.sl=0}catch(e){}
  if(state==='ending'||state==='title'||state==='title2'||state==='intro')return;
  const inFinale=DEF.on||BOSS.phase>3;
  if(inFinale){/* 勝った後の演出が止まった：ムービーを飛ばして先へ */
    DEF.on=false;BOSS.on=false;BOSS.done=true;BOSS.vx=BOSS.vy=0;BOSS.mode='fin';
    try{if(!G.collapsed)collapseCeiling()}catch(e){}
    afterCollapse();state='play';return}
  /* ボス戦などが止まった：ボスは最初の構えに戻して、最後のセーブ地点から */
  DEF.on=false;BOSS.on=false;BOSS.mode='hide';BOSS.vx=BOSS.vy=0;BOSS.phase=Math.min(BOSS.phase,3);dark=BOSS.phase===3?dark:0;
  try{const f=$('fade');f.style.transition='none';f.style.opacity=0}catch(e){}
  if(sv){respawn()}else{state='play'}
  try{hallEnsure()}catch(e){}
  state='play'}
function rescueTick(n){
  /* 撃破ムービー中に止まったら、勝っているので、数秒待って自動で先へ */
  if(n===150&&(DEF.on||BOSS.phase>3)){stuckRecover();return}
  if(n>=60){let b=document.getElementById('rescueBtn');if(!b){b=document.createElement('button');b.id='rescueBtn';b.textContent='動かなくなった？ 最後のセーブ地点へ戻る';
    b.style.cssText='position:fixed;left:50%;top:42%;transform:translateX(-50%);z-index:98;background:#102a3aee;color:#e8f6ff;border:1px solid #7cc8ff;border-radius:14px;padding:14px 20px;font-size:16px;line-height:1.4;max-width:86vw';
    for(const ev of['pointerdown','pointerup','touchstart'])b.addEventListener(ev,e=>e.stopPropagation());
    b.onclick=e=>{e.stopPropagation();stuckRecover()};document.body.appendChild(b)}b.style.display='block'}}
/* 設定の「ゲーム」の欄にも置く */
(function(){const t=document.getElementById('stTitle');if(!t)return;const r=document.createElement('div');r.className='row';r.id='stRescue';r.textContent='行き詰まったら：最後のセーブ地点へ';t.parentNode.insertBefore(r,t);
  let arm=0;r.onclick=()=>{if(!arm){arm=1;r.textContent='本当に戻る（ここまでの小さな進行は残ります）';setTimeout(()=>{arm=0;r.textContent='行き詰まったら：最後のセーブ地点へ'},4000)}else{arm=0;r.textContent='行き詰まったら：最後のセーブ地点へ';document.getElementById('stBox').classList.remove('open');stuckRecover()}}})();

/* ---------- 崩落のあと魂が動けなくなる不具合の対策 ----------
   崩れたあと、魂が「動いてよい範囲」の外にいると、毎フレーム元の位置へ戻されて固まってしまう。
   範囲の外にいたら、いちばん近い動ける場所へ移す */
function safeSoulSpot(x0,y0){
  const ok=(x,y)=>inLeash(x,y)&&!solid(x,y)&&!solid(x+4,y)&&!solid(x-4,y)&&!solid(x,y+4)&&!solid(x,y-4);
  if(ok(x0,y0))return[x0,y0];
  for(let r=6;r<=420;r+=6)for(let k=0;k<24;k++){const a=k/24*6.2832,x=x0+Math.cos(a)*r,y=y0+Math.sin(a)*r;if(ok(x,y))return[x,y]}
  return[390,3600]}
function fixSoulLeash(){
  if(!soul||typeof inLeash!=='function')return;
  if(!inLeash(soul.x,soul.y)||(LEASH.last&&!inLeash(LEASH.last[0],LEASH.last[1]))){
    const p=safeSoulSpot(soul.x,soul.y);soul.x=p[0];soul.y=p[1];soul.vx=soul.vy=0;LEASH.last=[p[0],p[1]];
    try{camX=clamp(p[0]-W/2,0,WW-W);camY=clamp(p[1]-H*.5,0,WH-H)}catch(e){}}}
{const _ac=afterCollapse;afterCollapse=function(){_ac.apply(this,arguments);try{fixSoulLeash();saveNow()}catch(e){}}}
{const _eu=escapeUpdate;escapeUpdate=function(dt){try{if(escaping&&state==='play'&&!host)fixSoulLeash()}catch(e){}return _eu.apply(this,arguments)}}
