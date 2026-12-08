/* ---------- 光る石のそばのカニ：小さな岩をはさんで持ったまま、横歩きで行ったり来たり ---------- */
const PETC={c:null,x0:0,ph:0,x:0,y:0,dir:1,done:false};
function petPick(){if(PETC.done)return;const orb=G.objs.find(o=>o.kind==='orb'&&Math.abs(o.x-1216)<40);if(!orb)return;PETC.done=true;
  let bi=-1,bd=1e9;RL.crabs.forEach((c,i)=>{const d=Math.hypot(c.x-orb.x,c.y-orb.y);if(d<bd){bd=d;bi=i}});
  let x=orb.x+16,y=orb.y+8;if(bi>=0&&bd<120){x=RL.crabs[bi].x;RL.crabs.splice(bi,1)}
  PETC.x0=x;PETC.x=x;let f=orb.y-30;for(let k=-30;k<60;k++){if(!solidM(x,orb.y+k-1)&&solidM(x,orb.y+k)){f=orb.y+k;break}}PETC.y=f-1;PETC.c=1}
function petUpdate(dt){petPick();if(!PETC.c)return;PETC.ph+=dt;const px=PETC.x;PETC.x=PETC.x0+Math.sin(PETC.ph*.55)*17;PETC.dir=PETC.x>px?1:-1;
  for(let k=-6;k<=6;k++){const yy=Math.round(PETC.y)+k;if(!solidM(Math.round(PETC.x),yy-1)&&solidM(Math.round(PETC.x),yy)){PETC.y+=(yy-1-PETC.y)*.3;break}}}
function petDraw(){if(!PETC.c||!vis(PETC.x,PETC.y,16))return;const x=Math.round(PETC.x),y=Math.round(PETC.y),w=Math.sin(PETC.ph*7),st=w>0?1:0,
  SH=[236,226,212],SH2=[196,166,148],SH3=[150,110,96],RK=[128,124,118],RK2=[168,164,156],RK3=[84,80,78];
  /* 脚：左右3本ずつ、横にちょこちょこ（交互に動く） */
  for(let k=0;k<3;k++){const o=(k+st)%2;for(const sd of[-1,1]){aP(x+sd*(3+k),y-o,SH3);aP(x+sd*(4+k),y+(o?0:-1)+0,SH3);aP(x+sd*(3+k),y,SH3)}}
  /* 甲羅（横長） */
  for(let dx=-3;dx<=3;dx++){aP(x+dx,y-2,Math.abs(dx)>2?SH2:SH);aP(x+dx,y-1,dx<0?SH:SH2)}aP(x-1,y-3,SH);aP(x+1,y-3,SH);aP(x-1,y-4,[20,20,24]);aP(x+1,y-4,[20,20,24]);   /* 目 */
  /* 両方のはさみを高く上げて、岩をはさんでいる */
  const by=Math.round(Math.sin(PETC.ph*7)*.5);
  aP(x-3,y-3,SH);aP(x-3,y-4,SH);aP(x-3,y-5,SH2);aP(x+3,y-3,SH);aP(x+3,y-4,SH);aP(x+3,y-5,SH2);
  aP(x-3,y-6,[250,150,110]);aP(x-4,y-6,[250,150,110]);aP(x+3,y-6,[250,150,110]);aP(x+4,y-6,[250,150,110]);aP(x-4,y-7,[230,120,90]);aP(x+4,y-7,[230,120,90]);   /* はさみ */
  for(let dx=-3;dx<=3;dx++)for(let dy=-2;dy<=1;dy++){if(Math.abs(dx)==3&&Math.abs(dy)==2)continue;aP(x+dx,y-9+dy+by,(dy<0?RK2:dy>0?RK3:RK))}
  aP(x-1,y-10+by,RK2);aP(x+1,y-9+by,[198,194,184])}
{const _u=realmLifeUpdate,_d=realmDraw;realmLifeUpdate=function(dt){_u(dt);petUpdate(dt)};realmDraw=function(){_d();petDraw()}}
