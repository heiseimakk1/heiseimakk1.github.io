/* ---------- はじめの操作案内：人間が水面に浮かんだら、長押しで魂をはじき出す（文字なし） ----------
   スマホ：画面の右側を長押し／PC：Qキーを長押し。人間のまわりに点々の輪が出て、魂が飛び出す */
const TUT={done:false,w:0,h:null,el:null,touch:false,p:0,snd:false,zHold:false,zOut:false,zFin:false,zt:0,z0:1};
const TF=8.8,TZ=1.5,tEase=x=>x*x*x*(x*(6*x-15)+10);/* TF：人間が浮かび終わって案内を出す時刻／TZ：寄りの大きさ（3倍ドット）／tEase：ふわっと始まりふわっと終わる動き */
TUT.touch=('ontouchstart' in window)||(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
/* 長押しゲージ（右下の円と同じ細い線が、0時から右回りに一周する）と、溜まっていく音 */
const HG_SVG=hw=>'<svg class="hg" viewBox="0 0 100 100" style="--hw:'+hw+'"><circle cx="50" cy="50" r="49" transform="rotate(-90 50 50)" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><i class="hgh"></i>';
function hgSet(root,p){const c=root.querySelector('.hg circle'),sv=root.querySelector('.hg'),h=root.querySelector('.hgh');if(!c)return;
  c.style.strokeDashoffset=100*(1-p);sv.style.opacity=p>.004?1:0;h.style.opacity=p>.004&&p<.999?1:0;h.style.transform='rotate('+(p*360)+'deg)'}
const HGS={s:null,g:null};
function hgPlay(p){return;/* ゲージの音は鳴らさない（プツッの原因調査のため） */const b=typeof SFX!=='undefined'&&SFX.buf&&SFX.buf.hc;if(!b||!AC||!SFX.bus||muted)return;hgKill();
  /* 音量の変化は setTargetAtTime（ぷつっと鳴りにくい、なめらかな変化）だけで行う */
  const s=AC.createBufferSource(),g=AC.createGain(),n=AC.currentTime;s.buffer=b;g.gain.value=0;g.gain.setTargetAtTime(.3,n,.05);
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;lp.Q.value=.5;s.connect(lp).connect(g).connect(SFX.bus);s.start(n,Math.min(1.2,p*1.2));HGS.s=s;HGS.g=g}
function hgFade(tc){const s=HGS.s,g=HGS.g;if(!s)return;HGS.s=null;try{const n=AC.currentTime;g.gain.setTargetAtTime(0,n,tc);s.stop(n+tc*8+.05)}catch(e){}}
function hgKill(){hgFade(.012)}
function hgRelease(){hgFade(.07)}
/* PC：マウスの絵（左ボタンがひかる）。長押し・クリックの案内に使う */
const MSVG='<svg class="ms" viewBox="0 0 40 60"><path class="lb" d="M20 3A16 16 0 0 0 4 19V26H20Z"/><rect x="4" y="3" width="32" height="54" rx="16" fill="none" stroke="#dff" stroke-width="2"/><path d="M4 26H36M20 3V26" fill="none" stroke="#dff" stroke-width="2"/></svg>';
const PCUI=()=>!TUT.touch&&typeof MF!=='undefined'&&MF.on;
function tutMake(){if(TUT.el)return;const st=document.createElement('style');st.textContent=`
#tut{position:fixed;inset:0;pointer-events:none;z-index:35;opacity:0;transition:opacity 1.2s}
#tut.on{opacity:1}
#tut .anc{position:absolute;left:50%;top:46%;width:0;height:0}
#tut .tr{position:absolute;left:0;top:0;box-sizing:border-box;width:118px;height:118px;margin:-59px 0 0 -59px;border-radius:50%;border:1px solid #cdf6;box-shadow:0 0 18px #6cf6,inset 0 0 14px #6cf4;opacity:.9;animation:blink 2.4s ease-in-out infinite;transition:box-shadow .2s}
#tut .tr.hold{animation:none;opacity:1;box-shadow:0 0 30px #9ef9,inset 0 0 22px #6cf6}
#tut .tr.nudge:not(.hold){animation:tnudge 1.1s ease-in-out infinite;border-color:#fffd}
@keyframes tnudge{0%,100%{transform:scale(1);box-shadow:0 0 26px #9ef9,inset 0 0 18px #8df6;opacity:.95}50%{transform:scale(1.09);box-shadow:0 0 64px #dff,0 0 24px #9ef,inset 0 0 30px #bef;opacity:1}}
#tut .tr b{position:absolute;inset:0;font:600 30px/116px system-ui,sans-serif;text-align:center;color:rgba(190,230,255,.6)}
.ms{position:absolute;left:42px;top:33px;width:34px;height:51px;overflow:visible;filter:drop-shadow(0 0 6px #8df8)}
.ms .lb{fill:rgba(170,225,255,0)}
#tut .tr .ms .lb{animation:lbhold 2.8s ease-in-out infinite}
#tut .tr.hold .ms .lb{animation:none;fill:rgba(190,235,255,.95)}
@keyframes lbhold{0%,12%{fill:rgba(170,225,255,0)}28%,72%{fill:rgba(190,235,255,.95)}88%,100%{fill:rgba(170,225,255,0)}}`;
  document.head.appendChild(st);const d=document.createElement('div');d.id='tut';d.innerHTML='<div class="anc"><div class="tr">'+HG_SVG(1.6)+(TUT.touch?'':(PCUI()?MSVG:'<b>Q</b>'))+'</div></div>';document.body.appendChild(d);TUT.el=d}
function tutShow(on){tutMake();TUT.el.classList.toggle('on',!!on)}
{const _i=introUpdate;introUpdate=function(dt){
  if(it>=13.3){if(!TUT.done&&!TUT.zHold&&!TUT.zFin)TUT.zOut=true;TUT.done=true}
  if(!TUT.done&&it>=TF&&state==='intro'){it=TF;TUT.w+=dt;if(TUT.w>.35)tutShow(true);
    /* 押している間ゲージが溜まり、離すと戻る */
    TUT.p=TUT.h?Math.min(1,TUT.p+dt/1.5):Math.max(0,TUT.p-dt/.5);
    if(TUT.h&&!TUT.snd){TUT.snd=true;hgPlay(TUT.p)}else if(!TUT.h&&TUT.snd){TUT.snd=false;hgRelease()}
    if(TUT.h||TUT.p>0)TUT.ix=0;else if(TUT.w>.35)TUT.ix=(TUT.ix||0)+dt;/* 4秒さわられなければ、もっと目立つように光らせる */
    if(TUT.el){const r=TUT.el.querySelector('.tr');r.classList.toggle('nudge',TUT.ix>4);hgSet(r,TUT.p);r.classList.toggle('hold',TUT.p>0)}
    if(TUT.p>=1){TUT.h=null;TUT.snd=false;TUT.done=true;TUT.zHold=true;tutShow(false);it=10.15;flash=Math.max(flash,.25);flc=[180,230,255]}
    return}
  if(TUT.el&&TUT.done&&TUT.el.classList.contains('on'))tutShow(false);
  _i(dt)}}
/* 長押しの入力：スマホは画面の右半分、PCはQキー */
const tutWait=()=>!TUT.done&&state==='intro'&&it>=TF&&TUT.w>.3;
addEventListener('pointerdown',e=>{if(!tutWait()||e.target.closest('.btn'))return;TUT.h={t0:performance.now(),id:e.pointerId};e.stopImmediatePropagation()},true);
const tutRel=e=>{if(TUT.h&&TUT.h.id===e.pointerId)TUT.h=null};addEventListener('pointerup',tutRel,true);addEventListener('pointercancel',tutRel,true);
addEventListener('keydown',e=>{if(e.key!=='q'&&e.key!=='Q')return;if(e.repeat)return;
  if(tutWait()){TUT.h={t0:performance.now(),id:'q'};return}
  /* ふだんのプレイでもQはスペースと同じ（宿主のとき：短押し＝能力／長押し＝魂が出る。魂のとき：ソナー） */
  if(state==='play'){if(host)rp={id:'keyq',t:performance.now(),done:false};else soulPulse(true)}},true);
addEventListener('keyup',e=>{if(e.key!=='q'&&e.key!=='Q')return;if(TUT.h&&TUT.h.id==='q')TUT.h=null;
  if(rp&&rp.id==='keyq'){if(!rp.done&&performance.now()-rp.t<450)useAbility();rp=null}},true);
/* 長押し中：人間のまわりに、点々の輪がのびていく（宿主の長押しと同じ見た目） */
{const _pd=pulseDraw;pulseDraw=function(){_pd();try{if(TUT.p>0&&!TUT.done&&state==='intro'){const fr=TUT.p,cx0=CORPSE.x,cy0=CORPSE.y-6;
  for(let a=0;a<fr*6.283;a+=.2)eP(cx0+Math.cos(a-1.57)*20,cy0+Math.sin(a-1.57)*20,[180,230,255],.8)}}catch(e){}}}
/* 案内中は、浮かんだ人間が画面の中ほどに見えるようにカメラを寄せる */
{const _u=update;update=function(dt){_u(dt);
  /* BGMの下ごしらえ（残響の準備）を、操作できる瞬間より前に済ませる：操作開始の瞬間にプツッとなるのを防ぐ */
  if(state==='intro'&&it>=2&&typeof AC!=='undefined'&&AC&&typeof BGM!=='undefined'&&!BGM.bus){try{bgmInit()}catch(e){}}
  /* 画面の寄り引き：人間が浮かぶあいだ、ゆっくり寄っていく（始めと終わりはふわっと）。操作を始めたら、じんわり元の大きさへ引く */
  if(!TUT.zFin){
    if(state==='intro'&&!TUT.done){ZMT=1+(TZ-1)*tEase(clamp((it-1)/7.2,0,1))}
    else if(TUT.zHold&&!TUT.zOut){TUT.zOut=true}
    if(TUT.zOut){if(TUT.zt===0)TUT.z0=ZMT;TUT.zt+=dt/2.6;const k=tEase(clamp(TUT.zt,0,1));ZMT=TUT.z0+(1-TUT.z0)*k;if(TUT.zt>=1){TUT.zFin=true;ZMT=1}}}
  if(state==='intro'&&it>=1){camX+=(clamp(CORPSE.x-W/2,0,WW-W)-camX)*.08}
  if(!TUT.done&&state==='intro'&&it>=TF-.3){const ty=clamp(CORPSE.y-H*.42,-26,WH-H),tx=clamp(CORPSE.x-W/2,0,WW-W);camY+=(ty-camY)*.05}}}
/* ---------- 起動時：タイトルの絵（ロゴ・背景）が全部そろってから、黒い幕をゆっくり上げる（描きかけが見えないように） ---------- */
{const boot=document.getElementById('boot');if(boot){let bf0=-1,done=false;const t0=performance.now();
  const imgsOk=()=>[...document.querySelectorAll('#title img')].every(i=>i.complete&&i.naturalWidth>0);
  const finish=()=>{if(done)return;done=true;boot.style.opacity=0;setTimeout(()=>boot.remove(),1600)};
  const iv=setInterval(()=>{try{
    if(performance.now()-t0>9000){clearInterval(iv);finish();return}
    if(typeof TT!=='undefined'&&TT.warm&&bf0<0)bf0=FN;
    const ready=(state==='title')?(bf0>=0&&FN-bf0>=10&&imgsOk()):(FN>25);
    if(ready){clearInterval(iv);finish()}}catch(e){clearInterval(iv);finish()}},120)}}

/* クリア後のSTART：暗転したあと、最初のタイトルを出さずにそのままゲーム開始 */
{let go=false;try{go=sessionStorage.getItem('seaYouAgain_autostart')==='1';sessionStorage.removeItem('seaYouAgain_autostart')}catch(e){}
 if(go){const T=$('title');T.style.display='none';const f=$('fade');f.style.transition='none';f.style.opacity=1;
  let n=0;const iv=setInterval(()=>{n++;const b=$('boot');if((b&&b.style.opacity==='0')||n>120){clearInterval(iv);if(state==='title'){T.style.display='';start()}}},100)}}
