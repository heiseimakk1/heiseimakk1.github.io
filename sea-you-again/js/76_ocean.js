/* ---------- 大深海：深海の水面を越えると広がる、砂浜の底をもつ広い海 ----------
   ・左右に広く（x40〜960）、右へ行くほど海藻地帯（ゆらぎの森へつながる）
   ・水面を越えた直後：画面がゆっくり引いて海の底を見せ、また寄る
   ・中央をクジラの影がゆっくり泳ぐ／小魚の群れを、肉食魚（ラブカ）が追い回す／たまにこちらにも気づいて襲ってくる */
const OC={fl:{},ps:'',on:false,t:0,k:0,done:false,wh:{x:330,y:3350,d:1,ph:0,a:0},wsT:30,eatT:0,cleaned:false};
function ocInit(){for(let x=30;x<=1000;x+=2){let y=3200;while(y<3700&&solidM(x,y))y++;while(y<3700&&!solidM(x,y))y++;OC.fl[x]=y<3700?y:null}}
function ocFloor(x){const v=OC.fl[Math.round(x/2)*2];return v===undefined?null:v}
/* ふたの岩（x340〜452）が四角く突き出さないよう、なだらかな丘にする */
for(let x=270;x<=610;x++){const dx=x<340?340-x:x>452?x-452:0;if(!dx)continue;const top=3466+dx*(x>452?.6:.95)+Math.sin(x*.21)*2.5;let y=Math.round(top);
  if(M[y*WW+x]===1)continue;for(;y<3620&&M[y*WW+x]===0;y++)M[y*WW+x]=1}
for(let y=3573;y<=3587;y++)for(let x=1017;x<=1031;x++)if(Math.hypot(x-1024,y-3580)<6)M[y*WW+x]=1;
dtRegion(200,3380,1100,3640);
ocInit();
/* 床の位置（ほんのわずかなずれは補正）。崩れて床がなくなった所は null */
function ocFloorAt(x){const f=ocFloor(x);if(f===null)return null;let y=f;if(solidM(x,y-1))y--;else if(!solidM(x,y))y++;return(solidM(x,y)&&!solidM(x,y-1))?y:null}

