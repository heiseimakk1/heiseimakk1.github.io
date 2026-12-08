/* ---------- 深海の生き物（追加）：新しい宿主・敵・歩くカニ・魚の群れ ----------
   ・ダメージを受けた生き物は衰弱体になり、衰弱体がさらにダメージを受けると死ぬ（置いてある大事な衰弱体は例外）
   ・新しい宿主：リュウグウノツカイ（尻尾ではたく）、深海ザメ（かみつく）、ダイオウイカ（大きい・つかむ） */
HD.oar={hp:4,ac:.05,dm:.96,bx:12,by:4,ab:'slap',cd:1.1};
HD.shark={hp:6,ac:.054,dm:.962,bx:14,by:5,ab:'bite',cd:.9};
HD.gsquid={hp:8,ac:.042,dm:.958,bx:15,by:9,ab:'grab',cd:.35};
HD.ejelly.ac=.044;
for(const k of['oar','shark','gsquid'])HPMAX[k]=HD[k].hp;
Object.assign(FR,{oar:7,shark:11,gsquid:18,minnow:5});
for(const c of frails)c.key=true;   // 最初から置いてある衰弱体は謎解きに必要なので死なない
const isSquid=h=>h&&(h.kind==='squid'||h.kind==='gsquid');

/* ---------- ダメージ ---------- */
const beasts=[];
function hurtAt(x,y,r,src){let hit=false;const n0=frails.length;/* この一撃で赤くなった生き物は、同じ一撃では倒れない */
  for(let i=beasts.length-1;i>=0;i--){const b=beasts[i];if(b.hurtT>0)continue;const d=Math.hypot(b.x-x,b.y-y);if(d>r+(FR[b.kind]||8))continue;
    hit=true;b.hp--;b.hurtT=.6;const q=d||1;b.vx+=(b.x-x)/q*2;b.vy+=(b.y-y)/q*2;b.st='flee';b.t=0;flash=Math.max(flash,.25);flc=[255,120,100];tone(150,.4,.12,'square',60);
    if(b.hp<=0){beasts.splice(i,1);frailAt(b.kind,b.x,b.y,b.ang||0);frails[frails.length-1].vx=b.vx*.3;tone(70,1.2,.15,'sine',40);for(let k=0;k<14;k++)burst.push({x:b.x,y:b.y,vx:(R()-.5)*2,vy:(R()-.5)*2,l:.8,c:[255,90,70]})}}
  for(let i=Math.min(n0,frails.length)-1;i>=0;i--){const c=frails[i];if(c.key||c.isWhale)continue;const d=Math.hypot(c.x-x,c.y-y);if(d>r+(FR[c.kind]||8))continue;
    hit=true;frails.splice(i,1);makeDown(c);tone(55,1,.12,'sine',30);for(let k=0;k<10;k++)dust.push({x:c.x,y:c.y,vx:(R()-.5)*1.5,vy:(R()-.5)*1.5,l:1})}
  return hit}
/* ---------- 能力の追加：尻尾ではたく・かみつく ---------- */
function doSlap(){host.slapT=.45;host.slapS=R()<.5?1:-1;host.slapHit=false;tone(180,.25,.1,'triangle',70);tone(90,.4,.08,'sine',50)}
function doBite(){const a=host.ang||0;host.vx+=Math.cos(a)*2.2;host.vy+=Math.sin(a)*2.2;host.biteT=.4;host.biteHit=false;tone(120,.3,.12,'sawtooth',60)}
const _useAb=useAbility;
useAbility=function(){if(host&&abilCd<=0&&state==='play'){const d=hdef(host);if(d.ab==='slap'||d.ab==='bite'){abilCd=d.cd;const a=$('abil');a.classList.add('hit');setTimeout(()=>a.classList.remove('hit'),150);d.ab==='slap'?doSlap():doBite();return}}_useAb()};
const _doShock=doShock;doShock=function(){_doShock();hurtAt(host.x,host.y,64,'shock')};
const _doGrab=doGrab;doGrab=function(){host.grabT=0;_doGrab()};
const _onLight=onLight;onLight=function(x,y){_onLight(x,y);for(const b of beasts)if(b.kind==='shark'&&Math.hypot(b.x-x,b.y-y)<180){b.st='flee';b.t=0}if(typeof reefLight==='function')reefLight(x,y)};
/* 体当たり系の能力が当たったか（毎フレーム） */
function abilityHits(){if(!host)return;const a=host.ang||0,ca=Math.cos(a),sa=Math.sin(a);
  if(host.kind==='lancet'){if(host.dashT>0&&!host.dashHit){if(hurtAt(host.x+ca*16,host.y+sa*16,9,'dash'))host.dashHit=true}else if(!(host.dashT>0))host.dashHit=false}
  if(host.kind==='coel'){if(host.bashT>0&&!host.bashHit){if(hurtAt(host.x+ca*16,host.y+sa*16,9,'bash'))host.bashHit=true}else if(!(host.bashT>0))host.bashHit=false}
  if(host.kind==='shark'&&host.biteT>0&&!host.biteHit){if(hurtAt(host.x+ca*18,host.y+sa*18,9,'bite')){host.biteHit=true;shake=Math.max(shake,4)}}
  if(host.kind==='oar'&&host.slapT>0&&host.ch){const tp=host.ch[host.ch.length-6];if(!host.slapHit&&hurtAt(tp.x,tp.y,18,'slap')){host.slapHit=true;shake=Math.max(shake,3)}
    for(const o of G.objs){if(o.held||o.placed||o.kind==='boulder')continue;const d=Math.hypot(o.x-tp.x,o.y-tp.y);if(d<20){o.vx+=(o.x-tp.x)/(d||1)*1.6;o.vy+=(o.y-tp.y)/(d||1)*1.6}}}}
/* ---------- 宿主の動きと描き分けを追加 ---------- */
const _hostAnim=hostAnim;
hostAnim=function(h,dt){const k=h.kind;
  if(k==='squid'||k==='gsquid'){steerAng(h,.07,h.held?Math.PI:0);h.grabT=(h.grabT===undefined?9:h.grabT)+dt;if(h===host&&h.grabT>.1&&h.grabT<.5){const rr=(k==='gsquid'?58:36);for(const b of beasts.slice()){if(isSquid(b)&&b.hurtT>0)continue;if(Math.hypot(b.x-h.x,b.y-h.y)<rr+(FR[b.kind]||8)){if(isSquid(b))b.prov=true;/* イカ同士もダメージ。こちらから攻撃した相手だけが、おこって反撃してくる */hurtAt(b.x,b.y,0,'spin');if(!h.spinKick){h.spinKick=1;shake=Math.max(shake,3);try{sfxOne('hit',.4,{cd:.15});sfxOne('bub',.5,{lp:3500,cd:.3})}catch(e){}}}}}if(h.grabT>.6)h.spinKick=0;const sc=k==='gsquid'?2.2:1,a=h.ang||0;h.gx=h.x+Math.cos(a)*(30*sc);h.gy=h.y+Math.sin(a)*(30*sc)}
  else if(k==='oar'){steerAng(h,.1);if(h.slapT>0)h.slapT=Math.max(0,h.slapT-dt)}
  else if(k==='shark'){steerAng(h,.08);if(h.biteT>0)h.biteT=Math.max(0,h.biteT-dt)}
  else if(k==='ejelly'){_hostAnim(h,dt);const sp=Math.hypot(h.vx,h.vy);const ta=sp>.12?Math.atan2(h.vx,-h.vy):0;let da=ta-(h.jang||0);while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;h.jang=(h.jang||0)+da*(sp>.12?.06:.02);
    const k2=1+(h.pulse-.3)*.05;h.vx*=k2;h.vy*=k2}
  else _hostAnim(h,dt)};
