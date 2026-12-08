/* ---------- 12/3の変更：左下のアンコウ削除・祭壇の光るフチ ---------- */
/* 神殿の左下の部屋：デンキクラゲと一緒にいたチョウチンアンコウは出さない */
{for(let i=G.pods.length-1;i>=0;i--)if(G.pods[i].kind==='angler'&&Math.abs(G.pods[i].x-196)<20&&Math.abs(G.pods[i].y-4548)<20)G.pods.splice(i,1);
  for(let i=frails.length-1;i>=0;i--)if(frails[i].kind==='angler'&&Math.abs(frails[i].x-196)<30&&Math.abs(frails[i].y-4540)<30)frails.splice(i,1)}
/* 祭壇（石を置く台）にも、はっきりしたフチの光 */
{const _dA=drawAltar;drawAltar=function(s){if(!vis(s.x,s.y,60))return;const _k=olNear(s.x,s.y,130);if(_k<=0){_dA(s);return}olBegin();try{_dA(s)}finally{olEnd(s.filled?[120,255,225]:[140,255,230],((s.filled?.9:1.5)+.4*Math.sin(t*2.2))*_k)}}}

/* ---------- 鯨骨の庭にいたダイオウイカ（死体・野生）はいなくする ---------- */
for(let i=frails.length-1;i>=0;i--)if(frails[i].kind==='gsquid')frails.splice(i,1);
for(let i=beasts.length-1;i>=0;i--)if(beasts[i].kind==='gsquid')beasts.splice(i,1);

/* ---------- ダイオウイカの巣（神殿の入り口の部屋の上） ----------
   入口：小魚だけが通れる細い穴（入り口の部屋の左上の天井）
   中：野生のダイオウイカ（小魚以外で近づくと襲ってくる）と、瀕死のデンキクラゲ・ミズウオ・チョウチンアンコウ
   戦い方：アンコウのフラッシュで目を回す（10秒） → ミズウオの突進・デンキクラゲの電気で倒す → 瀕死になったイカに乗り移れる
   出口：太い通路が大岩でふさがれていて、イカの力（つかむ）で岩をどかして出る */
const DEN={x:860,y:4090};
{const sq=beast('gsquid',860,4085,{R:150});sq.den=true;sq.ang=0;sq.dir=1;
  for(const[k,x,y,a]of[['ejelly',830,4135,0],['lancet',772,4075,Math.PI],['angler',935,4122,0]]){frailAt(k,x,y,a);const c=frails[frails.length-1];c.key=true;c.den=true}
  const bo=OBJ({kind:'boulder',x:801,y:4186,r:20});bo.den=true;bo.pillar=true;bo.ax=801;bo.ay=4186;blocks.splice(blocks.indexOf(bo.b),1);bo.b={x:bo.x,y:bo.y,x0:757,y0:4171,x1:845,y1:4201,ox:0,oy:0,on:true,pil:true};blocks.push(bo.b)}
/* チョウチンアンコウのフラッシュ：近くのダイオウイカが10秒、目を回して横向きのまま動けなくなる */
{const _oL=onLight;onLight=function(x,y){_oL.apply(this,arguments);let dz=false;for(const b of beasts)if(b.kind==='gsquid'&&Math.hypot(b.x-x,b.y-y)<150){if(!(b.dizzy>0))dz=true;b.dizzy=10;b.st='roam';b.grabT=undefined;b.t=0}
  if(dz){tone(330,.5,.06,'triangle',110);tone(220,.9,.05,'sine',90)}}}
function dizzyEyes(h){const sc=2.2,va=h.ang||0,c=Math.cos(va),s=Math.sin(va),flip=c<0,lx=-12.8*sc,ly=(flip?1:-1)*.8*sc*(flip?-1:1)*-1,ex=h.x+lx*c-(flip?-1:1)*(-.8*sc)*s,ey=h.y+lx*s+(flip?-1:1)*(-.8*sc)*c;
  for(let a=0;a<12.57;a+=.3){const r=.35*a+.4,rot=a+t*7;const px=ex+Math.cos(rot)*r,py=ey+Math.sin(rot)*r;aP(px,py,[10,10,22]);eP(px,py,[255,230,120],.5)}
  for(let k=0;k<3;k++){const an=t*3+k*2.094,px=ex+Math.cos(an)*11,py=ey-9+Math.sin(an)*3.5;eP(px,py,[255,235,120],.9);eP(px+1,py,[255,235,120],.5);eP(px-1,py,[255,235,120],.5);eP(px,py-1,[255,235,120],.5);eP(px,py+1,[255,235,120],.5)}
  L(ex,ey,18,[255,230,120],.25)}
