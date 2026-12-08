var INP=[0,0,0];
/* ---------- 宿主の種類 ----------
   hp:体力 ac:加速 dm:水の抵抗 bx,by:当たりの大きさ ab:能力 cd:能力の待ち時間 lt:自分の光 */
const HD={
  angler:{hp:3,ac:.05,dm:.955,bx:11,by:7,ab:'light',cd:2.6},
  lancet:{hp:3,ac:.068,dm:.965,bx:13,by:4,ab:'dash',cd:1.4},
  ejelly:{hp:3,ac:.034,dm:.95,bx:8,by:8,ab:'shock',cd:1.8},
  squid:{hp:5,ac:.05,dm:.955,bx:9,by:7,ab:'grab',cd:.35},
  coel:{hp:6,ac:.046,dm:.96,bx:14,by:6,ab:'bash',cd:1.1},
  minnow:{hp:1,ac:.07,dm:.95,bx:4,by:3,ab:null,cd:1},
  whale:{hp:9,ac:.03,dm:.97,bx:40,by:14,ab:null,cd:1}};
for(const k in HD)HPMAX[k]=HD[k].hp;
const hdef=h=>HD[h.kind||'angler'];
function hostHit(h,x,y){const d=hdef(h),bx=d.bx,by=d.by;return solid(x+bx,y)||solid(x-bx,y)||solid(x,y-by)||solid(x,y+by)||solid(x+bx*.7,y+by*.6)||solid(x-bx*.7,y+by*.6)||solid(x+bx*.7,y-by*.6)||solid(x-bx*.7,y-by*.6)}
/* 体が壁や床にめり込んでいたら、いちばん近い空きへ押し出す（どの生き物でも動けなくならないように） */
function freeFor(kind,x,y){const d=HD[kind]||HD.angler,bx=d.bx,by=d.by,hit=(X,Y)=>solid(X+bx,Y)||solid(X-bx,Y)||solid(X,Y-by)||solid(X,Y+by)||solid(X+bx*.7,Y+by*.6)||solid(X-bx*.7,Y+by*.6)||solid(X+bx*.7,Y-by*.6)||solid(X-bx*.7,Y-by*.6);
  if(!hit(x,y))return[x,y];for(let r=2;r<=70;r+=2)for(let k=0;k<24;k++){const a=-1.57+k*6.283/24*(k%2?1:-1)*(1-0*k),X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r;if(!hit(X,Y))return[X,Y]}return[x,y]}
/* 向き（角度）を持つ宿主用：進む向きへゆっくり回る */
function steerAng(h,k=.08,off=0){let sp=Math.hypot(h.vx,h.vy);if(h===host&&h.inCur&&INP[2]>.2){/* 水流の中は、流される向きではなく、操作している向きに体を向ける */sp=Math.max(sp,.8)}if(sp>.08){const ta=(h===host&&h.inCur&&INP[2]>.2?Math.atan2(INP[1],INP[0]):Math.atan2(h.vy,h.vx))+off;let da=ta-(h.ang||0);while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;h.ang=(h.ang||0)+da*k*Math.min(1,sp)}}

/* 回転つきドット絵の写し（ローカル格子 → 世界） */
const RG=new Array(96*64);
function rasterRot(x0,y0,ang,flipY,gw,gh,ox,oy,G){const c=Math.cos(ang),s=Math.sin(ang),R2=Math.ceil(Math.hypot(gw,gh)/2)+2;
  for(let dy=-R2;dy<=R2;dy++)for(let dx=-R2;dx<=R2;dx++){const lx=Math.round(dx*c+dy*s)+ox;let ly=-dx*s+dy*c;if(flipY)ly=-ly;ly=Math.round(ly)+oy;if(lx<0||ly<0||lx>=gw||ly>=gh)continue;const col=G[ly*gw+lx];if(col)aP(x0+dx,y0+dy,col)}}
function L2W(h,lx,ly,flipY){const c=Math.cos(h.ang||0),s=Math.sin(h.ang||0);if(flipY)ly=-ly;return[h.x+lx*c-ly*s,h.y+lx*s+ly*c]}

