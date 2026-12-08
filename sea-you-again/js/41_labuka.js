/* ---------- 深海ザメをラブカ（フリルザメ）風に：ウナギのように細長い体、平たいシャベル頭、下側だけ膨らむえら袋、輪郭の点々が波打って光る ---------- */
const _sharkOrig=drawShark;/* 序盤の海（深さ2500より上）のサメは、もとの姿のまま。深海のサメだけラブカ風 */
drawShark=function(h,mode){if(h.y<2500)return _sharkOrig(h,mode);const gw=70,gh=36,ox=36,oy=18;SKG.fill(null);const S=(x,y,c)=>{x=Math.round(x)+ox;y=Math.round(y)+oy;if(x>=0&&y>=0&&x<gw&&y<gh)SKG[y*gw+x]=c};
  const wk=mode==='frail'||mode==='down',tt=t+h.ph,sp=Math.min(1.5,Math.hypot(h.vx||0,h.vy||0)),bite=h.biteT>0?Math.sin((.4-h.biteT)/.4*Math.PI):(h.bite||0);
  const BK=wk?[96,70,70]:[40,34,38],BM=wk?[128,96,94]:[66,56,56],BE=wk?[170,140,136]:[128,114,108],FN=wk?[92,66,68]:[34,28,34],FR=wk?[190,160,156]:[128,150,152],HI=wk?[170,140,136]:[92,80,80];
  const amp=wk?0:2.6,ctr=x=>Math.sin(tt*(wk?1:2+sp*2.2)-x*.15)*amp*Math.pow(clamp((24-x)/58,0,1),1.3);
  /* 体の厚み：頭は平たく大きく、後ろへなめらかに細くなる（ウナギ状）。先端は丸いシャベル形 */
  const th=x=>{if(x>15){const c=Math.sqrt(Math.max(0,1-Math.pow((x-15)/10.6,2)));return Math.max(.5,3.3*Math.pow(c,.8))}
    return 1+2.3*Math.pow(clamp((x+30)/45,0,1),.85)};
  const bul=x=>3.2*Math.exp(-Math.pow((x-12.5)/4.2,2));/* 下側だけ膨らむえら袋 */
  for(let x=-30;x<=25;x++){const T=th(x),c0=ctr(x);for(let y=-T;y<=T+bul(x);y+=.5){const e=y/T;let c=e<-.35?BK:e<.35?BM:BE;if(e<-.75)c=mix(BK,HI,.25);if(h2(x*5,(y*2)|0)>.94)c=FN;
    if(x>17&&y>T*.2&&y<T*.2+1.2+bite*2.6)c=bite>.2?[24,8,12]:FN;S(x,y+c0,c)}}
  /* えら：下半分だけに入る6本の切れ目。胸びれより前（頭側）に収め、下の縁にフリルが垂れる */
  for(let k=0;k<6;k++){const gx=17-k*1.5,T=th(gx),B=T+bul(gx);for(let y=T*.05;y<=B-.2;y+=.5){const u=(y-T*.05)/(B-T*.05),sx=gx-.7*u,c0=ctr(sx);S(sx,y+c0,wk?[90,70,80]:[16,50,54]);S(sx-1,y+c0,FR)}
    const sx=gx-.7,c0=ctr(sx);S(sx-.5,B+.6+c0,FR);S(sx-1,B+1.2+c0,FR)}
  /* 背びれ・しりびれ：体の後ろ側に低く長くつく */
  const dorsal=[],anal=[],pect=[];
  for(let x=-29;x<=-13;x++){const hh=.8+2.6*Math.pow(Math.sin((x+29)/16*Math.PI),1.2),T=th(x),c0=ctr(x);for(let y=T;y<T+hh;y+=.5)S(x,-y+c0,FN);dorsal.push([x,-T-hh+c0])}
  for(let x=-25;x<=-13;x++){const hh=.6+1.8*Math.sin((x+25)/12*Math.PI),T=th(x),c0=ctr(x);for(let y=T;y<T+hh;y+=.5)S(x,y+c0,FN);anal.push([x,T+hh+c0])}
  /* 胸びれ：小さめのうちわ型 */
  for(let i=0;i<9;i++){const w=3*Math.sin((i+1)/10*Math.PI);for(let j=0;j<w;j+=.5){S(2-i*.8-j*.35,3.6+i*.5+j*.5,FN)}pect.push([2-i*.8-w*.35,3.6+i*.5+w*.5])}
  /* 尾：上の葉が細長く伸びる */
  const tc=ctr(-30),tail=[];for(let i=0;i<13;i++){const wd=i<8?1:0;S(-30-i*.7,tc-i*.62,FN);if(wd)S(-30-i*.7,tc-i*.62+1,FN);if(i<10)S(-30-i*.7,tc-i*.62+.5,FN);tail.push([-30-i*.7,tc-i*.62-.5])}
  for(let i=0;i<5;i++){S(-30-i*.6,tc+i*.5,FN);tail.push([-30-i*.6,tc+i*.5+.5])}
  /* 三つ又の歯 */
  if(bite>.2)for(let x=19;x<=24;x+=2){const y0=th(x)*.2+.3;S(x,y0,[236,236,226]);S(x+.5,y0-.6,[236,236,226]);S(x,y0+1.4+bite*2.4,[226,226,216]);S(x+.5,y0+2+bite*2.4,[226,226,216])}
  const flip=faceFlip(h);rasterRot(h.x,h.y,h.ang||0,flip,gw,gh,ox,oy,SKG);
  const[ex,ey]=L2W(h,20,-1.2,flip);aP(ex,ey,[8,24,18]);eP(ex,ey,wk?[220,70,60]:[120,255,170],wk?.4:.9);eP(ex+.6,ey,wk?[200,60,50]:[90,220,150],.4);
  if(!wk){const TL=[70,228,205];/* 青緑 */
    /* 輪郭の点々：頭から尾へ光の強弱が波打って流れる */
    const wv=x=>.06+.2*Math.pow(.5+.5*Math.sin(t*3.2+x*.3+h.ph),2);
    const dot=(x,y)=>{const[px,py]=L2W(h,x,y,flip);eP(px,py,TL,wv(x))};
    for(let x=-30;x<=21;x+=2.5){dot(x,-th(x)+ctr(x));dot(x+1.2,th(x+1.2)+bul(x+1.2)+ctr(x+1.2))}
    for(let x=22;x<=25;x+=1.5){dot(x,-th(x)+ctr(x)*.2);dot(x,th(x)+ctr(x)*.2)}
    for(let k=0;k<dorsal.length;k+=3)dot(dorsal[k][0],dorsal[k][1]);for(let k=0;k<anal.length;k+=3)dot(anal[k][0],anal[k][1]);
    for(let k=0;k<pect.length;k+=2)dot(pect[k][0],pect[k][1]);for(let k=0;k<tail.length;k+=2)dot(tail[k][0],tail[k][1]);
    /* 特徴的なえら：青緑の切れ目が、前から後ろへ呼吸するようにひかえめに波打つ */
    for(let k=0;k<6;k++){const gx=17-k*1.5,T=th(gx),B=T+bul(gx),br=.5+.5*Math.sin(t*2.4-k*.7+h.ph);for(let y=T*.05;y<=B-.2;y+=.8){const u=(y-T*.05)/(B-T*.05),sx=gx-.7*u,[px,py]=L2W(h,sx,y+ctr(sx),flip);eP(px,py,TL,.05+.14*br)}}
    {const[gx0,gy0]=L2W(h,12,4.2,flip);L(gx0,gy0,20,[60,200,185],.07+.05*Math.sin(t*2.4+h.ph))}
    const[mx,my]=L2W(h,19,2.2,flip);if(bite>.2){eP(mx,my,[255,120,110],.8*bite);L(mx,my,18,[255,110,100],.3*bite)}
    L(ex,ey,16,[120,255,170],.22)}}
