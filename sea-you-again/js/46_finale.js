/* ==========================================================================
   撃破後の演出（作り直し）
   ①目の光がゆっくり消える → ②魂がはじき出される → ③目が赤く光って追いかける（口を開閉）
   → ④食べられる瞬間スロー、上から緑がかった魂が降りてきてすれ違い、ソウルイーターに突撃
   → ⑤2秒固まって暴れる → ⑥天井に正面衝突 → 本物の天井が割れて崩れ、瓦礫に埋まって光を失う
   → ⑦崩落の危機（背景に瓦礫の影が落ち続ける）→ クジラの体へ
   ========================================================================== */

/* ---------- 0. 天井の意味のない縦穴をふさぐ／クジラのそばの小魚の死体をなくす ---------- */
function dtRegion(x0,y0,x1,y1){x0=Math.max(1,x0|0);y0=Math.max(1,y0|0);x1=Math.min(WW-2,x1|0);y1=Math.min(WH-2,y1|0);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const p=y*WW+x;DT[p]=M[p]?20:0;ADT[p]=M[p]?0:120}
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const p=y*WW+x;if(DT[p])DT[p]=Math.min(DT[p],DT[p-1]+1,DT[p-WW]+1,DT[p-WW-1]+1,DT[p-WW+1]+1);if(ADT[p])ADT[p]=Math.min(ADT[p],ADT[p-1]+1,ADT[p-WW]+1,ADT[p-WW-1]+1,ADT[p-WW+1]+1)}
  for(let y=y1;y>=y0;y--)for(let x=x1;x>=x0;x--){const p=y*WW+x;if(DT[p])DT[p]=Math.min(DT[p],DT[p+1]+1,DT[p+WW]+1,DT[p+WW+1]+1,DT[p+WW-1]+1);if(ADT[p])ADT[p]=Math.min(ADT[p],ADT[p+1]+1,ADT[p+WW]+1,ADT[p+WW+1]+1,ADT[p+WW-1]+1)}
  for(const k of [...tcache.keys()]){const[tx,ty]=k.split(',').map(Number);if((tx+1)*TS>x0&&tx*TS<x1&&(ty+1)*TS>y0&&ty*TS<y1)tcache.delete(k)}bgcache.clear()}
{const x0=340,y0=3466,x1=452,y1=3638;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)M[y*WW+x]=1;dtRegion(x0-60,y0-60,x1+60,y1+60)}
for(let i=frails.length-1;i>=0;i--)if(frails[i].kind==='minnow'&&Math.hypot(frails[i].x-560,frails[i].y-3365)<220)frails.splice(i,1);

/* ---------- 1. 音の部品 ---------- */
function fxOsc(o){try{if(!AC||!master)return;const n=AC.currentTime+(o.t0||0),os=AC.createOscillator(),g=AC.createGain();os.type=o.type||'sine';os.frequency.setValueAtTime(o.f,n);if(o.f2)os.frequency.exponentialRampToValueAtTime(o.f2,n+o.d);
  g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(o.v,n+(o.a||.02));g.gain.exponentialRampToValueAtTime(.0001,n+o.d);let nd=os;if(o.lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;os.connect(f);nd=f}
  nd.connect(g).connect(o.dest||master);os.start(n);os.stop(n+o.d+.05)}catch(e){}}
function fxNoise(o){try{if(!AC||!master)return;const len=(AC.sampleRate*o.d)|0,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter(),n=AC.currentTime+(o.t0||0);s.buffer=buf;f.type=o.hp?'highpass':'lowpass';f.frequency.setValueAtTime(o.hp||o.lp||1000,n);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,n+o.d);
  g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(o.v,n+(o.a||.03));g.gain.exponentialRampToValueAtTime(.0001,n+o.d);s.connect(f).connect(g).connect(master);s.start(n)}catch(e){}}
const heart=(v=.34)=>{fxOsc({f:64,f2:34,d:.2,v,a:.01});fxOsc({f:58,f2:32,d:.22,v:v*.8,a:.01,t0:.2})};
const FXC={
  /* ①ソウルイーターが力尽きる：低いうなりが沈んでいく */
  death(){fxOsc({type:'sawtooth',f:92,f2:30,d:5.6,v:.07,a:1.2,lp:260});fxOsc({f:46,f2:24,d:6,v:.16,a:1.5});},
  /* ③目が赤く光る：下から湧く不安な和音 */
  awake(){fxOsc({type:'sawtooth',f:55,f2:110,d:3.2,v:.06,a:1.4,lp:420});fxOsc({type:'sawtooth',f:58.3,f2:116.5,d:3.2,v:.05,a:1.4,lp:420});fxOsc({type:'square',f:880,f2:300,d:.9,v:.05,a:.01,lp:2200});fxOsc({f:30,d:1.6,v:.3,a:.02})},
  /* ③追跡：高まる緊張（かすれる弦） */
  chase(){fxOsc({type:'sawtooth',f:147,f2:294,d:4.8,v:.045,a:2,lp:1100});fxOsc({type:'sawtooth',f:155,f2:311,d:4.8,v:.04,a:2,lp:1100});fxOsc({type:'triangle',f:880,f2:1760,d:4.6,v:.02,a:2.4})},
  /* 目が開く瞬間：ドゥンと響く低い一打（高い音なし） */
  dun(){fxOsc({f:95,f2:30,d:1.0,v:.55,a:.003});fxOsc({type:'triangle',f:52,f2:24,d:1.8,v:.32,a:.004,lp:140});fxNoise({d:.4,v:.32,lp:520,f2:70,a:.002});fxNoise({d:2.2,v:.18,lp:160,f2:45,a:.02})},
  chomp(){fxOsc({type:'square',f:160,f2:60,d:.16,v:.1,a:.005,lp:900});fxNoise({d:.12,v:.1,hp:2500})},
  /* ④スロー：音が間延びして、ゆがんで落ちていく */
  slow(){fxOsc({type:'sine',f:620,f2:46,d:2.8,v:.2,a:.02});fxOsc({type:'sawtooth',f:300,f2:40,d:3,v:.06,a:.05,lp:900});fxNoise({d:2.8,v:.22,lp:3800,f2:90,a:.05});fxOsc({f:35,d:3,v:.3,a:.3})},
  /* 上から降りてくる別の光：澄んだ高い音（緑がかった、やわらかい響き） */
  green(){[[1174.7,0],[1480,.25],[1760,.5],[2217,.78]].forEach(([f,d])=>fxOsc({f,d:2.6,v:.05,a:.12,t0:d}));fxOsc({f:587,f2:880,d:3,v:.04,a:.4})},
  /* 突撃：ぶつかった瞬間 */
  hit(){fxOsc({f:110,f2:28,d:1.8,v:.42,a:.005});fxNoise({d:1.6,v:.3,lp:2600,f2:80,a:.005});fxOsc({f:1568,f2:3136,d:.9,v:.06,a:.005});fxOsc({f:2093,d:2.2,v:.035,a:.3})},
  /* 固まっている2秒：耳鳴りのような静けさ */
  freeze(){fxOsc({f:2637,d:2.4,v:.03,a:.4});fxOsc({f:55,d:2.4,v:.16,a:.4})},
  /* 暴れる */
  rage(){fxOsc({type:'sawtooth',f:70,f2:48,d:1.6,v:.2,a:.02,lp:700});fxOsc({type:'sawtooth',f:75,f2:55,d:1.6,v:.15,a:.02,lp:800});fxOsc({type:'square',f:420,f2:180,d:.7,v:.06,a:.01,lp:1800})},
  /* 天井への激突と崩落 */
  impact(){
    fxOsc({f:58,f2:22,d:3.6,v:.6,a:.004});fxOsc({type:'triangle',f:41,f2:17,d:5.2,v:.28,a:.02,lp:120});                 /* 胸に来る低い衝撃 */
    fxNoise({d:1.4,v:.55,lp:1500,f2:90,a:.003});                                                                         /* 衝突の破裂 */
    for(let i=0;i<9;i++)fxNoise({d:.1+Math.random()*.16,v:.22+Math.random()*.18,hp:700+Math.random()*1600,t0:.04+i*.05+Math.random()*.05,a:.002}); /* 岩が裂ける「バキバキ」 */
    fxNoise({d:7.5,v:.5,lp:340,f2:55,a:.35});fxNoise({d:9,v:.4,lp:170,f2:40,a:.9});fxOsc({f:33,f2:24,d:8,v:.2,a:1.2});    /* 崩れ続ける地鳴り */
    for(let i=0;i<46;i++){const t0=.25+Math.pow(Math.random(),.8)*6.4,v=.05+Math.random()*.16*(1-t0/8);                    /* 大小の瓦礫がどさどさ落ちる */
      fxNoise({d:.16+Math.random()*.34,v,lp:380+Math.random()*1100,f2:70,t0,a:.003});fxOsc({f:60+Math.random()*40,f2:30,d:.3,v:v*1.2,a:.003,t0})}},
  land(v=.08){fxNoise({d:.35,v,lp:900,f2:120,a:.004});fxOsc({f:70+Math.random()*30,f2:34,d:.3,v:v*1.4,a:.004})},
  /* 目の光が消える */
  eyeOff(){fxOsc({f:40,f2:22,d:3,v:.22,a:.1})}};

