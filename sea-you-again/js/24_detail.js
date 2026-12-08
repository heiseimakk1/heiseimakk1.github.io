/* ---------- 生き物の細部：アカチョウチンクラゲ・メンダコ・ユノハナガニ（と、噴出孔にむらがる群れ） ---------- */

/* アカチョウチンクラゲ：深い赤のドーム、縁の放射状の溝と波打つふち、長い触手が1本だけ */
function drawAtolla(a){const x=Math.round(a.x),y=Math.round(a.y),pu=Math.sin(t*1.1+a.ph),rx=8.5+pu*.5,ry=6.2-pu*.4;
  for(let dy=-8;dy<=1;dy++)for(let dx=-10;dx<=10;dx++){const e=(dx/rx)**2+(dy/ry)**2;if(e>1||dy>0)continue;
    const ang=Math.atan2(-dy,dx),groove=Math.abs(Math.sin(ang*10))<.14&&e>.35,rim=e>.72;
    let c=rim?[132,18,34]:[98,10,26];if(dy<-ry*.5)c=[120,20,36];if(groove)c=[62,6,20];if(e<.16)c=[170,40,50];
    aP(x+dx,y+dy,c)}
  /* ふちの小さな房（縁の波） */
  for(let k=-9;k<=9;k++){if(Math.abs(k)>rx)continue;const w=(k&1)?1:0;aP(x+k,y+1+w,[140,22,38]);if(!w)aP(x+k,y+2,[96,12,28])}
  /* 長い触手（1本）と短い糸 */
  let px=x+4,py=y+2;for(let i=0;i<26;i++){px+=Math.sin(t*.9+i*.28+a.ph)*.55;py+=1;aP(px,py,i<8?[150,26,40]:[110,16,30]);if(i<8)aP(px+1,py,[110,16,30])}
  for(let k=-6;k<=6;k+=3){let qx=x+k,qy=y+2;for(let i=0;i<5;i++){qx+=Math.sin(t+i+k)*.3;qy+=1;aP(qx,qy,[96,12,28])}}
  eP(x,y-2,[255,90,80],.18+.06*pu);
  if(a.lit>0){const ph=(2.5-a.lit)*6;for(let k=0;k<22;k++){const an=k/22*6.283+ph,b=Math.pow(Math.max(0,Math.sin(an*2-ph*2)),4);eP(x+Math.cos(an)*rx,y-Math.abs(Math.sin(an))*ry*.9,[90,180,255],b*a.lit*.6)}L(x,y,32,[90,180,255],.25*Math.min(1,a.lit))}}

/* メンダコ：耳のようなひれ、丸い体、水かきのスカート、大きな横向きの目 */
function drawDumbo(a){const x=Math.round(a.x),y=Math.round(a.y),fl=Math.sin(t*3+a.ph),sk=Math.sin(t*1.5+a.ph);
  const P1=[246,184,170],P2=[226,150,140],P3=[196,118,116],Pw=[255,214,200];
  /* 水かきのスカート（下に広がり、8本の腕の先が小さくとがる） */
  for(let dx=-6;dx<=6;dx++){const hh=3+Math.round(Math.cos(dx/6*1.4)*2+sk*.5);for(let dy=0;dy<=hh;dy++)aP(x+dx,y+2+dy,dy>hh-1?P3:(dx&1?P2:P1));if((dx&1)===0)aP(x+dx,y+3+hh,P3)}
  /* 胴 */
  for(let dy=-5;dy<=2;dy++)for(let dx=-6;dx<=6;dx++){if((dx/6)**2+(dy/5)**2>1)continue;aP(x+dx,y+dy,dy<-2?Pw:dy>0?P2:P1)}
  /* 耳のようなひれ（ぱたぱた） */
  for(const sd of[-1,1]){const ex=x+sd*7,ey=y-3-fl*.8;for(let dy=-3;dy<=3;dy++)for(let dx=-2;dx<=3;dx++){if((dx-.5)**2/6+(dy/3)**2>1)continue;aP(ex+sd*dx,ey+dy,dx>1?P3:dy<-1?Pw:P1)}aP(ex+sd,ey,[236,140,140])}
  /* 目：大きく横向き、白いハイライト */
  for(const sd of[-1,1]){aP(x+sd*3,y-1,[24,18,30]);aP(x+sd*3,y,[24,18,30]);aP(x+sd*4,y-1,[24,18,30]);aP(x+sd*4,y,[24,18,30]);aP(x+sd*3,y-1,[240,240,250])}
  eP(x,y,[255,200,190],.1)}