/* ===== 砂浜（ドット絵らしく、色数をしぼって描く）：平らな所は砂がたまり、急な斜面は岩肌が出る ===== */
const SAND=[[230,212,168],[205,186,142],[176,156,118],[144,126,96],[110,98,78]],BY4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const OCD=[];/* 小石・貝・サンドダラー */
for(let i=0;i<120;i++){const x=70+R()*860,f=ocFloor(x);if(f===null)continue;OCD.push({x:x|0,k:R()<.5?0:R()<.65?1:2,s:1+(R()<.3?1:0),ph:R()*6})}
/* ふたの岩の割れ目（ここを壊して進むとわかるように） */
const CRK=[];for(const x of[368,396,426]){const pts=[[x,3468]];let cx2=x,cy2=3468;for(let i=0;i<7;i++){cx2+=(R()-.5)*9;cy2+=4+R()*3;pts.push([Math.round(cx2),Math.round(cy2)])}CRK.push(pts)}
function ocSandDraw(){
  if(cx+W<40||cx>940||cy>3720||cy+H<3200)return;
  const x0=Math.max(44,Math.floor(cx)-4),x1=Math.min(945,Math.ceil(cx+W)+4),FL={},fa=x=>{let v=FL[x];if(v===undefined)v=FL[x]=ocFloorAt(x);return v};
  for(let x=x0;x<=x1;x++){const f=fa(x);if(f===null||f<cy-12||f>cy+H+12)continue;
    const fl=fa(x-3),fr=fa(x+3),sl=(fl!==null&&fr!==null)?Math.abs(fr-fl)/6:0,steep=clamp((sl-.55)/.7,0,1);
    const T=Math.max(2,Math.round((8+2.2*Math.sin(x*.045)+1.6*Math.sin(x*.13+1))*(1-steep*.85))),lit=(fl!==null&&fr!==null&&fl-fr>1)?1:0;
    const rp=((Math.floor(x*.5+Math.sin(x*.05)*4+f*.15))%6+6)%6===0;
    for(let d=-1;d<T+3;d++){const y=f+d,g=h2(x,y)/4294967295;
      if(d<0){if(g>.93&&steep<.3)aP(x,y,SAND[1]);continue}
      if(steep>.55){/* 急な斜面：岩肌に、ところどころ砂がくっつく */
        if(d<3){aP(x,y,g>.55?[92,94,102]:g>.2?[70,72,82]:SAND[3])}continue}
      if(d>T-3&&BY4[(x&3)+((y&3)*4)]/16>=(T-d+.5)/3)continue;
      let i=d===0?0:d<=1?1:d<=3?2:d<=6?3:4;if(g>.84)i--;else if(g<.1)i++;if(rp&&d<=1)i+=(d===0?-1:1);if(lit&&d<=1)i--;
      aP(x,y,SAND[clamp(i,0,4)])}
    if(steep<.4&&h2(x,3)/4294967295>.985)eP(x,f,[255,246,210],.06)}
  /* 小石・貝・サンドダラー */
  for(const o of OCD){if(o.x<cx-6||o.x>cx+W+6)continue;const f=fa(o.x);if(f===null||f<cy-8||f>cy+H+8)continue;
    if(o.k===0){aP(o.x,f-1,[132,126,120]);aP(o.x+1,f-1,[112,108,104]);aP(o.x,f,[60,56,52]);aP(o.x+1,f,[60,56,52]);if(o.s>1){aP(o.x,f-2,[164,158,150]);aP(o.x+1,f-2,[138,132,126]);aP(o.x-1,f-1,[104,100,98])}else aP(o.x,f-2,[160,154,146])}
    else if(o.k===1){aP(o.x,f-1,[238,228,210]);aP(o.x+1,f-1,[212,196,170]);aP(o.x+2,f-1,[178,158,130]);aP(o.x,f-2,[246,238,222]);aP(o.x+1,f-2,[222,206,180]);aP(o.x+1,f-3,[200,182,152]);aP(o.x,f,[110,96,78])}
    else{for(let q=-2;q<=2;q++)aP(o.x+q,f-1,q===0?[236,224,190]:[214,200,164]);for(let q=-1;q<=1;q++)aP(o.x+q,f-2,[226,212,178]);aP(o.x,f-2,[190,172,138]);aP(o.x-2,f,[120,106,86]);aP(o.x+2,f,[120,106,86])}}
  /* ふたの岩：大きな岩の割れ目（ここを砕くと先へ進める）と、ころがる小岩 */
  if(!G.collapsed&&cx<470&&cx+W>330&&cy+H>3440&&cy<3600){
    for(const pts of CRK)for(let i=0;i<pts.length-1;i++){line(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],(X,Y)=>{if(solidM(X,Y)){aP(X,Y,[10,12,18]);aP(X+1,Y,[72,78,92])}})}
    for(const[bx,by,bs]of[[352,0,2],[438,0,3],[412,0,1]]){const f=ocFloorAt(bx);if(f===null)continue;for(let q=-bs;q<=bs;q++)for(let r=0;r<=bs;r++){if(q*q+r*r*1.6>bs*bs+1)continue;aP(bx+q,f-r-1,(q<0&&r>=bs-1)?[150,152,160]:r>=bs-1?[126,128,136]:[96,98,108])}aP(bx+bs,f-1,[50,52,60])}}
  /* 海の底をやわらかく照らす青白い光（上から届く、かすかな明かり） */
  for(let x=Math.floor(x0/150)*150;x<=x1;x+=150){const f=fa(Math.min(930,Math.max(60,x)));if(f!==null&&f>cy-60&&f<cy+H+160)L(x,f-34,150,[132,158,196],.075+.02*Math.sin(t*.5+x*.01))}}
{const _gb=gardenBackLife;gardenBackLife=function(){try{ocSandDraw()}catch(e){}_gb.apply(this,arguments)}}

