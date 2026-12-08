/* ---------- 神殿の最初の扉（祭壇1・外の右の扉）が開くと、奥から小さな魚がわーっと泳いで出てくる ---------- */
const SWM={on:false,t0:0,last:0,f:[],prev:0};
function swmStart(){SWM.on=true;SWM.t0=t;SWM.f=[];for(let i=0;i<110;i++){SWM.f.push({x:440+Math.random()*210,y:4398+Math.random()*84,sp:62+Math.random()*34,ph:Math.random()*6.28,at:1.2+Math.random()*5.5,vy:0,hue:Math.random(),L:Math.random()<.25?4:3,live:false,fa:Math.random()*2-1})}}
{const _pd=pulseDraw;pulseDraw=function(){_pd();try{
  const d=G.doors&&G.doors.TD;if(d){if(SWM.prev<=0&&d.open>0&&!SWM.on)swmStart();SWM.prev=d.open}
  if(!SWM.on)return;let dt=t-SWM.last;SWM.last=t;if(dt<=0||dt>.1)dt=.016;const age=t-SWM.t0;let alive=0;
  for(const f of SWM.f){if(!f.live){if(age<f.at){alive++;continue}f.live=true}
    if(f.dead)continue;alive++;
    const door=f.x<700;let ty=door?4440:f.y+f.fa*30;
    f.vy+=((ty-f.y)*(door?1.6:.08)+Math.sin(t*2.2+f.ph)*10)*dt;f.vy*=.96;
    let nx=f.x+f.sp*dt*(1+Math.min(1,(age-f.at)*.3)*.3),ny=f.y+f.vy*dt;
    if(solid(nx,f.y))nx=f.x;if(solid(nx,ny))ny=f.y,f.vy*=-.5;f.x=nx;f.y=ny;
    if(f.x>1000||age>26){f.dead=true;continue}
    const fade=f.x>760?clamp(1-(f.x-760)/240,0,1):1,x=f.x,y=f.y+Math.sin(t*9+f.ph)*.4,vis=(x>cx-8&&x<cx+W+8&&y>cy-8&&y<cy+H+8);if(!vis)continue;
    /* 骨に群がっている小魚と同じ姿（東向き） */
    const X=Math.round(x),Y=Math.round(y),tw=Math.sin(t*9+f.ph)>0?1:0,big=f.L===4,m=v=>v*(.45+.55*fade);
    const B=(big?[225,245,250]:[190,222,232]).map(m),Bd=[130,168,190].map(m);
    aP(X,Y,B);aP(X+1,Y,B);aP(X+2,Y,B);aP(X,Y-1,B);aP(X+1,Y-1,B);aP(X,Y+1,Bd);aP(X+1,Y+1,Bd);aP(X-1,Y,Bd);aP(X-2,Y-1+tw*2,Bd);aP(X-3,Y-1+tw*2,Bd);aP(X-2,Y,Bd);if(big){aP(X-1,Y-1,B);aP(X-1,Y+1,Bd)}aP(X+1,Y-1,[20,30,40]);
    eP(X,Y,[130,235,255],.5*fade);eP(X-1,Y,[110,215,255],.3*fade)}
  if(alive===0)SWM.on=false}catch(e){}}}
