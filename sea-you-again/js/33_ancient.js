/* ---------- 背景を泳ぐ古代の生き物のシルエット（主張しすぎない薄い色。アンモナイトだけ、ほんのり光る） ---------- */
const AN_SP={ammonite:{w:34,h:30},anomalo:{w:62,h:30},plesio:{w:80,h:44},dunkle:{w:70,h:30}};
function anBake(name,layer,fr,m,bs){const S=4,ph=fr/8*Math.PI*2,{w:w0,h:h0}=AN_SP[name],w=Math.ceil(w0*m),h=Math.ceil(h0*m),c=mk(w*S,h*S),g=c.getContext('2d');g.scale(S*m,S*m);
  const poly=(pts,tone)=>{g.fillStyle=`rgb(${tone},0,0)`;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()};
  const ell=(x,y,rx,ry,tone,rot=0)=>{g.fillStyle=`rgb(${tone},0,0)`;g.beginPath();g.ellipse(x,y,rx,ry,rot,0,6.283);g.fill()};
  const stroke=(pts,tone,lw)=>{g.strokeStyle=`rgb(${tone},0,0)`;g.lineWidth=lw;g.lineCap='round';g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()};
  let ox=0,oy=0,glow=[];
  if(name==='ammonite'){/* 殻は右、頭と触手は左 */
    const r=10,cx0=w0-r-3,cy0=h0*.46;ox=cx0;oy=cy0;ell(cx0,cy0,r,r*.96,130);
    for(let k=0;k<3;k++)ell(cx0+.4,cy0,r*(.82-k*.22),r*(.78-k*.22),k%2?150:112);
    for(let k=0;k<16;k++){const a=k/16*6.283+.2,x1=cx0+Math.cos(a)*r*.45,y1=cy0+Math.sin(a)*r*.45,x2=cx0+Math.cos(a)*r*.97,y2=cy0+Math.sin(a)*r*.93;stroke([[x1,y1],[x2,y2]],74,.7);if(k%2==0)glow.push([x2*.9+cx0*.1,y2*.9+cy0*.1])}
    ell(cx0,cy0,1.7,1.6,70);
    for(let i=0;i<7;i++){const y=cy0-3.2+i*1.1,pts=[];for(let j=0;j<=6;j++)pts.push([cx0-r*.8-j*2.0,y+Math.sin(ph+i*.8+j*.7)*(.35+j*.18)]);stroke(pts,100,.75)}
    ell(cx0-r*.78,cy0+.4,2.5,3.6,100)}
  else if(name==='anomalo'){/* 体は横に長く、頭の前に2本のかぎ爪 */
    const cy0=h0*.5,x0=w0*.24;ox=x0;oy=cy0;
    poly([[x0-1,cy0],[w0-4,cy0-1.2+Math.sin(ph-3)*.8],[w0-1,cy0+Math.sin(ph-3)*1.2],[w0-4,cy0+1.8+Math.sin(ph-3)*.8]],100);
    for(let k=0;k<3;k++){const a=(k-1)*.45+Math.sin(ph-3.2)*.12;poly([[w0-7,cy0+.4],[w0-7+Math.cos(a)*9,cy0+.4+Math.sin(a)*9],[w0-8+Math.cos(a)*9,cy0+1+Math.sin(a)*9]],110)}
    for(let i=0;i<11;i++){const u=i/10,x=x0+4+u*(w0-x0-16),ry=5.8*Math.pow(Math.sin(Math.PI*(.12+u*.8)),.8)+.6,wv=Math.sin(ph-u*3.4+i*.2)*1.5;
      poly([[x,cy0-.5],[x+1.8,cy0-ry*.9+wv],[x+4.2,cy0-ry*.8+wv*1.2],[x+3.2,cy0-.4]],150);poly([[x,cy0+.5],[x+1.8,cy0+ry*.9-wv],[x+4.2,cy0+ry*.8-wv*1.2],[x+3.2,cy0+.4]],150)}
    ell(w0*.5,cy0,w0*.3,2.3,130);
    ell(x0+3,cy0,5,4,130);ell(x0+1.2,cy0-2.7,1.5,1.5,225);ell(x0+1.2,cy0+2.7,1.5,1.5,225);
    for(const sg of[-1,1]){const pts=[];for(let j=0;j<=5;j++)pts.push([x0-1-j*1.8,cy0+sg*(1.5+j*.2)+Math.sin(ph+j*.9)*(.3+j*.25)*sg]);stroke(pts,120,1.1);for(let j=1;j<=5;j++){const[px,py]=pts[j];stroke([[px,py],[px-.5,py+sg*2.2]],120,.6)}}}
  else if(name==='plesio'){/* 首の長い海のは虫類：頭が左 */
    const bx=w0*.58,by=h0*.62;ox=bx-12;oy=by;
    ell(bx,by,13,5.3,130);poly([[bx+11,by-.5],[w0-3,by+1.6+Math.sin(ph)*.6],[bx+11,by+1.8]],100);
    const nk=[];for(let j=0;j<=14;j++){const u=j/14;nk.push([bx-9-u*30,by-2-Math.sin(u*1.7)*16*u+Math.sin(ph+u*3)*.9*u])}
    stroke(nk,130,3.2-0*1);stroke(nk.slice(0,6),120,3.2);const hd=nk[14];ell(hd[0]-2.2,hd[1]-.3,3.6,1.9,130,-.2);ell(hd[0]-2.2,hd[1]-1.4,.9,.9,225);
    const fl=(x,y,dir,len,tone)=>{const sw=Math.sin(ph+(dir>0?0:Math.PI*.5))*.5;poly([[x,y],[x+dir*len*.8,y+len*.7+sw*len],[x+dir*len*.1,y+len*.95+sw*len],[x-dir*2,y+2]],tone)};
    fl(bx-6,by+3.5,-1,12,105);fl(bx+7,by+3.5,-1,12,105);fl(bx-4,by+3.5,1,11,150);fl(bx+9,by+3.5,1,11,150)}
  else{/* ダンクルオステウス：頭の装甲板が大きい */
    const cy0=h0*.5,hl=w0*.34;ox=6;oy=cy0;
    poly([[w0*.3,cy0-6.6],[w0-5,cy0-1.4+Math.sin(ph)*.9],[w0-2,cy0+Math.sin(ph)*1.6],[w0-5,cy0+2.4+Math.sin(ph)*.9],[w0*.3,cy0+6]],110);
    poly([[w0-3,cy0-6+Math.sin(ph)*2],[w0-1,cy0-.3+Math.sin(ph)*1.6],[w0-3,cy0+5+Math.sin(ph)*2],[w0-8,cy0+Math.sin(ph)]],100);
    poly([[w0*.46,cy0-3.6],[w0*.57,cy0-10.2],[w0*.72,cy0-2.4]],100);/* 背びれは体の中から生やす（体の上側のラインより内側から始める） */
    poly([[3,cy0-1],[6,cy0-6.8],[hl*.65,cy0-8.2],[hl+2,cy0-6],[hl+3,cy0+2.5],[hl*.6,cy0+7.4],[7,cy0+6],[2.5,cy0+3]],150);
    poly([[3,cy0+1],[hl*.6,cy0+2],[hl*.55,cy0+5.6],[6,cy0+5]],190);stroke([[3,cy0+.6],[hl*.6,cy0+2]],70,.8);ell(hl*.45,cy0-3.6,1.1,1.1,235);
    poly([[hl*.55,cy0+6],[hl*.8,cy0+10],[hl*.95,cy0+6]],100)}
  const d=g.getImageData(0,0,w*S,h*S).data,out=mk(w,h),og=out.getContext('2d'),im=og.createImageData(w,h),o=im.data,base=bs,kk=[.8,.72,.64][layer];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let n=0,s=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const q=((y*S+j)*w*S+(x*S+i))*4;if(d[q+3]>=128){n++;s+=d[q]}}
    if(n>=8){const tn=s/n,mu=tn>225?1.5:.8+tn/255*.36,p=(y*w+x)*4;o[p]=Math.min(255,base[0]*kk*mu);o[p+1]=Math.min(255,base[1]*kk*mu);o[p+2]=Math.min(255,base[2]*kk*mu);o[p+3]=255}}
  og.putImageData(im,0,0);out.ox=ox*m;out.oy=oy*m;out.glow=glow.map(q=>[Math.round(q[0]*m),Math.round(q[1]*m)]);return out}
