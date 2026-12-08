/* ---------- 鯨骨の庭：横たわるクジラの骨格・骨に住む生き物・沈んだ潜水艇と人の骨 ---------- */
const GX0=820,GY0=4430,GWd=880,GHd=170;
const gFloor=wx=>{for(let y=4440;y<4720;y++)if(solidM(wx,y))return y;return 4600};
const BONE_TOP=[];   // 骨の上面（生き物を生やす場所）
{const c=mk(GWd,GHd),g=c.getContext('2d'),im=g.createImageData(GWd,GHd),D=im.data;
  const P=(x,y,col)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=GWd||y>=GHd||solidM(GX0+x,GY0+y))return;const i=(y*GWd+x)*4;D[i]=col[0];D[i+1]=col[1];D[i+2]=col[2];D[i+3]=255};
  const has=(x,y)=>{x=Math.round(x);y=Math.round(y);return x>=0&&y>=0&&x<GWd&&y<GHd&&D[(y*GWd+x)*4+3]>0};
  const fl=x=>gFloor(GX0+x)-GY0;
  // 骨の色：上から光が当たる。古い骨は黄ばんで、穴があき、ところどころ黒ずむ
  const BC=(sh,x,y)=>{const n=n2(x*.35,y*.35),pit=h1(Math.round(x)*31+Math.round(y)*17)>.94,k=(.72+sh*.38)*(.88+n*.24)*(pit?.6:1);return[218*k,206*k,178*k]};
  const blob=(x,y,rx,ry,sh0)=>{for(let dy=-ry;dy<=ry;dy+=.5)for(let dx=-rx;dx<=rx;dx+=.5){const e=(dx/rx)**2+(dy/ry)**2;if(e>1)continue;const sh=sh0+(-dy/ry)*.35+(-dx/rx)*.1-(e>.7?.25:0);P(x+dx,y+dy,BC(sh,x+dx,y+dy))}};
  const rod=(pts,w0,w1,sh0=0)=>{for(let i=0;i<pts.length-1;i++){const[a,b]=[pts[i],pts[i+1]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*2);for(let k=0;k<=n;k++){const s=(i+k/n)/(pts.length-1),x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n,w=w0+(w1-w0)*s,tx=b[0]-a[0],ty=b[1]-a[1],tl=Math.hypot(tx,ty)||1,nx=-ty/tl,ny=tx/tl,up=ny<0?1:-1;
      for(let j=-w;j<=w;j+=.5){const e=j/w*up;P(x+nx*j,y+ny*j,BC(sh0+(-e)*.4-(Math.abs(e)>.8?.2:0),x+nx*j,y+ny*j))}}}};
  const curve=(fn,n)=>{const o=[];for(let i=0;i<=n;i++)o.push(fn(i/n));return o};
  // 背骨の高さ：尾は砂に埋もれ、胸のあたりが一番高い
  const hgt=x=>x<120?Math.max(-4,(x-40)/80*30):x<520?30+Math.sin((x-120)/400*Math.PI*.5)*14:44-(x-520)/180*6;
  const spY=x=>fl(x)-hgt(x);
  // 1) 奥側の肋骨（暗く）
  const RIBX=[];for(let i=0;i<14;i++)RIBX.push(470+i*14);
  for(const x0 of RIBX){const y0=spY(x0)+2,len=fl(x0)-y0+10;rod(curve(s=>[x0+4-s*16+Math.sin(s*Math.PI)*9,y0+s*len],18),2.2,1.4,-.55)}
  // 2) 背骨：椎骨を1つずつ（胸→尾で小さく）、棘突起は尾の方へ傾く
  let x=662;while(x>40){const s=(x-40)/660,Lv=(4+s*6)*(.9+R()*.2),hv=3+s*5,y=spY(x)+(R()-.5)*2;
    for(let dx=-Lv/2;dx<=Lv/2;dx+=.5)for(let dy=-hv;dy<=hv;dy+=.5){const e=Math.abs(dy)/hv,ed=Math.abs(dx)>Lv/2-1;P(x+dx,y+dy,BC(.15-dy/hv*.4-(ed?.25:0)-(e>.85?.2:0),x+dx,y+dy))}
    if(s>.08&&R()>.12){const sl=(4+s*14)*(R()<.15?.45:.75+R()*.4),lean=.25+R()*.25;rod([[x,y-hv+1],[x-sl*lean,y-hv-sl]],1.3*(.6+s*.6),.6,.1)}
    if(s>.15)blob(x,y+.5,Lv*.45,hv*.35,.35);// 横突起（手前に張り出す）
    if(x<330&&s>.05)rod([[x,y+hv],[x-2,y+hv+3+s*4]],.8,.5,-.2);// 尾の下の血道弓
    x-=Lv+1.2+(x<160?R()*2:0)}
  // 尾の先：ばらけて砂に転がる小さな椎骨
  for(let i=0;i<7;i++){const xx=30-i*4+R()*3;blob(xx,fl(xx)-2,2+R(),1.6,0)}
  // 3) 手前の肋骨：骨盤側に倒れ、下は砂に刺さる。いくつかは折れて転がる
  RIBX.forEach((x0,i)=>{const y0=spY(x0)+3,len=fl(x0)-y0+8,br=i===4||i===9,fall=i===11;
    if(fall){rod(curve(s=>[x0-40+s*52,fl(x0)-3-Math.sin(s*Math.PI)*5],16),1.8,1.4,.1);return}
    const L1=br?.55:1;rod(curve(s=>[x0+2-s*L1*20+Math.sin(s*L1*Math.PI)*12,y0+s*L1*len],18),2.8,1.7,.05);
    if(br){const bx=x0-24,by=fl(bx)-2;rod(curve(s=>[bx-6+s*24,by-Math.sin(s*Math.PI)*3],10),1.6,1.2,.05)}});
  // 4) 肩甲骨（扇形）と胸びれの骨（上腕・前腕・長い指）
  {const sx=610,sy=spY(610)+20;for(let a=-.9;a<=.9;a+=.03){const r=22;rod([[sx,sy],[sx+Math.sin(a)*r,sy-Math.cos(a)*r*.7]],1.2,1,.1)}
    const ex=sx+6,ey=fl(sx+6)-8;rod([[sx,sy],[ex,ey]],3.2,2.6,0);rod([[ex,ey],[ex+26,fl(ex+26)-4]],2,1.8,.05);rod([[ex,ey+3],[ex+25,fl(ex+25)-1]],1.6,1.4,-.1);
    for(let d=0;d<4;d++){let px=ex+28,py=fl(ex+28)-3+d*.6;for(let k=0;k<5+d;k++){const nx=px+5.5,ny=fl(nx)-2-(d%2);blob(px+2.5,py,2.6,1.2,.05);px=nx;py=ny}}}
  // 5) 頭骨：大きな後頭部、前へ長くのびる上あご、目のくぼみ、鼻の穴、耳の骨
  {const cx=690,cy=spY(690)-4;
    for(let dx=-30;dx<=24;dx+=.5){const top=cy-14+(dx<-6?(-6-dx)*.55:0)+(dx>10?(dx-10)*.45:0)+Math.sin(dx*.3)*.6,bot=Math.min(fl(cx+dx)-4,cy+10+(dx<-20?(-20-dx)*.8:0));for(let y=top;y<=bot;y+=.5){const e=(y-top)/(bot-top);P(cx+dx,y,BC(.3-e*.7-(dx>20?.1:0),cx+dx,y))}}
    const rx0=cx+20;for(let xx=0;xx<=150;xx+=.5){const s=xx/150,top=cy-12+s*14+Math.sin(s*Math.PI)*-3,th=10-s*7;for(let y=top;y<=top+th;y+=.5){const e=(y-top)/th;P(rx0+xx,y,BC(.35-e*.7,rx0+xx,y))}}
    for(let dy=-4;dy<=4;dy+=.5)for(let dx=-6;dx<=6;dx+=.5)if((dx/6)**2+(dy/4)**2<1)P(cx+22+dx,cy+3+dy,[52,46,40]);// 目のくぼみ
    for(let dx=-4;dx<=4;dx+=.5)P(cx+16+dx,cy-14+Math.abs(dx)*.3,[60,54,46]);// 鼻の穴
    blob(cx-12,fl(cx-12)-6,6,4.5,-.1);// 耳の骨
    // 下あご：弓なりの大きな骨が2本、砂の上に横たわる
    for(const[o,sh]of[[-3,-.45],[3,.1]]){const x0=cx-6,x1=cx+170;rod(curve(s=>[x0+(x1-x0)*s,fl(x0+(x1-x0)*s)-3-Math.sin(s*Math.PI)*(14+o)+o*.5],30),3.6-(o<0?.6:0),2,sh)}}
  // 6) 砂が骨の根元をおおう（埋もれた感じ）
  for(let xx=0;xx<GWd;xx++){const f=fl(xx);for(let y=f-1;y>f-7;y--){if(!has(xx,y))continue;const d=f-y,cover=n2(xx*.2,y*.1)*5+(xx<140?3:0);if(d<cover){const k=.8+n2(xx*.5,y*.5)*.25;P(xx,y,[170*k,156*k,124*k])}}}
  // 7) 骨の上面を記録し、白とだいだいの細菌マットを散らす
  for(let xx=0;xx<GWd;xx++)for(let y=1;y<GHd;y++){if(has(xx,y)&&!has(xx,y-1)){BONE_TOP.push([GX0+xx,GY0+y]);const m=n2(xx*.15,y*.15);if(m>.62){const k=h1(xx*7+y);P(xx,y,k>.5?[238,232,210]:[232,176,100]);if(k>.8)P(xx,y+1,[226,214,180])}break}}
  for(let xx=0;xx<GWd;xx+=1){const f=fl(xx);if(n2(xx*.07,3)>.6){const k=h1(xx*13);P(xx,f-1,k>.5?[230,220,190]:[220,160,96]);if(k>.75)P(xx,f-2,[236,228,206])}}
  g.putImageData(im,0,0);decos.push({x:GX0,y:GY0,c})}

