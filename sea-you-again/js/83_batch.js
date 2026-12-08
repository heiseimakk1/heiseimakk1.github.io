/* ---------- まとめの修正（83）
   ①ボス扉のランプ＝置いたクリスタルの数 ②小部屋でカメラが扉を映す ③ソウルイーター気絶の黄色い点滅（発光器官そのもの）
   ④頭骨（持てる物） ⑤2周目のアンモナイト（宿主） ⑥シーラカンスの体力 ---------- */

/* ===== ⑥ シーラカンスの体力を少し多めに（6→8） ===== */
HD.coel.hp=8;HPMAX.coel=8;

/* ===== ① ボスの扉の3つのランプ：光るのは「台座に置いたクリスタルの数」（電気の扉などでは光らない） ===== */
{const _u=update;update=function(dt){_u.apply(this,arguments);
  const d=G.doors.D3;if(!d||LAMP.on||(d.open||0)>0)return;
  const n=G.sockets.filter(s=>s.filled&&s.door!=='D3').length;/* 石扉・左の扉の台座 */
  LAMP.n=Math.min(2,n);for(let i=0;i<3;i++)if(i>=LAMP.n)LAMP.lv[i]=Math.max(0,LAMP.lv[i]-dt*2)}}

/* ===== ② 扉の前の左右の小部屋：扉側へ体を寄せると、カメラが扉（3つの菱形）の方へ寄る ===== */
{const _u=update;update=function(dt){_u.apply(this,arguments);
  if(state!=='play')return;const P=host||soul;if(!P||P.y<3985||P.y>4105)return;
  let want=null,w=0;
  if(P.x>496&&P.x<650){w=clamp((572-P.x)/46,0,1);want=Math.max(370-W*.3,P.x-W+36)}/* 右の小部屋：左へ寄せたとき */
  else if(P.x>100&&P.x<248){w=clamp((P.x-196)/46,0,1);want=Math.min(370-W*.7,P.x-36)}/* 左の小部屋：右へ寄せたとき */
  if(want===null||w<=0)return;
  camX+=(clamp(want,0,WW-W)-camX)*w*.22}}

/* ===== ③ ソウルイーターの気絶：もとの発光器官そのものが黄色になって、はげしく点滅する ===== */
{const _dl=drawLevi;drawLevi=function(B){
  if(!(BOSS.on&&BOSS.mode==='stun'&&BOSS.stun>0&&B&&B.fill))return _dl.apply(this,arguments);
  const bl=.5+.5*Math.sin(t*13),k=.25+1.5*bl,_e=eP,n0=lights.length;
  eP=function(x,y,c,a){if(a<0)return _e(x,y,c,a);return _e(x,y,[255,205+40*bl|0,30+60*bl|0],a*k)};
  try{return _dl.apply(this,arguments)}finally{eP=_e;for(let i=n0;i<lights.length;i+=5){lights[i+3]=[255,205,40];lights[i+4]*=k}}}}

/* ===== ④ 人の頭骨：目立つ形と位置に置く。カニ・ダイオウイカ・アンモナイトが持てる ===== */
{const x=1838,y=gFloor(x)-10;const o=OBJ({kind:'skull',x,y,r:8});o.skull=true}
{const _cc=canCarry;canCarry=function(h,o){if(o&&o.kind==='skull')return!!h&&(h.kind==='scrab'||h.kind==='gsquid'||h.kind==='ammo');return _cc.apply(this,arguments)}}
REACH.scrab=24;
function drawSkull(o){const x=Math.round(o.x),y=Math.round(o.y),pu=.5+.5*Math.sin(t*1.6+o.x),B=[238,232,212],B2=[196,188,166],B3=[140,132,116],DK=[22,18,18],a=o.held?-.25:0;
  for(let dy=-9;dy<=7;dy++)for(let dx=-9;dx<=9;dx++){let c=null;
    if(dy<=2){if((dx/9)**2+((dy+3)/6.4)**2<=1)c=dy<-4?B:dx>3?B2:B}
    else if(dy<=4){if(Math.abs(dx)<=5)c=B2}
    else if(dy<=7){if(Math.abs(dx)<=4)c=B3}
    if(!c)continue;aP(x+dx,y+dy,c)}
  for(let dy=-2;dy<=1;dy++){for(const ex of[-5,-4,-3,3,4,5])aP(x+ex,y+dy,DK)}/* 大きな目のくぼみ */
  aP(x-1,y+2,DK);aP(x,y+2,DK);aP(x+1,y+2,DK);aP(x,y+3,DK);                    /* 鼻 */
  for(let k=-4;k<=4;k++)aP(x+k,y+5,k%2?B:DK);                                  /* 歯 */
  aP(x-6,y-3,B3);aP(x-7,y-4,B3);aP(x+2,y-7,B3);aP(x+3,y-6,B3);               /* ひび */
}
{const _d=drawObj1;drawObj1=function(o){if(o.kind!=='skull')return _d.apply(this,arguments);
  if(!vis(o.x,o.y,40))return;const nk=olNear(o.x,o.y,120),hk=!o.placed&&(nk>0||o.held||(o.hint||0)>.02);
  if(hk)olBegin();try{drawSkull(o)}finally{if(hk)olEnd([110,200,255],(1.3+.5*Math.sin(t*3))*(o.held?1:nk)+1.2*(o.hint||0))}}}

