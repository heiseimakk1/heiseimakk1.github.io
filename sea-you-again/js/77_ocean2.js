/* ---------- 大深海 その2：背景のクジラと神殿の影／ホタルイカの群れ／海底の小さな生き物／歩く生き物／ヒトデとウミユリの花畑 ---------- */

/* ===== 背景の層：遠くを泳ぐ大きなクジラと、海の底に見える神殿の影（どちらも透けない。背景の岩に近い色） ===== */
const BW={x:330,d:1,g:null,gw:0,gh:0,fc:0,ok:0,wc:[34,62,92],wt:0};
function ocBgOn(){return cy+H>3150&&cy<3780&&cx<1100&&cx+W>-60}
function ocBgAlpha(){const P=host||soul,px=P?P.x:cx+W/2,py=P?P.y:cy+H/2;return state==='title'?0:clamp(Math.min((py-3150)/60,(3780-py)/60,(1080-px)/120),0,1)}
function ocBgDraw(ctx,li){
  if(li!==0||!ocBgOn())return;const al=ocBgAlpha();if(al<=.01)return;
  if(--BW.wt<=0){BW.wt=40;BW.wc=waterBlend(clamp(cx+W/2,0,WW-1),clamp(cy+H/2,0,WH-1))}
  const wc=BW.wc,f=.3,col=m=>`rgb(${Math.min(255,wc[0]*m+7)|0},${Math.min(255,wc[1]*m+9)|0},${Math.min(255,wc[2]*m+12)|0})`,mx=(cx+W/2),my=(cy+H/2),px=wx=>(wx-mx)*f+W/2,py=wy=>(wy-my)*f+H/2;
  ctx.save();ctx.globalAlpha=al;
  /* --- 海底神殿：階段ピラミッドの上に社、まわりに柱（折れた柱もある）。遠くの影なので、水の色にかなり近い --- */
  {const ax=Math.round(px(205)),gy=Math.round(py(3372));
    if(ax>-300&&ax<W+300){
      const body=col(.7),lite=col(.77),dark=col(.62),fr=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)},gh=x=>{const u=Math.abs(x)/250;return u>=1?0:Math.round(26*Math.pow(1-u*u,.8))};
      /* 丘 */
      ctx.fillStyle=body;for(let x=-250;x<=250;x++){const h=gh(x);if(h>0)ctx.fillRect(ax+x,gy+6-h,1,H)}
      /* ピラミッド：9段 */
      const T=9,TH=9;for(let i=0;i<T;i++){const w=204-i*19,y=gy-(i+1)*TH+4;fr(ax-w/2,y,w,TH,body);fr(ax-w/2,y,w,1,lite);fr(ax-w/2,y+TH-1,w,1,dark)}
      /* 中央の大階段と、両わきの手すり */
      const sy0=gy-T*TH+4,sh=T*TH;fr(ax-11,sy0,22,sh,lite);for(let y=0;y<sh;y+=3)fr(ax-11,sy0+y,22,1,dark);fr(ax-13,sy0,2,sh,dark);fr(ax+11,sy0,2,sh,dark);
      /* 頂上の社：入口の暗がりと、せりだした屋根 */
      const ty=sy0-18;fr(ax-20,ty,40,18,body);fr(ax-6,ty+6,12,12,dark);fr(ax-24,ty-4,48,4,lite);fr(ax-24,ty,48,1,dark);for(let k=-22;k<=18;k+=8)fr(ax+k,ty-7,4,3,body);
      /* 柱：まわりに立つ。折れた柱・倒れた柱もある */
      const PL=[[-214,46],[-190,46],[-166,20],[-142,46],[-118,46],[118,46],[142,12],[166,46],[190,46],[214,28]];
      for(const[dx,h]of PL){const x=ax+dx,g=gy+6-gh(dx),top=g-h;fr(x-4,top,8,h,body);fr(x-3,top,1,h,lite);fr(x+3,top,1,h,dark);fr(x-5,g-2,10,2,dark);
        if(h>=40){fr(x-6,top-3,12,3,lite);fr(x-5,top-4,10,1,body)}
        else{for(let k=-4;k<=3;k+=2)fr(x+k,top-((k+h)&1?2:0),2,2,body);fr(x+6+(dx<0?-14:0),g-3,7,3,body);fr(x+(dx<0?-16:11),g-6,6,3,lite)}}
      /* 倒れた柱 */
      {const g=gy+6-gh(-100);fr(ax-104,g-6,34,6,body);fr(ax-104,g-6,34,1,lite);fr(ax-72,g-7,2,7,dark)}}}
  /* --- クジラ：背景の層をゆっくり横切る。前半の背景のクジラと同じ形 --- */
  {BW.x+=BW.d*.22;if((BW.d>0&&BW.x>1500)||(BW.d<0&&BW.x<-500))BW.d=-BW.d;
    const L=230,gw=L+70,gh=96,cx0=24,cy0=44,wy=3335+Math.sin(t*.04)*20,sx=px(BW.x),sy=py(wy),D=BW.d;
    if(sx>-L-120&&sx<W+L+120&&!OC.gone){
      if(!BW.g||BW.g.length!==gw*gh){BW.g=new Uint8Array(gw*gh);BW.ok=0}const G=BW.g;
      if(!BW.ok||((BW.fc=(BW.fc||0)+1)&3)===0){BW.ok=1;G.fill(0);
        const prof=u=>{const b=u<.34?Math.pow(Math.sin(Math.PI/2*u/.34),.95):Math.pow(Math.cos(Math.PI/2*(u-.34)/.66),1.25);return Math.max(b,u>.5?.3:.03)},yo=u=>Math.pow(u,2)*Math.sin(t*.8-u*2.6)*7;
        for(let i=0;i<=L;i++){const u=i/L,hh=14*prof(u),y0=yo(u),top=y0-hh*.92,bot=y0+hh*(u<.3?1.05:.9);for(let y=Math.floor(top);y<=Math.ceil(bot);y++){const gx=cx0+i,gy=cy0+y;if(gx>=0&&gx<gw&&gy>=0&&gy<gh)G[gy*gw+gx]=1}}
        const poly=pts=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of pts){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
          for(let y=Math.floor(y0);y<=Math.ceil(y1);y++)for(let x=Math.floor(x0);x<=Math.ceil(x1);x++){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const[xi,yi]=pts[i],[xj,yj]=pts[j];if((yi>y+.5)!==(yj>y+.5)&&(x+.5)<(xj-xi)*(y+.5-yi)/(yj-yi)+xi)ins=!ins}const gx=cx0+x,gy=cy0+y;if(ins&&gx>=0&&gx<gw&&gy>=0&&gy<gh)G[gy*gw+gx]=1}};
        {const sw=Math.sin(t*.8)*2,u0=.27,fy=yo(u0),S=1.2;poly([[u0*L,fy+7*S],[u0*L+10*S,fy+9*S],[u0*L+22*S,fy+17*S+sw],[u0*L+25*S,fy+26*S+sw],[u0*L+15*S,fy+23*S+sw],[u0*L+6*S,fy+17*S]])}
        {const ey=yo(1),S=1.25;poly([[L-10*S,ey-3.1*S],[L-3*S,ey-6.3*S],[L+4*S,ey-15.4*S],[L+13.8*S,ey-21*S],[L+11.7*S,ey-10.5*S],[L+8.2*S,ey-3.5*S],[L+5.4*S,ey],[L+8.2*S,ey+3.5*S],[L+11.7*S,ey+10.5*S],[L+13.8*S,ey+21*S],[L+4*S,ey+15.4*S],[L-3*S,ey+6.3*S],[L-10*S,ey+3.1*S]])}}
      const body=col(.74);
      for(let gy=0;gy<gh;gy++){let run=-1,runC=null;for(let gx=0;gx<=gw;gx++){const on=gx<gw&&G[gy*gw+gx];
        if(on&&run<0){run=gx}else if(!on&&run>=0){const X=D<0?sx+(run-cx0):sx-(gx-cx0),Y=sy+(gy-cy0);
          /* 上のふちは明るく、おなかは少し明るく */
          const topEdge=gy>0?G[(gy-1)*gw+run]===0:true,lowEdge=gy<gh-1?G[(gy+1)*gw+run]===0:true;
          ctx.fillStyle=body;ctx.fillRect(Math.round(X),Math.round(Y),gx-run,1);run=-1}}}
    }}
  ctx.restore()}
