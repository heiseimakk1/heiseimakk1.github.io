/* 灯りの花（チョウチンホウズキ）
   逆さのチューリップの形をした光る植物。ふだんは小さく閉じてぼんやり光り、チョウチンアンコウのフラッシュを受けると「ぽっ」と開いて、そのまま広い光源として残る。
   水色（基本）とオレンジの2色。波に揺られ、灯ると花が揺れる。 */
const LT={list:[],cache:{},S:.425};
const LTH={
  blue:{top:[60,190,200],low:[150,240,230],seam:[40,160,190],edge:[210,255,250],s1:[170,255,240],s2:[100,160,255],core:[235,255,255],glow:[80,220,230],bud:[80,220,220]},
  orange:{top:[250,130,80],low:[255,205,110],seam:[255,120,50],edge:[255,220,150],s1:[255,215,120],s2:[255,125,180],core:[255,246,200],glow:[255,160,70],bud:[255,140,50]}};
const ltCl=(v,a,b)=>Math.max(a,Math.min(b,v));
const ltMix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
const ltBez=(a,b,c,d,s)=>{const u=1-s;return u*u*u*a+3*u*u*s*b+3*u*s*s*c+s*s*s*d};
/* ---- 形（動かない部分：茎・葉・根・蕾の柄）を一度だけ作る ---- */
function ltBuild(layout,flip){const key=layout+(flip?'f':''),S=LT.S,f=flip?-1:1;if(LT.cache[key])return LT.cache[key];
  const mp=new Map(),px=(x,y,c)=>{x=Math.round(x*S*f);y=Math.round(y*S);mp.set((x+300)*1000+(y+500),[x,y,c])};
  const cA=[34,118,108],cB=[84,184,152],cC=[26,96,96],cV=ltMix(cA,cB,.55),stem=[44,128,96],stem2=[28,92,72];
  function nrm(fn,q){const p2=fn(Math.min(1,q+.02)),p1=fn(Math.max(0,q-.02));let tx=p2[0]-p1[0],ty=p2[1]-p1[1];const n=Math.hypot(tx,ty)||1;return[tx/n,ty/n]}
  function leafP(fn,wid,a,b){for(let q=0;q<=1;q+=.012){const p=fn(q),[tx,ty]=nrm(fn,q),w=wid*Math.pow(Math.sin(Math.PI*q),.7);for(let k=-w;k<=w;k+=.6)px(p[0]-ty*k,p[1]+tx*k,Math.abs(k)<.7?b:a)}
    for(const vq of[.28,.46,.64,.8])for(const sd of[-1,1]){const p=fn(vq),[tx,ty]=nrm(fn,vq),w=wid*Math.pow(Math.sin(Math.PI*vq),.7);for(let j=0;j<=1;j+=.15)px(p[0]+tx*j*3-ty*sd*w*j*.9,p[1]+ty*j*3+tx*sd*w*j*.9,cV)}}
  const leaf=(x0,y0,ang,len,wid)=>leafP(q=>[x0+Math.cos(ang)*len*q,y0+Math.sin(ang)*len*q+q*q*len*.25],wid,cA,cB);
  const info={buds:[]};
  if(layout==='floor'){
    const sx=s=>ltBez(0,-6,10,28,s),sy=s=>ltBez(0,-33,-75,-69,s);
    leafP(q=>[-30*q,-48*q+38*q*q],4.2,cC,cB);leafP(q=>[2+34*q,-52*q+44*q*q],4.4,cA,cB);leafP(q=>[-2-12*q,-40*q+8*q*q],3.4,cA,cB);
    leafP(q=>[4+12*q,-50*q+18*q*q],3.4,cC,cB);leafP(q=>[-1-20*q,-24*q+4*q*q],3.2,cA,cB);leafP(q=>[3+22*q,-26*q+6*q*q],3.2,cC,cB);
    leaf(sx(.22),sy(.22),Math.PI+.35,17,3.8);leaf(sx(.34),sy(.34),-.25,16,3.6);leaf(sx(.5),sy(.5)+1,Math.PI+.15,13,3.2);leaf(sx(.64),sy(.64),-.1,13,3);leaf(sx(.8),sy(.8),Math.PI+.5,10,2.6);
    for(let s=0;s<=1;s+=.004){const x=sx(s),y=sy(s);px(x,y,stem);px(x+1,y,stem2);if(s<.5)px(x-1,y,stem2)}
    for(let q=0;q<=1;q+=.1){px(28+2*q,-69+8*q,stem);px(29+2*q,-69+8*q,stem2)}
    for(let q=0;q<=1;q+=.02){const x=ltBez(5,-4,-10,-12,q),y=ltBez(-49,-55,-59,-50,q);px(x,y,stem);px(x+1,y,stem2)}
    leaf(-6,-55,Math.PI+.25,9,2.4);
    for(const[s,dx,dy]of[[.5,7,3],[.68,-7,2],[.9,-6,2]]){const x0=sx(s),y0=sy(s);for(let q=0;q<=1;q+=.2)px(x0+dx*q,y0+dy*q*q,stem);info.buds.push([(x0+dx)*S*f,(y0+dy)*S+3*S])}
    info.main={cx:30*S*f,top:-61*S,bot:-33*S,Rm:14*S,sc:S};info.small={cx:-12*S*f,top:-50*S,bot:-38*S,Rm:7.5*S,sc:.5*S};
  }else if(layout==='wall'){
    const sx=s=>ltBez(0,14,30,40,s),sy=s=>ltBez(6,-4,-8,0,s);
    for(let s=0;s<=1;s+=.004){const x=sx(s),y=sy(s);px(x,y,stem);px(x,y+1,stem2);if(s<.15)px(x,y-1,stem2)}
    for(let q=0;q<=1;q+=.1){px(40+q*1.5,q*8,stem);px(41+q*1.5,q*8,stem2)}
    leaf(sx(.25),sy(.25),-Math.PI/2-.5,14,3.6);leaf(sx(.38),sy(.38),Math.PI/2+.2,14,3.4);leaf(sx(.55),sy(.55),-Math.PI/2+.5,12,3.2);leaf(sx(.7),sy(.7),Math.PI/2-.4,11,3);leaf(sx(.12),sy(.12),-Math.PI/2-.9,9,2.6);leaf(sx(.2),sy(.2),Math.PI/2-.2,9,2.4);
    for(let q=0;q<=1;q+=.02){const x=ltBez(14,12,10,10,q),y=ltBez(2,8,12,16,q);px(x,y,stem);px(x+1,y,stem2)}
    for(const[s,dx,dy]of[[.3,3,-6],[.55,-2,-6],[.8,3,-5]]){const x0=sx(s),y0=sy(s);for(let q=0;q<=1;q+=.2)px(x0+dx*q,y0+dy*q,stem);info.buds.push([(x0+dx)*S*f,(y0+dy)*S-2*S])}
    info.main={cx:40*S*f,top:8*S,bot:36*S,Rm:14*S,sc:S};info.small={cx:10*S*f,top:16*S,bot:28*S,Rm:7.5*S,sc:.5*S};
  }else{
    const sx=s=>ltBez(0,-5,9,1,s),sy=s=>ltBez(0,16,34,46,s);
    for(let s=0;s<=1;s+=.004){const x=sx(s),y=sy(s);px(x,y,stem);px(x+1,y,stem2)}
    for(let q=0;q<=1;q+=.1){px(1,46+6*q,stem);px(2,46+6*q,stem2)}
    for(let q=0;q<=1;q+=.02){const x=ltBez(1,-8,-16,-20,q),y=ltBez(22,24,30,42,q);px(x,y,stem);px(x+1,y,stem2)}
    leaf(sx(.2),sy(.2),Math.PI/2+.9,15,3.4);leaf(sx(.38),sy(.38),Math.PI/2-.9,15,3.4);leaf(sx(.58),sy(.58),Math.PI/2+.7,13,3.1);leaf(sx(.76),sy(.76),Math.PI/2-.8,11,2.8);leaf(-12,26,Math.PI/2+.7,9,2.2);
    for(const[s,dx,dy]of[[.3,6,3],[.55,-6,2],[.75,6,2]]){const x0=sx(s),y0=sy(s);for(let q=0;q<=1;q+=.2)px(x0+dx*q,y0+dy*q*q,stem);info.buds.push([(x0+dx)*S*f,(y0+dy)*S+3*S])}
    info.main={cx:1*S*f,top:52*S,bot:80*S,Rm:14*S,sc:S};info.small={cx:-20*S*f,top:42*S,bot:54*S,Rm:7.5*S,sc:.5*S};
  }
  const n=mp.size,X=new Int16Array(n),Y=new Int16Array(n),C=new Array(n);let i=0;for(const[,v]of mp){X[i]=v[0];Y[i]=v[1];C[i]=v[2];i++}
  return LT.cache[key]={n,X,Y,C,info}}
