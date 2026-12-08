/* ===== アノマロカリス 案2（デザイン試作。ゲームには未登録）
   細身の体を上下にくねらせて泳ぐ／長い羽のような横ひれ／攻撃＝頭を上げて、口元の腕のトゲを振り下ろす／倒した小さな獲物はつかんで運べる ===== */
function drawAnomalo(c,mode){const wk=mode==='frail'||mode==='down',a=c.ang!==undefined?c.ang:((c.dir||1)<0?Math.PI:0),cs=Math.cos(a),sn=Math.sin(a),fl=cs<0?-1:1,tt=t+(c.ph||0),
  sp=Math.min(1,Math.hypot(c.vx||0,c.vy||0)*1.6),x=c.x,y=c.y,S=c.sc||1.8,ST=.5,
  BD=wk?[196,142,134]:[226,132,116],BD2=wk?[146,100,96]:[164,80,80],BL=wk?[230,196,184]:[250,200,176],SP=[252,232,196],DK=wk?[80,44,42]:[70,26,28],ORG=[150,240,255];
  /* 攻撃の進み（0→1）：0〜.3 頭を上げて腕をふりかぶる／.3〜.55 振り下ろす／.55〜1 もどる */
  const U=c.atkU!==undefined?c.atkU:(c.atkT>0?1-c.atkT/(c.atkMax||.55):-1),sm=(a2,b2,v)=>{v=Math.max(0,Math.min(1,(v-a2)/(b2-a2)));return v*v*(3-2*v)};
  const rise=U<0?0:U<.3?sm(0,.3,U):1-sm(.55,.95,U)*(U>.3?1:0),strike=U<0?0:sm(.3,.55,U)*(1-sm(.62,1,U));
  const Wp=(u,v)=>[x+(u*cs-v*fl*sn)*S,y+(u*sn+v*fl*cs)*S];
  const gl=(u,v,k)=>{const p=Wp(u,v);eP(p[0],p[1],ORG,k);eP(p[0]+1,p[1],ORG,k*.35);eP(p[0],p[1]+1,ORG,k*.35)};
  /* 体は上下にくねる（尻尾ほど大きく）。攻撃では頭がもち上がる */
  const wave=u=>-rise*3.2*Math.pow(Math.max(0,(u+2)/15),1.6);/* 体はうねらない（攻撃で頭がもち上がるときだけ動く） */
  const hw=u=>u<-16||u>13?0:u<-4?.8+(u+16)/12*1.9:u<7?2.7:2.7-(u-7)/6*.5;
  const seg=(u0,v0,u1,v1,col,th)=>{const p=Wp(u0,v0),q=Wp(u1,v1);line(p[0],p[1],q[0],q[1],(X,Y)=>{aP(X,Y,col);if(th>1)aP(X,Y+1,col);if(th>2){aP(X,Y-1,col);aP(X+1,Y,col)}})};
  const lerp=(p,q,k)=>p+(q-p)*k;
  /* ===== 長い腕：口元の牙。かたい節に、くしの歯のようなトゲ ===== */
  const arm=(bu,bv,dk)=>{let u=bu,v=bv;const rest=c.carry?.15:.45,ag0=U<0?rest:(U<.55?lerp(rest,-1.0,sm(0,.3,U))+(1.0+1.0+0)*0+(strike>0?(1.95)*strike:0):rest-0)*(1),
      n=6,len=2.5*(1+.2*strike),cur=c.carry?.28:(wk?.08:.2)*(1-.45*strike);let ag=U>=0&&U<1?(U<.3?lerp(rest,-1.0,sm(0,.3,U)):U<.55?lerp(-1.0,1.05,sm(.3,.55,U)):lerp(1.05,rest,sm(.62,1,U))):rest;
    ag+=(dk?.3:0)+(c.carry&&dk?-.3:0);
    for(let j=0;j<n;j++){ag+=cur+Math.sin(tt*2+j*.6+(dk?1:0))*(wk?.01:.03);const u2=u+Math.cos(ag)*len,v2=v+Math.sin(ag)*len;if(!dk)c.armW.push(Wp(u2,v2));
      seg(u,v,u2,v2,dk?mix(BD2,BL,.3):(j%3?BD:mix(BD,BL,.5)),3);{const q=Wp(u2,v2);L(q[0],q[1],14,[255,180,150],dk?.12:.18);const q2=Wp((u+u2)/2,(v+v2)/2);eP(q2[0],q2[1],[255,170,140],dk?.06:.1)}
      /* くしの歯：内がわ（下・うしろ）に、細かく並ぶ */
      for(const f of[.3,.75]){const bu2=u+(u2-u)*f,bv2=v+(v2-v)*f,sa=ag+1.35,sl=(2.6-j*.2)*(1+.3*strike);seg(bu2,bv2,bu2+Math.cos(sa)*sl,bv2+Math.sin(sa)*sl,dk?mix(BD2,SP,.5):SP,1)}
      u=u2;v=v2}
    if(!wk&&!dk)gl(u,v,.5+.4*Math.sin(tt*3));return[u,v]};
  /* 奥の腕 */
  arm(10.8,wave(11)+1.6,true);
  /* ===== 尻尾の扇：うしろへ、すこし上へはね上がる ===== */
  {const cy=wave(-16),sw=0;
   for(const[tu,tv,k]of[[-26,-4.5,0],[-25,-1.5,0],[-24,1.8,1],[-22.5,-6.5,1],[-22,4.4,2]]){seg(-16,cy,tu,cy+tv+sw*(k?1:.4),k?BD2:BD,2);seg(-16,cy+.3,tu+.5,cy+tv*.8+sw*.6,BL,1);const e=Wp(tu,cy+tv+sw*(k?1:.4));aP(e[0],e[1],SP)}}
  /* ===== 長い羽のような横ひれ：体の横に並び、うしろへ流れる。順番に波うつ ===== */
  const NF=11;
  for(let pass=0;pass<2;pass++)for(let ii=NF-1;ii>=0;ii--){const i=ii,u0=-11+i*2.05,far=pass===0,Lg=(4.2+7.2*Math.sin(Math.PI*(i+.7)/(NF+.4)))*(far?.78:1),ph=Math.sin(tt*(wk?1.2:2.2)-i*.45)*(wk?.3:.75),
      al=.62+.26*ph,B0=wave(u0)+hw(u0)*(far?.1:.65),tu=u0-Math.sin(al)*Lg,tv=B0+Math.cos(al)*Lg*(far?.55:1);
    if(far!==(pass===0))continue;
    for(let s=-1;s<=1.01;s+=.34){const bu=u0+s*1.15,eu=tu+s*.55,ev=tv-Math.abs(s)*.6;const k=(s+1)/2;
      const col=far?mix(BD2,DK,.3):(Math.abs(s)>.9?BD2:(Math.round((s+1)/.34)%2?BD:BL));seg(bu,B0,eu,ev,col,1)}
    if(!far){seg(u0,B0,tu,tv,SP,1);if(!wk)gl(tu,tv,.25+.6*Math.max(0,Math.sin(tt*2.4-i*.7)))}}
  /* ===== 体：細身。背に体節（板）、腹はやわらかい色 ===== */
  for(let u=-16;u<=13;u+=ST){const cy=wave(u),H=hw(u),ring=((u+16)%1.9)<.4;
    for(let v=-H;v<=H;v+=ST){const k=(v+H)/(2*H);let col=k<.35?mix(BD2,BD,k/.35):k>.65?mix(BD,BL,(k-.65)/.35):BD;if(ring)col=[col[0]*.7,col[1]*.7,col[2]*.7];
      if(k<.3&&!ring)col=mix(col,SP,.18);const p=Wp(u,cy+v);aP(p[0],p[1],col)}}
  /* 頭の甲羅（前の盾） */
  for(let u=9;u<=14;u+=ST){const cy=wave(u),H=2.6-(u-9)*.2;for(let v=-H;v<=H*.4;v+=ST){const p=Wp(u,cy+v+.2);aP(p[0],p[1],v<-H*.5?BL:BD)}}
  /* 目：柄の先の大きな丸い目（黄色いふちと黒目） */
  for(const[tu,dk]of[[12.4,0]]){const e=Wp(tu,wave(tu)-hw(tu)+.2),R2=dk?1.7:2.3;
    for(let oy=-3;oy<=3;oy++)for(let ox=-3;ox<=3;ox++){const d=Math.hypot(ox,oy);if(d>R2+.4)continue;aP(e[0]+ox,e[1]+oy,d>R2-.6?(dk?[150,120,70]:[240,206,104]):(dk?[26,20,24]:[14,14,20]))}
    aP(e[0]+1,e[1]-1,[255,255,255]);if(!wk&&!dk)for(let k=0;k<7;k++){const th=k*.9;eP(e[0]+Math.cos(th)*3.6,e[1]+Math.sin(th)*3.6,ORG,.22+.2*Math.sin(tt*2+k))}}
  /* 手前の腕 */
  c.armW=[];const tip=arm(12.8,wave(12.6)+1.6,false);c.tipW=Wp(tip[0],tip[1]);
  /* つかんでいる獲物（倒して赤くなった小さな生き物） */
  if(c.carry&&!c.noFish){const m=Wp(tip[0]-1.5,tip[1]-1.2);for(let oy=-3;oy<=3;oy++)for(let ox=-5;ox<=5;ox++){if((ox/5)**2+(oy/3)**2>1)continue;aP(m[0]+ox*fl,m[1]+oy,oy<-1?[236,92,80]:[200,60,56])}aP(m[0]+3*fl,m[1]-1,[255,230,230]);L(m[0],m[1],20,[255,110,96],.5);for(let oy=-3;oy<=3;oy++)for(let ox=-5;ox<=5;ox++)if((ox/5)**2+(oy/3)**2<=1)eP(m[0]+ox*fl,m[1]+oy,[255,90,80],.18);for(let k=0;k<3;k++)aP(m[0]-(5+k)*fl,m[1]+(k-1),[220,70,60])}
  /* 体の横の発光点 */
  if(!wk)for(let k=0;k<7;k++){const u=-10+k*3,f=Math.max(0,Math.sin(tt*2.4-k*.9));gl(u,wave(u)+hw(u)*.1,.1+.45*f)}
  L(x,y,wk?30:40,wk?[255,200,190]:[255,190,150],wk?.28:.42)}

