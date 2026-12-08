/* ---------- ボス部屋の整理・突進の水流・光る小魚のお供・瓦礫 ---------- */
const BR_in=(x,y,m)=>x>HALL[0]-m&&x<HALL[2]+m&&y>HALL[1]-m&&y<HALL[3]+m;
/* ① ボスの間では、赤いクラゲ・背景のクラゲ・アンモナイトを出さない */
for(let i=AMB.length-1;i>=0;i--)if(BR_in(AMB[i].x,AMB[i].y,40))AMB.splice(i,1);
for(let i=G.pods.length-1;i>=0;i--)if(G.pods[i].kind==='ejelly'&&BR_in(G.pods[i].x,G.pods[i].y,40))G.pods.splice(i,1);
for(let i=frails.length-1;i>=0;i--)if(frails[i].kind==='ejelly'&&BR_in(frails[i].x,frails[i].y,20))frails.splice(i,1);
const brCam=()=>BR_in(cx+W/2,cy+H/2,60);
{const _a=ancientDraw;ancientDraw=function(c,l){if(brCam())return;_a(c,l)}}
{const _b=bgJellyDraw;bgJellyDraw=function(c,l){if(brCam())return;_b(c,l)}}
{const _p=drawPhantom;drawPhantom=function(a){if(BR_in(a.x,a.y,160))return;_p(a)}}
/* ② 突進のあとの水流：よけても少し流される */
const WAKE={t:9,dx:0,dy:0,last:null};
{const _bu=bossUpdate;bossUpdate=function(dt){
  if(BOSS.on&&BOSS.mode==='charge'){const l=Math.hypot(BOSS.vx,BOSS.vy)||1;WAKE.last=[BOSS.vx/l,BOSS.vy/l]}
  else if(WAKE.last&&BOSS.on&&BOSS.mode!=='charge'){WAKE.dx=WAKE.last[0];WAKE.dy=WAKE.last[1];WAKE.t=0;WAKE.last=null;shake=Math.max(shake,4)}
  _bu(dt);
  if(WAKE.t<2.6&&state==='play'){WAKE.t+=dt;const P=host||soul,k=Math.pow(1-WAKE.t/2.6,1.5)*.045;if(BR_in(P.x,P.y,10)&&!(host&&host.kind==='lancet')){P.vx+=WAKE.dx*k;P.vy+=WAKE.dy*k}
    if(R()<.6)bubbles.push({x:camX+R()*W,y:camY+R()*H,vx:WAKE.dx*(1.5+R()),vy:WAKE.dy*(1.5+R())-.2,r:.8+R()*.8,l:1.2})}}}
/* ③ 岩落とし：シルエットを横切らせず、体が強く光って画面外へ → 大きな揺れ → 瓦礫 */
{const _cd=bossCrossDraw;bossCrossDraw=function(){/* 横切る影は描かない */}}
{const _bd=bossDraw;bossDraw=function(){_bd();
  if(BOSS.on&&BOSS.mode==='dive'&&BOSS.next==='cross'){const k=clamp(BOSS.mt/1.2,0,1);BOSS.layer=0;BOSS.glow=1+2.2*k;L(BOSS.x,BOSS.y,70+90*k,[210,235,255],.35+.5*k);if(k>.7){shake=Math.max(shake,3)}}}}
{const _cs=bossCrossStart;bossCrossStart=function(){_cs();
  for(const o of G.objs)if(o.fall&&!o.dead)o.brick=true}}
/* ④ 瓦礫：持ちやすいサイズのレンガの塊。表面の苔がぼんやり光る */
function brickSprite(r,seed){const px=[],mos=[],N=r*2+3;
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const a=Math.atan2(dy,dx),rr=r*(.8+h1(seed*7+Math.round(a*3)+9)*.3);if(Math.hypot(dx*.95,dy*1.1)>rr)continue;
    const row=Math.floor((dy+r)/3),off=(row%2)*3,mort=((dy+r)%3===2)||((dx+r+off)%6===5);
    let c=mort?[54,50,48]:h2(dx+seed,dy)>.7?[118,98,86]:[104,88,78];if(dy<-r*.55&&!mort)c=[128,110,96];
    px.push(dx,dy,c);if(!mort&&dy<-r*.15&&h2(dx*3+seed,dy*5)>.62){px.push(dx,dy,[64,120,56]);mos.push(dx,dy)}}
  return{px,mos}}
{const _dr=drawRockObj;drawRockObj=function(o){if(!(o.brick||o.fall||BR_in(o.x,o.y,0)))return _dr(o);
  if(!o.bs)o.bs=brickSprite(Math.max(4,Math.round(o.r||6)),(o.x*7+o.y*3)|0);const p=o.bs.px;for(let i=0;i<p.length;i+=3)aP(o.x+p[i],o.y+p[i+1],p[i+2]);
  const m=o.bs.mos,pu=.7+.3*Math.sin(t*1.6+o.x);for(let i=0;i<m.length;i+=2)eP(o.x+m[i],o.y+m[i+1],[120,255,140],.5*pu);L(o.x,o.y-2,16,[110,240,130],.18*pu)}}