/* ---- 置く ---- */
function lanternAt(x,y,color,o){o=o||{};const hang=!!o.hang,flip=!!o.flip,g=ltBuild(o.wall?'wall':hang?'hang':'floor',flip),i=g.info;
  const p={x,y,hang,flip,wall:!!o.wall,th:LTH[color||'blue'],g,hall:!!o.hall,lit:false,G:.1,OP:.5,pop:-1,igT:-1,ph:Math.random()*6,fx:x+i.main.cx,fy:y+i.main.top+(i.main.bot-i.main.top)*.55};
  LT.list.push(p);return p}
function lanternLit(p,quiet){if(p.lit)return;p.lit=true;if(quiet){p.G=.85;p.OP=1;return}p.pop=t;
  tone(880,.5,.05,'sine',1320);setTimeout(()=>{tone(1320,.7,.04,'sine',1760);tone(660,.9,.03,'triangle',880)},140)}
/* ---- 毎フレームの動き ---- */
function ltSway(p,d){return Math.pow(Math.max(0,d/(65*LT.S)),1.4)*(2*Math.sin(t*.85+p.ph)+Math.sin(t*1.9+1.3+p.ph)+.5*Math.sin(t*.4+p.ph))*LT.S}
function ltUpdate(dt){const P=host||soul;
  for(const p of LT.list){
    if(!p.lit){p.G+=(.1-p.G)*.1;p.OP+=(.5-p.OP)*.1}
    else if(p.pop>=0){const a=t-p.pop;if(a<.5){const e=a/.5;p.G=.1+1.5*e*e;p.OP=.5+.7*e}else if(a<1.5){const e=a-.5;p.G=1.6-.75*e;p.OP=1.2-.2*e}else p.pop=-1}
    else{p.G+=(.85-p.G)*.08;p.OP+=(1-p.OP)*.08}}}
