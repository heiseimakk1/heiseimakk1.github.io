/* ---------- クジラの骨に群がる小魚とヤツメウナギ：近づくと光って散り、しばらくすると戻ってくる ---------- */
const BF={fish:[],lam:[]};
function bfPick(){return BONE_TOP[(R()*BONE_TOP.length)|0]}
for(let k=0;k<64;k++){const p=bfPick();if(!p)continue;const ang=R()*6.28;BF.fish.push({hx:p[0]+(R()-.5)*14,hy:p[1]-2-R()*9,x:p[0],y:p[1]-4,vx:0,vy:0,m:0,tm:0,ph:R()*6,sp:.35+R()*.25,gl:0,big:R()<.25})}
for(let k=0;k<16;k++){const p=bfPick();if(!p)continue;BF.lam.push({tx:p[0],ty:p[1]+1,hx:p[0],hy:p[1]+1,ang:-1.57+(R()-.5)*1.3,m:0,tm:0,ph:R()*6,gl:0,L:12+(R()*6|0),dirx:1})}
function bfNear(x,y,r){const P=host||soul;return P&&Math.hypot(P.x-x,P.y-y)<r}
function bfUpdate(dt){if(cx+W<GX0-100||cx>1900||cy+H<4300||cy>4700)return;const P=host||soul;if(!P)return;
  for(const f of BF.fish){f.ph+=.12;
    if(f.m===0){/* 骨のまわりでふわふわ */
      f.vx+=(f.hx-f.x)*.004+Math.sin(f.ph*.7)*.02;f.vy+=(f.hy-f.y)*.004+Math.cos(f.ph*.5)*.012;f.vx*=.93;f.vy*=.93;f.gl*=.94;
      if(Math.hypot(P.x-f.x,P.y-f.y)<(host?34:26)){const a=Math.atan2(f.y-P.y,f.x-P.x)+(R()-.5)*1.6;f.m=1;f.tm=110+R()*140;f.vx=Math.cos(a)*1.5;f.vy=Math.sin(a)*1.5-.2;f.gl=1}}
    else if(f.m===1){/* 光って四方に逃げる */
      f.tm--;f.vx*=.985;f.vy*=.985;f.gl=Math.max(.35,f.gl*.992);if(f.tm<=0){f.m=2;f.tm=200}}
    else{/* 少しして、ゆっくり戻る */
      const dx=f.hx-f.x,dy=f.hy-f.y,d=Math.hypot(dx,dy)||1;f.vx+=dx/d*.03;f.vy+=dy/d*.03;f.vx*=.94;f.vy*=.94;f.gl*=.97;
      if(d<5||--f.tm<-400)f.m=0;if(Math.hypot(P.x-f.x,P.y-f.y)<(host?30:22)){f.m=1;f.tm=90+R()*90;const a=Math.atan2(f.y-P.y,f.x-P.x);f.vx=Math.cos(a)*1.4;f.vy=Math.sin(a)*1.4;f.gl=1}}
    const sp=Math.hypot(f.vx,f.vy);if(sp>1.8){f.vx*=1.8/sp;f.vy*=1.8/sp}
    const nx=f.x+f.vx,ny=f.y+f.vy;if(solidM(nx|0,ny|0)){f.vx*=-.5;f.vy=-Math.abs(f.vy)-.2}else{f.x=nx;f.y=ny}}
  for(const l of BF.lam){l.ph+=.16;
    if(l.m===0){/* 骨に口をつけて、体をくねらせている */
      l.gl*=.95;l.hx=l.tx;l.hy=l.ty;
      if(Math.hypot(P.x-l.tx,P.y-l.ty)<(host?38:28)){l.m=1;l.tm=130+R()*120;l.ang=Math.atan2(l.ty-P.y,l.tx-P.x)+(R()-.5);l.gl=1}}
    else if(l.m===1){/* パッと離れて泳ぎ去る */
      l.tm--;l.ang+=Math.sin(l.ph*.6)*.04;const sp=l.tm>90?1.5:.9;const nx=l.hx+Math.cos(l.ang)*sp,ny=l.hy+Math.sin(l.ang)*sp;
      if(solidM(nx|0,ny|0))l.ang+=1.2;else{l.hx=nx;l.hy=ny}l.gl=Math.max(.5,l.gl*.997);if(l.tm<=0){l.m=2;const p=bfPick();if(p){l.tx=p[0];l.ty=p[1]+1}}}
    else{/* 別の骨へ戻って、また口をつける */
      const dx=l.tx-l.hx,dy=l.ty-l.hy,d=Math.hypot(dx,dy)||1,want=Math.atan2(dy,dx);let da=want-l.ang;while(da>3.14)da-=6.28;while(da<-3.14)da+=6.28;l.ang+=da*.05;
      const nx=l.hx+Math.cos(l.ang)*.55,ny=l.hy+Math.sin(l.ang)*.55;if(solidM(nx|0,ny|0)){l.ang-=1}else{l.hx=nx;l.hy=ny}l.gl*=.985;
      if(d<2.5){l.m=0;l.ang=-1.57+(R()-.5)*1.3}
      if(Math.hypot(P.x-l.hx,P.y-l.hy)<22){l.m=1;l.tm=100+R()*80;l.ang=Math.atan2(l.hy-P.y,l.hx-P.x);l.gl=1}}}}
