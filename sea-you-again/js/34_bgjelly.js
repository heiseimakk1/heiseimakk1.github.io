/* ---------- 背景のクラゲ：奥の層にもふわふわ浮かべる。水の色に近い、ほんのり淡い色の影絵（奥ほど水に溶ける） ---------- */
const BJ_C={};
function bjBake(layer,fr,m,bs,key){const S=4,ph=fr/8*Math.PI*2,w0=22,h0=34,w=Math.ceil(w0*m),h=Math.ceil(h0*m),c=mk(w*S,h*S),g=c.getContext('2d');g.scale(S*m,S*m);
  const cxn=w0/2,sq=Math.sin(ph),rx=7.2*(1-.16*sq),ry=5.6*(1+.18*sq);
  const fill=(tone,fn)=>{g.fillStyle=`rgb(${tone},0,0)`;g.beginPath();fn();g.fill()};
  /* 触手：長いのと短いのを交互に。波打つ */
  for(let k=0;k<6;k++){const x0=cxn-rx*.8+k*rx*1.6/5,len=11+(k%2)*7+((k*7)%5);g.strokeStyle=`rgb(${k%2?80:100},0,0)`;g.lineWidth=.9;g.lineCap='round';g.beginPath();g.moveTo(x0,11);for(let j=1;j<=8;j++){const u=j/8;g.lineTo(x0+Math.sin(ph*1+u*3.2+k)*u*2.2,11+u*len)}g.stroke()}
  /* 口の腕（太くて短い） */
  g.strokeStyle='rgb(130,0,0)';g.lineWidth=1.6;g.beginPath();g.moveTo(cxn,10);for(let j=1;j<=6;j++){const u=j/6;g.lineTo(cxn+Math.sin(ph+u*2.6)*u*1.6,10+u*11)}g.stroke();
  /* 傘 */
  fill(150,()=>{g.ellipse(cxn,11,rx,ry,0,Math.PI,0,false);g.quadraticCurveTo(cxn+rx*.5,11+1.6,cxn,11+.9);g.quadraticCurveTo(cxn-rx*.5,11+1.6,cxn-rx,11)});
  fill(185,()=>{g.ellipse(cxn-rx*.18,11-ry*.15,rx*.55,ry*.55,0,Math.PI,0,false)});
  g.strokeStyle='rgb(110,0,0)';g.lineWidth=.7;g.beginPath();g.ellipse(cxn,11,rx*.97,.9,0,0,6.283);g.stroke();
  const d=g.getImageData(0,0,w*S,h*S).data,out=mk(w,h),og=out.getContext('2d'),im=og.createImageData(w,h),o=im.data;
  /* 色：水の色を少しだけ明るく、ほんのり青白く。奥の層ほど水の色にそっくり（＝背景に溶ける） */
  const kk=[1.06,1.16,1.3][layer],tn=[.1,.16,.22][layer],tc=[170,205,255];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let n=0,s=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const q=((y*S+j)*w*S+(x*S+i))*4;if(d[q+3]>=128){n++;s+=d[q]}}
    if(n>=6){const mu=.78+s/n/255*.5,p=(y*w+x)*4;for(let a=0;a<3;a++)o[p+a]=Math.min(255,(bs[a]*kk+tc[a]*tn)*mu);o[p+3]=255}}
  og.putImageData(im,0,0);out.ox=w/2;out.oy=Math.round(11*m);return out}
const BJ_H=170,BJ_M=[.62,.85,1.1];
function bgJellyDraw(ctx,li){const f=BGL[li].f,m=BJ_M[li],PW=W+240;
  const y0=(cy+H/2)-(H/2+60)/f,y1=(cy+H/2)+(H/2+60)/f;
  for(let b=Math.floor(y0/BJ_H);b<=Math.ceil(y1/BJ_H);b++){const wy0=b*BJ_H;if(wy0<260||wy0>4300)continue;
    for(let k=0;k<2;k++){if(anHash(b,li+5,k+51)>.34)continue;
      const r1=anHash(b,li,60+k),r2=anHash(b,li,70+k),r3=anHash(b,li,80+k),ph0=r1*20,sc=.75+r3*.5;
      const cyc=(t*.55+ph0),pulse=Math.pow(Math.max(0,Math.sin(cyc)),2),wy=wy0+r2*BJ_H*.8-pulse*5+Math.sin(t*.12+ph0)*10;
      const raw=r1*PW*5.13+Math.sin(t*.07+ph0)*26+t*(r3-.5)*1.2-cx*f,sx=Math.round(((raw%PW)+PW)%PW-120),sy=Math.round((wy-(cy+H/2))*f+H/2);if(sy<-50||sy>H+50)continue;
      const al=clamp((wy-260)/200,0,1)*[.5,.62,.74][li];
      const wx=clamp(cx+sx,0,WW-1),rg=regionSoft(wx,clamp(wy,0,WH-1)),bs=TH[rg].water||waterCol(wy),key=rg+(TH[rg].water?'':Math.round(wy/300));
      const fr=((cyc/6.2832*8)%8+8|0)&7,mm=m*sc,k2=li+'_'+Math.round(sc*10)+'_'+fr+key,sp=BJ_C[k2]||(BJ_C[k2]=bjBake(li,fr,mm,bs,key));
      ctx.globalAlpha=al;{const an=Math.sin(t*.05+ph0*2)*.5+Math.sin(t*.021+r2*9)*.25;ctx.save();ctx.translate(sx,sy);ctx.rotate(an);ctx.drawImage(sp,-Math.round(sp.ox),-Math.round(sp.oy));ctx.restore()}}}
  ctx.globalAlpha=1}
const _sfd1=startFishDraw;startFishDraw=function(ctx,li){_sfd1(ctx,li);bgJellyDraw(ctx,li)};
