/* ---------- ムービー（85）
   ①大深海に入った直後：引きの演出をやめ、泳いでいるシーラカンスから魂が飛び出す → シーラカンスは赤い衰弱体になる → 魂は下へ案内するように泳いでいく
   ②クジラの骨のエリア：潜水艦からダイオウイカが出てくる → 救いの魂が離れて、左へ泳いで消えていく
   ※操作は止まる（ドアカメラの状態を借りて、カメラだけ自由に動かす） ---------- */
const MV={on:false,id:null,t:0,orb:null,pup:[],fl:{deep:false,bone:false},ph:0};
ocStart=function(){OC.done=true};/* 引きの演出は廃止（ムービーに置き換え） */
function mvStart(id,cx0,cy0){if(MV.on||state!=='play'||DC.on)return false;
  MV.on=true;MV.id=id;MV.t=0;MV.orb=null;MV.pup=[];MV.ph=0;MV.fx=cx0;MV.fy=cy0;
  DC.on=true;DC.t=1;DC.id='MV';DC.x=cx0;DC.y=cy0;state='doorcam';joy.on=false;joy.x=joy.y=0;try{jel.style.opacity=0}catch(e){}return true}
function mvEnd(){MV.on=false;MV.pup=[];MV.orb=null;DC.t=4}
function mvOrb(x,y){MV.orb={x,y,a:0,tr:[],ph:R()*6}}
function mvOrbStep(dt,tx,ty,k){const o=MV.orb;if(!o)return;o.x+=(tx-o.x)*k*dt*60;o.y+=(ty-o.y)*k*dt*60;o.tr.unshift([o.x,o.y]);if(o.tr.length>14)o.tr.pop()}
function mvSoulSfx(){try{soulEaterSfx()}catch(e){}try{tone(660,1.6,.05,'sine',1100);tone(990,1.2,.02,'triangle',1400)}catch(e){}}
function mvCam(x,y){DC.x=x;DC.y=y}
/* ===== ① 大深海 =====
   縦穴の中央の軸の下で、シーラカンスが泳ぎ、上を見て、魂が出る → 赤くなる → 魂は右下の「壊せる岩」へ向かう */
const CX0=650,CY0=3345;
function mvOrbSet(x,y){const o=MV.orb;if(!o)return;o.x=x;o.y=y;o.tr.unshift([x,y]);if(o.tr.length>16)o.tr.pop()}
const mvEase=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
function mvDeep(dt){const T=MV.t,P=MV.P,pc=MV.pc,g=G.breaks[0],RX=g?g.x-10:890,RY=g?g.y-24:3595;
  /* カメラ：自分の位置 → 下へ少し下がってシーラカンスへ */
  if(T<5.2&&MV.pc){const k=mvEase(T/2.4);mvCam(P.x+(CX0+24-P.x)*k,P.y+(CY0-16-P.y)*k)}
  if(pc){pc.ph+=dt;const sw=T<3.2?1:Math.max(.25,1-(T-3.2)*.8);pc.x+=-(T<4.4?6:0)*sw*dt;pc.y=CY0+Math.sin(T*1.1)*2.5;
    const up=mvEase((T-2.6)/1.4);pc.ang=Math.PI+.55*up+Math.sin(T*1.6)*.05*(1-up)}
  if(T>=4.4&&!MV.s1){MV.s1=1;/* 魂が飛び出す：その場でシーラカンスは赤い衰弱体に */
    for(let i=frails.length-1;i>=0;i--){const f=frails[i];if(f.kind==='coel'&&f.x>650&&f.x<1000&&f.y>3300&&f.y<3700)frails.splice(i,1)}
    frailAt('coel',pc.x,pc.y,pc.ang);MV.red=frails[frails.length-1];MV.pc=null;
    mvOrb(pc.x+6,pc.y-8);mvSoulSfx();flash=Math.max(flash,.18);flc=[255,235,230];shake=Math.max(shake,3);
    for(let i=0;i<26;i++){const a=R()*6.283,v=.3+R()*1.5;burst.push({x:pc.x,y:pc.y-4,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.3,l:.7+R()*.6,c:[255,215,205]})}
    MV.A=[pc.x+6,pc.y-8]}
  if(MV.orb){const o=MV.orb;o.a=Math.min(1,o.a+dt*2);const t0=5.6,u=(T-t0)/5;
    if(T<t0)mvOrbSet(MV.A[0]+Math.sin(T*3)*1.5,MV.A[1]-(T-4.4)*7+Math.sin(T*4)*1.2);
    else{if(!MV.s2){MV.s2=1;try{tone(880,2,.03,'sine',600)}catch(e){}MV.B=[o.x,o.y]}
      const s=mvEase(u),B=MV.B;mvOrbSet(B[0]+(RX-B[0])*s+Math.sin(u*8)*6*(1-u),B[1]+(RY-B[1])*s);
      if(T>10.6)o.a=Math.max(0,o.a-dt*.9)}
    if(T>=4.4)mvCam(T<t0?(MV.A[0]+(o.x-MV.A[0])*.5):(o.x*.7+(CX0+RX)/2*.3),o.y+(T<t0?10:24))}
  if(T>13)mvEnd()}
