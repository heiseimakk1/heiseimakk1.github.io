/* ---------- PC：マウスの動きで操作する ----------
   ・魂／体が、マウスのある方向へ泳ぐ（近いほどゆっくり、遠いほど速く。足元に置くと止まる）
   ・クリック＝能力、押し続ける＝体から出る（今までのスペースキーと同じ）
   ・スマホ（タッチ）の操作は変えない。設定でオフにもできる */
const MF={on:false,x:0,y:0,seen:false};
try{const v=localStorage.getItem('minasoko_mouse');MF.on=v==null?!matchMedia('(pointer:coarse)').matches:v==='1'}catch(e){MF.on=!matchMedia('(pointer:coarse)').matches}
function setMouseFollow(v){MF.on=!!v;if(!MF.on){MF.seen=false;if(!joy.on){joy.x=joy.y=0}}try{localStorage.setItem('minasoko_mouse',MF.on?'1':'0')}catch(e){}}
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){MF.x=e.clientX;MF.y=e.clientY;MF.seen=true}},true);
document.addEventListener('mouseleave',()=>{MF.seen=false});addEventListener('blur',()=>{MF.seen=false});
/* クリック：左右の区別をやめて、どこでも能力に */
addEventListener('pointerdown',e=>{
  if(!MF.on||e.pointerType!=='mouse'||state!=='play'||e.target.closest('.btn'))return;
  e.stopImmediatePropagation();MF.x=e.clientX;MF.y=e.clientY;MF.seen=true;audioStart();
  if(host){rp={id:e.pointerId,t:performance.now(),done:false}}else if(soul.on){soulPulse(true)}},true);
/* 移動：マウスの向き・距離を、今までの「方向の入力」に変換する */
{const _pu=playerUpdate;playerUpdate=function(dt){
  if(MF.on&&!joy.on){
    if(MF.seen&&state==='play'&&soul.on){const P=host||soul,cr=cv.getBoundingClientRect(),px=cr.left+(P.x-camX)*SC,py=cr.top+(P.y-camY)*SC,dx=MF.x-px,dy=MF.y-py,d=Math.hypot(dx,dy),m=clamp((d-22)/150,0,1);
      if(m>0){joy.x=dx/d*m;joy.y=dy/d*m}else{joy.x=joy.y=0}}
    else{joy.x=joy.y=0}}
  return _pu.apply(this,arguments)}}
/* 設定にスイッチを追加し、PC向けの説明を差し替える */
(function(){const sv=document.getElementById('stSave');if(!sv)return;const r=document.createElement('div');r.className='row';r.id='stMouse';r.innerHTML='<span>マウスで動かす<small>マウスのある方へ泳ぎ、クリックで能力。オフなら従来のドラッグ操作</small></span><i class="sw"></i>';
  if(matchMedia('(pointer:coarse)').matches)r.style.display='none';/* マウスの行はPCだけ */{const c=document.getElementById('stCtl');if(c)c.insertBefore(r,c.firstChild);else sv.parentNode.insertBefore(r,sv)}const sync=()=>r.querySelector('.sw').classList.toggle('on',MF.on);sync();r.onclick=()=>{setMouseFollow(!MF.on);sync()};
  document.getElementById('gear').addEventListener('click',sync);
  try{const li=[...document.querySelectorAll('#stBox .how li')].find(x=>x.textContent.indexOf('マウス：')===0);if(li)li.innerHTML='マウス：動かした方向へ泳ぎます（足元に置くと止まる）。クリックで能力、押し続けると体から出ます。設定でオフにもできます'}catch(e){}})();