/* 沈んだ潜水艇：傾いて砂に埋もれ、胴体が裂けている。そばに人の骨 */
const SUB={c:null,ax:0,ay:0,lamp:[27,-7]};
{const W2=140,H2=70,c=mk(W2,H2),g=c.getContext('2d'),im=g.createImageData(W2,H2),D=im.data;
  const P=(x,y,col)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=W2||y>=H2)return;const i=(y*W2+x)*4;D[i]=col[0];D[i+1]=col[1];D[i+2]=col[2];D[i+3]=255};
  const ang=-.18,ca=Math.cos(ang),sa=Math.sin(ang),ox=40,oy=34;SUB.ax=ox+40*ca;SUB.ay=oy+40*sa;
  const HP=(lx,ly,col)=>P(ox+lx*ca-ly*sa,oy+lx*sa+ly*ca,col);
  const rust=(lx,ly,base)=>{const n=n2(lx*.25,ly*.25),st=n2(lx*.6,ly*.08)>.66,k=.75+n*.3;return st?[150*k,84*k,52*k]:[base[0]*k,base[1]*k,base[2]*k]};
  // 胴体（両端が丸い円筒）
  for(let lx=0;lx<=80;lx+=.5){const e=lx<12?Math.sqrt(1-((12-lx)/12)**2):lx>68?Math.sqrt(Math.max(0,1-((lx-68)/12)**2)):1,R2=11*e;
    for(let ly=-R2;ly<=R2;ly+=.5){const v=ly/11,sh=.55-v*.45;let col=rust(lx,ly,[120*sh+40,128*sh+40,120*sh+36]);if(Math.abs(lx%16-8)<.5&&e>.9)col=[60,58,54];if((lx%4<.5)&&Math.abs(Math.abs(ly)-6)<.5)col=[150,150,140];
      const torn=lx>28&&lx<46&&ly>-6+Math.sin(lx*.9)*2&&ly<9;if(torn){col=ly<-3+Math.sin(lx*1.7)*2?[40,34,30]:[16,14,14];if((lx|0)%6===0)col=[70,60,52]}HP(lx,ly,col)}}
  // 司令塔とハッチ・のぞき窓
  for(let lx=46;lx<=62;lx+=.5)for(let ly=-20;ly<=-10;ly+=.5){let col=rust(lx,ly,[130,134,124]);if(ly<-19)col=[170,170,160];if(Math.hypot(lx-52,ly+15)<2.6)col=Math.hypot(lx-52,ly+15)<1.6?[30,40,44]:[180,176,160];HP(lx,ly,col)}
  for(let a=0;a<6.283;a+=.2){HP(68+Math.cos(a)*3.5,-2+Math.sin(a)*3.5,[190,186,170])}for(let ly=-4;ly<=0;ly+=.5)for(let lx=66;lx<=70;lx+=.5)if(Math.hypot(lx-68,ly+2)<2.6)HP(lx,ly,[24,30,34]);HP(67,-3,[200,220,220]);
  // 後ろのスクリューの覆いと曲がった羽
  for(let ly=-8;ly<=8;ly+=.5){HP(-2,ly,[96,90,80]);HP(-5,ly,[96,90,80])}for(let lx=-5;lx<=-2;lx+=.5){HP(lx,-8,[110,104,94]);HP(lx,8,[110,104,94])}for(let k=0;k<6;k++){HP(-3.5,-3+k,[150,120,80]);HP(-3.5+k*.4,2+k*.6,[150,120,80])}
  // ちぎれたケーブル
  {let px=58,py=-20;for(let k=0;k<30;k++){px+=.8;py+=Math.sin(k*.3)*.6+.5;HP(px,py,[40,38,36])}}
  g.putImageData(im,0,0);SUB.c=c}