const _drawCreature=drawCreature;
drawCreature=function(c,mode){const k=c.kind;if(k==='squid')drawSquid3(c,mode,1);else if(k==='gsquid')drawSquid3(c,mode,2.2);else if(k==='oar')drawOar(c,mode);else if(k==='shark')drawShark(c,mode);else if(k==='ejelly')drawEjelly2(c,mode);else if(k==='minnow')drawMinnow2(c,mode);else _drawCreature(c,mode)};

/* ---------- イカ（ダイオウイカも同じ形を大きく）：頭から腕を前に伸ばして泳ぐ ---------- */
/* 以前の見た目（赤い胴・ひれ・8本の腕＋2本の長い触腕）を土台に、大きさ対応。つかむ時だけ体をくるっと翻す */
function squidArmsS(h,sc,va){if(!h.arms||h.arms[0].length!==20){h.arms=Array.from({length:10},(_,k)=>Array.from({length:k>=8?36:20},()=>({x:h.x,y:h.y})));h.armsInit=false}
  const c=Math.cos(va),s=Math.sin(va);
  if(!h.armsInit){h.armsInit=true;h.arms.forEach((ch,k)=>{for(let i=0;i<ch.length;i++){ch[i].x=h.x-c*(12+i*1.5)*sc;ch[i].y=h.y-s*(12+i*1.5)*sc+(k-4.5)*.5*sc}})}
  /* 泳ぎの速さを自分で測る：泳ぎ始めに腕をふわっと動かす／まっすぐ泳ぐ時は腕を波うたせる */
  {const dt=t-(h._lt===undefined?t:h._lt);if(dt>0&&dt<.2){const v=Math.hypot(h.x-(h._px===undefined?h.x:h._px),h.y-(h._py===undefined?h.y:h._py))/dt;h._sps=(h._sps||0)+(v-(h._sps||0))*.12;
      if(h._sps<8)h._idle=(h._idle||0)+dt;else{if((h._idle||0)>.6)h._st=1;h._idle=0}h._st=Math.max(0,(h._st||0)-dt/1.6)}
    if(dt>0){h._lt=t;h._px=h.x;h._py=h.y}else if(h._lt===undefined){h._lt=t;h._px=h.x;h._py=h.y}}
  const swA=(.12+.3*Math.min(1,(h._sps||0)/45))*(1+2.2*(h._st||0));
  const bx=h.x-c*12*sc,by=h.y-s*12*sc;
  h.arms.forEach((ch,k)=>{const off=(k-4.5)*.5*sc;ch[0].x=bx-s*off;ch[0].y=by+c*off;const ten=k>=8,sg=(ten?2.1:1.5)*sc;
    for(let i=1;i<ch.length;i++){const p=ch[i-1],q=ch[i];q.x-=c*.06*sc;q.y-=s*.06*sc;q.x+=Math.sin(t*1.6+i*.3+k)*.05*sc;q.y+=Math.cos(t*1.3+i*.3+k*1.7)*.05*sc;{const u8=i/ch.length,wv=Math.sin(t*(2.1+(h._st||0)*1.5)-i*.42+k*.8)*swA*sc*.16*u8;q.x+=-s*wv;q.y+=c*wv}
      const fan=ten?(k===8?-.1:.1):(k-3.5)*(.045+(h._st||0)*.03);q.x+=-s*fan*sc*(i/ch.length*2);q.y+=c*fan*sc*(i/ch.length*2);
      const ex=q.x-p.x,ey=q.y-p.y,el=Math.hypot(ex,ey)||1;q.x=p.x+ex/el*sg;q.y=p.y+ey/el*sg}})}
/* 腕・触腕の描画用の点。反転してつかむとき（gf=1）は、前方へ長く伸ばし、触腕はつかむ点までまっすぐ届く */
function squidArmPts(h,sc,va,gf){const sp=h._sp||0,ho=(h.held&&typeof h.held==='object')?h.held:null,hR=ho?(ho.kind==='sub'?13:(ho.r||7)+1):0,c=Math.cos(va),s=Math.sin(va),ux=-c,uy=-s,out=[];
  h.arms.forEach((ch,k)=>{const n=ch.length,ten=k>=8,b=ch[0],pts=[];
    for(let i=0;i<n;i++){let x=ch[i].x,y=ch[i].y;
      if(gf>0){const u=i/(n-1);let ax,ay;
        if(ten){const tx=h.gx+(h.gx-h.x)*(h.held?0:.3),ty=h.gy+(h.gy-h.y)*(h.held?0:.3),sd=k===8?-1:1,wig=Math.sin(t*6+i*.45+k)*.7*sc*(1-u*.3),curl=Math.sin(u*Math.PI)*(h.held?1.5:3.5)*sc*sd;
          ax=b.x+(tx-b.x)*u+(-uy)*(curl+wig);ay=b.y+(ty-b.y)*u+ux*(curl+wig);
          if(sp>0){const ph2=sp*1.7*u*.5+sd*.06,cp=Math.cos(ph2),sp2=Math.sin(ph2),dx=ux*cp+uy*sp2,dy=uy*cp-ux*sp2,Lt=50*sc*u,a2=b.x+dx*Lt,b2=b.y+dy*Lt,m=Math.min(1,sp*1.7);ax+=(a2-ax)*m;ay+=(b2-ay)*m}
          if(ho){const w8=1-Math.min(1,sp*2),a0=Math.atan2(b.y-ho.y,b.x-ho.x)+sd*.5;let wx,wy;if(u<.38){const q=u/.38;wx=b.x+(ho.x+Math.cos(a0)*hR-b.x)*q;wy=b.y+(ho.y+Math.sin(a0)*hR-b.y)*q;wx+=Math.sin(q*3+t*3+k)*.5;wy+=Math.cos(q*3+t*3+k)*.5}else{const q=(u-.38)/.62,an=a0+sd*q*5.0,rr=hR+.9+Math.sin(q*9+t*2)*.4;wx=ho.x+Math.cos(an)*rr*1.15;wy=ho.y+Math.sin(an)*rr}ax+=(wx-ax)*w8;ay+=(wy-ay)*w8}}
        else{const th=(k-3.5)/3.5*.62*(1+sp*.9),ct=Math.cos(th),st=Math.sin(th),dx0=ux*ct-uy*st,dy0=ux*st+uy*ct,L=(20-Math.abs(k-3.5)*1.4)*sc*(1+sp*1.15),wob=Math.sin(t*2.4+k*1.3+u*5)*.9*sc*u*(1-sp*.7),ph2=sp*1.25*u*.5,cp=Math.cos(ph2),sp2=Math.sin(ph2),dx=dx0*cp+dy0*sp2,dy=dy0*cp-dx0*sp2;
          ax=b.x+dx*u*L-dy*wob;ay=b.y+dy*u*L+dx*wob;
          if(ho){const w8=1-Math.min(1,sp*2),ddx=ho.x-b.x,ddy=ho.y-b.y,dd=Math.hypot(ddx,ddy)||1,nx=ddx/dd,ny=ddy/dd,off=(k-3.5)*hR*.34,uu=Math.pow(u,.85),Tx=ho.x-nx*hR*.55-ny*off,Ty=ho.y-ny*hR*.55+nx*off,wg=Math.sin(t*2.6+k+u*5)*.5*u;ax+=(b.x+(Tx-b.x)*uu-ny*wg-ax)*w8;ay+=(b.y+(Ty-b.y)*uu+nx*wg-ay)*w8}}
        x+=(ax-x)*gf;y+=(ay-y)*gf}
      pts.push([x,y])}
    out.push(pts)});return out}
