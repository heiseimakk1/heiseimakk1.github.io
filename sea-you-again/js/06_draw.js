/* ---------- 描画 ---------- */
let cx=0,cy=0,Ad;const lights=[];
const AOFF=60,AMBS=[],WATS=[];
const amb=wy=>{if(wy<0)return[1.2,1.25,1.3];const s=Math.exp(-wy/230);return[.006+1.0*Math.pow(s,1.8),.012+1.05*Math.pow(s,1.2),.03+1.1*s]};
for(let k=0;k<WH+200;k++){const wy=k-AOFF,a=amb(wy),w=waterCol(wy);AMBS.push(`rgb(${a.map(v=>Math.min(255,v*127.5|0))})`);WATS.push(`rgb(${w.map(v=>v|0)})`)}
const spr={};function lsp(c){const k=c.join();if(spr[k])return spr[k];const s=mk(64,64),g=s.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32),cc=c.map(v=>v|0).join(',');
  gr.addColorStop(0,`rgba(${cc},1)`);gr.addColorStop(.22,`rgba(${cc},.68)`);gr.addColorStop(.5,`rgba(${cc},.3)`);gr.addColorStop(.78,`rgba(${cc},.09)`);gr.addColorStop(1,`rgba(${cc},0)`);g.fillStyle=gr;g.fillRect(0,0,64,64);return spr[k]=s}
const L=(x,y,r,c,i)=>{if(x+r<cx||x-r>cx+W||y+r<cy||y-r>cy+H)return;lights.push(x,y,r,c,i)};
/* 輪郭の光：描いた絵の外側のふちだけを光らせる（olBegin〜olEnd の間に描いた絵が対象） */
let OLON=false,OLM=null,OLL=[];
function olNear(x,y,R0=120){const P=host||soul;if(!P)return 0;const d=Math.hypot(P.x-x,P.y-y);return d>=R0?0:d<R0-50?1:(R0-d)/50}
function olBegin(){if(!OLM||OLM.length!==W*H)OLM=new Uint8Array(W*H);OLL=[];OLON=true}
function olEnd(col,a){OLON=false;const m=OLM;let cur=[],all=[];
  for(const i of OLL)cur.push(i);
  const W3=[1,.6,.28];
  for(let ring=0;ring<3;ring++){const nx2=[];for(const i of cur){const x=i%W,y=(i/W)|0;for(let k=0;k<4;k++){const nx=x+(k===0?1:k===1?-1:0),ny=y+(k===2?1:k===3?-1:0);if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;if(m[j]===0){m[j]=2;nx2.push(j);all.push(j);Eb[j*3]+=col[0]*a*W3[ring];Eb[j*3+1]+=col[1]*a*W3[ring];Eb[j*3+2]+=col[2]*a*W3[ring]}}}cur=nx2}
  for(const i of OLL)m[i]=0;for(const i of all)m[i]=0;OLL=[]}
const FST=new Float32Array(4096);for(let i=0;i<4096;i++)FST[i]=Math.sin(i/4096*6.283185307);const FS=x=>FST[Math.floor(x*651.8986)&4095];
let CCX=new Float32Array(1),SAR=new Float32Array(1);let AA=new Uint8Array(1);
function aP(wx,wy,c){const x=Math.round(wx-cx),y=Math.round(wy-cy);if(x<0||y<0||x>=W||y>=H)return;const i=(y*W+x)*4;if(wy<14)AA[y*W+x]=1;if(OLON&&!OLM[y*W+x]){OLM[y*W+x]=1;OLL.push(y*W+x)}Ad[i]=c[0];Ad[i+1]=c[1];Ad[i+2]=c[2]}
let SM=new Uint8Array(1),SMf=0;
function aMul(wx,wy,m){const x=Math.round(wx-cx),y=Math.round(wy-cy);if(x<0||y<0||x>=W||y>=H)return;const gx=x+cx,gy=y+cy;if(gy>=0&&gy<WH&&gx>=0&&gx<WW&&M[gy*WW+gx])return;const q=y*W+x;if(SM[q]===SMf)return;SM[q]=SMf;const i=q*4;Ad[i]*=m;Ad[i+1]*=m;Ad[i+2]*=m*1.05}
function eP(wx,wy,c,a){const x=Math.round(wx-cx),y=Math.round(wy-cy);if(x<0||y<0||x>=W||y>=H)return;const i=(y*W+x)*3;Eb[i]+=c[0]*a;Eb[i+1]+=c[1]*a;Eb[i+2]+=c[2]*a}
function eSpr(px,wx,wy,a){const ox=Math.round(wx-cx),oy=Math.round(wy-cy);for(let k=0;k<px.length;k+=5){const x=ox+px[k],y=oy+px[k+1];if(x<0||y<0||x>=W||y>=H)continue;const i=(y*W+x)*3;Eb[i]+=px[k+2]*a;Eb[i+1]+=px[k+3]*a;Eb[i+2]+=px[k+4]*a}}
const AG=new Array(56*44);
function drawAngler(a,kind){AG.fill(null);const S=(x,y,c)=>{x=Math.round(x)+32;y=Math.round(y)+24;if(x>=0&&y>=0&&x<56&&y<44)AG[y*56+x]=c};
  const wk=(kind==='weak'||kind==='frail'||kind==='down')&&!(a.wake>0),tt=t+a.ph,mo=clamp(a.mouth,0,1),sp=wk?.12:1;
  const B=wk?[96,84,84]:[92,68,62],BT=wk?[66,58,60]:[56,42,42],BB=wk?[136,124,118]:[146,114,96],RIM=wk?[158,146,142]:[178,146,124],SPOT=wk?[58,50,52]:[42,32,32],FIN=wk?[104,94,94]:[108,80,74],FINE=wk?[150,138,138]:[182,146,128],TOOTH=[228,222,202],MOUTH=[48,10,14];
  const mv=kind==='player'?Math.min(1,Math.hypot(a.vx,a.vy)*1.2):.5,tf=Math.sin(tt*(3+mv*4)*sp)*(wk?.08:.22+mv*.25);
  const topF=x=>x>=0?-9+(x/12)**2*5:x>=-14?-9+Math.pow(-x/14,1.5)*7:-2+(-14-x)*.3,botF=x=>x>=0?7-(x/12)**2*3:x>=-14?7-Math.pow(-x/14,1.3)*5:2-(-14-x)*.3;
  // 尾びれ
  for(let r=-3;r<=3;r++){const an=Math.PI+r*.21+tf,len=8-Math.abs(r)*.5;for(let i=1;i<=len;i++)S(-16+Math.cos(an)*i,Math.sin(an)*i*1.25,i>len-1.2?FINE:(r+i)%3===0?BT:FIN)}
  // 胴体
  for(let x=-16;x<=12;x++){const tp=topF(x),bt=botF(x);for(let y=Math.ceil(tp);y<=Math.floor(bt);y++){
    if(x>=3){const uy=1+(12-x)*.12,ly=uy+mo*(x-3)/9*5;if(y>uy&&y<=ly+.5){S(x,y,(y>ly-1.5&&x>5)?[90,24,26]:MOUTH);continue}}
    let c=y<tp+1.1?RIM:y<-3?BT:y>3?BB:B;if(y>tp+1&&y<3&&h2(x*7+3,y*13+1)>.87)c=SPOT;if(y>3&&h2(x*5,y*3)>.86)c=B;S(x,y,c)}}
  // 下あご（受け口）と歯
  for(let x=9;x<=15;x++){const uy=1+(12-x)*.12,jy=uy+mo*(x-3)/9*5+1;S(x,jy,x>13?RIM:BB);S(x,jy+1,B);if(x<14)S(x,jy+2,BB)}
  for(const[x,l]of[[6,2],[9,3],[11,2]]){const uy=1+(12-x)*.12;for(let i=1;i<=l*(.4+mo*.8);i++)S(x,uy+i,TOOTH)}
  for(const[x,l]of[[7,3],[10,5],[13,4]]){const uy=1+(12-x)*.12,ly=uy+mo*(x-3)/9*5+1;for(let i=1;i<=l;i++)S(x,ly-i,i===l?[250,246,230]:TOOTH)}
  // 目
  S(6,-4,[200,204,190]);S(7,-4,[170,172,160]);S(6,-3,[120,120,112]);S(7,-3,[18,16,18]);S(5,-4,BT);
  // 側線の点
  for(let x=-12;x<=1;x+=3)S(x,-1,[128,108,96]);
  // 背びれのとげ
  for(const[x,h]of[[-6,3],[-4,4],[-2,3]]){const tp=topF(x);for(let i=1;i<=h;i++)S(x-i*.5,tp-i,i===h?FINE:BT)}
  // 胸びれ（扇）
  const pf=Math.sin(tt*3*sp)*(wk?.04:.3);for(let r=0;r<5;r++){const an=2.15+r*.2+pf;for(let i=1;i<=6+(r===2?1:0);i++)S(-1+Math.cos(an)*i,3+Math.sin(an)*i*.8,i>5?FINE:r%2?BT:FIN)}
  // しりびれ
  for(let x=-11;x<=-7;x++){const b2=botF(x);S(x,b2+1,FIN);if(x<-8)S(x-1,b2+2,FINE)}
  // 皮のひらひら
  for(const[x,l]of[[-5,3],[0,4],[4,2]]){const b2=botF(x);for(let i=1;i<=l;i++)S(x+Math.sin(tt*1.5+i+x)*i*.3*sp,b2+i,FINE)}
  // 竿（イリシウム）
  const ex=14+Math.sin(tt*1.1)*1.2*sp,ey=wk?-8+Math.sin(tt*.8)*.6:-15+Math.sin(tt*1.5)*1.5;
  for(let s=0;s<=1;s+=.05){const qx=(1-s)**2*3+2*s*(1-s)*(wk?8:5)+s*s*ex,qy=(1-s)**2*-9+2*s*(1-s)*(wk?-15:-20)+s*s*ey;S(qx,qy,((s*20)|0)%3===0?BT:[104,86,80])}
  // 傾けて・向きを変えて写す
  const an=a.tilt||0,c=Math.cos(an),sn=Math.sin(an),d=a.dir;
  for(let dy=-26;dy<=26;dy++)for(let dx=-34;dx<=34;dx++){const lx=Math.round((dx*c+dy*sn)*d)+32,ly=Math.round(-dx*sn+dy*c)+24;if(lx<0||ly<0||lx>=56||ly>=44)continue;const col=AG[ly*56+lx];if(col)aP(a.x+dx,a.y+dy,col)}
  const W2=(lx0,ly0)=>{const X=lx0*d;return[a.x+X*c-ly0*sn,a.y+X*sn+ly0*c]};
  // 提灯（エスカ）
  const[px,py]=W2(ex,ey+1.5),g=a.glow*(wk?.55+.45*Math.pow(Math.max(0,Math.sin(t*1.3)),3):.8+.2*Math.sin(t*3+a.ph)),cc=a.col,wh=mix(cc,[255,255,255],.6);
  eP(px,py,wh,1.1*g);eP(px+1,py,cc,.8*g);eP(px,py+1,cc,.8*g);eP(px+1,py+1,cc,.6*g);eP(px-1,py,cc,.35*g);eP(px,py-1,cc,.35*g);eP(px+2,py+1,cc,.2*g);eP(px+1,py+2,cc,.2*g);
  for(let k=0;k<3;k++)for(let i=1;i<=3+k;i++)eP(px-1+k+Math.sin(t*2+k+i)*.5,py+1+i,cc,.25*g*(1-i/6));
  eP(...W2(6,-4),[220,230,255],.12);
  L(px,py,(wk?30:44)+(kind==='player'?abil**.6*190:0),cc,(wk?.3:.62)*g+(kind==='player'?abil:0));L(px,py,11,[255,255,235],.3*g);
  if(kind==='player'&&abil>0)L(px,py,26,[255,255,255],.7*abil)}