/* ---------- 2. 本物の天井が割れて崩れ落ちる ---------- */
const CH=[],PILE=[],SINK=[];const CHS={on:false,t:0,img:null,spawnT:0,FL:null,PH:null,cnt:0,landT:0};
function ceilCapture(){const X0=140,Y0=3380,X1=640,Y1=3670,c=mk(X1-X0,Y1-Y0),g=c.getContext('2d');
  for(let ty=Math.floor(Y0/TS);ty<=Math.floor(Y1/TS);ty++)for(let tx=Math.floor(X0/TS);tx<=Math.floor(X1/TS);tx++){const tl=tcache.get(tx+','+ty)||genTile(tx,ty);g.drawImage(tl,tx*TS-X0,ty*TS-Y0)}
  return{d:g.getImageData(0,0,X1-X0,Y1-Y0).data,X0,Y0,w:X1-X0,h:Y1-Y0}}
/* 割れる前の天井の絵から、いびつな形の塊を切り出す（色もレンガの目地もそのまま） */
function makeChunk(img,x,y,r){const px=[],ph=R()*6.283,ph2=R()*6.283,e=.28+R()*.25,ri=Math.ceil(r*1.6);
  for(let dy=-ri;dy<=ri;dy++)for(let dx=-ri;dx<=ri;dx++){const a=Math.atan2(dy,dx),rad=r*(1+e*Math.sin(3*a+ph)+e*.55*Math.sin(5*a+ph2)),d=Math.hypot(dx*(1+.0),dy*1.12);if(d>rad)continue;
    const gx=Math.round(x+dx)-img.X0,gy=Math.round(y+dy)-img.Y0;if(gx<0||gy<0||gx>=img.w||gy>=img.h)continue;const i=(gy*img.w+gx)*4;if(img.d[i+3]<128)continue;
    let m=1;if(d>rad-1.4)m=.7;else if(dx+dy<-r*.5)m=1.12;px.push([dx,dy,Math.min(255,img.d[i]*m)|0,Math.min(255,img.d[i+1]*m)|0,Math.min(255,img.d[i+2]*m)|0])}
  return px.length<5?null:{x,y,vx:(R()-.5)*.25,vy:0,rot:0,vr:(R()-.5)*.03,px,r,wait:0,st:0}}
function spawnChunks(n,img,o={}){let made=0,tries=0;while(made<n&&tries<n*30){tries++;
    const a=R()*6.283,rr=Math.sqrt(R()),x=(o.cx||390)+Math.cos(a)*rr*(o.rx||185),y=(o.cy||3540)+Math.sin(a)*rr*(o.ry||122)+(o.dy||0);
    const gx=Math.round(x)-img.X0,gy=Math.round(y)-img.Y0;if(gx<0||gy<0||gx>=img.w||gy>=img.h||img.d[(gy*img.w+gx)*4+3]<128)continue;
    const r=o.small?2+R()*4:3+R()*R()*15,c=makeChunk(img,x,y,r);if(!c)continue;
    const dist=Math.hypot(x-390,y-3640);c.wait=o.small?0:dist/210*1.1+R()*.5+(3700-y)*.0006;if(o.small)c.vy=.2;c.small=!!o.small;CH.push(c);made++}}
function gridChunks(img){const sp=12;for(let gy=3416;gy<3668;gy+=sp)for(let gx=206;gx<576;gx+=sp){const x=gx+(R()-.5)*6,y=gy+(R()-.5)*6;
    if(((x-390)/188)**2+((y-3540)/124)**2>1)continue;const ix=Math.round(x)-img.X0,iy=Math.round(y)-img.Y0;if(ix<0||iy<0||ix>=img.w||iy>=img.h||img.d[(iy*img.w+ix)*4+3]<128)continue;
    const r=(R()<.12?10+R()*6:6.5+R()*3.2),c=makeChunk(img,x,y,r);if(!c)continue;const dist=Math.hypot(x-390,y-3640);c.wait=dist/210*1.1+R()*.5+(3700-y)*.0006;c.small=false;CH.push(c)}}