function drawSquid3(h,mode,sc){const wk=mode==='frail'||mode==='down',dn=mode==='down',gw=Math.ceil(60*sc),gh=Math.ceil(30*sc),ox=Math.ceil(34*sc),oy=Math.ceil(15*sc),Gd=new Array(gw*gh);
  const S=(x,y,c)=>{const X=Math.round(x*sc)+ox,Y=Math.round(y*sc)+oy;for(let j=0;j<sc;j++)for(let i=0;i<sc;i++){const xx=X+Math.floor(i),yy=Y+Math.floor(j);if(xx>=0&&yy>=0&&xx<gw&&yy<gh)Gd[yy*gw+xx]=c}};
  const tt=t+h.ph,pump=Math.sin(tt*(wk?1:3))*.6,gt=h.grabT===undefined?9:h.grabT;
  /* 右タップでつかむとき：体をくるっと反転し、腕を前へ向ける。つかんでいる間は向いたまま */
  const want=!dn&&((gt<1.4)||h.held)?Math.PI:0;h.turn=(h.turn||0)+(want-(h.turn||0))*(want?.14:.06);if(Math.abs(want-h.turn)<.01)h.turn=want;
  /* つかむ動作＝回転攻撃：体をぐるんと1回転させ、遠心力で腕と触腕がぶわっと外へ広がって流れる */
  const SPT=.62,spin=!dn&&gt<SPT,q=spin?gt/SPT:1;h._sp=spin?Math.sin(Math.PI*Math.min(1,q*1.15)):0;
  const va=(h.ang||0)+(h.turn||0)+(spin?Math.PI*2*(1-(1-q)*(1-q)):0),gf=spin?Math.max(clamp((h.turn||0)/Math.PI,0,1),Math.min(1,h._sp*2)):clamp((h.turn||0)/Math.PI,0,1);
  const B=wk?[150,90,86]:[150,58,50],BD=wk?[110,70,70]:[104,36,34],BL=wk?[190,140,130]:[196,104,88],SP=wk?[90,60,60]:[86,24,26],SK=wk?[214,186,176]:[236,168,140];
  squidArmsS(h,sc,va);const P=squidArmPts(h,sc,va,gf);
  /* 腕と触腕：根元が太く先に向かって細くなる。内側に吸盤の列、触腕の先は平たい「こん棒」 */
  P.forEach((pts,k)=>{const ten=k>=8,n=pts.length;for(let i=0;i<n-1;i++){const p=pts[i],q=pts[i+1],u=i/n,club=ten&&u>.8,cn=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1]))+1,
      w=ten?(club?1.4+1.6*Math.sin((u-.8)/.2*Math.PI):.7):(1.7-1.1*u)*(sc>1.5?1.2:1),dx=q[0]-p[0],dy=q[1]-p[1],dl=Math.hypot(dx,dy)||1,nx=-dy/dl,ny=dx/dl;
    for(let m=0;m<cn;m++){const x=p[0]+dx*m/cn,y=p[1]+dy*m/cn;for(let j=-w;j<=w;j+=.7){const e=j/(w||1),c=e<-.4?BD:e>.4?BL:(i%3===0?BD:B);aP(x+nx*j,y+ny*j,c)}}
    if(!wk&&(ten?u>.72:u>.12&&u<.85)&&i%2===0){aP(p[0]+nx*(w+.5),p[1]+ny*(w+.5),SK);if(sc>1.5)aP(p[0]-nx*(w+.5),p[1]-ny*(w+.5),SK)}}});
  {const spd=h._sps?Math.min(1,h._sps/45):0,fdt=Math.min(.1,Math.max(0,t-(h._fpt===undefined?t:h._fpt)));h._fpt=t;h._fp=(h._fp===undefined?(h.ph||0):h._fp)+fdt*(wk?1.5:2.3+spd*.9);gsqBody(Gd,gw,gh,ox,oy,sc,tt,pump,wk,spd,h._fp)}if(false){
  /* 外套膜（模様のある胴）・ひれ・漏斗・頭・目 */
  for(let x=-10;x<=18;x+=.5/sc*2){const th=x>12?4.6*(18-x)/6+.4:4.6+pump*.4*(x<4?1:0);for(let y=-th;y<=th;y+=.5){let col=y<-th*.5?BD:y>th*.5?BL:B;const hh=h2(Math.round(x*3),(y*2)|0);if(hh>.8)col=SP;else if(hh>.7&&y<0)col=mix(col,SP,.5);if(Math.abs(y)>th-.6)col=BD;S(x,y,col)}}
  for(let i=0;i<7;i++){const w=6-i*.6;for(let y=-w;y<=w;y+=.5)S(14+i*.4,(y<0?-1:1)*(4.5+Math.abs(y)*.6),i>4?BL:(Math.abs(y)>w-.6?BD:B))}
  for(let x=-16;x<=-10;x++){const th=3.6;for(let y=-th;y<=th;y+=.5)S(x,y,y<-1.5?BD:B)}
  for(let k=0;k<3;k++)S(-10.5+k*.4,3.6+k*.5,BL);      /* 漏斗 */
  for(let a=0;a<6.283;a+=.5){S(-13+Math.cos(a)*2.4,-1+Math.sin(a)*2.4,[226,218,196])}for(let y=-1.8;y<=1.8;y+=.5)for(let x=-1.8;x<=1.8;x+=.5)if(x*x+y*y<=3.2)S(-13+x,-1+y,x*x+y*y<1?[8,8,12]:[196,150,70]);S(-13.8,-1.8,[255,255,255]);
  }
  const flip=(Math.cos(va)<0);
  rasterRot(h.x,h.y,va,flip,gw,gh,ox,oy,Gd);
  const cv=Math.cos(va),sv=Math.sin(va),ex=h.x+(-13*sc)*cv,ey=h.y+(-13*sc)*sv;eP(ex,ey,wk?[200,70,60]:[180,220,255],wk?.3:.4);
  if(!wk)L(h.x,h.y,34*sc,[200,170,160],.18)}