function yoRow(gy,cy0){return 3}

/* ===== ホタルイカの群れ：近づくと光りながら、波のように散る ===== */
const HQS=[{x:560,y:3320,n:46},{x:800,y:3410,n:26}],HQ=[];
for(const s of HQS){s.vx=.25;s.vy=0;s.tx=s.x;s.ty=s.y;s.t=0;s.aT=-99;s.ax=0;s.ay=0;for(let i=0;i<s.n;i++)HQ.push({s,x:s.x+(R()-.5)*70,y:s.y+(R()-.5)*40,vx:0,vy:0,ox:(R()-.5)*60,oy:(R()-.5)*34,ph:R()*6,gl:0,sc:0,armed:0,d:1})}
function hqUpdate(dt){
  const P=host||soul,k60=dt*60;if(!P)return;
  for(const s of HQS){s.t-=dt;
    if(s.t<=0||Math.hypot(s.tx-s.x,s.ty-s.y)<30){s.t=10+R()*8;for(let n=0;n<16;n++){const x=400+R()*470,y=3250+R()*190,f=ocFloor(x);if(f!==null&&y<f-50&&ocFree(x,y)){s.tx=x;s.ty=y;break}}}
    /* 群れ全体はとてもゆっくり。ふわっと進んで、また漂う */
    const d=Math.hypot(s.tx-s.x,s.ty-s.y)||1,pul=.5+.5*Math.sin(t*.45+s.x*.01);s.vx+=(s.tx-s.x)/d*.0022*pul*k60;s.vy+=(s.ty-s.y)/d*.0022*pul*k60;s.vx*=Math.pow(.985,k60);s.vy*=Math.pow(.985,k60);
    const sp=Math.hypot(s.vx,s.vy);if(sp>.16){s.vx*=.16/sp;s.vy*=.16/sp}
    if(solidM(s.x+s.vx*30,s.y)){s.vx*=-1;s.t=0}if(solidM(s.x,s.y+s.vy*30)){s.vy*=-1;s.t=0}s.x+=s.vx*k60;s.y+=s.vy*k60;
    if(t-s.aT>4.5)s.aT=-99}
  for(const q of HQ){const s=q.s,dx=q.x-P.x,dy=q.y-P.y,dd=Math.hypot(dx,dy);
    if(dd<58&&s.aT<0){s.aT=t;s.ax=P.x;s.ay=P.y;for(const o of HQ)o.armed=0}
    if(s.aT>0&&!q.armed&&t-s.aT>Math.hypot(q.x-s.ax,q.y-s.ay)/85+R()*.05){q.armed=1;q.sc=1.1+R()*.7;q.gl=1;q.pt=0}
    q.pt=(q.pt||0)-dt;
    if(q.sc>0){q.sc-=dt;
      /* 光って散る：1回ぱっと進んで、すーっとすべる */
      if(q.pt<=0){q.pt=.45+R()*.35;const ax=q.x-s.ax,ay=q.y-s.ay,ad=Math.hypot(ax,ay)||1,a=Math.atan2(ay,ax)+(R()-.5)*1.2;q.vx+=Math.cos(a)*.75;q.vy+=Math.sin(a)*.75}}
    else{
      /* ふだんは、ひとつひとつが自分のペースで、ときどき「ぴゅっ」と小さく進む */
      const a=t*.13+q.ph,gx=s.x+q.ox+Math.cos(a)*12,gy=s.y+q.oy+Math.sin(a*1.3)*9,ex=gx-q.x,ey=gy-q.y,ed=Math.hypot(ex,ey)||1;
      if(q.pt<=0){q.pt=1.4+R()*2.2;const k=Math.min(.38,.08+ed*.01);q.vx+=ex/ed*k+(R()-.5)*.1;q.vy+=ey/ed*k*.8+(R()-.5)*.08}
      q.vx+=s.vx*.02*k60;q.vy+=s.vy*.02*k60;
      if(dd<30){q.vx+=dx/dd*.04*k60;q.vy+=dy/dd*.04*k60}}
    const fr=Math.pow(q.sc>0?.955:.968,k60);q.vx*=fr;q.vy*=fr;const sp=Math.hypot(q.vx,q.vy),mx=q.sc>0?1.3:.55;if(sp>mx){q.vx*=mx/sp;q.vy*=mx/sp}
    if(solidM(q.x+q.vx*6,q.y))q.vx*=-.6;if(solidM(q.x,q.y+q.vy*6))q.vy*=-.6;
    q.x+=q.vx*k60;q.y+=q.vy*k60;if(Math.abs(q.vx)>.04){const nd=q.vx>0?1:-1;if(nd!==q.d&&(q.tt=(q.tt||0)+dt)>.5){q.d=nd;q.tt=0}}else q.tt=0;
    const idle=.22+.18*Math.sin(t*1.1+q.x*.035+q.s.x*.01);q.gl=Math.max(idle,q.gl-dt*.55)}}
