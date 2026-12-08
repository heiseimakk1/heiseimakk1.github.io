/* ---------- 岩の作り込み：割れ目の入った面ごとの陰影、地層、ふちの暗がり。
   壊せる岩＝内側から橙に光る割れ目 ／ 動かせる岩＝上面とふちに群生する光る苔 ---------- */
function rockGen(r,seed,type){
  let s=(seed*9301+49297)%2147483647;if(s<=0)s+=2147483646;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  const N=11,rad=[];for(let k=0;k<N;k++)rad.push(r*(.8+rnd()*.28));
  const RAD=a=>{const u=(a+Math.PI)/(2*Math.PI)*N,i=Math.floor(u)%N,f=u-Math.floor(u),j=(i+1)%N,ff=f*f*(3-2*f);return rad[i]*(1-ff)+rad[j]*ff};
  const RY=.86,M=r>30?13:r>18?9:6,fs=[];
  for(let i=0;i<M;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*r*.85;fs.push({x:Math.cos(a)*d,y:Math.sin(a)*d*RY,tx:(rnd()-.5)*1.3,ty:(rnd()-.5)*1.3,b:(rnd()-.5)*.3})}
  const W=Math.ceil(r*1.15),H=Math.ceil(r*RY*1.15),GW=2*W+1,GH=2*H+1,n=GW*GH,id=(x,y)=>(y+H)*GW+(x+W);
  const ins=new Uint8Array(n),K=new Float32Array(n),DD=new Float32Array(n),SM=new Uint8Array(n),COL=new Array(n),UP=new Float32Array(n);
  const lx=-.52,ly=-.68,lz=.5,base=type==='break'?[110,102,96]:[98,100,102];
  for(let dy=-H;dy<=H;dy++)for(let dx=-W;dx<=W;dx++){
    const yy=dy/RY,d=Math.hypot(dx,yy),a=Math.atan2(yy,dx),rr=RAD(a)*(1+(n2(dx*.09+seed,dy*.09)-.5)*.08);if(d>rr)continue;
    const i=id(dx,dy);ins[i]=1;const dd=d/rr;DD[i]=dd;
    let b1=1e9,b2=1e9,f=fs[0];for(const q of fs){const e=Math.hypot(dx-q.x,dy-q.y);if(e<b1){b2=b1;b1=e;f=q}else if(e<b2)b2=e}
    let nx=dx/rr*.7+f.tx*.7,ny=yy/rr*.7+f.ty*.7,nz=Math.sqrt(Math.max(.04,1-(dx/rr*.85)**2-(yy/rr*.85)**2));const nl=Math.hypot(nx,ny,nz);nx/=nl;ny/=nl;nz/=nl;
    const ld=nx*lx+ny*ly;let k=.64+.95*Math.max(0,ld+nz*lz)+f.b;UP[i]=-ny;
    k*=1-.2*clamp((yy/rr-.1)/.9,0,1);
    if(dd>.88){k*=ld>.35?1.2:.7}
    if(b2-b1<1.1&&h2(dx*3+seed,dy*7)>.18){k*=.68;SM[i]=1}
    k*=1+(Math.sin((yy*.8+dx*.3)*.5+n2(dx*.05+seed,yy*.05)*5)>.6?-.1:0);
    k*=.92+.16*h2(dx+seed,dy*3);if(h2(dx*9+seed,dy*13)>.987)k*=.55;K[i]=k;
    COL[i]=[clamp(base[0]*k,0,255)|0,clamp(base[1]*k,0,255)|0,clamp(base[2]*k+(1-clamp(k,0,1))*14,0,255)|0]}
  for(let dy=-H;dy<H;dy++)for(let dx=-W;dx<W;dx++){const i=id(dx,dy);if(ins[i]&&!SM[i]&&SM[id(dx+1,dy+1)]&&DD[i]<.93){const c=COL[i];COL[i]=[Math.min(255,c[0]*1.3+8)|0,Math.min(255,c[1]*1.3+8)|0,Math.min(255,c[2]*1.3+8)|0]}}
  const px=[],em=[];
  if(type==='break'){
    const cr=new Float32Array(n),mark=(x,y,v)=>{x=Math.round(x);y=Math.round(y);if(x<-W||x>W||y<-H||y>H)return;const i=id(x,y);if(ins[i]&&DD[i]<.97&&v>cr[i])cr[i]=v};
    const walk=(x,y,ang,len,wide,dep)=>{for(let i=0;i<len;i++){if(i%4===0)ang+=(rnd()-.5)*1.3;x+=Math.cos(ang);y+=Math.sin(ang)*RY;const v=1-i/len*.5;mark(x,y,v);if(wide&&i%7<2)mark(x+(Math.cos(ang)>0?0:1),y+1,v*.8);
      if(dep<1&&i>3&&rnd()<.035)walk(x,y,ang+(rnd()<.5?-1:1)*(.7+rnd()*.5),len*.3,false,dep+1)}};
    const cnt=r>30?2:1;for(let c=0;c<cnt;c++){const sx=(c-(cnt-1)/2)*r*.55+(rnd()-.5)*r*.3;walk(sx,-r*RY*.92,Math.PI/2+(rnd()-.5)*.6,r*1.55,true,0)}
    for(let i=0;i<n;i++)if(ins[i]&&cr[i]>0){const dx=i%GW-W,dy=((i/GW)|0)-H;COL[i]=[34,14,10];em.push(dx,dy,cr[i],h1(dx*13+dy*7+seed)*6);
      for(const[ox,oy]of[[1,0],[-1,0],[0,1],[0,-1]]){const j=id(dx+ox,dy+oy);if(ins[j]&&cr[j]===0&&DD[j]<.97){const c=COL[j];COL[j]=[Math.min(255,c[0]+40),Math.min(255,c[1]+12),c[2]];em.push(dx+ox,dy+oy,.2,h1(dx*13+dy*7+seed)*6)}}}
  }else{
    for(let i=0;i<n;i++){if(!ins[i])continue;const dx=i%GW-W,dy=((i/GW)|0)-H,dd=DD[i],top=clamp(-dy/(r*RY)*1.1+.2,0,1.2),rim=clamp((dd-.7)/.3,0,1);
      const m=n2(dx*.13+seed*3,dy*.13)*.5+n2(dx*.38+9,dy*.38)*.22+top*.34+rim*(top>-.2?.3:.16)+(SM[i]?.26:0)+(UP[i]>.3?.1:0);
      if(m>.8){const u=clamp((m-.8)/.22,0,1),k=.6+.55*Math.min(1,K[i]+.3);COL[i]=[(28+44*u)*k|0,(64+84*u)*k|0,(34+36*u)*k|0];
        if(u>.45||h2(dx*5,dy*3)>.82)em.push(dx,dy,.35+.65*u,n2(dx*.1,dy*.1)*6)}}
    /* 苔のたれ下がり：群生のふちから1〜2ドット */
    for(let y=H-1;y>=-H;y--)for(let x=-W;x<=W;x++){const i=id(x,y),j=id(x,y+1);if(ins[i]&&ins[j]&&COL[i][1]>COL[i][0]+20&&!(COL[j][1]>COL[j][0]+20)&&h2(x*7+seed,y*3)>.55){COL[j]=[30,70,38];if(h2(x*3,y*11)>.6&&y+2<=H&&ins[id(x,y+2)])COL[id(x,y+2)]=[26,58,34]}}
  }
  for(let i=0;i<n;i++)if(ins[i])px.push(i%GW-W,((i/GW)|0)-H,COL[i]);
  return{px,em,type}}