/* 巣の入口を教える光と、巣の中のほのかな灯り */
const dnTop=x=>4090-80*Math.sqrt(Math.max(0,1-Math.pow((x-860)/165,2)));
function denDraw(){if(!vis(DEN.x,DEN.y,230))return;const pul=.5+.5*Math.sin(t*1.8);
  /* 入口（細い穴）の目印：下から上へのぼる光の粒 */
  L(900,4212,22+pul*7,[160,130,255],.2+.1*pul);
  for(let i=0;i<6;i++){const ph=(t*.45+i/6)%1,y=4220-ph*60;eP(900+Math.sin(t*2+i*2)*2,y,[190,170,255],.7*(1-ph));eP(900+Math.sin(t*2+i*2)*2,y+1,[190,170,255],.3*(1-ph))}
  /* 幻想的な空気：紫とみどりのゆらめく光 */
  for(const[x,y,c,r]of[[760,4085,[120,90,230],95],[860,4045,[70,200,210],105],[960,4090,[200,90,220],95],[820,4125,[90,220,170],75],[920,4055,[130,120,255],80],[1000,4110,[100,200,255],70]])L(x+Math.sin(t*.5+x)*6,y+Math.cos(t*.4+y)*4,r,c,(.055+.03*Math.sin(t*1.3+x*.1))*.35);
  /* 天井から垂れる光る糸 */
  for(let i=0;i<22;i++){const x=712+i*14.5+(i%3)*3,top=dnTop(x)+4+Math.abs(Math.sin(i*1.7))*6,ln=18+((i*37)%26);for(let k=0;k<ln;k+=2){const sw=Math.sin(t*1.2+i+k*.12)*(1+k*.06);eP(x+sw,top+k,[190,170,255],.35*(1-k/ln)+.1)}eP(x+Math.sin(t*1.2+i+ln*.12)*(1+ln*.06),top+ln,[255,240,255],.9)}
  /* 壁に咲く光る結晶 */
  [-2.9,-2.45,-2.0,-1.55,-1.1,-.65,-.25,.55,1.2,2.55,3.0].forEach((an,i)=>{const x=860+160*Math.cos(an),y=4090+76*Math.sin(an),c=[[150,120,255],[100,230,220],[230,120,230]][i%3];
    L(x,y,24+pul*5,c,.12);for(let k=0;k<10;k++){const w=k<7?2:1;for(let j=-w;j<=w;j++)eP(x+j,y-k,c,.9-k*.05);eP(x+3,y-k*.6+2,c,.5)}eP(x,y-10,[255,255,255],1);L(x,y-5,10,[255,255,255],.25)});
  /* ふわふわ浮かぶ胞子 */
  for(let i=0;i<40;i++){const ph=(t*.08+i*.137)%1,x=710+((i*53)%300)+Math.sin(t*.7+i*1.9)*9,y=4165-ph*140;eP(x,y,i%3?[170,150,255]:[130,240,225],.65*Math.sin(ph*3.14))}
  /* 安置：イカが入れない小さな部屋はやわらかい金色の光 */
  L(1072,4095,36+pul*5,[255,220,140],.22+.08*pul);for(let i=0;i<5;i++){const ph=(t*.3+i/5)%1;eP(1062+i*4+Math.sin(t+i)*2,4105-ph*18,[255,235,170],.7*(1-ph))}}