function chunkInit(){const FL=new Float32Array(WW),PH=new Float32Array(WW);for(let x=100;x<=640;x++)FL[x]=floorBelow(x,3700);CHS.FL=FL;CHS.PH=PH}
function pileRelax(a,b){const PH=CHS.PH;a=Math.max(101,a);b=Math.min(639,b);for(let it=0;it<4;it++){for(let x=a;x<=b;x++)if(PH[x]>PH[x+1]+.85)PH[x]=PH[x+1]+.85;for(let x=b;x>=a;x--)if(PH[x]>PH[x-1]+.85)PH[x]=PH[x-1]+.85}}
function pileSync(a,b){const PH=CHS.PH,FL=CHS.FL;for(let x=Math.max(101,a);x<=Math.min(639,b);x++){const top=Math.round(FL[x]-PH[x]);for(let y=top;y<=FL[x];y++)if(y>1&&y<WH-2)M[y*WW+x]=1}
  /* 魂が瓦礫にめり込んだら、上へ押し出す */
  if(!host&&solid(soul.x,soul.y)){for(let k=1;k<90&&solid(soul.x,soul.y);k++)soul.y-=1}}
function chunkUpdate(dt){if(!CHS.on)return;CHS.t+=dt;const P=host||soul,FL=CHS.FL,PH=CHS.PH;
  for(let i=SINK.length-1;i>=0;i--){const c=SINK[i];c.y+=.2;c.snk+=.2;if(c.snk>c.r*1.7)SINK.splice(i,1)}
  if(escaping&&state==='play'&&CHS.img&&R()<.02*(dt*60)&&CH.length<90)spawnChunks(1,CHS.img,{small:true,cx:390,cy:3470,rx:150,ry:40});
  for(let i=CH.length-1;i>=0;i--){const c=CH[i];if(c.wait>0){c.wait-=dt;if(c.wait<=0){c.st=1;if(R()<.5)for(let k=0;k<2;k++)dust.push({x:c.x+(R()-.5)*c.r,y:c.y+c.r,vx:(R()-.5)*.4,vy:R()*.3,l:1.6})}continue}
    c.vy=Math.min(c.vy+.028*SLOWK(),c.small?1.0:1.5);c.vx*=.995;c.x+=c.vx*SLOWK();c.y+=c.vy*SLOWK();c.rot+=c.vr*SLOWK();
    const xi=Math.max(102,Math.min(638,Math.round(c.x))),land=(FL[xi]||3960)-PH[xi];
    if(c.y+c.r*.55>=land){CH.splice(i,1);
      for(let k=0;k<(c.small?2:5);k++)dust.push({x:c.x+(R()-.5)*c.r*2,y:land-1,vx:(R()-.5)*.9,vy:-R()*.5,l:1.2});
      if(c.small)continue;
      /* 大きな塊の一部だけが山として残り、残りは砕けて砂ぼこりになる */
      const keep=PILE.length<64&&R()<(c.r>7?.42:.12);
      if(c.r>8&&vis(c.x,c.y,200)&&CHS.t-CHS.landT>.18){CHS.landT=CHS.t;FXC.land(Math.min(.18,.03+c.r*.01));shake=Math.max(shake,2+c.r*.2)}
      if(!keep){c.y=land-c.r*.45;c.rot=R()*6.283;c.snk=0;SINK.push(c);for(let k=0;k<4;k++)dust.push({x:c.x+(R()-.5)*c.r*2,y:land-2-R()*c.r,vx:(R()-.5)*1.1,vy:-R()*.7,l:1.6});continue}
      /* 斜面をころがって、低い方へ落ち着く（砂山の安息角） */
      let x2=xi;for(let k=0;k<40;k++){const a=PH[x2-5],b=PH[x2+5],cu=PH[x2];if(cu>a+3.2&&a<=b)x2=Math.max(104,x2-2);else if(cu>b+3.2)x2=Math.min(636,x2+2);else break}
      const rw=Math.ceil(c.r*1.7),base=PH[x2];c.x=x2;c.y=FL[x2]-base-c.r*.3;c.rot=R()*6.283;c.vr=0;c.st=2;
      for(let dx=-rw;dx<=rw;dx++){const col=x2+dx;if(col<102||col>638)continue;PH[col]=Math.min(78,Math.max(PH[col],base+c.r*.95*(1-(dx/(rw+1))**2)))}
      pileRelax(x2-rw-45,x2+rw+45);PILE.push(c);pileSync(x2-rw-46,x2+rw+46)}}}
const SLOWK=()=>SLOW<.5?1:1;/* 瓦礫は時間（dt）のほうでゆっくりにする */
let PCOL=null;
function pileFill(){const PH=CHS.PH,FL=CHS.FL;if(!PCOL){PCOL=[];const im=CHS.img;if(im){for(let k=0;k<48;k++){const x=(R()*im.w)|0,y=(R()*im.h)|0,q=(y*im.w+x)*4;if(im.d[q+3]>128)PCOL.push([im.d[q],im.d[q+1],im.d[q+2]])}}if(PCOL.length<8)PCOL=[[70,84,86],[56,70,74],[84,96,92],[48,58,64]]}
  const x0=Math.max(102,Math.floor(cx)-4),x1=Math.min(638,Math.ceil(cx+W)+4);
  for(let x=x0;x<=x1;x++){const h=PH[x];if(h<.6)continue;const jag=Math.round(Math.sin(x*1.7)*1.1+Math.sin(x*.61)*1.4),top=Math.round(FL[x]-h)+(h>3?jag:0),bot=FL[x]+1;
    for(let y=top;y<=bot;y++){if(y<cy-2||y>cy+H+2)continue;const hh=((x*73856093)^(y*19349663))>>>0,c=PCOL[(hh>>>3)%PCOL.length],dk=y-top<2?1.15:Math.max(.42,1-(y-top)/(h+10)*.55),f=.8+((hh&7)/7)*.35;
      aP(x,y,[Math.min(255,c[0]*dk*f)|0,Math.min(255,c[1]*dk*f)|0,Math.min(255,c[2]*dk*f)|0])}}}
