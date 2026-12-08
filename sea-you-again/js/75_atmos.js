/* ---------- 12/4：舞い上がる光る粒（湖の底）・光の柱とちり（神殿の入口）・透明な魚とメンダコの乗っ取り ---------- */

/* ===== ⑤ 湖の底・大深海の砂：泳ぐと砂が舞い上がり、ウミホタルのような青い光の粒もまじる（ボス戦後に天井が崩れたら無効） ===== */
const SD={pts:[],x0:60,x1:950};
function sdFloor(x){return typeof ocFloor==='function'?ocFloor(x):null}
function sdUpdate(dt){
  if(G.collapsed){SD.pts.length=0;return}
  const P=host||soul;
  if(state==='play'&&P&&P.x>SD.x0&&P.x<SD.x1&&P.y>3200){const f=sdFloor(P.x),gap=f===null?99:f-P.y;
    if(gap<38&&gap>-6){const sp=Math.hypot(P.vx||0,P.vy||0);
      if(sp>.25&&SD.pts.length<260&&R()<Math.min(1,sp*.9)){const n=sp>1.2?3:2;for(let i=0;i<n;i++){const g=R()<.3;
        SD.pts.push(g?{k:1,x:P.x+(R()-.5)*18,y:f-1-R()*2,vx:(R()-.5)*.35+(P.vx||0)*.12,vy:-.15-R()*.35,l:1,ph:R()*6,s:R()<.15?2:1}
                     :{k:0,x:P.x+(R()-.5)*22,y:f-1-R()*2,vx:(R()-.5)*.5+(P.vx||0)*.2,vy:-.12-R()*.3,l:1,ph:R()*6,s:R()<.3?2:1})}}}}
  for(let i=SD.pts.length-1;i>=0;i--){const p=SD.pts[i];p.x+=p.vx+Math.sin(t*1.7+p.ph)*.08;p.y+=p.vy;if(p.k){p.vy*=.995;p.l-=dt*.3}else{p.vy+=.0035;p.vy*=.99;p.l-=dt*.4}p.vx*=.99;if(p.l<=0)SD.pts.splice(i,1)}}
function sdDraw(){
  if(G.collapsed)return;
  if(camX+W<SD.x0-20||camX>SD.x1+20||camY+H<3200||camY>3700)return;
  for(const p of SD.pts){const a=Math.min(1,p.l*1.6);
    if(p.k){const b=a*(.6+.4*Math.sin(t*6+p.ph));eP(p.x,p.y,[110,215,255],b*.9);if(p.s===2){eP(p.x+1,p.y,[110,215,255],b*.5);eP(p.x,p.y+1,[110,215,255],b*.5)}}
    else{const b=a*.3;eP(p.x,p.y,[170,152,116],b);if(p.s===2){eP(p.x+1,p.y,[170,152,116],b*.6);eP(p.x,p.y+1,[170,152,116],b*.6)}}}}

/* ===== ⑥ 神殿の入口の部屋：天井の割れ目から差す細い光の柱と、その中を漂うちり ===== */
const BM={ph:[0,2.1,4.3],items:[[440,4300,.1,5],[466,4300,-.08,4],[530,4056,0,6]]};
function bmDraw(){
  for(let b=0;b<BM.items.length;b++){const[sx,sy,sl,w0]=BM.items[b];if(camX+W<sx-120||camX>sx+120)continue;
    let ey=sy;for(let y=sy;y<sy+520;y++){const x=sx+sl*(y-sy);if(solidM(x|0,y|0))break;ey=y}
    if(ey<camY-2||sy>camY+H+2)continue;const len=Math.max(1,ey-sy),ph=BM.ph[b];
    const ya=Math.max(sy,Math.floor(camY)-2),yb=Math.min(ey,Math.ceil(camY+H)+2);
    for(let y=ya;y<=yb;y++){const s=(y-sy)/len,x=sx+sl*(y-sy)+Math.sin(t*.2+ph+y*.01)*1.2,w=w0+s*3,fade=Math.min(1,s*6)*(1-Math.pow(s,6)),a=.17*(.75+.25*Math.sin(t*.5+ph))*fade;
      for(let o=-w;o<=w;o++){const e=1-Math.abs(o)/(w+1);eP(Math.round(x+o),y,[165,210,235],a*e)}}
    /* 光の中を漂うちり */
    for(let i=0;i<12;i++){const s=((i*.083+ph*.1-t*.012)%1+1)%1,y=sy+s*len;if(y<camY-3||y>camY+H+3)continue;const x=sx+sl*(y-sy)+Math.sin(t*.6+i*1.7+ph)*(w0*.9);eP(Math.round(x),Math.round(y),[225,238,248],(.35+.35*Math.sin(t*2+i*2.1))*Math.min(1,s*5)*(1-s*.5))}
    /* 床にたまる光だまり */
    if(ey>camY&&ey<camY+H+40)L(sx+sl*len,ey-3,34,[150,200,230],.2*(.8+.2*Math.sin(t*.7+ph)))}}

