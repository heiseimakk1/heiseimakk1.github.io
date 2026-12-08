/* ---------- 調整：①深海の水面へは自分で降りる（ムービーなし）②導魚のつっかえ回復 ③森の細道の手前の小魚を見やすい所へ ---------- */
/* ① 降下ムービーをやめる：自分で動かして水面をくぐる。くぐった瞬間のきらめきと和音だけ残す */
startDescend=function(){};
/* 洞窟の入り口で降り始めたらホルン（上に戻ると、また鳴らせる） */
let hornDone=false;
function hornDescent(){
  /* 先に別のBGMをフェードで消す（そのあと少し間をおいてホルン） */
  try{if(AC){const n=AC.currentTime;SFX.shotEnd=n+12;if(BGM.bus){BGM.bus.gain.cancelScheduledValues(n);BGM.bus.gain.setTargetAtTime(0,n,.3)}}}catch(e){}
  setTimeout(()=>{try{if(SFX.buf.horn){const c=()=>{(SFX.cd=SFX.cd||{}).horn=0};c();sfxOne('horn',1.4,{cd:30,rate:1});c();sfxOne('horn',1.0,{cd:30,rate:2});c();sfxOne('horn',.7,{cd:30,rate:3});c();sfxOne('horn',1.1,{cd:30,rate:.5})}}catch(e){}
    tone(41,8,.55,'sine',28);tone(55,7,.45,'sine',38);tone(82,5,.22,'triangle',55);tone(110,3,.12,'sine',60);shake=10},700)}
{const _uh=update;update=function(dt){_uh(dt);const P=host||soul;if(state==='play'&&P&&!G.descended){if(!hornDone&&P.y>2520&&Math.abs(P.x-RIFT_X)<160){hornDone=true;hornDescent()}else if(hornDone&&P.y<2440)hornDone=false}}}
{const _u=update;update=function(dt){_u(dt);
  const P=host||soul;if(state==='play'&&!G.descended&&P&&P.y>LAKE_Y&&Math.abs(P.x-RIFT_X)<220){
    G.descended=true;sfxBlop(.7);shake=8;flash=.45;flc=[190,225,255];[262,330,392,523,659].forEach((f,i)=>setTimeout(()=>tone(f,4,.05),i*120));
    lakeDisturb(P.x,1.6);for(let k=0;k<16;k++)burst.push({x:P.x+(R()-.5)*14,y:LAKE_Y-1,vx:(R()-.5)*.7,vy:-.3-R()*.7,l:.9,c:[220,235,255]});
    try{saveNow()}catch(e){}}}}
/* ② 導魚がつっかえたとき：しばらく進めない／壁の中に入ったら、プレーヤーの位置にもどす */
{const _eu=escUpdate;escUpdate=function(dt){
  const P=host||soul,pre=ESC.f.map(f=>[f.x,f.y]);_eu(dt);
  if(!(state==='play'||state==='bossIntro')||!P)return;
  ESC.f.forEach((f,i)=>{const p=pre[i];if(!p||f.hintLead)return;const moved=Math.hypot(f.x-p[0],f.y-p[1]),far=Math.hypot(f.x-P.x,f.y-P.y);
    const back=24+(f.i%5)*6+Math.floor(f.i/5)*4;/* 本来の並ぶ位置（後ろ）より、ずっと遠いのに動けないときだけ「つっかえ」 */
    if(far>back+34&&moved<.15)f.stk=(f.stk||0)+dt;else f.stk=Math.max(0,(f.stk||0)-dt*2);
    const inWall=solidM(f.x,f.y);/* 壁にふれただけ（となりのマスが壁）ではりぽっぷしない。完全に壁の中に入ったときだけ */
    if(f.stk>1.2||inWall){/* 後ろの空いた場所にりぽっぷ（なければプレーヤーの位置） */
      let nx=P.x,ny=P.y;for(let k=0;k<12;k++){const a=R()*6.283,r=6+R()*10,x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r;if(!solidM(x,y)&&!solidM(x+2,y)&&!solidM(x-2,y)){nx=x;ny=y;break}}
      f.x=nx;f.y=ny;f.vx=f.vy=0;f.stk=0}})}}