/* ---------- リヴァイアサン（フクロウナギ型の巨大な影・設計単位で作って2倍で描く） ---------- */
const LV=(()=>{let sd=777;const r=()=>{sd=sd*16807%2147483647;return sd/2147483647};
  const Ln=300,J=68,dors=[],vent=[],pec=[],tU=[],tL=[],ph=[],jaw=[],scars=[],lumps=[],veins=[];
  for(let u=104;u<Ln*.84;){const e=Math.pow(Math.sin(Math.PI*(u-104)/(Ln*.84-104)),.6);dors.push({u,h:(5+25*e)*(.55+r()*.9),a:.35+r()*.5,c:(r()-.3)*.7,ext:r()<.35,k:r()});u+=3.5+r()*8}
  for(let u=160;u<Ln*.78;){const e=Math.pow(Math.sin(Math.PI*(u-160)/(Ln*.78-160)),.7);vent.push({u,h:(3+14*e)*(.6+r()*.8),a:.45+r()*.45,c:(r()-.5)*.5,ext:r()<.25,k:r()});u+=4.5+r()*7}
  for(let i=0;i<13;i++)pec.push({th:.18+i*.12+(r()-.5)*.06,l:16+Math.sin(i/12*Math.PI)*18+r()*8,ph:r()*6});
  for(let u=-5;u<J-8;u+=1+r()*2)tU.push({u,l:(1.2+r()*4.5)*(u<30?1.3:.8),b:(r()-.3)*.4,in:r()<.35});
  for(let u=-9;u<J-6;u+=.9+r()*2.2)tL.push({u,l:(1.6+r()*6)*(u<30?1.35:.8),b:(r()-.3)*.4,in:r()<.35});
  for(let u=94;u<Ln*.93;u+=4.5+r()*4)ph.push({u,row:0});for(let u=108;u<Ln*.86;u+=6+r()*6)ph.push({u,row:1});for(let u=120;u<Ln*.8;u+=9+r()*8)ph.push({u,row:2});
  for(let u=-6;u<J-6;u+=3+r()*3)jaw.push({u,p:r()*6});
  for(let k=0;k<9;k++)scars.push({u:100+r()*(Ln-150),v:(r()-.5)*1.4,len:5+r()*12,a:(r()-.5)*.8});
  for(let k=0;k<7;k++)lumps.push({u:96+r()*(Ln*.55),h:.8+r()*1.6,w:1.5+r()*2.5});
  for(let k=0;k<9;k++){const pts=[];let u=-6+r()*(J-4),f=0;while(f<1){pts.push([u,f]);u+=(r()-.5)*3;f+=.08+r()*.1}veins.push(pts)}
  return{J,Ln,dors,vent,pec,tU,tL,ph,jaw,scars,lumps,veins}})();