/* ===== 海藻：右へ行くほど濃く、背も高くなる ===== */
const OW=[];
for(let x=80;x<935;x+=5+((R()*9)|0)){const u=clamp((x-540)/390,0,1),p=.05+.9*Math.pow(u,1.25);if(R()>p)continue;const f=ocFloor(x);if(f===null)continue;
  const n=1+((R()*(1+u*2.2))|0);for(let k=0;k<n;k++)OW.push({x:x+k*2-n,y:f,L:(7+R()*9)+u*(26+R()*58),ph:R()*6,sw:.7+R()*.7,c:u>.35?[28+R()*20,84+R()*40,60+R()*20]:[60+R()*20,88+R()*20,60],gl:u>.5&&R()<.4})}
function ocWeedDraw(){
  for(const w of OW){if(w.x<cx-14||w.x>cx+W+14||w.y<cy-4||w.y-w.L>cy+H+4)continue;const f=ocFloorAt(w.x);if(f===null)continue;
    for(let i=0;i<w.L;i++){const s=i/w.L,sx=w.x+Math.sin(t*.8*w.sw+i*.1+w.ph)*s*s*(5+w.L*.07),y=f-1-i;aP(sx,y,w.c);if(i%5===3&&i>3){const lf=(i%10===3?1:-1);aP(sx+lf,y,w.c);aP(sx+lf*2,y-1,[w.c[0]+10,w.c[1]+14,w.c[2]+8])}}
    if(w.gl){const s=1,tx=w.x+Math.sin(t*.8*w.sw+w.L*.1+w.ph)*(5+w.L*.07),ty=f-1-w.L;eP(tx,ty,[100,235,170],.1+.08*Math.sin(t*1.5+w.ph))}}}

/* ===== 海の雪（ゆっくり降るちりと、遠くの小さな光）：広さと奥行きを感じさせる ===== */
function ocSnowDraw(){
  if(cx+W<40||cx>960||cy>3600||cy+H<3200)return;
  for(let i=0;i<150;i++){const u=(i*.6180339)%1,v=(i*.7548776)%1,X=40+((u*920+t*(1.2+(i%4)*.45))%920),Y=3200+((v*430+t*(1.6+(i%3)*.5))%430);
    if(X<cx||X>cx+W||Y<cy||Y>cy+H||solidM(X,Y))continue;eP(Math.round(X),Math.round(Y),[130,170,215],.07+.07*Math.sin(t*1.7+i))}}

/* ===== クジラの声：ときどき遠くから聞こえる（姿は、背景の層に描く） ===== */
function ocWhaleUpdate(dt){const P=host||soul;OC.wsT-=dt;if(OC.wsT<=0&&state==='play'&&P&&P.y>3200&&P.y<3600){OC.wsT=55+R()*40;try{sfxWhale(.28,0)}catch(e){}}}

