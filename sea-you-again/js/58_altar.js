/* ---------- 祭壇・結晶まわりの調整／死の扱い／ダイオウイカの動き ---------- */
/* 2点のあいだに壁や閉じた扉がないか */
function lineClear(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.max(2,Math.ceil(d/3));for(let i=1;i<n;i++){const k=i/n;if(solid(x0+(x1-x0)*k,y0+(y1-y0)*k))return false}return true}
/* 結晶が点灯したときの、軽い「ポワン」 */
function sfxPow(){try{tone(523,.55,.07,'sine',784);tone(1046,.4,.03,'sine',1318)}catch(e){}}
/* 結晶に当たったときの、高くはじかれる「カツン」 */
function sfxKatsun(){try{tone(2400,.09,.07,'triangle',1800);tone(3600,.05,.035,'sine',2600)}catch(e){}}

const ALT={s:null,bump:0,str:null};
const ALT_REACH={squid:34,gsquid:66};
function altarAssist(dt){const h=host;if(!h||!h.held||h.held.kind!=='orb'||state!=='play'){ALT.s=null;return}
  const R=ALT_REACH[h.kind];if(!R){ALT.s=null;return}
  let best=null,bd=1e9;for(const s of G.sockets){if(s.filled)continue;const d=Math.hypot(s.x-h.x,s.y-h.y);if(d<R+60&&d<bd&&lineClear(h.x,h.y,s.x,s.y)){best=s;bd=d}}
  if(!best){ALT.s=null;return}ALT.s=best;
  /* 台座の近くまで来たら、体の向きと触手を自分で調整して、結晶を台座にそっと置く */
  const a=Math.atan2(best.y-h.y,best.x-h.x);let da=a-(h.ang||0);while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;h.ang=(h.ang||0)+da*.2;
  const want=R*.85;if(bd>want){const k=Math.min(.07,(bd-want)*.004);h.vx+=(best.x-h.x)/bd*k;h.vy+=(best.y-h.y)/bd*k}
  h.vx*=.93;h.vy*=.93;
  const tip=Math.min(bd,R*1.05);h.gx=h.x+(best.x-h.x)/bd*tip;h.gy=h.y+(best.y-h.y)/bd*tip;
  if(bd<=R*1.1){h.gx=best.x;h.gy=best.y;const o=h.held;o.vx+=(best.x-o.x)*.05;o.vy+=(best.y-o.y)*.05}}
/* 結晶に当たった音／小さいイカは沈没船を持ち上げられない */
function altarMisc(dt){const P=host||soul;if(!P)return;
  for(const o of G.objs){if(o.kind!=='orb'||o.placed||o.held)continue;const rad=(o.r||5)+(host?host.bx*.75:3)+1,d=Math.hypot(o.x-P.x,o.y-P.y),sp=Math.hypot(P.vx||0,P.vy||0);
    if(d<rad){if(!o.touch&&sp>.2&&t-ALT.bump>.2){o.touch=1;ALT.bump=t;sfxKatsun()}}else if(d>rad+5)o.touch=0}
  if(ALT.str&&ALT.str.h===host&&host){const S=ALT.str;S.t-=dt;
    /* 約2秒つかんでいる間、潜水艦はぴくりとも動かない。イカがはなれようとすると、触腕がびよーんと伸びて、それ以上は進めない */
    const sb=S.sub;sb.vx=0;sb.vy=0;sb.x=S.sx;sb.y=S.sy;host.gx=S.pin.x;host.gy=S.pin.y;if(host.grabT>.9)host.grabT=.9;/* 腕は潜水艦のつかむ点へのびたまま。体が離れるほど、触腕がのびる */
    
    const dx=host.x-S.pin.x,dy=host.y-S.pin.y,d=Math.hypot(dx,dy)||1,maxD=S.d0+16;S.pull=Math.max(0,Math.min(1,(d-S.d0)/16));
    if(d>maxD){const nx=dx/d,ny=dy/d,vr=host.vx*nx+host.vy*ny;host.x=S.pin.x+nx*maxD;host.y=S.pin.y+ny*maxD;if(vr>0){host.vx-=nx*vr;host.vy-=ny*vr}}
    if(S.pull>.85){shake=Math.max(shake,1.2);if(t-(S.cr||0)>.45){S.cr=t;tone(95+R()*25,.4,.05,'sawtooth',70)}}
    if(R()<.3)bubbles.push({x:host.x+(R()-.5)*14,y:host.y+(R()-.5)*8,r:.5+R()*.8,vy:-.4,ph:R()*6});
    if(S.t<=0){ALT.str=null;host.grabT=1.5;const nx=dx/d,ny=dy/d;host.vx+=nx*1.0;host.vy+=ny*1.0;tone(110,.35,.1,'sine',60);for(let k=0;k<8;k++)bubbles.push({x:host.x+(R()-.5)*18,y:host.y+(R()-.5)*10,r:.6+R(),vy:-.5,ph:R()*6})}}
  else ALT.str=null}
{const _g=doGrab;doGrab=function(){
  if(host&&host.kind==='squid'&&!host.held&&!ALT.str){const sub=G.objs.find(o=>o.kind==='sub'&&!o.placed);
    if(sub){const gx=host.gx||host.x,gy=host.gy||host.y,ds=Math.min(Math.hypot(sub.x-gx,sub.y-gy),Math.hypot(sub.x-host.x,sub.y-host.y))-20;let other=false;
      for(const o of G.objs){if(o===sub||!canCarry(host,o))continue;const dd=Math.min(Math.hypot(o.x-gx,o.y-gy),Math.hypot(o.x-host.x,o.y-host.y))-o.r;if(dd<ds)other=true}
      if(ds<REACH.squid+12&&!other){host.grabT=0;{const dx=host.x-sub.x,dy=host.y-sub.y,dd=Math.hypot(dx,dy)||1,pin={x:sub.x+dx/dd*20,y:sub.y+dy/dd*20};ALT.str={h:host,t:2.0,sub,sx:sub.x,sy:sub.y,pin,d0:Math.hypot(host.x-pin.x,host.y-pin.y),pull:0}};tone(70,1.1,.12,'sawtooth',48);tone(180,.6,.04,'triangle',110);return}}}
  return _g.apply(this,arguments)}}