function bfDraw(){if(cx+W<GX0-100||cx>1900||cy+H<4300||cy>4700)return;
  for(const f of BF.fish){if(!vis(f.x,f.y,6))continue;const d=f.vx>=0?1:-1,x=Math.round(f.x),y=Math.round(f.y),fl=f.m===1?1:0,tw=Math.sin(f.ph*(1+fl*2))>0?1:0;
    const B=f.big?[225,245,250]:[190,222,232],Bd=[130,168,190];
    aP(x,y,B);aP(x+d,y,B);aP(x+2*d,y,B);aP(x,y-1,B);aP(x+d,y-1,B);aP(x,y+1,Bd);aP(x+d,y+1,Bd);aP(x-d,y,Bd);aP(x-2*d,y-1+tw*2,Bd);aP(x-3*d,y-1+tw*2,Bd);aP(x-2*d,y,Bd);if(f.big){aP(x-d,y-1,B);aP(x-d,y+1,Bd)}aP(x+d,y-1,[20,30,40]);
    eP(x,y,[130,235,255],.3+.6*f.gl);eP(x-d,y,[110,215,255],.18+.4*f.gl)}
  for(const l of BF.lam){if(!vis(l.hx,l.hy,24))continue;const n=l.L,a=l.ang,ca=Math.cos(a),sa=Math.sin(a),sp=l.m===1?1.6:(l.m===2?1:1.3),pts=[];
    for(let i=0;i<n;i++){const s=i/n,amp=(.3+s*1.9)*(l.m===0?1.15:1);const w=Math.sin(l.ph*sp*1.4-i*.55)*amp;pts.push([l.hx-ca*i+(-sa)*w,l.hy-sa*i+ca*w])}
    for(let i=0;i<n;i++){const p=pts[i],x=Math.round(p[0]),y=Math.round(p[1]),s=i/n,col=s<.15?[170,200,176]:[120+70*(1-s)|0,200+40*(1-s)|0,185+40*(1-s)|0];aP(x,y,col);if(s>.1&&s<.8)aP(x,y+1,[70,110,116]);
      eP(x,y,[110,255,200],(.34+.55*l.gl)*(1-s*.4));}
    const h=pts[0];aP(Math.round(h[0]+ca*1),Math.round(h[1]+sa*1),[40,50,50]);aP(Math.round(h[0]),Math.round(h[1]),[220,240,220]);   /* 丸い吸い口 */
    const tl=pts[n-1];aP(Math.round(tl[0]),Math.round(tl[1]),[70,120,130]);aP(Math.round(tl[0]-ca),Math.round(tl[1]-sa),[60,100,112])}}
{const _u=gardenLifeUpdate,_d=gardenLifeDraw;gardenLifeUpdate=function(dt){_u(dt);bfUpdate(dt)};gardenLifeDraw=function(){_d();bfDraw()}}