let LF=new Float32Array(1),X0=new Float32Array(1),Y0=X0,NX=X0,NY=X0,WVt=X0;
function drawLevi(B){const S=B?B.S:2,ox=B?0:Math.round(camX*PF+(WW-W)*.225)-cx,Ln=LV.Ln,J=LV.J,TL=95,span=(Ln+TL+20)*S,hx=B?0:((t-levi.t0)*16)%(WW+span+560)-60,hy=B?0:1980*PF+80-camY*PF+cy;
  if(!B&&(hy<cy-260||hy>cy+H+260||hx-ox+60<cx||hx-ox-span>cx+W))return;
  if(!B&&levi&&!levi.seen&&clamp(.5+.65*Math.sin(t*.31),0,1)>.15){levi.seen=true;sfxMonster('seen');vshake=6}
  if(LF.length!==W*H)LF=new Float32Array(W*H);LF.fill(1);
  const N0=Math.ceil((Ln+TL+44)*4);if(X0.length!==N0){X0=new Float32Array(N0);Y0=new Float32Array(N0);NX=new Float32Array(N0);NY=new Float32Array(N0);WVt=new Float32Array(N0)}
  for(let k=0;k<N0;k++){const u=k/4-20,A=u<J+20?0:Math.min(1,(u-J-20)/30)*2+(u-J-20)/Ln*17+(u>Ln?(u-Ln)*.12:0);WVt[k]=Math.sin(u*.032-t*.9)*A}
  if(B)B.fill(X0,Y0,NX,NY,N0,S);else for(let k=0;k<N0;k++){const u=k/4-20,d=(WVt[Math.min(N0-1,k+1)]-WVt[Math.max(0,k-1)])*2,n=Math.hypot(d,1);X0[k]=hx-u*S-ox;Y0[k]=hy+WVt[k]*S;NX[k]=d/n;NY[k]=1/n}
  const K=u=>{const k=Math.round((u+20)*4);return k<0?0:k>=N0?N0-1:k};
  const WP=(u,v)=>{const k=K(u);return[X0[k]+NX[k]*v*S,Y0[k]+NY[k]*v*S]};
  const put=(u,v,m)=>{const k=K(u),x=Math.round(X0[k]+NX[k]*v*S-cx),y=Math.round(Y0[k]+NY[k]*v*S-cy);if(x<0||y<0||x>=W||y>=H)return;const gx=x+cx,gy=y+cy;if(gy>=0&&gy<WH&&gx>=0&&gx<WW&&M[gy*WW+gx])return;const q=y*W+x;if(m<LF[q])LF[q]=m};
  const seg=(u0,v0,u1,v1,m,w=0)=>{const n=Math.max(2,Math.ceil(Math.hypot(u1-u0,v1-v0)*2*S));for(let i=0;i<=n;i++){const s=i/n,u=u0+(u1-u0)*s,v=v0+(v1-v0)*s;put(u,v,m);if(w>0&&s<w){put(u,v+.4,m);put(u+.4,v,m)}}};
  const st=.45/S,sv=.55/S;
  const st2=st*.5,sv2=sv*.5;/* 口まわりは目を細かく埋めて、体がたわんでも隙間が出ないようにする */
  const th=u=>u<92?0:u<130?13+(u-92)/38*2.5:Math.max(1,15.5*(1-Math.pow(Math.min(1,(u-130)/(Ln-130)),.85))+1);
  const lump=u=>{let b=0;for(const l of LV.lumps){const d=(u-l.u)/l.w;b+=l.h*Math.exp(-d*d)}return b};
  const op=B?B.op:clamp(.5+.65*Math.sin(t*.31),0,1),gape=12+op*28,sag=14+op*30;
  const uj=u=>-6.5-3.2*Math.sin(Math.PI*clamp((u+6)/(J+6),0,1))+(u<4?(4-u)*.7:0)+(u>J-18?(u-J+18)*.18:0),lj=u=>8+(gape-8)*Math.pow(Math.max(0,(J-u)/(J+10)),.9)+Math.sin(Math.PI*clamp((J-u)/(J+10),0,1))*3;
  // 背びれ・しりびれ：不揃いなとげ、細い副骨、裂け目、ふちのほつれ
  const fp=B&&B.fp!==undefined?B.fp:1;/* ひれの姿勢：速く泳ぐほど寝る・ゆっくりだと立つ */
  const fin=(L,side,base,key)=>{const P=L.map(sp=>{const fl=Math.sin(t*1.4+sp.u*.15)*1.3,b=base(sp.u),h=sp.h*(.5+.5*fp);return{u:sp.u,b,tu:sp.u+Math.sin(sp.a)*h+sp.c*h*.3+fl,tv:b+side*Math.cos(sp.a)*h,ext:sp.ext,h,k:sp.k}});
    for(let k=0;k<P.length-1;k++){const A=P[k],B=P[k+1],fa=A.ext?.72:1,fb=B.ext?.72:1,eu0=A.u+(A.tu-A.u)*fa,ev0=A.b+(A.tv-A.b)*fa,eu1=B.u+(B.tu-B.u)*fb,ev1=B.b+(B.tv-B.b)*fb;
      const na=Math.max(3,Math.ceil((B.u-A.u)*2.2*S)),nb=Math.max(3,Math.ceil(Math.max(A.h,B.h)*1.9*S));
      for(let ia=0;ia<=na;ia++){const a=ia/na,bu=A.u+(B.u-A.u)*a,bv=A.b+(B.b-A.b)*a,sg=.24*Math.sin(Math.PI*a)+.05*Math.sin(t*2.1+bu*.4),eu=eu0+(eu1-eu0)*a,ev=ev0+(ev1-ev0)*a,EU=eu+(bu-eu)*sg,EV=ev+(bv-ev)*sg;
        for(let ib=1;ib<=nb;ib++){const b=ib/nb;if(b>.4&&h1(key+k*131+((a*9)|0)*17+((b*7)|0)*3)>.9)continue;let m=b>.95?.42:.62;if((Math.abs(a-.33)<.03||Math.abs(a-.66)<.03)&&b>.1)m=.5;if(b<.1)m=.36;put(bu+(EU-bu)*b,bv+(EV-bv)*b,m)}
        if(ia%3===0&&h1(key*7+k*19+ia)>.55){const L2=1.5+h1(k*3+ia)*3.5,dx=EU-bu,dy=EV-bv,dl=Math.hypot(dx,dy)||1;seg(EU,EV,EU+dx/dl*L2+Math.sin(t*2+ia)*.5,EV+dy/dl*L2,.55)}}}
    for(const p of P){seg(p.u,p.b,p.tu,p.tv,.24,.35);if(p.ext)seg(p.tu,p.tv,p.tu+(p.tu-p.u)*.12,p.tv+(p.tv-p.b)*.12,.3)}return P};
  const DP=fin(LV.dors,-1,u=>-th(u)-lump(u)+.6,11),VP=fin(LV.vent,1,u=>th(u)*.92-.6,53);
  // 胸びれ
  {const u0=98,v0=th(98)*.55,R2=LV.pec.map((r,i)=>{const a=r.th*(.62+.38*fp)+Math.sin(t*1.1+i*.5)*(.05+.05*fp);return[u0+Math.cos(a)*r.l,v0+Math.sin(a)*r.l]});
    for(let i=0;i<R2.length-1;i++){const[au,av]=R2[i],[bu,bv]=R2[i+1],n=Math.ceil(Math.hypot(bu-au,bv-av)*2*S)+2;
      for(let ia=0;ia<=n;ia++){const a=ia/n,eu=au+(bu-au)*a,ev=av+(bv-av)*a,sg=.2*Math.sin(Math.PI*a),EU=eu+(u0-eu)*sg,EV=ev+(v0-ev)*sg,L2=Math.hypot(EU-u0,EV-v0),nb=Math.ceil(L2*1.9*S);
        for(let ib=1;ib<=nb;ib++){const b=ib/nb;if(b>.55&&h1(900+i*71+((a*6)|0)*13+((b*8)|0))>.88)continue;put(u0+(EU-u0)*b,v0+(EV-v0)*b,Math.abs(a-.5)<.04?.46:b>.95?.4:.55)}}}
    R2.forEach(([u,v],i)=>{seg(u0,v0,u,v,.26,.3);if(i%3===1)seg(u,v,u+(u-u0)*.12,v+(v-v0)*.12,.32)})}
  // 胴体：筋・こぶ・まだら・傷・側線
  for(let u=J-20;u<=Ln;u+=st){let top,bot;if(u<92){const k=(u-J+20)/(92-J+20);top=8+5*k;bot=Math.min(7+7*k,-3+(u-J+20)*1.1)}else{const T=th(u);top=T+lump(u);bot=T*.92}
    for(let v=-top;v<=bot;v+=sv){let m=.2;if(v<-top+1)m=.13;else if(v>bot*.45)m=.27;
      if(u>92&&(u+Math.abs(v)*.7)%9<.8&&v>-top+1.4)m=.29;if(u<92&&v>bot-2)m=.25;
      if(u>92){const dl=(u*.8+v*1.1)%4.4,dr=(u*.8-v*1.1+400)%4.4;if((dl<.45||dr<.45)&&v>-top+1.6&&v<bot-.6)m=Math.max(m,.255);if(v>bot*.55&&(u%7)<.5)m=.3;if(v<-top*.35&&v>-top+2&&(u+v*.5)%11<.5)m=.28}
      if(h2(Math.round(u*2),Math.round(v*2))>.94)m=.28;if(Math.abs(v+th(u)*.2)<.25&&u>92&&(u%3)<2)m=.27;put(u,v,m)}}
  for(const sc of LV.scars)seg(sc.u,sc.v*th(sc.u),sc.u+Math.cos(sc.a)*sc.len,sc.v*th(sc.u)+Math.sin(sc.a)*sc.len*.3,.31);
  // えらぶた
  for(let g=0;g<3;g++){const gu=J+14+g*4.5;for(let v=-4;v<=9;v+=sv){const u=gu+Math.sin((v+4)/13*Math.PI)*1.6;put(u,v,.1);if(g===2)put(u+.6,v,.15)}}
  // 首のかぎ爪状のとげ
  for(let k=0;k<5;k++){const bu=J+4+k*5,bv=-(8+5*(bu-J+14)/(92-J+14))+.5,L2=6+k*1.6;let pu=bu,pv=bv;for(let s=.1;s<=1;s+=.1){const nu=bu+s*L2*.7+s*s*L2*.5,nv=bv-s*L2+s*s*L2*.55;seg(pu,pv,nu,nv,.16,.4);pu=nu;pv=nv}}
  // 尾：むち＋細いひれ
  for(let u=Ln;u<=Ln+TL;u+=st){put(u,0,.21);if(u<Ln+25)put(u,.4,.24);if(((u*2)|0)%12===0){const l=2.5*(1-(u-Ln)/TL)+.8;seg(u,0,u+l*.6,-l,.36);seg(u,0,u+l*.6,l,.36)}}
  // 上あご・歯（外側の長い牙と内側の小さな歯）
  for(let u=-6;u<=J-2;u+=st2){const c=uj(u),tk=1.2+2.6*clamp((u+6)/(J+6),0,1);for(let v=c-tk;v<=c+1.4;v+=sv2)put(u,v,v<c-tk+.8?.13:.22)}
  for(const q of LV.tU){const c=uj(q.u)+1.4,l=q.in?q.l*.5:q.l;for(let i=0;i<l;i+=.25)put(q.u+q.b*i*i*.15+(q.in?.6:0),c+i,q.in?.34:.28)}
  // のど
  for(let u=J-34;u<=J+2;u+=st2){const a=uj(u)+1.4,b=lj(u)-1.2,m=.2+Math.pow((J+2-u)/36,1.4)*.78;for(let v=a;v<=b;v+=sv2)put(u,v,m)}
  // 袋のように垂れる下あごの膜（しわと血管）
  const dep=u=>sag*Math.pow(Math.sin(Math.PI*clamp((J-u)/(J+10),0,1)),.7)*(1+.05*Math.sin(t*1.3+u*.2));
  for(let u=-10;u<=J;u+=st2){const c=lj(u)+1.3,D=dep(u);for(let v=0;v<=D;v+=sv2){let m=.6;if(((J-u)*.16+v*.05)%1<.08)m=.47;if(v>D-1.4)m=.32;else if(v>D-2.4)m=.45;put(u,c+v,m)}}
  for(const vn of LV.veins)for(let i=0;i<vn.length-1;i++){const[u0,f0]=vn[i],[u1,f1]=vn[i+1];seg(u0,lj(u0)+1.3+f0*dep(u0),u1,lj(u1)+1.3+f1*dep(u1),.42)}
  // 下あご・歯
  for(let u=-10;u<=J;u+=st2){const c=lj(u);for(let v=c-1.2;v<=c+1.4;v+=sv2)put(u,v,.19)}
  for(const q of LV.tL){if(q.u>J-4)continue;const c=lj(q.u)-1.2,l=(q.in?q.l*.5:q.l)*(.55+op*.45);for(let i=0;i<l;i+=.25)put(q.u-q.b*i*i*.15-(q.in?.6:0),c-i,q.in?.34:.28)}
  // あご先から垂れる長いひげ（先が光る）
  const bu0=-10,bv0=lj(-10)+1;let bpu=bu0,bpv=bv0;const BL=[];for(let i=1;i<=40;i++){const s=i/40,nu=bu0+Math.sin(t*.9+s*3)*s*5+s*6,nv=bv0+i*.9;seg(bpu,bpv,nu,nv,.24);bpu=nu;bpv=nv;if(i===40)BL.push(nu,nv)}
  // 頭骨：眉の骨・頬の骨板・えらぶたの縁（シルエットの内側に薄い筋として浮かぶ）
  {const eu=3,ev=uj(3)-.3;
   for(let a=0;a<6.28;a+=.3)put(eu+Math.cos(a)*2.6,ev+Math.sin(a)*2.1,.1);/* 眼窩 */
   seg(eu-4,ev-3.4,eu+1,ev-3.9,.3,.3);seg(eu+1,ev-3.9,eu+7,ev-2.4,.3,.3);seg(eu+7,ev-2.4,eu+12,ev-.4,.27);/* 眉の骨 */
   seg(eu-1,ev+3.2,eu+9,ev+3.8,.3);seg(eu+9,ev+3.8,eu+17,ev+3,.3);seg(eu+4,ev+3.5,eu+5,ev+8,.28);seg(eu+11,ev+3.7,eu+13,ev+9,.28);/* 頬の骨板 */
   seg(J+3,-9,J+8,-6,.3);seg(J+8,-6,J+9,1,.28);/* えらぶた */
   for(let i=0;i<6;i++)put(eu+6+i*2.4,ev-4.6+Math.sin(i)*.4,.31)}/* 皮膚のうろこ列 */
  // 影を反映
  if(B&&B.back){leviBack(B)}else if(B){const hr=B.hurt||0,fd=B.fade===undefined?1:B.fade,dm=B.dim||0;for(let q=0;q<W*H;q++){const f=LF[q];if(f<1){const i=q*4,a=(f<.35?1:Math.max(0,(1-f)*1.05))*fd*(1-dm*.3),c0=f<.16?[42,46,62]:f<.24?[64,70,90]:f<.33?[96,102,122]:[84,96,124],c=dm>0?[c0[0]*(1-dm*.55)+6*dm*.55,c0[1]*(1-dm*.55)+12*dm*.55,c0[2]*(1-dm*.55)+30*dm*.55]:c0;Ad[i]=Ad[i]*(1-a)+(c[0]+hr*120)*a;Ad[i+1]=Ad[i+1]*(1-a)+c[1]*a;Ad[i+2]=Ad[i+2]*(1-a)+c[2]*a}}}
  else for(let q=0;q<W*H;q++){const f=LF[q];if(f<1){const i=q*4;Ad[i]*=f;Ad[i+1]*=f;Ad[i+2]*=f*1.06}}
  // 発光：頭から尾へ波のように光る
  const gm=B?B.glow:1,wsp=B?B.wsp:1.1,wave=u=>gm*Math.pow(Math.max(0,Math.sin(t*wsp-u*.035)),12)*(B||Math.sin(t*.37)>-.4?1:.15);
  for(const p of LV.ph){const T=th(p.u),[x,y]=WP(p.u,p.row===0?-T*.2:p.row===1?T*.55:T*.8),g=(p.row===2?.12:.22)*gm+1.1*wave(p.u)*(p.row===2?.6:1),c=p.row?[120,200,255]:[150,240,255];eP(x,y,c,g*.8);eP(x+1,y,c,g*.3);if(p.row<2)eP(x,y+1,c,g*.3)}
  /* 背骨の光の点：頭から尾へ、光の塊が波と一緒に走る */
  for(let u=J+4;u<Ln+TL*.5;u+=2.6){const pl=gm*Math.pow(Math.max(0,Math.sin(t*(B?B.wsp:1.1)*1.3-u*.05)),10),[x,y]=WP(u,u<92?-.5:-th(u)*.12);eP(x,y,[150,235,255],.1*gm+.95*pl);if(pl>.5)eP(x,y+1,[150,235,255],pl*.35)}
  if(B&&B.dots)leviDots(B,th,WP,wave);
  for(const P of [DP,VP])for(const p of P){const ex=p.ext?1:.4,[x,y]=WP(p.tu+(p.tu-p.u)*.12,p.tv+(p.tv-p.b)*.12),g=(.3*gm+1.2*wave(p.u))*ex*(.55+.45*fp);eP(x,y,[170,255,240],g);eP(x+1,y,[170,255,240],g*.4);eP(x,y+1,[170,255,240],g*.4);if(g>1)L(x,y,16,[150,255,235],.12)}
  /* 縁の弱い光：暗い中でも頭と体の輪郭がうっすら読める */
  for(let u=-8;u<J;u+=1.6){const rg=gm*(.16+.1*Math.sin(t*1.2-u*.12));let[x,y]=WP(u,uj(u)-.3);eP(x,y,[120,200,235],rg);[x,y]=WP(u,lj(u)+.3);eP(x,y,[120,200,235],rg*.8)}
  for(let u=J-20;u<Ln;u+=2.2){const T=u<92?8+5*(u-J+20)/(92-J+20):th(u)+lump(u),rg=gm*(.07+.05*Math.sin(t*1.1-u*.05)),[x,y]=WP(u,-T);eP(x,y,[110,190,230],rg)}
  if(op>.3){for(let u=J-30;u<J+1;u+=2.2){const a=uj(u)+1.8,b=lj(u)-1.6,gu=gm*(.1+.5*op)*(.5+.5*Math.sin(t*1.8-u*.2));for(let v=a;v<b;v+=3.2){const[x,y]=WP(u,v);eP(x,y,[120,255,215],gu*.55)}}
    {const[x,y]=WP(J-14,(uj(J-14)+lj(J-14))/2);L(x,y,26+op*18,[110,240,210],.1+.16*op*gm)}}
  for(const j of LV.jaw){const[x,y]=WP(j.u,lj(j.u)+.3);eP(x,y,[190,255,200],gm*.18+gm*.35*Math.max(0,Math.sin(t*2.3+j.p)))}
  {const[x,y]=WP(3,uj(3)-.3),tg=host||soul,ex=clamp((tg.x-cx-x)*.02,-1,1),ey=clamp((tg.y-cy-y)*.02,-1,1),hur=B?(B.hurt||0):0,ic=B&&B.eyeCol?B.eyeCol:hur>.05?[255,90,60]:[190,235,255],ek=B&&B.eyeK!==undefined?B.eyeK:1,pu=.8+.2*Math.sin(t*2);
    for(let a=0;a<6.28;a+=.45)eP(x+Math.cos(a)*2.2*S/2,y+Math.sin(a)*1.8*S/2,ic,.35*pu*ek);/* 虹彩の輪 */
    eP(x,y,ic,.5*ek);eP(x+1,y,ic,.5*ek);eP(x,y+1,ic,.4*ek);eP(x-1,y,ic,.35*ek);eP(x,y-1,ic,.35*ek);
    eP(x+Math.round(ex),y+Math.round(ey),[20,24,34],-.0);aP(x+Math.round(ex),y+Math.round(ey),[8,10,14]);aP(x+Math.round(ex),y+Math.round(ey)+1,[8,10,14]);/* 瞳：宿主を追う縦長の黒い瞳 */
    eP(x-1,y-1,[255,255,255],1.1*ek);L(x,y,22,ic,(.22+.1*pu+hur*.4)*ek);if(B&&B.eyeBig&&ek>0)L(x,y,B.eyeBig,ic,.34*ek)}
  {const[x,y]=WP(BL[0],BL[1]),g=.55+.45*Math.sin(t*2.6);eP(x,y,[200,255,230],g);eP(x+1,y,[160,240,220],g*.5);eP(x,y+1,[160,240,220],g*.5);L(x,y,18,[150,255,220],.25*g)}
  {const[x,y]=WP(Ln+TL,0),g=.5+.5*Math.pow(Math.max(0,Math.sin(t*1.7)),3),c=[255,110,210];for(const[a,b,k]of[[0,0,1],[1,0,.6],[0,-1,.5],[0,1,.5],[-1,0,.4],[1,1,.3],[1,-1,.3]])eP(x+a,y+b,c,g*k);
    for(let k=0;k<3;k++)for(let i=1;i<=5;i++){const[tx,ty]=WP(Ln+TL+i*.6,(k-1)*i*.5+Math.sin(t*2+k+i)*.4);eP(tx,ty,c,g*.3*(1-i/6))}L(x,y,30,[255,90,200],.32*g)}
  {const[x,y]=WP(Ln*.45,0);if(!B||B.amb)L(x,y,B?B.amb:300,[50,100,160],B&&B.ambI?B.ambI:.13);if(B&&B.lure){const[lx2,ly2]=WP(BL[0],BL[1]);L(lx2,ly2,40,[220,50,40],B.lure)}if(window.__lv)L(hx-ox-120,hy,700,[150,200,240],1)}}