/* ⑤ 光る小魚のお供：祭壇に石を捧げるたびに増える（1・3・15匹） */
const ESC={f:[],n:0,ed:[-1,0],scat:0,safe:null,mode:''};
function escortBonus(){const n=ESC.n;return n>=25?10:n>=5?5:n>=1?2:0}
function escUpdate(dt){
  const k=G.sockets.filter(s=>s.filled).length,want=[0,1,5,25][Math.min(3,k)];
  if(state==='title'||state==='intro'){ESC.f.length=0;ESC.n=0;return}
  const P=host||soul;
  while(ESC.f.length<want){const i=ESC.f.length;ESC.f.push({x:P.x-8,y:P.y+4,vx:0,vy:0,ph:R()*6,hue:(i*47+20)%360,i})}
  ESC.f.length=Math.min(ESC.f.length,want);ESC.n=want;
  if(!want||state!=='play'&&state!=='bossIntro')return;
  const sp=Math.hypot(P.vx,P.vy);if(sp>.25){ESC.ed[0]+=(P.vx/sp-ESC.ed[0])*.08;ESC.ed[1]+=(P.vy/sp-ESC.ed[1])*.08}
  const el=Math.hypot(ESC.ed[0],ESC.ed[1])||1,ex=ESC.ed[0]/el,ey=ESC.ed[1]/el,px=-ey,py=ex;
  /* ボス戦：咆哮で一瞬散り、突進中は安全な場所へ誘導する */
  const bm=BOSS.on?BOSS.mode:'';
  if(bm==='roar'&&ESC.mode!=='roar'){ESC.scat=.7;for(const f of ESC.f){const a=Math.atan2(f.y-P.y,f.x-P.x)+(R()-.5);f.vx=Math.cos(a)*3.2;f.vy=Math.sin(a)*3.2}}
  if(bm==='charge'&&ESC.mode!=='charge'){const l=Math.hypot(BOSS.vx,BOSS.vy)||1,dx=BOSS.vx/l,dy=BOSS.vy/l,nx=-dy,ny=dx,s=(P.x-BOSS.x)*nx+(P.y-BOSS.y)*ny;let side=s>=0?1:-1;
    const tryT=sd=>{const x=clamp(P.x+nx*sd*70,HALL[0]+18,HALL[2]-18),y=clamp(P.y+ny*sd*70,HALL[1]+18,HALL[3]-18);return{x,y,d:Math.abs((x-BOSS.x)*nx+(y-BOSS.y)*ny)}};
    let c=tryT(side);const c2=tryT(-side);if(c2.d>c.d+10)c=c2;ESC.safe=c}
  if(bm!=='charge')ESC.safe=null;
  ESC.mode=bm;ESC.scat=Math.max(0,ESC.scat-dt);
  for(const f of ESC.f){let tx,ty,kk=.022;
    if(ESC.safe&&bm==='charge'){const a=f.i/Math.max(1,ESC.f.length)*6.283;tx=ESC.safe.x+Math.cos(a+t)*(6+f.i%4*3);ty=ESC.safe.y+Math.sin(a+t)*(6+f.i%4*3);kk=.07}
    else{const back=24+(f.i%5)*6+Math.floor(f.i/5)*5,side=Math.sin(t*1.3+f.ph)*7+((f.i%3)-1)*8;tx=P.x-ex*back+px*side;ty=P.y-ey*back+py*side+Math.sin(t*2+f.ph)*3}
    if(ESC.scat<=0){f.vx+=(tx-f.x)*kk;f.vy+=(ty-f.y)*kk}
    f.vx*=ESC.scat>0?.96:.86;f.vy*=ESC.scat>0?.96:.86;const v=Math.hypot(f.vx,f.vy),mx=ESC.safe?4.2:3;if(v>mx){f.vx*=mx/v;f.vy*=mx/v}
    if(Math.hypot(f.x-P.x,f.y-P.y)>180){f.x=P.x-ex*10;f.y=P.y-ey*10;f.vx=f.vy=0}
    let nx=f.x+f.vx,ny=f.y+f.vy;if(solidM(nx,f.y))f.vx*=-.4;else f.x=nx;if(solidM(f.x,ny))f.vy*=-.4;else f.y=ny}}
function escDraw(){if(!ESC.f.length)return;
  for(const f of ESC.f){if(!vis(f.x,f.y,20))continue;
    const h=f.hue/60,c=[0,0,0],i=Math.floor(h)%6,fr=h-Math.floor(h),q=1-fr,col=[[1,fr,0],[q,1,0],[0,1,fr],[0,q,1],[fr,0,1],[1,0,q]][i].map(v=>80+v*175),
      d=f.vx>=0?1:-1,fl=Math.sin(t*14+f.ph)>0?1:0;
    aP(f.x,f.y,col.map(v=>v*.7));aP(f.x-d,f.y,col.map(v=>v*.55));aP(f.x-2*d,f.y-fl+(1-fl),col.map(v=>v*.45));
    eP(f.x,f.y,col,.9);eP(f.x-d,f.y,col,.45);eP(f.x+d,f.y,[255,255,255],.35);L(f.x,f.y,15,col,.42)}}
{const _u=update;update=function(dt){_u(dt);try{escUpdate(dt)}catch(e){}}}
{const _pd=pulseDraw;pulseDraw=function(){_pd();try{escDraw()}catch(e){}}}