function chunkDraw(){if(!CHS.on)return;
  const put=c=>{const cr=Math.cos(c.rot),sr=Math.sin(c.rot);for(const q of c.px){const x=q[0]*cr-q[1]*sr,y=q[0]*sr+q[1]*cr,X=Math.round(c.x+x),Y=Math.round(c.y+y);aP(X,Y,[q[2],q[3],q[4]]);if(c.r>7&&(q[0]+q[1])&1)aP(X+1,Y,[q[2],q[3],q[4]])}};
  if(CHS.PH)pileFill();
  for(const c of PILE)if(vis(c.x,c.y,24))put(c);
  /* 砕けて砂に沈んでいく塊：地面から下は描かない（スッと消えず、沈んで見えなくなる） */
  for(const c of SINK){if(!vis(c.x,c.y,24))continue;const cr=Math.cos(c.rot),sr=Math.sin(c.rot),xi=Math.max(102,Math.min(638,Math.round(c.x))),lim=(CHS.FL[xi]||3960)-(CHS.PH[xi]||0)+1;
    for(const q of c.px){const x=q[0]*cr-q[1]*sr,y=q[0]*sr+q[1]*cr,X=Math.round(c.x+x),Y=Math.round(c.y+y);if(Y>lim)continue;aP(X,Y,[q[2],q[3],q[4]])}}
  /* 割れる前の天井：落ち始めるまで、元の場所に張りついたまま描く（パッと消えない） */
  for(const c of CH)if(vis(c.x,c.y,24))put(c)}
/* 天井ごと崩れる：割れる前の天井の絵をそのまま使った塊が、時間差でばらばらと落ちる */
collapseCeiling=function(){if(G.collapsed)return;G.collapsed=true;
  try{CHS.img=ceilCapture()}catch(e){CHS.img=null}
  carveNow(390,3540,190,125);G.doors.HOLE.on=false;G.doors.HOLE.open=1;chunkInit();CHS.on=true;CHS.t=0;
  flash=1;flc=[235,225,205];shake=24;vshake=Math.max(vshake,10);FXC.impact();
  if(CHS.img){gridChunks(CHS.img);spawnChunks(110,CHS.img,{small:true})}
  for(let i=0;i<260;i++)dust.push({x:200+R()*380,y:3420+R()*230,vx:(R()-.5)*1.6,vy:R()*2.2,l:3+R()*1.5})};

/* ---------- 3. 背景に落ち続ける瓦礫の影（崩落の危機） ---------- */
const BD={c:{},q:0,qt:0,qn:3};
function bdSprite(li,k){const key=li+'_'+k;if(BD.c[key])return BD.c[key];const sz=[[5,7,6],[8,11,9],[12,17,14]][li][k%3],S=3,w=sz*2+4,h=sz*2+4,c=mk(w*S,h*S),g=c.getContext('2d');g.scale(S,S);
  const ph=k*1.7+li;g.fillStyle='rgb(255,0,0)';g.beginPath();const n=7+(k%3);for(let i=0;i<n;i++){const a=i/n*6.283,rad=sz*(.6+.4*Math.abs(Math.sin(a*1.7+ph)))*(.75+.25*Math.cos(a*2.3+ph));const x=w/2+Math.cos(a)*rad,y=h/2+Math.sin(a)*rad*.85;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.fill();
  const d=g.getImageData(0,0,w*S,h*S).data,out=mk(w,h),og=out.getContext('2d'),im=og.createImageData(w,h),o=im.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let n2=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++)if(d[((y*S+j)*w*S+(x*S+i))*4+3]>=128)n2++;if(n2>=5){const p=(y*w+x)*4;o[p+3]=255;o[p]=o[p+1]=o[p+2]=(x+y<w*.9&&n2>=8)?1:0}}
  og.putImageData(im,0,0);out.cw=w;out.ch=h;return BD.c[key]=out}
{const _sf=startFishDraw;startFishDraw=function(ctx,li){_sf(ctx,li);try{bgDebrisTint(ctx,li)}catch(e){}}}
function bgDebrisTint(ctx,li){if(!G.collapsed||!BOSS.done||DEF.on||state==='ending'||state==='title'||state==='title2'||cy<3000)return;
  /* 落ちる位置は「時間×速さ」ではなく、速さを少しずつ足し合わせた値で決める（速さが変わった瞬間に、全部の瓦礫が別の位置へ飛ばないように） */
  if(!BD.ph){BD.ph=[0,0,0];BD.lt=[t,t,t];BD.mu=1}
  {const dtp=Math.min(.1,Math.max(0,t-BD.lt[li]));BD.lt[li]=t;if(li===0)BD.mu+=((BD.q>0?1.4:1)-BD.mu)*Math.min(1,dtp*1.5);BD.ph[li]+=dtp*BD.mu}
  const wy=cy+H/2,bs=waterCol(wy),dk=[.5,.36,.24][li],col=`rgb(${bs[0]*dk|0},${bs[1]*dk|0},${bs[2]*dk|0})`,n=[15,12,9][li],sp=[22,40,66][li]*.78,PW=W+80;
  for(let i=0;i<n;i++){const hs=anHash(i+li*31,li+9,77),hs2=anHash(i+li*31,li+9,78),hs3=anHash(i+li*31,li+9,79),vel=sp*(.7+hs2*.8);
    const y=((BD.ph[li]*vel+hs*(H+120))%(H+120))-60,x=((hs3*PW*3.1+Math.sin(t*.4+hs*9)*10)%PW)-40,k=(hs*97|0)%6,spr=bdSprite(li,k),rot=t*(hs2-.5)*.8+hs*6;
    const key='t'+li+k+col;let tc=BD.c[key];if(!tc){tc=mk(spr.width,spr.height);const g=tc.getContext('2d');g.drawImage(spr,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,spr.width,spr.height);tc.cw=spr.cw;tc.ch=spr.ch;BD.c[key]=tc;if(Object.keys(BD.c).length>400)BD.c={}}
    ctx.save();ctx.globalAlpha=[.78,.86,.92][li];ctx.translate(Math.round(x),Math.round(y));ctx.rotate(rot);ctx.drawImage(tc,-tc.cw/2,-tc.ch/2);ctx.restore()}
  ctx.globalAlpha=1}

/* ---------- 4. 崩落の危機の音楽・ゆれ ---------- */
const ESCM={on:false,hb:0,qk:3,drone:null};
function escMusicStart(){if(ESCM.drone||!AC||!master)return;try{const g=AC.createGain(),f=AC.createBiquadFilter(),n=AC.currentTime;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(1,n+3);f.type='lowpass';f.frequency.value=220;f.connect(g).connect(master);
  const os=[[55,'sawtooth',.05],[58.27,'sawtooth',.045],[110,'triangle',.03],[82.4,'sawtooth',.022]].map(([fr,ty,v])=>{const o=AC.createOscillator(),og=AC.createGain();o.type=ty;o.frequency.value=fr;og.gain.value=v;o.connect(og).connect(f);o.start();return o});
  const lf=AC.createOscillator(),lg=AC.createGain();lf.frequency.value=.15;lg.gain.value=120;lf.connect(lg).connect(f.frequency);lf.start();ESCM.drone={g,os,lf}}catch(e){}}