function hqDraw(){
  let nl=0;
  for(const q of HQ){if(q.x<cx-10||q.x>cx+W+10||q.y<cy-10||q.y>cy+H+10)continue;
    const x=Math.round(q.x),y=Math.round(q.y),d=q.d,g=q.gl,sp=Math.hypot(q.vx,q.vy),fl=Math.sin(t*9+q.ph)>0?1:0;
    /* 体：細長い三角帽子のような胴と、後ろへ流れる触腕 */
    aP(x+d*2,y,[120,132,186]);aP(x+d,y,[104,118,176]);aP(x,y,[88,104,164]);aP(x+d,y-1,[96,110,170]);aP(x+d,y+1,[84,98,158]);
    aP(x-d,y+(fl&&sp>.3?1:0),[70,86,142]);aP(x-d*2,y+(fl?0:(sp>.3?-1:0)),[60,74,126]);aP(x+d*3,y,[150,160,210]);
    /* 光る点（目の下とお腹に並ぶ発光器） */
    const a=.28+.7*g;eP(x+d,y,[110,190,255],a);eP(x,y,[90,170,255],a*.8);eP(x+d,y+1,[130,210,255],a*.7);eP(x+d*3,y,[170,225,255],a*.6);
    if(g>.55){eP(x+d,y-1,[110,190,255],(g-.55)*.8);eP(x-d,y,[110,190,255],(g-.55)*.7);eP(x+d*2,y+1,[110,190,255],(g-.55)*.7);if(nl<16&&(nl++,true))L(x,y,22+g*14,[96,176,255],.3*g)}}
  /* 群れ全体が、ほのかに青く周りを照らす */
  for(const s of HQS)if(s.x>cx-90&&s.x<cx+W+90&&s.y>cy-90&&s.y<cy+H+90){let g=0,n=0;for(const q of HQ)if(q.s===s){g+=q.gl;n++}L(s.x,s.y,86,[80,150,240],.07+.14*(g/n))}}

/* ===== ウミグモ・ヨコエビ（砂の上の小さな生き物。近づくと、さっと逃げる） ===== */
const SPD=[],AMP=[];
for(let i=0;i<14;i++){const x=110+R()*800,f=ocFloor(x);if(f===null)continue;SPD.push({x,fy:f,vx:(R()<.5?-1:1)*.06,ph:R()*6,fl:0,s:.85+R()*.5,pz:0})}
for(let i=0;i<36;i++){const x=100+R()*820,f=ocFloor(x);if(f===null)continue;AMP.push({x,fy:f,y:f-2,vx:0,vy:0,ph:R()*6,air:false,fl:0,d:R()<.5?1:-1,hc:R()*4})}
function ocCritUpdate(dt){
  const P=host||soul,k60=dt*60;if(!P)return;
  for(const c of SPD){if(c.x<cx-80||c.x>cx+W+80)continue;const near=Math.hypot(c.x-P.x,c.fy-P.y)<44;
    if(near){c.fl=1.2;c.vx=(c.x>P.x?1:-1)*.7}else if(c.fl>0){c.fl-=dt;if(c.fl<=0)c.vx=(R()<.5?-1:1)*.06}
    if(c.pz>0){c.pz-=dt;continue}if(!near&&R()<.003){c.pz=1+R()*2;continue}
    const nx=c.x+c.vx*k60,f=ocFloorAt(nx),f0=ocFloorAt(c.x);if(f===null||f0===null||Math.abs(f-f0)>3||nx<70||nx>920){c.vx=-c.vx;continue}c.x=nx;c.fy+=(f-c.fy)*.3;c.ph+=dt*(3+Math.abs(c.vx)*18)}
  for(const c of AMP){if(c.x<cx-80||c.x>cx+W+80)continue;const near=Math.hypot(c.x-P.x,c.fy-P.y)<34;
    if(!c.air){const f=ocFloorAt(c.x);if(f===null)continue;c.fy=f;c.y=f-2;c.hc-=dt;
      if(near||c.hc<=0){c.hc=2+R()*4;c.air=true;const dir=near?(c.x>P.x?1:-1):(R()<.5?-1:1);c.vx=dir*(near?1.5:.6)*(.8+R()*.4);c.vy=-(near?1.6:1)-R()*.5;c.d=dir}}
    else{c.vy+=.07*k60;c.x+=c.vx*k60;c.y+=c.vy*k60;if(solidM(c.x,c.y+2)||c.y>c.fy-1){c.air=false;const f=ocFloorAt(c.x);if(f!==null){c.fy=f;c.y=f-2}else{c.x-=c.vx*3;c.air=false}c.vx=0}}}}
function ocCritDraw(){
  for(const c of SPD){if(c.x<cx-24||c.x>cx+W+24||c.fy<cy-12||c.fy>cy+H+12)continue;
    const s=c.s,bx=c.x,by=c.fy-5*s,LC=[214,208,226],LD=[176,170,196],BC=[236,230,242];
    for(let k=0;k<4;k++)for(const sd of[-1,1]){const p=c.ph+k*1.7+(sd>0?Math.PI:0),st=Math.sin(p),lift=Math.max(0,Math.cos(p))*(c.fl>0?2.5:1.5),sp=(5.5+k*1.8)*s,rx=bx+sd*(1+k*.5),ry=by+.5,kx=rx+sd*sp*.55,ky=by-4*s-(k===1||k===2?1:0),fx=rx+sd*sp*1.1+st*1.5*s,fy=c.fy-lift;
      line(rx,ry,kx,ky,(X,Y)=>aP(X,Y,LC));line(kx,ky,fx,fy,(X,Y)=>aP(X,Y,LD));aP(kx,ky,BC)}
    aP(bx,by,BC);aP(bx-1,by,LC);aP(bx+1,by,LC);aP(bx,by-1,LC);aP(bx+(c.vx>=0?2:-2),by,[255,246,250]);aP(bx+(c.vx>=0?3:-3),by,LD);eP(bx,by,[210,220,255],.05)}
  for(const c of AMP){if(c.x<cx-8||c.x>cx+W+8||c.y<cy-10||c.y>cy+H+10)continue;const x=Math.round(c.x),y=Math.round(c.y),d=c.d,col=[238,152,122],hi=[252,196,160],dk=[190,104,86];
    if(c.air){aP(x,y,col);aP(x-d,y+1,col);aP(x+d,y,hi);aP(x-d*2,y+1,dk);aP(x+d*2,y-1,[40,24,30])}
    else{aP(x,y,col);aP(x-d,y,col);aP(x+d,y-1,hi);aP(x-d*2,y,dk);aP(x-d,y+1,dk);aP(x+d,y,col);aP(x+d*2,y-1,[40,24,30]);if(Math.sin(t*5+c.ph)>.6)aP(x+d*2,y-2,dk)}
    eP(x,y,[255,190,150],.04)}}

/* ===== 歩く生き物：センジュナマコ・ダイオウグソクムシ（倒すと乗り移れる。能力なし・ゆっくり歩く） ===== */
const HB={senju:6,gusoku:7};
HD.senju={hp:3,ac:.05,dm:.9,bx:11,by:6,ab:null,cd:1};HPMAX.senju=3;FR.senju=13;
HD.gusoku={hp:4,ac:.07,dm:.9,bx:14,by:7,ab:null,cd:1};HPMAX.gusoku=4;FR.gusoku=16;
const isWalker=k=>k==='senju'||k==='gusoku';
function walkStep(b,dt,P){const k=b.kind,sp0=k==='senju'?.1:.2;b.ph+=dt*(1.2+Math.abs(b.wv)*9);b.turn=(b.turn||0)-dt;
  if(b.st==='flee'){if(b.t>2.2){b.st='roam';b.t=0;b.wv=(b.wv<0?-1:1)*sp0}else b.wv=((P?Math.sign(b.x-P.x):1)||1)*sp0*2.2}else if(R()<.0012)b.wv=-b.wv;
  const sg=Math.sign(b.wv)||1,nx=b.x+b.wv*dt*60,f=floorNear(nx,b.fy-2);
  /* ななめの坂も登り下りできる。行き止まりでは、むきを変えてしばらく止まる（行ったり来たりしない） */
  const blocked=f===null||Math.abs(f-b.fy)>9||solidM(nx+sg*FR[k]*.8,f-HB[k]-4)||nx<80||nx>910;
  if(blocked){if(b.turn<=0){b.wv=-b.wv;b.turn=1.6}}else{b.x=nx;b.fy+=(f-b.fy)*.3}
  b.vx=0;b.y=b.fy-HB[k];b.dir=b.wv>=0?1:-1}
