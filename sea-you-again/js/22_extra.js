/* ---------- 追加の見せ場：壁穴の光るウツボ・庭の背景（沈没船と巨大ウツボの影）・ボス前に横切るリヴァイアサン・景色の生き物 ---------- */

/* ===== 壁の穴から飛び出す巨大ウツボ（ハナヒゲウツボ風・発光。倒せない） ===== */
const MORAYS=[];
{const T=[[1975,4060],[1945,4150],[1870,4225],[1770,4265]];let side=1;
  for(const s of[.18,.42,.66,.88]){const f=s*(T.length-1),i=Math.min(T.length-2,f|0),r=f-i,a=T[i],b=T[i+1],px=a[0]+(b[0]-a[0])*r,py=a[1]+(b[1]-a[1])*r,tl=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/tl*side,ny=(b[0]-a[0])/tl*side;
    let hx=px,hy=py;for(let k=0;k<80;k++){hx+=nx;hy+=ny;if(solidM(hx,hy))break}
    MORAYS.push({hx:hx-nx*2,hy:hy-ny*2,dx:-nx,dy:-ny,ext:.12,st:'idle',t:0,cd:R()*2,ph:R()*6,L:58,ax:0,ay:0});side=-side}}
/* 下の広い空間の壁ぎわに棲む、架空の巨大ウツボの怪物。壁の大きな穴から長い体をのぞかせ、近づくと噛みつきに伸びてくる */
for(const[sx,sy,ddx,ddy]of[[1010,4452,-1,0],[1760,4470,1,0]]){let hx=sx,hy=sy;for(let k=0;k<260;k++){hx+=ddx;hy+=ddy;if(solidM(hx,hy))break}
  MORAYS.push({hx:hx-ddx*3,hy:hy-ddy*3,dx:-ddx,dy:-ddy,ext:.2,st:'idle',t:0,cd:R()*2,ph:R()*6,L:190,th:9,big:true,ax:0,ay:0})}
MORAYS.length=0;   /* ハナヒゲウツボ系は撤去 */
function morayUpdate(dt){const P=host;for(const m of MORAYS){m.t+=dt;m.cd=Math.max(0,m.cd-dt);
  if(m.st==='idle'){m.ext+=(.13+.04*Math.sin(t*1.3+m.ph)-m.ext)*.1;if(P&&m.cd<=0&&state==='play'){const vx=P.x-m.hx,vy=P.y-m.hy,d=Math.hypot(vx,vy),fw=(vx*m.dx+vy*m.dy)/(d||1);if(d<m.L*(m.big?.8:1)+14&&fw>.35){m.st='out';m.t=0;m.ax=vx/d;m.ay=vy/d;tone(70,.4,.12,'sawtooth',140);shake=Math.max(shake,3)}}}
  else if(m.st==='out'){m.ext=Math.min(1,m.t/(m.big?.32:.2));const[hx,hy]=morayHead(m);if(P&&inv<=0&&Math.hypot(P.x-hx,P.y-hy)<(m.th?m.th+9:12)){hitHost({x:m.hx,y:m.hy},1);tone(160,.2,.1,'square',90)}if(m.t>(m.big?.6:.45)){m.st='back';m.t=0}}
  else if(m.st==='back'){m.ext=Math.max(.12,1-m.t/.8);if(m.t>(m.big?1.4:.8)){m.st='idle';m.cd=m.big?3.2:2.4}}}}