/* 倒れた石柱（人工物）：横たわって下への穴をふさいでいる */
function drawPillar(o){const tl=-.07,ca=Math.cos(tl),sa=Math.sin(tl),K=1.5,hs=(a,b)=>{const q=Math.sin(a*12.9898+b*78.233)*43758.5453;return q-Math.floor(q)};
  for(let U=-47;U<=47;U++)for(let V=-17;V<=17;V++){const u=U/K,v=V/K,cap=u<-23,hv=cap?11:9;if(Math.abs(v)>hv)continue;const vi=Math.round(v);if(u>24&&Math.abs(v)>hv-((hs(vi,3)*7)|0))continue;if(u>27+((hs(vi,9)*4)|0))continue;
    const sv=v/hv,sh=.55+.45*Math.cos((sv+.38)*1.5),fl=(!cap&&(((Math.round(v)+12)%5)===0))?.72:1,band=(u>-23&&u<-20)?.7:1,cr=((Math.round(u)+vi*2)%17===0&&u>-6&&u<20)?.55:1;
    let r=152*sh*fl*band*cr,g=160*sh*fl*band*cr,b=180*sh*fl*band*cr;if(v<-hv+3&&hs(Math.round(u),vi)<.35){r=64;g=108;b=78}
    aP(o.x+U*ca-V*sa,o.y+U*sa+V*ca,[r,g,b])}
  for(let k=0;k<5;k++){const U=-34+k*14,pu=.4+.5*Math.pow(Math.max(0,Math.sin(t*1.1+k)),2);eP(o.x+U*ca+1,o.y+U*sa+1,[150,200,255],.35*pu)}}
{const _db=drawBoulder;drawBoulder=function(o){if(o.pillar){drawPillar(o);return}_db(o)}}
/* ピヨピヨ：目を回している間のひよこのような音 */
function pyo(v){tone(1500,.09,v,'sine',2100);setTimeout(()=>tone(1750,.09,v*.9,'sine',2500),130);setTimeout(()=>tone(1500,.07,v*.7,'sine',1900),300)}
{const _upP=update;update=function(dt){_upP.apply(this,arguments);const P=host||soul;
  for(const b of beasts)if(b.kind==='gsquid'&&b.dizzy>0){b.pyoT=(b.pyoT||0)-dt;if(b.pyoT<=0){b.pyoT=.75;const d=Math.hypot(P.x-b.x,P.y-b.y);if(d<420&&state==='play')pyo(.06*Math.max(.15,1-d/420))}}
  /* カンッ：石柱に突進したときの、はじかれる音 */
  if(host&&(host.bashT>0||host.dashT>0)){const pl=G.objs.find(o=>o.pillar&&!o.held);if(pl&&!(host.clankT>0)){const a=host.ang||0,hx=host.x+Math.cos(a)*16,hy=host.y+Math.sin(a)*16;
    if(hx>pl.b.x0+pl.b.ox-8&&hx<pl.b.x1+pl.b.ox+8&&hy>pl.b.y0+pl.b.oy-8&&hy<pl.b.y1+pl.b.oy+8){host.clankT=.5;host.vx*=-.5;host.vy*=-.5;shake=Math.max(shake,4);tone(2400,.16,.13,'square',1500);tone(3600,.09,.06,'triangle',2400);tone(170,.14,.12,'sine',80);setTimeout(()=>tone(2000,.1,.05,'square',1300),70);
      for(let k=0;k<10;k++){const an=R()*6.283,v=.4+R()*1.6;dust.push({x:hx,y:hy,vx:Math.cos(an)*v,vy:Math.sin(an)*v,l:.5+R()*.5})}}}}
  if(host&&host.clankT>0)host.clankT-=dt}}
{const _rd=realmDraw;realmDraw=function(){_rd.apply(this,arguments);denDraw()}}

/* ---------- タカアシガニ：瀕死にすると乗り移れる（泳げず横歩きだけ・ハサミを振り回す） ---------- */
HD.scrab={hp:5,ac:.13,dm:.9,bx:13,by:11,ab:'claw',cd:.8};HPMAX.scrab=5;FR.scrab=16;
for(let i=0;i<SCRABS.length;i++){const c=SCRABS[i],b=beast('scrab',c.x,c.fy-12*c.s,{R:60,hp:2,s:c.s,fy:c.fy,wv:c.vx,ph:c.ph});b.vx=b.wv;b.dir=b.wv>=0?1:-1;SCRABS[i]=b}
function scrabStep(b,dt,P){const s=b.s||1;b.ph+=dt*(1.3+Math.abs(b.wv)*6);
  if(b.st==='flee'){if(b.t>2.4){b.st='roam';b.t=0;b.wv=(b.wv<0?-1:1)*.1*s}else b.wv=((P?Math.sign(b.x-P.x):1)||1)*.6*s}else if(R()<.002)b.wv=-b.wv;
  b.vx=b.wv;const sg=Math.sign(b.wv)||1,nx=b.x+b.wv,f=floorNear(nx,b.fy);
  if(f===null||Math.abs(f-b.fy)>6||solidM(nx+sg*14,f-10))b.wv=-b.wv;else{b.x=nx;b.fy+=(f-b.fy)*.2}
  b.y=b.fy-12*s;b.dir=b.wv>=0?1:-1}