/* 人の骨：潜水艇の右側、岩の斜面に倒れている（頭蓋骨・あご・背骨・肋骨・骨盤・腕と脚の骨） */
{const SX=1804,SY=4470,W2=72,H2=60,c=mk(W2,H2),g=c.getContext('2d'),im=g.createImageData(W2,H2),D=im.data;
  const P=(x,y,col)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=W2||y>=H2||solidM(SX+x,SY+y))return;const i=(y*W2+x)*4;D[i]=col[0];D[i+1]=col[1];D[i+2]=col[2];D[i+3]=255};
  const fl=x=>gFloor(SX+Math.round(x))-SY;
  const B=[222,214,192],B2=[168,160,140],B3=[118,110,96],DK=[28,24,22];
  const U=(u,v,col)=>{u+=15;P(u,fl(u)-v,col)};            /* 斜面に沿って置く：u=横、v=地面からの高さ */
  const bone=(u0,u1,v0,v1,th)=>{const n=Math.max(2,Math.abs(u1-u0)*2);for(let k=0;k<=n;k++){const q=k/n,u=u0+(u1-u0)*q,v=v0+(v1-v0)*q;for(let j=0;j<th;j++)U(u,v+j,j?B2:B)}
    U(u0,v0,B);U(u0,v0+1,B);U(u0-1,v0,B);U(u0-1,v0+1,B2);U(u1,v1,B);U(u1,v1+1,B);U(u1+1,v1,B);U(u1+1,v1+1,B2)};   /* 両端がふくらんだ長い骨 */
  /* 頭蓋骨（斜面の上の方、少し横向きに転がる） */
  if(0){const hu=50,hv=4;for(let dy=-4;dy<=4;dy++)for(let dx=-5;dx<=5;dx++){if((dx/5.3)**2+(dy/4.4)**2>1)continue;const sh=dy<-1?0:dx>2?1:2;U(hu+dx,hv+4-dy,[B,B2,B3][dy>2?1:sh]);}
    for(let dy=-3;dy<=-2;dy++){U(hu-3,hv+4-dy,DK);U(hu-2,hv+4-dy,DK);U(hu+1,hv+4-dy,DK);U(hu+2,hv+4-dy,DK)}   /* 目のくぼみ */
    U(hu-1,hv+4-0,DK);U(hu,hv+4-0,DK);U(hu-1,hv+4+1,B3);                                                        /* 鼻の穴 */
    for(let k=-3;k<=3;k++){U(hu+k,hv+4+3,k%2?B:DK)}U(hu-4,hv+4+2,B2);U(hu+4,hv+4+2,B2);                         /* 歯 */
    for(let k=-4;k<=4;k++)U(hu+k,hv+4+4,B2);U(hu-5,hv+4+3,B3);U(hu+5,hv+4+3,B3);                                /* 下あご */
    U(hu-2,hv+4+6,B);U(hu-1,hv+4+6,B);U(hu,hv+4+6,B2)}                                                          /* ひび */
  /* 背骨：丸い骨をひとつずつ、少しずつずれて並ぶ */
  for(let k=0;k<11;k++){const u=40-k*3.1,v=2+Math.sin(k*.9)*.8+(k>7?-.6:0);U(u,v+1,B);U(u+1,v+1,B);U(u,v,B2);U(u+1,v,B3);U(u-1,v+2,B2)}
  /* 肋骨：背骨から左右に曲がって出る（手前は明るく、奥は暗く） */
  for(let r=0;r<5;r++){const u=36-r*3.3;
    for(let k=0;k<7;k++){const a=k/6;U(u-1-a*2.5,3+Math.sin(a*2.6)*4.5,r%2?B:B2)}
    for(let k=0;k<6;k++){const a=k/5;U(u+1+a*1.5,2+Math.sin(a*2.4)*3.2,B3)}
    if(r===2)for(let k=0;k<3;k++)U(u-3+k,7-k*0,DK)}   /* 折れた肋骨の欠け */
  /* 骨盤：ひろがったL字 */
  {const u=7;for(let k=-4;k<=4;k++){U(u+k*.9,3+Math.abs(k)*.35,k<0?B2:B)}for(let k=0;k<4;k++){U(u-4-k,4+k*.4,B);U(u+4+k,4+k*.4,B2)}U(u,2,DK);U(u+1,2,DK)}
  /* 腕の骨：上腕→前腕、手の指の小さな骨 */
  bone(30,22,7,9,1);bone(21,13,9,6,1);for(let k=0;k<4;k++){U(11-k*.9,6+k*.5,B);U(11-k*1.1,5-k*.2,B2)}
  /* 脚の骨：大腿骨はふとく、すねの骨は細く、足の小骨が砂利のように散る */
  bone(5,-3,3,2,2);bone(-4,-12,2,1,1);for(let k=0;k<5;k++){U(-14-k*1.7,1+(k%2),k%2?B2:B)}
  /* 離れて転がる骨と小さなかけら */
  bone(57,61,2,2,1);U(54,fl(54)-1,B2);U(26,fl(26)-1,B3);U(2,fl(2)-1,B2);U(-8,fl(-8)-1,B3);
  /* 砂のかぶさり：骨のふちを少し暗く */
  for(let y=0;y<H2;y++)for(let x=0;x<W2;x++){const i=(y*W2+x)*4;if(D[i+3]&&solidM(SX+x,SY+y+1)){D[i]*=.72;D[i+1]*=.72;D[i+2]*=.72}}
  g.putImageData(im,0,0);decos.push({x:SX,y:SY,c})}