function drawSquid2(h,mode,sc){const wk=mode==='frail'||mode==='down',dn=mode==='down',a=h.ang||0,ca=Math.cos(a),sa=Math.sin(a),flip=ca<0,tt=t+h.ph;
  const B=wk?[150,94,90]:[184,70,54],BD=wk?[96,62,62]:[114,38,34],BL=wk?[200,156,146]:[232,136,104],SK=wk?[214,186,176]:[246,206,184],SP=wk?[88,58,58]:[96,28,30];
  const W2=(lx,ly)=>{if(flip)ly=-ly;return[h.x+lx*ca-ly*sa,h.y+lx*sa+ly*ca]};
  const gw=Math.ceil(46*sc),gh=Math.ceil(26*sc),ox=Math.ceil(34*sc),oy=Math.ceil(13*sc),Gd=new Array(gw*gh);
  const S=(x,y,c)=>{x=Math.round(x)+ox;y=Math.round(y)+oy;if(x>=0&&y>=0&&x<gw&&y<gh)Gd[y*gw+x]=c};
  const pump=wk?0:Math.sin(tt*2.4)*.35,ML=26*sc;
  const th=x=>{const u=(x+ML)/ML;return(u<.3?Math.sqrt(u/.3)*2.6*sc+.6:2.6*sc+1.9*sc*Math.sin(Math.min(1,(u-.3)/.55)*Math.PI/2))+(u>.55?pump*sc:0)};
  // 外套膜（後ろ）と模様
  for(let x=-ML;x<=0;x+=.5){const T=th(x);for(let y=-T;y<=T;y+=.5){const e=y/T;let c=e<-.5?BD:e>.55?BL:B;if(h2((x*2)|0,(y*2)|0)>.87)c=SP;if(Math.abs(e)>.88)c=BD;S(x,y,c)}}
  // ひし形のひれ
  const FL=10*sc;for(let i=0;i<=FL;i+=.5){const x=-ML+i,w=(i<FL*.45?i/(FL*.45):(FL-i)/(FL*.55))*4.6*sc;for(const sd of[-1,1])for(let j=0;j<=w;j+=.5){const e=j/(w||1);S(x+j*.25,sd*(th(x)+j),e>.8?BD:sd<0?BD:B)}}
  // えり・頭・目
  for(let y=-th(0);y<=th(0);y+=.5)S(0,y,BD);
  for(let x=.5;x<=6*sc;x+=.5){const T=3.4*sc*(1-x/(6*sc)*.25);for(let y=-T;y<=T;y+=.5)S(x,y,y<-T*.4?BD:y>T*.5?BL:B)}
  const er=1.7*sc;for(let y=-er;y<=er;y+=.5)for(let x=-er;x<=er;x+=.5){const d=Math.hypot(x,y)/er;if(d>1)continue;S(2.8*sc+x,-.6*sc+y,d>.75?[230,226,212]:d>.35?[60,70,84]:[10,10,14])}
  S(2.8*sc-er*.35,-.6*sc-er*.4,[255,255,255]);
  rasterRot(h.x,h.y,a,flip,gw,gh,ox,oy,Gd);
  // 腕8本と触腕2本（つかむ時：大きく開いてから閉じる、触腕が伸びる）
  const gt=h.grabT===undefined?9:h.grabT,open=gt<.16?gt/.16:Math.max(0,1-(gt-.16)/.22),close=h.held?.55:(gt>.16&&gt<.62?Math.sin((gt-.16)/.46*Math.PI):0),shoot=gt<.6?Math.sin(clamp(gt/.6,0,1)*Math.PI):0,sp=Math.min(1,Math.hypot(h.vx||0,h.vy||0)/1.2);
  for(let k=0;k<10;k++){const ten=k>=8,kk=ten?(k===8?-.45:.45):(k-3.5)/3.5,len=(ten?18+shoot*16:13-Math.abs(kk)*2.5)*sc*(dn?.8:1);
    let an=kk*(.26+open*1.15-sp*.14),lx=5.6*sc,ly=kk*1.5*sc;const n=Math.ceil(len*2);
    for(let i=0;i<=n;i++){const s=i/n;an+=(Math.sin(tt*1.7+k*1.3+s*4)*(wk?.03:.05)*(1-close))-an*.12*close+(dn?.04:0);if(i>0){lx+=Math.cos(an)*.5;ly+=Math.sin(an)*.5}
      const w=(ten?(s<.76?.5:.5+1.3*Math.sin((s-.76)/.24*Math.PI)):1.45-s*1.15)*sc*.8,nx=-Math.sin(an),ny=Math.cos(an);
      for(let j=-w;j<=w;j+=.5){const[wx,wy]=W2(lx+nx*j,ly+ny*j),e=j/(w||1);let c=e<-.45?BD:e>.45?BL:B;if(e>.2&&(i+k*2)%5===0)c=SK;aP(wx,wy,c)}
      if(!wk&&i%5===0){const[wx,wy]=W2(lx,ly);eP(wx,wy,[255,150,120],.06)}}}
  const[ex,ey]=W2(2.8*sc,-.6*sc);eP(ex,ey,wk?[200,70,60]:[180,220,255],wk?.25:.35);
  if(!wk)L(h.x,h.y,30*sc,[230,170,150],.16)}

