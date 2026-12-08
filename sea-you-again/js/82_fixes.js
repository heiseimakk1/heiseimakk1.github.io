/* ---------- 調整（その4） ----------
   ①巣の石柱：動かしたあとに壁判定が残らないようにする／小さいイカ（squid）では動かせない
   ②電気：通電した柱は強く光る／電気のマーク（稲妻）をわかりやすい形にする
   ③大深海：右下の岩の入り口を見やすく／岩に埋まった導魚を出す／右の空間の水草の門は「見える所で光ったとき」だけ開く＋通り道を狭めて横を抜けられなくする */

/* ===== ① 巣の石柱 ===== */
{const _u=update;update=function(dt){_u.apply(this,arguments);
  for(const o of G.objs)if(o.pillar&&o.b){o.b.ox=o.x-o.ax;o.b.oy=o.y-o.ay}}}
{const _cc=canCarry;canCarry=function(h,o){if(o&&o.pillar&&h&&h.kind!=='gsquid')return false;return _cc.apply(this,arguments)}}

/* ===== ② 稲妻のマーク（塗りつぶした、ひと目で稲妻とわかる形） ===== */
const BOLTP=[[.5,-6.5],[4,-6.5],[1.5,-1],[5,-1],[-2.5,7],[-.5,1.8],[-4,1.8]];
const boltIn=(px,py)=>{let c=false;for(let i=0,j=BOLTP.length-1;i<BOLTP.length;j=i++){const[xi,yi]=BOLTP[i],[xj,yj]=BOLTP[j];if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)c=!c}return c};
bolt=function(x,y,on,sc=1){
  x=Math.round(x);y=Math.round(y);const R2=Math.ceil(7.5*sc),pul=on?1:.6+.25*Math.sin(t*2.4);
  for(let dy=-R2;dy<=R2;dy++)for(let dx=-R2;dx<=R2;dx++){const px=dx/sc,py=dy/sc;if(!boltIn(px,py))continue;
    const edge=!boltIn((dx-1)/sc,py)||!boltIn((dx+1)/sc,py)||!boltIn(px,(dy-1)/sc)||!boltIn(px,(dy+1)/sc);
    aP(x+dx,y+dy,edge?[40,44,62]:[74,80,102]);
    eP(x+dx,y+dy,on?(edge?[160,232,255]:[255,255,255]):(edge?[150,205,255]:[96,146,225]),pul)}
  if(on)L(x,y,Math.max(34,26*sc),[170,235,255],.45);else L(x,y,18,[120,170,235],.14)}
/* 電気の扉（D2）のマーク：大きな稲妻 */
{const _dm=doorMarkDraw;doorMarkDraw=function(){const d=G.doors.D2;G.doors.D2=null;try{_dm.apply(this,arguments)}finally{G.doors.D2=d}
  if(d&&vis((d.x0+d.x1)/2,(d.y0+d.y1)/2,60)){const o=Math.min(1,d.open||0);if(o<.3)bolt((d.x0+d.x1)/2,(d.y0+d.y1)/2,o>0,1.45)}}}
/* 通電した柱：柱全体が白く強く光り、まわりに光が広がる。通電した瞬間は光の輪が走る */
function pillarGlow(){for(const p of G.pillars){if(!(p.lit>0)||!vis(p.x,p.y,140))continue;
  const k=p.lit,pul=.8+.2*Math.sin(t*9+p.ph*3);
  for(let y=-24;y<24;y++)for(let x=-6;x<6;x++){const e=(x===-6||x===5)?.55:1;eP(p.x+x,p.y+y,[190,245,255],.6*k*pul*e)}
  for(let y=-26;y<26;y+=2)eP(p.x+((y>>1)&1?1:-1),p.y+y,[255,255,255],.9*k*pul);
  L(p.x,p.y,150,[140,225,255],.9*k*pul);L(p.x,p.y,60,[235,252,255],.7*k);
  if(k<1){const r=16+k*100,n=Math.round(r*1.6);for(let a=0;a<n;a++){const an=a/n*6.283;eP(p.x+Math.cos(an)*r,p.y+Math.sin(an)*r*.8,[215,250,255],(1-k)*.95)}}
  if(R()<.4)arc(p.x,p.y-24+R()*48,p.x+(R()-.5)*60,p.y+(R()-.5)*70,[225,250,255],.55)}}
{const _rd=realmDraw;realmDraw=function(){_rd.apply(this,arguments);try{pillarGlow()}catch(e){}}}

