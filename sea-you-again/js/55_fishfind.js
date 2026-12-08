/* ---------- 導魚（光る小魚）さがし（全50匹）：寄り道・行き止まり・横穴に隠れている ----------
   ・祭壇に光る石を捧げるたびに5匹ずつ（5・10・15匹）ついてくる
   ・残り35匹（5匹のほら穴が2か所＋ひとり25匹）はマップの寄り道に隠れている。近づくとソナーの波紋を出して、ついてくる
   ・集めるほど、まわりが明るく見える（それ以外のごほうびはない） */
const FF={fish:[],altar:[],rip:[],P:[]};
/* --- 新しい横穴を掘る（早い海の右の壁／峡谷の海流の下） --- */
function ffNiche(y,len,r,chamber){let xs=150;for(;xs<400;xs++)if(solidM(xs,y))break;xs-=6;
  const s=(y*13)%5-2,pts=[[xs,y],[xs+len*.35,y+s*4],[xs+len*.7,y-s*3],[xs+len,y+s*2]];carveT(pts,r,1.5);carveT([[xs+len-5,y+s*2],[xs+len,y+s*2]],chamber,2);return[xs+len,y+s*2]}
const FFS=[];/* [x,y,グループ(0=ひとり)] */
{/* 早い海の右の壁の小さな横穴（ひとりずつ） */
 for(const[y,len]of[[610,70],[760,90],[900,80],[1040,100],[1170,75],[1450,95],[1560,80],[1640,70]]){const p=ffNiche(y,len,6.5,10);FFS.push([p[0],p[1],0])}
 /* 5匹のほら穴（早い海・右の壁の奥） */
 {const p=ffNiche(1320,130,7,18);for(let i=0;i<5;i++)FFS.push([p[0]-6+i*3,p[1]-6+(i%3)*5,1])}
 /* 海流の峡谷：流れの強い通路の床から下へ、横穴を掘ってその奥に4匹 */
 carveT([[1560,3550],[1560,3590],[1590,3625],[1612,3645]],7,1.5);carveT([[1604,3645],[1620,3645]],16,2);
 for(let i=0;i<4;i++)FFS.push([1606+i*4,3640+(i%3)*5,2]);/* 4匹 */
 /* マップの行き止まりや寄り道（ひとりずつ） */
 for(const[x,y]of[[847,2302],[530,2466],[205,2470],[554,3012],[1151,3171],[1009,3391],[1478,3424],[392,3459],[1347,3494],[1914,3430],[2022,3591],[908,3899],[958,3992],[832,4554]]){
   /* 壁の中なら、いちばん近い水の中へ */
   const cl=(a,b)=>!solidM(a,b)&&!solidM(a+3,b)&&!solidM(a-3,b)&&!solidM(a,b+3)&&!solidM(a,b-3);let bx=x,by=y;if(!cl(x,y)){out:for(let r=1;r<40;r++)for(let a=0;a<6.28;a+=.3){const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(cl(px,py)){bx=px;by=py;break out}}}
   FFS.push([bx,by,0])}
 /* 森の「小魚しか通れない隙間」の先：導魚3匹 */
 {const c=[[850,3668],[864,3675],[838,3674]];c.forEach(([x,y])=>{let bx=x,by=y;const cl=(a,b)=>!solidM(a,b)&&!solidM(a+3,b)&&!solidM(a-3,b)&&!solidM(a,b+3)&&!solidM(a,b-3);if(!cl(x,y)){out2:for(let r=1;r<30;r++)for(let a=0;a<6.28;a+=.3){const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(cl(px,py)){bx=px;by=py;break out2}}}FFS.push([bx,by,3])})}}