function line(x0,y0,x1,y1,fn){const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));for(let i=0;i<=n;i++){const s=i/n;fn(x0+(x1-x0)*s,y0+(y1-y0)*s,s)}}
const vis=(x,y,m)=>x>cx-m&&x<cx+W+m&&y>cy-m&&y<cy+H+m;
function blit(ctx,img,sx,sy){let dx=0,dy=0,w=W,h=H;if(sx<0){dx=-sx;w+=sx;sx=0}if(sy<0){dy=-sy;h+=sy;sy=0}if(sy+h>img.height)h=img.height-sy;if(sx+w>img.width)w=img.width-sx;if(w>0&&h>0)ctx.drawImage(img,sx,sy,w,h,dx,dy,w,h)}

const DG=new Array(56*36);
function diverPt(lx,ly){const c=Math.cos(CORPSE.ang),sn=Math.sin(CORPSE.ang);return[CORPSE.x+lx*c-ly*sn,CORPSE.y+lx*sn+ly*c]}
function drawCorpse(){DG.fill(null);const S=(x,y,c)=>{x=Math.round(x)+28;y=Math.round(y)+18;if(x>=0&&y>=0&&x<56&&y<36)DG[y*56+x]=c};
  const SU=[30,34,48],SUH=[62,70,92],SUD=[16,18,26],ST=[214,96,40],TK=[214,184,66],TKH=[246,226,128],TKD=[140,116,40],VA=[160,162,172],HO=[66,70,80],MK=[130,200,225],MF=[14,14,18],FN=[40,124,176],FND=[24,78,120],BE=[96,98,108];
  const sw=Math.sin(t*.9),sw2=Math.sin(t*.7+1),hang=1-Math.min(1,Math.abs(CORPSE.ang)/.85)*.5;
  // 奥の脚・腕（暗め）
  for(let i=0;i<=8;i++){const s=i/8;S(-8-s*5,1+s*3*hang,SUD);S(-8-s*5,2+s*3*hang,SUD)}
  for(let i=0;i<=6;i++){const s=i/6;S(-13-s*5+sw2*.4*s,4*hang+1+s*3*hang,SUD);S(-13-s*5+sw2*.4*s,4*hang+2+s*3*hang,SUD)}
  for(let i=0;i<8;i++){const s=i/8;S(-18-s*7+sw2*s,4*hang+4+s*4*hang+sw2*s,FND);S(-18-s*7+sw2*s,4*hang+5+s*4*hang+sw2*s,FND)}
  for(let i=0;i<10;i++)S(2+Math.sin(t*.8+1.3+i*.25)*i*.15,2+i*hang,SUD);
  // 胴体
  for(let x=-9;x<=6;x++)for(let y=-3;y<=2;y++)S(x,y,y===-3?SUH:y===2?SUD:SU);
  S(-6,-3,BE);for(let y=-2;y<=2;y++)S(-6,y,BE);S(-2,-2,SUD);S(3,-2,SUD);
  // ボンベ
  for(let x=-10;x<=5;x++){S(x,-6,x===-10?TK:TKH);S(x,-5,TK);S(x,-4,TKD)}S(-11,-5,TKD);S(6,-5,VA);S(7,-5,VA);S(7,-6,VA);
  for(let s=0;s<=1;s+=.1){S((1-s)*(1-s)*7+2*s*(1-s)*12+s*s*12,(1-s)*(1-s)*-6+2*s*(1-s)*-6+s*s*2,HO)}
  // 頭（フード・マスク）
  for(let y=-3;y<=2;y++)for(let x=-3;x<=3;x++)if(x*x+y*y<=8)S(10+x,-.5+y,y<-1?SUH:SU);
  S(12,0,MK);S(12,1,MK);S(11,1,MK);S(13,0,MF);S(13,1,MF);S(13,-1,MF);S(9,-1,MF);S(8,-1,MF);S(12,2,MF);
  // 手前の脚・フィン
  for(let i=0;i<=8;i++){const s=i/8;S(-8-s*5,0+s*3*hang,SU);S(-8-s*5,1+s*3*hang,i===4?ST:SU)}
  for(let i=0;i<=6;i++){const s=i/6;S(-13-s*5+sw2*.3*s,3*hang+s*3*hang,SU);S(-13-s*5+sw2*.3*s,3*hang+1+s*3*hang,SUD)}
  for(let i=0;i<9;i++){const s=i/9;S(-18-s*8+sw*s,3*hang+3+s*4*hang+sw*s,FN);S(-18-s*8+sw*s,3*hang+4+s*4*hang+sw*s,i>5?FN:FND)}
  // 手前の腕
  for(let i=0;i<11;i++){const ax=5+Math.sin(t*.8+i*.25)*i*.17;S(ax,2+i*hang,i<3?ST:i<9?SU:SUD);S(ax+1,2+i*hang,i<9?SUD:SUD)}
  const c=Math.cos(CORPSE.ang),sn=Math.sin(CORPSE.ang);
  for(let dy=-22;dy<=22;dy++)for(let dx=-30;dx<=30;dx++){const lx=Math.round(dx*c+dy*sn)+28,ly=Math.round(-dx*sn+dy*c)+18;if(lx<0||ly<0||lx>=56||ly>=36)continue;const col=DG[ly*56+lx];if(col)aP(CORPSE.x+dx,CORPSE.y+dy,col)}}