function morayHead(m){const dx=m.dx*.55+m.ax*.45,dy=m.dy*.55+m.ay*.45,l=Math.hypot(dx,dy)||1;return[m.hx+dx/l*m.L*m.ext,m.hy+dy/l*m.L*m.ext]}
function morayDraw(){for(const m of MORAYS){if(!vis(m.hx,m.hy,90))continue;
  // 穴：暗い口と、ふちの岩
  for(let a=0;a<6.283;a+=.2){const r=m.big?15:7;aP(m.hx+Math.cos(a)*r,m.hy+Math.sin(a)*r,[40,34,50])}{const q=m.big?13:5;for(let y=-q;y<=q;y++)for(let x=-q;x<=q;x++)if(x*x+y*y<q*q+1)aP(m.hx+x,m.hy+y,[6,6,12])}
  const[ex,ey]=morayHead(m),bx=ex-m.hx,by=ey-m.hy,len=Math.hypot(bx,by)||1,ux=bx/len,uy=by/len,nx=-uy,ny=ux,n=Math.ceil(len)+4;
  for(let i=-4;i<=n;i++){const s=i/n,wv=Math.sin(t*9-i*.35)*(m.st==='out'?.6:1.4)*Math.min(1,s*3),x=m.hx+ux*i+nx*wv,y=m.hy+uy*i+ny*wv,th=(m.th||3.2)*(m.big?(.75+.25*Math.min(1,s*2)):1);
    for(let j=-th;j<=th;j+=.5){const e=j/th;aP(x+nx*j,y+ny*j,e<-.6?[230,200,40]:e>.7?[40,60,170]:[30,80,210])}
    aP(x-nx*(th+1),y-ny*(th+1),[250,220,60]);if(m.big&&i%4===0){aP(x+nx*th*.3,y+ny*th*.3,[20,50,150]);aP(x-nx*th*.2,y-ny*th*.2,[50,110,230])}if(i%5===0)eP(x,y,[120,220,255],.55);if(i%5===2)eP(x+nx*2,y+ny*2,[255,240,120],.35)}
  // 頭：黄色いあご・葉のような鼻・光る目
  const hx=ex+ux*2,hy=ey+uy*2,op=m.st==='out'?1:.2+.2*Math.sin(t*2+m.ph);
  {const SC=m.big?4.4:1;for(let k=0;k<6*SC;k++){const kk=k/SC;aP(hx+ux*k-nx*(1+op*kk*.4)*SC,hy+uy*k-ny*(1+op*kk*.4)*SC,[250,220,60]);aP(hx+ux*k+nx*(1+op*kk*.3)*SC,hy+uy*k+ny*(1+op*kk*.3)*SC,[240,200,50]);if(m.big&&k%2===0){aP(hx+ux*k-nx*(.5+op*kk*.4)*SC,hy+uy*k-ny*(.5+op*kk*.4)*SC,[255,250,230]);aP(hx+ux*k+nx*(.5+op*kk*.3)*SC,hy+uy*k+ny*(.5+op*kk*.3)*SC,[255,250,230])}}}
  if(op>.5)for(let k=1;k<(m.big?12:5);k++)for(let j=-(m.big?2:0);j<=(m.big?2:0);j++)aP(hx+ux*k+nx*j,hy+uy*k+ny*j,[120,20,30]);
  for(const sd of[-1,1])for(let k=0;k<4;k++){const fx=hx+ux*(6+k*.5)+nx*sd*(2+k),fy=hy+uy*(6+k*.5)+ny*sd*(2+k);aP(fx,fy,[250,230,90]);eP(fx,fy,[255,240,140],.25)}
  eP(hx-ux*1+nx*(m.big?-5:-1.5),hy-uy*1+ny*(m.big?-5:-1.5),[180,255,240],1);if(m.big){eP(hx-ux*1-nx*-5,hy-uy*1-ny*-5,[180,255,240],1);eP(hx-ux*2+nx*-5,hy-uy*2+ny*-5,[255,255,255],.8)}L(hx,hy,m.big?70:34,[110,210,255],.4+(m.st==='out'?.3:0))}}