/* ---------- 骨に住む生き物（毎フレーム動く） ---------- */
const GL={osedax:[],tubes:[],snails:[],lobsters:[],hagfish:[],glow:[]};
for(let k=0;k<70;k++){const p=BONE_TOP[(R()*BONE_TOP.length)|0];if(p)GL.osedax.push({x:p[0],y:p[1],h:1+(R()*3|0),ph:R()*6})}
for(let k=0;k<26;k++){const p=BONE_TOP[(R()*BONE_TOP.length)|0];if(p)GL.snails.push({x:p[0],y:p[1]-1,ph:R()*6,s:R()<.5})}
for(let k=0;k<14;k++){const p=BONE_TOP[(R()*BONE_TOP.length)|0];if(p)GL.lobsters.push({x:p[0],y:p[1]-1,ph:R()*6,d:R()<.5?1:-1})}
for(let k=0;k<120;k++){const p=BONE_TOP[(R()*BONE_TOP.length)|0];if(p)GL.glow.push([p[0],p[1]+1,R()*6,R()<.7?[255,200,120]:[150,255,220]])}
for(let k=0;k<4;k++){const x=900+R()*700;GL.hagfish.push({x,y:gFloor(x)-3,vx:(R()<.5?-1:1)*.25,ph:R()*6,seg:[]})}
/* チューブワーム：群れごとに根元をそろえて砂から生やし、外側へ少し広がる。近づくと赤いえらを引っこめる */
function tubeCluster(cx2,n){const out=[];for(let i=0;i<n;i++){const off=(i-(n-1)/2)*2.1+(R()-.5)*.8,bx=Math.round(cx2+off),by=gFloor(bx),cen=1-Math.abs(off)/(n*1.2);
  out.push({x:bx,y:by,h:Math.round(8+cen*16+R()*5),lean:off*.025+(R()-.5)*.04,ph:R()*6,pl:1})}return out}