function drawScrabBody(x,fy,s,d,ph,wk,k,seed){
  const bx=x,by=fy-12*s,LG=wk?[128,68,58]:[206,92,56],LD=wk?[88,46,42]:[150,58,38],LJ=wk?[176,150,140]:[246,236,220],BD=wk?[138,74,60]:[212,96,58],BDd=wk?[96,52,44]:[156,62,40],BL=wk?[168,104,88]:[236,140,98];
  for(let kk=0;kk<4;kk++)for(const sd of[-1,1]){const p=ph+kk*1.6+(sd>0?Math.PI:0),st=wk?0:Math.sin(p),lift=wk?0:Math.max(0,Math.cos(p))*3,span=(15+kk*3.5-(kk===3?3:0))*s,
      rx=bx+sd*(3+kk*.6)*s,ry=by+1+kk*.3,kx=rx+sd*span*.5,ky=by-(wk?5:(10-kk))*s,fx=rx+sd*span*1.05+st*3*s,fyy=fy-lift;
    line(rx,ry,kx,ky,(X,Y)=>aP(X,Y,LG));line(kx,ky,fx,fyy,(X,Y)=>aP(X,Y,LD));aP(kx,ky,LJ);aP(kx,ky+1,LJ);aP((kx+fx)/2,(ky+fyy)/2,LJ);aP(fx,fyy,[250,244,230])}
  for(const sd of[-1,1]){const sx=bx+sd*5*s,sy=by-1*s;let ex,ey,mx,my;
    if(k>=0){const th=(sd>0?0:Math.PI)-sd*k*6.2832,Rc=30*s;ex=sx+Math.cos(th)*Rc;ey=sy+Math.sin(th)*Rc;mx=sx+Math.cos(th)*Rc*.5;my=sy+Math.sin(th)*Rc*.5-2*s;
      for(let j=1;j<=7;j++){const t2=(sd>0?0:Math.PI)-sd*(k-j*.035)*6.2832;eP(sx+Math.cos(t2)*Rc,sy+Math.sin(t2)*Rc,[255,210,170],.7*(1-j/8))}}
    else if(wk){ex=bx+sd*(18*s);ey=by+3*s;mx=bx+sd*(10*s);my=by-3*s}
    else{const sw=Math.sin(ph*.5+sd)*1.2;ex=bx+sd*(30*s)+d*4;ey=by-9*s+sw;mx=bx+sd*(14*s)+d*2;my=by-12*s}
    line(sx,sy,mx,my,(X,Y)=>{aP(X,Y,BD);aP(X,Y+1,BDd)});line(mx,my,ex,ey,(X,Y)=>{aP(X,Y,BD);aP(X,Y+1,BDd)});aP(mx,my,LJ);aP((mx+ex)/2,(my+ey)/2,BL);
    line(ex,ey,ex+sd*5,ey+3,(X,Y)=>aP(X,Y,LJ));line(ex,ey,ex+sd*5,ey-1,(X,Y)=>aP(X,Y,BDd));aP(ex+sd*5,ey+3,[250,244,230])}
  for(let dy=-6;dy<=4;dy++){const w=(dy<-2?3.2+(dy+6)*.7:6.2-(dy-(-2))*.5)*s;for(let dx=-Math.ceil(w);dx<=Math.ceil(w);dx++){if(Math.abs(dx)>w)continue;const e=Math.abs(dx)/w,col=dy<-3?mix(BD,BL,.4):dy>2?BDd:e>.8?BDd:(h1(dx*7+dy*13+seed*99)>.9?LJ:BD);aP(bx+dx,by+dy*s*.8,col)}}
  for(const dx of[-5,-3,3,5])aP(bx+dx*s,by-1*s,LJ);for(const dx of[-6,-4,4,6])aP(bx+dx*s,by+1*s,BDd);
  aP(bx,by-6*s,LJ);aP(bx-2,by-7*s,BD);aP(bx+2,by-7*s,BD);aP(bx-2,by-8*s,[20,20,20]);aP(bx+2,by-8*s,[20,20,20])}
