/* ===== 背景の大きなクラゲ（ファントムジェリー）：ただの背景と分かる、暗く沈んだ青紫の色味で細部まで描く ===== */
function drawPhantom(a){
  const x=Math.round(a.x),y=Math.round(a.y),pu=Math.sin(t*.7+a.ph),pu2=Math.sin(t*.7+a.ph-.9),RX=38+pu*2.2,RY=24-pu*1.8;
  const lit=Math.min(1,a.lit||0);
  const BASE=[56,54,102],MID=[44,43,86],DEEP=[28,28,60],RIM=[104,104,170],HI=[86,86,142];
  /* ---- 傘：ゆるい半球。外縁は厚く淡く、内側（傘の裏）は暗く見える ---- */
  for(let dy=-RY-1;dy<=1;dy++)for(let dx=-RX-1;dx<=RX+1;dx++){
    const e=(dx/RX)**2+(dy/(RY*(dy<0?1:.2)))**2;if(e>1)continue;
    const ang=Math.atan2(-dy,dx),dome=1-e,hx=h2(dx+90,dy+40);
    let c=[BASE[0]+14*dome,BASE[1]+14*dome,BASE[2]+22*dome];
    /* 放射状の筋（水管）：16本。外へ向かって細く枝分かれ */
    const rc=Math.abs(Math.sin(ang*16)),rib=rc<.075&&e>.1;if(rib)c=[MID[0]-4,MID[1]-4,MID[2]-6];
    if(e>.55&&Math.abs(Math.sin(ang*32+1))<.05)c=[MID[0],MID[1],MID[2]];
    /* ゼリー質のまだら（細かい濃淡） */
    if(hx>.88)c=[c[0]+14,c[1]+14,c[2]+20];else if(hx<.1)c=[c[0]-10,c[1]-10,c[2]-14];
    /* 傘の裏（内側）：下半分は暗く沈み、4つの生殖腺が透ける */
    if(dy>-RY*.42&&e<.62)c=[DEEP[0]+8*dome,DEEP[1]+8*dome,DEEP[2]+14*dome];
    /* 外縁：淡い輪郭と、少し濃いふち */
    if(e>.9)c=RIM;else if(e>.8)c=[HI[0],HI[1],HI[2]];
    /* 左上のつや */
    if(dy<-RY*.55&&dx<-RX*.15&&dx>-RX*.7&&e<.84&&e>.3)c=[c[0]+16,c[1]+16,c[2]+24];
    aP(x+dx,y+dy,c);
    if(e>.9)eP(x+dx,y+dy,[100,110,200],.06+.05*lit)}
  /* ---- 傘の中：馬てい形の生殖腺4つと、中央の十字の胃 ---- */
  for(let k=0;k<4;k++){const ca=-Math.PI*.5+(k-1.5)*.62,gx=Math.cos(ca)*RX*.34,gy=-RY*.3+Math.sin(ca)*RY*.12;
    for(let q=0;q<22;q++){const aa=q/21*Math.PI*1.7+Math.PI*.15,px=x+gx+Math.cos(aa)*4.6,py=y+gy+Math.sin(aa)*3.2;aP(px,py,[96,88,150]);if(q%4===0)aP(px,py+1,[70,66,118])}}
  for(let i=-5;i<=5;i++){aP(x+i,y-RY*.2,[84,80,136]);if(Math.abs(i)<3)aP(x+i,y-RY*.2-1,[100,96,156])}for(let j=-5;j<=1;j++)aP(x,y-RY*.2+j,[84,80,136]);
  /* ---- 縁の房：波打つ小さなひだ＋垂れる細い糸（先がうっすら光る） ---- */
  for(let k=-RX;k<=RX;k+=1){const q=k/RX,yy=y+1+Math.sqrt(Math.max(0,1-q*q))*1.5,lobe=1.6+Math.abs(Math.sin(k*.55+a.ph))*2.2;
    for(let j=0;j<lobe;j++)aP(x+k,yy+j,j>lobe-1.4?HI:MID);
    if(((k+RX)|0)%3===0){const L=7+((h2(k+60,7)*10)|0);let px=x+k,py=yy+lobe;for(let j=0;j<L;j++){px+=Math.sin(t*.9+k*.4+j*.35)*.28*(j/L)+.02*k*.02;py+=1;if(j%2===0||j<3)aP(px,py,[70,72,128]);if(j===L-1)eP(px,py,[130,150,230],.18+.12*lit)}}}
  /* ---- 4本の口腕：幅のあるフリルのカーテン。ふちは細かくひらひらし、中に折り目のすじ ---- */
  for(let arm=0;arm<4;arm++){const bx=x+(arm-1.5)*8.5,L=104+arm%2*22+(arm===1?10:0);let px=bx,py=y+3;
    const sway=a.ph*.6+arm*1.9;
    for(let i=0;i<L;i++){const s=i/L,lag=Math.sin(t*.6+sway+i*.055)*(.28+s*.62)+(pu2*.35*(1-s)),twist=Math.sin(t*.35+arm*2.3+i*.04);
      px+=lag*(.7+s*.5)+(arm-1.5)*.05*(1-s);py+=.98;
      const w=(8.2-5.6*s)*(.8+.2*Math.sin(i*.2+arm*1.7))*(.55+.45*Math.abs(twist)+.1);
      for(let k=-w;k<=w;k+=.55){const e=Math.abs(k)/w,fr=Math.sin(i*.9+arm+k*.7);
        /* ふちはぎざぎざに欠ける（レースのような縁） */
        if(e>.82&&fr>.35)continue;if(e>.62&&h2(i+arm*50,Math.round(k*2))>.93)continue;
        let c=BASE.slice();
        const fold=Math.sin(k*1.15+i*.1+arm*2)*.5+.5;if(fold<.28)c=[MID[0],MID[1],MID[2]];else if(fold>.82)c=[HI[0],HI[1],HI[2]];
        if(e>.8)c=RIM;if(i<10)c=[c[0]-4,c[1]-4,c[2]-4];
        aP(px+k*(1-s*.15),py+(e>.78&&fr>0?1:0),c)}
      if(i%13===0)eP(px,py,[110,125,215],.1*(1-s)+.04*lit)}}
  /* ---- 全体のうっすらした青い光（背景なので弱く、冷たい色） ---- */
  L(x,y-4,100,[60,72,170],.09+.04*pu+.1*lit);
  if(lit>0){for(let k=0;k<26;k++){const an=k/26*Math.PI,r=1+((t*40)%1)*0;eP(x+Math.cos(an)*RX*.98,y-Math.sin(an)*RY*.98,[150,165,255],.35*lit)}}}