/* ミズウオ：細長い体に大きな帆のような背びれ、牙 */
function drawLancet(h,mode){const gw=72,gh=40,ox=36,oy=22;RG.fill(null,0,gw*gh);const S=(x,y,c)=>{x=Math.round(x)+ox;y=Math.round(y)+oy;if(x>=0&&y>=0&&x<gw&&y<gh)RG[y*gw+x]=c};
  const wk=mode==='frail',sp=Math.min(1.5,Math.hypot(h.vx,h.vy)),tt=t+h.ph,dash=h.dashT>0?1:0;
  const BK=wk?[70,60,66]:[34,46,70],FL=wk?[150,130,130]:[168,182,200],BE=wk?[180,170,168]:[214,220,226],FIN=wk?[120,96,100]:[86,104,150],FINE=wk?[170,140,140]:[150,180,230];
  const wav=x=>Math.sin(x*.22-tt*(wk?1.5:4+sp*5))*(1.2-(x+22)/40)*(wk?.4:1);
  // 尾びれ
  for(let r=-3;r<=3;r++)for(let i=1;i<=6;i++)S(-22-i,wav(-22)+r*i*.45,i>5?FINE:FIN);
  // 帆の背びれ
  const sail=(wk?.55:dash?.35:1);
  for(let x=-14;x<=12;x++){const hh=Math.sin(Math.PI*(x+14)/26)*12*sail+(x>8?(12-x)*.5:0),b=-2.2+wav(x);for(let y=1;y<=hh;y++){const ray=(x+14)%3===0;S(x-y*.18,b-y,ray?FINE:y>hh-1?FINE:FIN)}}
  // 体
  for(let x=-22;x<=20;x++){const th=x>14?2.4*(20-x)/6:x<-14?1.3:2.4,c=wav(x);for(let y=-th;y<=th;y+=.5){const yy=c+y;S(x,yy,y<-th*.4?BK:y>th*.45?BE:(((x+tt*20)|0)%9<2?mix(FL,[150,200,255],.35):FL))}}
  // 口と牙
  for(let x=14;x<=21;x++)S(x,.6+wav(x),[30,20,26]);for(const x of[15,17,19])S(x,1.4+wav(x),[240,236,220]);S(18,-.4+wav(18),[240,236,220]);
  // 目
  S(15,-1+wav(15),[226,228,214]);S(16,-1+wav(16),[20,18,24]);
  // 腹びれ
  for(let i=1;i<=4;i++)S(-4-i*.6,2.5+i*.8+wav(-4),FIN);
  const flip=faceFlip(h);rasterRot(h.x,h.y,h.ang||0,flip,gw,gh,ox,oy,RG);
  const[ex,ey]=L2W(h,16,-1+wav(16),flip);eP(ex,ey,[230,240,255],.2);
  for(let k=0;k<5;k++){const[px,py]=L2W(h,-12+k*6,1.6+wav(-12+k*6),flip);eP(px,py,wk?[200,60,50]:[120,210,255],wk?.25:.45)}
  if(mode==='player'&&dash){for(let k=0;k<6;k++){const[px,py]=L2W(h,-24-k*5,(R()-.5)*4,flip);eP(px,py,SOULC,.35*(1-k/6))}}}

/* デンキクラゲ：大きな鐘に稲妻の筋、長い触手 */
function ejellyChains(h){if(!h.tent){h.tent=Array.from({length:9},()=>Array.from({length:16},(_,i)=>({x:h.x,y:h.y+i*1.6})))}
  const c=h.pulse||0,rx=9*(1-.18*c);h.tent.forEach((tn,k)=>{const f=k/8-.5;tn[0].x=h.x+f*2*rx*.85;tn[0].y=h.y+.5;
    for(let i=1;i<tn.length;i++){const a=tn[i-1],b=tn[i];b.y+=.1;b.x+=Math.sin(t*1.4+i*.4+k)*.06;const ex=b.x-a.x,ey=b.y-a.y,el=Math.hypot(ex,ey)||1,sg=k===4||k===3||k===5?1.9:1.5;b.x=a.x+ex/el*sg;b.y=a.y+ey/el*sg}})}
