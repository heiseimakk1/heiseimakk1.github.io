/* 海蛇のような長い怪魚（シーサーペント）。頭は右。*/
function drawSerpent(ctx,hx,hy,L,t,o){o=o||{};
 const N=150,pts=[];
 const amp=o.amp||26,ph=o.ph||0;
 for(let i=0;i<=N;i++){const s=i/N;pts.push([hx-L*s+Math.sin(s*5)*0, hy+Math.sin(s*9.2+ph-t*1.15)*amp*(.25+.75*Math.min(1,s*2.2))+Math.sin(s*3.1+1-t*.5)*amp*.35*s]);}
 // 弧長で均等化
 const cum=[0];for(let i=1;i<=N;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const tot=cum[N],P=[];for(let i=0;i<=N;i++){const target=tot*i/N;let j=1;while(j<N&&cum[j]<target)j++;const a=cum[j-1],b=cum[j],k=(target-a)/((b-a)||1);P.push([pts[j-1][0]+(pts[j][0]-pts[j-1][0])*k,pts[j-1][1]+(pts[j][1]-pts[j-1][1])*k])}
 const F=[],Nn=[];for(let i=0;i<=N;i++){const a=P[Math.max(0,i-2)],b=P[Math.min(N,i+2)];let fx=a[0]-b[0],fy=a[1]-b[1];const l=Math.hypot(fx,fy)||1;fx/=l;fy/=l;F.push([fx,fy]);Nn.push([fy,-fx])}
 // 太さ：首〜胴が太く、後ろへ細長く
 const wd=s=>{if(s<.07)return 13+(16-13)*Math.sin(s/.07*Math.PI/2);if(s<.30)return 16-(s-.07)*7;return Math.max(.8,(16-1.61)*Math.pow(1-(s-.30)/.70,1.1)+.6*(1-s))};
 const W=i=>wd(i/N);
 const up=i=>[P[i][0]+Nn[i][0]*W(i),P[i][1]+Nn[i][1]*W(i)],lo=i=>[P[i][0]-Nn[i][0]*W(i),P[i][1]-Nn[i][1]*W(i)];
 const at=(i,v)=>[P[i][0]+Nn[i][0]*v,P[i][1]+Nn[i][1]*v];
 const poly=(a,fill,stroke,lw)=>{ctx.beginPath();a.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||.8;ctx.stroke()}};
 const line=(a,stroke,lw)=>{ctx.beginPath();a.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.strokeStyle=stroke;ctx.lineWidth=lw||.8;ctx.stroke()};
 const DK='rgba(16,28,48,.78)',DK2='rgba(20,34,58,.72)',RIM='rgba(120,185,255,.10)';
 // 背後の霞
 {const cx0=hx-L*.5,cy0=hy;ctx.save();ctx.translate(cx0,cy0);ctx.scale(1,.30);const g=ctx.createRadialGradient(0,0,10,0,0,L*.62);g.addColorStop(0,'rgba(110,165,230,.40)');g.addColorStop(.6,'rgba(80,130,205,.2)');g.addColorStop(1,'rgba(60,105,180,0)');ctx.fillStyle=g;ctx.fillRect(-L,-L,L*2,L*2);ctx.restore()}
 /* 背びれ：頭のすぐ後ろから尾のそばまで、ぎざぎざの帆が連なる */
 {const i0=Math.round(N*.085),i1=Math.round(N*.93);const hgt=i=>{const s=i/N;return 13*Math.pow(1-(s-.085)/.85,.55)*(s<.13?(s-.085)/.045:1)+2};
  const tops=[],base=[];for(let i=i0;i<=i1;i++){const b=up(i);base.push(b);const spike=((i%6)<2)?1.0:((i%6)===2?.74:.58);const h=hgt(i)*spike;const lean=-F[i][0]*h*.55,leanY=-F[i][1]*h*.55;tops.push([b[0]+Nn[i][0]*h+lean,b[1]+Nn[i][1]*h+leanY])}
  poly([...tops,...base.slice().reverse()],DK2);
  // 条
  for(let i=i0;i<=i1;i+=2){const b=base[i-i0],tp=tops[i-i0];line([b,tp],'rgba(70,110,170,.14)',.5)}
  line(tops,'rgba(130,195,255,.13)',.8)}
 /* 尾びれ：広がる二叉 */
 {const e=N,pe=P[e],f=F[e],n=Nn[e];const TS=1.7,q=(u,v)=>[pe[0]+f[0]*u*TS+n[0]*v*TS,pe[1]+f[1]*u*TS+n[1]*v*TS];
  const tail=[q(2,-1),q(-6,-9),q(-16,-18),q(-30,-24),q(-22,-12),q(-16,-5),q(-20,0),q(-16,5),q(-22,12),q(-30,24),q(-16,18),q(-6,9),q(2,1)];
  poly(tail,DK2,'rgba(110,170,240,.09)',.8);for(let k=-6;k<=6;k++){line([q(0,0),q(-24+Math.abs(k)*.6,k*3.8)],'rgba(60,95,150,.16)',.5)}}
 /* 胴 */
 const upc=[],loc=[];for(let i=0;i<=N;i++){upc.push(up(i));loc.push(lo(i))}
 poly([...upc,...loc.slice().reverse()],DK);
 // 腹側の淡い青み・腹板の横筋
 for(let i=6;i<N*.9;i+=2){const a=lo(i),b=at(i,-W(i)*.35+W(i)*.0);line([a,[a[0]+Nn[i][0]*W(i)*.55,a[1]+Nn[i][1]*W(i)*.55]],'rgba(70,110,170,.07)',.6)}
 line(upc,RIM,.9);
 /* 胸びれ（櫂のような一対） */
 {const i=Math.round(N*.115),b=lo(i),f=F[i],n=Nn[i];const q=(u,v)=>[b[0]+f[0]*u*1.3+n[0]*v*1.3,b[1]+f[1]*u*1.3+n[1]*v*1.3];
  poly([q(2,1),q(-4,-9),q(-14,-20),q(-22,-19),q(-18,-10),q(-12,-3),q(-6,0)],'rgba(18,30,52,.78)','rgba(110,170,240,.09)',.7);
  const j=Math.round(N*.15),b2=lo(j),f2=F[j],n2=Nn[j];const q2=(u,v)=>[b2[0]+f2[0]*u+n2[0]*v,b2[1]+f2[1]*u+n2[1]*v];
  poly([q2(1,1),q2(-4,-7),q2(-11,-15),q2(-17,-14),q2(-13,-7),q2(-8,-2)],'rgba(18,30,52,.74)','rgba(110,170,240,.07)',.6)}
 /* 側線・発光点：頭から尾へ光が走る */
 for(let i=8;i<N*.94;i+=2){const s=i/N,w=Math.pow(Math.max(0,Math.sin(t*1.5-s*34)),4),a=.07+.4*w;const b=at(i,-W(i)*.58),c=at(i,W(i)*.05);ctx.fillStyle='rgba(170,235,255,'+a+')';ctx.fillRect(Math.round(b[0]),Math.round(b[1]),1,1);ctx.fillStyle='rgba(120,190,250,'+(.05+.12*w)+')';ctx.fillRect(Math.round(c[0]),Math.round(c[1]),1,1)}
 /* 頭 */
 {const p0=P[0],f=F[0],n=Nn[0];const hs=1.4,q=(u,v)=>[p0[0]+f[0]*u*hs+n[0]*(-v)*hs,p0[1]+f[1]*u*hs+n[1]*(-v)*hs];
  // 上あご（長めの吻・眼窩の隆起）
  const upper=cr2([[-9,-11],[-2,-12.5],[6,-10.5],[13,-7.5],[22,-5],[31,-3.6],[40,-2.2],[43,-.8]]);
  const lower=cr2([[43,.2],[38,3],[31,6.2],[24,8.8],[16,10.6],[8,12],[-1,12.5],[-9,11.5]]);
  const gape=[...upper.map(p=>q(p[0],p[1])),...lower.map(p=>q(p[0],p[1]))];
  poly(gape,DK);
  // 口の切れ込み（少し開いた口）
  line(cr2([[43,-.2],[34,.6],[24,1.6],[14,2.4],[6,3.4]]).map(p=>q(p[0],p[1])),'rgba(120,190,255,.12)',.7);
  // 牙
  for(let k=0;k<7;k++){const u=40-k*4.4,y0=-.2+ (k*.22);const a=q(u,y0+.4),b=q(u-1,y0+3.4+ (k%2)*1.2),c=q(u-2.1,y0+.6);ctx.fillStyle='rgba(18,30,56,.7)';ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.fill()}
  for(let k=0;k<6;k++){const u=36-k*4.6,y0=2.2+k*.25;const a=q(u,y0),b=q(u-.8,y0-2.8-(k%2)),c=q(u-2.2,y0);ctx.fillStyle='rgba(18,30,56,.6)';ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.fill()}
  // えら蓋・頬の線
  line(cr2([[-4,-10],[-6,-3],[-5.5,4],[-2.5,10]]).map(p=>q(p[0],p[1])),'rgba(110,170,245,.10)',.8);
  line(cr2([[3,-9.5],[1,-3],[1.4,4],[3.4,10]]).map(p=>q(p[0],p[1])),'rgba(20,34,62,.6)',.7);
  // 頭のうしろに広がる冠（とげと膜）
  const cr=[[-6,-11.5],[-14,-22],[-18,-12],[-26,-20],[-28,-10],[-36,-14],[-34,-6],[-14,-9]];
  poly(cr.map(p=>q(p[0],p[1])),'rgba(20,34,58,.74)','rgba(130,195,255,.12)',.8);
  line([q(-8,-11),q(-14,-22)],'rgba(70,110,170,.14)',.5);line([q(-10,-10),q(-26,-20)],'rgba(70,110,170,.14)',.5);
  // ひげ（下あごから流れる）
  for(const[vv,len,sw]of[[9,22,2],[11.5,16,-2.4]]){const pp=[q(20-vv*.3,vv)];for(let k=1;k<=8;k++){pp.push(q(20-vv*.3-k*len/8*0.75,vv+k*1.5+Math.sin(k*.9+sw)*2))}line(pp,'rgba(110,170,240,.10)',.8)}
  // 目：大きく、赤みのある琥珀
  {const e=q(18,-4.4);const g=ctx.createRadialGradient(e[0],e[1],.5,e[0],e[1],11);g.addColorStop(0,'rgba(255,150,90,.18)');g.addColorStop(1,'rgba(255,120,70,0)');ctx.fillStyle=g;ctx.fillRect(e[0]-12,e[1]-12,24,24);ctx.fillStyle='rgba(255,176,104,.97)';ctx.beginPath();ctx.arc(e[0],e[1],1.5,0,7);ctx.fill();ctx.fillStyle='rgba(18,4,0,.98)';ctx.beginPath();ctx.ellipse(e[0]+.1,e[1],.4,1.2,0,0,7);ctx.fill();}
  // 鼻孔
  {const nn=q(34,-3.4);ctx.fillStyle='rgba(120,190,255,.12)';ctx.fillRect(Math.round(nn[0]),Math.round(nn[1]),1,1)}}
}
function cr2(pts,n=6){const o=[];for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];for(let k=0;k<n;k++){const s=k/n,s2=s*s,s3=s2*s;o.push([.5*((2*p1[0])+(-p0[0]+p2[0])*s+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*s2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*s3),.5*((2*p1[1])+(-p0[1]+p2[1])*s+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*s2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*s3)])}}o.push(pts[pts.length-1]);return o}