/* ===== 鯨骨の庭の背景：巨大な沈没船（遠景）と、うろうろ泳ぐ光る巨大ウツボの影 ===== */
const SHIP={c:null,x:1300,y:4330,f:.5,ax:190,ay:112};
{const W2=380,H2=180,c=mk(W2,H2),g=c.getContext('2d'),im=g.createImageData(W2,H2),D=im.data,col=[66,58,48],dk=[40,35,30],hi=[96,84,68],sd=[30,28,26],rig=[62,56,48];
  const P=(x,y,k,a)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=W2||y>=H2)return;const i=(y*W2+x)*4;D[i]=k[0];D[i+1]=k[1];D[i+2]=k[2];D[i+3]=a===undefined?255:a};
  const ln=(x0,y0,x1,y1,k,a)=>{const n=Math.ceil(Math.hypot(x1-x0,y1-y0));for(let i=0;i<=n;i++)P(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,k,a)};
  const top=x=>92-(x-30)*.1,gnd=x=>132-14*Math.exp(-Math.pow((x-200)/120,2))+Math.sin(x*.11)*1.5;
  /* 船体：船尾が砂に深く埋まり、船首が持ち上がる。船体の中ほどは折れて、あばら骨のような肋材だけが見える */
  for(let x=28;x<356;x++){const tp=top(x),bt=tp+(x>318?36-(x-318)*1.0:36)+(x<60?(60-x)*.3:0),broke=x>150&&x<216;
    for(let y=tp;y<bt;y++){if(broke){const rib=(x-150)%9<2;if(!rib&&(y-tp)%7!==3)continue;P(x,y,rib?dk:col);continue}
      const k=y<tp+2?hi:((y-tp)%6===3)?dk:col;P(x,y,(x>40&&x<330&&(y-tp)===12&&x%11<2)?hi:k)}}
  /* 船首の反り・船首像の台・斜めに突き出た槍のような円材 */
  for(let i=0;i<22;i++)P(352+i*.6,top(352)-i*.9,i<2?hi:dk);ln(356,top(356)+4,396,top(356)-26,dk);ln(357,top(356)+5,392,top(356)-23,rig);
  /* 船尾楼：窓の列と手すり */
  for(let x=34;x<100;x++)for(let y=top(x)-24;y<top(x);y++){P(x,y,(x-34)%12<2||y<top(x)-22?hi:col);if(y>top(x)-18&&y<top(x)-10&&(x-34)%12>=5&&(x-34)%12<9)P(x,y,[18,16,14])}
  for(let x=100;x<150;x+=4)ln(x,top(x)-6,x,top(x),dk);ln(100,top(100)-6,150,top(150)-6,hi);
  /* 舷窓 */
  for(let x=224;x<330;x+=14)for(let a=0;a<2;a++)for(let b=0;b<2;b++)P(x+a,top(x)+16+b,[20,18,16]);
  /* 帆柱：高く残った主帆柱（先は折れる）・斜めに倒れかけた前の柱・帆桁と破れた帆 */
  const mx=262,my=top(mx);ln(mx,my,mx+9,my-92,dk);ln(mx+1,my,mx+10,my-92,col);ln(mx+9,my-92,mx+14,my-98,dk);
  for(const[yy,hw]of[[my-34,26],[my-62,18]]){const xx=mx+(my-yy)*.098;ln(xx-hw,yy+2,xx+hw,yy-1,dk);ln(xx-hw,yy+1,xx+hw,yy-2,rig)}
  {const xx=mx+(my-34)*.098;for(let i=-24;i<=24;i+=1){const hh=14+Math.sin(i*.9)*3+((i&3)===0?6:0);for(let k=0;k<hh;k++)P(xx+i,my-33+k+Math.sin(i*.3)*1.5,k>hh-3?dk:[40,36,30],k>hh-3?220:170)}}
  const fx=312,fy=top(fx);ln(fx,fy,fx+15,fy-40,dk);ln(fx+1,fy,fx+16,fy-40,col);
  ln(mx+9,my-92,352,top(352)-6,rig);ln(mx+9,my-92,mx-55,top(mx-55)-4,rig);ln(mx+9,my-92,fx+15,fy-40,rig);ln(fx+15,fy-40,356,top(356)+2,rig);
  for(let i=0;i<7;i++)ln(mx-52+i*5,top(mx-52+i*5)-3,mx+2+i*1.3,my-60+i*2,rig,150);
  /* 後ろの短い柱 */ln(110,top(110)-24,106,top(110)-58,dk);ln(111,top(110)-24,107,top(110)-58,col);
  /* 砂と泥：船尾と船体の下半分をうめる（沈んでいる） */
  for(let x=0;x<W2;x++){const gy=gnd(x);for(let y=gy;y<H2;y++){P(x,y,sd,255)}for(let y=gy-5;y<gy;y++)if((x+y)%3===0&&y>top(Math.min(W2-1,x))+20)P(x,y,sd,200)}
  for(let k=0;k<26;k++){const x=22+((k*37)%320),y=gnd(x);P(x,y-1,[58,52,44]);P(x+1,y-2,[44,40,34]);P(x-1,y-1,[44,40,34])}
  g.putImageData(im,0,0);SHIP.c=c}
const BGMORAY=[{y:4300,sp:.35,ph:0,len:460,x:1000,k:1},{y:4390,sp:-.25,ph:2,len:560,x:1500,k:1.2},{y:4240,sp:.2,ph:4,len:380,x:1300,k:.9}];
function gardenBack(ctx){// 背景の層の間に沈没船を描く（遠くにあるので淡く）
  if(cx+W<720||cx>1940||cy+H<4120||cy>4620)return;const f=SHIP.f,sx=Math.round((SHIP.x-(cx+W/2))*f+W/2-190),sy=Math.round((SHIP.y-(cy+H/2))*f+H/2-112);ctx.globalAlpha=.85;ctx.drawImage(SHIP.c,sx,sy);ctx.globalAlpha=1}
