/* ---------- 始まりの海のイワシの群れ（ベイトボール）
   数百匹が、縦の軸を中心に「立体の玉」になって回る（上から見て時計回り：手前では左へ、奥では右へ泳ぐ）。
   魂・憑依した体・本物の獣・横切るサメに近づかれると玉が割れて散り、しばらくして戻る。
   きらめくのは、玉の手前の面で光をまともに受ける体だけ。奥の体は暗く、すこし小さく見える。 */
const SARD=[],SDN=900,SDTH=[];let sdLast=0,sdSpin=1,sdSpinT=0;
{let s=77123;const r=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
 for(let i=0;i<SDN;i++){const R0=Math.pow(r(),.42),h=r()*2-1,sh=Math.sqrt(1-h*h);
  SARD.push({x:250,y:200,z:0,vx:0,vy:0,vz:0,th:r()*6.2832,rho:Math.max(.06,R0*sh),hy:R0*h,ph:r()*6.28,pn:0,cd:0,gl:0,ang:0,len:1,j:r()*6.28,big:r()<.12?1:0,lag:r(),tint:(r()-.5)*.28,fq:1.6+r()*2.4})}}
const SDO=[0,0],SDOT=[0,0];
const SDC=()=>[250+95*Math.sin(t*.06)+30*Math.sin(t*.17+2)+SDO[0],175+40*Math.sin(t*.09+1)+14*Math.sin(t*.23)+SDO[1]];
const SDA=74,SDB=74,SDZ=74;
/* 横切るサメ（黒いシルエット） */
const SDSH={x:100,y:200,dir:1,on:false,sp:44,vx:0,next:16};
const SDSP=(()=>{const F=[];for(let k=0;k<6;k++){const w=Math.sin(k/6*6.2832)*3.2,c=document.createElement('canvas');c.width=76;c.height=34;const g=c.getContext('2d');
  g.fillStyle='#f00';g.beginPath();g.moveTo(72,16);g.quadraticCurveTo(48,5,24,10);g.lineTo(14,14+w*.5);g.lineTo(2,3+w);g.lineTo(7,15+w*.7);g.lineTo(3,27+w);g.lineTo(14,17+w*.5);g.quadraticCurveTo(44,27,72,17);g.closePath();g.fill();
  g.beginPath();g.moveTo(44,8);g.lineTo(35,0);g.lineTo(31,10);g.fill();g.beginPath();g.moveTo(48,21);g.lineTo(38,31);g.lineTo(43,21);g.fill();
  const d=g.getImageData(0,0,76,34).data,px=[];for(let y=0;y<34;y++)for(let x=0;x<76;x++)if(d[(y*76+x)*4+3]>110)px.push(x-38,y-16,y>17?1:0);F.push(px)}return F})();
function sdShark(dt){const S=SDSH;if(!S.on){S.next-=dt;if(S.next<=0){S.on=true;S.dir=Math.random()<.5?1:-1;S.x=S.dir>0?-130:650;S.y=SDC()[1]+(Math.random()-.5)*60;S.sp=40+Math.random()*10}S.vx=0;return}
  S.x+=S.dir*S.sp*dt;S.y+=Math.sin(t*.5)*.12;S.vx=S.dir*S.sp;if(S.x<-150||S.x>670){S.on=false;S.next=32+Math.random()*28}}
/* 動きの考え方（調べた魚群の習性）：
   ・個体は「ずっと群れにいたい」。仲間とそろって泳ぎ（向きをそろえる）、自分の持ち場（玉の中の定位置）へいつも戻ろうとする
   ・敵には「真後ろへ逃げる」のではなく、横へ回り込むように避ける（噴水のように割れて、通りすぎた後ろで合流する）
   ・動かない敵は、玉の真ん中に穴（空洞）をあけて、その周りを回り続ける。素早く突っ込まれたときだけ、わっと広がる */
