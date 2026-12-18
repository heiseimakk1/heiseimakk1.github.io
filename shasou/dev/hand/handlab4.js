// 指で走る手（立てた手）：5つのデザイン案
// 手首がいちばん上。付け根（こぶし）から人差し指と中指が逆V字に伸びて足になる。
// 親指は甲の上を斜めに横切って、折りたたんだ薬指・小指を押さえる（本物のピース）。
// 戻り値はゲーム本体の p5Hand と同じ：{grid,tips,wrist,palette,ox,oy}
(function(G){
const PI=Math.PI,TAU=PI*2,cos=Math.cos,sin=Math.sin,R=Math.round;
const cl=a=>Math.max(0,Math.min(1,a)),ease=a=>(a=cl(a),a*a*(3-2*a)),L=(a,b,w)=>a+(b-a)*w;
const N=40,GROUND=33;

// 色：1輪郭 2影 3中間 4光 5-7マフラー 8爪 9奥の指の影 10奥の指 11切り口・そで口の中 12布 13布の影 14布の濃い影
const SKIN={o:'#24101c',s:'#b0493f',m:'#ec8a5c',h:'#ffc68c',n:'#ffbfb4',fd:'#6a2a36',f:'#c25e4b',in:'#4a1c2a'};
const GLOVE={o:'#272033',s:'#aaa3c6',m:'#eeeaf6',h:'#ffffff',n:'#ffffff',fd:'#6e6690',f:'#c6bfdc',in:'#3a3050'};
const BASE={
 tilt:.6,                 // 甲の傾き（水平から。大きいほど立つ）
 palm:{len:8.4,w0:4.1,w1:2.8},  // 付け根から手首まで・付け根側の半幅・手首側の半幅
 wrist:{len:1.4},fade:[3.2,4.2],
 end:'cuff',                // cuff：そで口／cut：丸い切り口
 cuff:{len:4.2,w:3.5,col:'shirt'},
 fing:{r:[1.55,1.45],L:[[6.4,5.6],[6.8,6]]}, // 人差し指・中指（中指が少し長い）2節＋指先
 thumb:{at:.42,L:[3.6,3.2],r:1.7},
 pal:SKIN,band:null,scale:1
};
const mk=o=>{const d=Object.assign({},BASE,o);for(const k of ['palm','wrist','cuff','fing','thumb'])d[k]=Object.assign({},BASE[k],o[k]||{});return d};
const DESIGNS={
 A:mk({name:'A　素手・丸い切り口',sub:'手首が折れて腕が少しだけ見え、丸く切れる',end:'round',wrist:{len:3.6}}),
 B:mk({name:'B　白い手袋・マジシャン',sub:'グレーのそでから白い手袋。そでの先は丸く切れる',pal:GLOVE,cuff:{len:4.2,w:3.5,col:'suit'}}),
 C:mk({name:'C　素手・白いシャツのそで',sub:'白いシャツのそでから素手。そでの先は丸く切れる',cuff:{len:4.2,w:3.5,col:'shirt'}}),
 D:mk({name:'D　通勤の手（スーツ）',sub:'紺のスーツのそでから白いシャツの袖口。山手線を走る、おつかれさまの手',cuff:{len:4.6,w:3.6,col:'navy',inner:'shirt'},band:null}),
 E:mk({name:'E　Dを大きく',sub:'Dを約1.25倍。爪・こぶし・親指・袖口のボタンまで見える',cuff:{len:4.6,w:3.6,col:'navy',inner:'shirt'},scale:1.25,band:null}),
};
const CLOTH={shirt:['#f6f2ea','#c9c0b6','#7d726c'],glove:['#f2eefa','#b6aecb','#6e6688'],suit:['#5a5274','#463f5e','#2a2538'],navy:['#3c4f7a','#2b3a5e','#18213a']};
const SCARF={red:['#c52b46','#ff5140','#ffb173'],gold:['#97501e','#ffba38','#fff1a0'],sakura:['#bf516f','#ffa3be','#ffe1dd'],neon:['#08768e','#37eedf','#dcfff4'],ice:['#4384bc','#8bd6ff','#efffff'],thunder:['#c46318','#ffde3a','#fffbdd'],flame:['#ad2034','#ff6425','#ffda5f']};
const RB=['#ff5452','#ffab36','#ffda55','#63e493','#54bafd','#cf8aff','#ff72a1'];
function palette(d,sc,tm){const p=d.pal,ri=Math.floor(tm*7)%7,s=sc==='rainbow'?[RB[(ri+5)%7],RB[ri],RB[(ri+1)%7]]:SCARF[sc]||SCARF.red,c=CLOTH[d.cuff.col]||CLOTH.shirt;
 const c2=CLOTH[d.cuff.inner]||c;return [null,p.o,p.s,p.m,p.h,...s,p.n,p.fd,p.f,p.in,...c,...c2,'#e8c46a']}

function segDist(px,py,ax,ay,bx,by){const vx=bx-ax,vy=by-ay,l=vx*vx+vy*vy||1;let t=((px-ax)*vx+(py-ay)*vy)/l;t=t<0?0:t>1?1:t;const dx=px-ax-vx*t,dy=py-ay-vy*t;return Math.sqrt(dx*dx+dy*dy)}
function inPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c}return c}
// 2本の骨。関節は前（+x）へ少しだけ出す
function ik(H,F,L1,L2){
 let dx=F[0]-H[0],dy=F[1]-H[1],d=Math.hypot(dx,dy)||.001;const dmax=L1+L2-.02,dmin=Math.abs(L1-L2)+.3;
 if(d>dmax){F=[H[0]+dx/d*dmax,H[1]+dy/d*dmax];d=dmax}else if(d<dmin){F=[H[0]+dx/d*dmin,H[1]+dy/d*dmin];d=dmin}
 dx=F[0]-H[0];dy=F[1]-H[1];const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a)),mx=H[0]+dx/d*a,my=H[1]+dy/d*a;
 let px=-dy/d,py=dx/d;if(px<0){px=-px;py=-py}
 return {K:[mx+px*h,my+py*h],F};
}

