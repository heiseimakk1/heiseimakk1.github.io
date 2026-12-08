/* ---------- スタート地点：見えない壁と、背景のシルエットの魚たち ---------- */
const START_WALLX=430;
function startWall(){const P=host||soul;if(!P||P.y>720||P.x<=START_WALLX-24)return;const k=clamp((P.x-(START_WALLX-24))/24,0,1);P.vx*=1-k*.5;if(P.x>START_WALLX){P.x=START_WALLX;if(P.vx>0)P.vx=0}}

/* 魚の形：L=体長 h=体高の半分 fin=背びれ[始,終,高さ] 等。右向きで作り、左向きは反転して使う */
const SF_SP={
  tuna:{tn:1,L:46,h:9.6,pw:.68,topK:1,botK:.94,A:1.0,tail:12,span:11,lun:1,d1:[.27,.42,7.5,.25,.5],d2:[.48,.57,5,.2,1.2],an:[.5,.6,5,.2,1.2],fl:[.6,.9,7,1.2],pect:[.27,10],eye:[.07,.9],band:0},
  bonito:{L:34,h:5.2,pw:.88,topK:.95,botK:1,A:1.4,tail:8.5,span:7,d1:[.32,.47,3.6],d2:[.6,.68,2.4],an:[.6,.69,2.3],fl:[.70,.93,5,1.3],pect:[.26,6],eye:[.08,.8],band:1},
  sardine:{L:15,h:2.6,pw:.9,topK:.9,botK:1,A:.8,tail:4.4,span:3.6,d1:[.40,.52,1.7],d2:null,an:[.66,.76,1.2],fl:null,pect:[.25,2.6],eye:[.09,.55],band:0},
  bream:{L:25,h:9.6,pw:.5,topK:.95,botK:.95,A:1.2,tail:6.6,span:6.4,d1:[.20,.70,4.2],d2:null,an:[.60,.80,3.4],fl:null,pect:[.30,6.5],eye:[.13,1.25],band:0}};
