/* ===== クジラの骨のエリアの背景：遠くの沈没船と、船の奥・手前を泳ぐ巨大な魚影 ===== */

/* ---------- 沈没船（遠景用の大きな絵。シルエット重視で、細部を描き込む） ---------- */
{const SW=560,SH=300,up=mk(SW,SH),g=up.getContext('2d');
  const BASE='#0e1322',HI='#2c3a5e',DK='#05070e',WIN='#03050a',RIG='#222c44',SAIL='rgba(30,38,58,0.72)',SAILD='rgba(14,18,30,0.8)';
  const rnd=(()=>{let s=4242;return()=>{s=s*16807%2147483647;return s/2147483647}})();
  const ln=(x0,y0,x1,y1,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()};
  g.translate(0,84);
  /* 帆柱の後ろの帆（先に描く） */
  const sail=(x0,x1,yy,len,seed)=>{let sd=seed;for(let x=x0;x<x1;x+=1){sd=sd*16807%2147483647;const r=sd/2147483647,e=Math.min(x-x0,x1-x)/(x1-x0),h=len*(.45+.55*Math.min(1,e*3.2))*(.6+.4*Math.sin(x*.7+seed)*.5+.5*r)+((x|0)%7===0?len*.25:0);g.fillStyle=h>len*.8?SAILD:SAIL;g.fillRect(x,yy,1,h)}};
  sail(176,282,64,40,3);sail(190,270,18,32,5);sail(314,376,56,36,9);sail(322,368,12,22,11);
  /* 船体の輪郭：船尾が高く、船首は反り返る */
  const hull=[[46,124],[38,104],[36,70],[132,66],[136,102],[312,102],[316,86],[392,82],[404,86],[440,66],[428,84],[414,114],[384,152],[300,180],[150,186],[82,174],[54,146]];
  g.fillStyle=BASE;g.beginPath();g.moveTo(hull[0][0],hull[0][1]);for(const q of hull.slice(1))g.lineTo(q[0],q[1]);g.closePath();g.fill();
  /* 船尾楼の縁・甲板の縁（細い明かり） */
  g.strokeStyle=HI;g.lineWidth=1.4;g.beginPath();g.moveTo(36,70);g.lineTo(132,66);g.lineTo(136,102);g.lineTo(312,102);g.lineTo(316,86);g.lineTo(392,82);g.stroke();
  /* 板張りの筋・太い帯（ウェール） */
  g.save();g.beginPath();g.moveTo(hull[0][0],hull[0][1]);for(const q of hull.slice(1))g.lineTo(q[0],q[1]);g.closePath();g.clip();
  for(let y=110;y<190;y+=6){g.fillStyle='rgba(60,76,110,0.26)';g.fillRect(36,y,410,1)}
  g.fillStyle=HI;g.fillRect(40,110,380,2);g.fillStyle=DK;g.fillRect(40,134,360,3);g.fillStyle=HI;g.fillRect(60,136,330,1);
  /* 砲門（ふたが半分開いたもの） */
  for(let x=150;x<390;x+=19){g.fillStyle=WIN;g.fillRect(x,114,8,6);g.fillStyle=HI;g.fillRect(x,112,8,2);if((x/19|0)%3===1){g.fillStyle=DK;g.fillRect(x+1,108,6,3)}}
  for(let x=160;x<370;x+=19){g.fillStyle=WIN;g.fillRect(x,142,7,5)}
  /* 船尾楼の窓と飾り */
  for(let i=0;i<5;i++){g.fillStyle=WIN;g.fillRect(48+i*15,84,8,11);g.fillStyle=HI;g.fillRect(48+i*15,82,8,2);g.fillRect(52+i*15,84,1,11)}
  g.fillStyle=HI;g.fillRect(40,98,92,2);for(let x=40;x<132;x+=6)g.fillRect(x,70,2,5);
  /* 船首の斜めの補強材と舷窓 */
  ln(316,120,410,96,3,DK);ln(316,128,404,106,2,HI);
  for(let x=330;x<390;x+=14){g.fillStyle=WIN;g.fillRect(x,118,3,3)}
  g.restore();
  /* 折れた船体の中ほど：外板が抜けて、肋材と甲板の梁だけが見える */
  g.clearRect(190,103,62,56);
  for(let x=192;x<250;x+=8){const hh=30+((x*13)%22);g.fillStyle=((x/8|0)%3===0)?HI:BASE;g.fillRect(x,106,3,hh);if(((x/8)|0)%2===0){g.fillStyle=DK;g.fillRect(x+3,106+hh-6,2,6)}}
  g.fillStyle=BASE;for(let y=114;y<150;y+=14)g.fillRect(190,y,62,2);
  g.fillStyle=BASE;g.fillRect(186,100,10,8);g.fillRect(244,100,12,6);
  /* 舵 */
  g.fillStyle=BASE;g.beginPath();g.moveTo(40,112);g.lineTo(26,130);g.lineTo(28,168);g.lineTo(44,170);g.lineTo(52,140);g.closePath();g.fill();ln(30,132,46,132,1.4,HI);ln(30,150,48,150,1.4,HI);
  /* 帆柱（主・前・後ろ）。先は折れ、斜めに傾く */
  const mast=(bx,by,tx,ty,w)=>{ln(bx,by,tx,ty,w,BASE);ln(bx+w*.45,by,tx+w*.45,ty,Math.max(1,w*.35),HI)};
  mast(232,102,242,-56,5);ln(242,-56,251,-64,3,BASE);ln(242,-56,236,-70,2,BASE);   // 主帆柱（先が裂ける）
  mast(346,86,376,-10,4.4);ln(376,-10,382,-20,2.6,BASE);                           // 前帆柱（斜め）
  mast(98,72,86,-22,3.6);                                                           // 後ろの帆柱（折れ口）
  ln(86,-22,94,-30,2,DK);
  /* 帆桁（横木）：主帆柱は2本、片方は折れて斜めに垂れる */
  const yard=(cx2,yy,hw,tilt,w)=>{ln(cx2-hw,yy+tilt,cx2+hw,yy-tilt,w,BASE);ln(cx2-hw,yy+tilt-1,cx2+hw,yy-tilt-1,1,HI)};
  yard(236,64,56,2,3.6);yard(240,18,34,8,3);yard(362,56,38,1,3);yard(370,12,24,6,2.6);
  ln(98,0,134,-30,2.4,BASE);ln(98,0,60,14,2.4,BASE);                                  // 斜めの帆桁
  /* 帆の残り（細い切れ端が垂れ下がる） */
  for(let i=0;i<14;i++){const x=182+i*7,L=10+((i*37)%24);ln(x,66,x+Math.sin(i)*2,66+L,1.3,SAILD)}
  for(let i=0;i<8;i++){const x=336+i*7,L=8+((i*29)%18);ln(x,58,x+Math.sin(i*2)*2,58+L,1.2,SAILD)}
  /* ロープ・張り綱・ラットライン（縄ばしご） */
  const R=(a,b,c,d)=>ln(a,b,c,d,.9,RIG);
  R(242,-56,404,84);R(242,-56,72,70);R(242,-56,376,-10);R(376,-10,424,70);R(98,-22,242,-56);R(376,-10,330,100);
  R(236,40,206,102);R(236,40,264,102);R(242,-20,210,102);
  for(let i=0;i<8;i++){const t=(i+1)/9;R(236-30*t,40+62*t,236+28*t,40+62*t)}
  R(362,40,336,100);R(362,40,388,86);for(let i=0;i<5;i++){const t=(i+1)/6;R(362-26*t,40+60*t,362+26*t,40+46*t)}
  /* 船首の長い斜檣（バウスプリット）と小さな帆桁 */
  ln(398,84,478,46,3.2,BASE);ln(398,83,478,45,1,HI);ln(462,52,456,26,1.6,BASE);R(478,46,376,-10);R(452,54,424,86);yard(458,36,14,1,2);
  /* 錨：船首の側面にぶら下がる */
  ln(398,118,398,150,2,BASE);ln(388,150,408,150,2,BASE);g.strokeStyle=BASE;g.lineWidth=2.4;g.beginPath();g.arc(398,150,9,.1,Math.PI-.1);g.stroke();ln(398,118,390,114,1.4,HI);
  /* ちぎれたロープと鎖が垂れる */
  for(let k=0;k<6;k++){const x=300+k*12;R(x,100,x+Math.sin(k)*3,100+16+((k*17)%16))}
  /* フジツボ・貝・サンゴの付着（縁に小さな凹凸） */
  for(let k=0;k<150;k++){const x=40+rnd()*380,y=70+rnd()*110;g.fillStyle=rnd()<.5?HI:DK;g.fillRect(x,y,1+(rnd()*2|0),1)}
  for(let x=40;x<400;x+=3){if(rnd()<.35){g.fillStyle=BASE;g.fillRect(x,(x<132?68:x<312?100:84)-1-(rnd()*2|0),2,2)}}
  g.setTransform(1,0,0,1,0,0);
  /* ---- 傾けて海底に沈める：船首がわずかに持ち上がり、船尾は砂に埋まる ---- */
  const cv=mk(SW,SH),k=cv.getContext('2d');k.imageSmoothingEnabled=false;
  k.translate(270,250);k.rotate(-.095);k.translate(-270,-250);k.drawImage(up,0,12);k.setTransform(1,0,0,1,0,0);
  /* 砂・泥の盛り上がり（船尾と船体の下半分を埋める）＋少し暗い藻 */
  const gnd=x=>262-(x<300?30*Math.exp(-Math.pow((x-120)/150,2)):0)-(x>300?10*Math.exp(-Math.pow((x-440)/80,2)):0)+Math.sin(x*.09)*1.6;
  /* 砂・泥の盛り上がり：下と左右をなだらかに透明にして、空中に浮いた台に見えないようにする */
  const WC=(typeof TH!=='undefined'&&TH.garden&&TH.garden.water)||[74,62,42],mc=mk(SW,SH),m=mc.getContext('2d');
  m.fillStyle=`rgb(${WC.map(v=>v*.5|0)})`;for(let x=0;x<SW;x++){const y=gnd(x);m.fillRect(x,y,1,SH-y)}
  m.fillStyle=`rgb(${WC.map(v=>v*.68|0)})`;for(let x=0;x<SW;x+=2){const y=gnd(x);m.fillRect(x,y,1,1);if(rnd()<.3)m.fillRect(x,y-1,1,1)}
  m.fillStyle=`rgb(${WC.map(v=>v*.36|0)})`;for(let q=0;q<22;q++){const x=30+rnd()*480,y=gnd(x),h=10+rnd()*24;for(let i=0;i<h;i++)m.fillRect(x+Math.sin(i*.25+q)*2,y-i,1,1)}
  m.globalCompositeOperation='destination-in';
  {const gv=m.createLinearGradient(0,226,0,SH);gv.addColorStop(0,'rgba(0,0,0,1)');gv.addColorStop(.35,'rgba(0,0,0,.8)');gv.addColorStop(1,'rgba(0,0,0,0)');m.fillStyle=gv;m.fillRect(0,0,SW,SH);
   const gh=m.createLinearGradient(0,0,SW,0);gh.addColorStop(0,'rgba(0,0,0,0)');gh.addColorStop(.12,'rgba(0,0,0,1)');gh.addColorStop(.88,'rgba(0,0,0,1)');gh.addColorStop(1,'rgba(0,0,0,0)');m.fillStyle=gh;m.fillRect(0,0,SW,SH)}
  k.drawImage(mc,0,0);
  /* 遠くのものとして、周りの水の色に寄せる（黒く浮かないように） */
  k.globalCompositeOperation='source-atop';k.fillStyle=`rgba(${WC.map(v=>v*.7|0)},.55)`;k.fillRect(0,0,SW,SH);k.globalCompositeOperation='source-over';
  SHIP.c=cv;SHIP.w=SW;SHIP.h=SH;SHIP.f=.5;SHIP.s=.58;SHIP.ax=SW*.58/2;SHIP.ay=SH*.58*.62}