function walker(kind,x){const f=ocFloor(x);if(f===null)return;const b=beast(kind,x,f-HB[kind],{R:70,walker:1,fy:f,wv:(R()<.5?-1:1)*(kind==='senju'?.1:.2),ph:R()*6});b.vx=b.wv;b.dir=b.wv>=0?1:-1;return b}
for(const x of[250,470,700,830])walker('gusoku',x);
function drawSenju(x,y,d,ph,wk,dn){
  const k=dn?.4:1,mx=(c)=>wk?[Math.min(255,c[0]*k+34),c[1]*k*.78,c[2]*k*.78]:[c[0]*k,c[1]*k,c[2]*k],X=Math.round(x),Y=Math.round(y);
  /* 管足：両がわにならぶ短い脚（歩くと波うつ） */
  for(let i=-4;i<=4;i++){const p=ph+i*.9,lift=dn||wk?0:Math.max(0,Math.sin(p))*1.6,lx=X+i*2.5+((i&1)?0:0);for(let q=0;q<5-Math.round(lift);q++)aP(Math.round(lx),Y+2+q,mx(q>2?[234,176,192]:[224,162,180]));aP(Math.round(lx),Y+6-Math.round(lift),mx([246,206,214]))}
  /* 体：半透明のピンクのドーム */
  for(let dx=-11;dx<=11;dx++){const hh=Math.round(6*Math.sqrt(1-(dx/11)*(dx/11)));for(let dy=-hh;dy<=2;dy++){const top=dy<=-hh+1,mid=dy<-hh*.35,g=h1(dx*17+dy*31)>.9,c=top?[250,214,220]:mid?(g?[214,146,170]:[236,172,190]):[206,134,158];aP(X+dx,Y+dy,mx(c))}}
  /* 背中のとげ（乳頭突起）と、前に突き出した2本の触手 */
  for(const dx of[-7,-3,1,5]){const hh=Math.round(6*Math.sqrt(1-(dx/11)*(dx/11)));aP(X+dx,Y-hh-1,mx([252,224,230]));aP(X+dx,Y-hh-2,mx([255,238,242]))}
  for(const q of[-1,1]){aP(X+d*11,Y-1+q,mx([240,190,205]));aP(X+d*12,Y-1+q,mx([248,208,218]));aP(X+d*13,Y-2+q*2,mx([255,226,232]))}
  if(!dn){eP(X,Y-2,[255,170,200],.07);L(X,Y-3,26,[255,150,190],.16)}}
function drawGusoku(x,y,d,ph,wk,dn){
  const k=dn?.4:1,mx=c=>wk?[Math.min(255,c[0]*k+34),c[1]*k*.78,c[2]*k*.78]:[c[0]*k,c[1]*k,c[2]*k],X=Math.round(x),Y=Math.round(y);
  /* 脚：七対 */
  for(let i=0;i<7;i++){const p=ph+i*.9,lift=dn||wk?0:Math.max(0,Math.sin(p))*2,lx=X+d*(9-i*3.2);for(const sd of[0]){line(lx,Y+3,lx-d*2+Math.cos(p)*(dn||wk?0:1.5),Y+7-lift,(A,B)=>aP(A,B,mx(i%2?[120,108,136]:[132,120,148])))}}
  /* 甲羅：七つの節がならぶ、つやのあるだ円 */
  for(let dx=-14;dx<=14;dx++){const u=dx/14,hh=Math.round(4.4*Math.sqrt(Math.max(0,1-u*u*.9)))+1,seg=Math.floor((dx+14)/4)%2;for(let dy=-hh;dy<=3;dy++){const edge=((dx+14)%4===0),top=dy<=-hh+1,c=edge?[104,94,120]:top?[196,186,208]:dy<-1?(seg?[158,146,172]:[168,156,182]):[132,120,148];aP(X+d*dx,Y+dy,mx(c))}}
  /* 頭の側：大きな目と、長い触角 */
  aP(X+d*13,Y-1,mx([14,14,20]));aP(X+d*13,Y,mx([14,14,20]));aP(X+d*12,Y-2,mx([210,200,220]));
  line(X+d*14,Y-2,X+d*22,Y-7+Math.sin(t*2+ph)*1.2,(A,B)=>aP(A,B,mx([170,158,186])));line(X+d*14,Y-1,X+d*21,Y-4+Math.sin(t*2.3+ph)*1.2,(A,B)=>aP(A,B,mx([150,138,166])));
  /* 尾の扇 */
  for(let q=-2;q<=2;q++)aP(X-d*15,Y+q,mx([120,108,136]));aP(X-d*16,Y-1,mx([140,128,156]));aP(X-d*16,Y+1,mx([140,128,156]));if(!dn)L(X,Y-4,26,[170,170,230],.1)}
{const _dc=drawCreature;drawCreature=function(c,m){if(isWalker(c.kind)){const wk=m==='frail',dn=m==='down',d=c.dir||1,ph=m==='beast'?(c.ph||0):(c.wph||c.ph||0);(c.kind==='senju'?drawSenju:drawGusoku)(c.x,c.y,d,ph,wk,dn);if(m==='player'||m==='frail')return;return}return _dc.apply(this,arguments)}}
{const _ha=hostAnim;hostAnim=function(h,dt){if(!isWalker(h.kind))return _ha.apply(this,arguments);
  const air=!hostHit(h,h.x,h.y+1.5);let gap=99;for(let q=2;q<=22;q++)if(hostHit(h,h.x,h.y+q)){gap=q;break}
  if(INP[1]<-.25&&gap<14)h.vy=Math.max(h.vy-.07,-.45);/* 上を押すと、ほんの少しだけふわっと浮ける（高くは上がれない） */
  if(air)h.vy+=.05;else if(h.vy>0)h.vy=0;h.wph=(h.wph||0)+Math.abs(h.vx)*.5;
  const ix=INP[0];if(Math.abs(ix)>.1)h.dir=ix>0?1:-1;
  if(!air&&Math.abs(ix)>.1){const sg=ix>0?1:-1;if(hostHit(h,h.x+sg*2,h.y)){for(let dy=1;dy<=6;dy++){if(!hostHit(h,h.x+sg*2,h.y-dy)){h.y-=dy;h.x+=sg*2;break}}}}
  h._st=(h._st||0)-dt;if(Math.abs(h.vx)>.3&&!air&&h._st<=0){h._st=.3;try{sfxOne('pa',.25,{cd:.15})}catch(e){}}h.ang=0}}