/* 背景の巨大な細長い魚：魚らしい頭（大きな口・光る目・えら）、背びれと腹の輪郭に沿って光が波打つ */
function gardenBackLife(){if(cx+W<720||cx>1940||cy+H<4120||cy>4620)return;const f=.55;
  for(const m of BGMORAY){m.x+=m.sp;if(m.x>1900||m.x<700){m.sp=-m.sp}const d=m.sp>0?1:-1,K=m.k;
    const at=(i,yo)=>{const s=i/m.len,wy=m.y+Math.sin(t*1.2-i*.035+m.ph)*10*s+Math.sin(t*.3+m.ph)*14;return[((m.x-d*i)-(cx+W/2))*f+W/2+cx,(wy-(cy+H/2))*f+H/2+cy+yo]};
    const thk=s=>s<.1?24*K*Math.sqrt(s/.1):s<.34?(24+4*Math.sin((s-.1)/.24*Math.PI))*K:s<.9?24*K*(1-(s-.34)/.56*.82)+1.5:4*K*(1-(s-.9)/.1)+1;
    const wave=(i,ph)=>Math.max(0,Math.sin(t*3.2-i*.09+ph));
    for(let i=0;i<m.len;i+=.8){const s=i/m.len,T=thk(s),[px,py]=at(i,0);if(px<cx-20||px>cx+W+20)continue;
      for(let j=-T*.85;j<=T*.62;j+=1){const[x,y]=at(i,j);aMul(x,y,.5+(j>T*.2?.1:0))}
      /* 背の輪郭と腹の輪郭に沿って流れる光 */
      const[tx,ty]=at(i,-T*.85),[bx,by]=at(i,T*.62);
      if(!solidM(tx,ty))eP(tx,ty,[110,225,255],.16+.5*wave(i,m.ph));
      if(!solidM(bx,by))eP(bx,by,[110,225,255],.1+.4*wave(i,m.ph+1.6));
      /* 背びれ（高く波打つ）と腹びれ */
      if(s>.3&&s<.86){const fh=Math.max(0,Math.sin((s-.3)/.56*Math.PI))*13*K*(.8+.2*Math.sin(t*2+i*.1));for(let k=2;k<fh;k+=1.5){const[x,y]=at(i,-T*.85-k);aMul(x,y,.62);if(((i|0)&3)===0&&k>fh-3&&!solidM(x,y))eP(x,y,[120,230,255],.25+.4*wave(i,m.ph))}}
      if(s>.4&&s<.6&&((i|0)%5===0)){for(let k=2;k<8*K;k+=1.5){const[x,y]=at(i,T*.62+k);aMul(x,y,.65)}}}
    /* 尾びれ */
    {const i0=m.len;for(const sg of[-1,1])for(let k=0;k<16*K;k+=1){const[x,y]=at(i0+k*.8,sg*k*.9);aMul(x,y,.55);if(k>13*K&&!solidM(x,y))eP(x,y,[110,225,255],.35)}}
    /* 頭：下あご・口・えらぶた・目 */
    {const T=thk(.06),[mx,my]=at(2,T*.18),[jx,jy]=at(14,T*.5);for(let k=0;k<=14;k++){const[x,y]=at(2+k*1.4,T*.28+k*.05);aMul(x,y,.2);if(!solidM(x,y)&&k%2===0)eP(x,y,[160,235,255],.22)}
      for(let k=0;k<12;k++){const[x,y]=at(1+k*1.2,T*.62);aMul(x,y,.35)}
      for(let k=-6*K;k<=6*K;k++){const[x,y]=at(.12*m.len,k*1.6);aMul(x,y,.35);if(Math.abs(k)>2&&!solidM(x,y)&&(k|0)%2===0)eP(x,y,[120,215,245],.18)}
      const[ex,ey]=at(.065*m.len,-T*.28);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(a*a+b*b<=5&&!solidM(ex+a,ey+b))eP(ex+a,ey+b,[200,255,240],a*a+b*b<2?1.2:.7);
      if(!solidM(ex,ey))L(ex,ey,34,[160,255,235],.5)}}}