function drawFish(f,kind){if(typeof FISH2!=='undefined'&&FISH2[kind])return FISH2[kind](f);const d=f.vx>=0?1:-1,x=Math.round(f.x),y=Math.round(f.y);
  if(kind==='s2')kind='s';const gd=kind==='g',B=gd?[210,170,90]:kind==='s'?[196,206,214]:[58,64,78],T=gd?[150,110,60]:kind==='s'?[120,136,150]:[40,44,56],Be=gd?[240,214,150]:kind==='s'?[232,236,240]:[84,90,104];
  if(gd){eP(x,y,[255,200,110],.3+.25*Math.sin(t*2+f.bl));eP(x-d,y,[255,180,90],.15)}
  for(let i=-2;i<=2;i++){aP(x+i*d,y,B)}for(let i=-1;i<=1;i++){aP(x+i*d,y-1,T);aP(x+i*d,y+1,Be)}aP(x-3*d,y-1,T);aP(x-3*d,y+1,T);
  if(kind==='l'){const bl=.45+.55*Math.max(0,Math.sin(t*3+f.bl));eP(x-d,y+1,[90,200,255],bl);eP(x+d,y+1,[90,200,255],bl*.8);eP(x+2*d,y,[160,230,255],.35);if(f.fl>.05){for(let i=-2;i<=2;i++)eP(x+i*d,y,[150,230,255],f.fl);L(x,y,30,[120,220,255],.6*f.fl)}}else aP(x+2*d,y,[40,44,50])}