function escMusicStop(){const D=ESCM.drone;if(!D)return;ESCM.drone=null;try{D.g.gain.setTargetAtTime(0,AC.currentTime,.7);setTimeout(()=>{try{D.os.forEach(o=>o.stop());D.lf.stop();D.g.disconnect()}catch(e){}},4000)}catch(e){}}
function escTick(dt){const on=escaping&&state==='play';if(on&&!ESCM.drone)escMusicStart();if(!on&&ESCM.drone)escMusicStop();if(!on)return;
  ESCM.hb-=dt;if(ESCM.hb<=0){ESCM.hb=.86;heart(.26)}
  ESCM.qk-=dt;BD.q=Math.max(0,BD.q-dt);
  if(ESCM.qk<=0){ESCM.qk=3.2+R()*3.4;BD.q=2.2;vshake=Math.max(vshake,3.5);shake=Math.max(shake,5);FXC.land(.12);fxNoise({d:2.2,v:.16,lp:420,a:.2});for(let i=0;i<40;i++)dust.push({x:camX+R()*W,y:camY-6,vx:(R()-.5)*.4,vy:.8+R()*1.6,l:2.4})}}

/* ---------- 5. 緑がかった魂（上から降りてくる別の光） ---------- */
const GS={on:false,x:0,y:0,a:0,tr:[],side:1,d0:100,done:0};
const GR=[];
function drawGreenSoul(){const c=[178,255,208],c2=mix(c,[255,255,255],.45),c3=mix(c,[0,0,0],.15),x=GS.x,y=GS.y,f=GS.a,pl=.85+.15*Math.sin(t*5);
  for(let i=0;i<GS.tr.length;i++){const q=GS.tr[i],a=(1-i/GS.tr.length)*.5*f;eP(q[0],q[1],c,a)}
  eP(x,y,mix(c,[255,255,255],.75),1.2*f);[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>eP(x+a,y+b,c2,.8*f*pl));[[1,1],[-1,1],[1,-1],[-1,-1],[0,-2]].forEach(([a,b])=>eP(x+a,y+b,c3,.35*f*pl));
  for(let k=0;k<6;k++){const an=t*1.6+k*1.047;eP(x+Math.cos(an)*3.4,y+Math.sin(an)*3.4,c,.18*f)}
  {const sg=(DEF.on&&DEF.s===3)?.5:1;L(x,y,95*sg,mix(c,[255,255,255],.2),.75*f*pl*(sg<1?.7:1));L(x,y,30*sg,c2,.6*f)}for(let i=0;i<4;i++){const a=t*.9+i*1.571;for(let r=3;r<9;r+=2)eP(x+Math.cos(a)*r,y+Math.sin(a)*r,c2,.4*f*(1-r/10))}}
/* 食べられる場面だけ重ねる、大きなあご（真上を向いた頭から、左右に開いたあごが閉じていく） */
function drawJaws(){const h=headP(),m=FIN.mo,pu=.7+.3*Math.sin(t*6);
  for(const sd of[-1,1]){const tipx=6+22*m;let px=0,py=0;
    for(let u=0;u<=1.001;u+=.015){const x=h[0]+sd*(11+(tipx-11)*u+9*Math.sin(u*Math.PI)*(.4+.6*m)),y=h[1]+10-44*u,w=3.2*(1-u*.75);
      for(let o=-w;o<=w;o+=1){aP(x+o*.9,y,o<-w*.3?[120,28,36]:[78,18,28])}eP(x+sd*w,y,[255,70,60],.55*pu);px=x;py=y}
    /* 歯：内側へ向かって並ぶ */
    for(let u=.25;u<=.92;u+=.12){const x=h[0]+sd*(11+(tipx-11)*u+9*Math.sin(u*Math.PI)*(.4+.6*m)),y=h[1]+10-44*u,len=6-u*3;for(let k=1;k<=len;k++){const tx=x-sd*k,ty=y+k*.35;aP(tx,ty,[238,228,214]);if(k>len-2)eP(tx,ty,[255,235,220],.4)}}
    eP(px,py,[255,120,100],.9);L(px,py,12,[255,60,50],.3)}
  L(h[0],h[1]+4,40,[255,40,40],.22)}
function grRing(x,y,sp,col){GR.push({x,y,r:2,l:1,sp,c:col||[190,255,215]})}
function grUpdate(dt){for(let i=GR.length-1;i>=0;i--){const q=GR[i];q.r+=q.sp;q.l-=dt*(SLOW<1?.9/Math.max(.2,SLOW)*.4:.9);if(q.l<=0)GR.splice(i,1)}}
{const _bd=bossDraw;bossDraw=function(){_bd();try{if(GS.on)drawGreenSoul();for(const q of GR){const n=Math.max(16,q.r*5|0);for(let i=0;i<n;i++){const a=i/n*6.283;eP(q.x+Math.cos(a)*q.r,q.y+Math.sin(a)*q.r,q.c,q.l*.85)}L(q.x,q.y,q.r*1.4+10,q.c,q.l*.25)}}catch(e){}}}

/* ---------- 6. 演出の台本 ---------- */
const FIN={mouth:null,hb:0,ek:1,ecol:null,wob:0,tgt:[370,3800],rt:0,chomp:0,lastChomp:0,rage:0,impacted:false,fadeT:0};
const ez=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
/* 演出用：寄り引きを即座に切り替える／カメラを瞬間移動する／体を真下へまっすぐ伸ばす */
function finZoom(z){z=Math.round(z*100)/100;ZMT=z;if(Math.abs(ZM-z)>.004){ZM=z;resize()}}
function finSnap(x,y){camX=clamp(x-W/2,0,WW-W);camY=clamp(y-H*.5,0,WH-H)}
function finTrail(){BOSS.trail=[];for(let i=0;i<600;i++)BOSS.trail.push([BOSS.x+Math.sin(i*.03)*7,BOSS.y+i*1.1]);if(typeof buildSpine==='function')buildSpine()}
/* 口は自分で直接動かす（本体のなめらか処理をバイパス） */
{const _bu=bossUpdate;bossUpdate=function(dt){_bu(dt);if(DEF.on&&FIN.mouth!==null&&BOSS.on)BOSS.gp=FIN.mouth}}
{const _dl=drawLevi;drawLevi=function(B){if(B&&B.fill===bossFill&&DEF.on){B.eyeK=FIN.ek;B.eyeCol=FIN.ecol;B.eyeBig=FIN.ek>.6?(FIN.ecol&&FIN.ecol[0]>200?44:30):0}return _dl(B)}}
{const _ob=bossDefeat;bossDefeat=function(){_ob();/* どこで倒しても同じ映像になるよう、ソウルイーターと体(のっとっている魚)を決まった配置へ置き直す */
  try{const f=$('fade');if(f){f.style.transition='none';f.style.opacity=1;requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transition='opacity .9s';f.style.opacity=0}))}
    BOSS.x=HC[0]+8;BOSS.y=3866;BOSS.vx=BOSS.vy=0;BOSS.ang=Math.PI;BOSS.trail=[];for(let i=0;i<600;i++)BOSS.trail.push([BOSS.x+i*1.05,BOSS.y+Math.sin(i*.02)*9]);if(typeof buildSpine==='function')buildSpine();
    const P=host||soul;P.x=HC[0]-62;P.y=3836;P.vx=P.vy=0;if(host){host.ang=0;host.dir=1}else{soul.x=HC[0]-62;soul.y=3836}
    SLOW=1;ZMT=1.55;DEF.cx=BOSS.x;DEF.cy=BOSS.y}catch(e){}
  FIN.mouth=null;FIN.ek=1;FIN.ecol=null;FIN.hb=0;FIN.cu=0;FIN.ap=0;FIN.aw=0;FIN.impacted=false;FIN.fadeT=0;GS.on=false;GS.done=0;FIN.dr=-1;BOSS.fade=1;BOSS.fin=1;DEF.s=0;DEF.t=0;BOSS.mode='fin';FXC.death()}}