/* ===== ボス前：ギミックを解いている最中、光るリヴァイアサンの影が画面の手前を横切る ===== */
const PASS={on:false,done:true/* 扉を開けたときにリヴァイアサンが泳いでくる演出は、なし */,t:0,x0:0,y0:0,wait:-1};
function passFill(X,Y,NX2,NY2,N0,S){for(let k=0;k<N0;k++){const u=k/4-20,px=PASS.hx-u*S,py=PASS.hy+Math.sin(u*.035-PASS.t*2.2)*16+u*.08,dpy=Math.cos(u*.035-PASS.t*2.2)*16*.035+.08,l=Math.hypot(S,dpy);X[k]=px;Y[k]=py;NX2[k]=dpy/l;NY2[k]=S/l}}
function passUpdate(dt){if(PASS.done)return;
  if(PASS.wait<0&&!PASS.started&&G.doors.D1&&G.doors.D1.open>=1){const P=host||soul;if(regionAt(P.x,P.y)==='temple')PASS.wait=1.5}
  if(PASS.wait>0){PASS.wait-=dt;if(PASS.wait<=0){PASS.started=true;PASS.on=true;PASS.t=0;PASS.x0=cx-90;PASS.y0=cy+H*.55;sfxMonster('pass')}}
  if(PASS.on){PASS.t+=dt;PASS.hx=cx-60+PASS.t*150;PASS.hy=cy+H*.5+Math.sin(PASS.t*.8)*20;shake=Math.max(shake,10*Math.sin(Math.min(1,PASS.t/6)*Math.PI)+3);if(PASS.t>8.5){PASS.on=false;PASS.done=true}}}
function passDraw(){if(!PASS.on)return;drawLevi({S:2.8,fill:passFill,op:1,glow:3,wsp:1.6,hurt:0,lure:.6,fade:1})}

/* ===== 景色の生き物（乗り移れない） ===== */
const AMB=[];
const ambAt=(kind,x0,x1,y0,y1,n,o={})=>{for(let k=0;k<n;k++){const[x,y]=freeSpot(x0,x1,y0,y1);AMB.push({kind,x,y,hx:x,hy:y,ph:R()*6,lit:0,...o})}};
ambAt('atolla',480,880,2600,3080,3);ambAt('atolla',1700,2300,3700,4040,3);ambAt('atolla',100,600,3700,3940,1);   // アカチョウチンクラゲ：近づくと光の輪が走る
ambAt('dumbo',60,880,2300,2440,3);                                                    // メンダコ
ambAt('barrel',60,900,1800,2400,4);                                                   // デメニギス
                // 巨大オタマボヤの透明な家
ambAt('magna',480,860,2700,3050,1);                                                   // マグナピナ（糸のような腕だけ見える）
ambAt('phantom',1700,2300,3700,4000,1);                                               // 大きな布のようなクラゲ
/* 電気クラゲ（嵐のエリア）にいる赤いクラゲは、見分けにくくなるので出さない（乱数の並びが変わらないよう、作ったあとで取り除く） */
for(let i=AMB.length-1;i>=0;i--){const a=AMB[i];if(a.kind==='atolla'&&a.x>1650&&a.x<2350&&a.y>3650&&a.y<4100)AMB.splice(i,1)}
const PIGS=[];for(let k=0;k<8;k++){const x=900+R()*700;PIGS.push({x,vx:(R()<.5?-1:1)*.06,ph:R()*6})}  // センジュナマコ（泥の上を行進）
const CLAMS=[];for(let k=0;k<40;k++){const x=880+R()*780;CLAMS.push([x,gFloor(x),R()<.5])}           // 白い二枚貝
const HARPS=[];for(let k=0;k<6;k++){const p=pick(ups,3380,3600,1340,1990);if(p)HARPS.push({x:p[0],y:p[1],n:3+(R()*3|0),h:16+R()*12})}
const GUMS=[];for(let k=0;k<5;k++){const p=pick(ups,1850,2480,0,900);if(p)GUMS.push({x:p[0],y:p[1],px:reefBake('branch',22+R()*12)})}// バブルガムコーラル
let boneRip=[];
function ambUpdate(dt){const P=host||soul;
  for(const a of AMB){if(!vis(a.x,a.y,300))continue;a.ph+=dt;
    if(a.kind==='atolla'||a.kind==='phantom'){a.x=a.hx+Math.sin(t*.07+a.ph)*30;a.y=a.hy+Math.sin(t*.11+a.ph)*16;if(Math.hypot(P.x-a.x,P.y-a.y)<60&&a.lit<=0)a.lit=2.5}
    else if(a.kind==='barrel'){a.x=a.hx+Math.sin(t*.05+a.ph)*60;a.y=a.hy+Math.sin(t*.08+a.ph)*10}
    else if(a.kind==='larv'||a.kind==='magna'){a.x=a.hx+Math.sin(t*.04+a.ph)*12;a.y=a.hy+Math.sin(t*.06+a.ph)*8}
    a.lit=Math.max(0,a.lit-dt)}
  for(const p of PIGS){p.ph+=dt;p.x+=p.vx;if(p.x<880||p.x>1640)p.vx=-p.vx}
  // 骨灯り：骨の近くで勢いよく水をかき回すと、青白い光が波紋のように骨を伝う
  if(host&&Math.hypot(host.vx,host.vy)>1.2&&R()<.15&&host.y>4300&&host.x>820&&host.x<1700)boneRip.push({x:host.x,y:host.y,r:0});
  for(let i=boneRip.length-1;i>=0;i--){boneRip[i].r+=dt*90;if(boneRip[i].r>160)boneRip.splice(i,1)}}