function drawEjelly(h,mode){const wk=mode==='frail',c=h.pulse||0,s=9,rx=s*(1-.18*c),ry=s*.8*(1+.12*c),col=wk?[220,90,80]:mode==='hazard'?[150,190,255]:[150,225,255],g=wk?.55:1;
  ejellyChains(h);
  for(let dy=-Math.ceil(ry);dy<=0;dy++)for(let dx=-Math.ceil(rx);dx<=Math.ceil(rx);dx++){const e=(dx/rx)**2+(dy/ry)**2;if(e>1)continue;let a=(e>.72||dy===0)?.9:.12+.12*(1-e);if(dy<-ry*.55&&dx<0&&dx>-rx*.6)a+=.2;eP(h.x+dx,h.y+dy,col,a*g)}
  // 鐘のふちのフリル
  for(let dx=-rx;dx<=rx;dx+=1)eP(h.x+dx,h.y+1+((dx|0)%2?1:0),col,.45*g);
  // 中の稲妻
  if(!wk||R()<.2){let px=h.x+(R()-.5)*rx,py=h.y-ry*.7;for(let k=0;k<5;k++){const nx=px+(R()-.5)*4,ny=py+ry*.18;line(px,py,nx,ny,(x,y)=>eP(x,y,[230,250,255],(wk?.3:.9)*g));px=nx;py=ny}}
  h.tent.forEach((tn,k)=>{const oral=k>=3&&k<=5;for(let i=1;i<tn.length;i++){const s2=i/tn.length,a=(oral?.75:.5)*(1-s2)+.06;eP(tn[i].x,tn[i].y,col,a*g);if(oral)eP(tn[i].x+Math.sin(t*2+i)*1.1,tn[i].y,col,a*.5*g);if(!wk&&R()<.012)eP(tn[i].x,tn[i].y,[255,255,255],1)}});
  L(h.x,h.y-ry*.4,(wk?30:52)+(h.zap||0)*120,wk?[220,70,60]:col,(wk?.25:.5)+(h.zap||0))}

/* ダイオウイカ：外套膜・大きな目・8本の腕と2本の長い触腕 */
function squidArms(h){const n=10;if(!h.arms){h.arms=Array.from({length:n},(_,k)=>Array.from({length:k>=8?22:13},(_,i)=>({x:h.x,y:h.y})))}
  const a=h.ang||0,c=Math.cos(a),s=Math.sin(a),bx=h.x-c*12,by=h.y-s*12;
  h.arms.forEach((ch,k)=>{const off=(k-4.5)*.9;ch[0].x=bx-s*off;ch[0].y=by+c*off;
    for(let i=1;i<ch.length;i++){const p=ch[i-1],q=ch[i];q.x-=c*.05;q.y-=s*.05;q.x+=Math.sin(t*1.6+i*.3+k)*.05;q.y+=Math.cos(t*1.3+i*.3+k*1.7)*.05;
      const ex=q.x-p.x,ey=q.y-p.y,el=Math.hypot(ex,ey)||1,sg=k>=8?1.7:1.3;q.x=p.x+ex/el*sg;q.y=p.y+ey/el*sg}});
  if(h.held){const tip=h.arms[8][12],tip2=h.arms[9][12];h.gx=(tip.x+tip2.x)/2;h.gy=(tip.y+tip2.y)/2}}
function drawSquid(h,mode){const gw=60,gh=30,ox=34,oy=15;RG.fill(null,0,gw*gh);const S=(x,y,c)=>{x=Math.round(x)+ox;y=Math.round(y)+oy;if(x>=0&&y>=0&&x<gw&&y<gh)RG[y*gw+x]=c};
  const wk=mode==='frail',tt=t+h.ph,pump=Math.sin(tt*(wk?1:3))*.6;
  const B=wk?[150,90,86]:[150,58,50],BD=wk?[110,70,70]:[104,36,34],BL=wk?[190,140,130]:[196,104,88],SP=wk?[90,60,60]:[86,24,26];
  squidArms(h);
  // 腕（世界座標で描く）
  h.arms.forEach((ch,k)=>{for(let i=0;i<ch.length;i++){const p=ch[i],club=k>=8&&i>ch.length-5;aP(p.x,p.y,club?BL:i<3?B:(i%3===0?BD:B));if(club)aP(p.x+.6,p.y+.6,BD)}});
  // 外套膜とひれ
  for(let x=-10;x<=18;x++){const th=x>12?4.6*(18-x)/6+.4:4.6+pump*.4*(x<4?1:0);for(let y=-th;y<=th;y+=.5){let col=y<-th*.5?BD:y>th*.5?BL:B;if(h2(x*3,(y*2)|0)>.82)col=SP;S(x,y,col)}}
  for(let i=0;i<7;i++){const w=6-i*.6;for(let y=-w;y<=w;y+=.5)S(14+i*.4,(y<0?-1:1)*(4.5+Math.abs(y)*.6),i>4?BL:B)}
  // 頭と目
  for(let x=-16;x<=-10;x++){const th=3.6;for(let y=-th;y<=th;y+=.5)S(x,y,y<-1.5?BD:B)}
  S(-13,-1,[230,226,210]);S(-12,-1,[230,226,210]);S(-13,0,[200,196,184]);S(-12,0,[16,14,18]);
  const flip=faceFlip(h);rasterRot(h.x,h.y,h.ang||0,flip,gw,gh,ox,oy,RG);
  const[ex,ey]=L2W(h,-12,0,flip);eP(ex,ey,wk?[200,70,60]:[180,220,255],wk?.3:.35);
  if(!wk)L(h.x,h.y,34,[200,170,160],.18)}