/* ---------- デンキクラゲ：傘が進む向きを向き、拍動でふわっと進む ---------- */
function drawEjelly2(h,mode){const wk=mode==='frail'||mode==='down',c=h.pulse||0,rx=9*(1-.18*c),ry=7.2*(1+.12*c),col=wk?[220,90,80]:mode==='hazard'?[150,190,255]:[150,225,255],g=wk?.55:1;
  const ja=mode==='player'?(h.jang||0):0,cj=Math.cos(ja),sj=Math.sin(ja),RT=(dx,dy)=>[h.x+dx*cj-dy*sj,h.y+dx*sj+dy*cj];
  if(!h.tent){h.tent=Array.from({length:9},()=>Array.from({length:16},(_,i)=>({x:h.x,y:h.y+i*1.6})))}
  h.tent.forEach((tn,k)=>{const f=k/8-.5,[bx,by]=RT(f*2*rx*.85,.5);tn[0].x=bx;tn[0].y=by;
    for(let i=1;i<tn.length;i++){const p=tn[i-1],q=tn[i];q.x+=-sj*.1+Math.sin(t*1.4+i*.4+k)*.06;q.y+=cj*.1;const ex=q.x-p.x,ey=q.y-p.y,el=Math.hypot(ex,ey)||1,sg=k>=3&&k<=5?1.9:1.5;q.x=p.x+ex/el*sg;q.y=p.y+ey/el*sg}});
  const RR=Math.ceil(Math.max(rx,ry))+2;
  for(let dy=-RR;dy<=RR;dy++)for(let dx=-RR;dx<=RR;dx++){const lx=dx*cj+dy*sj,ly=-dx*sj+dy*cj;if(ly>1.2)continue;
    if(ly>0){if(Math.abs(lx)<=rx&&ly<=((Math.round(lx)&1)?1.2:.6))eP(h.x+dx,h.y+dy,col,.45*g);continue}
    const e=(lx/rx)**2+(ly/ry)**2;if(e>1)continue;let a=e>.72?.9:.12+.12*(1-e);if(ly<-ry*.55&&lx<0&&lx>-rx*.6)a+=.2;eP(h.x+dx,h.y+dy,col,a*g)}
  if(!wk||R()<.2){let px=(R()-.5)*rx,py=-ry*.7;for(let k=0;k<5;k++){const nx=px+(R()-.5)*4,ny=py+ry*.18,[ax,ay]=RT(px,py),[bx,by]=RT(nx,ny);line(ax,ay,bx,by,(x,y)=>eP(x,y,[230,250,255],(wk?.3:.9)*g));px=nx;py=ny}}
  h.tent.forEach((tn,k)=>{const oral=k>=3&&k<=5;for(let i=1;i<tn.length;i++){const s2=i/tn.length,a=(oral?.75:.5)*(1-s2)+.06;eP(tn[i].x,tn[i].y,col,a*g);if(oral)eP(tn[i].x+Math.sin(t*2+i)*1.1,tn[i].y,col,a*.5*g);if(!wk&&R()<.012)eP(tn[i].x,tn[i].y,[255,255,255],1)}});
  const[lx2,ly2]=RT(0,-ry*.4);L(lx2,ly2,(wk?30:52)+(h.zap||0)*120,wk?[220,70,60]:col,(wk?.25:.5)+(h.zap||0))}

/* ---------- 小魚：少し大きく、見つけやすく ---------- */
function drawMinnow2(h,mode){const wk=mode==='frail'||mode==='down',d=Math.cos(h.ang||0)>=0?1:-1,x=Math.round(h.x),y=Math.round(h.y),tl=Math.sin(t*(wk?2:9)+h.ph)>0?1:0;
  const B=wk?[186,126,120]:[200,212,222],BK=wk?[130,84,84]:[96,116,140],BE=wk?[220,170,160]:[238,242,246],FN=wk?[150,96,96]:[150,170,190];
  for(let i=-3;i<=3;i++){aP(x+i*d,y,B);aP(x+i*d,y+1,BE)}for(let i=-2;i<=2;i++)aP(x+i*d,y-1,BK);aP(x+4*d,y,B);aP(x+4*d,y+1,BE);aP(x-1*d,y-2,FN);aP(x,y-2,FN);
  {/* 尾びれ：4列の細かい波。泳ぐ速さに合わせて振りが大きく・速くなる */const sp=Math.min(1.6,Math.hypot(h.vx||0,h.vy||0)+.3),fq=wk?2:15+sp*6,am=wk?.4:.6+sp*.6;
   for(let i=0;i<4;i++){const o=Math.round(Math.sin(t*fq+h.ph-i*1.05)*am*(1+i*.45)),sw=[1,1,2,2][i],cx=x-(4+i)*d;aP(cx,y+o,FN);aP(cx,y+o-sw,FN);aP(cx,y+o+sw,i<2?FN:[FN[0]*.8,FN[1]*.8,FN[2]*.8])}}
  aP(x+3*d,y,[20,20,26]);eP(x+3*d,y-1,[255,255,255],.15);
  if(wk){eP(x,y,[255,80,60],.35+.25*Math.sin(t*2+h.ph));L(x,y,22,[255,70,55],.25)}}

/* ---------- リュウグウノツカイ：銀の長い帯、赤い背びれと冠 ---------- */
function oarChain(h,dt){const N=36,SG=1.6;if(!h.ch){h.ch=[];const a=h.ang||0;for(let i=0;i<N;i++)h.ch.push({x:h.x-Math.cos(a)*i*SG,y:h.y-Math.sin(a)*i*SG})}
  const wk=h.isFrail,sl=h.slapT>0?Math.sin((.45-h.slapT)/.45*Math.PI):0;h.ch[0].x=h.x;h.ch[0].y=h.y;
  for(let i=1;i<N;i++){const p=h.ch[i-1],q=h.ch[i];if(wk)q.y+=.04;let ex=q.x-p.x,ey=q.y-p.y;const el=Math.hypot(ex,ey)||1;ex/=el;ey/=el;
    const th=Math.sin(t*(wk?1:2.6)-i*.32+h.ph)*.05*(i/N)+sl*(i/N)*(i/N)*.5*(h.slapS||1),c=Math.cos(th),s=Math.sin(th),nx=ex*c-ey*s,ny=ex*s+ey*c;q.x=p.x+nx*SG;q.y=p.y+ny*SG}}
function drawOar(h,mode){const wk=mode==='frail'||mode==='down';h.isFrail=wk;oarChain(h);const ch=h.ch,N=ch.length,tt=t+h.ph;
  const SV=wk?[184,150,148]:[206,212,222],BE=wk?[214,190,186]:[236,240,246],BA=wk?[140,110,110]:[124,140,166],SPt=wk?[110,86,86]:[96,104,130],RD=wk?[180,90,86]:[232,58,62],RD2=wk?[150,70,70]:[180,36,44];
  let sx=0;for(let i=0;i<6;i++)sx+=ch[i].x-ch[i+1].x;const sg=sx>=0?1:-1;
  for(let i=0;i<N-1;i++){const p=ch[i],q=ch[i+1];let tx=p.x-q.x,ty=p.y-q.y;const tl=Math.hypot(tx,ty)||1;tx/=tl;ty/=tl;const ux=ty*sg,uy=-tx*sg;// 上側の向き
    const T=i<2?2.6+i*.6:Math.max(.7,3.6*(1-(i-2)/(N-2))+.4);
    for(let s=0;s<1;s+=.5){const cx2=p.x+(q.x-p.x)*s,cy2=p.y+(q.y-p.y)*s;
      for(let j=-T;j<=T;j+=.5){const e=j/T;let c=e<-.5?BA:e>.4?BE:SV;if(e<.2&&e>-.5&&h1(i*13+((j*2)|0))>.8)c=SPt;aP(cx2-ux*j,cy2-uy*j,c)}
      // 背びれ（赤い筋がならぶ）
      const fh=i<2?0:(1.8+Math.sin(i*.9-tt*4)*.6)*(1-i/N*.4);for(let k=1;k<=fh;k+=.5)aP(cx2-ux*(-T-k),cy2-uy*(-T-k),(i+((k*2)|0))%3===0?RD2:RD)}}
  // 頭の冠（後ろへなびく赤い長い条）と腹びれの長い糸
  const hd=ch[0],nx=ch[1];let hx=hd.x-nx.x,hy=hd.y-nx.y;const hl=Math.hypot(hx,hy)||1;hx/=hl;hy/=hl;const ux=hy*sg,uy=-hx*sg;
  for(let r=0;r<5;r++){let px=hd.x+ux*(-3)-hx*r*.8,py=hd.y+uy*(-3)-hy*r*.8;const L0=8+r*1.6;for(let k=0;k<L0;k++){const w=Math.sin(tt*3+k*.4+r)*.25;px+=-hx*.8+ux*(-.55+w);py+=-hy*.8+uy*(-.55+w);aP(px,py,k>L0-2?RD2:RD)}if(!wk)eP(px,py,[255,120,110],.25)}
  for(const o of[0,1]){let px=hd.x-ux*2.6-hx*(2+o),py=hd.y-uy*2.6-hy*(2+o);for(let k=0;k<16;k++){const w=Math.sin(tt*2+k*.3+o)*.3;px+=-hx*.9-ux*(.25+w);py+=-hy*.9-uy*(.25+w);aP(px,py,RD)}aP(px+ux,py+uy,RD2);aP(px-ux,py-uy,RD2)}
  aP(hd.x+hx*.5-ux*.6,hd.y+hy*.5-uy*.6,[14,14,18]);eP(hd.x+hx*.5-ux*.6,hd.y+hy*.5-uy*.6,[230,240,255],.15);
  if(!wk)L(hd.x,hd.y,40,[210,220,240],.14)}