/* ユノハナガニ：ふつうのカニの形。白っぽい丸いこうら、目、3対の脚、なめらかな2本のはさみ */
function drawYeti(h,mode){const wk=mode==='frail'||mode==='down',d=(h.vx||0)<-.05?-1:(h.vx||0)>.05?1:(h.dir||1);if(!wk&&mode!=='scenery')h.dir=d;const x=h.x,y=h.y,tt=t+h.ph,sw=Math.min(1,Math.hypot(h.vx||0,h.vy||0)*2);
  const BD=wk?[214,166,156]:[242,234,218],BM=wk?[190,142,134]:[222,212,194],BS=wk?[164,118,110]:[190,178,158],CL=wk?[226,176,166]:[248,240,228],CT=wk?[190,120,110]:[226,196,184],LG=wk?[186,138,130]:[214,204,186],EY=[18,18,24];
  const op=h.grabT!==undefined&&h.grabT<.3?Math.sin(h.grabT/.3*Math.PI):h.held?.2:0,wv=mode==='scenery'?Math.sin(tt*1.1)*1.2:0;
  /* 脚：左右に3本ずつ（関節で折れ曲がる）。歩くとき交互に動く */
  for(let k=0;k<3;k++)for(const sd of[-1,1]){const ph=tt*(wk?.8:6)*(.3+sw)+k*2.1+(sd>0?Math.PI:0),bx=x+sd*(4+k*.6),by=y+1+k*.5,kx=bx+sd*(3.6+k*.4),ky=by-1.6+Math.sin(ph)*1.3*sw,fx=kx+sd*(1.6+k*.3)+Math.cos(ph)*1.2*sw,fy=y+5.2+Math.max(0,Math.sin(ph+1))*-1.1*sw;
    line(bx,by,kx,ky,(px,py)=>aP(px,py,BS));line(kx,ky,fx,fy,(px,py)=>aP(px,py,LG))}
  /* こうら：横に広い丸み。縁に小さなとげの節 */
  for(let dy=-4;dy<=3;dy++)for(let dx=-7;dx<=7;dx++){const e=dx*dx/49+dy*dy/16;if(e>1)continue;let c=dy<-2?BD:dy>1?BS:BM;if(dy===-3&&Math.abs(dx)<4)c=CL;if(e>.8&&dy>-2)c=BS;aP(x+dx,y+dy,c)}
  for(const sd of[-1,1]){aP(x+sd*7,y-1,BS);aP(x+sd*6,y-3,BM)}
  /* 目（短い柄の先の黒い点） */
  for(const sd of[-1,1]){aP(x+sd*2,y-4,BM);aP(x+sd*2,y-5,EY)}
  /* はさみ：ひじ・うで・つめ。つかむときは向いている側が前へ伸びる */
  for(const sd of[-1,1]){const lead=sd===d,reach=lead?op:0,wob=lead?0:wv*.4;
    const sx=x+sd*5,sy=y-1,ex=x+sd*(8+reach*3),ey=y-4+reach*2.5+wob,wx=x+sd*(9.5+reach*5.5),wy=y-7+reach*6+wob;
    line(sx,sy,ex,ey,(px,py)=>{aP(px,py,CL);aP(px,py+1,BM)});line(ex,ey,wx,wy,(px,py)=>{aP(px,py,CL);aP(px,py+1,BM)});
    /* つめ：手のひらと、上下に開く2本のはさみ */
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)aP(wx+a,wy+b-1,a===0&&b===0?BD:CL);
    const gap=lead?1+reach*2.6:1.2+(mode==='scenery'?Math.max(0,Math.sin(tt*.9))*1.6:0),fx2=sd*1;
    aP(wx+fx2*2,wy-2-gap*.5,CL);aP(wx+fx2*3,wy-2.2-gap*.7,CT);aP(wx+fx2*2,wy+gap*.5,CL);aP(wx+fx2*3,wy+.4+gap*.7,CT)}
  if(h.stone&&!wk){const sd=d,sx=x+sd*(9.5+wv*.2),sy=y-9+wv*.2;/* はさみで持っている小さな石 */
    for(let a=-2;a<=2;a++)for(let b=-2;b<=1;b++){if(Math.abs(a)===2&&b<=-2)continue;aP(sx+a,sy+b-1,b<-1?[150,146,138]:b>0?[84,80,78]:[122,118,110])}
    aP(sx-1,sy-3,[176,172,164]);aP(sx,sy-3,[176,172,164])}
  if(!wk)eP(x,y-2,[255,240,220],.06)}