/* 倒された歩く生き物は、その場の地面にすわる */
{const _u=update;update=function(dt){_u.apply(this,arguments);
  for(const c of frails)if(isWalker(c.kind)){c.vx=0;c.vy=0;let fl=null;for(let k=-14;k<60;k++)if(solidM(c.x,c.y+k)){fl=c.y+k;break}if(fl!==null)c.y=fl-HB[c.kind];c.hx=c.x;c.hy=c.y}
  if(state==='play'){const P=host||soul;if(P&&P.y>3150&&P.y<3700&&P.x<1000){try{hqUpdate(dt);ocCritUpdate(dt)}catch(e){}}}}}

/* ===== ヒトデとウミユリの花畑：床・岩だな・背景の岩・手前の岩に ===== */
const GPAL=[
  {st:[150,96,52],arm:[238,140,64],tip:[255,206,120]},{st:[140,120,60],arm:[236,206,90],tip:[255,242,170]},
  {st:[130,70,92],arm:[236,120,156],tip:[255,190,214]},{st:[100,76,140],arm:[170,120,220],tip:[226,196,255]},{st:[150,150,160],arm:[230,230,236],tip:[255,255,255]}];
const SPAL=[[222,104,70],[236,150,64],[200,70,110],[150,100,200],[240,200,90]];
/* 表面（上を向いた岩のふち）の点を集める */
const OSURF=[];for(let x=62;x<=940;x+=2){for(let y=3205;y<3660;y++){if(!solidM(x,y-1)&&solidM(x,y)&&!solidM(x,y-2)&&!solidM(x,y-3)){OSURF.push([x,y]);y+=3}}}
const OGD=[];/* 花畑の植物 */
{const near=(cx0,cy0,w)=>OSURF.filter(p=>Math.abs(p[0]-cx0)<w&&Math.abs(p[1]-cy0)<w*.6);
  for(let pi=0;pi<13;pi++){const sp=OSURF[(R()*OSURF.length)|0];if(!sp)continue;const w=40+R()*50,pal=pi%5,pool=near(sp[0],sp[1],w);if(pool.length<6)continue;
    const nC=7+((R()*9)|0);for(let i=0;i<nC;i++){const p=pool[(R()*pool.length)|0];OGD.push({k:0,x:p[0]+((R()-.5)*3|0),y:p[1],h:8+R()*20,n:5+((R()*5)|0),r:5+R()*5,ph:R()*6,pal:R()<.8?pal:(pal+1+((R()*4)|0))%5})}
    const nS=4+((R()*6)|0);for(let i=0;i<nS;i++){const p=pool[(R()*pool.length)|0];OGD.push({k:1,x:p[0],y:p[1],r:2.5+R()*2.5,ph:R()*6,pal:R()<.7?pal:((R()*5)|0),a:R()*6.28,br:R()<.35})}}}
function drawCrinoid(o){
  const P=GPAL[o.pal],T=t*.7+o.ph,H=o.h,bx=o.x,by=o.y-1,sw=Math.sin(T)*2.4;
  for(let i=0;i<H;i++){const s=i/H,sx=bx+Math.sin(T+i*.13)*s*2.4+Math.round(Math.sin(i*.9+o.ph)*.5);aP(sx,by-i,i%4===3?[P.st[0]*1.2,P.st[1]*1.2,P.st[2]*1.2]:P.st)}
  const tx=bx+Math.sin(T+H*.13)*2.4,ty=by-H;
  for(let a=0;a<o.n;a++){const u=a/(o.n-1)-.5,ang=-Math.PI/2+u*2.3+Math.sin(T*1.3+a)*.07,cu=u*.55;let x=tx,y=ty;
    for(let j=1;j<=o.r;j++){const aa=ang+cu*(j/o.r)*1.2;x+=Math.cos(aa);y+=Math.sin(aa);aP(x,y,j>o.r*.6?P.tip:P.arm);if(j%2===0&&j<o.r){aP(x+Math.cos(aa+1.57),y+Math.sin(aa+1.57),P.arm);aP(x+Math.cos(aa-1.57),y+Math.sin(aa-1.57),P.arm)}}
    eP(x,y,P.tip,.12+.06*Math.sin(t*1.4+a+o.ph))}
  aP(tx,ty,P.tip);aP(tx,ty+1,P.arm)}
function drawStarfish(o){
  const c=SPAL[o.pal],X=Math.round(o.x),Y=Math.round(o.y)-1,r=o.r,dk=[c[0]*.62,c[1]*.62,c[2]*.62],hi=[Math.min(255,c[0]+34),Math.min(255,c[1]+34),Math.min(255,c[2]+30)];
  if(o.br){/* クモヒトデ：細く長い腕 */aP(X,Y-1,c);aP(X+1,Y-1,c);for(let a=0;a<5;a++){const ang=o.a+a*1.2566+Math.sin(t*.6+o.ph+a)*.18;for(let j=2;j<=r*1.7;j++)aP(X+Math.cos(ang)*j,Y-1+Math.sin(ang)*j*.5,j%2?dk:c)}return}
  for(let a=0;a<5;a++){const ang=o.a+a*1.2566;for(let j=0;j<=r;j++){const px=X+Math.cos(ang)*j,py=Y-1+Math.sin(ang)*j*.55,w=j<r*.5?1:0;aP(px,py,j%2?c:hi);if(w){aP(px,py+1,dk);aP(px+1,py,c)}}aP(X+Math.cos(ang)*r,Y-1+Math.sin(ang)*r*.55,dk)}
  aP(X,Y-1,hi);aP(X+1,Y-1,c);aP(X,Y,dk)}
function ocGardenDraw(){
  if(cx+W<40||cx>960||cy>3720||cy+H<3200)return;
  for(const o of OGD){if(o.x<cx-20||o.x>cx+W+20||o.y<cy-8||o.y-(o.h||0)>cy+H+8)continue;if(!solidM(o.x,o.y)||solidM(o.x,o.y-1))continue;o.k?drawStarfish(o):drawCrinoid(o)}}
{const _rd=realmDraw;realmDraw=function(){_rd.apply(this,arguments);try{if(cx<980&&cy+H>3180&&cy<3720){ocGardenDraw();hqDraw();ocCritDraw()}}catch(e){}}}