/* ===== ③ 大深海・右下の岩の入り口を見やすく ===== */
{const MX=900;
  for(let i=OW.length-1;i>=0;i--){const w=OW[i],d=Math.abs(w.x-MX);if(w.y>3480&&d<62)OW.splice(i,1);else if(w.y>3480&&d<125)w.L=Math.min(w.L,20)}
  for(let i=OGD.length-1;i>=0;i--){const o=OGD[i];if(o.y>3500&&o.y<3660&&Math.abs(o.x-MX)<50)OGD.splice(i,1)}}
/* 入り口に、やわらかい青白い光（岩をこわすまで） */
{const _rd=realmDraw;realmDraw=function(){_rd.apply(this,arguments);try{
  const g=G.breaks[0];if(!g||!g.b.on||cx>1020||cx+W<780||cy>3700||cy+H<3480)return;const p=.6+.4*Math.sin(t*1.6);
  L(g.x,g.y-6,70,[170,215,255],.28*p);for(let i=0;i<3;i++){const a=t*.7+i*2.1;eP(g.x+Math.cos(a)*(g.r+4),g.y-6+Math.sin(a)*(g.r*.7),[200,230,255],.35*p)}}catch(e){}}}

/* ===== ③ 岩に埋まってしまった導魚を、右の空間へ出す ===== */
for(const f of FF.fish){if(!solidM(f.x|0,f.y|0))continue;let done=false;
  for(let r=2;r<60&&!done;r+=2)for(let a=0;a<6.28&&!done;a+=.35){const x=Math.round(f.x+14+Math.cos(a)*r),y=Math.round(f.y+Math.sin(a)*r);
    let ok=true;for(const[dx,dy]of[[0,0],[5,0],[-5,0],[0,5],[0,-5]])if(solidM(x+dx,y+dy))ok=false;
    if(ok){f.x=f.sx=x;f.y=f.sy=y;done=true}}}

/* ===== ③ 右の空間の水草の門：通り道が広くて横を抜けられた → 門の幅ぴったりにせまくする ===== */
{const g=G.gates[0];if(g){const gx=g.x,gy=g.y,r=g.r;
  for(let y=gy-10;y<=gy+10;y++){const hw=Math.sqrt(Math.max(0,r*r-(y-gy)*(y-gy)))-2;
    for(let x=gx-62;x<=gx+50;x++){if(Math.abs(x-gx)>hw&&M[y*WW+x]===0)M[y*WW+x]=1}}
  dtRegion(gx-80,gy-30,gx+70,gy+30)}}

/* ===== ③ 水草の門は、光が「見える所」で光ったときだけ開く（かべの向こうの光では開かない） ===== */
{const _ol=onLight;onLight=function(x,y){const m=[];for(const g of G.gates)if(g.open===0&&!(Math.hypot(g.x-x,g.y-y)<300&&ltSee(x,y,g.x,g.y))){g.open=-1;m.push(g)}
  try{return _ol.apply(this,arguments)}finally{for(const g of m)if(g.open===-1)g.open=0}}}

/* ===== タカアシガニ：急な斜めの坂も登れる／上を押し続けると、少しだけ浮かび上がれる ===== */
{const _hs=hostAnim;hostAnim=function(h,dt){const r=_hs.apply(this,arguments);if(h.kind!=='scrab')return r;
  const ix=INP[0];
  if(Math.abs(ix)>.1){const sg=ix>0?1:-1;if(hostHit(h,h.x+sg*2,h.y)){for(let dy=7;dy<=18;dy++){if(!hostHit(h,h.x+sg*2,h.y-dy)){h.y-=dy;h.x+=sg*2;break}}}}
  let gap=99;for(let q=2;q<=30;q++)if(hostHit(h,h.x,h.y+q)){gap=q;break}
  if(INP[1]<-.25&&gap<28&&!hostHit(h,h.x,h.y-2))h.vy=Math.max(h.vy-.09,-.55);/* がんばって上を押すと、ふわっと浮く（高くは上がれない） */
  return r}}