const headP=()=>SP.length?SP[0]:[BOSS.x,BOSS.y];
function setBoss(vx,vy){BOSS.vx=vx/.97;BOSS.vy=vy/.97}
function steerBoss(tx,ty,spd,acc){const h=headP(),dx=tx-h[0],dy=ty-h[1],d=Math.hypot(dx,dy)||1,v=Math.min(spd,d*.5+.4);BOSS.vx+=(dx/d*v-BOSS.vx)*acc;BOSS.vy+=(dy/d*v-BOSS.vy)*acc}
defScript=function(dt){const D=DEF;D.t+=dt;const k=D.t,P=host||soul;BOSS.glow=BOSS.glow||0;
  FIN.hb-=dt;
  if(D.s===0){/* ① 力尽きる：目の光がゆっくり消えていく（寄り） */
    BOSS.mode='fin';BOSS.op=.45;FIN.mouth=.3;BOSS.red=0;BOSS.hurt=0;SLOW=1;
    const e=ez(k/5.4);FIN.ek=1-e;FIN.ecol=null;BOSS.glow=.55*(1-e);steerBoss(HC[0],3860,.15,.03);
    if(host){host.vx*=.9;host.vy*=.9}
    const h=headP();D.cx=h[0]+14;D.cy=h[1]-2;ZMT=1.55+.2*Math.sin(k*.4);
    if(R()<.3*(1-e))burst.push({x:h[0]+(R()-.5)*20,y:h[1]+(R()-.5)*14,vx:(R()-.5)*.5,vy:-.3-R()*.4,l:1.2,c:[255,70,55]});
    if(k>5.4&&!FIN.off){FIN.off=1;FXC.eyeOff()}
    if(k>5.8){D.s=1;D.t=0;FIN.off=0}}
  else if(D.s===1){/* ② 自分の体から魂がはじき出される */
    BOSS.mode='fin';FIN.ek=0;BOSS.glow=0;FIN.mouth=.3;ZMT=1.55;const hx=host?host.x:soul.x,hy=host?host.y:soul.y;D.cx=hx;D.cy=hy-6;
    steerBoss(HC[0],3870,.05,.05);
    if(host&&!D.ej){host.vx*=.9;host.vy*=.9;if(k>.15&&k<.55)host.x+=Math.sin(k*70)*.35;if(k>.3&&k<.55&&((k*20)|0)%2===0)eP(host.x,host.y,[255,255,255],.5)}
    if(!D.ej&&k>.55&&host){D.ej=true;const dir=BOSS.x>host.x?-1:1,ex=host.x,ey=host.y;makeDown(host);host=null;soul.x=ex;soul.y=ey-3;soul.vx=dir*2.6;soul.vy=-1.8;soul.form=1;soul.timed=false;possCd=3;
      flash=.9;flc=[255,255,255];shake=9;tone(140,.5,.3,'square',40);tone(880,.6,.1,'sine',200);sfxOne('bub',.55,{lp:3500,cd:.5});ring(ex,ey,1.6);setTimeout(()=>ring(ex,ey,1),160);
      for(let i=0;i<34;i++){const a=R()*6.283,sp=.8+R()*2;burst.push({x:ex,y:ey-2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:1,c:[255,240,220]})}}
    if(D.ej){soul.vx*=.95;soul.vy+=(-.9-soul.vy)*.05;if(R()<.5)burst.push({x:soul.x,y:soul.y,vx:(R()-.5)*.4,vy:(R()-.5)*.4,l:.6,c:[200,230,255]});D.cx=soul.x;D.cy=soul.y-6}
    if(k>3.4){D.s=2;D.t=0;FIN.cu=0;FIN.ek=0;FIN.mouth=.2}}
  else if(D.s===2){/* ③ カット：ソウルイーターの顔。画面がぐいっと寄った瞬間、目が再び赤く点灯する */
    BOSS.mode='fin';BOSS.red=.15;BOSS.glow=0;SLOW=1;FIN.ecol=[255,52,40];BOSS.vx=BOSS.vy=0;const h=headP();D.cx=h[0]+4;D.cy=h[1]-1;
    if(!FIN.cu){FIN.cu=1;finZoom(1.0);finSnap(D.cx,D.cy);FIN.ek=0;FIN.mouth=.2}
    const p=ez((k-.5)/.45);finZoom(1.0+1.5*p);                                                  /* 0.5〜0.95秒で一気に寄る */
    if(k>.45&&k<1){camX+=(clamp(D.cx-W/2,0,WW-W)-camX)*.5;camY+=(clamp(D.cy-H*.5,0,WH-H)-camY)*.5}
    if(k>.98){const e=ez((k-.98)/.14);FIN.ek=e;if(!FIN.aw){FIN.aw=1;FXC.dun()}}
    FIN.mouth=.2+.35*ez((k-1.1)/1.2);
    if(k>2.7){D.s=3;D.t=0;FIN.aw=0;FIN.cu=0;FIN.sl=0;FIN.ek=1}}
  else if(D.s===3){/* ④ 食べられる瞬間：魂が閉じていくあごの間を上へ逃げる／上から別の魂が降りてきて、魂と明確にすれ違い、そのままソウルイーターへ突撃 */
    BOSS.mode='fin';FIN.ecol=[255,52,40];FIN.ek=1;BOSS.red=.5;
    if(!FIN.sl){FIN.sl=1;FIN.f3=0;FIN.mo=1;FIN.cross=0;FIN.rise=0;FIN.ap=1;FIN.apT=0;FIN.sw=0;
      finZoom(1.3);soul.x=HC[0];soul.y=3730;soul.vx=soul.vy=0;BOSS.x=soul.x;BOSS.y=soul.y+196;BOSS.vx=BOSS.vy=0;BOSS.ang=-Math.PI/2;FIN.mouth=1;finTrail();
      D.cx=soul.x;D.cy=soul.y;finSnap(D.cx,D.cy);FIN.hx=BOSS.x;FIN.hy=headP()[1]}
    if(FIN.ap){/* 魂が画面の中央あたりで上へ泳ぎ、そこへ下から真上にソウルイーターが泳いでくる（口は大きく開いている） */
      FIN.apT+=dt;soul.vx=soul.vy=0;soul.y-=1.0;BOSS.y-=4.4;BOSS.vx=BOSS.vy=0;BOSS.ang=-Math.PI/2;FIN.mouth=1;finTrail();D.cx=soul.x-.11*W/ZM;D.cy=soul.y-.07*H/ZM;ZMT=1.3;shake=Math.max(shake,1.2);
      if(FIN.apT>=FIN.sw*.5){FIN.sw++;try{sfxOne(FIN.sw%2?'sa':'sb',.5,{cd:.25})}catch(e){}}
      if(headP()[1]<=soul.y+28){FIN.ap=0;BOSS.y=soul.y+28;finTrail();FXC.slow();flash=.6;flc=[255,255,255]}
      return}
    const h=headP();FIN.f3++;const f=FIN.f3;BOSS.vx=BOSS.vy=0;BOSS.ang=-Math.PI/2;FIN.mouth=FIN.mo;/* ソウルイーター本来の口：開いた状態からゆっくり閉じていく */
    const crossed=FIN.cross>0,since=crossed?f-FIN.cross:0,hold=crossed&&since<16;
    /* 時間：最初はスロー → すれ違う瞬間に一瞬止まる → 元の速さに戻る */
    const tg=crossed&&since>=16?1:.16;SLOW+=(tg-SLOW)*(tg===1?.25:.12);if(tg===1&&SLOW>.97)SLOW=1;
    if(!hold){FIN.mo=Math.max(.2,FIN.mo-(crossed?.014:.0024))}
    /* 魂：あごの間を、少しずつ上へ逃げようとする */
    if(!hold)FIN.rise+=crossed?.9:.14;
    soul.x=h[0]-4+Math.sin(f*.8)*(crossed?.3:.5);soul.y=h[1]-28-FIN.rise;soul.vx=soul.vy=0;
    {const pu=.6+.4*Math.sin(f*.3);L(h[0],h[1],30,[255,50,40],.16+.08*pu)}
    const vh=H/Math.max(1,ZMT);ZMT+=(2.1-ZMT)*.08;D.cx=soul.x-.11*W/ZM;D.cy=soul.y-.07*H/ZM;
    if(!GS.on&&f>=36&&!GS.done){GS.on=true;GS.done=1;GS.a=0;GS.tr=[];GS.x=soul.x+14;GS.y=D.cy-vh*.5-6;FXC.green();flash=Math.max(flash,.3);flc=[200,255,225]}
    if(GS.on){GS.a=Math.min(1,GS.a+.04);
      if(!crossed){GS.x+=(soul.x+14-GS.x)*.1;GS.y+=.85;/* 魂のすぐ横を同じ高さで通り過ぎる */
        if(GS.y>=soul.y-1){FIN.cross=f;flash=Math.max(flash,.45);flc=[215,255,235];tone(1760,1.6,.07,'sine',2637)}}
      else if(!hold){const dx=h[0]+8-GS.x,dy=h[1]+4-GS.y,d=Math.hypot(dx,dy)||1,v=Math.min(d,2.6);GS.x+=dx/d*v;GS.y+=dy/d*v}
      GS.tr.unshift([GS.x,GS.y]);if(GS.tr.length>38)GS.tr.pop();
      if(crossed&&Math.hypot(h[0]+8-GS.x,h[1]+4-GS.y)<7&&GS.a>.5){D.s=4;D.t=0;GS.on=false;SLOW=1;BOSS.vx=BOSS.vy=0;flash=.9;flc=[225,255,235];shake=7;FXC.hit();FIN.ecol=[200,255,225];FIN.ek=1.3;FIN.mouth=.5}}}
  else if(D.s===4){/* ⑤-1 固まる：2秒ほど、ぴたりと止まる */
    BOSS.mode='fin';BOSS.vx=BOSS.vy=0;const h=headP();SLOW+=(1-SLOW)*.08;if(SLOW>.97)SLOW=1;
    FIN.mouth=.5;FIN.ecol=k<1.4?[200,255,225]:[255,120,90];FIN.ek=1.15+.15*Math.sin(k*12);BOSS.red=0;BOSS.glow=.35*Math.max(0,1-k/2);
    if(!FIN.fz){FIN.fz=1;FXC.freeze()}
    soul.vx*=.96;soul.vy+=(-.25-soul.vy)*.05;if(Math.floor(k*2.2)!==FIN.rg){FIN.rg=Math.floor(k*2.2);grRing(h[0],h[1],.9,k<1.4?[190,255,215]:[255,150,120])}
    D.cx=(soul.x+h[0]*2)/3;D.cy=(soul.y+h[1]*2)/3;ZMT+=(1.55-ZMT)*.03;
    if(k>2.2){D.s=5;D.t=0;FIN.fz=0;FIN.rg=-1;FIN.ecol=[255,40,30];FIN.ek=1.3;BOSS.red=1;FIN.rt=0;FIN.rage=0;FXC.rage();sfxMonster('roar');flash=.8;flc=[255,120,90];shake=12}}
  else if(D.s===5){/* ⑤-2 暴れる → 天井へ正面衝突 */
    BOSS.mode='fin';FIN.ecol=[255,40,30];FIN.ek=1.3;BOSS.red=1;BOSS.glow=0;SLOW=1;const h=headP();
    FIN.chomp+=dt*9;FIN.mouth=.55+.45*Math.sin(FIN.chomp);
    /* 魂は巻き込まれないように脇へ避ける */
    const sx=soul.x<HC[0]?HALL[0]+55:HALL[2]-55;soul.vx+=((sx-soul.x)*.02-soul.vx)*.06;soul.vy+=(-.3-soul.vy)*.06;
    if(k<2.7){FIN.rt-=dt;if(FIN.rt<=0){FIN.rt=.42;FIN.tgt=[HALL[0]+60+R()*(HALL[2]-HALL[0]-120),HALL[1]+80+R()*200];if(R()<.5)sfxMonster('roar')}
      steerBoss(FIN.tgt[0],FIN.tgt[1],3.6,.1);shake=Math.max(shake,5);vshake=Math.max(vshake,2.5);ZMT+=(.95-ZMT)*.04;D.cx=h[0];D.cy=h[1]}
    else if(k<3.3){/* 下へ身をひいて、ためる */
      steerBoss(HC[0],3900,2.2,.12);shake=Math.max(shake,3);ZMT+=(.82-ZMT)*.05;D.cx=HC[0];D.cy=3770;if(!FIN.wu){FIN.wu=1;fxOsc({type:'sawtooth',f:70,f2:240,d:.7,v:.14,a:.1,lp:1200})}}
    else{/* 一直線に天井へ */
      const sp=Math.min(6.2,2.2+(k-3.3)*9);steerBoss(HC[0],HALL[1]-80,sp,.35);if(!FIN.dv){FIN.dv=1;sfxMonster('roar');vshake=Math.max(vshake,8)}
      D.cx=HC[0];D.cy=3740;ZMT+=(.78-ZMT)*.06;
      if(h[1]<HALL[1]+22){D.s=6;D.t=0;FIN.wu=0;FIN.dv=0;FIN.impacted=true;setBoss(0,0);BOSS.vx=BOSS.vy=0;BOSS.mode='fin';collapseCeiling();FIN.ecol=[255,40,30]}}}
  else if(D.s===6){/* ⑥ 正面衝突：ぴたりと止まり、崩れる天井とともに目の光を失う。瓦礫に埋もれていく */
    BOSS.mode='fin';SLOW=1;FIN.fadeT+=dt;const h=headP(),f=ez(k/6.2);
    D.cx=HC[0];D.cy=3720;ZMT+=(.74-ZMT)*.04;shake=Math.max(shake,k<3?9:2.5);
    FIN.ek=Math.max(0,1.3*(1-f));FIN.ecol=[255,40,30];BOSS.red=Math.max(0,1-k/2.2);BOSS.glow=0;FIN.mouth=Math.max(.05,.5*(1-f));
    if(k<1.6)setBoss(0,0);else steerBoss(h[0]+(R()-.5)*.2,HALL[3]-30,.28,.02);
    if(k>4.6&&BOSS.fade>0)BOSS.fade=Math.max(0,1-(k-4.6)/3.6);
    if(k>2&&k<7&&R()<.5)dust.push({x:BOSS.x+(R()-.5)*160,y:BOSS.y+(R()-.5)*120,vx:(R()-.5)*.5,vy:.4+R()*.6,l:2});
    soul.vx*=.96;soul.vy*=.96;
    if(k>8.4||BOSS.fade<=0&&k>7.6){BOSS.on=false;BOSS.done=true;DEF.on=false;GS.on=false;FIN.mouth=null;afterCollapse()}}}