/* ---- 背景の層（奥・中・手前の岩）にも花畑を咲かせる ---- */
const LSURF=[null,null,null];
function lsInit(li){const out=[],f=BGL[li].f;for(let x=70;x<=930;x+=3){let up=false;for(let y=3190;y<3700;y+=2){const on=bgShape(li,x,y),pu=bgShape(li,x,y-2);if(on&&!pu&&!bgShape(li,x,y-4)){if(R()<.22)out.push({x,y,h:5+R()*14*(li?.8+li*.2:.7),n:4+((R()*4)|0),r:3+R()*4,ph:R()*6,pal:(R()*5)|0,k:R()<.28?1:0,a:R()*6.28});y+=6}}}return out}
function ocLayerDeco(ctx,li){
  if(li>2||!ocBgOn())return;const al=ocBgAlpha();if(al<=.01)return;if(!LSURF[li])LSURF[li]=lsInit(li);
  const f=BGL[li].f,mx=cx+W/2,my=cy+H/2,wc=BW.wc,mixk=[.42,.58,.74][li];ctx.save();ctx.globalAlpha=al;
  const cc=c=>`rgb(${(wc[0]*.5+c[0]*mixk*.62)|0},${(wc[1]*.5+c[1]*mixk*.62)|0},${(wc[2]*.5+c[2]*mixk*.62)|0})`;
  for(const o of LSURF[li]){const sx=(o.x-mx)*f+W/2,sy=(o.y-my)*f+H/2;if(sx<-20||sx>W+20||sy<-30||sy>H+30)continue;if(G.collapsed&&!(bgShape(li,o.x,o.y+1)&&!bgShape(li,o.x,o.y-3)))continue;
    const P=GPAL[o.pal],T=t*.6+o.ph,sc=[.6,.8,1][li];
    if(o.k){ctx.fillStyle=cc(SPAL[o.pal]);const r=Math.max(2,(2.4*sc+1)|0);for(let a=0;a<5;a++){const ang=o.a+a*1.2566;for(let j=0;j<=r;j++)ctx.fillRect(Math.round(sx+Math.cos(ang)*j),Math.round(sy-1+Math.sin(ang)*j*.55),1,1)}continue}
    const H2=o.h*sc;ctx.fillStyle=cc(P.st);for(let i=0;i<H2;i++)ctx.fillRect(Math.round(sx+Math.sin(T+i*.13)*i/H2*2),Math.round(sy-i),1,1);
    const tx=sx+Math.sin(T+H2*.13)*2,ty=sy-H2;ctx.fillStyle=cc(P.arm);
    for(let a=0;a<o.n;a++){const u=a/(o.n-1)-.5,ang=-Math.PI/2+u*2.3,r=o.r*sc;let x=tx,y=ty;for(let j=1;j<=r;j++){const aa=ang+u*.55*(j/r)*1.2;x+=Math.cos(aa);y+=Math.sin(aa);ctx.fillRect(Math.round(x),Math.round(y),1,1)}}}
  ctx.restore()}
{const _dl=drawLayer;drawLayer=function(ctx,li){_dl.apply(this,arguments);try{ocBgDraw(ctx,li);ocLayerDeco(ctx,li)}catch(e){}}}

/* 歩く生き物は、泳ぎの動きではなく地面を歩く動きにする */
{const _bu=beastUpdate;beastUpdate=function(dt){const P=host,W2=[];
  for(let i=beasts.length-1;i>=0;i--){const b=beasts[i];if(b.walker&&isWalker(b.kind)){W2.push(b);beasts.splice(i,1)}}
  try{for(const b of W2){b.t+=dt;b.hurtT=Math.max(0,b.hurtT-dt);b.cd=Math.max(0,b.cd-dt);if(b.hurtT>0&&b.st!=='flee'){b.st='flee';b.t=0}walkStep(b,dt,P)}}catch(e){}
  _bu.apply(this,arguments);for(const b of W2)beasts.push(b)}}
/* 大深海のシーラカンスは、水草のない開けた水中に浮かべる */
for(const b of beasts)if(b.kind==='coel'&&b.x>300&&b.x<1000&&b.y>3150&&b.y<3560){const f=ocFloor(300);const y=Math.min(3290,(f===null?3400:f-70));b.x=b.hx=300;b.y=b.hy=y;b.tx=300;b.ty=y;b.R=40}

/* ===== 進行の岩：右の壁の中ほどから、大深海の底（右下）の洞窟の入り口へ移す ===== */
{const g0=G.breaks[0],blk=g0.b;
  /* 1) 古い場所は、ふつうの岩でふさぐ（もう壊せない） */
  const ox=g0.x,oy=g0.y;
  /* 壁のように、ななめに積もった岩場（下ほど海側へせり出す）。段々のでっぱりができる */
  for(let y=3226;y<=3412;y++){const k=Math.floor((y-3240)/13),eL=Math.round(1006-30-Math.max(0,k)*5.6+Math.sin(k*1.9)*5+Math.sin(y*.21)*2+(h2(k,y>>3)/4294967295-.5)*6);for(let x=eL;x<=1010;x++)M[y*WW+x]=1}
  /* 2) 入り口のまわりの天井（洞窟のふた）を、しっかり厚くする */
  const top={};for(let x=815;x<=945;x++){let y=3560;while(y<3700&&!M[y*WW+x])y++;let y1=y;while(y1<3720&&M[y1*WW+x])y1++;top[x]=[y,y1]}
  for(let x=815;x<=945;x++){const[y0,y1]=top[x];if(y1-y0<26)for(let y=y0;y<y0+26;y++)M[y*WW+x]=1}
  /* 3) 入り口：縦穴をあけて、左右に岩の盛り上がりを置く */
  const mx=900;for(let x=mx-22;x<=mx+22;x++){const[y0,y1]=top[x],hw=22-Math.abs(h1(x)>.7?1:0);if(Math.abs(x-mx)>hw)continue;for(let y=y0-14;y<=Math.max(y1,y0+26)+1;y++)M[y*WW+x]=0}
  for(const[cx0,hh]of[[866,16],[934,18]])for(let x=cx0-18;x<=cx0+18;x++){const[y0]=top[x]||[0];if(!y0)continue;const h=Math.round(hh*Math.max(0,1-Math.abs(x-cx0)/18)+((h2(x,7)/4294967295)-.5)*2);for(let y=y0-h;y<y0;y++)M[y*WW+x]=1}
  for(let x=mx-22;x<=mx+22;x++)OC.fl[Math.round(x/2)*2]=null;
  /* 洞窟の中の細い抜け道（右の空間へ）を、大きな体でも通れる広さにひろげる */
  {const P=[[930,3690],[960,3678],[990,3670],[1015,3668],[1032,3664],[1033,3645],[1036,3625]];let a=P[0];for(let i=1;i<P.length;i++){const b=P[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let k=0;k<=n;k++){const px=a[0]+(b[0]-a[0])*k/n,py=a[1]+(b[1]-a[1])*k/n,rr=15+Math.sin(k*.35+i)*1.8;for(let y=Math.floor(py-rr-1);y<=py+rr+1;y++)for(let x=Math.floor(px-rr-1);x<=px+rr+1;x++)if(Math.hypot(x-px,y-py)<rr)M[y*WW+x]=0}a=b}}
  dtRegion(860,3200,1040,3440);dtRegion(780,3520,1100,3740);
  /* 4) 岩（シーラカンスの頭突きで壊れる）を入り口にはめ込む */
  const y0=top[mx][0];g0.x=mx;g0.y=y0+3;g0.r=23;blk.x=mx;blk.y=y0+3;blk.r=23+18}