/* ボス前の一番右の小部屋（下の縦穴からだけ入れる）：導魚1匹 */
FFS.push([552,4062,0]);
FFS.forEach((s,i)=>FF.fish.push({x:s[0],y:s[1],sx:s[0],sy:s[1],vx:0,vy:0,ph:R()*6,hue:(i*53+11)%360,i:0,found:false,grp:s[2],id:i,tw:R()*6}));
/* --- クリア後も数を引き継ぐ：エンディングに入った時点の導魚を、ブラウザに覚えておく（つぎのプレイの最初からついてくる） --- */
FF.carry=0;const FFK='seaYouAgain_guidefish';
try{const v=JSON.parse(localStorage.getItem(FFK)||'null');if(v){(v.f||[]).forEach(i=>{if(FF.fish[i])FF.fish[i].found=true});FF.carry=v.a||0}}catch(e){}
FF.saveClear=function(){try{const prev=JSON.parse(localStorage.getItem(FFK)||'null')||{f:[],a:0};const f=new Set(prev.f||[]);FF.fish.forEach((x,i)=>{if(x.found)f.add(i)});
  localStorage.setItem(FFK,JSON.stringify({f:[...f],a:Math.max(prev.a||0,FF.altar.length)}))}catch(e){}};
{const _uc=update;update=function(dt){_uc(dt);if(state==='ending'&&!FF.cleared){FF.cleared=true;FF.saveClear()}}}
/* --- 保存と復元：見つけた小魚を覚えておく --- */
{const _s=saveGim;saveGim=function(){const o=JSON.parse(_s());o.ff=FF.fish.map(f=>f.found?1:0);return JSON.stringify(o)}}
{const _l=loadGim;loadGim=function(js){_l(js);try{if(!js)return;const v=JSON.parse(js);if(v.ff)FF.fish.forEach((f,i)=>{f.found=!!v.ff[i];if(!f.found){f.x=f.sx;f.y=f.sy;f.vx=f.vy=0}})}catch(e){}}}
/* 大きなメリットはない：ソウルの時間がほんの少しのびるだけ */
escortBonus=function(){return Math.min(4,Math.floor((ESC.n||0)/12))};
/* 導魚の色：にじ色／全部同じ色／あたたかい色／つめたい色／2色（お試し版の「導魚色」パネルで切りかえ） */
FF.col={mode:'var',hue:195,sat:.81,val:1,spread:.97};
try{const c=JSON.parse(localStorage.getItem('seaYouAgain_fishcolor')||'null');if(c)Object.assign(FF.col,c)}catch(e){}
function ffCol(f){const C=FF.col;let h,sa=1,va=1;
  if(C.mode==='single'){h=C.hue;sa=C.sat;va=C.val}
  else if(C.mode==='var'){/* ベースの色のまわりで少しふれる：青緑ぎみ〜紫ぎみ（つめたい色いろいろより狭い） */
    const id=f.id!==undefined?f.id:f.i,r=Math.sin(id*12.9898+1.7)*43758.5453,u=(r-Math.floor(r))*2-1,r2=Math.sin(id*78.233+3.1)*12345.678,w=(r2-Math.floor(r2))*2-1;
    h=C.hue+(u<0?u*26:u*34)*(C.spread===undefined?1:C.spread);sa=Math.max(0,Math.min(1,C.sat+w*.08));va=Math.min(1,C.val*(1+w*.06))}else if(C.mode==='warm'){h=((f.id!==undefined?f.id:f.i)*37%60);sa=.75}else if(C.mode==='cool'){h=170+((f.id!==undefined?f.id:f.i)*29%90);sa=.65}
  else if(C.mode==='two'){h=((f.id!==undefined?f.id:f.i)%2)?C.hue:(C.hue+150)%360;sa=C.sat;va=C.val}else h=f.hue;
  h=((h%360)+360)%360/60;const i=Math.floor(h)%6,fr=h-Math.floor(h),q=1-fr,rgb=[[1,fr,0],[q,1,0],[0,1,fr],[0,q,1],[fr,0,1],[1,0,q]][i];
  return rgb.map(v=>Math.min(255,(80+((1-sa)+sa*v)*175)*va))}