/* ---- 描く ---- */
function ltFlower(p,F,gm,G,OP,swing,swF,hall){const th=p.th,Rm=F.Rm,sc=F.sc,cxw=p.x+F.cx+swF,topw=p.y+F.top,botw=p.y+F.bot,h=botw-topw,dd=y=>swing*Math.pow(ltCl((y-topw)/h,0,1.4),1.2);
  const dimE=.22*(1-gm)+.0;
  for(let y=Math.floor(topw);y<=botw+5*sc;y++){const u=(y-topw)/h;let r=Rm*(.28+.72*Math.sin(Math.PI/2*Math.min(1,u/.62)));if(u>.62)r*=1-.22*Math.pow((u-.62)/.38,1.5);r*=OP;if(y>botw)r=Rm*.78*OP;const d0=dd(y);
    for(let x=Math.floor(cxw+d0-r);x<=Math.ceil(cxw+d0+r);x++){const v=(x-cxw-d0)/Math.max(r,.5);if(Math.abs(v)>1)continue;
      if(y>botw){let hh=0;for(const vk of[-.62,0,.62])hh=Math.max(hh,1-Math.abs(v-vk)/.3);if(y-botw>5*sc*hh)continue}
      let seam=false;for(const vk of[-.34,.34])if(Math.abs(v-vk)<1.1/Math.max(r,3))seam=true;
      const edge=Math.abs(v)>1-1.2/Math.max(r,3),mx=ltCl(u,0,1),Lc=ltMix(th.top,th.low,mx),Dm=[Lc[0]*.32+18,Lc[1]*.32+12,Lc[2]*.32+14];
      const sh=(1-.32*Math.abs(v))*(.78+.45*(1-Math.abs(v))*gm);let c=ltMix(Dm,Lc,gm).map(z=>z*sh);
      let ec=null;
      if(seam){c=ltMix([Dm[0]*.6,Dm[1]*.6,Dm[2]*.6],th.seam,gm);ec=th.seam}
      if(edge){c=ltMix([Dm[0]*1.2,Dm[1]*1.2,Dm[2]*1.2],th.edge,gm);ec=th.edge}
      if(y>botw)c=[c[0]*1.05+20*gm,c[1]*1.05+30*gm,c[2]+10*gm];
      aP(x,y,c);
      if(gm>.02)eP(x,y,c,.22*gm);
      if(ec&&dimE>0)eP(x,y,ec,dimE*(.55+.45*Math.sin(t*1.1+p.ph+y*.1)))}}
  const oa=ltCl(gm,0,1)*.6;
  if(oa>.05){const y0=topw+5*sc;for(let k=0;k<5;k++)for(let y=Math.floor(y0);y<=botw+14*sc;y++){const rr=y<=botw?Rm*Math.sin(Math.PI*Math.min(1,(y-topw)/h)*.55+.5)*OP:Rm*.7*OP;
      const x=cxw+dd(y)+(k-2)*2.6*sc*OP*.9+Math.sin(y*.45/sc-t*2.4+k*1.3)*(1.2*sc+(y-y0)*.07);if(y<=botw&&Math.abs(x-cxw-dd(y))>rr*.82)continue;
      const m=(y-y0)/(botw+14*sc-y0),fade=y>botw?1-(y-botw)/(14*sc)*.6:1,s=ltMix(th.s1,th.s2,m),a=oa*(.85-.35*m)*fade;eP(x,y,s,a);eP(x+1,y,s,a*.3)}
    const cr=(3.0+Math.sin(t*3)*.5)*sc*ltCl(OP,.5,1.1),cyy=topw+h*.5;for(let y=-8;y<=8;y++)for(let x=-6;x<=6;x++){const d=(x*x)/(cr*cr)+(y*y)/((cr*1.4)*(cr*1.4));if(d<1)eP(cxw+dd(cyy)+x,cyy+y,[th.core[0]*.85,th.core[1]*.85-30*d,th.core[2]*.85-60*d],oa*(1-d*.6)*.8)}}}