for(const cx2 of[905,960,1050,1130,1210,1290,1350,1440,1520,1600,1640])GL.tubes.push({c:tubeCluster(cx2+(R()-.5)*14,4+(R()*6|0)),x:cx2,y:gFloor(cx2)});
function gardenLifeUpdate(dt){if(cx+W<GX0-100||cx>1900||cy+H<4300||cy>4700)return;const P=host||soul;
  for(const cl of GL.tubes){const near=Math.hypot(P.x-cl.x,P.y-cl.y)<(host?40:22);for(const w of cl.c)w.pl+=((near?0:1)-w.pl)*(near?.25:.02)}
  for(const hf of GL.hagfish){hf.ph+=dt;hf.x+=hf.vx;const f=gFloor(hf.x);if(Math.abs(f-hf.y-3)>8||hf.x<880||hf.x>1660)hf.vx=-hf.vx;else hf.y+=(f-3-hf.y)*.1;if(R()<.003)hf.vx=-hf.vx}
  for(const l of GL.lobsters){l.ph+=dt;if(R()<.01)l.d=-l.d}}
function gardenLifeDraw(){if(cx+W<GX0-100||cx>1900||cy+H<4300||cy>4700)return;
  for(const g2 of GL.glow)if(vis(g2[0],g2[1],4))eP(g2[0],g2[1],g2[3],.12+.5*Math.pow(Math.max(0,Math.sin(t*.9+g2[2])),3));
  // ホネクイハナムシ（骨に生える赤い羽毛）
  for(const o of GL.osedax){if(!vis(o.x,o.y,6))continue;for(let i=1;i<=o.h;i++)aP(o.x,o.y-i,[200,190,170]);const sw=Math.sin(t*1.2+o.ph);aP(o.x+sw*.6,o.y-o.h-1,[220,60,60]);aP(o.x-1,o.y-o.h-1,[200,40,50]);aP(o.x+1,o.y-o.h-1,[200,40,50]);eP(o.x,o.y-o.h-1,[255,80,70],.25+.15*sw)}
  // チューブワーム
  for(const cl of GL.tubes){if(!vis(cl.x,cl.y-20,40))continue;
    for(let k=-6;k<=6;k++){const bx=cl.x+k,f=gFloor(bx);if(Math.abs(k)<5||h1(bx*3)>.5)aP(bx,f-1,[90,80,66])}// 根元のくず
    for(const w of cl.c){const sw=Math.sin(t*.6+w.ph)*.25;let x=w.x,y=w.y;for(let i=0;i<w.h;i++){const s=i/w.h,xx=x+(w.lean*i)+sw*s*s,ring=i%3===0;aP(xx,y-i,ring?[176,168,150]:[226,220,204]);aP(xx+1,y-i,ring?[130,122,108]:[176,170,156]);if(i===w.h-1){x=xx;y=y-i}}
      const pl=w.pl;if(pl>.15){const n=Math.round(1+pl*3);for(let j=0;j<n;j++)for(let q=-1;q<=1;q++){const px=x+q*(1+j*.3)+Math.sin(t*2+w.ph+j)*.3,py=y-1-j;aP(px,py,[210,40,44]);eP(px,py,[255,60,60],.3*pl)}aP(x,y-1-n,[250,90,90])}
      else{aP(x,y-1,[120,40,40]);aP(x+1,y-1,[90,30,30])}}
    L(cl.x,cl.y-18,26,[255,90,80],.12)}
  // 小さな巻き貝・コシオリエビ・ヌタウナギ
  for(const s of GL.snails){if(!vis(s.x,s.y,4))continue;aP(s.x,s.y,[150,120,96]);aP(s.x+1,s.y,[120,96,76]);aP(s.x,s.y-1,s.s?[190,170,140]:[170,140,110])}
  for(const l of GL.lobsters){if(!vis(l.x,l.y,6))continue;const x=l.x,y=l.y,a=Math.sin(l.ph*3)>0?1:0;aP(x,y,[230,120,70]);aP(x+l.d,y,[240,140,90]);aP(x-l.d,y,[200,96,60]);aP(x+2*l.d,y-1+a,[240,150,100]);aP(x+3*l.d,y-1,[240,150,100]);aP(x-l.d,y+1,[180,90,60])}
  for(const hf of GL.hagfish){if(!vis(hf.x,hf.y,30))continue;const d=hf.vx>0?1:-1;for(let i=0;i<22;i++){const x=hf.x-d*i,y=hf.y+Math.sin(hf.ph*5-i*.5)*1.2*(i/22)+(i>16?.5:0);aP(x,y,i<2?[200,150,150]:[184,130,134]);if(i<18)aP(x,y+1,[150,100,106])}aP(hf.x+d,hf.y,[220,170,170])}
  // 潜水艇の非常灯：ゆっくり赤く点滅
  {const so=G.objs.find(o=>o.kind==='sub'),lx=so.x+SUB.lamp[0],ly=so.y+SUB.lamp[1];if(vis(lx,ly,40)){const b=Math.pow(Math.max(0,Math.sin(t*1.1)),8);eP(lx,ly,[255,60,50],.15+.85*b);if(b>.05)L(lx,ly,30,[255,60,50],.3*b)}}
  L(1280,4480,320,[255,210,140],.18+.04*Math.sin(t*.3))}