function drawScrabCreature(c,mode){const s=c.s||1,wk=mode==='frail'||mode==='down';let fy,d,ph;
  if(mode==='beast'){fy=c.fy;d=c.wv>=0?1:-1;ph=c.ph||0}else{fy=c.y+12*s;d=c.dir||1;ph=c.wph||c.ph||0}
  drawScrabBody(c.x,fy,s,d,ph,wk,c.clawT>0?1-c.clawT/.55:-1,c.s||1)}
{const _dcZ=drawCreature;drawCreature=function(c,m){if(c.kind==='scrab'){drawScrabCreature(c,m);return}_dcZ.apply(this,arguments);if(c.kind==='gsquid'&&c.dizzy>0&&m==='beast')dizzyEyes(c)}}
{const _hA=hostAnim;hostAnim=function(h,dt){if(h.kind!=='scrab')return _hA.apply(this,arguments);
  const air=!hostHit(h,h.x,h.y+1.5);if(air)h.vy+=.05;else if(h.vy>0)h.vy=0;h.wph=(h.wph||0)+Math.abs(h.vx)*.4;
  const ix=INP[0];if(Math.abs(ix)>.1)h.dir=ix>0?1:-1;
  if(!air&&Math.abs(ix)>.1){const sg=ix>0?1:-1;if(hostHit(h,h.x+sg*2,h.y)){for(let dy=1;dy<=6;dy++){if(!hostHit(h,h.x+sg*2,h.y-dy)){h.y-=dy;h.x+=sg*2;break}}}}
  if(h.clawT>0){h.clawT=Math.max(0,h.clawT-dt);const k=1-h.clawT/.55;if(k>.1&&k<.9)for(const sd of[-1,1]){const th=(sd>0?0:Math.PI)-sd*k*6.2832;if(hurtAt(h.x+sd*5+Math.cos(th)*30,h.y-1+Math.sin(th)*30,9,'claw')){shake=Math.max(shake,3)}}}
  h._st=(h._st||0)-dt;if(Math.abs(h.vx)>.5&&!air&&h._st<=0){h._st=.16;try{sfxOne('pa',.3,{cd:.1})}catch(e){}}
  h.ang=0}}
{const _uA=useAbility;useAbility=function(){if(host&&host.kind==='scrab'&&abilCd<=0&&state==='play'){abilCd=HD.scrab.cd;const a=$('abil');a.classList.add('hit');setTimeout(()=>a.classList.remove('hit'),150);host.clawT=.55;tone(180,.25,.1,'triangle',70);tone(90,.4,.08,'sine',50);return}return _uA.apply(this,arguments)}}
/* 毎フレーム：目を回したイカは動かない・瀕死のカニは地面に座る・瀕死のダイオウイカは死なない */
{const _u=update;update=function(dt){
  for(const b of beasts)if(b.kind==='gsquid'&&b.dizzy>0){b.cd=Math.max(b.cd,.6);b.grabT=undefined}
  for(const o of G.objs)if(o.den&&o.held)o.free=true;
  _u.apply(this,arguments);
  for(const o of G.objs)if(o.den&&!o.free&&!o.held){o.x=o.ax;o.y=o.ay;o.vx=o.vy=0;if(o.b){o.b.x=o.x;o.b.y=o.y;if(o.pillar){o.b.ox=o.x-o.ax;o.b.oy=o.y-o.ay}}}/* 巣の出口の石柱は、つかむまで動かない */
  for(const b of beasts)if(b.kind==='gsquid'&&b.dizzy>0){b.dizzy-=dt;b.vx*=.9;b.vy*=.9;const base=Math.cos(b.ang||0)<0?Math.PI:0;b.ang=base+Math.sin(t*1.7+b.ph)*.18;b.dir=base?-1:1}
  for(const c of frails){if(c.kind==='gsquid')c.key=true;
    if(c.kind==='scrab'){c.vx=0;c.vy=0;let fl=null;for(let k=-14;k<60;k++)if(solidM(c.x,c.y+k)){fl=c.y+k;break}if(fl!==null)c.y=fl-11;c.hx=c.x;c.hy=c.y}}
  for(let i=SCRABS.length-1;i>=0;i--)if(SCRABS[i].kind&&!beasts.includes(SCRABS[i]))SCRABS.splice(i,1)}}