// ---- 動き ----
// feet：足先（体の真下からの横のずれ, 地面からの高さ）。legs：空中の足先（付け根からの相対）。
// thumb：親指の向き（画面で 0=下、+は前、PI=上）と第一関節の曲げ。
const TUCK=[.75,.45];
function pose(kind,u,opt){
 const P={tilt:0,rot:0,bob:0,lift:0,feet:null,legs:null,thumb:TUCK,ground:true,spread:0};
 const s=sin(u*PI),w=sin(u*TAU),air=ease(cl(Math.min(u/.2,(1-u)/.25)));
 const gait=q=>{q=(q%1+1)%1;
  if(q<.5){const t=q/.5;return [L(5.8,-4.6,t),0]}                       // 接地：まっすぐ伸びて後ろへ
  const t=(q-.5)/.5;return [L(-4.6,5.8,ease(t)),2.5*sin(t*PI)]};         // 空中：指を少し曲げて前へ戻す
 const legs=(a,b)=>{P.legs=[a,b]};
 const run=ph=>{const q=(ph%1+1)%1;P.feet=[gait(q),gait(q+.5)];P.bob=-1.1*Math.abs(sin(q*TAU))+.6*Math.max(0,cos(q*TAU*2));P.tilt=.06+.03*sin(q*TAU*2);P.thumb=[TUCK[0]+.35*sin(q*TAU+.4),TUCK[1]+.15*cos(q*TAU)]};
 switch(kind){
  case 'run':case 'stum':case 'bal':case 'awalk':run(opt.phase??u);
   if(kind==='bal'){P.tilt=.1*w;P.thumb=[1.7,.2]}
   if(kind==='stum'){P.tilt=.35*air;P.bob+=1.6*air}
   if(kind==='awalk'){P.ground=false;legs(...P.feet.map(f=>[f[0]*.7,11.2-f[1]*.5]));P.feet=null}
   break;
  case 'idle':P.feet=[[2.4,0],[-2.4,0]];P.bob=.5*(.5-.5*cos(u*TAU));P.tilt=0;break;
  case 'tired':P.feet=[[4.6,0],[-4.2,0]];P.bob=2.6+1.1*(.5+.5*w);P.tilt=.26+.05*w;P.thumb=[.42+.03*w,-.1];P.limp=1;break; // 親指を杖のように地面について、肩で息をする
  case 'charge':P.feet=[[3.8,0],[-3.8,0]];P.bob=3.4*ease(u);P.tilt=.12*ease(u);break;
  case 'land':case 'stick':{const k=kind==='stick'?sin(PI*cl(u*2)):sin(PI*u);P.feet=[[4,0],[-4,0]];P.bob=2.8*k;P.tilt=.1*k;break}
  case 'slide':P.rot=-.75;legs([6,9],[3.5,10.5]);break;
  case 'pose':P.ground=false;P.tilt=-.06;legs([3.4,11.2],[-4.4,10.8]);P.thumb=[PI,-.05];P.spread=1;break; // サムズアップ
  case 'fall':P.ground=false;P.tilt=-.3;legs([6,9],[-4,10]);P.thumb=[2.4,-.2];break;
  case 'wave':P.ground=false;legs([1.6,11.6],[-.6,11.8]);P.thumb=[2.9,0];break;
  case 'long':case 'vdash':P.ground=false;P.tilt=-.12*air;legs([L(3,8.5,air),L(11,8.8,air)],[L(-2,-5,air),L(11,9.6,air)]);break; // 大きく開いたV
  case 'stride':case 'vspeed':P.ground=false;legs([8,8.5],[-6.5,8.8]);break;
  case 'bkick':P.ground=false;legs([3,9],[-6,7.5]);break;
  case 'roll':case 'vrev':case 'flip':case 'gflip':case 'fpike':case 'gainer':case 'fos':case 'flay':case 'cart':
   P.ground=kind==='roll'||kind==='vrev';P.rot=(kind==='gainer'||kind==='fos'||kind==='vrev'?-1:1)*TAU*ease((u-.06)/.8);
   if(kind==='vrev')P.lift=((opt.h||6)+2)*s;
   if(kind==='cart'||kind==='flay')legs([6.5,8.6],[-6.5,8.6]);else if(kind==='fpike')legs([7,6],[5.5,7]);else legs([4.5,7.4],[1,8]);
   break;
  case 'bdance':{const t=u*4.6;if(t<1.4){run(t*2)}else{P.ground=false;P.rot=PI*5*ease((t-1.4)/2);legs([6,9.5],[-5,9.5])}break}
  default:P.ground=false; // ふつうのジャンプ：ピースのV字に開く
   if(kind==='short'||kind==='hop'||kind==='vkong'){legs([L(2.5,5.8,air),L(11,9.6,air)],[L(-2,-3.8,air),L(11,9.8,air)])}
   else{legs([L(2.5,7.2,air),L(11,9.2,air)],[L(-2,-5.6,air),L(11,9.2,air)]);P.tilt=-.06*air}
   if(kind==='vstep'||kind==='vkong'){P.ground=true;P.lift=((opt.h||6)+1)*s;P.feet=[[3.4,0],[-3.4,0]];P.legs=null}
 }
 return P;
}