/* ===== ⑦ 透明な魚（グラスフィッシュ）：中型。能力なし。光を当てると体が透けて、中の光る核と骨が見える ===== */
HD.glass={hp:3,ac:.048,dm:.958,bx:10,by:5,ab:null,cd:1};HPMAX.glass=3;FR.glass=9;
HD.mendako={hp:3,ac:.04,dm:.955,bx:7,by:6,ab:null,cd:1};HPMAX.mendako=3;FR.mendako=7;
function drawGlass(h,mode){
  const wk=mode==='frail'||mode==='down',hm=h===host;
  let d,a;if(hm){d=faceFlip(h)?-1:1;a=h.ang||0;if(d<0)a=Math.PI-a;a=Math.atan2(Math.sin(a),Math.cos(a));a=clamp(a,-.8,.8)}else{d=h.dir||1;a=(h.tilt||0)*.5}
  const ca=Math.cos(a),sa=Math.sin(a),X=h.x,Y=h.y;
  const W2=(lx,ly)=>[Math.round(X+d*(lx*ca-ly*sa)),Math.round(Y+lx*sa+ly*ca)];
  /* 周りの光を読んで、どれくらい透けて見えるかを決める（アンコウの光・灯りの花・自分の光など） */
  let s=0;for(let i=0;i<lights.length;i+=5){const dd=Math.hypot(lights[i]-X,lights[i+1]-Y),r=lights[i+2];if(dd<r)s+=lights[i+4]*(1-dd/r)}
  const tg=Math.max(.42,clamp(s*.9,0,.7),(h.fl||0)*.7,hm?.55:0);h.lit=(h.lit||0)+(tg-(h.lit||0))*.12;if(h.fl>0)h.fl=Math.max(0,h.fl-.012);
  const lit=mode==='down'?0:h.lit,ph=h.ph||0;
  const EDGE=wk?[232,160,160]:[150,225,255],BONE=wk?[240,190,180]:[205,242,255],CORE=wk?[255,140,110]:[190,255,240],DK=[14,22,34];
  const ed=.2+.8*lit,dim=mode==='down'?.35:1;
  const hh=lx=>Math.max(.8,4*Math.pow(Math.sin(Math.PI*clamp((lx+11)/22,0,1)),.8));
  /* 輪郭（体は塗らない＝透けている） */
  let pv=null;for(let lx=-9;lx<=10;lx++){const r=Math.round(hh(lx));for(const sg of[-1,1]){const ly=sg*r;const[px,py]=W2(lx,ly);aP(px,py,[EDGE[0]*ed*dim*.8+8,EDGE[1]*ed*dim*.8+10,EDGE[2]*ed*dim*.8+14]);eP(px,py,EDGE,(.1+.35*lit)*dim)}
    if(pv!==null&&Math.abs(pv-r)>1)for(let q=Math.min(pv,r)+1;q<Math.max(pv,r);q++)for(const sg of[-1,1]){const[px,py]=W2(lx,sg*q);eP(px,py,EDGE,(.1+.3*lit)*dim)}pv=r}
  /* 尾びれ・背びれ（細い線） */
  const fin=(x1,y1,x2,y2)=>{const A=W2(x1,y1),B=W2(x2,y2);line(A[0],A[1],B[0],B[1],(px,py)=>eP(px,py,EDGE,(.08+.3*lit)*dim))};
  fin(-9,0,-14,-4);fin(-9,0,-14,4);fin(-14,-4,-12,0);fin(-14,4,-12,0);fin(-2,-4,-5,-7);fin(-5,-7,-7,-3);fin(-2,4,-4,6.5);
  /* 背骨・あばら骨・頭の骨 */
  for(let lx=-8;lx<=7;lx++){const[px,py]=W2(lx,0);eP(px,py,BONE,(.07+.55*lit)*dim)}
  for(const lx of[-6,-4,-2,2,4]){const r=Math.round(hh(lx)*.75);for(let q=1;q<=r;q++)for(const sg of[-1,1]){const[px,py]=W2(lx,sg*q);eP(px,py,BONE,(.04+.4*lit)*dim*(1-q/(r+2)))}}
  for(let q=0;q<5;q++){const an=-1.2+q*.6,[px,py]=W2(8+Math.cos(an)*1.5,Math.sin(an)*3);eP(px,py,BONE,(.05+.35*lit)*dim)}
  /* 目 */
  {const[px,py]=W2(7,-1);aP(px,py,DK);aP(px,py+1,DK);const[qx,qy]=W2(8,-1);eP(qx,qy,[210,245,255],(.2+.4*lit)*dim)}
  /* 光る核（体の中心）と、小さな2つ目の核 */
  if(mode!=='down'){const pu=.8+.2*Math.sin(t*3.2+ph),ca2=(.3+.5*lit)*pu;
    for(let y=-2;y<=2;y++)for(let x=-3;x<=3;x++){const e=x*x/9+y*y/4;if(e>1)continue;const[px,py]=W2(x+.5,y*.8+.4);eP(px,py,[CORE[0],CORE[1]-25*e,CORE[2]-45*e],ca2*(1-e*.55))}
    for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){if(x*x+y*y>1.5)continue;const[px,py]=W2(-4+x,1+y);eP(px,py,CORE,(.08+.3*lit)*pu*.8)}
    const[lx2,ly2]=W2(.5,.4);L(lx2,ly2,14+16*lit,CORE,.05+.16*lit+(hm?.08:0))}}