/* ===== ② クジラの骨のエリア ===== */
function mvBone(dt){const T=MV.t,S=MV.S;
  if(T<5){mvCam(S.x-56,S.y-38)}
  if(!MV.orb&&T>.2)mvOrb(S.x-8,S.y-34);
  if(MV.orb){const o=MV.orb;o.a=Math.min(1,o.a+dt*1.5);
    if(T<3.8)mvOrbSet(S.x-8+Math.sin(T*1.7)*3,S.y-34+Math.sin(T*2.3)*2.5-Math.min(T,2)*3);
    else{if(!MV.s2){MV.s2=1;mvSoulSfx();MV.B=[o.x,o.y]}const k=T-3.8,B=MV.B;/* 少し震えてから、左へ泳ぎ去る */
      const u=Math.min(1,k/5.5),e=u*u;mvOrbSet(B[0]-e*190+(k<.6?(Math.random()-.5)*1.6:0),B[1]-e*14+Math.sin(k*2)*2);
      if(T>5)mvCam(o.x-30,o.y+12);if(T>8.5)o.a=Math.max(0,o.a-dt*.9)}}
  /* ダイオウイカが潜水艦の中から出てくる */
  if(T>1.4){if(!MV.sq){MV.sq={kind:'gsquid',x:S.x+6,y:S.y-6,vx:0,vy:0,dir:-1,ang:-2.3,ph:.4,tilt:0,mouth:0,col:[200,90,80],glow:.6,hp:9};try{tone(60,3,.08,'sine',45);shake=Math.max(shake,2)}catch(e){}}
    const q=MV.sq,sp=Math.min(1,(T-1.4)/2.6)*(T<4?22:22+(T-4)*14);q.x+=Math.cos(q.ang)*sp*dt;q.y+=Math.sin(q.ang)*sp*dt;q.ang+=(-2.6-q.ang)*.004*dt*60;q.ph+=dt}
  if(T>11)mvEnd()}
/* 無敵：点滅させないよう、ムービー中のダメージだけ無効にする */
{const _h=hitHost;hitHost=function(){if(MV.on)return;return _h.apply(this,arguments)}}
{const _b=bossHurtHost;bossHurtHost=function(){if(MV.on)return;return _b.apply(this,arguments)}}
{const _u=update;update=function(dt){const hp0=host?host.hp:0,hh=host;_u.apply(this,arguments);
  if(MV.on&&hh&&host===hh&&host.hp<hp0)host.hp=hp0;
  const P=host||soul;
  if(!MV.on){
    if(state!=='play'||!P)return;
    /* ① 大深海に入った（水面を越えた）直後 */
    if(!MV.fl.deep&&G.descended&&P.x<1000&&P.y>3180&&P.y<3520&&!G.collapsed){
      if(!solid(CX0,CY0)&&!solid(CX0-20,CY0)&&!solid(CX0+20,CY0)&&mvStart('deep',P.x,P.y)){MV.fl.deep=true;MV.P={x:P.x,y:P.y};MV.pc={x:CX0+34,y:CY0,ph:0,ang:Math.PI}}}
    /* ② クジラの骨のエリアに入って、しばらく進んだら */
    else if(!MV.fl.bone){const so=G.objs.find(o=>o.kind==='sub'),inG=P.x>GX0+40&&P.x<GX0+GWd+120&&P.y>GY0-110&&P.y<GY0+GHd+90;
      if(inG)MV.gt=(MV.gt||0)+dt;
      if(so&&!so.held&&!so.placed&&!so.dead&&so.b&&so.b.on&&inG&&(MV.gt>5||P.x>GX0+420)&&mvStart('bone',so.x-56,so.y-38)){MV.fl.bone=true;MV.S={x:so.x,y:so.y}}}
    return}
  /* ムービー中 */
  MV.t+=dt;DC.t=1;if(host)host.vx*=.9,host.vy*=.9;
  if(MV.id==='deep')mvDeep(dt);else if(MV.id==='bone')mvBone(dt)}}