/* ---------- 深海ザメ：ずんぐりした暗い体、緑に光る目、腹の小さな発光点 ---------- */
const SKG=new Array(70*36);
function drawShark(h,mode){const gw=70,gh=36,ox=36,oy=18;SKG.fill(null);const S=(x,y,c)=>{x=Math.round(x)+ox;y=Math.round(y)+oy;if(x>=0&&y>=0&&x<gw&&y<gh)SKG[y*gw+x]=c};
  const wk=mode==='frail'||mode==='down',tt=t+h.ph,sp=Math.min(1.5,Math.hypot(h.vx||0,h.vy||0)),bite=h.biteT>0?Math.sin((.4-h.biteT)/.4*Math.PI):(h.bite||0);
  const BK=wk?[110,80,80]:[58,58,68],BM=wk?[140,106,104]:[84,84,96],BE=wk?[170,140,136]:[128,128,140],FN=wk?[96,70,72]:[44,44,54],HI=wk?[180,150,146]:[110,112,128];
  const ctr=x=>x<4?Math.sin(tt*(wk?1:2.2+sp*2)-x*.16)*Math.pow((4-x)/30,1.4)*(wk?1:3.2):0;
  const th=x=>x>16?5.4*Math.sqrt(Math.max(0,1-((x-16)/7)**2)):x>-6?5.4+(x>8?0:Math.sin((x+6)/14*Math.PI)*.6):Math.max(1.2,5.4*(1-(-6-x)/18));
  for(let x=-24;x<=23;x++){const T=th(x),c0=ctr(x);for(let y=-T;y<=T;y+=.5){const e=y/T;let c=e<-.3?BK:e<.4?BM:BE;if(e<-.75)c=mix(BK,HI,.3);if(h2(x*5,(y*2)|0)>.93)c=FN;
    if(x>14&&x<22&&y>2.2&&y<3.2+bite*2.5)c=bite>.2?[30,10,14]:FN;S(x,y+c0,c)}}
  // えらの切れ目
  for(let k=0;k<5;k++)for(let y=-2;y<=2;y++)S(9+k*1.2,y+.5,FN);
  // 背びれ2つ・胸びれ・尾びれ（上が長い）
  for(let i=0;i<5;i++)for(let j=0;j<=i;j++)S(-2-i*.6+j*.3,-th(-2)-5+i,FN);
  for(let i=0;i<4;i++)for(let j=0;j<=i;j++)S(-14-i*.5,ctr(-14)-th(-14)-4+i,FN);
  for(let i=0;i<8;i++){const w=2-i*.2;for(let j=0;j<w;j+=.5)S(10-i*.8+j,4+i*.6+j*.3,FN)}
  const tc=ctr(-24);for(let i=0;i<14;i++){S(-24-i*.75,tc-i*.6,FN);S(-24-i*.75,tc-i*.6+1,FN);if(i<6){S(-24-i*.6,tc+i*.55,FN)}}
  // 歯
  if(bite>.2)for(let x=15;x<=21;x+=2){S(x,2.6,[230,230,220]);S(x,3.4+bite*2,[220,220,210])}
  const flip=faceFlip(h);rasterRot(h.x,h.y,h.ang||0,flip,gw,gh,ox,oy,SKG);
  const[ex,ey]=L2W(h,17,-1.4,flip);aP(ex,ey,[10,30,20]);eP(ex,ey,wk?[220,70,60]:[120,255,170],wk?.4:.9);eP(ex+.6,ey,wk?[200,60,50]:[90,220,150],.4);
  if(!wk)for(let k=0;k<7;k++){const[px,py]=L2W(h,-14+k*4,4.2,flip);eP(px,py,[90,170,255],.18+.12*Math.sin(t*2+k))}
  if(!wk)L(ex,ey,16,[120,255,170],.25)}