/* アンモナイトの進み方：触手をブワッと動かすたびに、ひょいっと進んでしばらく止まる */
const AM_I=tt=>{const w=6.2832*.4;return 3*tt/8-Math.sin(w*tt)/(2*w)+Math.sin(2*w*tt)/(16*w)};
const AN_C={};const anFrame=(n,l,fr,m,bs,key)=>{const k=n+l+fr+m.toFixed(2)+key;return AN_C[k]||(AN_C[k]=anBake(n,l,fr,m,bs))};
const AN_M=[.6,.85,1.15],AN_H=150;
let AN_SALT=0;const anHash=(a,b,c)=>{let h=(a*374761393+b*668265263+c*2147483647+AN_SALT)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296};
/* 深海の背景：深いほど多く、深いほど古くて変わった生き物が出る。位置は決まった乱数で決めるので、毎回同じ場所に出る */
function ancientDraw(ctx,li){if(li===0||cy+H<2400)return;/* 一番奥の層には出さない：船や大きな生き物より手前に置いて、大きさの感覚を合わせる */const f=BGL[li].f,m=AN_M[li],PW=W+260,SPL=[.7,1,1.3];
  const y0=(cy+H/2)-(H/2+70)/f,y1=(cy+H/2)+(H/2+70)/f;
  for(let b=Math.floor(y0/AN_H);b<=Math.ceil(y1/AN_H);b++){const wy0=b*AN_H;if(wy0<2420)continue;const dp=clamp((wy0-2400)/2300,0,1);
    for(let k=0;k<2;k++){if(anHash(b,li,k+1)>.2+dp*.55+(AN_SALT?.15:0))continue;
      const r1=anHash(b,li,10+k),r2=anHash(b,li,20+k),r3=anHash(b,li,30+k),r4=anHash(b,li,40+k),dir=r3<.5?-1:1;
      const pool=['ammonite','ammonite'];if(wy0>2800)pool.push('anomalo');if(wy0>3300)pool.push('dunkle');
      const n=pool[Math.floor(r1*pool.length)],wy=wy0+r2*AN_H*.8+Math.sin(t*.28+r4*6)*(n==='ammonite'?7:4);
      const spd=({ammonite:4,anomalo:7,plesio:6,dunkle:8}[n])*(.7+r4*.6)*SPL[li],raw=r2*PW*7.31+dir*spd*(n==='ammonite'?AM_I(t+r4*10)*2.1:t)-cx*f,dd=n==='ammonite'?-dir:dir;
      const sx=Math.round(((raw%PW)+PW)%PW-130),sy=Math.round((wy-(cy+H/2))*f+H/2);if(sy<-60||sy>H+60)continue;
      const al=clamp((wy-2420)/160,0,1)*.9;if(al<=.02)continue;
      const wx=clamp(cx+sx,0,WW-1),rg=regionSoft(wx,clamp(wy,0,WH-1)),bs=TH[rg].water||waterCol(wy),key=rg+(TH[rg].water?'':Math.round(wy/300));
      const fr=(n==='ammonite'?Math.floor((((t+r4*10)*.4)%1)*8):((t*(n==='plesio'?1.6:3.2)+r4*20)|0))&7,big=n==='ammonite'&&li===2&&r4>.5,sp=anFrame(n,li,fr,n==='ammonite'&&!big?m*.55:m,bs,key),ro=Math.round(sp.ox),so=Math.round(sp.oy);
      ctx.globalAlpha=al;if(dd<0)ctx.drawImage(sp,sx-ro,sy-so);else{ctx.save();ctx.translate(sx,sy);ctx.scale(-1,1);ctx.drawImage(sp,-ro,-so);ctx.restore()}
      if(sp.glow.length){ctx.fillStyle='rgb(150,235,255)';for(let q=0;q<sp.glow.length;q++){const gx=dd<0?sx-ro+sp.glow[q][0]:sx+ro-sp.glow[q][0]-1,gy=sy-so+sp.glow[q][1];ctx.globalAlpha=al*clamp(.25+.45*Math.sin(t*1.1+q*1.7+r4*20),0,.8);ctx.fillRect(gx,gy,1,1)}}}}
  ctx.globalAlpha=1}
const _sfd0=startFishDraw;startFishDraw=function(ctx,li){_sfd0(ctx,li);ancientDraw(ctx,li)};