/* ---------- 魚影（背景の巨大な魚）：最初から遠くを泳いでいる、シンプルな大きな魚影（丸みのある胴・広がる尾・琥珀色の目）。体に点々が並ぶ ---------- */
const EELS=[
  {x:null,dir:-1,sp:.5,S:2.6,f:.34,y:4400,dim:.92,ph:2}   /* 1匹だけ・クジラの骨のエリアの深さ */
];
function eelDraw(ctx,e){
  const f=e.f,S=e.S,ox=(cx+W/2)*f-W/2,hl=62*S;
  if(e.x===null)e.x=ox+(e.dir>0?W*.7:W*.3);
  e.x+=e.dir*e.sp;
  const sx=e.x-ox;
  if(e.dir>0&&sx>W+hl+30)e.dir=-1;else if(e.dir<0&&sx<-hl-30)e.dir=1;
  const dir=e.dir,mx=e.x-ox,my=(e.y-(cy+H/2))*f+H/2;
  if(mx+hl<-8||mx-hl>W+8||my<-120||my>H+120)return;
  const hh=u=>(u>-48?13*Math.sqrt(Math.max(0,1-(u/62)**2)):5+(-48-u)*.9)*(u>40?1:.95),wv=u=>Math.sin(u*.05-t*1.2+e.ph)*3;
  /* 背後に淡い青の霞（暗い体が浮かんで見えるように） */
  {ctx.save();ctx.translate(mx,my+3*S);ctx.scale(1,(14*S+16)/(hl*.9));const gr=ctx.createRadialGradient(0,0,hl*.06,0,0,hl*.9);gr.addColorStop(0,'rgba(120,170,230,'+(.62*e.dim)+')');gr.addColorStop(.55,'rgba(90,140,210,'+(.34*e.dim)+')');gr.addColorStop(1,'rgba(70,115,185,0)');ctx.fillStyle=gr;ctx.fillRect(-hl,-hl,hl*2,hl*2);ctx.restore()}
  /* 胴（背景に重ねる暗い影） */
  ctx.fillStyle='rgba(3,6,14,'+(.96*e.dim)+')';ctx.beginPath();
  for(let u=-62;u<=62;u+=2){const x=mx+dir*u*S,y=my+(wv(u)-hh(u))*S;u===-62?ctx.moveTo(x,y):ctx.lineTo(x,y)}
  for(let u=62;u>=-62;u-=2){ctx.lineTo(mx+dir*u*S,my+(wv(u)+hh(u)*.8)*S)}
  ctx.closePath();ctx.fill();
  /* 点々（体の側面とお腹に並び、頭から尾へ光が走る）・琥珀色の目（ゆっくり呼吸するように光る） */
  const W2=(u,sh)=>{const w=Math.max(0,Math.sin(t*1.4-u*.11*dir+sh));return Math.pow(w,4)};
  for(let u=-54;u<=48;u+=5){const x=mx+dir*u*S,y=my+(wv(u)+hh(u)*.12)*S,a=.5+.5*Math.sin(t*1.5-u*.05)+1.5*W2(u,0);if(solidM(x+cx,y+cy))continue;eP(x+cx,y+cy,[190,245,255],a*1.5);eP(x+cx+1,y+cy,[110,190,240],a*.7);eP(x+cx,y+cy+1,[110,190,240],a*.5)}
  for(let u=-40;u<=42;u+=7){const x=mx+dir*u*S,y=my+(wv(u)+hh(u)*.62)*S,a=.3+.3*Math.sin(t*1.1-u*.06+1)+W2(u+14,1);if(solidM(x+cx,y+cy))continue;eP(x+cx,y+cy,[170,235,255],a*1.2);eP(x+cx+1,y+cy,[120,200,240],a*.4)}
  {const x=mx+dir*52*S,y=my+(wv(52)-3)*S,g=.7+.3*Math.sin(t*.8+e.ph);for(const[a,b,k]of[[0,0,1],[1,0,.5],[-1,0,.5],[0,1,.4],[0,-1,.4]])eP(x+cx+a,y+cy+b,[255,210,140],g*k*1.4);L(x+cx,y+cy,34,[255,190,110],.22*g)}
  L(mx+cx,my+cy,170,[50,100,160],.12*e.dim);
}