/* ---------- 敵・野生の生き物 ---------- */
function beast(kind,x,y,o={}){const b={kind,x,y,vx:0,vy:0,ang:R()*6.283,hp:{shark:2,gsquid:3,oar:1}[kind]||1,hx:x,hy:y,ph:R()*6,st:'roam',t:0,tx:x,ty:y,hurtT:0,cd:0,R:o.R||180,...o};b.dir=Math.cos(b.ang)<0?-1:1;beasts.push(b);return b}
// 深海の序盤：サメ・リュウグウノツカイ（野生）／衰弱体のリュウグウノツカイとシーラカンス
beast('shark',620,2250,{R:220});beast('oar',380,2150,{R:160});beast('oar',760,1950,{R:200});
frailAt('oar',330,2380,-.3);frails[frails.length-1].key=true;
/* 弱った赤いシーラカンスは、深海の水面（湖）を通ったあとに初めて現れる */
{const _u0=update;let coelGone=false;{const _p0=possess;possess=function(c){if(c&&c.first)coelGone=true;return _p0.apply(this,arguments)}}update=function(dt){_u0(dt);if(G.descended&&!coelGone&&state==='play'&&!frails.some(c=>c.first)){frailAt('coel',160,floorBelow(160,2420)-8,0);const c=frails[frails.length-1];c.key=true;c.first=true}}}
// 森の奥と庭：サメ、庭の骨のまわりを泳ぐダイオウイカ
// 瀕死ではない野生のシーラカンス：各エリアをゆっくり泳ぐ（襲ってこない）
for(const[x0,x1,y0,y1]of[[60,900,1800,2400],[460,860,2560,3040],[330,900,3150,3540],[770,1300,3220,3730],[930,1800,4160,4440],[1700,2300,3660,4000],[1350,1950,3360,3540]]){const[cx2,cy2]=freeSpot(x0,x1,y0,y1);beast('coel',cx2,cy2,{R:170})}
beast('shark',1132,4018,{R:50});beast('shark',1500,4300,{R:260});beast('gsquid',1240,4380,{R:300});
function beastUpdate(dt){if(state!=='play'&&state!=='bossIntro')return;const P=host;
  for(const b of beasts){b.t+=dt;b.hurtT=Math.max(0,b.hurtT-dt);b.cd=Math.max(0,b.cd-dt);b.bite=Math.max(0,(b.bite||0)-dt*2.5);if(b.grabT!==undefined)b.grabT+=dt;if(b.kind==='scrab'){scrabStep(b,dt,P);continue}
    const dP=P?Math.hypot(P.x-b.x,P.y-b.y):1e9,hostile=(b.kind==='shark'&&P&&P.kind!=='shark')||(b.kind==='gsquid'&&P&&(!isSquid(P)||b.prov));
    /* 深海のサメ（ラブカ）の突進：少しその場で止まってプレイヤーの方を向き、歯が光った瞬間にまっすぐ猛ダッシュして噛みつく */
    if(b.kind==='shark'&&b.y>=2500&&(b.st==='wind'||b.st==='dash')){
      if(!P||!hostile||(b.st==='wind'&&dP>300)){b.st='roam';b.t=0;b.cd=1}
      else if(b.st==='wind'){b.wt=(b.wt||0)+dt;b.vx*=.88;b.vy*=.88;
        if(b.wt<.75){const aim=Math.atan2(P.y-b.y,P.x-b.x);let da=aim-(b.ang||0);while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;b.ang=(b.ang||0)+da*.16;b.dAng=b.ang}
        else{b.bite=1;b.glowed=true}
        if(!solid(b.x+b.vx,b.y))b.x+=b.vx;if(!solid(b.x,b.y+b.vy))b.y+=b.vy;
        if(b.wt>=1.05){b.st='dash';b.dt=0;b.glowed=false}
        b.dir=Math.cos(b.ang)<0?-1:1;continue}
      else{b.dt=(b.dt||0)+dt;b.bite=1;const ca=Math.cos(b.dAng),sa=Math.sin(b.dAng);b.ang=b.dAng;b.vx=ca*3.4;b.vy=sa*3.4;
        let end=b.dt>.6;
        if(solid(b.x+ca*12,b.y+sa*12))end=true;else{b.x+=b.vx;b.y+=b.vy}
        if(P&&dP<24&&inv<=0){hitHost(b,1);end=true}
        if(end){b.st='roam';b.t=0;b.cd=2.6;b.vx*=.15;b.vy*=.15;b.wt=0}
        b.dir=Math.cos(b.ang)<0?-1:1;continue}}
    let sp=b.kind==='oar'?.25:.45,ax=0,ay=0;
    if(b.st==='flee'){if(P){ax=(b.x-P.x)/(dP||1);ay=(b.y-P.y)/(dP||1)}sp=.9;if(b.t>2.5){b.st='roam';b.t=0}}
    else if(hostile&&dP<(b.kind==='gsquid'?130:150)&&Math.hypot(P.x-b.hx,P.y-b.hy)<b.R+120&&b.cd<=0){b.st='chase';ax=(P.x-b.x)/dP;ay=(P.y-b.y)/dP;sp=b.kind==='gsquid'?.7:.95;
      if(b.kind==='shark'&&b.y>=2500){sp=.6;if(dP<130){b.st='wind';b.wt=0;b.glowed=false;b.vx*=.3;b.vy*=.3}}
      if(b.kind==='shark'&&dP<20&&inv<=0){b.bite=1;hitHost(b,1);b.cd=2.2;b.st='flee';b.t=1}
      if(b.kind==='gsquid'&&dP<56&&b.grabT===undefined){b.grabT=0}}
    else{b.st='roam';if(Math.hypot(b.tx-b.x,b.ty-b.y)<14||b.t>6){b.t=0;for(let k=0;k<20;k++){const a=R()*6.283,r=R()*b.R,x=b.hx+Math.cos(a)*r,y=b.hy+Math.sin(a)*r*(b.kind==='oar'?1.4:.6);if(!solid(x,y)&&!solid(x,y-10)&&!solid(x,y+10)){b.tx=x;b.ty=y;break}}}
      const dx=b.tx-b.x,dy=b.ty-b.y,d=Math.hypot(dx,dy)||1;ax=dx/d;ay=dy/d}
    // ダイオウイカの捕まえ攻撃：触腕を広げて閉じる
    if(b.kind==='gsquid'&&b.grabT!==undefined){if(b.grabT>.35&&b.grabT<.45&&P&&(!isSquid(P)||b.prov)&&dP<64&&inv<=0){hitHost(b,1);P.vx+=(b.x-P.x)/(dP||1)*1.5;P.vy+=(b.y-P.y)/(dP||1)*1.5}if(b.grabT>1){b.grabT=undefined;b.cd=3;b.st='flee';b.t=1.2}}
    b.vx+=ax*sp*.06;b.vy+=ay*sp*.06;b.vx*=.95;b.vy*=.95;
    const nx=b.x+b.vx*2*4,ny=b.y+b.vy*2*4;if(solid(nx,b.y)){b.vx*=-.5;b.t=9}if(solid(b.x,ny)){b.vy*=-.5;b.t=9}
    if(!solid(b.x+b.vx,b.y))b.x+=b.vx;if(!solid(b.x,b.y+b.vy))b.y+=b.vy;
    steerAng(b,b.kind==='oar'?.06:.07);b.dir=Math.cos(b.ang)<0?-1:1}
  realmCrabs(dt);abilityHits()}
function hitHost(b,dmg){if(!host)return;inv=1.4;host.hp-=dmg;host.rg=0;const q=Math.hypot(host.x-b.x,host.y-b.y)||1;host.vx+=(host.x-b.x)/q*2.6;host.vy+=(host.y-b.y)/q*2.6;flash=.6;flc=[255,80,80];shake=Math.max(shake,7);tone(120,.5,.2,'square',50);if(host.hp<=0)hostDown()}
function beastDraw(){for(const b of beasts){if(!vis(b.x,b.y,90))continue;if(b.hurtT>0&&Math.sin(t*40)>0)continue;drawCreature(b,'beast')}
  crabsDraw()}