/* ===== 岩場まわりのサンゴ・ウミユリ・ヒトデ ===== */
function drawCoralBr(o){
  const c=[[236,112,96],[244,150,92],[214,92,150],[236,196,110]][o.pal%4],hi=[Math.min(255,c[0]+34),Math.min(255,c[1]+40),Math.min(255,c[2]+34)],dk=[c[0]*.6,c[1]*.6,c[2]*.6],X=o.x,Y=o.y-1;
  const br=(x,y,a,len,dep,k)=>{if(dep<0)return;const sw=Math.sin(t*.8+o.ph+dep)*.06;let px=x,py=y;for(let i=0;i<len;i++){px+=Math.cos(a+sw*i*.2);py+=Math.sin(a+sw*i*.2);aP(px,py,i>len*.6?hi:(dep%2?c:dk))}
    br(px,py,a-.55+sw,len*.72,dep-1,k);br(px,py,a+.5+sw,len*.7,dep-1,k+1);if(dep>1)br(x+(px-x)*.5,y+(py-y)*.5,a+(k%2?.9:-.9),len*.45,dep-2,k+2)};
  br(X,Y,-Math.PI/2,o.h*.34,3,o.pal);eP(X,Y-o.h*.5,hi,.05)}
{const L2=[];/* 岩場（古い入り口の跡）と、右下の洞窟の入り口のまわり */
  const pick=(x0,x1,y0,y1,n)=>{const pool=[];for(let x=x0;x<=x1;x+=2)for(let y=y0;y<=y1;y++)if(solidM(x,y)&&!solidM(x,y-1)&&!solidM(x,y-2)&&!solidM(x,y-3)){pool.push([x,y]);y+=3}
    for(let i=0;i<n&&pool.length;i++){const p=pool.splice((R()*pool.length)|0,1)[0],r=R(),pal=(R()*5)|0;if(r<.4)OGD.push({k:2,x:p[0],y:p[1],h:16+R()*22,pal,ph:R()*6});else if(r<.7)OGD.push({k:0,x:p[0],y:p[1],h:8+R()*16,n:5+((R()*5)|0),r:5+R()*5,ph:R()*6,pal});else OGD.push({k:1,x:p[0],y:p[1],r:2.5+R()*2.5,ph:R()*6,pal,a:R()*6.28,br:R()<.3})}};
  pick(870,1006,3236,3412,26);pick(840,960,3560,3630,12)}
{const _o=drawStarfish,_c=drawCrinoid;ocGardenDraw=function(){
  if(cx+W<40||cx>1040||cy>3720||cy+H<3200)return;
  for(const o of OGD){if(o.x<cx-20||o.x>cx+W+20||o.y<cy-8||o.y-(o.h||0)>cy+H+8)continue;if(!solidM(o.x,o.y)||solidM(o.x,o.y-1))continue;o.k===2?drawCoralBr(o):o.k?_o(o):_c(o)}}}
{const _rd2=realmDraw;realmDraw=function(){_rd2.apply(this,arguments)}}

/* ===== 赤いシーラカンスを、シーラカンス3匹分ほど上へ ===== */
for(const f of frails)if(f.kind==='coel'&&f.x>700&&f.x<820&&f.y>3500){f.y-=100;if(f.hy!==undefined)f.hy=f.y;if(f.y0!==undefined)f.y0=f.y}

/* ===== 右の空間から上の空間へ：小さな魚か、魂だけが通れる細い抜け道（上のアンコウの所へ行ける） ===== */
const THR=5.2;const THIN=[[1214,3494],[1198,3474],[1182,3454],[1166,3438],[1150,3424],[1134,3410],[1122,3398],[1118,3384]];
{let a=THIN[0];for(let i=1;i<THIN.length;i++){const b=THIN[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let k=0;k<=n;k++){const px=a[0]+(b[0]-a[0])*k/n+Math.sin(k*.5+i)*1.2,py=a[1]+(b[1]-a[1])*k/n,rr=THR+Math.sin(k*.4+i*2)*.5;for(let y=Math.floor(py-rr-1);y<=py+rr+1;y++)for(let x=Math.floor(px-rr-1);x<=px+rr+1;x++)if(Math.hypot(x-px,y-py)<rr)M[y*WW+x]=0}a=b}
  dtRegion(1100,3370,1240,3510)}
function thinDraw(){if(cx>1260||cx+W<1090||cy>3520||cy+H<3370)return;
  for(let i=0;i<THIN.length;i++){const p=THIN[i],g=.5+.5*Math.sin(t*1.6-i*.7);eP(p[0],p[1],[150,225,255],.1+.16*g);if(i%2===0)L(p[0],p[1],16,[110,190,255],.06+.07*g)}
  L(1214,3494,30,[120,200,255],.12);L(1118,3384,26,[120,200,255],.1)}
{const _rd3=realmDraw;realmDraw=function(){_rd3.apply(this,arguments);try{thinDraw()}catch(e){}}}

/* ===== 水色のランタン植物：天井の左右に1つずつ、床に1つ、左右の壁に1つずつ（ほかの水草となるべく重ならない所） ===== */
{const cl=x=>{let y=3100;while(y<3700&&solidM(x,y))y++;return y},
  dist=(x,y)=>{let d=1e9;for(const w of OW)d=Math.min(d,Math.hypot(w.x-x,(w.y-w.L*.5)-y));for(const o of OGD)d=Math.min(d,Math.hypot(o.x-x,o.y-(o.h||4)*.5-y));for(const l of LT.list)d=Math.min(d,Math.hypot(l.x-x,l.y-y)*.8);return d},
  best=(c,sc)=>{let b=null,bs=-1;for(const p of c){const s=sc(p);if(s>bs){bs=s;b=p}}return b};
  const cs=[];for(let x=150;x<=360;x+=6)cs.push(x);const cL=best(cs,x=>dist(x,cl(x)+16));
  const cr=[];for(let x=770;x<=880;x+=6)cr.push(x);const cR=best(cr,x=>dist(x,cl(x)+16));
  const fs=[];for(let x=90;x<=620;x+=6){const f=ocFloorAt(x);if(f!==null)fs.push(x)}const fx=best(fs,x=>dist(x,ocFloorAt(x)-14));
  const wl=[];for(let y=3340;y<=3480;y+=6){let x=30;while(x<500&&solidM(x,y))x++;let x2=30;while(x2<500&&solidM(x2,y-12))x2++;let x3=30;while(x3<500&&solidM(x3,y+12))x3++;if(Math.abs(x-x2)<7&&Math.abs(x-x3)<7)wl.push([x,y])}
  const wL=best(wl,p=>dist(p[0]+8,p[1]));
  const wr=[];for(let y=3290;y<=3390;y+=6){let x=1010;while(x>600&&solidM(x,y))x--;let x2=1010;while(x2>600&&solidM(x2,y-12))x2--;let x3=1010;while(x3>600&&solidM(x3,y+12))x3--;if(Math.abs(x-x2)<7&&Math.abs(x-x3)<7)wr.push([x,y])}
  const wR=best(wr,p=>dist(p[0]-8,p[1]));
  window.__lt=[];
  if(cL)window.__lt.push(lanternAt(cL,cl(cL),'blue',{hang:true}));
  if(cR)window.__lt.push(lanternAt(cR,cl(cR),'blue',{hang:true}));
  if(fx!==undefined&&fx!==null)window.__lt.push(lanternAt(fx,ocFloorAt(fx),'blue'));
  if(wL)window.__lt.push(lanternAt(wL[0],wL[1],'blue',{wall:true}));
  if(wR)window.__lt.push(lanternAt(wR[0]+1,wR[1],'blue',{wall:true,flip:true}))}