function ltDraw(){let dk=0;
  for(const p of LT.list){if(!vis(p.x,p.y+(p.hang||p.wall?60:-50),180))continue;const g=p.g,th=p.th,i=g.info,G=p.G,gm=ltCl(G,0,1),sgn=p.hang?1:-1;
    /* 茎・葉・根（波にゆれる） */
    const tbl=[];for(let d=0;d<=130;d+=1)tbl.push(Math.round(ltSway(p,d)));
    for(let k=0;k<g.n;k++){const ry=g.Y[k],d=p.wall?Math.abs(g.X[k]):sgn===-1?-ry:ry;aP(p.x+g.X[k]+tbl[ltCl(d,0,130)|0],p.y+ry,g.C[k])}
    const dOf=ry=>ltCl(sgn===-1?-ry:ry,0,130),swM=ltSway(p,p.wall?Math.abs(i.main.cx):(sgn===-1?-i.main.top:i.main.top)),swS=ltSway(p,p.wall?Math.abs(i.small.cx):(sgn===-1?-i.small.top:i.small.top));
    /* 蕾（3つ） */
    const bg=.55+.45*gm;for(const[bx0,by0]of i.buds){const sw=Math.round(ltSway(p,p.wall?Math.abs(bx0):sgn===-1?-by0:by0)),bx=p.x+bx0+sw,by=p.y+by0;
      for(let y=-2;y<=2;y++)for(let x=-1;x<=1;x++){const dd=x*x/2.2+y*y/5;if(dd>1)continue;const sh=1-.3*Math.abs(x);aP(bx+x,by+y,[th.bud[0]*.55*sh,th.bud[1]*.55*sh,th.bud[2]*.55*sh]);eP(bx+x,by+y,th.bud,.32*bg*sh)}
      aP(bx,by-2,[30,100,80]);eP(bx,by-1,[255,240,220],.2*bg);L(bx,by,9,th.bud,.06+.07*gm)}
    ltFlower(p,i.small,gm,G,p.OP,(.4+1.1*gm)*.7*Math.sin(t*2.9+1+p.ph),swS);
    ltFlower(p,i.main,gm,G,p.OP,(.4+1.3*gm)*1.6*Math.sin(t*2.3+p.ph),swM);
    const cx=p.x+i.main.cx+swM,cy=p.y+i.main.top+(i.main.bot-i.main.top)*.55,k=1-dk*.85;
    p.fx=cx;p.fy=cy;
    /* 光：灯る前はぼんやり、灯ると広く明るい光源 */
    const Gc=ltCl(G,0,1.6),R=(40+130*ltCl((G-.1)/.75,0,1.4))*(1-dk*.35),Iv=Math.min(1.3,.06+.95*Math.pow(Gc,1.3))*k;
    L(cx,cy,R,th.glow,Iv);L(cx,cy,R*.5,th.glow,.5*Iv);L(cx,cy,R*.22,th.glow,.25*Iv);
    L(p.x+i.small.cx+swS,p.y+(i.small.top+i.small.bot)/2,24+44*gm,th.glow,(.03+.25*Math.pow(gm,1.3))*k);
    if(gm>.3){for(let n=0;n<6;n++){const ph=(t*.3+n*.17+p.ph)%1,x=cx+Math.sin(t*2+n*2+p.ph)*5,y=p.y+i.main.bot+6-ph*40;eP(x,y,th.s1,.7*Math.sin(Math.PI*ph)*gm*k)}}
    if(p.pop>=0){const a=t-p.pop;if(a>.3&&a<1.4){const rad=(a-.3)*80,al=(1-(a-.3)/1.1)*.7;for(let n=0;n<48;n++){const an=n/48*6.283;eP(cx+Math.cos(an)*rad,cy+Math.sin(an)*rad,th.core,al)}}}}}