/* ===== ゲーム用：背景の巨大魚（1匹・クジラの骨のエリアの深さ）をシーサーペント風の怪魚に差し替え ===== */
let SPC=null,SPG=null;
eelDraw=function(ctx,e){
  const f=e.f,K=.62,Ls=368,span=(Ls+60)*K,ox=(cx+W/2)*f-W/2;
  if(e.x===null)e.x=ox+(e.dir>0?W*.2:W*.8);
  e.x+=e.dir*e.sp;
  const sx=e.x-ox;
  if(e.dir>0&&sx-span>W+10)e.dir=-1;else if(e.dir<0&&sx+span<-10)e.dir=1;
  const dir=e.dir,mx=e.x-ox,my=(e.y-(cy+H/2))*f+H/2;
  if(mx-span>W+10||mx+span<-10||my<-120||my>H+120)return;
  /* いったん別の紙に描いて、体の部分は透けない色（洞窟の水の色になじむ暗い青）に塗り直す */
  const CW=Math.ceil(span*2),CH=150;if(!SPC||SPC.width!==CW){SPC=mk(CW,CH);SPG=SPC.getContext('2d',{willReadFrequently:true})}
  SPG.clearRect(0,0,CW,CH);SPG.save();SPG.translate(CW/2,CH/2);SPG.scale(dir*K,K);
  try{drawSerpent(SPG,0,0,Ls,t,{amp:30,ph:e.ph})}catch(er){}
  SPG.restore();
  const wx0=clamp(cx+mx,0,WW-1),wy0=clamp(e.y,0,WH-1),rg=regionSoft(wx0,wy0),bs=TH[rg].water||waterCol(e.y),im=SPG.getImageData(0,0,CW,CH),d=im.data,bc=[bs[0]*.36+34,bs[1]*.38+32,bs[2]*.42+30];
  for(let i=0;i<d.length;i+=4){const a=d[i+3];if(a>=120){d[i]=bc[0]*.7+d[i]*.3;d[i+1]=bc[1]*.7+d[i+1]*.3;d[i+2]=bc[2]*.7+d[i+2]*.3;d[i+3]=255}}
  SPG.putImageData(im,0,0);ctx.drawImage(SPC,Math.round(mx-CW/2),Math.round(my-CH/2));
  const hxw=mx+cx,hyw=my+cy;L(hxw+dir*(-Ls*K*.45),hyw,150,[50,100,160],.10*e.dim)}