/* ===== 小魚の群れと、それを追う肉食魚 ===== */
const FSH=[],SCH=[];
for(const[x,y]of[[250,3360],[560,3300],[790,3400]]){const s={x,y,vx:.3,vy:0,tx:x,ty:y,t:0};SCH.push(s);for(let i=0;i<24;i++)FSH.push({s,x:x+(R()-.5)*30,y:y+(R()-.5)*20,vx:0,vy:0,ox:(R()-.5)*34,oy:(R()-.5)*22,ph:R()*6,gl:0,dead:0})}
const OCS=[];/* 肉食魚（ラブカ） */
for(const[x,y]of[[520,3340]]){const b=beast('shark',x,y,{R:340,hx:540,hy:3380});b.oc=true;OCS.push(b)}
function ocFree(x,y){return!solidM(x,y)&&!solidM(x,y-5)&&!solidM(x,y+5)}
function ocFishUpdate(dt){
  const P=host||soul,k60=dt*60;
  for(const s of SCH){s.t-=dt;
    if(s.t<=0||Math.hypot(s.tx-s.x,s.ty-s.y)<30){s.t=5+R()*5;for(let n=0;n<14;n++){const x=120+R()*780,y=3260+R()*200;if(ocFree(x,y)&&ocFloor(x)!==null&&y<ocFloor(x)-30){s.tx=x;s.ty=y;break}}}
    const d=Math.hypot(s.tx-s.x,s.ty-s.y)||1;s.vx+=(s.tx-s.x)/d*.012*k60;s.vy+=(s.ty-s.y)/d*.012*k60;
    /* 肉食魚・プレイヤーから逃げる */
    for(const b of OCS){const dx=s.x-b.x,dy=s.y-b.y,dd=Math.hypot(dx,dy);if(dd<130){s.vx+=dx/dd*.05*k60;s.vy+=dy/dd*.05*k60}}
    {const dx=s.x-P.x,dy=s.y-P.y,dd=Math.hypot(dx,dy);if(dd<60){s.vx+=dx/dd*.03*k60;s.vy+=dy/dd*.03*k60}}
    s.vx*=.94;s.vy*=.94;const sp=Math.hypot(s.vx,s.vy);if(sp>1.4){s.vx*=1.4/sp;s.vy*=1.4/sp}
    if(solidM(s.x+s.vx*14,s.y)){s.vx*=-1;s.tx=s.x-Math.sign(s.vx)*-60;s.t=0}if(solidM(s.x,s.y+s.vy*14)){s.vy*=-1;s.t=0}
    s.x+=s.vx*k60;s.y+=s.vy*k60}
  for(const f of FSH){const s=f.s;
    if(f.dead>0){f.dead-=dt;if(f.dead<=0){f.x=s.x+(R()-.5)*20;f.y=s.y+(R()-.5)*14;f.vx=f.vy=0}continue}
    const a=t*.4+f.ph,gx=s.x+f.ox+Math.cos(a)*5,gy=s.y+f.oy+Math.sin(a*1.3)*4;
    f.vx+=(gx-f.x)*.012*k60+s.vx*.04*k60;f.vy+=(gy-f.y)*.012*k60+s.vy*.04*k60;
    let flee=0;for(const b of OCS){const dx=f.x-b.x,dy=f.y-b.y,dd=Math.hypot(dx,dy);if(dd<95){const w=(1-dd/95)*.2*k60;f.vx+=dx/dd*w;f.vy+=dy/dd*w;flee=1}}
    {const dx=f.x-P.x,dy=f.y-P.y,dd=Math.hypot(dx,dy);if(dd<42){const w=(1-dd/42)*.15*k60;f.vx+=dx/dd*w;f.vy+=dy/dd*w;flee=1}}
    if(flee&&!f.fl){f.gl=1}f.fl=flee;f.gl=Math.max(0,f.gl-dt*2.2);
    f.vx*=.92;f.vy*=.92;const sp=Math.hypot(f.vx,f.vy),mx=flee?1.9:1.1;if(sp>mx){f.vx*=mx/sp;f.vy*=mx/sp}
    if(solidM(f.x+f.vx*5,f.y)){f.vx*=-.6}if(solidM(f.x,f.y+f.vy*5)){f.vy*=-.6}
    f.x+=f.vx*k60;f.y+=f.vy*k60}
  /* 肉食魚：襲ってこないときは、小魚の群れを追いかける */
  OC.eatT-=dt;
  for(const b of OCS){if(b.hurtT>0||b.dizzy>0)continue;
    if(b.st==='roam'){let bf=null,bd=300;for(const f of FSH){if(f.dead>0||f.x>880)continue;const d=Math.hypot(f.x-b.x,f.y-b.y);if(d<bd){bd=d;bf=f}}
      if(bf){b.tx=bf.x+bf.vx*10;b.ty=bf.y+bf.vy*10;const d=Math.hypot(b.tx-b.x,b.ty-b.y)||1;b.vx+=(b.tx-b.x)/d*.03*k60;b.vy+=(b.ty-b.y)/d*.03*k60;
        if(bd<12&&OC.eatT<=0&&R()<.35){bf.dead=5+R()*4;b.bite=1;OC.eatT=1.2;for(let n=0;n<5;n++)burst.push({x:bf.x,y:bf.y,vx:(R()-.5)*1.2,vy:(R()-.5)*1.2,l:.6,c:[200,230,255]})}}}}}