const SF_TONE={back:70,mid:130,belly:190,fin:100,eye:240};
function sfBake(name,layer,fr,m){const sp=SF_SP[name],S=4,L=sp.L*m,Hh=sp.h*m,A=sp.A*m,ph=fr/8*Math.PI*2,tl=sp.tail*m,ts=sp.span*m;
  const w=Math.ceil(L+tl+8),h=Math.ceil(2*(Hh+6*m)+6+2*A),x0=3,y0=h/2,c=mk(w*S,h*S),g=c.getContext('2d');g.scale(S,S);
  const prof=sp.tn?(u=>{const b=u<.34?Math.pow(Math.sin(Math.PI/2*u/.34),.72):Math.pow(Math.cos(Math.PI/2*(u-.34)/.66),1.15);return Math.max(b,.09)}):(u=>{const b=Math.pow(Math.sin(Math.PI*Math.pow(u,sp.pw)),.85);return Math.max(b,.1*clamp((u-.6)/.35,0,1))});
  const ys=u=>y0+A*Math.pow(u,1.5)*Math.sin(Math.PI*2*u*.9-ph),xs=u=>x0+u*L;
  const top=(u,k=1)=>[xs(u),ys(u)-Hh*prof(u)*sp.topK*k],bot=(u,k=1)=>[xs(u),ys(u)+Hh*prof(u)*sp.botK*k];
  const poly=(pts,tone)=>{g.fillStyle=`rgb(${tone},0,0)`;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()};
  const N=44,us=[];for(let i=0;i<=N;i++)us.push(.004+i/N*.992);
  /* 尾びれ（背骨の向きに合わせて曲げる） */
  {const u1=.97,sl=(ys(1)-ys(u1))/(L*(1-u1)),th=Math.atan(sl),ce=Math.cos(th),se=Math.sin(th),ex=xs(1),ey=ys(1),pw=Hh*.11;
   const T=(a,b)=>[ex+a*ce-b*se,ey+a*se+b*ce];poly(sp.lun?[T(-1,-pw),T(tl*.12,-ts*.22),T(tl*.5,-ts*.62),T(tl*.95,-ts*1.0),T(tl*.86,-ts*.7),T(tl*.62,-ts*.3),T(tl*.42,0),T(tl*.62,ts*.3),T(tl*.86,ts*.7),T(tl*.95,ts*1.0),T(tl*.5,ts*.62),T(tl*.12,ts*.22),T(-1,pw)]:[T(-1,-pw),T(tl*.35,-ts*.6),T(tl*.95,-ts),T(tl*.52,0),T(tl*.95,ts),T(tl*.35,ts*.6),T(-1,pw)],SF_TONE.fin)}
  /* ひれ：背・尻・小離びれ・胸 */
  const finTop=(a,b,ht,lean=.3,swp=.05)=>{const ua=a+(b-a)*lean,[ax,ay]=top(ua,1);poly([top(a),[ax+(b-a)*L*swp,ay-ht*m],[xs(a+(b-a)*.62),top(a+(b-a)*.62)[1]-ht*m*.35],top(b)],SF_TONE.fin)};
  const finBot=(a,b,ht,lean=.3,swp=.05)=>{const ua=a+(b-a)*lean,[ax,ay]=bot(ua,1);poly([bot(a),[ax+(b-a)*L*swp,ay+ht*m],[xs(a+(b-a)*.62),bot(a+(b-a)*.62)[1]+ht*m*.35],bot(b)],SF_TONE.fin)};
  if(sp.d1)finTop(sp.d1[0],sp.d1[1],sp.d1[2],sp.d1[3],sp.d1[4]);if(sp.d2)finTop(sp.d2[0],sp.d2[1],sp.d2[2],sp.d2[3],sp.d2[4]);if(sp.an)finBot(sp.an[0],sp.an[1],sp.an[2],sp.an[3],sp.an[4]);
  if(sp.fl){const[a,b,n,ht]=sp.fl;for(let i=0;i<n;i++){const u=a+(b-a)*i/n,u2=u+(b-a)/n*.8,[tx,ty]=top(u),[tx2,ty2]=top(u2);poly([[tx,ty],[tx+(tx2-tx)*.9,ty-ht*m],[tx2,ty2]],SF_TONE.fin);const[bx,by]=bot(u),[bx2,by2]=bot(u2);poly([[bx,by],[bx+(bx2-bx)*.9,by+ht*m*.9],[bx2,by2]],SF_TONE.fin)}}
  /* 体：背（濃い）・横（中）・腹（明るい）の3段 */
  const lineAt=(u,k)=>[xs(u),ys(u)+Hh*prof(u)*k];
  poly([...us.map(u=>top(u)),...us.slice().reverse().map(u=>lineAt(u,-.28))],SF_TONE.back);
  poly([...us.map(u=>lineAt(u,-.28)),...us.slice().reverse().map(u=>lineAt(u,.3))],SF_TONE.mid);
  poly([...us.map(u=>lineAt(u,.3)),...us.slice().reverse().map(u=>bot(u))],SF_TONE.belly);
  /* カツオ・サバ系の縞 */
  if(sp.band){g.save();g.beginPath();us.forEach((u,i)=>{const p=top(u);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});us.slice().reverse().forEach(u=>{const p=bot(u);g.lineTo(p[0],p[1])});g.closePath();g.clip();g.strokeStyle=`rgb(${SF_TONE.back-26},0,0)`;g.lineWidth=.9;
    for(let k=0;k<11;k++){const u=.24+k*.062,p=top(u,1),q=lineAt(u+.05,-.05);g.beginPath();g.moveTo(p[0],p[1]);g.quadraticCurveTo((p[0]+q[0])/2+1,(p[1]+q[1])/2-.5,q[0],q[1]);g.stroke()}g.restore()}
  /* えら・胸びれ・目 */
  {const[gx,gy]=lineAt(.19,-.02);g.strokeStyle=`rgb(${SF_TONE.back-20},0,0)`;g.lineWidth=.7;g.beginPath();g.moveTo(gx,gy-Hh*.55*prof(.19));g.quadraticCurveTo(gx-1.4*m,gy,gx,gy+Hh*.6*prof(.19));g.stroke()}
  {const[pu,pl]=sp.pect,[px,py]=lineAt(pu,sp.tn?.72:.52),pl2=pl*m,ft=sp.tn?66:SF_TONE.fin;
    if(sp.tn)poly([[px-.4*m,py-.9*m],[px+pl2*.25,py-1.2*m],[px+pl2*1.0,py+pl2*.5],[px+pl2*.62,py+pl2*.5],[px+pl2*.1,py+.9*m]],ft);
    else poly([[px-.5*m,py-1.8*m],[px+pl2*.6,py-1.8*m],[px+pl2*1.0,py+pl2*.72],[px+pl2*.34,py+pl2*.3],[px,py+1.2*m]],SF_TONE.fin)}
  {const[eu,er]=sp.eye,[ex2,ey2]=lineAt(eu,-.13);g.fillStyle=`rgb(${SF_TONE.eye},0,0)`;g.beginPath();g.arc(ex2,ey2,Math.max(.55,er*m*.55),0,6.283);g.fill()}
  /* 高解像度を、くっきりしたドットに落とす（半分以上かかった所だけ塗る） */
  const d=g.getImageData(0,0,w*S,h*S).data,out=mk(w,h),og=out.getContext('2d'),im=og.createImageData(w,h),o=im.data,base=waterCol(260),kk=[.84,.76,.68][layer];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let n=0,s=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const q=((y*S+j)*w*S+(x*S+i))*4;if(d[q+3]>=128){n++;s+=d[q]}}
    if(n>=8){const tn=s/n,mu=tn>225?1.5:.82+tn/255*.34,p=(y*w+x)*4;o[p]=Math.min(255,base[0]*kk*mu);o[p+1]=Math.min(255,base[1]*kk*mu);o[p+2]=Math.min(255,base[2]*kk*mu);o[p+3]=255}}
  og.putImageData(im,0,0);out.ox=x0+L*.5;out.oy=y0;return out}