/* ---------- 描画の順序：奥の魚影（2匹とも）→ 沈没船。どれも地形より後ろ ---------- */
/* 船は、自分のいる面から2つ奥の層の地面に置く（沈没して見えるように）。地面の高さを調べて、船底をそこに合わせる */
function placeShip(){const ys=[];for(let dx=-300;dx<=300;dx+=60){const x=SHIP.x+dx;for(let y=4250;y<4720;y+=2){if(bgShape(1,x,y)){ys.push(y);break}}}
  if(ys.length){ys.sort((p,q)=>p-q);const yb=ys[Math.min(ys.length-1,Math.floor(ys.length*.7))];SHIP.y=yb-(250-186)*SHIP.s/SHIP.f}SHIP.placed=true}
function gardenBack(ctx){
  if(cx+W<720||cx>1940||cy+H<4120||cy>4620)return;
  if(!SHIP.placed)placeShip();
  /* シーサーペントは船より奥（一番奥の層）を泳ぐ */
  try{eelDraw(ctx,EELS[0])}catch(er){}
  const f=SHIP.f,sx=Math.round((SHIP.x-(cx+W/2))*f+W/2-SHIP.ax),sy=Math.round((SHIP.y-(cy+H/2))*f+H/2-SHIP.ay);
  /* 船の背後にうっすら青い明かり（シルエットが浮かぶように） */
  {const gx=sx+SHIP.ax,gy=sy+SHIP.ay*.9,gr=ctx.createRadialGradient(gx,gy,10,gx,gy,250);gr.addColorStop(0,'rgba(80,135,205,0.38)');gr.addColorStop(1,'rgba(70,120,190,0)');ctx.fillStyle=gr;ctx.fillRect(gx-240,gy-240,480,480)}
  ctx.globalAlpha=.85;ctx.imageSmoothingEnabled=true;ctx.drawImage(SHIP.c,sx,sy,SHIP.w*SHIP.s,SHIP.h*SHIP.s);ctx.imageSmoothingEnabled=false;ctx.globalAlpha=1;
}
/* 魚影は、背景の岩の層より手前・地形やプレイヤーよりずっと奥に描く */
function gardenFront(ctx){}
function gardenBackLife(){}