function ffTrail(d){const tr=FF.trail;if(!tr||!tr.length){const P=host||soul;return[P.x,P.y]}const tt=t-d;for(let i=tr.length-1;i>=0;i--)if(tr[i][0]<=tt){const a=tr[i],b=tr[Math.min(tr.length-1,i+1)],k=b[0]>a[0]?(tt-a[0])/(b[0]-a[0]):0;return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}return[tr[0][1],tr[0][2]]}
function ffPing(f){FF.rip.push({x:f.x,y:f.y,t:0});tone(1175,.55,.045,'sine');setTimeout(()=>tone(1760,.7,.03,'sine'),140)}
escUpdate=function(dt){
  const k=G.sockets.filter(s=>s.filled).length,want=Math.max(k*5,FF.carry||0);
  if(state==='title'||state==='intro'){ESC.f.length=0;FF.altar.length=0;ESC.n=0;return}
  const P=host||soul;
  while(FF.altar.length<want){const i=FF.altar.length;FF.altar.push({x:P.x-8,y:P.y+4,vx:0,vy:0,ph:R()*6,hue:(i*47+20)%360,i})}
  FF.altar.length=Math.min(FF.altar.length,want);
  /* 隠れている小魚：ゆらゆら泳ぎ、近づくとソナーの波紋を出してついてくる */
  const play=state==='play';
  for(const f of FF.fish){if(f.found)continue;
    f.vx+=(f.sx-f.x)*.01+(Math.sin(t*.9+f.ph)*.04);f.vy+=(f.sy-f.y)*.01+(Math.cos(t*.7+f.ph*1.3)*.03);f.vx*=.92;f.vy*=.92;
    const nx=f.x+f.vx,ny=f.y+f.vy;if(!solidM(nx,f.y))f.x=nx;if(!solidM(f.x,ny))f.y=ny;
    if(play&&Math.hypot(f.x-P.x,f.y-P.y)<(f.grp?46:36)){
      const ms=f.grp?FF.fish.filter(g=>g.grp===f.grp&&!g.found):[f];
      ms.forEach((g,j)=>{g.found=true;g.vx=g.vy=0;if(j===0||j===ms.length-1)setTimeout(()=>ffPing(g),j*120);else FF.rip.push({x:g.x,y:g.y,t:-.15*j})})}}
  ESC.f=FF.altar.concat(FF.fish.filter(f=>f.found));ESC.f.forEach((f,i)=>f.i=i);ESC.n=ESC.f.length;
  for(const r of FF.rip)r.t+=dt;FF.rip=FF.rip.filter(r=>r.t<1.6);
  if(!ESC.n||state!=='play'&&state!=='bossIntro')return;
  (FF.trail=FF.trail||[]).push([t,P.x,P.y]);while(FF.trail.length>2&&FF.trail[0][0]<t-3)FF.trail.shift();
  const sp=Math.hypot(P.vx,P.vy);if(sp>.25){ESC.ed[0]+=(P.vx/sp-ESC.ed[0])*.08;ESC.ed[1]+=(P.vy/sp-ESC.ed[1])*.08}
  const el=Math.hypot(ESC.ed[0],ESC.ed[1])||1,ex=ESC.ed[0]/el,ey=ESC.ed[1]/el,px=-ey,py=ex;
  ESC.idleT=sp<.12?(ESC.idleT||0)+dt:0;const idle=ESC.idleT>10&&!BOSS.on;
  const bm=BOSS.on?BOSS.mode:'';
  if(bm==='roar'&&ESC.mode!=='roar'){ESC.scat=.7;for(const f of ESC.f){const a=Math.atan2(f.y-P.y,f.x-P.x)+(R()-.5);f.vx=Math.cos(a)*3.2;f.vy=Math.sin(a)*3.2}}
  if(bm==='charge'&&ESC.mode!=='charge'){const l=Math.hypot(BOSS.vx,BOSS.vy)||1,dx=BOSS.vx/l,dy=BOSS.vy/l,nx=-dy,ny=dx,s=(P.x-BOSS.x)*nx+(P.y-BOSS.y)*ny;let side=s>=0?1:-1;
    const tryT=sd=>{const x=clamp(P.x+nx*sd*70,HALL[0]+18,HALL[2]-18),y=clamp(P.y+ny*sd*70,HALL[1]+18,HALL[3]-18);return{x,y,d:Math.abs((x-BOSS.x)*nx+(y-BOSS.y)*ny)}};
    let c=tryT(side);const c2=tryT(-side);if(c2.d>c.d+10)c=c2;ESC.safe=c}
  if(bm!=='charge')ESC.safe=null;
  ESC.mode=bm;ESC.scat=Math.max(0,ESC.scat-dt);
  /* 危険を察知：ボスの攻撃（予兆・咆哮・突進）か、あんこうが口を開けて近づいたとき → 導魚が赤くなる */
  let danger=0;if(BOSS.on&&/^(warn|cross|roar|tele|dive|charge)$/.test(bm))danger=1;
  else if(!BOSS.on&&typeof anglers!=='undefined')for(const a of anglers){if(Math.hypot(a.x-P.x,a.y-P.y)<58&&(a.cd<=0||a.mouth>.2)){danger=1;ESC.thr=a;break}}
  ESC.al=(ESC.al||0)+(danger-(ESC.al||0))*(danger?.2:.025);if(ESC.al<.01)ESC.al=0;
  /* あんこうを察知：ボス戦の突進と同じように、敵から離れた安全な場所へ導く */
  if(danger&&!BOSS.on&&ESC.thr){if(!ESC.sf||t-(ESC.sfT||0)>2){const a=ESC.thr,l=Math.hypot(P.x-a.x,P.y-a.y)||1,bx=(P.x-a.x)/l,by=(P.y-a.y)/l;let best=null;
      for(const rot of[0,.5,-.5,1,-1,1.6,-1.6]){const c=Math.cos(rot),sn=Math.sin(rot),dx=bx*c-by*sn,dy=bx*sn+by*c;let ok=true;for(let r=10;r<=70;r+=10)if(solidM(P.x+dx*r,P.y+dy*r)||solidM(P.x+dx*r+4,P.y+dy*r)||solidM(P.x+dx*r-4,P.y+dy*r)){ok=false;break}
        if(ok){best={x:P.x+dx*70,y:P.y+dy*70};break}}
      ESC.sf=best||{x:P.x,y:P.y};ESC.sfT=t}}
  else if(!danger&&ESC.al<.3)ESC.sf=null;
  for(const f of ESC.f){if(f.hintLead)continue;/* 黄色いヒント役の導魚は、ヒントの処理が動かす */
    let tx,ty,kk=.022;
    if(ESC.safe&&bm==='charge'){const a=f.i/Math.max(1,ESC.f.length)*6.283;tx=ESC.safe.x+Math.cos(a+t)*(6+f.i%4*3);ty=ESC.safe.y+Math.sin(a+t)*(6+f.i%4*3);kk=.07}
    else if(ESC.sf&&ESC.al>.3&&bm!=='roar'){/* 警戒：敵から離れた安全な場所へ導く（ボス戦の安置と同じ動き） */
      const a=f.i/Math.max(1,ESC.f.length)*6.283;tx=ESC.sf.x+Math.cos(a+t)*(6+f.i%4*3);ty=ESC.sf.y+Math.sin(a+t)*(6+f.i%4*3);kk=.07}
    else if(idle){/* 放っておくと、まわりで遊ぶ：ぐるぐる回る子／ふらふら散歩する子 */
      if(f.ph>3.1){const a=f.ph*2+t*(.45+(f.i%4)*.12)*(f.i%2?1:-1),r=16+(f.i%7)*5;tx=P.x+Math.cos(a)*r;ty=P.y+Math.sin(a)*r*.75;kk=.03}
      else{f.wt=(f.wt||0)-dt;if(f.wt<=0||f.wx===undefined){f.wt=2+R()*3;const a=R()*6.283,r=14+R()*46;f.wx=P.x+Math.cos(a)*r;f.wy=P.y+Math.sin(a)*r*.8}tx=f.wx;ty=f.wy;kk=.012}}
    else{/* 後ろの子ほど、少し前のプレーヤーの位置を追う（振り回すと後ろほど遅れてついてくる）。子ごとに反応の速さと、ゆらぎもちがう */
      const back=24+(f.i%5)*6+Math.floor(f.i/5)*4,side=Math.sin(t*1.3+f.ph)*7+((f.i%3)-1)*8,dl=.06+back*.011+(f.ph%1)*.18,Q=ffTrail(dl);
      tx=Q[0]-ex*back*.45+px*side+Math.sin(t*(.7+f.ph*.11)+f.ph*3)*5;ty=Q[1]-ey*back*.45+py*side+Math.sin(t*2+f.ph)*3+Math.cos(t*(.6+f.ph*.09)+f.ph)*4;kk=.015+(f.ph%1)*.017;f.wt=0}
    if(ESC.scat<=0){f.vx+=(tx-f.x)*kk;f.vy+=(ty-f.y)*kk}
    f.vx*=ESC.scat>0?.96:.86;f.vy*=ESC.scat>0?.96:.86;const v=Math.hypot(f.vx,f.vy),mx=(ESC.safe||ESC.sf)?4.2:idle?1.6:3;if(v>mx){f.vx*=mx/v;f.vy*=mx/v}
    if(Math.hypot(f.x-P.x,f.y-P.y)>200){f.x=P.x-ex*10;f.y=P.y-ey*10;f.vx=f.vy=0}
    let nx=f.x+f.vx,ny=f.y+f.vy;if(solidM(nx,f.y))f.vx*=-.4;else f.x=nx;if(solidM(f.x,ny))f.vy*=-.4;else f.y=ny}}
