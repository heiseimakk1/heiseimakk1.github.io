/* ---------- エンディングでクジラについてくる小魚：泳ぐ向きに合わせて体を傾け、上へ進むときは頭を上に向ける ---------- */
const CG=new Array(24*16);
{const _cu=compUpdate;compUpdate=function(dt){_cu.apply(this,arguments);try{if(!COMP.on)return;
  const P=host||soul,sp=Math.hypot(COMP.vx,COMP.vy),ph=Math.hypot(P.vx||0,P.vy||0);
  let tg=COMP.ang===undefined?(COMP.dir>0?0:Math.PI):COMP.ang;
  if(sp>.45)tg=Math.atan2(COMP.vy,COMP.vx);else if(ph>.3)tg=Math.atan2(P.vy,P.vx);else if(state==='ending')tg=P.ang||tg;
  if(COMP.ang===undefined)COMP.ang=tg;let da=tg-COMP.ang;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;COMP.ang+=da*Math.min(1,dt*3.2)}catch(e){}}}
{const _cd=compDraw;compDraw=function(){if(state!=='ending'||COMP.ang===undefined)return _cd.apply(this,arguments);
  if(!COMP.on||!vis(COMP.x,COMP.y,20))return;
  const gw=24,gh=16,ox=12,oy=8,S=(x,y,c)=>{x=Math.round(x)+ox;y=Math.round(y)+oy;if(x>=0&&y>=0&&x<gw&&y<gh)CG[y*gw+x]=c};CG.fill(null);
  const B=[196,208,218],T=[128,142,156],F=[255,236,200],fl=Math.sin(COMP.ph*1.1);
  for(let x=-4;x<=5;x++){const th=x>3?.8:x>-1?1.9:1.2+(x+4)*.15;for(let y=-th;y<=th;y+=.5)S(x,y,y>th*.35?F:y<-th*.4?T:B)}
  for(let i=1;i<=4;i++){const sp=i*.5;S(-4-i,-sp*.6+fl*i*.45,T);S(-4-i,sp*.6+fl*i*.45,T);S(-4-i,fl*i*.45,T)}
  S(-1,-2.4,T);S(0,-2.6,T);S(3.5,-.7,[10,16,24]);
  const flip=Math.cos(COMP.ang)<0;rasterRot(COMP.x,COMP.y,COMP.ang,flip,gw,gh,ox,oy,CG);
  eP(COMP.x,COMP.y-1,[255,235,200],.5);L(COMP.x,COMP.y,26,[255,225,180],.35)}}