/* ---------- タカアシガニ：細く長い脚で海底を歩く（害はない） ---------- */
const SCRABS=[];
function scrab(x,y,s=1){let fy=y;for(let k=-40;k<80;k++)if(!solidM(x,y+k-1)&&solidM(x,y+k)){fy=y+k;break}SCRABS.push({x,y:fy,fy,vx:(R()<.5?-1:1)*.1*s,ph:R()*6,s,turn:0})}
for(const[x,y]of[[160,2440],[360,2440],[860,2440],[980,4540],[1380,4560],[1640,4560],[1600,3520]])scrab(x,y,.9+R()*.35);
function floorNear(x,y){for(let k=-24;k<40;k++)if(solidM(x,y+k)&&!solidM(x,y+k-1))return y+k;return null}
function realmCrabs(dt){for(const c of SCRABS){if(c.kind)continue;if(!vis(c.x,c.y,400))continue;c.ph+=dt*(1.3+Math.abs(c.vx)*6);if(R()<.002)c.vx=-c.vx;
  const nx=c.x+c.vx,f=floorNear(nx,c.fy);if(f===null||Math.abs(f-c.fy)>6||solidM(nx+Math.sign(c.vx)*14,f-10)){c.vx=-c.vx}else{c.x=nx;c.fy+=(f-c.fy)*.2}}}
function crabsDraw(){for(const c of SCRABS){if(c.kind)continue;if(!vis(c.x,c.fy,80))continue;const s=c.s,by=c.fy-12*s,bx=c.x,d=c.vx>=0?1:-1,
    LG=[206,92,56],LD=[150,58,38],LJ=[246,236,220],BD=[212,96,58],BDd=[156,62,40],BL=[236,140,98];
  /* 脚：細く長い。ひざの白い帯が目印。4対 */
  for(let k=0;k<4;k++)for(const sd of[-1,1]){const ph=c.ph+k*1.6+(sd>0?Math.PI:0),st=Math.sin(ph),lift=Math.max(0,Math.cos(ph))*3,span=(15+k*3.5-(k===3?3:0))*s,
      rx=bx+sd*(3+k*.6)*s,ry=by+1+k*.3,kx=rx+sd*span*.5,ky=by-(10-k)*s,fx=rx+sd*span*1.05+st*3*s,fyy=c.fy-lift;
    line(rx,ry,kx,ky,(x,y)=>aP(x,y,LG));line(kx,ky,fx,fyy,(x,y)=>aP(x,y,LD));
    aP(kx,ky,LJ);aP(kx,ky+1,LJ);aP((kx+fx)/2,(ky+fyy)/2,LJ);aP(fx,fyy,[250,244,230])}
  /* ハサミ脚：体の何倍も長く、前へ大きく伸びる（タカアシガニの特徴） */
  for(const sd of[-1,1]){const sw=Math.sin(c.ph*.5+sd)*1.2,sx=bx+sd*5*s,sy=by-1*s,ex=bx+sd*(30*s)+d*4,ey=by-9*s+sw,mx=bx+sd*(14*s)+d*2,my=by-12*s;
    line(sx,sy,mx,my,(x,y)=>{aP(x,y,BD);aP(x,y+1,BDd)});line(mx,my,ex,ey,(x,y)=>{aP(x,y,BD);aP(x,y+1,BDd)});
    aP(mx,my,LJ);aP((mx+ex)/2,(my+ey)/2,BL);
    /* 細長いはさみ：二股 */
    line(ex,ey,ex+sd*5,ey+3,(x,y)=>aP(x,y,LJ));line(ex,ey,ex+sd*5,ey-1,(x,y)=>aP(x,y,BDd));aP(ex+sd*5,ey+3,[250,244,230])}
  /* こうら：洋なし形（前がせまく後ろが広い）・縁のとげ・白い点 */
  for(let dy=-6;dy<=4;dy++){const w=(dy<-2?3.2+(dy+6)*.7:6.2-(dy-(-2))*.5)*s;for(let dx=-Math.ceil(w);dx<=Math.ceil(w);dx++){if(Math.abs(dx)>w)continue;const e=Math.abs(dx)/w,col=dy<-3?mix(BD,BL,.4):dy>2?BDd:e>.8?BDd:(h1(dx*7+dy*13+c.s*99)>.9?LJ:BD);aP(bx+dx,by+dy*s*.8,col)}}
  for(const dx of[-5,-3,3,5])aP(bx+dx*s,by-1*s,LJ);for(const dx of[-6,-4,4,6])aP(bx+dx*s,by+1*s,BDd);
  aP(bx,by-6*s,LJ);aP(bx-2,by-7*s,BD);aP(bx+2,by-7*s,BD);aP(bx-2,by-8*s,[20,20,20]);aP(bx+2,by-8*s,[20,20,20])}}

/* ---------- 魚の群れ（種類を増やす） ---------- */
const FISH2={
  h(f){const d=f.vx>=0?1:-1,x=Math.round(f.x),y=Math.round(f.y);// ハダカイワシ風の銀の手斧魚
    for(let i=-1;i<=1;i++){aP(x+i*d,y-1,[150,160,176]);aP(x+i*d,y,[214,220,230]);aP(x+i*d,y+1,[230,236,242])}aP(x,y+2,[214,220,230]);aP(x-2*d,y,[150,160,176]);aP(x-3*d,y-1,[130,140,156]);aP(x-3*d,y+1,[130,140,156]);aP(x+d,y-1,[20,20,26]);
    eP(x,y+2,[110,190,255],.4+.3*Math.sin(t*2+f.bl));eP(x-d,y+1,[110,190,255],.3)},
  k(f){const d=f.vx>=0?1:-1,x=Math.round(f.x),y=Math.round(f.y);// 発光点の並ぶ黒い魚
    for(let i=-3;i<=2;i++){aP(x+i*d,y,[40,44,58]);if(i>-3&&i<2)aP(x+i*d,y-1,[30,32,44])}aP(x-4*d,y-1,[34,36,48]);aP(x-4*d,y+1,[34,36,48]);aP(x+2*d,y-1,[200,210,220]);
    for(let i=-2;i<=1;i++)eP(x+i*d,y+1,[120,200,255],.35+.35*Math.max(0,Math.sin(t*3+i+f.bl)))},
  r(f){const d=f.vx>=0?1:-1,x=Math.round(f.x),y=Math.round(f.y);// 赤い小魚
    for(let i=-2;i<=2;i++){aP(x+i*d,y,[210,70,62]);aP(x+i*d,y+1,[236,140,120])}for(let i=-1;i<=1;i++)aP(x+i*d,y-1,[150,40,40]);aP(x-3*d,y-1,[180,50,50]);aP(x-3*d,y+1,[180,50,50]);aP(x+2*d,y,[20,10,10])}};
{const add=(x0,x1,y0,y1,n,k)=>{const[x,y]=freeSpot(x0,x1,y0,y1);schools.push(school(x,y,n,k))};
  add(60,440,1800,2300,22,'h');add(500,900,1750,2200,16,'k');add(100,400,2200,2420,14,'r');add(600,880,2150,2420,18,'h');
  add(480,840,2550,3050,14,'k');add(760,1280,3200,3500,16,'r');add(900,1300,3500,3760,12,'h');
  add(1380,1900,3420,3500,14,'s2');add(1700,2300,3700,4000,12,'k');add(800,1300,4200,4450,20,'h');add(1300,1800,4200,4450,16,'r');add(150,600,3700,3900,10,'k')}