const RK_CR=[255,105,36],RK_CR2=[255,180,86],RK_MO=[120,255,160];
function rockDraw(o,r,seed,type,x,y){
  const sp=o.rk&&o.rk.type===type?o.rk:(o.rk=rockGen(r,seed,type)),p=sp.px,m=sp.em,pu=.6+.4*Math.sin(t*1.8+seed);
  for(let i=0;i<p.length;i+=3)aP(x+p[i],y+p[i+1],p[i+2]);
  if(type==='break'){for(let i=0;i<m.length;i+=4){const k=.55+.45*Math.sin(t*2.2-m[i+3]*1.3+seed);eP(x+m[i],y+m[i+1],m[i+2]>.4?RK_CR2:RK_CR,(m[i+2]>.4?.75:.55)*m[i+2]*k)}L(x,y,r*1.5,[255,120,50],.16*pu)}
  else{for(let i=0;i<m.length;i+=4){const k=.6+.4*Math.sin(t*1.4+m[i+3]*2);eP(x+m[i],y+m[i+1],RK_MO,.4*m[i+2]*k)}L(x,y-r*.2,r*1.8,[110,240,140],.1*pu)}}
function drawBoulder(o){rockDraw(o,o.r,(o.x*7+o.y*3)|0,'boulder',o.x,o.y)}
function drawBreakRock(g){rockDraw(g,g.r,(g.x*5+g.y*11)|0,'break',g.x,g.y)}