/* シーラカンス：青い体に白い斑、肉厚のひれ、三つに分かれた尾 */
function drawCoel(h,mode){const gw=96,gh=56,ox=50,oy=28;RG.fill(null,0,gw*gh);const S=(x,y,c)=>{x=Math.round(x)+ox;y=Math.round(y)+oy;if(x>=0&&y>=0&&x<gw&&y<gh)RG[y*gw+x]=c};
  const wk=mode==='frail',tt=t+h.ph,sp=Math.min(1.5,Math.hypot(h.vx,h.vy)),bash=h.bashT>0;
  /* 色：背は深い藍、脇は鋼の青、腹は淡い青灰。白い斑点がまばらに散る（実物の特徴） */
  const C=wk?{bk:[92,68,78],md:[122,96,106],bl:[168,148,154],sp:[216,198,198],fn:[104,80,90],fl:[142,118,124],ry:[182,162,164],dk:[60,44,52]}
            :{bk:[12,16,22],md:[26,32,42],bl:[50,58,68],sp:[178,188,192],fn:[18,38,44],fl:[40,110,112],ry:[96,184,176],dk:[6,8,12]};
  const sw=tt*(wk?1:2.3+sp*2.2),wav=x=>Math.sin(x*.15-sw)*Math.max(0,Math.min(1,(8-x)/32))*(wk?.4:1.5);
  /* 体の厚み：頭は丸く、胴は高く、尾柄で急にしぼむ */
  const th=x=>x>13?7.2*Math.sqrt(Math.max(0,1-((x-13)/10)**2)):x>-9?7.4-Math.max(0,(x-4)/9)**2*.2-Math.max(0,(-x-2)/7)**2*.8:x>-17?2.3+(7.4-.9-2.3)*Math.pow((x+17)/8,1.6):2.3;
  const ln=(x0,y0,a,l,c)=>{for(let i=0;i<=l;i+=.5)S(x0+Math.cos(a)*i,y0+Math.sin(a)*i,c)};
  /* ひれ：肉の柄のあと、扇のように筋（すじ）が広がる。筋のあいだは半透明に見えるよう市松に */
  const fan=(bx,by,a,st,rl,spr,n,cs,cf,cr)=>{let x=bx,y=by;for(let i=0;i<st;i+=.5){const wd=Math.max(.6,1.5-i*.12);x=bx+Math.cos(a)*i;y=by+Math.sin(a)*i;for(let k=-wd;k<=wd;k+=.5)S(x-Math.sin(a)*k,y+Math.cos(a)*k,i<st*.5?cs:cf)}
    for(let r=-n;r<=n;r++){const aa=a+r/n*spr/2,l=rl*(1-Math.abs(r)/n*.28);for(let i=1.5;i<=l;i+=.5){const px=x+Math.cos(aa)*i,py=y+Math.sin(aa)*i;S(px,py,(r+n)%2?cf:cr);if(r<n&&i>2&&i<l-.5&&(Math.round(px)+Math.round(py)&1)===0){const a2=a+(r+.5)/n*spr/2;S(x+Math.cos(a2)*i,y+Math.sin(a2)*i,cf)}}}};
  const fl=Math.sin(tt*(wk?1:3.2))*.35,tw=Math.sin(sw)*.25;
  /* ── 奥側のひれ（体の後ろ） ── */
  fan(6,3.5,2.65-fl*.6,4,4.5,.9,3,C.dk,C.fn,C.fn);
  const y18=wav(-18);
  fan(-17,y18,Math.PI+.78+tw,2,8.5,.9,4,C.fn,C.fl,C.ry);           /* 尾（下の葉） */
  fan(-17,y18,Math.PI-.78+tw,2,8.5,.9,4,C.fn,C.fl,C.ry);           /* 尾（上の葉） */
  for(let i=0;i<10;i++){const x=-18-i,y=wav(x)+tw*(i*.5);S(x,y,i<7?C.fl:C.ry);if(i>1&&i<8){S(x,y-1,C.fn);S(x,y+1,C.fn)}}   /* 尾の中央の房 */
  /* 第一背びれ（硬い棘が並ぶ三角） */
  for(let i=0;i<7;i++){const bx=5-i*1.6,by=-th(bx)+wav(bx)+.5,a=-1.95+i*.05,l=7.5-i*.55;ln(bx,by,a,l,C.ry);for(let k=1;k<l-1;k+=1)if(i<6)S(bx+Math.cos(a)*k-.8,by+Math.sin(a)*k,C.fn)}
  /* ── 体 ── */
  for(let x=-18;x<=23;x++){const T=th(x),c=wav(x);for(let y=-T*.96;y<=T*1.04;y+=.5){
    let col=y<-T*.38?C.bk:y>T*.42?C.bl:C.md;if(y<-T*.8)col=mix(C.bk,C.md,.3);
    if(y>T*.8)col=mix(C.bl,C.sp,.35);
    const cu=h2(((x+40)/3)|0,((y+20)/2.6)|0),u=h2(x*3+11,(y*2)|0);if(x<10&&x>-14&&cu>.78&&Math.abs(y)<T-1.2)col=(x+(Math.round(y)))&1?C.sp:mix(C.sp,col,.45);else if(u>.95&&Math.abs(y)<T-1.2)col=C.sp;
    if(((x+(Math.round(y)&1)*2)&3)===0&&Math.abs(y)<T-1)col=mix(col,C.sp,.1);
    if(x>=10&&x<=11&&Math.abs(y)<T-.6)col=x===10?mix(col,C.dk,.55):mix(col,C.sp,.28);          /* えら蓋のふち */
    S(x,y+c,col)}}
  /* 頭：口・歯・目 */
  const mo=Math.max(.15,Math.min(1,h.mouth||.3));for(let x=12;x<=22;x++){const my=2.2+(x-12)*.06+wav(x);S(x,my,C.dk);if(x>17)S(x,my+mo*(x-17)*.5,C.dk)}
  S(21,1.4+wav(21),C.sp);S(20,3.4+wav(20)+mo*1.5,C.sp);
  for(const[ex,ey]of[[16,-3],[17,-3],[16,-2],[17,-2]])S(ex,ey+wav(ex),wk?[236,214,206]:[88,196,150]);S(17,-2+wav(17),wk?[120,30,28]:[6,8,10]);
  /* ── 手前側の肉質ひれ（胸びれ・腹びれ・第二背びれ・しりびれ） ── */
  fan(8,4.6+wav(8),2.2+fl,6,6.5,1.05,4,C.fn,C.fl,C.ry);
  fan(-3,6.2+wav(-3),2.45-fl,5,5,.95,3,C.fn,C.fl,C.ry);
  fan(-9,-5.4+wav(-9),-2.35+fl*.7,4.5,5.5,.9,3,C.fn,C.fl,C.ry);
  fan(-10,5.2+wav(-10),2.35+fl*.7,4,5,.9,3,C.fn,C.fl,C.ry);
  const flip=faceFlip(h);rasterRot(h.x,h.y,h.ang||0,flip,gw,gh,ox,oy,RG);
  const[ex,ey]=L2W(h,16.5,-2,flip);eP(ex,ey,wk?[230,70,60]:[190,225,255],bash&&mode==='player'?0:.4);
  if(bash&&mode==='player'){/* 突進：泡のようなドットは後ろへ流して速さを出す。頭は壊せる岩と同じ橙黄色に光る */
    const bk=clamp(h.bashT/.5,0,1);for(let k=0;k<9;k++){const[px,py]=L2W(h,-12-k*4.5-R()*3,(R()-.5)*(5+k*.6),flip);eP(px,py,[210,230,255],(.9-k*.07)*(.55+.45*bk));if(k<5)eP(px+1,py,[170,200,245],(.5-k*.08)*bk)}
    for(let k=0;k<3;k++){const[px,py]=L2W(h,-6-k*9,(k-1)*3.2,flip);eP(px,py,[190,215,255],.35*bk)}
    {/* 目だけが、壊せる岩の割れ目と同じ橙黄色に光る */const[ex2,ey2]=L2W(h,16.5,-2,flip),ev=.7+.3*bk;eP(ex2,ey2,[255,200,80],1*ev);eP(ex2+1,ey2,[255,176,64],.6*ev);eP(ex2,ey2+1,[255,176,64],.5*ev);eP(ex2-1,ey2,[255,176,64],.4*ev);L(ex2,ey2,16,[255,180,70],.3*ev)}}
  if(!wk)L(h.x,h.y,40,[160,190,230],.2)}