function render(){
  regionTick();
  cx=Math.round(camX+(R()-.5)*shake);cy=Math.round(camY+(R()-.5)*shake+(vshake>0?Math.sin(t*34)*vshake:0));if(AA.length!==W*H)AA=new Uint8Array(W*H);else if(cy<30)AA.fill(0);
  lights.length=0;Eb.fill(0);
  // 1) 色（アルベド）
  ax.globalCompositeOperation='source-over';
  {const rw=`rgb(${regW.map(v=>v|0)})`;for(let y=0;y<H;y+=2){const wy=cy+y;if(wy>=2610){ax.fillStyle=rw}else if(wy>=2370){const u=(wy-2370)/240,e=u*u*(3-2*u),w=waterCol(wy);ax.fillStyle=`rgb(${[0,1,2].map(i=>(w[i]*(1-e)+regW[i]*e)|0)})`}else{const k=clamp(wy+AOFF,0,WATS.length-1);ax.fillStyle=WATS[k]}ax.fillRect(0,y,W,2)}}
  for(let li=0;li<3;li++){startFishDraw(ax,li);drawLayer(ax,li);if(li===0)gardenBack(ax);if(li===2)gardenFront(ax)}
  terrain(ax);drawDeco(ax);if(cx<740&&cy+H>3540&&cy<4780)terrain(ax);/* 神殿：壁画などの絵が、通れない壁の上にかぶらないように、壁をもう一度手前に描く */
  Ad=ax.getImageData(0,0,W,H).data;
  if(SM.length!==W*H)SM=new Uint8Array(W*H);SMf=SMf%250+1;
  // 遠くを泳ぐ巨大な影
  {const fx=((t*5)%(WW+420))-210,fy=1260*PF+80-camY*PF+cy,ox=Math.round(camX*PF+(WW-W)*.225)-cx;
    if(fy>cy-60&&fy<cy+H+60){for(let u=-62;u<=62;u++){const hh=(u>-48?13*Math.sqrt(Math.max(0,1-(u/62)**2)):5+(-48-u)*.9)*(u>40?1:.95),wv=Math.sin(u*.05-t*1.2)*3;for(let v=-hh;v<=hh*.8;v++)aMul(fx+u-ox,fy+v+wv,.52)}
      eP(fx+52-ox,fy-3+Math.sin(52*.05-t*1.2)*3,[255,210,140],Math.sin(t*.3)>-.9?.55:.05)}}
  gardenBackLife();
  if(levi)drawLevi();
  bossDraw();
  for(const p of snow)if(p.y>40){const c=p.z>.6?[170,180,195]:[120,130,150];aP(p.x,p.y,c)}
  if(vis(CORPSE.x,CORPSE.y,40)&&state!=='title')drawCorpse();
  for(const b of bubbles){if(!vis(b.x,b.y,4))continue;const x=b.x,y=b.y,gl=0;
    if(b.r<1)aP(x,y,[176,212,232]);
    else if(b.r<1.8){aP(x,y,[238,248,255]);aP(x+1,y,[140,186,214]);aP(x,y+1,[140,186,214]);aP(x+1,y+1,[110,160,196]);eP(x,y,[200,235,255],gl)}
    else{for(const[a,c]of[[-1,0],[1,0],[0,-1],[0,1]])aP(x+a,y+c,[132,180,212]);aP(x-1,y-1,[150,196,224]);aP(x+1,y+1,[100,150,190]);aP(x-1,y,[244,250,255]);eP(x-1,y,[210,240,255],gl*1.4)}}
  for(const k of kelps)if(vis(k.x,k.y,60))for(let i=0;i<k.len;i++){const s=i/k.len,x=k.x+Math.sin(t*.8+i*.12+k.ph)*s*s*7,y=k.y-i;aP(x,y,k.c);if(i<k.len*.6)aP(x+1,y,k.c.map(v=>v*.7));if(i%4===2)aP(x+(i%8<4?2:-1),y,k.c.map(v=>v*1.2))}
  reefDraw();ambDraw();
  for(const s of schools)for(const f of s.f)if(vis(f.x,f.y,8))drawFish(f,s.kind);
  // 2) 発光体と光
  for(const m of moss)if(vis(m[0],m[1],2)){const tw=Math.pow(Math.max(0,Math.sin(t*.7+m[2])),5);eP(m[0],m[1],m[3],.22+.78*tw)}
  for(const v of veins){const p0=v.pts[0];if(!vis(p0[0],p0[1],30))continue;v.pts.forEach((p,i)=>eP(p[0],p[1],v.c,.25+.75*Math.pow(Math.max(0,Math.sin(t*1.1+v.ph-i*.35)),4)));L(p0[0],p0[1],22,v.c,.18)}
  for(const b of boneGlow)if(vis(b[0],b[1],4)){const g=.3+.7*Math.pow(Math.max(0,Math.sin(t*.9+b[2])),3);eP(b[0],b[1],PAL.rd,g);if(g>.85)L(b[0],b[1],10,PAL.rd,.12)}
  if(vis(60,2440,80))L(60,2445,70,[255,150,120],.22);
  for(const k of bulbs){if(!vis(k.x,k.y,60))continue;let px=k.x,py=k.y;for(let i=0;i<k.len;i++){const s=i/k.len,x=k.x+Math.sin(t*.7+i*.1+k.ph)*s*s*6,y=k.y-1-i;aP(x,y,[38,56,66]);
      if(i%5===3){const sd=(i/5|0)%2?1:-1,w=.3+.7*Math.pow(Math.max(0,Math.sin(t*1.6-i*.33+k.ph)),3);eP(x+sd,y,k.c,w);eP(x+sd*2,y,k.c,w*.75);eP(x+sd*1.5,y-1,k.c,w*.5);eP(x+sd*1.5,y+1,k.c,w*.35)}
      if(i===k.len-1){eP(x,y-1,k.c,.9);eP(x,y-2,[255,255,255],.5)}}
    L(k.x+Math.sin(t*.7+k.ph)*3,k.y-k.len*.6,k.len*.8+14,k.c,.3)}
  for(const f of ferns){if(!vis(f.x,f.y,30))continue;const u=f.g;let x=f.x,y=f.y-1,an=-Math.PI/2+Math.sin(t*.6+f.ph)*.08;
    for(let i=0;i<f.L;i++){const s=i/f.L;an+=(1-u)*Math.max(0,s-.45)*.55+Math.sin(t*.8+f.ph+i*.2)*.01*u;x+=Math.cos(an);y+=Math.sin(an);
      const e=f.g*clamp(f.g*1.7-s*.7,0,1);aP(x,y,[40,54,50]);if(e>.01)eP(x,y,f.c,e*.5);
      if(i%2===0&&s>.15&&s<.97){const ll=(1.3+(1-s)*3)*(.25+.75*u),px=-Math.sin(an),py=Math.cos(an);
        for(const sd of[-1,1])for(let j=1;j<=ll;j++){const qx=x+px*sd*j+Math.cos(an)*j*.35,qy=y+py*sd*j+Math.sin(an)*j*.35;aP(qx,qy,[34,62,54]);if(e>.01)eP(qx,qy,f.c,e*(.3+.45*j/ll))}}}
    if(f.g>.01){eP(x,y,[255,255,255],f.g*.7);L(f.x,f.y-f.L*.6,16+f.L*1.4,f.c,.38*f.g)}}
  for(const a of anems){if(!vis(a.x,a.y,20))continue;aP(a.x-1,a.y-1,[110,64,92]);aP(a.x,a.y-1,[128,74,104]);aP(a.x+1,a.y-1,[110,64,92]);
    for(const tn of a.t){const sw=Math.sin(t*1.3+a.ph+tn.a)*.3;for(let i=1;i<=tn.l;i++){const s=i/tn.l,an=tn.a+sw*s;eP(a.x+Math.cos(an)*i*.9,a.y-1+Math.sin(an)*i,a.c,.12+.85*s*s)}}
    L(a.x,a.y-5,18,a.c,.2)}
  for(const m of mushs){if(!vis(m.x,m.y,20))continue;const g=.55+.45*Math.sin(t*.6+m.ph);eSpr(m.px,m.x,m.y-1,g);L(m.x,m.y-4,m.r*4+12,m.c,.24*g)}
  for(const c of crys){if(!vis(c.x,c.y,28))continue;const g=.55+.45*Math.sin(t*.5+c.ph);eSpr(c.px,c.x,c.y,g);L(c.x+Math.cos(c.a)*6,c.y+Math.sin(c.a)*6,36,c.col,.42*g)}
  // 謎の木
  if(vis(TX,TY-60,120)){let sx=0,sy=0,n=0;const tg=.7+.3*Math.sin(t*.4);
    for(const nd of tree){const a=nd.ang+Math.sin(t*.5+nd.ph)*.035*nd.dep,bx=nd.par?nd.par.x:TX,by=nd.par?nd.par.y:TY;nd.x=bx+Math.cos(a)*nd.len;nd.y=by+Math.sin(a)*nd.len;
      const w=Math.max(1,4.5-nd.dep*.8),d=nd.dep;
      line(bx,by,nd.x,nd.y,(x,y,s)=>{for(let o=-(w-1)/2;o<=(w-1)/2;o+=1)aP(x+o*Math.cos(a+1.57),y+o*Math.sin(a+1.57),o>0?[30,26,44]:[48,42,64]);
        if(d<5)eP(x,y,[120,230,255],.1+.6*Math.pow(Math.max(0,Math.sin(t*1.2-(d+s)*1.1)),4))});
      if(nd.tip){sx+=nd.x;sy+=nd.y;n++;if(nd.orb){const ox=nd.x+Math.sin(t*.7+nd.ph)*1.2,oy=nd.y+nd.th;line(nd.x,nd.y,ox,oy,(x,y)=>eP(x,y,nd.oc,.12));const g=.55+.45*Math.sin(t*1.1+nd.ph);eP(ox,oy,nd.oc,g);eP(ox,oy+1,nd.oc,g*.8);eP(ox+1,oy,nd.oc,g*.4);eP(ox-1,oy+1,nd.oc,g*.3);if(nd.ph<.6)L(ox,oy,16,nd.oc,.2*g)}}}
    if(n){L(sx/n,sy/n+14,160,[150,230,255],.6*tg);L(sx/n,sy/n,70,[210,250,255],.3*tg)}L(TX,TY-6,50,[120,230,255],.4*tg)}
  for(const s of spores)if(s.l>0)eP(s.x,s.y,[200,250,255],Math.sin(s.l*Math.PI)*.7);
  // 海溝の底の赤い光
  if(cy+H>2450){const hb=Math.pow(Math.max(0,Math.sin(t*1.3)),8)+Math.pow(Math.max(0,Math.sin(t*1.3-.5)),8)*.6;L(150,WH+20,170,[255,90,130],.3+.3*hb);for(let k=0;k<16;k++){const ey=WH-((t*5+k*41)%280),ex=150+Math.sin(k*12.9+t*.3+ey*.03)*12;eP(ex,ey,[255,110,90],.25+.35*Math.sin(k+t))}}
  // クラゲ
  for(const j of jellies){if(!vis(j.x,j.y,j.tent[0].length*1.6+20))continue;const rx=j.s*(1-.18*j.c),ry=j.s*.78*(1+.12*j.c),g=j.g,big=j.s>12;
    const ja=j.ang||0,cj=Math.cos(ja),sj=Math.sin(ja),RR=Math.ceil(Math.max(rx,ry))+1;/* 傘は進む向きに少しかたむく */
    for(let Y=-RR;Y<=RR;Y++)for(let X=-RR;X<=RR;X++){const dx=X*cj+Y*sj,dy=-X*sj+Y*cj;if(dy>.5)continue;const e=(dx/rx)**2+(dy/ry)**2;if(e>1)continue;let a=(e>.7||dy>-.5)?.85:.13+.12*(1-e);if(dy<-ry*.55&&dx<0&&dx>-rx*.6)a+=.18;
      if(big&&e<.7&&Math.abs(Math.sin(Math.atan2(dy,dx)*4))<.15)a+=.25;eP(j.x+X,j.y+Y,j.col,a*g)}
    for(const[gx,gy]of[[-.35,-.45],[.35,-.45],[-.13,-.3],[.13,-.3]]){const ux=gx*rx,uy=gy*ry;eP(j.x+ux*cj-uy*sj,j.y+ux*sj+uy*cj,[255,255,255],.55*g)}
    j.tent.forEach((tn,k)=>{const oral=Math.abs(k-(j.nt-1)/2)<1;for(let i=1;i<tn.length;i++){const s=i/tn.length,a=(oral?.7:.5)*(1-s)+.06;eP(tn[i].x,tn[i].y,j.col,a*g);if(oral&&i<tn.length*.6)eP(tn[i].x+Math.sin(t*2+i)*1.2,tn[i].y,j.col,a*.6*g)}});
    L(j.x+ry*.5*sj,j.y-ry*.5*cj,j.s*4.5+14,j.col,.38*g);if(big)L(j.x,j.y+20,60,j.col,.2*g)}
  for(const c of combs){if(!vis(c.x,c.y,20))continue;for(let dy=-Math.ceil(c.ry);dy<=Math.ceil(c.ry);dy++){const wd=c.rx*Math.sqrt(Math.max(0,1-(dy/c.ry)**2));
      for(let dx=-Math.round(wd);dx<=Math.round(wd);dx++)eP(c.x+dx,c.y+dy,[170,220,255],.08);
      [-.75,-.25,.25,.75].forEach((q,k)=>{const col=hsl(t*220-dy*28+k*70,1,.6),b=.2+.8*Math.pow(Math.max(0,Math.sin(t*7-dy*.9+k)),2);eP(c.x+q*wd,c.y+dy,col,b)})}
    L(c.x,c.y,24,hsl(t*220,1,.65),.22)}
  for(const s of siphs){if(!vis(s.n[0].x,s.n[0].y,100))continue;s.n.forEach((p,i)=>{const a=.18+.8*Math.pow(Math.max(0,Math.sin(t*2.5-i*.35)),6),c=i%2?PAL.bl:PAL.vi;eP(p.x,p.y,c,a);if(i%3===0)eP(p.x,p.y+1,c,a*.5);if(i%4===0)line(p.x,p.y+1,p.x+Math.sin(t+i)*.8,p.y+4,(x,y)=>eP(x,y,c,.15));if(i%12===0)L(p.x,p.y,20,c,.16+.2*a)})}
  for(const a of anglers)if(vis(a.x,a.y,60))drawAngler(a,'enemy');
  beastDraw();
  for(const c of downs)if(vis(c.x,c.y,90))drawCreature(c,'down');
  for(const c of frails)if(vis(c.x,c.y,120)){const _ok=olNear(c.x,c.y,c.ok&&!c.isWhale?130:0);if(_ok>0)olBegin();try{drawCreature(c,'frail')}finally{if(_ok>0)olEnd([255,84,62],(1.5+.5*Math.sin(t*3+c.ph))*_ok)}if(c.ok){const pk=Math.pow(Math.max(0,Math.sin(t*1.3+c.ph)),3);{const pg=c.ping||0;L(c.x,c.y,58+c.glow*26+pk*16+pg*40,[235,48,38],.42+.34*pk+.3*(c.glow-.5)+pg*.7);L(c.x,c.y,24+pg*10,[255,70,52],.7+.4*pk+pg*.9)}}}
  if(weak.on&&vis(weak.x,weak.y,60)){const _wk=olNear(weak.x,weak.y,130);if(_wk>0)olBegin();try{drawAngler(weak,'weak')}finally{if(_wk>0)olEnd([255,84,62],(1.5+.5*Math.sin(t*3))*_wk)}if(state==='cut'){const k=Math.min(1,cutT/4);L(weak.x,weak.y,60+80*k,[220,50,40],.15+.35*k)}}
  try{drawHeldObj()}catch(e){}
  if(host&&vis(host.x,host.y,host.kind==='whale'?170:60)&&!(inv>0&&Math.sin(t*30)>0)){drawCreature(host,'player');if(state==='ending'&&EN.carry)drawCorpse();eP(host.x+(host.dir||1)*-2,host.y,SOULC,.12+.08*Math.sin(t*4));L(host.x,host.y,34,SOULC,.28)}
  const pg=state==='cut'?clamp((cutT-4.8)/3.5,.12,1):1;for(const p of pull){const a=Math.min(1,p.l*2)*.3*pg*(.6+.4*Math.sin(t*3+p.ph));eP(p.x,p.y,[255,80,66],a)}
  if(rp&&!rp.done&&host){const fr=clamp((performance.now()-rp.t-150)/550,0,1);for(let a=0;a<fr*6.283;a+=.22)eP(host.x+Math.cos(a-1.57)*16,host.y+Math.sin(a-1.57)*16,[180,230,255],.7)}
  if(pushTgt&&host){const fr=clamp(pushT/.45,0,1),r=(FR[pushTgt.kind||'angler']||8)+6;for(let a=0;a<fr*6.283;a+=.25)eP(pushTgt.x+Math.cos(a-1.57)*r,pushTgt.y+Math.sin(a-1.57)*r,[255,90,70],.7)}
  for(const b of burst)eP(b.x,b.y,b.c||mix(SOULC,[255,255,255],b.l>1?1:b.l),Math.min(1,b.l));
  if(burst.length)L(burst[0].x,burst[0].y,40,SOULC,.2);
  for(const d of dust)aP(d.x,d.y,[128,128,140]);
  realmDraw();morayDraw();passDraw();emberDrawAll();pulseDraw();try{yetiSceneryDraw()}catch(e){}try{lkelpDraw()}catch(e){}
  for(const p of plank)if(p.y>500){const tw=p.f>.05?p.f:(Math.sin(t*.9+p.ph)>.985?.4:0);if(tw>0)eP(p.x,p.y,[90,205,255],tw)}
  // 魂
  {const lk=soulLook();for(const p of trail)eP(p.x,p.y,p.tx?[200,240,255]:mix(lk.c,[0,0,0],.2),p.l*(p.tx?.8:.5)*lk.a)}
  if(soul.form>0&&!host){const lk=soulLook(),f=soul.form*lk.a,x=soul.x,y=soul.y,pl=.85+.15*Math.sin(t*5),c=lk.c,c2=mix(c,[255,255,255],.45),c3=mix(c,[0,0,0],.15);
    eP(x,y,mix(c,[255,255,255],.75),1.2*f);[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>eP(x+a,y+b,c2,.8*f*pl));[[1,1],[-1,1],[1,-1],[-1,-1],[0,-2]].forEach(([a,b])=>eP(x+a,y+b,c3,.35*f*pl));
    for(let k=0;k<6;k++){const an=t*1.6+k*1.047;eP(x+Math.cos(an)*3.4*lk.r,y+Math.sin(an)*3.4*lk.r,c,.18*f)}
    {const sg=(typeof DEF!=='undefined'&&DEF.on&&DEF.s===3)?.4:1;L(x,y,58*lk.r*sg,mix(c,[255,255,255],.2),.7*f*pl*(sg<1?.6:1));L(x,y,18*sg,c2,.45*f)}}
  if(dawn>0&&cy<300){L(cx+W*.85,-30,300,[255,190,140],.6*dawn);L(cx+W*.6,40,200,[255,210,170],.25*dawn)}
  // 3) 光の層
  lx.globalCompositeOperation='source-over';lx.globalAlpha=1;
  {const ra=`rgb(${regA.map(v=>Math.min(255,v*127.5|0))})`;for(let y=0;y<H;y+=2){const wy=cy+y;if(wy>=2610)lx.fillStyle=ra;else if(wy>=2370){const u=(wy-2370)/240,e=u*u*(3-2*u),w=amb(wy);lx.fillStyle=`rgb(${[0,1,2].map(i=>Math.min(255,(w[i]*(1-e)+regA[i]*e)*127.5|0))})`}else{const k=clamp(wy+AOFF,0,AMBS.length-1);lx.fillStyle=AMBS[k]}lx.fillRect(0,y,W,2)}}
  lx.globalCompositeOperation='lighter';
  if(cy<600)for(let i=0;i<15;i++){const bx=(i*83.7)%(WW+200)-100+Math.sin(t*.11+i*2.3)*22+Math.sin(t*.37+i)*4,w=1.5+((i*7)%5)*1.6,len=220+((i*13)%7)*48,sk=.26+((i*5)%4)*.035+Math.sin(t*.05+i)*.02;
    const fl=Math.max(0,Math.sin(t*(.5+(i%3)*.23)+i*1.9)*.6+Math.sin(t*1.7+i*3.1)*.4),sx=surf(bx);
    for(let ps=0;ps<3;ps++){const ww=w*(1+ps*1.1),al=(.03+.075*fl)*[1,.5,.25][ps];if(al<.005)continue;
      const g=lx.createLinearGradient(0,sx-cy,0,len-cy);g.addColorStop(0,`rgba(210,240,255,${al*.4})`);g.addColorStop(.08,`rgba(200,236,255,${al})`);g.addColorStop(.45,`rgba(150,210,255,${al*.45})`);g.addColorStop(1,'rgba(120,190,255,0)');
      lx.fillStyle=g;lx.beginPath();lx.moveTo(bx-ww/2-cx,sx-cy);lx.lineTo(bx+ww/2-cx,sx-cy);lx.lineTo(bx+ww/2+ww*.6+len*sk-cx,len-cy);lx.lineTo(bx-ww/2-ww*.6+len*sk-cx,len-cy);lx.fill()}}
  for(let k=0;k<lights.length;k+=5){const r=lights[k+2];lx.globalAlpha=Math.min(1,lights[k+4]);lx.drawImage(lsp(lights[k+3]),lights[k]-cx-r,lights[k+1]-cy-r,r*2,r*2)}
  lx.globalAlpha=1;
  const Ld=lx.getImageData(0,0,W,H).data,o=oImg.data,LK=2.7/255,fr=flash*flc[0]*.7,fg=flash*flc[1]*.7,fb=flash*flc[2]*.7;
  for(const bb of bubbles){const x=Math.round(bb.x-cx),y=Math.round(bb.y-cy);if(x<1||y<1||x>=W-1||y>=H-1)continue;const i=(y*W+x)*4,l=(Ld[i]+Ld[i+1]*1.2+Ld[i+2])*LK/3.2,dp=bb.y>500?.15:0,a=Math.min(1.2,l*1.7+dp),k=(y*W+x-(bb.r>=1.8?1:0))*3;
    const c=[Ld[i]*.5+120,Ld[i+1]*.5+130,Ld[i+2]*.5+140];Eb[k]+=c[0]*a;Eb[k+1]+=c[1]*a;Eb[k+2]+=c[2]*a;
    if(bb.r>=1.8)for(const q of[1-W,1+W,2]){const kk=k+q*3;Eb[kk]+=c[0]*a*.3;Eb[kk+1]+=c[1]*a*.3;Eb[kk+2]+=c[2]*a*.3}}
  if(SAR.length!==W)SAR=new Float32Array(W);const sA=SAR;for(let x=0;x<W;x++)sA[x]=surf(cx+x);const win=cx+W/2;
  // 4) 合成：色 × 段階化した光 ＋ 発光
  if(CCX.length!==W)CCX=new Float32Array(W);for(let x=0;x<W;x++)CCX[x]=FS((cx+x)*.29-t*.7)*2.2;
  for(let y=0;y<H;y++){const wy=cy+y,by=(y&3)*4,row=y*W,topRow=wy<9;
    const sh=wy<420?Math.round(Math.sin(wy*.21+t*2.2)*Math.min(1,(420-wy)/220)*.8):0,cs=wy<360?(360-wy)/360:0,inW=wy>=0&&wy<WH;
    const smY=cs>0?FS(wy*.03+t*.4)*2:0,ccY=cs>0?FS(wy*.33+t*.9)*2.2:0,ccY2=wy*.38-t*1.3;
    for(let x=0;x<W;x++){const j=(row+x)*4,k=(row+x)*3,wx=cx+x,b=BAY[by+(x&3)];let r,g,bb;
      if(topRow){const h=sA[x],d=h-wy;
        if(d>-1.2&&AA[row+x]){/* 水面の上に出た体：空の光を受けて明るく */const f=Math.min(1,.55+Math.max(0,d)*.04);o[j]=Math.min(255,Ad[j]*(1.15+.2*f)+34+Eb[k]+fr);o[j+1]=Math.min(255,Ad[j+1]*(1.15+.2*f)+42+Eb[k+1]+fg);o[j+2]=Math.min(255,Ad[j+2]*(1.15+.2*f)+56+Eb[k+2]+fb);o[j+3]=255;continue}
        if(d>.5){// 海面の裏側：真上は空が明るく、斜めは水中を映して暗い（スネルの窓）
          const sl=(sA[Math.min(W-1,x+1)]-sA[Math.max(0,x-1)]),ww=clamp(1-Math.abs(wx-win+sl*14)/(W*.42),0,1);
          const st=Math.sin(wx*.09+Math.sin(d*.35+t*.8)*2.2-t*.6+sl*2)*.5+.5,q=Math.floor((ww*.75+st*.3*ww+sl*.15)*5+b)/5;
          const e=Math.max(0,1-d/30);r=(40+170*q)*(.75+.25*e)+dawn*(70+60*q);g=(96+150*q)*(.75+.25*e)+dawn*(10+30*q);bb=(140+115*q)*(.8+.2*e)-dawn*30;
          o[j]=r+Eb[k]+fr;o[j+1]=g+Eb[k+1]+fg;o[j+2]=bb+Eb[k+2]+fb;o[j+3]=255;continue}
        if(d>-1.2){const q=(d>-.2||b>.5)?1:.7;o[j]=228*q+Eb[k]+fr;o[j+1]=246*q+Eb[k+1]+fg;o[j+2]=255*q+Eb[k+2]+fb;o[j+3]=255;continue}}
      let sx=x+sh;if(sx<0)sx=0;else if(sx>=W)sx=W-1;const i=(row+sx)*4,v=vig[row+x];
      let lr=Ld[i]*LK,lg=Ld[i+1]*LK,lb=Ld[i+2]*LK;
      if(cs>0){const sd=wy-sA[x];if(sd<10){const a=(10-sd)*.05;lr+=a*.6;lg+=a*.9;lb+=a}
        const sm=1+.09*FS(wx*.05+t*.6+smY)*cs;lr*=sm;lg*=sm;lb*=sm;
        if(inW&&wx>=0&&wx<WW&&M[wy*WW+wx]){const c=Math.max(0,FS(wx*.42+t*1.6+ccY)+FS(ccY2+CCX[x])-1.2)*cs*1.6;lr+=c*.75;lg+=c*.95;lb+=c}}
      lr=Math.floor(lr*v*6+b)/6;lg=Math.floor(lg*v*6+b)/6;lb=Math.floor(lb*v*6+b)/6;
      o[j]=Ad[i]*lr+Eb[k]+fr;o[j+1]=Ad[i+1]*lg+Eb[k+1]+fg;o[j+2]=Ad[i+2]*lb+Eb[k+2]+fb;o[j+3]=255}}
  lakeFX(o);heatFX(o);
  octx.putImageData(oImg,0,0);
  if(cy+H>2480)drawLayer(octx,3);
  fgPlants(octx);try{bossCrossDraw(octx)}catch(e){}
  const m=Math.max(0,Math.round(soul.y*1.7));
}