/* --- 描画：隠れている小魚（ほのかに光り、ときどききらめく）／ソナーの波紋／集めた数に応じた明るさ --- */
/* 50匹そろった時の画面の明るさ：エリアごとの設定。場所の境目はなめらかにつながる */
const FF_AREAS=[['pro','はじまりの海'],['rift','さけ目'],['seabed','海底'],['lake','湖'],['forest','海藻の森'],['canyon','峡谷'],['maze','迷路'],['storm','嵐のエリア'],['garden','鯨骨の庭'],['volc','火山'],['temple','神殿']];
const FF_AMB_DEF={pro:.7,rift:.7,seabed:.7,lake:.7,forest:.7,canyon:.7,maze:.5,storm:.7,garden:.15,volc:.7,temple:.5};
function ffAmbOf(r){const m=FF.col.ambR;return(m&&m[r]!==undefined)?m[r]:(FF_AMB_DEF[r]!==undefined?FF_AMB_DEF[r]:.7)}
function ffAmbNow(P){let sum=ffAmbOf(P.y<4604||P.x<720||P.x>=1920?regionAt(P.x,P.y):'volc'),k=1;
  for(let i=0;i<8;i++){const a=i*.785,x=P.x+Math.cos(a)*80,y=P.y+Math.sin(a)*80;sum+=ffAmbOf(inVolc(x,y)?'volc':regionAt(x,y));k++}
  const tg=sum/k;FF.av=FF.av===undefined?tg:FF.av+(tg-FF.av)*.03;return FF.av}