function ambDraw(){
  for(const a of AMB){if(!vis(a.x,a.y,60))continue;const x=a.x,y=a.y;
    if(a.kind==='atolla'){drawAtolla(a)}
    else if(a.kind==='phantom'){drawPhantom(a)}
    else if(a.kind==='dumbo'){drawDumbo(a)}
    else if(a.kind==='barrel'){const d=Math.cos(t*.05+a.ph)>0?1:-1;for(let i=-6;i<=5;i++){aP(x+i*d,y,[60,62,70]);aP(x+i*d,y+1,[50,50,58])}for(let dy=-3;dy<=0;dy++)for(let i=1;i<=4;i++)eP(x+i*d,y+dy-1,[160,220,255],.06);eP(x+3*d,y-2,[120,255,140],.8);eP(x+2*d,y-2,[120,255,140],.5)}
    else if(a.kind==='larv'){const P=host||soul,near=clamp(1-Math.hypot(P.x-x,P.y-y)/120,0,1);if(near>0){for(let an=0;an<6.283;an+=.06){eP(x+Math.cos(an)*26,y+Math.sin(an)*18,[200,230,255],.18*near);eP(x+Math.cos(an)*14,y+Math.sin(an)*10,[200,230,255],.1*near)}}aP(x,y,[220,200,170]);aP(x+1,y,[200,180,150]);eP(x,y,[255,240,220],.15)}
    else if(a.kind==='magna'){for(let k=0;k<6;k++){let px=x-6+k*2.4,py=y;const out=(k-2.5)*1.2;for(let i=0;i<8;i++){px+=out*.4;py+=.3;aP(px,py,[200,170,160])}for(let i=0;i<120;i++){py+=1;px+=Math.sin(t*.3+k+i*.02)*.15;if(i%3===0)aP(px,py,[180,160,150]);if(i%20===0)eP(px,py,[255,230,220],.06)}}
      for(let dy=-3;dy<=1;dy++)for(let dx=-3;dx<=3;dx++)if(dx*dx+dy*dy<11)aP(x+dx,y-6+dy,[210,180,170])}}
  for(const p of PIGS){const fy=gFloor(p.x),x=p.x,y=fy-3,st=Math.sin(p.ph*4)>0?1:0;if(!vis(x,y,10))continue;for(let dx=-3;dx<=3;dx++){aP(x+dx,y,[226,190,200]);aP(x+dx,y-1,[236,210,220])}aP(x+(p.vx>0?4:-4),y,[236,200,210]);for(let k=-2;k<=2;k+=2){aP(x+k,y+1+st,[200,160,170]);aP(x+k+1,y+2-st,[200,160,170])}for(const k of[-1,1])aP(x+k,y-2-st,[240,220,226])}
  for(const c of CLAMS)if(vis(c[0],c[1],4)){aP(c[0],c[1]-1,[236,232,220]);aP(c[0]+1,c[1]-1,[220,216,204]);if(c[2])aP(c[0]+2,c[1]-1,[200,196,186])}
  for(const h of HARPS){if(!vis(h.x,h.y,40))continue;for(let x=-h.n*3;x<=h.n*3;x++)aP(h.x+x,h.y-1,[200,170,120]);for(let k=0;k<h.n;k++){const x=h.x-h.n*3+3+k*6;for(let y=0;y<h.h;y++){aP(x,h.y-2-y,[214,186,130]);if(y%3===0)aP(x+1,h.y-2-y,[180,150,100])}eP(x,h.y-2-h.h,[255,220,160],.25)}}
  for(const g2 of GUMS){if(!vis(g2.x,g2.y,40))continue;const p=g2.px;for(let i=0;i<p.length;i+=3){const c=p[i+2];if(c==='tip')continue;aP(g2.x+p[i],g2.y+p[i+1],c===RC.wht?[255,226,236]:(i%9?[236,112,150]:[200,80,120]))}eP(g2.x,g2.y-14,[255,150,190],.08)}
  for(const r of boneRip)for(let k=0;k<40;k++){const p=BONE_TOP[(k*97+(r.x|0))%BONE_TOP.length];if(!p)continue;const d=Math.hypot(p[0]-r.x,p[1]-r.y);if(Math.abs(d-r.r)<6)eP(p[0],p[1],[170,220,255],.6*(1-r.r/160))}
  for(const r of boneRip){const n=BONE_TOP.length;for(let k=0;k<n;k+=3){const p=BONE_TOP[k],dx=p[0]-r.x;if(dx>r.r+6||dx<-r.r-6)continue;const d=Math.hypot(dx,p[1]-r.y);if(Math.abs(d-r.r)<3)eP(p[0],p[1],[170,225,255],.55*(1-r.r/160))}}}