const SF_C={};function sfFrame(name,layer,fr,m){const k=name+layer+fr;return SF_C[k]||(SF_C[k]=sfBake(name,layer,fr,m))}
/* 配置：独自の乱数（ほかの生き物の配置を変えないため） */
let _sfs=20260512;const sfR=()=>(_sfs=(_sfs*1664525+1013904223)>>>0)/4294967296;
const SFISH=[[],[],[]],SF_M=[.55,.78,1.1];
(function(){const add=(li,name,n,school)=>{for(let k=0;k<n;k++){const cxy=[-200+sfR()*800,40+sfR()*860],dir=sfR()<.5?-1:1,spd=(name==='tuna'?12:name==='bonito'?18:name==='sardine'?24:8)*(.6+sfR()*.5);
    if(school){const cnt=school;for(let i=0;i<cnt;i++)SFISH[li].push({n:name,bx:cxy[0]+(sfR()-.5)*34,by:cxy[1]+(sfR()-.5)*22,dir,spd:spd*(.95+sfR()*.1),ph:sfR()*6,sch:1,j:sfR()*6.283,ox:0,oy:0,vx:0,vy:0})}else
    SFISH[li].push({n:name,bx:cxy[0],by:cxy[1],dir,spd,ph:sfR()*6,j:sfR()*6.283,ox:0,oy:0,vx:0,vy:0})}};
  add(0,'sardine',5,16);add(0,'bream',4);add(0,'bonito',4);
  add(1,'bonito',6);add(1,'bream',4);add(1,'tuna',3);add(1,'sardine',5,18);
  add(2,'tuna',5);add(2,'bonito',4);add(2,'bream',3);add(2,'sardine',4,20)})();
function startFishDraw(ctx,li){if(cy>1300)return;const f=BGL[li].f,m=SF_M[li],XR=(W+200)/f,XMIN=-100/f,SPL=[.7,1,1.3];
  for(const s of SFISH[li]){const raw=(s.bx+200)/800*XR+s.dir*s.spd*SPL[li]/f*t;let wx=XMIN+raw;const wy=s.by+Math.sin(t*.35+s.ph)*(s.sch?4:3)+(s.sch?Math.sin(t*1.1+s.ph*3)*1.5:0);
    if(wy<6)continue;let sx=(wx-(cx+W/2))*f+W/2;{const PW=W+240;sx=((sx+120)%PW+PW)%PW-120}sx=Math.round(sx);let sy=Math.round((wy-(cy+H/2))*f+H/2);
    {const dt=s.lt==null?0:clamp(t-s.lt,0,.1);s.lt=t;const P=host||soul;if(P&&dt>0&&s.n==='sardine'){const fx=sx+s.ox,fy=sy+s.oy,dx=fx-(P.x-cx),dy=fy-(P.y-cy),d=Math.hypot(dx,dy)||1,R=s.sch?64:50;
      if(d<R){const k=1-d/R,an=Math.atan2(dy,dx)+Math.sin(s.j)*.9,a=k*(s.sch?900:600);s.vx+=Math.cos(an)*a*dt;s.vy+=Math.sin(an)*a*dt*.7}
      else{s.vx-=s.ox*dt*.55;s.vy-=s.oy*dt*.55}
      const dm=Math.exp(-(d<R?1.1:1.7)*dt);s.vx*=dm;s.vy*=dm;s.ox=clamp(s.ox+s.vx*dt,-170,170);s.oy=clamp(s.oy+s.vy*dt,-120,120)}
      sx+=Math.round(s.ox);sy+=Math.round(s.oy)}
if(sx<-70||sx>W+70||sy<-40||sy>H+40)continue;
    const al=(1-clamp((wy-420)/420,0,1))*(.5+.5*(1-clamp((wy-80)/300,0,1)))*clamp((wy-6)/26,0,1);if(al<=.02)continue;const fr=((t*(s.n==='sardine'?7:s.n==='tuna'?3.2:5)+s.ph*3)|0)&7,sp=sfFrame(s.n,li,fr,m);
    const vt=s.dir*s.spd*SPL[li]+s.vx;if(s.face==null)s.face=s.dir;if(Math.abs(vt)>10)s.face=vt<0?-1:1;
    const an=clamp(Math.atan2(s.vy*.7,Math.max(14,Math.abs(vt))),-.7,.7);s.an=(s.an||0)+(an-(s.an||0))*.25;
    ctx.globalAlpha=al;ctx.save();ctx.translate(sx,sy);ctx.rotate(s.face<0?-s.an:s.an);if(s.face>0)ctx.scale(-1,1);ctx.drawImage(sp,-Math.round(sp.ox),-Math.round(sp.oy));ctx.restore()}
  ctx.globalAlpha=1}