/* 描画：ムービーの登場人物（泳ぐシーラカンス・ダイオウイカ・救いの魂） */
{const _rd=realmDraw;realmDraw=function(){_rd.apply(this,arguments);if(!MV.on)return;try{
  if(MV.pc){const p=MV.pc;drawCreature({kind:'coel',x:p.x,y:p.y,vx:-.4,vy:0,dir:-1,ang:Math.PI,ph:p.ph*3,tilt:0,mouth:0,col:[120,160,200],glow:.6,ok:false},'beast');L(p.x,p.y,26,[150,190,235],.22)}
  if(MV.sq)drawCreature(MV.sq,'beast');
  const o=MV.orb;if(o&&o.a>0){for(let i=o.tr.length-1;i>=1;i--){const q=o.tr[i],f=1-i/o.tr.length;eP(q[0],q[1],[190,220,255],.5*f*o.a);if(i%3===0)L(q[0],q[1],8,[170,210,255],.12*f*o.a)}
    const pu=.8+.2*Math.sin(t*5+o.ph);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const d=Math.abs(dx)+Math.abs(dy);if(d>3)continue;eP(o.x+dx,o.y+dy,d<2?[240,248,255]:[175,208,255],(d<2?1.2:.6)*o.a*pu)}
    for(let a=0;a<6.28;a+=.52)eP(o.x+Math.cos(a+t)*5,o.y+Math.sin(a+t)*5,[200,225,255],.3*o.a);L(o.x,o.y,52,[180,215,255],.6*o.a*pu)}}catch(e){}}}
/* 見たムービーを覚えておく */
{const _s=saveGim;saveGim=function(){const o=JSON.parse(_s());o.mv=[MV.fl.deep?1:0,MV.fl.bone?1:0];return JSON.stringify(o)}}
{const _l=loadGim;loadGim=function(js){_l(js);try{if(!js)return;const v=JSON.parse(js);if(v.mv){MV.fl.deep=!!v.mv[0];MV.fl.bone=!!v.mv[1]}}catch(e){}}}

/* ===== 潜水艦を大きく（人が一人入れるくらい） ===== */
const SSB=1.5;SUB.lamp=[27*SSB,-7*SSB];
{const so=G.objs.find(o=>o.kind==='sub');if(so){so.r=40;if(so.b)so.b.r=48}}
drawSub=function(o){const c=SUB.c;if(!c||!vis(o.x,o.y,130))return;const g=c.getContext('2d');if(!c.px){c.px=g.getImageData(0,0,c.width,c.height).data}const d=c.px,w2=Math.ceil(c.width*SSB),h2=Math.ceil(c.height*SSB),ox=Math.round(o.x-SUB.ax*SSB),oy=Math.round(o.y-SUB.ay*SSB);
  for(let y=0;y<h2;y++)for(let x=0;x<w2;x++){const i=((Math.min(c.height-1,(y/SSB)|0))*c.width+Math.min(c.width-1,(x/SSB)|0))*4;if(!d[i+3])continue;const wx=ox+x,wy=oy+y;if(solidM(wx,wy))continue;aP(wx,wy,[d[i],d[i+1],d[i+2]])}};
/* ===== 壊せる岩：さわれると分かるよう、まわりを光らせる ===== */
{const _rd=realmDraw;realmDraw=function(){_rd.apply(this,arguments);try{
  for(const g of G.breaks){if(!g.b.on||!vis(g.x,g.y,g.r+60))continue;const p=.65+.35*Math.sin(t*2.2+g.ph);
    L(g.x,g.y,g.r+46,[255,226,150],.34*p);
    for(let i=0;i<14;i++){const a=i/14*6.283+t*.35,rr=g.r+3+Math.sin(t*2+i*1.7)*1.5;eP(g.x+Math.cos(a)*rr,g.y+Math.sin(a)*rr*.95,[255,236,170],.5*p)}}}catch(e){}}}