/* ===== ボス戦：その段階に必要な体（イカ→クラゲ→アンコウ）が広間に必ず1体いるように ===== */
const BOSS_NEED={1:'squid',2:'ejelly',3:'angler'},BOSS_SPOT=[[168,3930],[574,3930],[370,3660]];
function bossEnsure(){if(!BOSS.on||BOSS.phase>3||BOSS.mode==='down'||BOSS.mode==='possessed')return;const k=BOSS_NEED[BOSS.phase];if(host&&host.kind===k)return;
  if(frails.some(c=>c.kind===k&&inHall(c.x,c.y)))return;const sp=BOSS_SPOT[(BOSS.phase+(R()*2|0))%3];frailAt(k,sp[0],sp[1],0);const c=frails[frails.length-1];c.key=true;for(let i=0;i<20;i++)burst.push({x:c.x,y:c.y,vx:(R()-.5)*2,vy:(R()-.5)*2,l:1,c:[255,90,70]})}
let bossEnsT=0;
function extraUpdate(dt){try{yetiSceneryUpdate(dt)}catch(e){}emberUpdate(dt);pulseUpdate(dt);morayUpdate(dt);passUpdate(dt);ambUpdate(dt);bossEnsT+=dt;if(bossEnsT>1){bossEnsT=0;if(state==='play')bossEnsure()}}

/* ---- 衰弱体の目印：赤い火の粉が立ちのぼり、3つの光が周りを回り、ときどき輪が広がる ---- */
const EMB=[];let embT=0;
const seenK=c=>{const v=c.vis||0;return Math.pow(clamp(v/5,0,1),1.3)};
function emberUpdate(dt){embT+=dt;
  for(const c of frails){if(c.ping>0){c.ping=Math.max(0,c.ping-dt*.45);if(R()<.9)for(let q=0;q<2;q++)EMB.push({x:c.x+(R()-.5)*14,y:c.y+(R()-.5)*8,vx:(R()-.5)*.5,vy:-.2-R()*.35,l:1.1,ph:R()*6,b:1})}
    const sx=c.x-cx,sy=c.y-cy,on=sx>-8&&sx<W+8&&sy>-8&&sy<H+8;c.vis=on?Math.min(6,(c.vis||0)+dt):Math.max(0,(c.vis||0)-dt*2.5)}
  if(embT>.07){embT=0;for(const c of frails){if(!c.ok||c.isWhale)continue;const k=seenK(c);if(k<=0)continue;
    if(R()<.7*k)EMB.push({x:c.x+(R()-.5)*18,y:c.y+(R()-.3)*8,vx:(R()-.5)*.08,vy:-.16-R()*.14,l:1,ph:R()*6})}}
  for(let i=EMB.length-1;i>=0;i--){const e=EMB[i];e.x+=e.vx+Math.sin(t*2.2+e.ph)*.06;e.y+=e.vy;e.l-=dt*.55;if(e.l<=0||EMB.length>260&&i%2)EMB.splice(i,1)}}