/* メンダコの乗っ取り：既存のドット絵（13×12の12コマ）をそのまま使う。能力なし */
function drawMendakoHost(h,mode){
  const wk=mode==='frail',dn=mode==='down',hm=h===host,sp=Math.hypot(h.vx||0,h.vy||0),d=hm?(faceFlip(h)?-1:1):(h.dir||1);
  const fi=Math.floor(t*(2.2+sp*6+(h.puffT>0?10:0))+(h.ph||0)*2)%MD_F.length,F=MD_F[fi],bob=Math.round(Math.sin(t*1.6+(h.ph||0))*.8),ox=Math.round(h.x-MD_PX),oy=Math.round(h.y-MD_PY)+bob;
  for(let y=0;y<F.length;y++){const row=F[y];for(let x=0;x<row.length;x++){const c=row[x];if(c==='.')continue;let col=MD_PAL[+c];
    if(wk)col=[Math.min(255,col[0]+30),col[1]+36,col[2]+36];if(dn)col=[col[0]*.35,col[1]*.35,col[2]*.35];
    aP(d>0?ox+x:Math.round(h.x+MD_PX)-x-1,oy+y,col)}}
  if(hm){eP(h.x,h.y,[255,150,130],.05);L(h.x,h.y,14,[255,130,110],.06)}}
{const _dc=drawCreature;drawCreature=function(c,m){if(c.kind==='glass'){drawGlass(c,m);return}if(c.kind==='mendako'){drawMendakoHost(c,m);return}_dc.apply(this,arguments)}}
{const _ha=hostAnim;hostAnim=function(h,dt){if(h.kind==='glass'||h.kind==='mendako'){steerAng(h,.07);return}_ha.apply(this,arguments)}}
/* アンコウの光を受けた透明な魚は、しばらく中の核と骨がくっきり見える */
{const _ol=onLight;onLight=function(x,y){_ol.apply(this,arguments);for(const c of frails)if(c.kind==='glass'&&Math.hypot(c.x-x,c.y-y)<230)c.fl=1;if(host&&host.kind==='glass')host.fl=1}}

/* ---- 組み込み ---- */
{const _rd=realmDraw;realmDraw=function(){_rd.apply(this,arguments);try{sdDraw();bmDraw()}catch(e){}}}
{const _u=update;update=function(dt){_u.apply(this,arguments);sdUpdate(dt)}}

/* ---- 配置 ---- */
/* 始まりの海のメンダコ（背景）は、野生の生き物にする。倒すと赤くなって乗り移れる（シーラカンスと同じ） */
for(let i=AMB.length-1;i>=0;i--)if(AMB[i].kind==='dumbo'){const a=AMB[i];AMB.splice(i,1);beast('mendako',a.hx!==undefined?a.hx:a.x,a.hy!==undefined?a.hy:a.y,{R:130})}
try{const[mx,my]=freeSpot(560,820,3400,3470);beast('mendako',mx,my,{R:110})}catch(e){}
/* 透明な魚：湖に3匹、森の手前に2匹（普通に泳いでいる） */
for(const[x,y]of[[480,3300],[640,3390],[760,3330],[1010,3450],[1090,3400]])beast('glass',x,y,{R:120});
/* メンダコ：ときどき、ふよっと素早く進む（野生・乗り移り中どちらも） */
{const _u=update;update=function(dt){_u.apply(this,arguments);if(state!=='play')return;
  for(const b of beasts)if(b.kind==='mendako'){b.pt=(b.pt||R()*1.5)-dt;b.puffT=Math.max(0,(b.puffT||0)-dt);if(b.pt<=0&&b.st!=='flee'){b.pt=1.3+R()*1.2;const dx=b.tx-b.x,dy=b.ty-b.y,d=Math.hypot(dx,dy)||1;b.vx+=dx/d*.55;b.vy+=dy/d*.55;b.puffT=.4}}
  if(host&&host.kind==='mendako')host.puffT=Math.max(0,(host.puffT||0)-dt)}}
{const _ua=useAbility;useAbility=function(){if(host&&host.kind==='mendako'&&abilCd<=0&&state==='play'){abilCd=1.1;const a=$('abil');a.classList.add('hit');setTimeout(()=>a.classList.remove('hit'),150);
  const an=host.ang||0,dx=INP[2]>.2?INP[0]:Math.cos(an),dy=INP[2]>.2?INP[1]:Math.sin(an),d=Math.hypot(dx,dy)||1;host.vx+=dx/d*2.3;host.vy+=dy/d*2.3;host.puffT=.5;
  tone(260,.45,.07,'sine',520);tone(130,.5,.05,'sine',260);return}return _ua.apply(this,arguments)}}