/* ===== ゲームへの組み込み ===== */
HD.anom={hp:6,ac:.05,dm:.955,bx:15,by:6,ab:'bite',cd:1.0};HPMAX.anom=6;FR.anom=14;
{const _dc=drawCreature;drawCreature=function(c,m){if(c.kind==='anom'){c.noFish=true;c.carry=!!c.heldF;drawAnomalo(c,m);return}_dc.apply(this,arguments)}}
const ANS=1.8,anWp=(h,u,v)=>{const a=h.ang||0,cs=Math.cos(a),sn=Math.sin(a),fl=cs<0?-1:1;return[h.x+(u*cs-v*fl*sn)*ANS,h.y+(u*sn+v*fl*cs)*ANS]};
const ANSMALL=['angler','lancet','ejelly','squid','minnow','coel','oar'];
function anomRelease(h){const f=h.heldF;if(!f)return;h.heldF=null;f.ok=true;f.key=f._k0;delete f._k0;f.vx=h.vx*.6;f.vy=h.vy*.6+.2;tone(160,.3,.06,'sine',120)}
{const _hA=hostAnim;hostAnim=function(h,dt){if(h.kind!=='anom')return _hA.apply(this,arguments);
  steerAng(h,.07);
  if(h.atkT>0){h.atkT=Math.max(0,h.atkT-dt);const U=1-h.atkT/(h.atkMax||.55);
    /* 振り下ろしている間（腕が動く間）ずっと、腕のトゲの先にいる生き物を打つ。腕の関節ごとに当たりをとる */
    const aw=h.armW||[],pts=aw.length?aw.slice(-4):[anWp(h,15,12)],ca=Math.cos(h.ang||0),sa=Math.sin(h.ang||0);
    if(U>=.25&&U<=.66){let hit=false;/* 打つたびに、いまいる赤い生き物は守る（さっき倒したばかりの獲物を、次の当たりで壊さない） */
      /* 当たりをあまくする：腕のどの関節でも当たる。さらに、目の前（腕の届くあたり）にいる生き物は、近くを通れば必ず当たる */
      const all=aw.length?aw.slice():pts;for(const b2 of beasts){const dx=b2.x-h.x,dy=b2.y-h.y,d=Math.hypot(dx,dy);if(d<62&&dx*ca+dy*sa>-6)all.push([b2.x,b2.y])}
      for(const p of all){const ks=[];for(const f of frails){ks.push([f,f.key]);f.key=true}if(hurtAt(p[0],p[1],11,'bite')){hit=true;for(let k=0;k<5;k++)burst.push({x:p[0],y:p[1],vx:(R()-.5)*2.4,vy:(R()-.5)*2.4,l:.5,c:[255,210,170]})}for(const[f,k]of ks)f.key=k}
      if(hit){shake=Math.max(shake,3);if(!h.atkHit){h.atkHit=true;tone(110,.35,.14,'sawtooth',50)}}h.grabPend=true}
    /* 打ち終わり：倒れて赤くなった小さな獲物が手元にあれば、そのままつかむ */
    if(h.grabPend&&U>=.64){h.grabPend=false;if(!h.heldF){let best=null,bd=46;for(const f of frails){if(f.isWhale||f.heldBy||!ANSMALL.includes(f.kind))continue;for(const p of pts){const d=Math.hypot(f.x-p[0],f.y-p[1]);if(d<bd){bd=d;best=f}}}
      if(best){h.heldF=best;best._k0=best.key;best.key=true;best.ok=false;tone(90,.4,.12,'sine',140);tone(300,.2,.04,'triangle',200)}}}}}}
{const _uA=useAbility;useAbility=function(){if(host&&host.kind==='anom'&&abilCd<=0&&state==='play'){abilCd=HD.anom.cd;const b=$('abil');b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),150);
  if(host.heldF){anomRelease(host);return}const a=host.ang||0;host.vx+=Math.cos(a)*.8;host.vy+=Math.sin(a)*.8;host.atkT=.7;host.atkMax=.7;host.atkHit=false;host.grabPend=false;tone(220,.35,.06,'sine',110);return}return _uA.apply(this,arguments)}}