function ffDraw(){
  if(state==='title')return;const P=host||soul;
  for(const f of FF.fish){if(f.found||!vis(f.x,f.y,16))continue;
    col=ffCol(f),d=f.vx>=0?1:-1,
      tw=Math.pow(Math.max(0,Math.sin(t*.9+f.tw)),14);/* ときどききらっと光る：遠くからでも気づける */
    aP(f.x,f.y,col.map(v=>v*.7));aP(f.x-d,f.y,col.map(v=>v*.55));aP(f.x-2*d,f.y+(Math.sin(t*10+f.ph)>0?1:0),col.map(v=>v*.45));
    eP(f.x,f.y,col,.7+.3*tw);eP(f.x-d,f.y,col,.4);eP(f.x+d,f.y,[255,255,255],.3+.5*tw);L(f.x,f.y,16+16*tw,col,.3+.3*tw);
    if(tw>.5){eP(f.x,f.y-3,[255,255,255],tw*.6);eP(f.x,f.y+3,[255,255,255],tw*.6);eP(f.x-3,f.y,[255,255,255],tw*.6);eP(f.x+3,f.y,[255,255,255],tw*.6)}}
  for(const r of FF.rip){if(r.t<0||!vis(r.x,r.y,50))continue;
    for(let k=0;k<2;k++){const a=r.t-k*.3;if(a<=0)continue;const rad=a*34,al=Math.max(0,1-a/1.2);if(al<=0)continue;
      for(let an=0;an<6.283;an+=Math.max(.06,1.6/Math.max(8,rad)))eP(r.x+Math.cos(an)*rad,r.y+Math.sin(an)*rad,[150,235,255],.7*al)}
    L(r.x,r.y,24,[150,235,255],.3*Math.max(0,1-r.t/.6))}
  /* 集めるほど、画面全体がほんの少しずつ明るくなる（浅い海ではさらに控えめ） */
  const n=ESC.n||0;/* ムービー（cut/cut2/扉カメラ/落下など）の間も消さない。切り替わりはなめらかに */
  FF.vv=(FF.vv===undefined?0:FF.vv)+(((state==='play'||state==='bossIntro'||state==='cut'||state==='cut2'||state==='doorcam'||state==='descend'||state==='dead')?1:0)-(FF.vv||0))*.08;
  if(n>0&&FF.vv>.01&&P){const dk=clamp((P.y-300)/1900,.12,1);L(cx+W/2,cy+H/2,Math.max(W,H)*.95,[150,195,255],(.01+(ffAmbNow(P)-.01)*Math.pow(n/50,1.8))*dk*FF.vv)}}