function draw(key,kind,u,opt={}){
 const d=DESIGNS[key]||DESIGNS.A;u=cl(u);const tm=opt.time??u,sc=opt.scarf??'red',SC=d.scale||1;
 const P=pose(kind,u,opt);
 const fl=d.fing.L.map(l=>(l[0]+l[1])*SC),pm=d.palm;
 const ang=P.rot+P.tilt,ca=cos(ang),sa=sin(ang);
 // こぶし（付け根）の位置
 const kx=20,ky=GROUND-fl[0]*.93+P.bob-P.lift+(P.ground?0:-1);
 const W=(x,y)=>(x*=SC,y*=SC,[kx+ca*x-sa*y,ky+sa*x+ca*y]);
 // 甲の座標：t＝付け根から手首へ、s＝前（+）・後ろ（-）
 const ph=d.tilt,U=[-cos(ph),-sin(ph)],V=[sin(ph),-cos(ph)];
 const at=(t,s)=>[U[0]*t+V[0]*s,U[1]*t+V[1]*s];
 const shapes=[],cap=(a,b,r,z,tag,o={})=>shapes.push(Object.assign({t:'c',a,b,r:r*SC,z,tag},o)),poly=(pts,z,tag)=>shapes.push({t:'p',pts,z,tag});
 const wid=t=>L(pm.w0,pm.w1,cl(t/pm.len));
 // 甲：付け根側は丸く、手首へ少し細る
 const pts=[];
 for(let i=0;i<=10;i++){const t=i/10*pm.len;pts.push(W(...at(t,wid(t))))}
 for(let i=10;i>=0;i--){const t=i/10*pm.len;pts.push(W(...at(t,-wid(t))))}
 for(let i=1;i<10;i++){const a=i/10*PI;pts.push(W(...at(-sin(a)*1.6,-cos(a)*wid(0))))}
 poly(pts,5,'palm');
 // 手首と切り口
 const wl=d.wrist.len,tw=pm.len+wl;
 cap(W(...at(pm.len-1,0)),W(...at(tw,0)),pm.w1*.92,5,'palm',{clip:[{p:W(...at(tw,0)),n:[ca*U[0]-sa*U[1],sa*U[0]+ca*U[1]]}]});
 if(d.end==='round'){cap(W(...at(pm.len-.5,0)),W(...at(tw,0)),pm.w1*1.05,5,'palm')}
 let cuff=null;
 if(d.end==='cuff'){const c0=tw-.6,c1=c0+d.cuff.len,n=[ca*U[0]-sa*U[1],sa*U[0]+ca*U[1]];
  if(d.cuff.flare){const q=[],w0=d.cuff.w,w1=d.cuff.w+d.cuff.flare;q.push(W(...at(c0,w0)),W(...at(c1,w1)),W(...at(c1,-w1)),W(...at(c0,-w0)));poly(q,6,'cuff')}
  else if(d.cuff.inner){cap(W(...at(c0-3,0)),W(...at(c0+1.7,0)),d.cuff.w-.25,6.5,'cuff2',{clip:[{p:W(...at(c0+1.7,0)),n},{p:W(...at(c0,0)),n:[-n[0],-n[1]]}]});
   cap(W(...at(c0+1.4-3,0)),W(...at(c1,0)),d.cuff.w+.25,6,'cuff',{clip:[{p:W(...at(c0+1.4,0)),n:[-n[0],-n[1]]}]})}
  else cap(W(...at(c0-3,0)),W(...at(c1,0)),d.cuff.w,6,'cuff',{clip:[{p:W(...at(c0,0)),n:[-n[0],-n[1]]}]});cuff={c0,c1}}
 // 指の付け根（こぶしの下で、ほぼ1点から逆V字に）
 const mcp=[at(-.6,.9),at(-.4,-.7)];
 // 指の足
 const tips=[],legs=[];
 for(let i=0;i<2;i++){const H=W(...mcp[i]),[l1,l2]=d.fing.L[i].map(v=>v*SC);let F,sw=0;
  if(P.feet){const f=P.feet[i];F=[kx+(f[0]+(i?-.4:.4))*SC,GROUND-f[1]*SC];sw=f[1]>0?1:0;
   if(opt.floor&&f[1]===0){const [fx,fy]=opt.floor(R(F[0])-20,true);F=[fx+20,fy]}}
  else{const l=P.legs[i];F=W(l[0]+(i?-.3:.3),l[1])}
  const {K,F:F2}=ik(H,F,l1,l2);
  const r=d.fing.r[i],z=i?2:7,tag='f'+i;cap(H,K,r,z,tag);cap(K,F2,r-.08,z,tag);
  legs.push({H,K,F:F2,i});tips[i]=[R(F2[0]),R(F2[1])]}
 // 折りたたんだ薬指・小指：甲の後ろの下端に、輪郭の内側で2つのふくらみ
 // 握り込んだ薬指・小指：付け根から手のひら側へ折れて、指先を手のひらに押し当てる
 const curls=[];
 [[.3,1.55,5.6,'curl0'],[1.5,1.35,5.5,'curl1']].forEach(([t0,r,z,tag])=>{
  const a=at(t0-.2,-wid(t0)*.35),b=at(t0+.1,-wid(t0)-1.4),c=at(t0+1.5,-wid(t0)-.9),e=at(t0+2.2,-wid(t0)+.1);
  cap(W(...a),W(...b),r,z,tag);cap(W(...b),W(...c),r-.1,z,tag);cap(W(...c),W(...e),r-.3,z,tag);curls.push({b,c,e,tag})});
 // 親指：甲の前上から斜めに下りてくる
 const th=d.thumb,tb=at(pm.len*th.at,wid(pm.len*th.at)*.75),[t1,t2]=P.thumb;
 const sx=(a,l,p)=>[p[0]+sin(a)*l/SC*SC,p[1]+cos(a)*l];
 // 親指の向きは画面基準：ローカルへ直す（体の傾きを打ち消す）
 const a1=t1-ang,tk=[tb[0]+sin(a1)*th.L[0],tb[1]+cos(a1)*th.L[0]],tt=[tk[0]+sin(a1+t2)*th.L[1],tk[1]+cos(a1+t2)*th.L[1]];
 cap(W(...tb),W(...tk),th.r,8,'thumb');cap(W(...tk),W(...tt),th.r-.12,8,'thumb');
 const thumbTip=W(...tt),thumbK=W(...tk),thumbB=W(...tb),thR=th.r*SC;

 // ---- 塗り ----
 const tags=[...new Set(shapes.map(s=>s.tag))],M={},Z={};for(const t of tags){M[t]=new Uint8Array(N*N);Z[t]=-9}
 for(const S of shapes){const m=M[S.tag];Z[S.tag]=Math.max(Z[S.tag],S.z);
  let x0=0,x1=N-1,y0=0,y1=N-1;
  if(S.t==='c'){x0=Math.floor(Math.min(S.a[0],S.b[0])-S.r-1);x1=Math.ceil(Math.max(S.a[0],S.b[0])+S.r+1);y0=Math.floor(Math.min(S.a[1],S.b[1])-S.r-1);y1=Math.ceil(Math.max(S.a[1],S.b[1])+S.r+1)}
  for(let y=Math.max(0,y0);y<=Math.min(N-1,y1);y++)for(let x=Math.max(0,x0);x<=Math.min(N-1,x1);x++){const px=x+.5,py=y+.5;
   if(S.clip&&S.clip.some(c=>(px-c.p[0])*c.n[0]+(py-c.p[1])*c.n[1]>0))continue;
   if(S.t==='c'?segDist(px,py,...S.a,...S.b)<=S.r:inPoly(px,py,S.pts))m[y*N+x]=1}}
 const own=new Array(N*N).fill(null);for(const t of tags.slice().sort((a,b)=>Z[a]-Z[b])){const m=M[t];for(let q=0;q<N*N;q++)if(m[q])own[q]=t}
 const O=(x,y)=>x<0||y<0||x>=N||y>=N?null:own[y*N+x];
 const grid=new Uint8Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const t=own[y*N+x];if(!t)continue;
  const me=(X,Y)=>O(X,Y)===t;
  const out_=(X,Y)=>!O(X,Y);
  let v;
  if(t==='cuff')v=out_(x+1,y)||out_(x,y+1)?13:12;
  else if(t==='cuff2')v=out_(x+1,y)||out_(x,y+1)?16:15;
  else if(t==='f1')v=out_(x+1,y)||out_(x,y+1)?9:10;
  else{const nb=(X,Y)=>O(X,Y)!==t;const hi=t==='thumb'?(nb(x-1,y)||nb(x,y-1)):(out_(x-1,y)||out_(x,y-1)||out_(x-1,y-1)),lo=t==='thumb'?(nb(x+1,y+1)&&nb(x+1,y)):(out_(x+1,y)||out_(x,y+1)||out_(x+1,y+1));v=lo?2:hi?4:3;
   if(t==='palm'){ // 手のひら側（甲の反対）は影の色
    const lx=x+.5-kx,ly=y+.5-ky,qx=(ca*lx+sa*ly)/SC,qy=(-sa*lx+ca*ly)/SC,tt_=qx*U[0]+qy*U[1],ss=qx*V[0]+qy*V[1];
    if(ss<wid(Math.max(0,Math.min(pm.len,tt_)))*.05&&tt_<pm.len+.3)v=lo?9:hi?3:2}
   if(t.startsWith('curl'))v=lo?9:hi?3:2}
  // 手前の部品の境目：1pxの暗い線で分ける（親指・折った指・手前の指）
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const o=O(x+dx,y+dy);if(o==='thumb'&&t==='palm'&&Math.hypot(x+.5-thumbB[0],y+.5-thumbB[1])<thR*.75)continue;if(o&&o!==t&&Z[o]>Z[t]){v=t==='cuff'?14:t==='cuff2'?17:t==='f1'?1:(t==='palm'||t.startsWith('curl'))&&o==='thumb'?1:t.startsWith('curl')?1:2;break}}
  if(t==='curl'&&O(x-1,y)==='palm'&&v!==1)v=2;
  grid[y*N+x]=v}
 if(d.end==='arm'){for(const k of [.6,1.2,1.8]){const [X,Y]=W(...at(pm.len+.1,pm.w1-k));const q=R(Y-.5)*N+R(X-.5);if(own[q]==='palm'&&grid[q]!==1)grid[q]=2}}
 if(cuff&&!d.cuff.inner){for(let k=-d.cuff.w;k<=d.cuff.w;k+=.5){const [X,Y]=W(...at(cuff.c0+1.3,k));const q=R(Y-.5)*N+R(X-.5);if(own[q]==='cuff'&&grid[q]!==1)grid[q]=13}}
 if(cuff&&d.cuff.inner){const [X,Y]=W(...at(cuff.c0+.8,-d.cuff.w*.45));const q=R(Y-.5)*N+R(X-.5);if(own[q]==='cuff2')grid[q]=18}
 // こぶしの光：付け根の列に3つ
 for(const s of [.2]){const [X,Y]=W(...at(-.9,s));const q=R(Y-.5)*N+R(X-.5);if(own[q]==='palm')grid[q]=4}
 // 握った指の爪（指先が手のひらに押し当たる所にピンクの点）と、関節のしわ
 for(const c of curls){const [X,Y]=W(...c.e);const q=R(Y-.5)*N+R(X-.5);if(own[q]===c.tag)grid[q]=8;
  const [X2,Y2]=W(...c.b);const q2=R(Y2-.5)*N+R(X2-.5);if(own[q2]===c.tag&&grid[q2]!==1)grid[q2]=4}
 // そで口の中（暗いだ円）／丸い切り口
 const n=[ca*U[0]-sa*U[1],sa*U[0]+ca*U[1]],pv=[ca*V[0]-sa*V[1],sa*V[0]+ca*V[1]];
 if(false&&cuff){const c=W(...at(cuff.c1-.5,0)),rw=(d.cuff.w+(d.cuff.flare||0))*SC-1.2;

  for(let k=-rw;k<=rw;k+=.5){const e=Math.sqrt(Math.max(0,1-(k/rw)**2))*.9;for(let j=-e;j<=e*.2;j+=.5){const X=R(c[0]+pv[0]*k+n[0]*j-.5),Y=R(c[1]+pv[1]*k+n[1]*j-.5);if(own[Y*N+X]==='cuff')grid[Y*N+X]=Math.abs(k)>rw-.8?13:11}}}
 else if(d.end==='cut'){const c=W(...at(tw-.5,0)),rw=pm.w1*.92*SC-.9;
  for(let k=-rw;k<=rw;k+=.5){const e=Math.sqrt(Math.max(0,1-(k/rw)**2))*.9;for(let j=-e;j<=e*.25;j+=.5){const X=R(c[0]+pv[0]*k+n[0]*j-.5),Y=R(c[1]+pv[1]*k+n[1]*j-.5);if(own[Y*N+X]==='palm')grid[Y*N+X]=Math.abs(k)>rw-.8?2:8}}}
 // 爪：指先の前側に2px／親指の先に2×2
 for(const g of legs){const dx=g.F[0]-g.K[0],dy=g.F[1]-g.K[1],l=Math.hypot(dx,dy)||1;let nx=dy/l,ny=-dx/l;if(nx<0){nx=-nx;ny=-ny}
  for(const k of [.72,.86]){const X=R(g.K[0]+dx*k+nx*.7*SC-.5),Y=R(g.K[1]+dy*k+ny*.7*SC-.5);if(O(X,Y)==='f'+g.i)grid[Y*N+X]=g.i?3:8}}
 {const dx=thumbTip[0]-thumbK[0],dy=thumbTip[1]-thumbK[1],l=Math.hypot(dx,dy)||1;
  const bx=thumbTip[0]-dx/l*1.1,by=thumbTip[1]-dy/l*1.1;
  for(const [ox,oy] of [[0,0],[1,0],[0,1],[1,1]]){const X=R(bx-1+ox),Y=R(by-1+oy);if(O(X,Y)==='thumb')grid[Y*N+X]=8}}
 // 外側の輪郭
 const out=grid.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(grid[y*N+x])continue;
  if((x>0&&grid[y*N+x-1])||(x<N-1&&grid[y*N+x+1])||(y>0&&grid[(y-1)*N+x])||(y<N-1&&grid[(y+1)*N+x]))out[y*N+x]=1}
 grid.set(out);const put=(X,Y,v)=>{if(X>=0&&X<N&&Y>=0&&Y<N)grid[Y*N+X]=v};
 // マフラー：手首（そで口の下）の後ろで結び、短い端を後ろへ
 const knotT=cuff?cuff.c0-.9:pm.len+.6,kn=W(...at(knotT,-pm.w1-.3));let wrist=[R(kn[0]),R(kn[1])];
 const flipping=Math.abs(sin(ang))>.55||cos(ang)<0;
 if(sc!=='none'&&!flipping&&d.band){
  if(d.band==='tie'){ // 通勤の手：袖口からゆるんだネクタイが後ろへ垂れる
   const kt=W(...at(cuff.c0+.9,-d.cuff.w-.1)),X0=R(kt[0]-.5),Y0=R(kt[1]-.5),stand=kind==='idle'||kind==='tired';
   put(X0,Y0,7);put(X0+1,Y0,5);put(X0,Y0+1,5);put(X0+1,Y0+1,6);
   for(let j=1;j<=7;j++){const X=X0-j,Y=Y0+1+R(sin(j*.9-tm*16)*Math.min(1.4,j*.3)+(stand?j*.7:j*.1)),wd=j>=5?1:0;
    put(X,Y,j%3===0?7:5);if(wd){put(X,Y+1,6);put(X,Y-1,5)}if(j===7){put(X-1,Y,1)}}
   wrist=[X0,Y0];
  }else{ // 手首のマフラー：短く結んで、端を少しだけ
   const band=[];for(let s=-pm.w1;s<=pm.w1;s+=.5)band.push(W(...at(knotT,s)));
   for(const [X,Y] of band){put(R(X-.5),R(Y-.5),5);put(R(X-.5+n[0]),R(Y-.5+n[1]),6)}
   const X0=R(kn[0]-.5),Y0=R(kn[1]-.5);put(X0,Y0,7);put(X0-1,Y0,5);
   const stand=kind==='idle'||kind==='tired';
   for(let tail=0;tail<2;tail++){let Yp=Y0+tail;for(let j=0;j<3-tail;j++){const X=X0-2-j,Y=Y0+tail+R(sin(j*.8-tm*15+tail)*Math.min(1,j*.35)+j*(stand?.6:.15));
     for(let yy=Math.min(Y,Yp);yy<=Math.max(Y,Yp);yy++)put(X,yy,tail?6:5);Yp=Y}}
  }
 }
 // 腕・そでの先は、輪郭ごと点々で消していく（閉じた丸い端を作らない）
 {const endT=1e9,span=5.5;const BY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  if(endT<1e8)for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(!grid[y*N+x])continue;const lx=x+.5-kx,ly=y+.5-ky,qx=(ca*lx+sa*ly)/SC,qy=(-sa*lx+ca*ly)/SC,t=qx*U[0]+qy*U[1],s_=qx*V[0]+qy*V[1];
   if(Math.abs(s_)>6.5)continue;const f=(t-endT)/span;if(f<=0)continue;const v=grid[y*N+x];
   // 先は「速さの筋」になって消える：中央の筋ほど長く、外側ほど早く終わる
   const wd=(d.end==='arm'?pm.w1*1.12:d.cuff.w)+.6,lane=Math.round(s_*1.0),keep=f<.18||(Math.abs(lane)%2===0&&f<1-.7*Math.abs(s_)/wd);
   if(v===1){if(f>.18)grid[y*N+x]=keep&&f<.5?0:0;continue}
   if(!keep)grid[y*N+x]=0;else if(f>.18)grid[y*N+x]=v>=12&&v<=14?(f>.55?14:13):v>=15&&v<=17?16:(f>.55?9:2)}}
 if(P.ground&&Math.abs(P.rot)>.001){let low=N*N-1;while(low>0&&!grid[low])low--;const sh=GROUND-R(P.lift)-Math.floor(low/N);
  if(sh>0){grid.copyWithin(sh*N,0);grid.fill(0,0,sh*N)}else if(sh<0){grid.copyWithin(0,-sh*N);grid.fill(0,N*N+sh*N)}
  for(const p of [...tips,wrist])p[1]+=sh}
 return {grid,tips,wrist,palette:palette(d,sc,tm),ox:20,oy:34,thumb:thumbTip.map(R)};
}
const API={draw,DESIGNS,pose};
if(typeof module!=='undefined')module.exports=API;else G.HandLab=API;
})(typeof window!=='undefined'?window:globalThis);