/* つかんだ獲物は、腕の先について動く。操作する体が変わったら放す */
{const _u=update;update=function(dt){_u.apply(this,arguments);const h=host;
  for(const f of frails)if(f._k0!==undefined&&!(h&&h.heldF===f)){f.ok=true;f.key=f._k0;delete f._k0}
  if(h&&h.kind==='anom'&&h.heldF){const f=h.heldF;if(!frails.includes(f)){h.heldF=null}else{const p=h.tipW||anWp(h,15,10),fl=Math.cos(h.ang||0)<0?-1:1;f.x=p[0];f.y=p[1]+3;f.vx=f.vy=0;f.hx=f.x;f.hy=f.y;f.dir=h.dir;f.ang=(h.ang||0)+1.1*fl}}}}
{const _hu=hurtAt;hurtAt=function(){const h=host,ks=[];if(h&&h.heldF){ks.push([h.heldF,h.heldF.key]);h.heldF.key=true}const r=_hu.apply(this,arguments);for(const[f,k]of ks)f.key=k;return r}}
/* ===== クジラの骨の部屋のラブカは、ときどきアノマロカリスに入れ替わる ===== */
function anomSpawn(force){if(!force&&Math.random()>=.5)return false;const i=beasts.findIndex(b=>b.kind==='shark'&&Math.abs(b.hx!==undefined?b.hx:b.x-1500)<2||b.kind==='shark'&&Math.hypot(b.x-1500,b.y-4300)<60);
  if(i<0)return false;const b=beasts[i];beasts.splice(i,1);frailAt('anom',b.x,b.y,Math.random()<.5?0:Math.PI);return true}
anomSpawn();