function ltExtDraw(){const e=LT.ext;if(!e)return;const a=t-e.t;if(a>1.4){LT.ext=null;return}const k=a/1.4;L(e.x,e.y,50+250*Math.sqrt(k),[150,235,235],.6*(1-k));for(let n=0;n<56;n++){const an=n/56*6.283,r=40+250*Math.sqrt(k);eP(e.x+Math.cos(an)*r,e.y+Math.sin(an)*r,[170,245,240],.6*(1-k))}}
/* ---- 組み込み ---- */
{const _rdL=realmDraw;realmDraw=function(){_rdL.apply(this,arguments);ltDraw();ltExtDraw()}}
{const _uL=update;update=function(dt){_uL.apply(this,arguments);ltUpdate(dt)}}
/* 壁をはさんでいたら光は届かない（花のすぐそばの数pxは壁にめり込んでいても無視） */
function ltSee(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.max(2,Math.ceil(d/3));for(let i=1;i<n;i++){const k=i/n;if(d*(1-k)<12)break;if(solidM(x0+(x1-x0)*k,y0+(y1-y0)*k))return false}return true}
{const _olL=onLight;onLight=function(x,y){_olL.apply(this,arguments);let first=false;for(const p of LT.list)if(!p.lit&&Math.hypot(p.fx-x,p.fy-y)<(p.hall?420:200)&&ltSee(x,y,p.fx,p.fy)){lanternLit(p);first=true}
  /* 灯りの花が初めて灯る1回だけ、アンコウの光の届く範囲が広がる */
  if(first){LT.ext={x,y,t};for(const g of G.gates)if(g.open===0&&Math.hypot(g.x-x,g.y-y)<300){g.open=.001}if(typeof bossLight==='function')bossLight(x,y,300)}}}
{const _sg=saveGim;saveGim=function(){const o=JSON.parse(_sg.apply(this,arguments));o.lt=LT.list.map(p=>p.lit?1:0);return JSON.stringify(o)}}
{const _lg=loadGim;loadGim=function(js){_lg.apply(this,arguments);if(!js)return;const v=JSON.parse(js);if(v.lt)LT.list.forEach((p,i)=>{if(v.lt[i]&&!p.lit)lanternLit(p,true)})}}
/* ---- 置き場所 ---- */
/* 水色：序盤の暗い海の底（4つ）と天井（1つ） */
for(const x of[170,340,480,800])lanternAt(x,floorBelow(x,2300),'blue');
lanternAt(640,1846,'blue',{hang:true});
/* 水色：深海の水面をくぐったあとの暗い通路（3つ） */
lanternAt(1370,3879,'blue');lanternAt(1500,3560,'blue');lanternAt(1750,3546,'blue');
/* 水色：ボス戦の大広間（3つ。広間に入ると順にともる） */
lanternAt(530,3958,'blue',{hall:true});
for(const x of[160,580])lanternAt(x,3641,'blue',{hang:true,hall:true});
/* オレンジ：深海の水面へ降りる道（岩棚の上に3つ） */
lanternAt(545,2680,'orange',{wall:true});lanternAt(713,2800,'orange',{wall:true,flip:true});lanternAt(554,2920,'orange',{wall:true});
/* オレンジ：ダイオウイカの巣（1つ）と、クジラの骨のエリア（1つ） */
lanternAt(880,4173,'orange');lanternAt(1010,4568,'orange');