function emberDraw(c){}
function emberDrawAll(){for(const e of EMB){const a=Math.min(1,e.l*1.4)*(e.l>.2?1:e.l*5);eP(e.x,e.y,[255,110,70],(e.b?1.7:.9)*a);eP(e.x,e.y+1,[200,50,40],(e.b?1:.4)*a);if(e.b){eP(e.x+1,e.y,[255,80,60],.8*a);eP(e.x,e.y-1,[255,90,60],.6*a)}}}

/* ---- 魂のときの波動：自分のまわりに細い赤い輪が広がり、宿主が近い方向ほど少し太くなる ---- */
const PL={rings:[],cd:0,manual:0,idle:0},PLR=300;
function soulPulse(manual){if(host||!soul.on||state!=='play'||PL.cd>0)return;PL.cd=1.1;PL.idle=0;if(manual)PL.manual++;PL.rings.push({x:soul.x,y:soul.y,t:0});for(const c of pulseTargets())if(Math.hypot(c.x-soul.x,c.y-soul.y)<PLR)c.ping=1;c.pr=0;
  if(SFX.buf.sonar)sfxOne('sonar',.55,{cd:.5,rate:1});else{tone(174,2,.045,'sine',118);tone(262,1.6,.018,'sine',196);setTimeout(()=>tone(348,1.4,.01,'sine',262),160)}}
function pulseTargets(){const a=[];for(const c of frails)if(c.ok)a.push(c);if(weak.on&&cutDone)a.push(weak);return a}
function pulseUpdate(dt){for(const c of frails)if(c.pr!==undefined&&c.pr<1.1)c.pr+=dt*(c.pr<0?0:1);PL.cd-=dt;for(let i=PL.rings.length-1;i>=0;i--){const r=PL.rings[i];r.t+=dt;if(r.t>1.9||host)PL.rings.splice(i,1)}
  /* 初めのうちは、波動の存在に気づけるよう、何も操作がなければ自動でも出す */
  if(!host&&soul.on&&state==='play'&&PL.manual<3){PL.idle+=dt;if(PL.idle>(PL.auto?9:3.2)){PL.auto=1;soulPulse(false)}}else PL.idle=0}
function pulseDraw(){for(const c of frails){if(c.pr===undefined||c.pr>=1.1||c.pr<0)continue;const r=3+c.pr*24,a=(1-c.pr/1.1);for(let th=0;th<6.2832;th+=.9/(r+2))eP(c.x+Math.cos(th)*r,c.y+Math.sin(th)*r,[255,70,52],a*1.1)}
  for(const rg of PL.rings){const r=6+rg.t*62,fade=Math.pow(1-rg.t/1.9,1.1),tg=[];
    /* 近い順に2〜3か所まで。方向ごとに分けて、同じ方向は1つにまとめる */
    const all=[];for(const c of pulseTargets()){const dx=c.x-rg.x,dy=c.y-rg.y,d=Math.hypot(dx,dy);if(d<8||d>PLR)continue;all.push([Math.atan2(dy,dx),Math.pow(1-d/PLR,.5),d])}
    all.sort((p,q)=>p[2]-q[2]);for(const q of all){if(tg.length>=3)break;if(tg.every(u=>Math.abs(Math.atan2(Math.sin(u[0]-q[0]),Math.cos(u[0]-q[0])))>.5))tg.push(q)}
    const u=Math.min(1,rg.t/1.5),SC=[110+145*u,170-110*u,255-209*u];const st=.8/(r+4);for(let th=0;th<6.2832;th+=st){let S=0;for(const q of tg){const cs=Math.cos(th-q[0]);if(cs>0)S=Math.max(S,Math.pow(cs,6)*q[1])}
      const w=1+Math.round(4*S),a=(.4+.75*S)*fade,ca=Math.cos(th),sa=Math.sin(th);
      for(let k=0;k<w;k++)eP(rg.x+ca*(r+k),rg.y+sa*(r+k),SC,a*(k===w-1&&w>2?.55:1))}
    L(rg.x,rg.y,Math.min(60,r*.8+12),[255,60,48],.1*fade)}}