/* ===== 背景を泳ぐ巨大なホウライエソ：長い髭と背びれの先に発光器官、体は透けて骨が見える ===== */
const VF={x:700,d:-1};
function vfDraw(ctx,li){
  if(li!==1||!ocBgOn())return;const al=ocBgAlpha();if(al<=.01)return;
  VF.x+=VF.d*.18;if(VF.x<150)VF.d=1;else if(VF.x>880)VF.d=-1;
  const f=.5,mx=cx+W/2,my=cy+H/2,wy=3310+Math.sin(t*.05)*34,sx=(VF.x-mx)*f+W/2,sy=(wy-my)*f+H/2,d=VF.d,Ls=190;
  if(sx<-220||sx>W+220||sy<-120||sy>H+120)return;
  const wc=BW.wc,cc=(m,a)=>`rgb(${Math.min(255,wc[0]*m+a)|0},${Math.min(255,wc[1]*m+a*1.1)|0},${Math.min(255,wc[2]*m+a*1.2)|0})`,
    body=cc(1.05,10),edge=cc(1.4,26),bone=cc(1.9,58),glow='rgb(150,232,255)',tooth='rgb(206,226,236)';
  const X=i=>Math.round(sx-d*i),px=(i,y,col,a)=>{ctx.globalAlpha=al*(a===undefined?1:a);ctx.fillStyle=col;ctx.fillRect(X(i),Math.round(sy+y),1,1)};
  const hh=u=>Math.max(2,15*Math.pow(Math.sin(Math.PI*Math.min(1,(u+.14)/1.16)),.65)*(1-.62*u)),yo=u=>Math.sin(t*1.5-u*5)*2.4*u;
  const ln=(i0,y0,i1,y1,col,a)=>{const n=Math.ceil(Math.max(Math.abs(i1-i0),Math.abs(y1-y0)))+1;for(let k=0;k<=n;k++)px(i0+(i1-i0)*k/n,y0+(y1-y0)*k/n,col,a)};
  ctx.save();
  /* 透けた体（水よりほんの少し濃い）と、ふちの輪郭 */
  for(let i=0;i<=Ls;i++){const u=i/Ls,h=hh(u),y=yo(u);ctx.globalAlpha=al*.42;ctx.fillStyle=body;ctx.fillRect(X(i),Math.round(sy+y-h),1,Math.round(h*2)+1);px(i,y-h,edge,.6);px(i,y+h,edge,.6)}
  /* 骨：背骨とあばら骨 */
  for(let i=9;i<=Ls-4;i++){const u=i/Ls,y=yo(u);px(i,y,bone,.85);if(i%3===0)px(i,y-1,bone,.7)}
  for(let i=18;i<=Ls*.72;i+=7){const u=i/Ls,h=hh(u),y=yo(u);ln(i,y,i+6,y+h*.9,bone,.6);ln(i,y,i+6,y-h*.85,bone,.5)}
  /* 頭：頭蓋骨、つき出た下あご、長い牙 */
  {const y=yo(0);ln(0,y-2,22,y-10,bone,.85);ln(22,y-10,32,y-3,bone,.7);ln(-9,y+4,15,y+8,bone,.9);ln(15,y+8,30,y+6,bone,.7);ln(-9,y+4,-3,y-2,bone,.8);ln(-3,y-2,16,y-5,bone,.8);
    for(let i=-7;i<=12;i+=2){px(i,y+3,tooth,.95);px(i,y+2,tooth,.8)}
    for(const i of[-8,-3,3,8]){ln(i,y+3,i-1,y+12+((i&1)?1:0),tooth,.95)}for(const i of[-1,3,7,11]){ln(i,y-3,i,y-8,tooth,.7)}
    for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]]){px(13+a,y-4+b,glow,.95)}px(14,y-4,'rgb(30,60,80)',.9);px(12,y-6,bone,.7);px(15,y-6,bone,.6);ln(22,y-8,22,y+4,bone,.5)}
  /* 背びれの長い糸と、先の発光器官 */
  {const u0=.24,i0=Ls*u0,y0=yo(u0)-hh(u0),sw=Math.sin(t*1.1)*5;let pi=i0,py=y0;for(let k=1;k<=60;k++){const q=k/60;pi=i0+q*44+Math.sin(q*3.1)*4;py=y0-q*56+sw*q*q;px(pi,py,edge,.7)}
    for(let k=0;k<4;k++)ln(i0,y0,i0+8+k*5,y0-8-k*2,bone,.4);
    const g=.7+.3*Math.sin(t*3);for(const[a,b,c]of[[-2,-2,.1],[2,-2,.1],[-2,2,.1],[2,2,.1],[0,-3,.12],[0,3,.12],[-3,0,.12],[3,0,.12]])px(pi+a,py+b,glow,c*g*2);px(pi,py,'rgb(220,250,255)',g);px(pi+1,py,glow,g);px(pi,py+1,glow,g)}
  /* あごの下の長い髭と、先の発光器官 */
  {const y=yo(0)+4,sw=Math.sin(t*1.3+1)*4;let pi=-3,py=y;for(let k=1;k<=62;k++){const q=k/62;pi=-5-q*14+sw*q*q;py=y+q*60;px(pi,py,edge,.7)}
    const g=.7+.3*Math.sin(t*2.6);px(pi,py,'rgb(220,250,255)',g);px(pi+1,py,glow,g);px(pi,py+1,glow,g);px(pi-1,py,glow,g*.7);px(pi,py-1,glow,g*.7)}
  /* おなかの発光器官の列 */
  for(let i=14;i<=Ls-16;i+=5){const u=i/Ls,y=yo(u)+hh(u)-1,g=.45+.55*Math.max(0,Math.sin(t*2.2+i*.35));px(i,y,glow,.35+.6*g);if(g>.8){px(i,y+1,glow,.25)}}
  /* 尾びれ：骨のすじだけが見える */
  {const y=yo(1),i0=Ls;for(let k=-3;k<=3;k++)ln(i0,y,i0+18,y+k*4.4,bone,.5);ln(i0+18,y-14,i0+18,y+14,edge,.4)}
  ctx.restore();
  /* ほのかな青い光（ひげ・糸の先） */
  L(VF.x-d*20,wy+6,46,[100,200,255],.1*al)}

/* ===== 大深海の一番左に、弱って赤くなったチョウチンアンコウ（乗り移れる） ===== */
frailAt('angler',100,3395,0)