/* ===== 潜水艦のまわりで動けなくなったら、すき間へ押し出す（置いた瞬間に重なる／下の狭いすき間にはまる、の対策） ===== */
{const _u=update;update=function(dt){_u.apply(this,arguments);
  const so=G.objs.find(o=>o.kind==='sub');if(!so||!so.b||!so.b.on||so.held||state!=='play')return;
  const P=host||soul;if(!P||Math.hypot(P.x-so.x,P.y-so.y)>120)return;
  const hit=(x,y)=>host?hostHit(host,x,y):solid(x,y);
  if(!hit(P.x,P.y))return;
  let best=null;for(let r=3;r<=80&&!best;r+=3)for(let a=0;a<6.2832;a+=.2){const x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r;if(!hit(x,y)){best=[x,y];break}}
  if(best){const d=Math.hypot(best[0]-P.x,best[1]-P.y)||1,st=Math.min(d,3.5);P.x+=(best[0]-P.x)/d*st;P.y+=(best[1]-P.y)/d*st;P.vx*=.5;P.vy*=.5;if(host){soul.x=host.x;soul.y=host.y}}}}

/* ===== リュウグウノツカイ：回転尻尾攻撃（体をぐるぐる回して、まわりをなぎ払う） ===== */
HD.oar.cd=1.7;
const OSPIN=.95;
doSlap=function(){host.spinT=OSPIN;host.spD=host.dir<0?-1:(R()<.5?1:-1);host.spHitT=0;host.slapT=0;host.spA0=null;
  tone(150,.5,.12,'triangle',60);tone(220,.7,.07,'sawtooth',90);tone(90,.9,.08,'sine',45);try{sfxOne('hit',.35,{cd:.1})}catch(e){}}
{const _oc=oarChain;oarChain=function(h,dt){_oc.apply(this,arguments);
  if(!(h.spinT>0)||!h.ch)return;
  const N=h.ch.length,SG=1.6,tl=h.ch[N-1];
  if(h.spA0===null||h.spA0===undefined)h.spA0=Math.atan2(tl.y-h.y,tl.x-h.x);
  const k=1-h.spinT/OSPIN,e=k*k*(3-2*k),ang=h.spA0+h.spD*e*Math.PI*4;/* 2回転（回りはじめはゆっくり、中ほどは速く、最後にゆっくり） */
  for(let i=1;i<N;i++){const a=ang-h.spD*(i/N)*(1.1*Math.sin(k*Math.PI));h.ch[i].x=h.x+Math.cos(a)*i*SG;h.ch[i].y=h.y+Math.sin(a)*i*SG}}}
{const _hA=hostAnim;hostAnim=function(h,dt){const r=_hA.apply(this,arguments);
  if(h.kind==='oar'&&h.spinT>0){h.spinT=Math.max(0,h.spinT-dt);h.spHitT=Math.max(0,(h.spHitT||0)-dt)}return r}}
{const _ah=abilityHits;abilityHits=function(){_ah.apply(this,arguments);
  if(!host||host.kind!=='oar'||!(host.spinT>0)||!host.ch)return;
  const ch=host.ch;if(host.spHitT<=0){for(let i=8;i<ch.length;i+=3){if(hurtAt(ch[i].x,ch[i].y,10,'slap')){host.spHitT=.3;shake=Math.max(shake,4);try{sfxOne('hit',.4,{cd:.12})}catch(e){}break}}}
  for(const o of G.objs){if(o.held||o.placed||o.kind==='boulder'||o.kind==='sub')continue;for(let i=8;i<ch.length;i+=4){const d=Math.hypot(o.x-ch[i].x,o.y-ch[i].y);if(d<20){o.vx+=(o.x-ch[i].x)/(d||1)*1.2;o.vy+=(o.y-ch[i].y)/(d||1)*1.2;break}}}}}

/* ===== 巣の石柱：離したあとに勝手に沈んで、見えない通路をふさがないよう、その場にとどまる ===== */
{const _u=update;update=function(dt){_u.apply(this,arguments);
  for(const o of G.objs)if(o.pillar&&!o.held&&o.free){o.vy-=.029;o.vy*=.9;o.vx*=.9}}}