/* 小魚 */
function drawMinnow(h,mode){const wk=mode==='frail',d=Math.cos(h.ang||0)>=0?1:-1,x=Math.round(h.x),y=Math.round(h.y),B=wk?[170,120,116]:[190,202,212],T=wk?[120,80,80]:[120,136,150];
  for(let i=-2;i<=2;i++)aP(x+i*d,y,B);for(let i=-1;i<=1;i++){aP(x+i*d,y-1,T);aP(x+i*d,y+1,B)}aP(x-3*d,y-1,T);aP(x-3*d,y+1,T);aP(x+2*d,y,[30,30,40])}

/* クジラ（ザトウクジラ）：長い胸びれ、腹のうね、尾びれの上下 */
/* ザトウクジラ（調べた特徴：頭が体長の約3割／胸びれが体長の約1/3で前縁にこぶ・裏は白／背びれは小さく後ろ2/3／尾びれの後縁はギザギザ／
   あごと頭にこぶ状の突起／のどに縦のしわ／尾は上下にうねって泳ぐ／胸びれも羽ばたくように動く） */
function drawWhale(h,mode){const gw=280,gh=160,ox=172,oy=80;if(!h.G)h.G=new Array(gw*gh);const G=h.G;G.fill(null);const S=(x,y,c)=>{x=Math.round(x)+ox;y=Math.round(y)+oy;if(x>=0&&y>=0&&x<gw&&y<gh)G[y*gw+x]=c};
  const wk=mode==='frail',tt=t+h.ph,sw=wk?.55:1.25,amp=wk?2.6:7,mx=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
  const tn=wk?[96,74,78]:[0,0,0],tk=wk?.35:0,P=c=>wk?mx(c,[150,128,126],.45):c;
  const DK=P([32,41,58]),MD=P([46,58,80]),HI=P([76,94,122]),RM=P([102,120,146]),BL=P([68,82,104]),BW=P([108,122,144]),LP=P([26,32,46]),OL=P([22,28,40]),WH=P([134,148,166]),BR=P([122,116,104]);
  /* 体の太さ（上・下の半分）：頭は平らで大きく、胴はずんぐり、尾はしぼる */
  const prof0=x=>{if(x>=43){const t2=(x-43)/54,f=t2>.86?Math.sqrt(Math.max(0,1-((t2-.86)/.14)**2)):1;return[(12-5*Math.pow(t2,1.3))*f,(15-11*Math.pow(t2,1.5)+(t2<.3?1.5:0))*f]}
    if(x>=-30){const u=(x+30)/73;return[9+3*Math.pow(u,.7)+1.6*Math.sin(Math.PI*u),8+7*Math.pow(u,.8)+2.4*Math.sin(Math.PI*u)]}
    const s2=Math.min(1,(-30-x)/62);return[Math.max(2.1,9*(1-Math.pow(s2,1.15))),Math.max(2.1,8*(1-Math.pow(s2,1.2)))]};
  const prof=x=>{const q=prof0(x),k=x>=-30?1.45:1.25;return[q[0]*k,q[1]*k]};
  /* 尾のうねり：上下に波が伝わる（尾びれほど大きく動く） */
  const wv=x=>{const k=Math.min(1,Math.max(0,(14-x)/95)),hd=x>14?Math.min(1,(x-14)/80):0;return Math.sin(x*.046-tt*sw*2.4)*amp*Math.pow(k,1.6)+Math.sin(tt*.6)*amp*.12*k-Math.sin(tt*sw*2.4-.5)*amp*.1*hd*hd};
  const slope=x=>(wv(x-1.5)-wv(x+1.5))/3;
  /* 奥の胸びれ（暗く、少しずらして）→ 体 → 手前の胸びれ */
  const flipper=(bx,by,dark,ph2)=>{const L=50,a=.62+Math.sin(tt*.9+ph2)*.26+Math.sin(tt*1.9+ph2*2)*.05+(wk?.1:0),ca=Math.cos(a),sa=Math.sin(a);
    for(let i=0;i<=L;i+=.6){const q=i/L,w=1.6+4.6*Math.sin(Math.PI*Math.pow(q,.55))*(1-q*.55),lx=bx-i*ca+Math.sin(tt*.9+ph2-i*.05)*q*2.2,ly=by+i*sa;
      const scal=(Math.sin(i*.62)>.5?1.4:0)*(q>.08&&q<.9?1:0);
      for(let j=-w*.8;j<=w+scal;j+=.5){const px=lx+sa*j,py=ly+ca*j;let c;
        if(j>w-1.1+scal*.5)c=dark?BL:BW;                /* 前縁：こぶのあるふち（白っぽい） */
        else if(j<-w*.8+1)c=OL;                         /* 後縁の暗いふち */
        else c=j>0?(dark?mx(MD,BL,.4):mx(BL,BW,.35+q*.3)):(dark?DK:MD);
        if(q>.88)c=dark?BL:BW;S(px,py,c)}}};
  flipper(36,13,true,1.1);
  /* 体：背（暗い）から腹（やや明るい）へ、なめらかに変わる。ちらつかない細かなディザで肌の質感を出す */
  const STOPS=[[0,P([58,74,100])],[.1,P([46,58,80])],[.45,P([44,56,78])],[.7,P([62,76,98])],[1,P([100,114,136])]];
  const BAY=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
  const grad=v=>{let i=0;while(i<STOPS.length-2&&v>STOPS[i+1][0])i++;const A=STOPS[i],B=STOPS[i+1],f=Math.min(1,Math.max(0,(v-A[0])/(B[0]-A[0])));return mx(A[1],B[1],f*f*(3-2*f))};
  for(let x=-96;x<=97;x++){const[T1,T2]=prof(x),c=wv(x),head=x>=43,tail=x<-30;
    for(let y=-T1;y<=T2;y+=.5){const v=(y+T1)/(T1+T2),yi=Math.round(y*2);let col=grad(v);
      const dz=(BAY[yi&3][x&3]/16-.5)*9,sk=(n2(x*.07+h.ph,y*.16)-.5)*16;                    /* ディザ＋まだらの肌 */
      col=[col[0]+dz+sk*.6,col[1]+dz+sk*.8,col[2]+dz+sk];
      if(v<.1){const g=(1-v/.1)*14;col=[col[0]+g*.7,col[1]+g*.9,col[2]+g]}               /* 背の上のやわらかな照り */
      if(v>.58&&x>-6&&x<92&&Math.abs(((v-.58)*(T1+T2)*.5)%3.4-1.7)<.4)col=[col[0]-9,col[1]-9,col[2]-8];  /* のどの縦のしわ（控えめ） */
      if(x>16&&x<54&&v>.4&&v<.72)col=[col[0]*.9,col[1]*.9,col[2]*.92];                        /* 胸びれの下の影 */
      if(n2(x*.03+2,y*.5)>.8&&((x+yi*3)&7)<2)col=[col[0]+10,col[1]+11,col[2]+12];             /* 古い傷あと */
      if(head){if(v>.62&&x>58)col=(h2(x,Math.round(y))>.74)?WH:mx(col,DK,.35);                 /* 下あご：暗い唇に淡い斑 */
        if(v<.16&&x>47&&x<95&&((x*3)%11)<2)col=mx(col,RM,.55)}                                  /* 頭のこぶ（上） */
      if(h2(x+7,Math.round(y*2))>.988&&v<.55)col=BR;                                            /* フジツボ */
      S(x,y+c,[Math.max(0,col[0])|0,Math.max(0,col[1])|0,Math.max(0,col[2])|0])}}
  /* 口：先から後ろへ長く、すこし持ち上がって、奥で下がる */
  for(let x=58;x<=96;x++){const my=1.6-(96-x)*.03+(x<64?(64-x)*.45:0)+wv(x),dk=x<66?1:0;S(x,my,LP);if(x%2===0)S(x,my+1,P([70,80,100]))}
  S(58,2.8,LP);S(57,3.6,LP);
  for(let k=0;k<9;k++)S(96-k*5.5,6.5+k*.15+(k%2),WH);   /* 下あごのこぶ：白い点 */
  /* 目：口の奥の上にある小さな目 */
  S(58,-1,OL);S(59,-1,OL);S(58,0,OL);S(57,-2,mx(DK,OL,.5));S(60,-2,HI);S(59,-2,P([60,70,90]));
  /* 噴気孔 */S(40,-prof(40)[0]-.4,LP);S(41,-prof(41)[0]-.4,LP);
  /* 背びれ：小さなこぶの上にちょこんと */
  {const bx=-27,bt=-prof(bx)[0];for(let i=0;i<10;i++){const w=Math.max(0,3.2-i*.3);for(let j=-1;j<w;j+=.5)S(bx-i*.55-j,bt-i*.95+wv(bx-j)+i*i*.04,i>7?HI:MD)}}
  /* 尾のつけ根の隆起（背側のキール） */
  for(let x=-84;x<-48;x+=2)S(x,-prof(x)[0]-.5+wv(x),mx(MD,HI,.4));
  /* 尾びれ：後ろへ反った二枚。後縁はギザギザ、真ん中に切れ込み、腹側は白黒の模様 */
  {const bx=-94,c0=wv(bx),sl=slope(bx),nx=-sl,ny=1,nl=Math.hypot(nx,ny),ux=nx/nl,uy=ny/nl,flex=Math.sin(tt*sw*2.4-1.2)*(wk?1:3);
    const FK=1;for(let k=-1;k<=1.001;k+=.01){const ak=Math.abs(k),lead=(ak*11+ak*ak*4)*FK,chord=((ak<.09?4:15-ak*7)+Math.sin(k*46)*1.3*(ak>.15?1:0))*(ak<.09?1.2:FK),sd=k<0?-1:1;
      for(let d=0;d<=chord;d+=.5){const xx=bx-lead-d,yy=c0+sd*ak*27*FK*uy+(-lead*sl)+flex*ak*ak*.9*FK-d*.15*sl;
        let col=d<1.2?HI:(d>chord-1.4?OL:MD);if(k>0&&ak>.12&&d>1.5&&d<chord-1.6){const nz=n2(k*5+3,d*.3+h.ph);col=nz>.55?mx(MD,BW,.55):nz>.42?mx(MD,BL,.6):MD}
        S(xx,yy,col)}}}
  /* 手前の胸びれ */
  flipper(40,15,false,0);
  const flip=faceFlip(h);rasterRot(h.x,h.y,h.ang||0,flip,gw,gh,ox,oy,G);
  if(wk){const[x2,y2]=L2W(h,59,-1,flip);eP(x2,y2,[220,60,50],.5+.3*Math.sin(t*1.2));L(h.x,h.y,120,[220,60,50],.25+.12*Math.sin(t*1.2))}
  else{L(h.x,h.y,90,SOULC,.14);
    /* 憑依後：体じゅうのドットが星空のようにまたたく */
    if(!h._st){h._st=[];for(let x=-92;x<=94;x++)for(let k=0;k<2;k++){const r=h2(x*1.7+k*9.1,k+3.3);if(r>.80)continue;h._st.push({x,v:.08+.84*h2(x+k*13.7,5.5+k),ph:h2(x,k+8.8)*6.28,sp:.8+h2(x+2,k+1.1)*2.2,big:h2(x+5,k+2.2)>.9,c:h2(x+9,k+4.4)})}}
    const SC=[[190,225,255],[255,236,190],[170,240,235],[225,205,255]];
    for(const q of h._st){const[T1,T2]=prof(q.x),y=-T1+q.v*(T1+T2)+wv(q.x),tw=Math.pow(Math.max(0,Math.sin(t*q.sp+q.ph)),2.5),a=.12+.75*tw;
      const col=SC[q.c<.55?0:q.c<.75?1:q.c<.9?2:3],[wx,wy]=L2W(h,q.x,y,flip);eP(wx,wy,col,a);
      if(q.big&&tw>.5){eP(wx+1,wy,col,a*.5);eP(wx-1,wy,col,a*.5);eP(wx,wy+1,col,a*.5);eP(wx,wy-1,col,a*.5)}}}}