const _drawC3=drawCreature;drawCreature=function(c,mode){if(c.kind==='yeti')drawYeti(c,mode);else _drawC3(c,mode)};

/* 噴出孔のそばにいるユノハナガニ（景色。数匹だけ） */
const YETIS=[];
VENTS2.forEach((v,i)=>{if(i===1||i===3)return;const side=i%2?-1:1;let x=v.x+side*(9+(i*3)%7);if(i===4)x=1336;/* 結晶の右のカニ：吹上（1292と1378）から離して、石を持たせる */const y=floorBelow(x,v.y-14)-5;YETIS.push({x,y,vx:0,vy:0,ph:R()*6,dir:side>0?-1:1,grabT:9,ox:x,w:R()*6,stone:i===4})});
function yetiSceneryUpdate(dt){for(const y of YETIS){y.w+=dt;y.x=y.ox+Math.sin(y.w*.4+y.ph)*2;y.vx=Math.cos(y.w*.4+y.ph)*.1*(y.dir);y.grabT=((y.w*.35+y.ph)%4.5)}}
function yetiSceneryDraw(){for(const y of YETIS){if(!vis(y.x,y.y,30))continue;drawYeti(y,'scenery')}}

/* ファントムジェリー（大きな布のようなクラゲ）：やわらかく透けるワイン色の傘、放射状のすじ、十字の胃、縁の房、4本の幅広いひらひらの口腕（触手はない） */
function drawPhantom(a){const x=Math.round(a.x),y=Math.round(a.y),pu=Math.sin(t*.8+a.ph),RX=23+pu*1.2,RY=15-pu*1;
  for(let dy=-RY-1;dy<=1;dy++)for(let dx=-RX-1;dx<=RX+1;dx++){const e=(dx/RX)**2+(dy/RY)**2;if(e>1||dy>1)continue;
    const ang=Math.atan2(-dy,dx),rib=Math.abs(Math.sin(ang*11))<.1&&e>.12,dome=1-e;
    let c=[150+40*dome,34+16*dome,50+16*dome];if(e>.78)c=[118,26,42];if(rib)c=[96,20,36];if(e>.9)eP(x+dx,y+dy,[255,110,120],.25);
    /* 十字の胃：中心の4つの袋 */
    const cs=Math.abs(dx)<3.2&&dy>-RY*.55&&dy<-RY*.1||Math.abs(dy+RY*.34)<2&&Math.abs(dx)<RX*.42;if(cs&&e<.45)c=[168,68,80];
    if(dy<-RY*.7&&dx<-RX*.2&&dx>-RX*.65&&e<.85)c=[150,46,58];            /* 傘のつやのハイライト */
    aP(x+dx,y+dy,c)}
  /* 縁の房（波打つふち） */
  for(let k=-RX;k<=RX;k++){const lobe=Math.abs(Math.sin(k*.7))*2.4,yy=y+1+Math.sqrt(Math.max(0,1-(k/RX)**2))*1.2;for(let j=0;j<lobe;j++)aP(x+k,yy+j,j>lobe-1?[150,50,60]:[92,20,32])}
  /* 4本の口腕：幅広のリボン。ふちはひらひら、先に向かって細くなり、ゆっくり揺れる */
  for(let arm=0;arm<4;arm++){const bx=x+(arm-1.5)*5.2,L=64+arm%2*14;let px=bx,py=y+3;
    for(let i=0;i<L;i++){const s=i/L,sw=Math.sin(t*.7+arm*1.6+i*.07+a.ph)*(.35+s*.5);px+=sw*(.6+s*.4)+(arm-1.5)*.03;py+=1;
      const w=(5.2-3.8*s)*(.75+.25*Math.sin(i*.22+arm));for(let k=-w;k<=w;k+=.5){const e=Math.abs(k)/w,fr=e>.8&&((i+arm)&3)<2;aP(px+k,py+(fr?1:0),e>.82?[200,74,88]:i%9<2?[170,48,66]:[138,34,52])}
      if(i%11===0)eP(px,py,[230,90,100],.16*(1-s))}}
  eP(x-6,y-RY*.7,[255,120,130],.22);L(x,y-4,90,[240,80,96],.22+.05*pu);
  if(a.lit>0)L(x,y,70,[255,120,120],.12)}