/* ===== ⑤ アンモナイト：2周目にランダムで現れる、乗り移れる生き物（小さいイカと同じ「つかむ」能力） ===== */
HD.ammo={hp:6,ac:.05,dm:.955,bx:14,by:11,ab:'grab',cd:.7};HPMAX.ammo=6;FR.ammo=14;REACH.ammo=34;ALT_REACH.ammo=30;
{const _cc=canCarry;canCarry=function(h,o){if(h&&h.kind==='ammo'&&o&&!o.pillar&&!o.placed&&!o.dead)return true;return _cc.apply(this,arguments)}}
function drawAmmo(c,mode){const wk=mode==='frail'||mode==='down',a=c.ang!==undefined?c.ang:((c.dir||1)<0?Math.PI:0),cs=Math.cos(a),sn=Math.sin(a),fl=cs<0?-1:1,tt=t+(c.ph||0),
    sp=Math.min(1,Math.hypot(c.vx||0,c.vy||0)*1.6),x=c.x,y=c.y,S=c.sc||1.8,V=c.v||'C',ex=c.atkT>0?Math.sin(Math.PI*(1-c.atkT/.55)):0,ST=.5,
    BD=wk?[168,118,108]:[226,146,92],BD2=wk?[128,88,82]:[184,106,62],SP=wk?[196,160,150]:[246,222,182],HO=wk?[120,70,62]:[150,72,48],HO2=wk?[92,52,48]:[108,48,36],ORG=[150,240,255];
  const Wp=(u,v)=>[x+(u*cs-v*fl*sn)*S,y+(u*sn+v*fl*cs)*S];
  const hsv=(h,s2,v2)=>{h=((h%1)+1)%1;const k=h*6|0,f=h*6-k,p=v2*(1-s2),q=v2*(1-f*s2),u=v2*(1-(1-f)*s2),m=[[v2,u,p],[q,v2,p],[p,v2,u],[p,q,v2],[u,p,v2],[v2,p,q]][k%6];return[m[0]*255|0,m[1]*255|0,m[2]*255|0]};
  const gl=(u,v,k,col)=>{const p=Wp(u,v);eP(p[0],p[1],col||ORG,k);eP(p[0]+1,p[1],col||ORG,k*.35);eP(p[0],p[1]+1,col||ORG,k*.35)};
  /* 触手：太くて斑点がある。10本が前へ。先が光る。攻撃では前へのびる */
  for(let i=0;i<10;i++){const sv=(i-4.5)*.95,L2=Math.round((8+(i%3)*1.5)*(1+.3*ex));let px=Wp(9,sv*.4),k0=0;
    for(let j=1;j<=L2;j++){const sw=Math.sin(tt*(wk?1:3)-j*.5+i)*(1+sp*1.2)*(j/L2)*(1-.7*ex),q=Wp(9+j*1.1,sv*.4+sv*.12*j+sw);
      line(px[0],px[1],q[0],q[1],(X,Y)=>{aP(X,Y,j>L2-3?SP:BD);aP(X,Y+1,BD2)});if((j+i)%4===0)aP(q[0],q[1],SP);px=q}
    if(!wk&&V!=='A'){const pu=Math.max(0,Math.sin(tt*2.2-i*.7));eP(px[0],px[1],ORG,.35+.65*pu);L(px[0],px[1],7,ORG,.08*pu)}}
  /* 殻：本物のアンモナイトの形。外へいくほど管が太くなる「対数らせん」を、約2.5回巻いた平たい殻。最後の巻きが一番大きく、開口部（切り口）がまえ下を向く。リブ（横筋）が管をよこぎる */
  const T=15.4,AEND=Math.PI/2-.5,E2=.1181,RC_T=11.5,R0=RC_T*Math.exp(-E2*T),WC=.37,TW=6.2832,A0=[.2,.4],CX=A0[0]-RC_T*Math.cos(AEND),CY=A0[1]-RC_T*Math.sin(AEND),RR=RC_T*(1+WC)+1;
  for(let dy=-RR;dy<=RR;dy+=ST)for(let dx=-RR;dx<=RR;dx+=ST){const rr=Math.hypot(dx,dy);if(rr>RR)continue;const ang=Math.atan2(dy,dx);let bt=-1,bd=0;
    for(let k=-5;k<=5;k++){const tt2=AEND+T-ang+TW*k;if(tt2<0||tt2>T||tt2<bt)continue;const rc=R0*Math.exp(E2*tt2),d=(rr-rc)/(WC*rc);if(d>-1&&d<1){bt=tt2;bd=d}}
    if(bt<0)continue;
    const h=Math.sqrt(1-bd*bd),rp=bt*26/TW+bd*.7,rib=Math.pow(.5+.5*Math.cos(TW*rp),1.1),edge=Math.abs(bd)>.86;let col;
    if(edge)col=wk?[70,50,44]:[74,58,42];
    else{const dk=wk?[110,80,70]:[112,94,68],lt=wk?[204,170,152]:[226,204,160];col=mix(dk,lt,Math.min(1,.1+.36*h+.62*rib*h));
      if(!wk){const ir=hsv(bt*.05+bd*.08+Math.sin(tt*.5+bt)*.04,.5,.97);col=mix(col,ir,.2*h*(.35+.65*rib))}}
    const p=Wp(CX+dx,CY+dy);aP(p[0],p[1],col);
    if(!wk&&!edge&&h>.6&&rib>.8)eP(p[0],p[1],hsv(bt*.05+bd*.08,.5,1),.07+.05*Math.sin(tt*1.5+bt))}
  /* 殻の発光（A・C）：らせんの管に沿って、光の粒が内から外へ走る */
  if(!wk&&V!=='B')for(let k=0;k<30;k++){const t2=(k+.5)/30*T,rc=R0*Math.exp(E2*t2),a2=AEND+T-t2,f=Math.max(0,Math.sin(tt*1.8-k*.45));gl(CX+Math.cos(a2)*rc,CY+Math.sin(a2)*rc,.12+.7*f)}
  /* 体は、殻の開口部（切り口）から前へ出てくる */
  for(let dy=-3.6;dy<=3.6;dy+=ST)for(let dx=-.6;dx<=10;dx+=ST){if((dx-4.6)**2/30+dy*dy/17>1)continue;const p=Wp(dx+.2,dy-.2),sp2=h1((dx*7|0)*31+(dy*7|0)*17)>.93;aP(p[0],p[1],sp2?SP:dy<-1.2?BD:BD2)}
  /* ずきん（頭の上のかたい皮のふた。殻の口にふたをする） */
  for(let dy=-2.6;dy<=.2;dy+=ST)for(let dx=-.4;dx<=7.4;dx+=ST){if((dx-3.2)**2/22+(dy+1.3)**2/2.6>1)continue;const p=Wp(dx+.2,dy-2.1);aP(p[0],p[1],dy<-1.4?HO:HO2)}
  /* 切り口のふち：クリーム色。体のつけ根をたてに囲む */
  for(let k=-1;k<=1;k+=.07){const q=Wp(A0[0]-k*WC*RC_T*Math.cos(AEND)+.2,A0[1]-k*WC*RC_T*Math.sin(AEND));aP(q[0],q[1],[238,216,172]);const q2=Wp(A0[0]-k*WC*RC_T*Math.cos(AEND)-.5,A0[1]-k*WC*RC_T*Math.sin(AEND));aP(q2[0],q2[1],[132,100,64])}
  /* 目 */
  {const e=Wp(7.4,-.9);for(const[ox,oy]of[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]])aP(e[0]+ox,e[1]+oy,[236,238,230]);aP(e[0],e[1],[14,16,22]);aP(e[0]+1,e[1],[14,16,22]);aP(e[0],e[1]+1,[14,16,22]);
    if(!wk&&V!=='A')for(let k=0;k<8;k++){const th=k*.785;eP(e[0]+Math.cos(th)*3.4,e[1]+Math.sin(th)*3.4,ORG,.22+.2*Math.sin(tt*2+k))}}
  /* 体の横の発光点：頭から切り口のほうへ、順番にともる */
  if(!wk&&V!=='A')for(let k=0;k<4;k++){const f=Math.max(0,Math.sin(tt*2.4-k*.9));gl(8-k*1.7,3.2,.2+.7*f);gl(8-k*1.7,-2.2,.1+.35*f)}
  if(!wk)L(x,y,34,[255,215,170],.42)}
{const _dc=drawCreature;drawCreature=function(c,m){if(c.kind==='ammo'){drawAmmo(c,m);return}_dc.apply(this,arguments)}}
{const _hA=hostAnim;hostAnim=function(h,dt){if(h.kind!=='ammo')return _hA.apply(this,arguments);
  steerAng(h,.07,h.held?Math.PI:0);h.grabT=(h.grabT===undefined?9:h.grabT)+dt;const a=h.ang||0;let ext=0;
  if(h.atkT>0){h.atkT=Math.max(0,h.atkT-dt);ext=Math.sin(Math.PI*(1-h.atkT/.55));if(!h.atkGrab&&h.atkT<.36){h.atkGrab=true;if(h===host&&!h.held)doGrab()}}
  h.gx=h.x+Math.cos(a)*(28+12*ext);h.gy=h.y+Math.sin(a)*(28+12*ext)}}
