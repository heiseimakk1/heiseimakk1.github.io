/* ---------- 追加の調整 ----------
   ① 最初に泳いでいるチョウチンアンコウ（野生）に体の当たり判定を付ける（すり抜けない／口の先でもかみつかれる）
   ② はじめてチョウチンアンコウに乗り移った時、画面の右寄りに「タップしてね」の円を出す（長押しには反応しない） */
{const _u=update;update=function(dt){_u.apply(this,arguments);
  try{if(state!=='play'||!soul.on||typeof anglers==='undefined')return;const P=host||soul;
    for(const a of anglers){
      /* 体：からだの中心から一定の範囲には入れない（そっと押し出す） */
      const bx=host?hdef(host).bx*.5:1,rx=11+bx,ry=8+(host?hdef(host).by*.5:1),dx=P.x-a.x,dy=P.y-a.y,e=Math.hypot(dx/rx,dy/ry);
      if(e<1){const k=e>0?1/e:1,nx=a.x+(e>0?dx*k:rx),ny=a.y+(e>0?dy*k:0);if(!(host?hostHit(host,nx,ny):solid(nx,ny))){P.x=nx;P.y=ny}
        const q=Math.hypot(dx,dy)||1,vn=P.vx*dx/q+P.vy*dy/q;if(vn<0){P.vx-=vn*dx/q*1.2;P.vy-=vn*dy/q*1.2}}
      /* 口を開けたときは、口の先でも当たる */
      if(a.mouth>.3&&host&&inv<=0){const mx=a.x+a.dir*10,my=a.y+1;if(Math.hypot(P.x-mx,P.y-my)<14){const q=Math.hypot(P.x-a.x,P.y-a.y)||1;P.vx=(P.x-a.x)/q*2.6;P.vy=(P.y-a.y)/q*2.6;inv=1.4;host.hp--;host.rg=0;tone(140,.4,.2,'square',60);flash=.5;flc=[255,255,255];shake=6;if(host.hp<=0)hostDown()}}}
  }catch(e){}}}
/* ---- はじめての「タップしてね」 ---- */
const TAP={on:false,pend:false,done:false,el:null,t:0};
try{TAP.done=localStorage.getItem('sya_tapTut')==='1'}catch(e){}
{const _p=possess;possess=function(c,fromCut){const r=_p.apply(this,arguments);if(fromCut&&c===weak&&!TAP.done)TAP.pend=true;return r}}
function tapMake(){if(TAP.el)return;const st=document.createElement('style');st.textContent=`
#tap{position:fixed;left:74%;top:50%;width:0;height:0;pointer-events:none;z-index:35;opacity:0;transition:opacity 1s}
#tap.on{opacity:1}
#tap .tr{position:absolute;left:0;top:0;box-sizing:border-box;width:118px;height:118px;margin:-59px 0 0 -59px;border-radius:50%;border:1px solid #fffd;box-shadow:0 0 26px #9ef9,inset 0 0 18px #8df6;animation:tnudge 1.1s ease-in-out infinite}
#tap .tr.hit{animation:none;transform:scale(.88);box-shadow:0 0 70px #fff,inset 0 0 36px #cef;transition:transform .12s}
#tap .tr.pc{border:none;box-shadow:none;animation:none}
#tap .tr.pc:after{content:'';position:absolute;left:34px;top:22px;width:50px;height:50px;border-radius:50%;border:2px solid #dff;opacity:0;animation:clkring 1.3s ease-out infinite}
#tap .tr.pc .ms{animation:clkms 1.3s ease-in-out infinite}
#tap .tr.pc .ms .lb{animation:clklb 1.3s ease-in-out infinite}
@keyframes clkms{0%,40%,100%{transform:translateY(0)}12%{transform:translateY(3px) scale(.94)}}
@keyframes clklb{0%,40%,100%{fill:rgba(170,225,255,0)}6%,20%{fill:rgba(200,240,255,1)}}
@keyframes clkring{0%{transform:scale(.4);opacity:.9}70%,100%{transform:scale(1.5);opacity:0}}
#tap .tr b{position:absolute;inset:0;font:600 30px/116px system-ui,sans-serif;text-align:center;color:rgba(190,230,255,.6)}`;
  document.head.appendChild(st);const d=document.createElement('div');d.id='tap';d.innerHTML='<div class="tr'+(PCUI()?' pc':'')+'">'+(TUT.touch?'':(PCUI()?MSVG:'<b>Q</b>'))+'</div>';if(PCUI())d.style.left='66%';document.body.appendChild(d);TAP.el=d}
function tapEnd(){if(!TAP.on)return;TAP.on=false;TAP.done=true;try{localStorage.setItem('sya_tapTut','1')}catch(e){}if(TAP.el)TAP.el.classList.remove('on')}
/* 出す：乗り移りの演出が終わって操作できるようになったら */
{const _u2=update;update=function(dt){_u2.apply(this,arguments);
  if(TAP.pend&&state==='play'&&host){TAP.pend=false;TAP.on=true;TAP.t=0;tapMake();setTimeout(()=>{if(TAP.on)TAP.el.classList.add('on')},500)}
  if(TAP.on){TAP.t+=dt;if(!host||state==='cut'||TAP.t>45)tapEnd()}}}