/* 導魚の体：泳ぐ向きに合わせて傾く（真下に泳ぐときは縦に、上に泳ぐときは上向きに） */
function ffRed(c){const al=ESC.al||0;if(al<=0)return c;const k=Math.min(1,al*1.3),p=.85+.15*Math.sin(t*16),R3=[255*p,55,45];return c.map((v,i)=>v+(R3[i]-v)*k)}
escDraw=function(){try{ffDraw()}catch(e){}/* 隠れている導魚・波紋・全体のあかるさ */
  if(!ESC.f.length)return;const P=host||soul;
  /* ボス部屋では、危険を知らせる赤いときだけ描く（安置もここで光る） */
  if(P&&(state==='bossEnd'||state==='bossIntro'))return;
  if(P&&((inHall(P.x,P.y)&&!BOSS.done)||BOSS.on)&&!(BOSS.on&&(ESC.al||0)>.05))return;
  const _sp=ESC.safe||ESC.sf;if(_sp&&(ESC.al||0)>.05){const q=.5+.5*Math.sin(t*9);L(_sp.x,_sp.y,22+6*q,[255,60,50],.28*ESC.al);eP(Math.round(_sp.x),Math.round(_sp.y),[255,90,70],.5*ESC.al*q)}
  for(const f of ESC.f){if(!vis(f.x,f.y,20))continue;
    col=f.hintLead?[255,214,70].map(v=>v*(.85+.15*Math.sin(t*6))):ffRed(ffCol(f)),
      sp=Math.hypot(f.vx,f.vy);
    if(f.ang===undefined)f.ang=f.vx>=0?0:Math.PI;
    if(sp>.2){let da=Math.atan2(f.vy,f.vx)-f.ang;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;f.ang+=da*.18}
    const ca=Math.cos(f.ang),sa=Math.sin(f.ang),X=f.x,Y=f.y,amp=.5+Math.min(.9,sp*.45),w=t*13+f.ph;
    /* 体を波うたせ（頭は動かず、尾ほど大きく横にふれる）、尾びれを開閉させる：泳いでいるのが見える */
    const seg=(k,c,e)=>{const o=Math.sin(w-k*1.2)*amp*(k/3.2),x=Math.round(X-ca*k-sa*o),y=Math.round(Y-sa*k+ca*o);aP(x,y,c);if(e)eP(x,y,col,e)};
    seg(0,col.map(v=>v*.8),.8);seg(1,col.map(v=>v*.65),.55);seg(2,col.map(v=>v*.55),.45);
    const o3=Math.sin(w-3.8)*amp,tx=X-ca*3.4-sa*o3,ty=Y-sa*3.4+ca*o3,fan=.6+Math.abs(Math.sin(w+.6))*.9;/* 尾びれ：ひらく幅がかわる */
    for(const sd of[-1,1]){const x=Math.round(tx-ca*.8-sa*sd*fan),y=Math.round(ty-sa*.8+ca*sd*fan);aP(x,y,col.map(v=>v*.4));eP(x,y,col,.25)}
    {const x=Math.round(tx),y=Math.round(ty);aP(x,y,col.map(v=>v*.5))}
    eP(Math.round(X+ca),Math.round(Y+sa),[255,255,255],.45);/* 目 */
    L(X,Y,9,col,.1)}};