const SDPV={};
function sdUpdate(dt){const[cxs,cys]=SDC(),P=host||soul,OM=2.1*sdSpin;sdShark(dt);
  const th=[],tv=(id,x,y)=>{const o=SDPV[id];SDPV[id]=[x,y];if(!o)return[0,0];const vx=(x-o[0])/dt,vy=(y-o[1])/dt;return Math.hypot(vx,vy)>240?[0,0]:[vx,vy]};
  if(P&&P.y<640&&state!=='title'){const v=tv('p',P.x,P.y);th.push([P.x,P.y,host?(FR[host.kind]||10)*.5+34:38,1,v[0],v[1]])}
  let bi=0;for(const b of beasts)if(b.y<640&&b.x<900){const v=tv('b'+(bi++),b.x,b.y);th.push([b.x,b.y,(FR[b.kind]||12)+40,1.1,v[0],v[1]])}
  if(SDSH.on)th.push([SDSH.x,SDSH.y,54,1.4,SDSH.vx,0]);else SDPV.s=null;
  sdSpinT+=dt;if(sdSpinT>38){sdSpinT=0;sdSpin*=-1}
  /* 近くの仲間の平均の向きと、驚きの強さ */
  const GR=new Map();for(const f of SARD){const k=((f.x/14)|0)*1000+((f.y/14)|0),g=GR.get(k);if(g){g[0]++;g[1]+=f.vx;g[2]+=f.vy;g[3]+=f.vz;if(f.pn>g[4])g[4]=f.pn}else GR.set(k,[1,f.vx,f.vy,f.vz,f.pn])}
  for(const f of SARD){
    const w=OM*(1.2-f.rho*.35)*(.9+.2*f.lag),a=f.th+t*w+Math.sin(t*.4+f.ph)*.18,br=1+.09*Math.sin(t*.55+f.rho*5+f.lag*3),rr=f.rho*br;
    let tx=cxs+Math.cos(a)*SDA*rr+Math.sin(t*1.3+f.ph)*2.4,tz=Math.sin(a)*SDZ*rr,ty=cys+SDB*f.hy*br+Math.cos(t*1.1+f.ph*2)*2.4+Math.sin(t*.8+f.lag*9)*2;
    const tvx=-Math.sin(a)*SDA*rr*w,tvz=Math.cos(a)*SDZ*rr*w,tvy=0;
    let ax=0,ay=0,az=0,al=0;
    for(const q of th){
      const spd=Math.hypot(q[4],q[5]),Rq=q[2]+Math.min(70,spd*.5);
      /* 持ち場が敵の中に入っていたら、敵のふちへずらす → 玉に穴があき、その周りを回る */
      {let vx=tx-q[0],vy=ty-q[1],vz=tz*.5;const l=Math.hypot(vx,vy,vz);if(l<Rq){if(l<1e-3){vx=Math.cos(f.th);vy=Math.sin(f.th);vz=0}const k=Rq/(l<1e-3?1:l);tx=q[0]+vx*k;ty=q[1]+vy*k;tz=vz*k*2}}
      let dx=f.x-q[0],dy=f.y-q[1],dz=f.z*.5;const d=Math.hypot(dx,dy,dz)||1,Rz=Rq*1.4;
      if(d<Rz){const u=1-d/Rz,rx=dx/d,ry=dy/d,rz=dz/d;
        /* 横へ回り込む向き：自分の進みたい向きに近い側 */
        let px=-ry,py=rx;if(px*(tx-f.x)+py*(ty-f.y)<0){px=-px;py=-py}
        const cs=Math.max(0,((q[4]*dx+q[5]*dy)/d)),g=u*u*(240+cs*2.2)*q[3];
        ax+=(rx*.75+px*.65)*g;ay+=(ry*.75+py*.65)*g;az+=(rz*.7*(Math.abs(f.z)<4?(f.j>3?1:-1):1))*g*.6;al=Math.max(al,u);
        /* 素早く突っ込まれたときだけ、1度わっと広がる */
        if(cs>45&&f.cd<=0&&d<Rq){const bs=(cs*.55+60)*(.6+.5*f.lag);f.vx+=rx*bs;f.vy+=ry*bs;f.vz+=rz*bs*.6;f.cd=1.1;al=1}}}
    f.cd-=dt;
    /* 隣が驚いたら、その驚きが少し伝わる（光り方・速さだけ。逃げる向きはつられない） */
    f.pn=Math.max(al,f.pn-dt*1.6);
    const g=GR.get(((f.x/14)|0)*1000+((f.y/14)|0));if(g&&g[4]>f.pn+.15)f.pn=Math.max(f.pn,g[4]*.85);
    /* いつでも持ち場へ戻ろうとする */
    const dx=tx-f.x,dy=ty-f.y,dz=tz-f.z,dd=Math.hypot(dx,dy,dz)||1,sp=Math.min(dd*5,105+f.pn*95);
    let wvx=tvx+dx/dd*sp+ax,wvy=tvy+dy/dd*sp+ay,wvz=tvz+dz/dd*sp+az;
    /* 近くの仲間と向きをそろえる */
    if(g&&g[0]>2){const n=g[0];wvx+=(g[1]/n-wvx)*.2;wvy+=(g[2]/n-wvy)*.2;wvz+=(g[3]/n-wvz)*.2}
    const k=Math.min(1,dt*7);f.vx+=(wvx-f.vx)*k;f.vy+=(wvy-f.vy)*k;f.vz+=(wvz-f.vz)*k;
    if(!(isFinite(f.x+f.y+f.z+f.vx+f.vy+f.vz))||f.x<5||f.x>520||f.y>700||solidM(f.x|0,f.y|0)){f.x=cxs+(Math.random()-.5)*40;f.y=cys+(Math.random()-.5)*40;f.z=(Math.random()-.5)*40;f.vx=f.vy=f.vz=0}
    let nx=f.x+f.vx*dt,ny=f.y+f.vy*dt;
    if(solidM(nx|0,ny|0)){f.vx*=-.5;f.vy*=-.5;nx=f.x;ny=f.y}
    const sf=surf(nx)+4;if(ny<sf){ny=sf;if(f.vy<0)f.vy*=-.3}
    f.x=nx;f.y=ny;f.z=clamp(f.z+f.vz*dt,-SDZ*1.6,SDZ*1.6);
    const s2=Math.hypot(f.vx,f.vy),s3=Math.hypot(f.vx,f.vy,f.vz);
    if(s2>5){const ta=Math.atan2(f.vy+f.vz*.14,f.vx);let da=ta-f.ang;while(da>Math.PI)da-=6.2832;while(da<-Math.PI)da+=6.2832;f.ang+=da*Math.min(1,dt*10)}
    f.len+=(clamp(s2/(s3||1),.3,1)-f.len)*Math.min(1,dt*8)}}