/* ===== 光る海藻：暗い洞窟・横穴の壁ぎわに、一定の間隔で生える。光が洞窟の奥へ向かって定期的に走り、通路の形が見える ===== */
const LKELP=[];
function lkelpPath(P,step,hue,seed,thick){
  let acc=0,tot=0,side=1,u=0;const segs=[];for(let i=0;i<P.length-1;i++){const L=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);segs.push(L);tot+=L}
  let sd=seed;const rr=()=>{sd=sd*16807%2147483647;return sd/2147483647};
  for(let d=step*.5;d<tot;d+=step*(.7+rr()*.6)){let k=0,dd=d;while(k<segs.length-1&&dd>segs[k]){dd-=segs[k];k++}
    const r=dd/segs[k],ax0=P[k][0],ay0=P[k][1],bx=P[k+1][0],by=P[k+1][1],px=ax0+(bx-ax0)*r,py=ay0+(by-ay0)*r,tl=segs[k],tx=(bx-ax0)/tl,ty=(by-ay0)/tl;
    /* 道の左右どちらかの壁（または床・天井）へ向かって探る */
    let nx=-ty*side,ny=tx*side;let hx=px,hy=py,found=false;for(let q=0;q<(thick||60);q++){hx+=nx;hy+=ny;if(solidM(hx,hy)){found=true;break}}
    side=-side;if(!found)continue;
    const ax=hx-nx*1.5,ay=hy-ny*1.5;
    LKELP.push({x:ax,y:ay,nx:-nx,ny:-ny,L:12+rr()*16,ph:rr()*6.283,u,hue,w:2+((rr()*3)|0)});u+=step*.8}}
/* 暗い通路：海流の峡谷、海流の洞窟（迷路の流れ）、ウツボのいた横穴、鯨骨の庭から東の祠・雷の海域への道 */
lkelpPath(CP,26,0,11,50);
lkelpPath(MCP,24,1,23,40);
lkelpPath([[1975,4060],[1945,4150],[1870,4225],[1770,4265]],24,2,37,54);
const LK_COL=[[[70,235,190],[160,255,230]],[[90,215,255],[190,240,255]],[[150,160,255],[220,200,255]]];
function lkelpDraw(){
  for(const k of LKELP){if(!vis(k.x,k.y,40))continue;
    const pc=LK_COL[k.hue%3],pulse=Math.pow(Math.max(0,Math.sin(t*.55-k.u*.025)),5),glow=.3+1.1*pulse,cf=currentAt(k.x+k.nx*10,k.y+k.ny*10);
    const bend=cf?cf[0]*1.6:0,bendy=cf?cf[1]*1.6:0;
    for(let b=0;b<k.w;b++){const off=(b-(k.w-1)/2)*1.8,sp=(b-(k.w-1)/2)*.28;let px=k.x+(-k.ny)*off,py=k.y+k.nx*off,dx=k.nx+sp*(-k.ny),dy=k.ny+sp*k.nx;const Lb=k.L*(.75+.25*Math.sin(b*2+k.ph));
      for(let i=0;i<Lb;i++){const s=i/Lb,sw=Math.sin(t*1.1+k.ph+i*.22+b)*.3*(.3+s);
        px+=dx+(-dy)*sw+bend*s*.35;py+=dy+dx*sw+bendy*s*.35;
        const c=s>.8?pc[1]:pc[0];aP(px,py,[c[0]*.55,c[1]*.55,c[2]*.55]);
        if(i%3===0||s>.85)eP(px,py,c,(.10+.28*s)*(.6+glow*.6));
        /* 小さな葉・玉 */
        if(i%5===3){const sd=(i%10<5?1:-1);aP(px-dy*sd,py+dx*sd,[c[0]*.3,c[1]*.3,c[2]*.3]);if(s>.5)eP(px-dy*sd,py+dx*sd,c,.08*glow)}}
      eP(px,py,pc[1],.7*glow);eP(px+1,py,pc[0],.3*glow);eP(px,py+1,pc[0],.3*glow)}
    L(k.x+k.nx*k.L*.6,k.y+k.ny*k.L*.6,38,pc[0],.14*pulse+.08)}}