/* 倒されたらほんとうに死ぬ（その体にはもう乗り移れない）。詰み防止に、同じ種類の衰弱体を少し遠めに出す */
function spawnReplacement(kind,x,y){const op=hfOpen(3),fl=hfFlood(x,y,3);if(!fl)return;const rg0=regionAt(x,y);let pick=null;
  for(let pass=0;pass<2&&!pick;pass++)for(let k=0;k<500;k++){const c=(R()*op.length)|0;if(fl.par[c]<0||!op[c])continue;const px=(c%HC_GW)*HC_CS+3,py=((c/HC_GW)|0)*HC_CS+3,d=Math.hypot(px-x,py-y);
    if(pass===0?(d<220||d>420||regionAt(px,py)!==rg0):(d<150||d>650))continue;if(inHall(px,py))continue;const f=freeFor(kind,px,py);if(solid(f[0],f[1]))continue;pick=f;break}
  if(pick){frailAt(kind,pick[0],pick[1],R()<.5?0:Math.PI)}}
{const _hd=hostDown;hostDown=function(kill){const h=host,kind=h&&h.kind,x=h&&h.x,y=h&&h.y;_hd.call(this,kill===undefined?true:kill);
  if(kind&&!inHall(x,y))try{spawnReplacement(kind,x,y)}catch(e){console.warn('[replace] '+e.message)}}}
/* 点灯したのに扉が開いていない（途中で保存された等）ときは、あとから開ける */
/* エンディング（クジラで浮上）：導魚をクジラの胴体のまわりに泳がせる（魂は尾のあたりについてくる） */
const ENF={on:false};
function endingFish(dt){if(state!=='ending'||!host||!ESC.f.length){ENF.on=false;return}
  const h=host,a=h.ang||0,c=Math.cos(a),s=Math.sin(a);
  ESC.f.forEach((f,i)=>{const side=i%2?1:-1,ring=1+((i/2|0)%3),u=-26+((i*37)%60)+Math.sin(t*.7+f.ph)*5,v=side*(11+ring*4.5)+Math.sin(t*1.1+f.ph*1.7)*2.5;
    const tx=h.x+c*u-s*v,ty=h.y+s*u+c*v;
    if(!ENF.on||Math.hypot(tx-f.x,ty-f.y)>160){f.x=tx;f.y=ty;f.vx=h.vx||0;f.vy=h.vy||0}
    else{const nx=f.x+(tx-f.x)*.14,ny=f.y+(ty-f.y)*.14;f.vx=nx-f.x;f.vy=ny-f.y;f.x=nx;f.y=ny}
    if(Math.hypot(f.vx,f.vy)<.3){f.vx+=c*.3;f.vy+=s*.3}/* 止まって見えないよう、進む向きを向かせる */});
  ENF.on=true}
let _dfCleaned=false;
function cleanCrystalFlora(){if(_dfCleaned||typeof DF==='undefined'||!DF.ready)return;_dfCleaned=true;/* 火山の奥の結晶にかぶる海藻を取る */
  DF.items=DF.items.filter(i=>!(Math.hypot(i.x-1274,i.y-4725)<34));
  /* 扉にかぶって生える海藻・ランプ形の植物は取り除く（扉の枠より少し広めに） */
  for(const k in G.doors){const d=G.doors[k];DF.items=DF.items.filter(i=>!(i.x>d.x0-10&&i.x<d.x1+10&&i.y>d.y0-8&&i.y<d.y1+26))}}
function altarWatch(){for(const s of G.sockets){if(!s.filled||s.door==='D3')continue;const d=G.doors[s.door];if(d&&!(d.open>0)&&t-(s.fillT===undefined?-99:s.fillT)>3&&state==='play'){s.fillT=t;openDoor(s.door)}}}
{const _u=update;update=function(dt){_u(dt);try{altarAssist(dt);altarMisc(dt);altarWatch();cleanCrystalFlora();endingFish(dt)}catch(e){if(!ALT.err){ALT.err=1;console.warn('[altar] '+e.message)}}}}