/* タップだけに反応：画面の右半分を短く押したときに光る。長押しは無視（離したあとに光らない）。能力が出たら消える */
{let dn=null;
 addEventListener('pointerdown',e=>{if(!TAP.on||(e.pointerType!=='mouse'&&e.clientX<=innerWidth/2)||e.target.closest('.btn'))return;dn={id:e.pointerId,t:performance.now()}},true);
 addEventListener('pointerup',e=>{if(!dn||dn.id!==e.pointerId)return;const short=performance.now()-dn.t<450;dn=null;if(!TAP.on||!short)return;
   const r=TAP.el.querySelector('.tr');r.classList.add('hit');setTimeout(()=>r.classList.remove('hit'),160)},true);
 addEventListener('keydown',e=>{if(TAP.on&&!e.repeat&&(e.key==='q'||e.key==='Q'||e.key===' ')){const r=TAP.el.querySelector('.tr');r.classList.add('hit');setTimeout(()=>r.classList.remove('hit'),160)}},true)}
{const _ua=useAbility;useAbility=function(){const had=abilCd>0;const r=_ua.apply(this,arguments);if(TAP.on&&!had&&abilCd>0)setTimeout(tapEnd,350);return r}}

/* ---- PC：マウスでの移動の案内（マウスがぐるぐる動く絵）。はじめて魂が出たときに1回だけ ---- */
const MVT={on:false,done:false,el:null,t:0,mv:0,w:0};
try{MVT.done=localStorage.getItem('sya_mvTut')==='1'}catch(e){}
function mvtMake(){if(MVT.el)return;const st=document.createElement('style');st.textContent=`
#mvt{position:fixed;left:50%;top:60%;width:0;height:0;pointer-events:none;z-index:35;opacity:0;transition:opacity 1s}
#mvt.on{opacity:1}
#mvt .rg{position:absolute;left:-50px;top:-50px;width:100px;height:100px;box-sizing:border-box;border-radius:50%;border:1px dashed #cdf8;box-shadow:0 0 18px #6cf5,inset 0 0 14px #6cf3}
#mvt .orb{position:absolute;left:0;top:0;width:0;height:0;animation:mvorb 2.6s linear infinite}
#mvt .orb .ms{left:-17px;top:-26px;animation:mvtilt 2.6s linear infinite}
@keyframes mvorb{from{transform:rotate(0) translateX(50px) rotate(0)}to{transform:rotate(360deg) translateX(50px) rotate(-360deg)}}
@keyframes mvtilt{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}`;
  document.head.appendChild(st);const d=document.createElement('div');d.id='mvt';d.innerHTML='<div class="rg"></div><div class="orb">'+MSVG+'</div>';document.body.appendChild(d);MVT.el=d}
function mvtEnd(){if(!MVT.on)return;MVT.on=false;MVT.done=true;try{localStorage.setItem('sya_mvTut','1')}catch(e){}if(MVT.el)MVT.el.classList.remove('on')}
addEventListener('pointermove',e=>{if(MVT.on&&e.pointerType==='mouse')MVT.mv+=Math.hypot(e.movementX||0,e.movementY||0)},true);
{const _u3=update;update=function(dt){_u3.apply(this,arguments);
  const ok=state==='play'&&!host&&soul.on&&!TAP.done&&!G.descended;
  if(!MVT.done&&!MVT.on&&ok&&PCUI()){MVT.w+=dt;if(MVT.w>1.8){MVT.on=true;MVT.t=0;MVT.mv=0;mvtMake();MVT.el.classList.add('on')}}
  if(MVT.on){MVT.t+=dt;if(MVT.mv>900||MVT.t>14||host||!ok)mvtEnd()}}}

/* ---------- 大深海の細い通路を広げる／当たりをすこしゆるく ----------
   ・赤いチョウチンアンコウの近くの、たて長の細い隙間（幅13）と、ななめの細い割れ目を広げる
   ・体の当たり判定を、全体に1割ほどゆるくする（小さな出っぱりに引っかかりにくい） */
try{carveT([[900,4164],[900,4224]],16,4);carveT([[1124,3392],[1196,3480]],9,2.5);carveT([[968,3224],[972,3218]],9,2)}catch(e){}
{hostHit=function(h,x,y){const d=hdef(h),bx=d.bx*.88,by=d.by*.88;return solid(x+bx,y)||solid(x-bx,y)||solid(x,y-by)||solid(x,y+by)||solid(x+bx*.7,y+by*.6)||solid(x-bx*.7,y+by*.6)||solid(x+bx*.7,y-by*.6)||solid(x-bx*.7,y-by*.6)}}
/* ---------- タカアシガニ：潜水艦の下にたまらない ----------
   ・カニどうしが重ならないよう、近づきすぎたら離れる
   ・潜水艦のまわり（ほら穴の奥の行き止まり）には入らず、手前で引き返す */
{const _sc=scrabStep;scrabStep=function(b,dt,P){_sc.apply(this,arguments);
  try{for(const o of beasts){if(o===b||o.kind!=='scrab')continue;if(Math.abs(o.x-b.x)<13&&Math.abs(o.fy-b.fy)<9){const s=Math.sign(b.x-o.x)||(b.ph>o.ph?1:-1);b.x+=s*.6;b.wv=s*Math.abs(b.wv||.1);b.x=Math.max(30,b.x)}}
    if(b.x>1625&&b.x<1900&&b.fy>4380&&b.fy<4700){b.x=Math.min(b.x,1625);b.wv=-Math.abs(b.wv||.1);b.dir=-1}}catch(e){}}}
