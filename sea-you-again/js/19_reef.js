/* ---------- 海底の小さな生き物たち：いろいろなサンゴ・海綿・ウミユリ・ホヤ、光に反応するサンゴ ----------
   形が動かないものは最初に点の並びを作っておき、毎フレームはそれを置くだけ */
const REEF=[];
const RC={red:[200,64,70],pink:[230,120,140],org:[230,140,60],yel:[220,196,90],wht:[226,222,210],vio:[150,100,200],brn:[150,96,60],cya:[110,220,210]};
function reefBake(kind,sz){const px=[],put=(x,y,c)=>px.push(Math.round(x),Math.round(y),c),r=()=>R();
  if(kind==='branch'){const col=r()<.5?RC.red:RC.pink,dk=col.map(v=>v*.65);
    const br=(x,y,a,l,d)=>{for(let i=0;i<l;i++){x+=Math.cos(a);y+=Math.sin(a);put(x,y,i%3?col:dk);if(d<3&&i>2&&r()<.12){br(x,y,a+(r()<.5?-.7:.7),l*.6,d+1)}}put(x,y,RC.wht)};
    for(let k=0;k<3;k++)br(0,0,-Math.PI/2+(k-1)*.45,sz*(.7+r()*.3),0)}
  else if(kind==='bamboo'){const br=(x,y,a,l,d)=>{for(let i=0;i<l;i++){x+=Math.cos(a);y+=Math.sin(a);put(x,y,i%5===0?[40,36,34]:RC.wht);if(d<2&&i>4&&i%7===0&&r()<.6)br(x,y,a+(r()<.5?-.8:.8),l*.5,d+1)}};br(0,0,-Math.PI/2,sz,0)}
  else if(kind==='glass'){const H=sz,c1=RC.wht,c2=[170,176,180];for(let y=0;y<H;y++){const w=2+Math.sin(y/H*Math.PI*.9)*sz*.22+y/H*1.5;for(const sd of[-1,1])put(sd*w,-y,c1);for(let x=-w+1;x<w;x++)if((x+y)%3===0||(x-y)%3===0)put(x,-y,c2)}for(let x=-3;x<=3;x++)put(x,-H,c1)}
  else if(kind==='barrel'){const col=r()<.5?RC.org:RC.brn,H=sz*.6;for(let y=0;y<H;y++){const w=2+Math.sin(y/H*Math.PI)*2.5;for(let x=-w;x<=w;x++)put(x,-y,Math.abs(x)>w-1?col.map(v=>v*.7):x<0?col:col.map(v=>v*.85))}for(let x=-2;x<=2;x++)put(x,-H,[40,30,26])}
  else if(kind==='squirt'){const col=r()<.5?[236,150,120]:[220,200,150];const n=1+(r()*3|0);for(let k=0;k<n;k++){const ox=(k-(n-1)/2)*4,h=3+r()*3;for(let y=0;y<h;y++){const w=1.2+Math.sin(y/h*Math.PI)*.9;for(let x=-w;x<=w;x++)put(ox+x,-y,x<0?col:col.map(v=>v*.8))}put(ox-1,-h,col.map(v=>v*.6));put(ox+1,-h+1,col.map(v=>v*.6))}}
  else if(kind==='lumi'){const n=5+(r()*5|0);for(let k=0;k<n;k++){let x=(r()-.5)*3,y=0,a=-Math.PI/2+(r()-.5)*1.4;const l=3+r()*sz*.5;for(let i=0;i<l;i++){x+=Math.cos(a);y+=Math.sin(a);put(x,y,[120,90,130]);a+=(r()-.5)*.2}put(x,y-1,[200,190,220]);put(x,y-1,'tip')}}
  return px}