/* 種類ごとの描き分け */
function drawCreature(c,mode){const k=c.kind||'angler';if(k==='angler')drawAngler(c,mode==='player'?'player':mode);else if(k==='lancet')drawLancet(c,mode);else if(k==='ejelly')drawEjelly(c,mode);else if(k==='squid')drawSquid(c,mode);else if(k==='minnow')drawMinnow(c,mode);else if(k==='coel')drawCoel(c,mode);else if(k==='whale')drawWhale(c,mode)}
/* 宿主ごとの毎フレームの動き */
function hostAnim(h,dt){const k=h.kind;if(k==='angler'){if(Math.abs(h.vx)>.04&&(Math.abs(h.vx)>Math.abs(h.vy)*.7||Math.abs(h.vx)>.3))h.dir=h.vx>0?1:-1;h.tilt+=(clamp(h.vy*.45,-.4,.4)*h.dir-h.tilt)*.08;h.mouth+=(.15+.08*Math.sin(t*1.4)+abil*.3-h.mouth)*.1}
  else if(k==='ejelly'){h.ph2=(h.ph2||0)+dt*(1.6+Math.hypot(h.vx,h.vy)*3);h.pulse=Math.pow(Math.max(0,Math.sin(h.ph2)),2);h.zap=Math.max(0,(h.zap||0)-dt*1.5)}
  else{steerAng(h,k==='lancet'?.12:k==='minnow'?.15:.07);if(h.dashT)h.dashT=Math.max(0,h.dashT-dt);if(h.bashT)h.bashT=Math.max(0,h.bashT-dt)}}
/* 向きの反転にヒステリシス：真上・真下へ泳ぐときに、わずかな横ぶれで左右が何度も入れ替わらないようにする */
function faceFlip(h){const c=Math.cos(h.ang||0);if(h._fl===undefined)h._fl=c<0;if(c<-.38)h._fl=true;else if(c>.38)h._fl=false;return h._fl}