function ocFishDraw(){
  for(const f of FSH){if(f.dead>0||f.x<cx-8||f.x>cx+W+8||f.y<cy-8||f.y>cy+H+8)continue;
    const d=f.vx>=0?1:-1,fl=Math.sin(t*14+f.ph)>0?1:-1,x=Math.round(f.x),y=Math.round(f.y),sp=Math.hypot(f.vx,f.vy),a=.26+.5*f.gl;
    aP(x,y,[150,172,192]);aP(x-d,y,[130,152,176]);aP(x+d,y,[176,196,214]);aP(x-d*2,y+fl*(sp>.4?1:0),[110,132,158]);
    eP(x,y,[140,180,225],a);eP(x-d,y,[120,160,210],a*.6);if(f.gl>.1)eP(x+d,y,[230,245,255],f.gl*.9)}}

/* ===== 水面を越えた直後の演出：画面がゆっくり引いて海の底を見せ、また寄る ===== */
function ocStart(){OC.on=true;OC.t=0;OC.k=0;OC.done=true}
function ocIntro(dt){
  OC.t+=dt;const T=OC.t;
  if(T>.9&&!OC.s1){OC.s1=1;ZMT=.55;try{sfxWhale(.6,0)}catch(e){}tone(73,7,.05,'sine',66);tone(110,6,.03,'sine',99);tone(220,5,.012,'triangle',196)}
  if(T>10&&!OC.s4){OC.s4=1;ZMT=1}
  const target=T<10?1:0;OC.k+=(target-OC.k)*(T<10?.012:.02)*dt*60;
  if(T>16.5){OC.on=false;OC.s1=OC.s4=0;OC.k=0;ZMT=1}}
{const _u=update;update=function(dt){_u.apply(this,arguments);
  if(state!=='title'&&state!=='ending'){
    if(OC.pd===undefined)OC.pd=G.descended;else if(!OC.pd&&G.descended&&state==='play'&&!OC.done)ocStart();
    OC.pd=G.descended;
    if(OC.on&&state==='play'){ocIntro(dt);
      /* カメラ：操作はそのまま。引きながら、少し下を映して海の底が見えるようにする */
      camY=clamp(camY+95*OC.k*.05,-26,WH-H)}
    const P=host||soul;
    if(P&&P.y>3150&&P.y<3700&&P.x<1000&&!OC.gone){try{ocWhaleUpdate(dt);ocFishUpdate(dt)}catch(e){}}
    if(G.collapsed&&!OC.cleaned){OC.cleaned=true;for(const b of OCS){const i=beasts.indexOf(b);if(i>=0)beasts.splice(i,1)}OCS.length=0;FSH.length=0}}}}
{const _rd=realmDraw;realmDraw=function(){_rd.apply(this,arguments);try{if(cx<980&&cy+H>3180&&cy<3720){ocSnowDraw();ocWeedDraw();ocFishDraw()}}catch(e){}}}
/* BGM：大深海でも湖の曲を流す */
{const _bp=bgmPick;bgmPick=function(){const r=_bp.apply(this,arguments),P=host||soul;if(r[0]&&!['boss','escape','after','descent'].includes(r[0])&&P&&P.x>30&&P.x<1000&&P.y>3180&&P.y<3620&&state!=='descend')return['lake',1];return r}}
/* 開発用：大深海の演出だけをすぐ見る */
(function(){const b=document.createElement('button');b.textContent='大深海';b.style.cssText='position:fixed;top:46px;left:250px;z-index:60;background:rgba(8,30,50,.75);color:#bdf;border:1px solid rgba(140,210,255,.5);border-radius:14px;padding:6px 12px;font-size:13px';document.body.appendChild(b);
  for(const ev of['pointerdown','pointerup','click','touchstart'])b.addEventListener(ev,e=>e.stopPropagation());
  b.onclick=()=>{warpTo(RIFT_X,3250,0);OC.done=false;OC.s1=OC.s4=0;setTimeout(ocStart,400)}})();