function addReef(kind,x,y,sz,o={}){REEF.push({kind,x,y,sz,ph:R()*6,lit:0,delay:0,px:['whip','pen','crinoid'].includes(kind)?null:reefBake(kind,sz),...o})}
{const area=(y0,y1,x0,x1,n,kinds)=>{for(let k=0;k<n;k++){const p=pick(ups,y0,y1,x0,x1);if(!p||solidM(p[0],p[1]-3))continue;const kd=kinds[(R()*kinds.length)|0];addReef(kd,p[0],p[1]-1,kd==='glass'?10+R()*10:kd==='bamboo'?14+R()*18:kd==='whip'?18+R()*24:kd==='crinoid'?12+R()*10:8+R()*12)}};
  area(1750,2490,0,960,90,['branch','branch','bamboo','whip','pen','glass','barrel','crinoid','lumi','lumi','squirt']);
  area(3330,3600,1320,2000,30,['bamboo','whip','glass','crinoid','squirt','lumi']);
  area(3600,4110,1600,2400,22,['whip','pen','lumi','barrel']);
  area(2490,3110,440,880,18,['branch','lumi','squirt','pen']);
  area(4150,4600,760,1900,12,['squirt','barrel','glass']);
  area(3560,4500,0,720,10,['lumi','pen','squirt']);
  // 壁に付くホヤ
  for(let k=0;k<70;k++){const B=R()<.5?sL:sR,p=pick(B,1750,4100);if(!p)continue;REEF.push({kind:'wsquirt',x:p[0],y:p[1],sz:3,ph:R()*6,lit:0,delay:0,side:B===sL?1:-1,col:R()<.5?[236,150,120]:[214,196,150]})}}
/* アンコウの光を浴びると、光るサンゴ・ウミエラがしばらく光る（距離に応じて少し遅れて広がる） */
function reefLight(x,y){let n=0;for(const r of REEF){if(r.kind!=='lumi'&&r.kind!=='pen')continue;const d=Math.hypot(r.x-x,r.y-y);if(d<190){r.lit=1;r.delay=d/140;n++}}
  if(n)setTimeout(()=>{tone(1320,2.5,.02,'sine',1320);tone(1760,2.5,.015,'sine',1760)},300)}
function reefDraw(){for(const r of REEF){if(!vis(r.x,r.y,44))continue;if(G.sockets.some(k=>Math.abs(r.x-k.x)<34&&r.y>k.y-70&&r.y<k.y+14))continue;/* 光る石を置く台の近くには飾りを置かない */const wt=r.delay>0;if(wt)r.delay-=1/60;else if(r.lit>0)r.lit=Math.max(0,r.lit-1/(60*8));/* 光が届くまでの待ち時間も、姿は消さずに描く */
  const lit=(!wt&&r.lit>0)?Math.min(1,r.lit*1.6):0;
  if(r.px){const px=r.px;for(let i=0;i<px.length;i+=3){const c=px[i+2];if(c==='tip'){eP(r.x+px[i],r.y+px[i+1],[120,255,220],.08+lit*(.6+.4*Math.sin(t*3+i)));continue}aP(r.x+px[i],r.y+px[i+1],c)}
    if(r.kind==='lumi'&&lit>0)L(r.x,r.y-5,26+lit*20,[110,255,220],.35*lit);
    if(r.kind==='branch'&&(r.ph*7|0)%3===0)eP(r.x,r.y-r.sz*.8,[255,140,160],.15+.1*Math.sin(t+r.ph));continue}
  if(r.kind==='whip'){let x=r.x,y=r.y,a=-Math.PI/2+Math.sin(r.ph)*.4;for(let i=0;i<r.sz;i++){const s=i/r.sz;a+=Math.sin(t*.5+r.ph+i*.08)*.012*s+Math.sin(r.ph*3)*.01;x+=Math.cos(a);y+=Math.sin(a);aP(x,y,i%4?RC.yel:[180,150,70])}eP(x,y,[255,230,140],.15)}
  else if(r.kind==='pen'){const sw=Math.sin(t*.6+r.ph)*.6;for(let i=0;i<r.sz;i++){const s=i/r.sz,x=r.x+sw*s,y=r.y-i;aP(x,y,[170,120,90]);if(s>.3){const w=Math.sin((s-.3)/.7*Math.PI)*3.5;for(let j=1;j<=w;j++){aP(x-j,y-j*.4,RC.vio);aP(x+j,y-j*.4,RC.vio);if(lit>0)eP(x+(i%2?j:-j),y-j*.4,[200,150,255],lit*(.3+.5*Math.max(0,Math.sin(t*4-i*.5))))}}}if(lit>0)L(r.x,r.y-r.sz*.6,20+lit*14,[190,140,255],.3*lit)}
  else if(r.kind==='crinoid'){const sw=Math.sin(t*.5+r.ph)*.8;let x=r.x,y=r.y;for(let i=0;i<r.sz;i++){x=r.x+sw*(i/r.sz)**2;y=r.y-i;aP(x,y,i%3?[200,170,110]:[150,120,80])}
    for(let k=0;k<8;k++){const a=-Math.PI/2+(k-3.5)*.36+Math.sin(t*.9+r.ph+k)*.08;let px=x,py=y;for(let i=0;i<7;i++){px+=Math.cos(a+i*.06*(k<4?-1:1));py+=Math.sin(a+i*.06*(k<4?-1:1))+i*.06;aP(px,py,[236,200,120]);if(i%2)aP(px+Math.sin(a),py-Math.cos(a),[214,170,90])}}}
  else if(r.kind==='wsquirt'){const s=r.side,op=Math.sin(t*.4+r.ph)>0;for(let i=0;i<4;i++)for(let j=-1;j<=1;j++)aP(r.x+s*(1+i),r.y+j+(i>2?(j<0?-.5:.5):0),j<0?r.col:r.col.map(v=>v*.8));aP(r.x+s*5,r.y-1,op?[60,30,30]:r.col);aP(r.x+s*4,r.y+2,op?[60,30,30]:r.col)}}}