/* 攻撃（右タップ）：少し前へ踏み出して、目の前へ触手を伸ばす。そこで届いた物をつかむ（もう一度押すと放す） */
{const _uA=useAbility;useAbility=function(){if(host&&host.kind==='ammo'&&abilCd<=0&&state==='play'){abilCd=HD.ammo.cd;const b=$('abil');b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),150);
  if(host.held){doGrab();return}const a=host.ang||0;host.vx+=Math.cos(a)*1.5;host.vy+=Math.sin(a)*1.5;host.atkT=.55;host.atkGrab=false;tone(220,.35,.06,'sine',110);tone(330,.25,.03,'triangle',180);return}return _uA.apply(this,arguments)}}
/* 甲羅（うしろ側）で受けたダメージは半分。頭・触手（前側）は通常 */
{const _hh=hitHost;hitHost=function(b,dmg){if(host&&host.kind==='ammo'&&b){const a=host.ang||0,dot=(b.x-host.x)*Math.cos(a)+(b.y-host.y)*Math.sin(a);if(dot<0)dmg*=.5}return _hh.call(this,b,dmg)}}
/* 2周目（クリアしたことがある）：深海のあちこちに、衰弱したアンモナイトが毎回ランダムな場所に現れる */
{let two=false;try{two=!!localStorage.getItem('seaYouAgain_guidefish')}catch(e){}
  if(two){AN_SALT=(Math.random()*1e9)|0;/* 背景のアンモナイトの出る場所も毎回ちがう */
    const ok=(x,y)=>{for(let dy=-12;dy<=12;dy+=4)for(let dx=-14;dx<=14;dx+=4)if(solid(x+dx,y+dy))return false;return true};
    const zone=(x,y)=>!(x>100&&x<650&&y>3640&&y<3960)&&!(x>700&&x<1000&&y>4040&&y<4260);/* ボスの間・ダイオウイカの巣は避ける */
    let n=0,tries=0;while(n<5&&tries<4000){tries++;const x=80+Math.random()*1170,y=2700+Math.random()*1900;
      if(!ok(x,y)||!zone(x,y))continue;let far=true;for(const c of frails)if(Math.hypot(c.x-x,c.y-y)<120){far=false;break}if(!far)continue;
      frailAt('ammo',x,y,Math.random()<.5?0:Math.PI);n++}}}