/* ③ 森の細道の手前の「乗り移れる小魚」：海藻にかくれて見づらいので、すぐ上の空いた場所へ */
{const f=frails.find(c=>c.kind==='minnow'&&Math.hypot(c.x-1060,c.y-3640)<60);
 if(f){const ox=f.x,oy=f.y,open=(x,y,r)=>{for(let a=0;a<6.283;a+=.5)if(solidM(x+Math.cos(a)*r,y+Math.sin(a)*r))return false;return !solidM(x,y)},
   st=[];for(const q of kelps)st.push([q.x,q.y,q.len||40]);for(const q of FK)st.push([q.x,q.y,q.L||40]);
   let best=null;for(let x=ox-60;x<=ox+90;x+=4)for(let y=oy-110;y<=oy-12;y+=4){if(!open(x,y,10))continue;let md=1e9;for(const q of st)if(y>q[1]-q[2]-6&&y<q[1]+6)md=Math.min(md,Math.abs(q[0]-x));
     if(md<16)continue;const d=Math.hypot(x-ox,y-oy);if(!best||d<best[0])best=[d,x,y]}
   if(best){f.x=best[1];f.y=best[2]}}}

/* ④ 導魚が海面より上に飛び出さないようにする（泳ぐ水面のすぐ下で止める） */
{const _eu2=escUpdate;escUpdate=function(dt){_eu2(dt);for(const f of ESC.f){const top=surf(f.x)+3;if(f.y<top){f.y=top;if(f.vy<0)f.vy*=-.3}}
  for(const f of FF.fish){if(f.found)continue;const top=surf(f.x)+3;if(f.y<top)f.y=top}}}

/* 安全装置：位置や速度が「数ではない値」になってしまった時は、直前の正しい値にもどして、ゲームが止まらないようにする */
{const _u=update;let good=null;update=function(dt){
  const P=host||soul,ok=o=>o&&isFinite(o.x)&&isFinite(o.y)&&isFinite(o.vx)&&isFinite(o.vy);
  if(P&&!ok(P)){console.warn('[guard] 位置が壊れたので戻しました',JSON.stringify({x:P.x,y:P.y,vx:P.vx,vy:P.vy,state}));if(good&&good.o===P){P.x=good.x;P.y=good.y}else{if(!isFinite(P.x))P.x=camX+W/2;if(!isFinite(P.y))P.y=camY+H/2}P.vx=P.vy=0}
  if(soul&&host!==soul&&!ok(soul)){if(!isFinite(soul.x))soul.x=P.x;if(!isFinite(soul.y))soul.y=P.y;soul.vx=soul.vy=0}
  for(const f of ESC.f){if(!isFinite(f.x)||!isFinite(f.y)||!isFinite(f.vx)||!isFinite(f.vy)){f.x=P.x;f.y=P.y;f.vx=f.vy=0}}
  if(!isFinite(camX))camX=P.x-W/2;if(!isFinite(camY))camY=P.y-H/2;
  try{_u(dt)}catch(err){/* 1コマの失敗でゲームが止まらないようにする：位置を直して次のコマへ */
    console.warn('[guard] 更新中のエラーを止めました: '+(err&&err.message),JSON.stringify({state,host:!!host,sx:soul&&soul.x,sy:soul&&soul.y,hx:host&&host.x,hy:host&&host.y,area:(typeof regionAt==='function'&&P)?regionAt(P.x,P.y):''}));
    const Q2=host||soul;if(Q2&&!ok(Q2)){if(good&&good.o===Q2){Q2.x=good.x;Q2.y=good.y}Q2.vx=Q2.vy=0}if(soul&&!ok(soul)){soul.x=isFinite(soul.x)?soul.x:(P?P.x:0);soul.y=isFinite(soul.y)?soul.y:(P?P.y:0);soul.vx=soul.vy=0}}
  const Q=host||soul;if(ok(Q))good={o:Q,x:Q.x,y:Q.y}}}