/* ---------- 運べる岩：ごつごつした面・ひび・付着生物 ---------- */
function rockSprite(r,seed){const px=[],N=9,rad=[];for(let k=0;k<N;k++)rad.push(r*(.78+h1(seed*13+k)*.38));
  const RR=Math.ceil(r*1.2);for(let dy=-RR;dy<=RR;dy++)for(let dx=-RR;dx<=RR;dx++){const a=(Math.atan2(dy,dx)+Math.PI)/(2*Math.PI)*N,i0=Math.floor(a)%N,i1=(i0+1)%N,f=a-Math.floor(a),rr=rad[i0]*(1-f)+rad[i1]*f,d=Math.hypot(dx,dy);if(d>rr)continue;
    const fac=Math.floor((Math.atan2(dy,dx)+Math.PI)/(2*Math.PI)*6+seed)%6,lx=-.6,ly=-.8,nz=Math.sqrt(Math.max(0,1-(d/rr)**2)),nx=dx/rr,ny=dy/rr,dif=Math.max(0,-(nx*lx+ny*ly)*.8+nz*.5)+(fac%2?.06:-.04);
    let k=.45+dif*.7;if(d>rr-1)k*=.62;const crack=Math.abs(Math.sin(dx*.9+dy*.4+seed*3))<.07&&d<rr-1.5;let c=[110*k,104*k,96*k];if(crack)c=[40,36,34];
    const bio=h1(seed*7+dx*31+dy*17);if(!crack&&dy<-rr*.3&&bio>.86)c=bio>.95?[226,150,90]:[214,206,186];if(!crack&&dy>rr*.4&&bio>.9)c=[70,90,70];px.push(dx,dy,c)}
  return px}
function drawRockObj(o){if(!o.spr)o.spr=rockSprite(o.r||6,(o.x*7+o.y*3)|0);const p=o.spr;for(let i=0;i<p.length;i+=3)aP(o.x+p[i],o.y+p[i+1],p[i+2])}

/* 迷路の正しい道すじ：アンコウの光で光るサンゴが点々と続く（行き止まりには無い） */
for(const[x,y]of[[1170,3800],[1120,3815],[1070,3815],[1045,3825],[1035,3870],[1030,3905],[1060,3915],[1095,3940],[1120,3950],[1150,3940],[1210,3935],[1250,3935],[1300,3925],[1340,3880],[1356,3805],[1365,3740],[1380,3670]]){const fy=floorBelow(x,y);if(fy-y<60)addReef('lumi',x,fy-1,7+R()*5)}