/* 前の台本の変数が残らないように */
{const _ac=afterCollapse;afterCollapse=function(){_ac();/* 魂が壁・瓦礫に挟まって動けなくならないよう、余白のある場所へ置き直す */
  {const free=(x,y)=>{for(let a=0;a<8;a++)if(solid(x+Math.cos(a*.785)*7,y+Math.sin(a*.785)*7))return false;return !solid(x,y)};
   if(!free(soul.x,soul.y)){let best=null,bd=1e9;for(let r=4;r<=160&&!best;r+=4)for(let a=0;a<24;a++){const x=soul.x+Math.cos(a*.2618)*r,y=soul.y+Math.sin(a*.2618)*r;if(free(x,y)){const d=r+(y<soul.y?20:0);if(d<bd){bd=d;best=[x,y]}}}
     if(best){soul.x=best[0];soul.y=best[1]}}
   soul.vx=soul.vy=0;LEASH.last=[soul.x,soul.y]}FIN.mouth=null;FIN.ek=1;FIN.ecol=null;SLOW=1;ZMT=1;BOSS.vx=BOSS.vy=0}}
/* 動く部分の更新 */
{const _u3=update;update=function(dt){_u3(dt);try{chunkUpdate(dt);grUpdate(dt);escTick(dt);
  if(GS.on&&state!=='bossEnd')GS.on=false}catch(e){}}}
{const _pd2=pulseDraw;pulseDraw=function(){_pd2();try{chunkDraw()}catch(e){}}}
/* 音楽：撃破の演出中は、通常の曲を止める（自前の効果音と音楽で作る） */
{const _bp=bgmPick;bgmPick=function(){if(state==='bossEnd')return[null,0];return _bp()}}
/* ボス部屋の光る小魚（お供）は、ボス部屋の中では描かない */
{const _ed=escDraw;escDraw=function(){const P=host||soul;if(P&&((inHall(P.x,P.y)&&!BOSS.done)||BOSS.on||state==='bossEnd'||state==='bossIntro'))return;_ed()}}
/* ボス戦のエリアで泳いでいる青く光る魚の群れは出さない */
for(let i=schools.length-1;i>=0;i--){const s=schools[i];if(s.hx>100&&s.hx<700&&s.hy>3540&&s.hy<4010)schools.splice(i,1)}
/* 崩落で足場（地面・天井）がなくなったところの海藻・サンゴ・ぶら下がる植物は、残さず消す */
{let pt=0;const R0=[130,3300,650,3720],inR=(x,y)=>x>R0[0]&&x<R0[2]&&y>R0[1]&&y<R0[3];
 const supD=(x,y)=>{for(let k=-3;k<=10;k++)if(solidM(x,y+k))return true;return false},supU=(x,y)=>{for(let k=-3;k<=10;k++)if(solidM(x,y-k))return true;return false};
 const purge=(a,up)=>{if(!a)return;for(let i=a.length-1;i>=0;i--){const q=a[i],x=Array.isArray(q)?q[0]:q.x,y=Array.isArray(q)?q[1]:q.y;if(typeof x!=='number'||!inR(x,y))continue;if(!(up||q.hang?supU(x,y):supD(x,y)))a.splice(i,1)}};
 const _up=update;update=function(dt){_up(dt);if(!G.collapsed)return;pt-=dt;if(pt>0)return;pt=.4;
   try{purge(DF.items);purge(REEF);purge(HANG,true);purge(FK);purge(GRASS);purge(FANS);purge(FGK);purge(kelps);purge(ferns);purge(HARPS);purge(LKELP);purge(bulbs);purge(anems);purge(mushs)}catch(e){}}}