function sdDraw(){const P=host||soul;if(!P||state==='title')return;if(Math.abs(cy-250)>720||cx>900){sdLast=t;return}
  let dt=t-sdLast;sdLast=t;if(dt<=0||dt>.1)dt=Math.min(.05,Math.max(0,dt));if(dt>0)sdUpdate(dt);
  const[cxs,cys]=SDC();
  const drawShark=()=>{const fr=SDSP[((t*(3+Math.abs(SDSH.vx)*.15))|0)%6],sx=SDSH.x,sy=SDSH.y,lk=clamp(1.05-(sy-12)/330,.3,1),dr=clamp(SDSH.vx/9,-1,1),wd=Math.max(.16,Math.abs(dr))*Math.sign(dr||1);
    for(let i=0;i<fr.length;i+=3){const X=sx+fr[i]*wd,Y=sy+fr[i+1];aP(X,Y,fr[i+2]?[40+26*lk,72+34*lk,104+36*lk]:[22+22*lk,48+32*lk,80+36*lk]);aP(X+(wd>0?.6:-.6),Y,fr[i+2]?[40+26*lk,72+34*lk,104+36*lk]:[22+22*lk,48+32*lk,80+36*lk])}};
  for(let pass=0;pass<2;pass++){if(pass===1)drawShark();for(const f of SARD){if((f.z>=0?1:0)!==pass)continue;
    const x=f.x,y=f.y+f.z*.2;if(x<cx-6||x>cx+W+6||y<cy-6||y>cy+H+6)continue;
    const dz=clamp((f.z+SDZ)/(2*SDZ),0,1),dpt=.5+.5*dz;
    /* 体の向き（水平面）。側面の法線は、玉の外側を向く方 */
    const hl=Math.hypot(f.vx,f.vz)||1,hx=f.vx/hl,hz=f.vz/hl;let nx=-hz,nz=hx;const rx=x-cxs,rz=f.z;if(nx*rx+nz*rz<0){nx=-nx;nz=-nz}
    /* 光は手前・やや上から。玉の手前の面でだけ、まともに受けて光る */
    const lamb=clamp(nx*-.3+nz*.92,0,1),face=Math.pow(lamb,1.6),tw=Math.pow(Math.max(0,Math.sin(t*f.fq+f.ph*5+f.ang*2)),3),fl=clamp(face*(.18+1.15*tw)+f.pn*.25*tw,0,1);
    const lk=clamp(1.05-(y-12)/330,.28,1),br=(.52+.48*face)*dpt;
    const ca=Math.cos(f.ang),sa=Math.sin(f.ang),L=(f.big?2.8:2)*(.45+.55*f.len)*(.82+.18*dz);
    const tn=f.tint,k=lk*br,back=[(46+26*k)*(1+tn),(72+36*k)*(1),(112+38*k)*(1-tn)],flank=[(80+150*k)*(1+tn*.6),(104+140*k),(138+110*k)*(1-tn*.5)],hi=[240,248,255];
    const hx2=x+ca*L,hy2=y+sa*L,tx=x-ca*L,ty=y-sa*L,mx=(x+tx)/2,my=(y+ty)/2,nx2=(x+hx2)/2,ny2=(y+hy2)/2;
    const e=lk*(.36+.4*face)*dpt;if(e>.03){eP(x,y,[135,185,230],e);eP(mx,my,[110,160,215],e*.65);eP(nx2,ny2,[150,200,240],e*.7)}
    const gk=f.gl*f.gl,wh=c=>gk>.02?[c[0]+(255-c[0])*gk,c[1]+(255-c[1])*gk,c[2]+(255-c[2])*gk]:c;
    aP(tx,ty,wh(back));aP(mx,my,wh(flank));aP(x,y,fl>.35||gk>.5?hi:wh(flank));aP(nx2,ny2,fl>.55||gk>.5?hi:wh(flank));aP(hx2,hy2,wh(back));if(gk>.02){eP(x,y,[235,248,255],gk*.8);eP(nx2,ny2,[235,248,255],gk*.6);eP(mx,my,[235,248,255],gk*.5)}
    /* ときどき、反射角がぴたりと合って、一瞬だけ白さが上がる個体 */
    if(f.gl>0)f.gl=Math.max(0,f.gl-dt*3.2);else if(Math.random()<dt*.0032*(.15+face*1.6)*lk)f.gl=1;
    if(fl>.12){const a=fl*.7*lk;eP(x,y,[215,240,255],a);if(fl>.65){eP(x+1,y,[180,220,255],a*.4);eP(x,y-1,[180,220,255],a*.3)}}}}}
{const _pd=pulseDraw;pulseDraw=function(){_pd();try{sdDraw()}catch(e){}}}