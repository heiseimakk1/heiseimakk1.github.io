/* ---------- 電気クラゲのエリアの大きなクラゲ：完全に背景のクラゲ ----------
   ・輪郭の線はなく、うすく透けた影のように描く
   ・ほかのクラゲや地形よりも奥の層に描く（重なったときは、ほかのクラゲが手前に見える）
   ・傘はときどき斜めを向き、とてもゆっくり悠然と泳ぐ */
{const i0=jellies.findIndex(j=>j.s>=16);if(i0>=0)jellies.splice(i0,1)}
const BIGJ={x:120,y:2040,hx:120,hy:2040,vx:0,vy:0,ang:0,ph:Math.random()*6,s:20,c:0,nt:8,tent:null};
BIGJ.tent=Array.from({length:BIGJ.nt},()=>Array.from({length:34},(_,i)=>({x:BIGJ.x,y:BIGJ.y+i*1.6})));
{const _up=update;update=function(dt){_up(dt);const j=BIGJ;if(state==='title')return;const d=Math.min(dt,.05),f60=d*60;
  j.ph+=d*.3;j.c=Math.pow(Math.max(0,Math.sin(j.ph)),2);
  /* かたむき：ゆっくり大きく変わる。ときどき斜め */
  const tgt=Math.max(-1,Math.min(1,Math.sin(t*.043+1.3)*.8+Math.sin(t*.017)*.35));j.ang+=(tgt-j.ang)*d*.22;
  /* 傘をすぼめたときだけ、向いている方向へゆっくり進む */
  const th=j.c*5*d;j.vx+=Math.sin(j.ang)*th;j.vy-=Math.cos(j.ang)*th;j.vy+=1.1*d;
  j.vx+=(j.hx-j.x)*.012*d;j.vy+=(j.hy-j.y)*.012*d;const dr=Math.exp(-d*.9);j.vx*=dr;j.vy*=dr;
  j.x+=j.vx*d;j.y+=j.vy*d;
  const cj=Math.cos(j.ang),sj=Math.sin(j.ang),rx=j.s*(1-.14*j.c);
  j.tent.forEach((tn,k)=>{const f=k/(j.nt-1)-.5,ox=f*2*rx*.8;tn[0].x=j.x+ox*cj-.5*sj;tn[0].y=j.y+ox*sj+.5*cj;
    for(let i=1;i<tn.length;i++){const a=tn[i-1],b=tn[i];b.y+=.09*f60;b.x+=Math.sin(t*.7+i*.35+k)*.035*f60;let ex=b.x-a.x,ey=b.y-a.y;const el=Math.hypot(ex,ey)||1;b.x=a.x+ex/el*1.7;b.y=a.y+ey/el*1.7}})}}
function bigJellyDraw(ctx,li){if(li!==1||state==='title')return;const j=BIGJ,f=BGL[1].f;
  const sx=(j.x-cx)*f+W*.5*(1-f),sy=(j.y-cy)*f+H*.5*(1-f);if(sx<-70||sx>W+70||sy<-60||sy>H+90)return;
  const sc=1.15,rx=j.s*sc*(1-.14*j.c),ry=j.s*sc*.78*(1+.1*j.c),ja=j.ang,cj=Math.cos(ja),sj=Math.sin(ja),RR=Math.ceil(Math.max(rx,ry))+1;
  const tone=clamp((j.y-1700)/500,.4,1);L(cx+sx,cy+sy-ry*.3,j.s*2.6,[110,185,225],.2);/* ごくうすい明かり：ここだけ見えるように */
  for(let Y=-RR;Y<=RR;Y++)for(let X=-RR;X<=RR;X++){const dx=X*cj+Y*sj,dy=-X*sj+Y*cj;if(dy>1)continue;const e=(dx/rx)**2+(dy/ry)**2;if(e>1)continue;
    let a=.26+.26*(1-e);a*=Math.min(1,(1-e)*3.2);if(dy>-1.5)a*=.7;/* 輪郭はなく、ふちはふわっと消える */
    if(Math.abs(Math.sin(Math.atan2(dy,dx)*5))<.12&&e<.8)a*=1.3;
    ctx.fillStyle=`rgba(${120*tone|0},${190*tone|0},${220*tone|0},${a.toFixed(2)})`;ctx.fillRect(Math.round(sx+X),Math.round(sy+Y),1,1)}
  j.tent.forEach((tn,k)=>{for(let i=1;i<tn.length;i++){const q=1-i/tn.length;ctx.fillStyle=`rgba(${110*tone|0},${180*tone|0},${210*tone|0},${(.3*q).toFixed(2)})`;
    ctx.fillRect(Math.round((tn[i].x-cx)*f+W*.5*(1-f)),Math.round((tn[i].y-cy)*f+H*.5*(1-f)),1,1)}})}
{const _sfd=startFishDraw;startFishDraw=function(ctx,li){_sfd(ctx,li);try{bigJellyDraw(ctx,li)}catch(e){}}}
