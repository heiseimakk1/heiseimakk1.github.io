/* ---------- 地形 ----------
   世界：横2400 × 縦4800。
   上（序章）は縦の細い海。海の底（4000m）から下は横に広がる「異界」。 */
const LP=[[-200,-300],[160,-300],[215,-20],[240,12],[420,28],[640,52],[860,82],[1080,58],[1300,96],[1500,66],[1680,58],[1820,20],[2100,8],[2500,12],[2900,12]];
const RP=[[-200,700],[560,700],[630,330],[660,262],[720,246],[840,226],[1040,212],[1240,238],[1420,204],[1600,232],[1760,272],[1950,292],[2900,292]];
function prof(P,y){for(let k=0;k<P.length-1;k++)if(y<=P[k+1][0]){const[y0,x0]=P[k],[y1,x1]=P[k+1],u=(1-Math.cos((y-y0)/(y1-y0)*Math.PI))/2;return x0+(x1-x0)*u}return P[P.length-1][1]}
const BL=[[30,560,34,9],[268,760,30,8],[62,1010,30,9],[246,1190,34,10],[30,1400,40,9],[250,1560,28,8],[70,1700,22,7],[104,2400,8,120],[262,2290,11,190],[232,2112,30,6],[430,2330,9,150],[880,2300,30,190],[500,2150,40,8]];
const PRO_H=2600,LAKE_Y=3172,RIFT_X=660;
const LWa=new Float32Array(PRO_H),RWa=new Float32Array(PRO_H),FLa=new Float32Array(WW);
for(let y=0;y<PRO_H;y++){LWa[y]=prof(LP,y)+(f1(y*.045)-.5)*26+(n1(y*.35+3)-.5)*4;RWa[y]=prof(RP,y)+(f1(y*.045+90)-.5)*26+(n1(y*.35+77)-.5)*4;
  if(y>1700){const k=clamp((y-1700)/260,0,1),e=k*k*(3-2*k);RWa[y]=RWa[y]+(900+(f1(y*.02+4)-.5)*50-RWa[y])*e}}
for(let x=0;x<WW;x++){let f=2470+(f1(x*.035+50)-.5)*34+(n1(x*.3)-.5)*3;const d=1-Math.abs(x-RIFT_X)/(118+(n1(x*.05)-.5)*16);if(d>0)f+=Math.min(1,d*2.2)**2*900;FLa[x]=f}
const reefY=x=>420+Math.max(0,380-x)/80*150+(f1(x*.02+7)-.5)*40+(n1(x*.2)-.5)*4;
const M=new Uint8Array(WW*WH).fill(1);
// 序章〜海の底
for(let y=0;y<PRO_H;y++)for(let x=0;x<960;x++){
  let s;
  if(x<300||y>1700)s=x<LWa[y]||x>RWa[y]||y>FLa[x];else s=true;
  if(x>=300&&y<1700){const rx=300+(n1(y*.05)-.5)*24;if(x>=rx)s=y>reefY(x);else s=x<LWa[y]||x>RWa[y]}
  if(!s)for(const b of BL){const dx=(x-b[0])/b[2],dy=(y-b[1])/b[3],d=dx*dx+dy*dy;if(d<1.4&&d<1+(n2(x*.15,y*.15)-.5)*.7){s=true;break}}
  M[y*WW+x]=s?1:0}
for(let y=0;y<1700;y++)for(let x=960;x<WW;x++)if(y<=reefY(x))M[y*WW+x]=0;
// 彫り込み用の道具
function carveE(cx,cy,rx,ry,amp=12,fq=.035,val=0){const x0=Math.max(0,cx-rx-amp|0),x1=Math.min(WW-1,cx+rx+amp|0),y0=Math.max(0,cy-ry-amp|0),y1=Math.min(WH-1,cy+ry+amp|0),mr=Math.min(rx,ry);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const dx=(x-cx)/rx,dy=(y-cy)/ry,d=Math.sqrt(dx*dx+dy*dy),a=amp/mr;if(d<1-a){M[y*WW+x]=val;continue}if(d<1+a&&d<1+(f2(x*fq,y*fq)-.5)*2*a)M[y*WW+x]=val}}
function carveT(pts,r,amp=8){for(let i=0;i<pts.length-1;i++){const[ax0,ay0]=pts[i],[bx,by]=pts[i+1],L=Math.hypot(bx-ax0,by-ay0),n=Math.ceil(L/3);
  for(let k=0;k<=n;k++){const s=k/n,x=ax0+(bx-ax0)*s,y=ay0+(by-ay0)*s,rr=r*(.85+.3*n1(x*.03+y*.02));carveE(x,y,rr,rr,amp,.05)}}}
function rectM(x0,y0,x1,y1,v){for(let y=Math.max(0,y0|0);y<Math.min(WH,y1|0);y++)for(let x=Math.max(0,x0|0);x<Math.min(WW,x1|0);x++)M[y*WW+x]=v}
// 裂け目（海の底から下へ）
for(let y=2440;y<LAKE_Y+40;y++){const c=RIFT_X+Math.sin(y*.004)*26+(f1(y*.01)-.5)*30,w=92+(f1(y*.013+9)-.5)*34;for(let x=c-w-14|0;x<=c+w+14;x++){const e=Math.abs(x-c)-w+(n2(x*.06,y*.06)-.5)*14;if(e<0)M[y*WW+x]=0}}
// 淵（海底の湖の下）
carveE(640,3335,262,190,18,.02);
// 大深海：深海の水面の下に広がる広い海（左へ広く、右はゆらぎの森の海藻地帯へつながる）。底は砂浜
carveE(520,3395,470,170,24,.02);carveE(800,3430,190,205,22,.02);
for(let x=44;x<=960;x++){let y=3200;while(y<3700&&M[y*WW+x]===1)y++;while(y<3700&&M[y*WW+x]===0)y++;if(y>=3700)continue;
  const b=Math.round(3.5+3.2*Math.sin(x*.045)+2.4*Math.sin(x*.13+2)+1.6*Math.sin(x*.31));for(let k=1;k<=b;k++)if(M[(y-k)*WW+x]===0)M[(y-k)*WW+x]=1}
// ゆらぎの森
carveT([[875,3356],[940,3326],[1000,3306]],44);carveE(1050,3300,130,100,16);
carveT([[1100,3260],[1160,3225]],34);carveE(1190,3215,90,58,12);
carveT([[1060,3380],[1090,3445],[1120,3505]],38);carveE(1165,3585,145,112,16);
for(const[a0,b0,a1,b1]of[[1052,3630,1032,3636],[1032,3636,1032,3666],[1032,3666,975,3670]]){const n=Math.ceil(Math.hypot(a1-a0,b1-b0));for(let k=0;k<=n;k++){const x=a0+(a1-a0)*k/n,y=b0+(b1-b0)*k/n;carveE(x,y,5.6,5.6,0,.05)}}carveE(900,3685,82,60,12);
// 海藻の迷路（森の下）：入口→光の門→分かれ道（シーラカンスの小部屋・行き止まり）→ひびの岩→ミズウオの部屋→逆流の水路→峡谷
carveT([[1170,3680],[1170,3772]],30);carveE(1170,3792,40,26,8);
carveT([[1140,3796],[1060,3806]],30);carveE(1045,3806,26,22,6);
carveT([[1045,3818],[1030,3880]],30);carveE(1030,3892,28,24,6);
carveT([[1005,3896],[930,3902]],30);carveE(912,3902,30,24,8);
carveT([[1020,3912],[985,3975]],26);carveE(975,3988,26,20,6);
carveT([[1055,3898],[1110,3932]],30);carveE(1120,3936,28,24,6);
carveT([[1120,3956],[1130,4010]],26);carveE(1132,4022,26,18,6);
carveT([[1145,3934],[1200,3926]],32);carveE(1228,3922,34,26,8);
carveT([[1205,3797],[1262,3802]],26);carveE(1274,3802,22,18,6);
carveT([[1250,3922],[1320,3906],[1352,3842],[1360,3762],[1380,3662],[1400,3572]],30,4);carveE(1356,3792,22,18,4);carveE(1374,3702,22,18,4);carveE(1392,3622,22,18,4);
// 海流の峡谷
carveT([[1385,3490],[1480,3470],[1580,3498],[1680,3470],[1800,3482],[1905,3460]],46,10);
carveE(1402,3540,42,26,8);carveE(1522,3532,46,30,8);carveE(1722,3522,46,30,8);
carveT([[1905,3460],[1962,3525],[1985,3630]],50);
// 雷の海域
carveE(1980,3855,335,232,24,.018);
carveT([[1975,4060],[1945,4150],[1870,4225],[1770,4265]],42);
// 鯨骨の庭
carveE(1300,4400,590,270,22,.012);
for(let x=700;x<1920;x++){const fy=4575+(f1(x*.01+3)-.5)*50+(n1(x*.1)-.5)*4;for(let y=fy|0;y<4700;y++)M[y*WW+x]=1}
// 地底火山の熱水域（鯨骨の庭の下）：潜水艇の下の縦穴から降りる
carveT([[1748,4555],[1768,4596],[1764,4636],[1744,4668]],27,5);
carveE(1700,4708,108,58,12);
/* 熱水域：入口の部屋 → 噴出孔の部屋 → 溶岩の部屋 → 西へのびる長い熱い通路 → 神殿の入り口の右下の地面の下の小部屋（鍵石） */
carveT([[1612,4712],[1566,4716]],37,6);
carveE(1500,4710,76,58,10);
carveT([[1436,4708],[1402,4706]],35,4);
carveE(1322,4708,94,58,12);
carveT([[1250,4710],[1130,4718],[1010,4720],[930,4708],[872,4700]],28,5);
carveE(835,4690,64,40,8);
/* 地面の割れ目：骨の庭の左端の地面から、下の小部屋の鍵石がのぞける */
carveT([[836,4535],[836,4660]],3.5,1);
// 神殿への道
carveT([[760,4432],[660,4440],[585,4440]],34,6);
// 海底神殿（石組みの部屋）
const TEMPLE={E:[392,4356,604,4522],AL:[418,4296,482,4356],C1:[220,4402,382,4482],R1:[60,4300,232,4562],SH:[100,4100,190,4300],G:[100,3990,622,4100],B:[120,3640,620,3960],HOLE:[352,3420,412,3640]};
for(const k in TEMPLE){if(k==='HOLE')continue;rectM(...TEMPLE[k],0)}
rectM(382,4410,392,4478,0);rectM(100,4288,190,4310,0);rectM(330,3958,410,3992,0);
carveT([[382,3640],[400,3540],[420,3440]],30,4);
/* ダイオウイカの巣：神殿の外、クジラの骨のエリアの左上の岩の中。入口は小魚しか通れない細い穴、出口は大岩でふさがれた太い通路、右奥にイカが入れない安置 */
carveE(860,4090,165,80,9,.03);
carveT([[900,4160],[900,4190],[899,4220]],7,1);
carveT([[805,4156],[798,4235],[792,4292]],39,3);
carveE(1072,4095,34,17,5,.04);
carveT([[1008,4092],[1040,4095]],9,1);
// 神殿の柱（部屋の中の石柱）
rectM(468,4484,502,4522,1);rectM(464,4480,506,4486,1);
for(const[x,y,w,h]of[[250,4000,8,92],[470,4000,8,44]])rectM(x,y,x+w,y+h,1);
/* 神殿の祭壇（ボスの間の手前）の下の足場：左の壁から張り出した石の台。祭壇が宙に浮いて見えないように */
rectM(98,4181,128,4193,1);rectM(98,4193,120,4202,1);rectM(98,4202,112,4210,1);
const solidM=(x,y)=>{x=Math.floor(x);y=Math.floor(y);if(x<0||x>=WW)return true;if(y<0||y>=WH)return false;return M[y*WW+x]===1};
/* 動く障害物（扉・大岩など） */
const blocks=[];
function solid(x,y){if(solidM(x,y))return true;for(let i=0;i<blocks.length;i++){const b=blocks[i];if(!b.on)continue;if(b.r){const dx=x-b.x,dy=y-b.y;if(dx*dx+dy*dy<b.r*b.r)return true}else{const ox=b.ox||0,oy=b.oy||0;if(x>=b.x0+ox&&x<b.x1+ox&&y>=b.y0+oy&&y<b.y1+oy)return true}}return false}

/* 距離（岩の厚み） */
const DT=new Uint8Array(WW*WH);
for(let p=0;p<WW*WH;p++)DT[p]=M[p]?20:0;
for(let y=0;y<WH;y++){const r=y*WW;for(let x=0;x<WW;x++){const p=r+x;if(!DT[p])continue;let v=DT[p];if(x>0&&DT[p-1]+1<v)v=DT[p-1]+1;if(y>0){if(DT[p-WW]+1<v)v=DT[p-WW]+1;if(x>0&&DT[p-WW-1]+1<v)v=DT[p-WW-1]+1;if(x<WW-1&&DT[p-WW+1]+1<v)v=DT[p-WW+1]+1}DT[p]=v}}
for(let y=WH-1;y>=0;y--){const r=y*WW;for(let x=WW-1;x>=0;x--){const p=r+x;if(!DT[p])continue;let v=DT[p];if(x<WW-1&&DT[p+1]+1<v)v=DT[p+1]+1;if(y<WH-1){if(DT[p+WW]+1<v)v=DT[p+WW]+1;if(x<WW-1&&DT[p+WW+1]+1<v)v=DT[p+WW+1]+1;if(x>0&&DT[p+WW-1]+1<v)v=DT[p+WW-1]+1}DT[p]=v}}

/* ---------- エリア ---------- */
const REGS=[['temple',0,3560,720,4760],['garden',720,4110,1920,4760],['storm',1600,3600,2400,4110],['volc',720,4600,1920,4800],['canyon',1320,3330,2000,3600],['maze',880,3770,1420,4060],['maze',1320,3600,1420,3770],['forest',720,3140,1320,3780],['lake',300,3110,920,3580],['rift',440,2490,880,3110],['seabed',0,1700,960,2490]];
function regionAt(x,y){for(const r of REGS)if(x>=r[1]&&x<r[3]&&y>=r[2]&&y<r[4])return r[0];return y<1700?'pro':y<3110?'rift':'lake'}
const regionSoft=(x,y)=>regionAt(x+(n2(x*.006,y*.006)-.5)*220,y+(n2(x*.006+50,y*.006+9)-.5)*220);
const TH={
  pro:{rock:null},
  seabed:{rock:[66,70,104],sed:[110,118,144]},
  rift:{rock:[52,48,62],sed:[90,84,96],water:[24,30,52],amb:[.03,.03,.06]},
  lake:{rock:[46,52,70],sed:[150,156,170],water:[34,62,92],amb:[.1,.16,.22]},
  forest:{rock:[44,70,62],sed:[96,128,92],water:[30,84,74],amb:[.13,.3,.24]},
  volc:{rock:[54,34,30],sed:[96,62,44],water:[78,34,20],amb:[.34,.15,.07]},
  maze:{rock:[36,58,52],sed:[80,110,80],water:[18,56,50],amb:[.035,.085,.07]},
  canyon:{rock:[128,100,74],sed:[176,148,108],water:[86,72,52],amb:[.3,.22,.14]},
  storm:{rock:[60,48,86],sed:[106,94,138],water:[50,40,96],amb:[.11,.08,.24]},
  garden:{rock:[88,78,66],sed:[178,166,134],water:[74,62,42],amb:[.32,.25,.14]},
  temple:{rock:[94,102,106],sed:[130,138,138],water:[32,62,78],amb:[.07,.16,.18]}};
const rockCol=y=>mix([98,92,78],[66,70,104],clamp((y-180)/1500,0,1));
const sedCol=y=>mix([150,138,108],[110,118,144],clamp((y-300)/1200,0,1));
const inRect=(x,y,r)=>x>=r[0]&&x<r[2]&&y>=r[1]&&y<r[3];

/* 地形は256pxの区画ごとに必要になったら描く */
const TS=256,tcache=new Map(),decoT=[];let TB=0,TN=0;/* 1フレームに最低1枚は区画を作る：重い端末でも手前の岩場などが永遠に作られず四角く欠けたままになるのを防ぐ */const tileBusy=()=>{if(TN===0||performance.now()-TB<=9){TN++;return false}return true};
/* 自分のいる面の岩の壁・床・天井に生えるサンゴや海藻。表面の決まった場所に、決まった形で生やす（区画をまたいでも切れない） */
const WC_P=[[176,92,96],[190,128,84],[132,112,150],[104,140,150],[170,150,96],[150,86,120],[96,134,104]];
function wallCoral(g,tx,ty){const X0=tx*TS,Y0=ty*TS,MG=34;if(Y0+TS<300)return;
  for(let y=Math.max(2,Y0-MG);y<Math.min(WH-2,Y0+TS+MG);y++)for(let x=Math.max(2,X0-MG);x<Math.min(WW-2,X0+TS+MG);x++){
    const p=y*WW+x;if(!M[p]||DT[p]>1)continue;const hh=h1(x*7919+y*104729);if(hh>.0105)continue;
    let nx=0,ny=0;if(!M[p-WW])ny=-1;else if(!M[p-1])nx=-1;else if(!M[p+1])nx=1;else if(!M[p+WW])ny=1;else continue;
    const rg=y<1700?'pro':regionAt(x,y);if(rg==='temple'||rg==='garden')continue;
    if(ny===1&&hh>.0045)continue;/* 天井にはあまり生やさない */
    const r=h1(x*31+y*17+5),r2=h1(x*13+y*29+9),kind=Math.floor(r*8),pal=WC_P[Math.floor(r2*WC_P.length)],th=TH[rg],rk=th.rock||rockCol(y),lum=clamp((rk[0]+rk[1]+rk[2])/3/110,.55,1.15);
    const sx=x+nx-X0,sy=y+ny-Y0,a0=Math.atan2(ny,nx),c1=`rgb(${pal[0]*lum|0},${pal[1]*lum|0},${pal[2]*lum|0})`,c2=`rgb(${pal[0]*lum*.62|0},${pal[1]*lum*.62|0},${pal[2]*lum*.66|0})`,c3=`rgb(${Math.min(255,pal[0]*lum*1.28)|0},${Math.min(255,pal[1]*lum*1.28)|0},${Math.min(255,pal[2]*lum*1.28)|0})`;
    const px=(u,v,c)=>{g.fillStyle=c;g.fillRect(Math.round(u),Math.round(v),1,1)},ln=(u,v,a,len,c,cap)=>{let eu=u,ev=v;for(let k=0;k<len;k++){eu=u+Math.cos(a)*k;ev=v+Math.sin(a)*k;px(eu,ev,c);if(cap&&k===len-1)px(eu,ev,c3)}return[eu,ev]};
    if(kind===0){const tr=(u,v,a,len,d)=>{const[eu,ev]=ln(u,v,a,len,d<2?c2:c1,d>=3);if(d<3){tr(eu,ev,a-.5-r2*.25,len*.7,d+1);tr(eu,ev,a+.48+r2*.25,len*.68,d+1)}};tr(sx,sy,a0,6+r2*6,0)}
    else if(kind===1){const N=9,Lr=8+r2*7,sp=1.1;for(let i=0;i<N;i++)ln(sx,sy,a0+(i/(N-1)-.5)*sp,Lr,i%2?c1:c2);for(let rr=4;rr<Lr;rr+=3)for(let i=0;i<N-1;i++){const m=a0+((i+.5)/(N-1)-.5)*sp;px(sx+Math.cos(m)*rr,sy+Math.sin(m)*rr,c3)}}
    else if(kind===2){const n=3+(r2*3|0);for(let i=0;i<n;i++){const o=(i-(n-1)/2),aa=a0+o*.38,L=4+((r2*97+i*31)%6)+(i%2)*3;for(let k=0;k<L;k++){const u=sx+Math.cos(aa)*k-Math.sin(a0)*o*.5,v=sy+Math.sin(aa)*k+Math.cos(a0)*o*.5;px(u,v,c1);px(u-Math.sin(a0)*.9,v+Math.cos(a0)*.9,c2);if(k===L-1)px(u,v,c3)}}}
    else if(kind===3){const L=3+r2*4,[eu,ev]=ln(sx,sy,a0,L,c2),wd=5+r2*6;for(let k=-wd;k<=wd;k++){const u=k/wd,off=-(u*u)*2,uu=eu-Math.sin(a0)*k+Math.cos(a0)*off,vv=ev+Math.cos(a0)*k+Math.sin(a0)*off;px(uu,vv,c1);px(uu-Math.cos(a0),vv-Math.sin(a0),k%2?c2:c1);if(Math.abs(k)>wd*.7)px(uu,vv,c3)}}
    else if(kind===4){const rad=3+r2*6;for(let i=-rad;i<=rad;i++)for(let j=0;j<=rad;j++){if(i*i+j*j>rad*rad)continue;const gr=(i*3+j*5+Math.floor(r*40))%7===0;px(sx-Math.sin(a0)*i+Math.cos(a0)*j,sy+Math.cos(a0)*i+Math.sin(a0)*j,gr?c2:(j>rad*.65?c3:c1))}}
    else if(kind===5){const n=3+(r2*4|0);for(let i=0;i<n;i++){const L=4+((r2*131+i*17)%7),o=(i-(n-1)/2)*2.7;for(let k=0;k<L;k++){const u=sx+Math.cos(a0)*k-Math.sin(a0)*o,v=sy+Math.sin(a0)*k+Math.cos(a0)*o;px(u,v,c1);px(u-Math.sin(a0)*1,v+Math.cos(a0)*1,c2);if(k===L-1){px(u+Math.cos(a0),v+Math.sin(a0),c2);px(u,v,c3)}}}}
    else if(kind===6){let u=sx,v=sy,a=a0;const L=12+r2*12;for(let k=0;k<L;k++){a+=(r2-.5)*.07;u+=Math.cos(a);v+=Math.sin(a);px(u,v,c1);if(k%5===3&&k<L-4)ln(u,v,a+(k%10<5?.8:-.8),3,c2)}}
    else{for(let i=-2;i<=2;i++){const L=5+r2*6+(2-Math.abs(i))*1.5;let u=sx,v=sy;for(let k=0;k<L;k++){const a=a0+i*.2+Math.sin(k*.5+i)*.07;u+=Math.cos(a);v+=Math.sin(a);px(u,v,k%4===0?c2:c1)}}}}}
function genTile(tx,ty){const c=mk(TS,TS),g=c.getContext('2d'),im=g.createImageData(TS,TS),d=im.data;
  for(let yy=0;yy<TS;yy++){const y=ty*TS+yy;if(y>=WH)break;for(let xx=0;xx<TS;xx++){const x=tx*TS+xx;if(x>=WW)break;const p=y*WW+x;if(!M[p])continue;
    const dd=DT[p],top=(y>0&&!M[p-WW])||(y>1&&!M[p-2*WW]),rg=y<1700?'pro':regionAt(x,y),th=TH[rg],b=BAY[(y&3)*4+(x&3)];
    let c0,m;
    if(rg==='temple'){// 石組み（壁の奥まで）
      const row=Math.floor(y/7),off=(row%2)*9,bx=(x+off)%18,by=y%7,mort=bx===0||by===0,face=dd<=1,ch=h2(Math.floor((x+off)/18),row);
      c0=th.rock;m=mort?.45:(.72+ch*.22+(n2(x*.3,y*.3)-.5)*.12);if(face&&!mort)m=1.28;if(face&&mort)m=.6;if(top&&dd<=2&&!mort)m=1.15;
      if(ch>.93&&!mort&&dd<=3)m*=.7;// ひび
      if(ch>.975&&!mort&&dd<=2)m*=.38;/* 欠けたレンガ */ if(dd>2&&dd<=10&&ch<.05&&!mort)m*=.5;/* 壁の中の目地の影 */ if(top&&dd<=1&&h2(x,y)>.82)m*=.45;/* 縁の欠け */
      if(dd>10)m*=.82;
    }else{
      const nv=f2(x*.07,y*.07)*.75+n2(x*.35,y*.35)*.25+(b-.5)*.18;m=nv<.42?.58:nv<.58?.76:.93;
      c0=th.rock||rockCol(y);
      if(rg==='canyon'){const band=Math.sin(y*.18+f2(x*.01,y*.01)*6);m*=band>.6?1.1:band<-.5?.8:.95}
      else if(Math.sin(y*.42+f2(x*.025,y*.025)*9)>.9&&dd>1)m*=.6;
      if(rg==='storm'&&f2(x*.05,y*.05)>.7)m*=1.15;
      if(dd<=1)m=Math.max(m,1.1);
      if(top&&dd<=2){c0=y<540?[66,104,62]:(th.sed||sedCol(y));m=dd<=1?1.12:.92}}
    if(rg!=='temple'){if(dd>5)m*=.62;if(dd>9)m*=.6}
    const q=p-(ty*TS*WW+tx*TS),i=(yy*TS+xx)*4;d[i]=c0[0]*m;d[i+1]=c0[1]*m;d[i+2]=c0[2]*m;d[i+3]=255}}
  g.putImageData(im,0,0);
  wallCoral(g,tx,ty);
  // 骨などの焼き付け
  for(const f of decoT)if(f.x0<(tx+1)*TS&&f.x1>tx*TS&&f.y0<(ty+1)*TS&&f.y1>ty*TS)f.draw(g,tx*TS,ty*TS);
  return c}
function terrain(ctx){const tx0=Math.floor(cx/TS),ty0=Math.floor(cy/TS),tx1=Math.floor((cx+W-1)/TS),ty1=Math.floor((cy+H-1)/TS);
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){if(tx<0||ty<0||tx*TS>=WW||ty*TS>=WH)continue;const k=tx+','+ty;let c=tcache.get(k);
    if(!c){if(tileBusy())continue;c=genTile(tx,ty);tcache.set(k,c);if(tcache.size>60){const f=tcache.keys().next().value;tcache.delete(f)}}else{tcache.delete(k);tcache.set(k,c)}
    ctx.drawImage(c,tx*TS-cx,ty*TS-cy)}}
const topAt=x=>{for(let y=2150;y<2700;y++)if(M[y*WW+(x|0)])return y;return 2700};
function floorBelow(x,y){for(let k=0;k<600;k++)if(solidM(x,y+k))return y+k;return y+600}

/* 鯨の骨（序章の海の底） */
const boneGlow=[],bonePx=[];
function bset(x,y,c,g){x=Math.round(x);y=Math.round(y);bonePx.push(x,y,c[0],c[1],c[2]);if(g&&R()<.09)boneGlow.push([x,y,R()*6])}
const BONE=[200,194,174],BONED=[138,134,122];
const spineY=x=>topAt(x)-4-Math.sin((x-22)/74*Math.PI)*3;
for(let x=22;x<=96;x++){const y=spineY(x);if(x%4){bset(x,y,BONE,1);bset(x,y+1,BONED)}else bset(x,y,BONED);if(x%4===1)bset(x,y-1,BONE)}
for(let x0=34;x0<=82;x0+=5){const sy=spineY(x0),len=10+Math.sin((x0-30)/56*Math.PI)*12-(R()<.3?R()*8:0);
  for(let s=0;s<=1;s+=1/(len*1.6)){const rx=x0-s*s*9,ry=sy-Math.sin(s*Math.PI*.6)*len;bset(rx,ry,BONE,1);bset(rx+1,ry,BONED)}}
{const sy=spineY(96);for(let dx=0;dx<16;dx++){const tp=sy-(6-dx*.3);for(let y=Math.round(tp);y<=sy+1;y++)bset(96+dx,y,y===Math.round(tp)?BONE:(dx>3&&dx<6&&y>tp+1&&y<tp+4)?[30,28,34]:BONED,1)}for(let dx=0;dx<22;dx++)bset(96+dx,sy+2,BONED)}
decoT.push({x0:0,x1:140,y0:2300,y1:2600,draw:(g,ox,oy)=>{for(let k=0;k<bonePx.length;k+=5){g.fillStyle=`rgb(${bonePx[k+2]},${bonePx[k+3]},${bonePx[k+4]})`;g.fillRect(bonePx[k]-ox,bonePx[k+1]-oy,1,1)}}});

/* 水の色（深さ・エリア） */
const PF=.55;
const waterCol=wy=>lerpTable([[0,[72,152,192]],[260,[46,108,156]],[700,[34,76,126]],[1500,[32,66,120]],[2800,[30,58,112]]],wy);

/* ---------- 背景の層（奥ほどゆっくり動く） ---------- */
const BGL=[{f:.3,dk:.86,sc:.55},{f:.5,dk:.7,sc:.8},{f:.72,dk:.54,sc:1}],FGF=1.32,bgcache=new Map();
/* 水の側から一番近い岩までの距離（背景の岩を「壁から生やす」ために使う） */
const ADT=new Uint8Array(WW*WH);
for(let p=0;p<WW*WH;p++)ADT[p]=M[p]?0:120;
for(let y=0;y<WH;y++){const r=y*WW;for(let x=0;x<WW;x++){const p=r+x;if(!ADT[p])continue;let v=ADT[p];if(x>0&&ADT[p-1]+1<v)v=ADT[p-1]+1;if(y>0){if(ADT[p-WW]+1<v)v=ADT[p-WW]+1;if(x>0&&ADT[p-WW-1]+1<v)v=ADT[p-WW-1]+1;if(x<WW-1&&ADT[p-WW+1]+1<v)v=ADT[p-WW+1]+1}ADT[p]=v}}
for(let y=WH-1;y>=0;y--){const r=y*WW;for(let x=WW-1;x>=0;x--){const p=r+x;if(!ADT[p])continue;let v=ADT[p];if(x<WW-1&&ADT[p+1]+1<v)v=ADT[p+1]+1;if(y<WH-1){if(ADT[p+WW]+1<v)v=ADT[p+WW]+1;if(x<WW-1&&ADT[p+WW+1]+1<v)v=ADT[p+WW+1]+1;if(x>0&&ADT[p+WW-1]+1<v)v=ADT[p+WW-1]+1}ADT[p]=v}}
const adt=(x,y)=>{x=x|0;y=y|0;if(x<0||y<0||x>=WW||y>=WH)return 0;return ADT[y*WW+x]};
/* 背景の岩：手前の壁より奥の層ほど大きく張り出す（浮いた岩は作らない） */
const BGR=[46,30,15];
function bgReach(li,wx,wy){if(wy<200)return 0;const v=f2(wx*.011+li*7,wy*.011+li*3),h=f2(wx*.0045+li,wy*.0045),st=Math.round(v*3)/3;return BGR[li]*(.4+1.1*h)*(.55+.55*v+.35*st)+(n2(wx*.08,wy*.08)-.5)*3}
function bgShape(li,wx,wy,rg){return adt(wx,wy)<bgReach(li,wx,wy)?1:0}
/* 一番手前の層：洞窟の縁から少し奥にある岩の塊（縁の細い枠ではなく、岩の内側にある面）。縁からの距離はゆらがせる */
function fgShape(wx,wy,rg){if(wy>3540&&wy<3770&&wx>880&&wx<1150){const ex=(wx-1000)/120,ey=(wy-3652)/55;if(ex*ex+ey*ey<1)return 0}/* 小魚の通る細い道のまわりは、手前の岩でふさがない */if(wy<2400||wy>=WH||wx<0||wx>=WW)return 0;if(wx<720&&wy>3560&&wy<4760){/* 神殿：まっすぐな石組みの塊（6pxの格子に合わせて、直線の縁にする） */const qx=((wx/6)|0)*6+3,qy=((wy/6)|0)*6+3,pq=qy*WW+qx;if(M[(wy|0)*WW+(wx|0)]!==1||M[pq]!==1)return 0;return DT[pq]>=7+((h1(((qx/6)|0)*31+((qy/6)|0)*17)*3)|0)*3?1:0}const p=(wy|0)*WW+(wx|0);if(M[p]!==1)return 0;return DT[p]>=11+n2(wx*.022+31,wy*.022)*9?1:0}
/* 高さによる水の色の切り替わりをなめらかに：上下±160ほどの色を混ぜる */
function waterBlend(wx,wy){let r=0,g=0,b=0;for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){const y=clamp(wy+k*64,0,WH-1),x=clamp(wx+j*120,0,WW-1),c=TH[regionSoft(x,y)].water||waterCol(y);r+=c[0];g+=c[1];b+=c[2]}return[r/25,g/25,b/25]}
const TMG=56;/* 区画の上下の余白：草が区画の境で切れないように */
function bgTile(li,tx,ty){const WB=[],wbAt=(xx,yy,f)=>{const k=(yy>>3)*16+(xx>>3);return WB[k]||(WB[k]=waterBlend((tx*128+(xx>>3<<3)+4)/f,(ty*128+(yy>>3<<3)+4)/f))};const T=128,c=mk(T,T+TMG*2),g=c.getContext('2d'),im=g.createImageData(T,T),d=im.data,f=li<3?BGL[li].f:FGF,dk=li<3?BGL[li].dk:0,glow=[],tops=[],fs=[];
  const sh=li<3?(wx,wy)=>bgShape(li,wx,wy):(wx,wy)=>fgShape(wx,wy);
  for(let yy=0;yy<T;yy++)for(let xx=0;xx<T;xx++){const Lx=tx*T+xx,Ly=ty*T+yy,wx=Lx/f,wy=Ly/f;if(wy<0||wy>=WH)continue;if(li===3&&(wx<0||wx>=WW))continue;
    if(!sh(wx,wy))continue;const rg=regionSoft(clamp(wx,0,WW-1),wy),up=!sh(wx,(Ly-1)/f),dn=!sh(wx,(Ly+1)/f),i=(yy*T+xx)*4;
    if(li===3){const q=h1(Lx*5+Ly*9+3);let ddx=0,ddy=0;if(up)ddy=-1;else if(dn)ddy=1;else if(!sh((Lx-1)/f,wy))ddx=-1;else if(!sh((Lx+1)/f,wy))ddx=1;if((ddx||ddy)&&q>.955)fs.push([xx,yy,(wx<720&&wy>3560)?(((q*1000|0)%4<2)?9+((q*1000|0)%2):[0,3,4,6][(q*1000|0)%4]):(q*1000|0)%9,ddx,ddy,h1(Lx*13+Ly*7),wbAt(xx,yy,f),wx<720&&wy>3560])}
    if(up&&h1(Lx*7+Ly*13+li)>.86)tops.push([xx,yy,rg,1]);if(dn&&h1(Lx*11+Ly*5+li)>.93)tops.push([xx,yy,rg,-1]);if(!up&&!dn){const wl=!sh((Lx-1)/f,wy),wr=!sh((Lx+1)/f,wy);if((wl||wr)&&h1(Lx*3+Ly*19+li*7)>.935)tops.push([xx,yy,rg,wl?2:3])}
    if(li<3){const wc=wbAt(xx,yy,f),rim=up?1.22:(!sh(wx,(Ly-3)/f)?1.08:1),m=dk*rim*(.93+(BAY[(yy&3)*4+(xx&3)]-.5)*.08+(n2(wx*.06,wy*.06)-.5)*.14);d[i]=wc[0]*m;d[i+1]=wc[1]*m;d[i+2]=wc[2]*m;d[i+3]=255}
    else{const wc=wbAt(xx,yy,f);let k=.07;d[i]=wc[0]*k;d[i+1]=wc[1]*k;d[i+2]=wc[2]*k*1.25;d[i+3]=235}}
  g.putImageData(im,0,TMG);g.translate(0,TMG);
  if(li<3){// 背景の上に生えるもの：海藻・サンゴ・結晶・骨など（その層の色で）
    for(const[xx,yy,rg,dir]of tops){const wc=wbAt(xx,yy,f),m=dk*(dir>0?1.1:1),col=`rgb(${wc[0]*m|0},${wc[1]*m|0},${wc[2]*m|0})`,col2=`rgb(${wc[0]*m*1.25|0},${wc[1]*m*1.25|0},${wc[2]*m*1.25|0})`;g.fillStyle=col;
      const r=h1(xx*31+yy*17+li*5+tx*7+ty*3),sc=li===0?.6:li===1?.8:1;
      if(dir===1&&r>.8&&rg!=='temple'){const gc=[[120,255,210],[130,190,255],[255,170,130],[210,160,255]][(r*50|0)%4],L2=(7+r*13)*sc;g.fillStyle=col;for(let k=0;k<L2;k++)g.fillRect(xx+Math.sin(k*.2+r*9)*1.5,yy-k,1,1);}
      if(dir>1){const sd=dir===2?-1:1,L=(10+r*22)*sc;for(let k=0;k<L;k++){const x=xx+sd*(1+k*.35+Math.sin(k*.2+r*9)*1.2),y=yy-k*.9;g.fillRect(x,y,1,1);if(k%5===3)g.fillRect(x+sd*2,y+1,2,1)}if(r>.6)glow.push([xx+sd*(L*.35),yy-L*.9,[150,255,210],.35]);continue}
      if(dir<0){const L=(6+r*18)*sc;for(let k=0;k<L;k++)g.fillRect(xx+Math.sin(k*.3+r*9)*1,yy+k,1,1);if(r>.4)glow.push([xx,yy+L,rg==='lake'?[255,214,140]:[170,255,230],.5])}
      else if(rg==='forest'||rg==='lake'||rg==='maze'){const L=(14+r*40)*sc;for(let k=0;k<L;k++){const x=xx+Math.sin(k*.12+r*9)*k*.08;g.fillRect(x,yy-k,1,1);if(k%5===2){g.fillRect(x+(k%10<5?1:-2),yy-k,2,1)}}if(r>.55)glow.push([xx,yy-L,[150,255,210],.45])}
      else if(rg==='storm'){const L=(5+r*14)*sc;for(let k=0;k<L;k++){const w=Math.max(0,(L-k)/L*3);g.fillRect(xx-w/2,yy-k,w+1,1)}g.fillStyle=col2;g.fillRect(xx,yy-L,1,2);glow.push([xx,yy-L,[160,190,255],.6])}
      else if(rg==='garden'){const L=(4+r*9)*sc;for(let k=0;k<L;k++)g.fillRect(xx+(k>2?Math.sin(r*6)*.5:0),yy-k,1,1);glow.push([xx,yy-L,[255,120,90],.5])}
      else if(rg==='temple'){if(r>.5){const L=(16+r*22)*sc;g.fillRect(xx-2,yy-L,5,L);g.fillStyle=col2;g.fillRect(xx-3,yy-L,7,2)}}
      else if(rg==='canyon'){const L=(3+r*6)*sc;g.fillRect(xx-L,yy-1,L*2,1)}
      else{// 序章・海の底：枝サンゴとうちわ
        const L=(6+r*16)*sc;if(r<.5){for(let k=0;k<L;k++){g.fillRect(xx,yy-k,1,1);if(k>3&&k%4===0){const bl=(L-k)*.5;for(let j=0;j<bl;j++)g.fillRect(xx+(k%8===0?j:-j),yy-k-j*.6,1,1)}}}else{for(let a=-1.2;a<=1.2;a+=.18)for(let k=0;k<L*.8;k++)g.fillRect(xx+Math.sin(a)*k,yy-Math.cos(a)*k,1,1)}
        if(r>.7&&yy>0)glow.push([xx,yy-L,[160,220,255],.4])}}}
  c.glow=glow;c.fs=fs;return c}
/* 手前の岩の影：画面の左右の端だけに出し、中央に向かってディザで溶かす（本物の地形から浮いて見えないように） */
let fgS=null,fgM=null;
function drawFgEdge(ctx){if(!fgS||fgS.width!==W||fgS.height!==H){fgS=mk(W,H);fgM=mk(W,H);const g=fgM.getContext('2d'),im=g.createImageData(W,H),d=im.data;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const cen=Math.abs(x-W/2)/(W/2),keep=Math.max(0,Math.min(1,(cen-.5)/.4)),b=BAY[(y&3)*4+(x&3)];if(b>=keep){const i=(y*W+x)*4;d[i+3]=255}}
    g.putImageData(im,0,0)}
  const g=fgS.getContext('2d');g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);drawLayer0(g,3);g.globalCompositeOperation='destination-out';g.drawImage(fgM,0,0);g.globalCompositeOperation='source-over';ctx.drawImage(fgS,0,0)}
/* 一番手前の層：ぶつかる壁より奥（岩の内側）にだけ見せる。水の中には出さない */
let fgT=null,fgTg=null,fgMk=null,fgD=null,fgDg=null,FGS=[];
/* 手前の層の飾り：岩の塊のふちから、サンゴ・ウミユリ・イソギンチャク風のシルエットが生えて、ゆらゆら動く */
function fgDeco(g){const sw=(a,b,c)=>Math.sin(t*a+b+c),R2=Math.round;
  for(const it of FGS){const x0=it[0],y0=it[1],e=it[2];if(x0<-40||x0>W+40||y0<-40||y0>H+40)continue;const ty=e[2],dx=e[3],dy=e[4],r=e[5],wc=e[6],ph=r*9,a0=Math.atan2(dy,dx),col=`rgb(${wc[0]*.06|0},${wc[1]*.06|0},${wc[2]*.08|0})`;g.fillStyle=col;
    const px=(x,y)=>g.fillRect(R2(x),R2(y),1,1),
      ln=(x,y,a,len,w0)=>{let ex=x,ey=y;for(let k=0;k<len;k++){ex=x+Math.cos(a)*k;ey=y+Math.sin(a)*k;px(ex,ey);if(w0&&k<len*w0)px(ex+Math.sin(a),ey-Math.cos(a))}return[ex,ey]},
      bx=(a)=>a+sw(.7,ph,0)*.05;
    if(ty===0){/* 枝サンゴ（シカの角のように枝分かれ） */
      const tr=(x,y,a,len,d)=>{const sa=sw(.7,ph+d,len*.1)*.06*(4-d);const[ex,ey]=ln(x,y,a+sa,len,d<2?.5:0);if(d<3){const n=len>5?2:1;tr(ex,ey,a+sa-.55-r*.3,len*.68,d+1);tr(ex,ey,a+sa+.5+r*.3,len*.66,d+1);if(len>9&&r>.4)tr(ex,ey,a+sa+(r-.5)*.3,len*.55,d+1)}else{px(ex,ey)}};
      tr(x0,y0,a0,7+r*7,0)}
    else if(ty===1){/* ウミユリ：まっすぐな茎＋羽毛のある腕 */
      const L=5+r*8,[ex,ey]=ln(x0,y0,a0+sw(.8,ph,0)*.08,L,0);for(let i=-3;i<=3;i++){const aa=a0+i*.38+sw(1.2,ph+i,0)*.07,ln2=5+r*2-Math.abs(i)*.6;const[tx,ty2]=ln(ex,ey,aa,ln2,0);for(let j=1;j<ln2;j+=1.6){const bx2=ex+Math.cos(aa)*j,by2=ey+Math.sin(aa)*j;px(bx2+Math.sin(aa)*1.3,by2-Math.cos(aa)*1.3);px(bx2-Math.sin(aa)*1.3,by2+Math.cos(aa)*1.3)}}}
    else if(ty===2){/* 海藻のたば */
      for(let i=-2;i<=2;i++){const L=6+r*7+(2-Math.abs(i))*1.5;let x=x0,y=y0;for(let k=0;k<L;k++){const a=a0+i*.22+sw(1.1,ph+i*1.3,k*.3)*.09*(k/L+.3);x+=Math.cos(a);y+=Math.sin(a);px(x,y)}}}
    else if(ty===3){/* ウチワ（ヤギ）サンゴ：網目状の扇 */
      const Lr=9+r*8,sp=1.05,N=9,rows=[];for(let i=0;i<N;i++){const aa=a0+(i/(N-1)-.5)*sp+sw(.6,ph,0)*.04;ln(x0,y0,a0,3,0);ln(x0+Math.cos(a0)*3,y0+Math.sin(a0)*3,aa,Lr,0)}
      for(let rr=6;rr<Lr+3;rr+=3){for(let i=0;i<N-1;i++){const a1=a0+(i/(N-1)-.5)*sp,a2=a0+((i+1)/(N-1)-.5)*sp,m=(a1+a2)/2+sw(.6,ph,0)*.04;px(x0+Math.cos(a0)*3+Math.cos(m)*rr,y0+Math.sin(a0)*3+Math.sin(m)*rr)}}}
    else if(ty===4){/* 指サンゴ：太い指が何本も */
      const n=3+(r*3|0);for(let i=0;i<n;i++){const aa=a0+(i-(n-1)/2)*.42+sw(.5,ph+i,0)*.03,L=5+((r*97+i*31)%7)+(i%2)*3;for(let k=0;k<L;k++){const x=x0+Math.cos(aa)*k+Math.cos(a0+1.57)*(i-(n-1)/2)*.6,y=y0+Math.sin(aa)*k+Math.sin(a0+1.57)*(i-(n-1)/2)*.6,w=k>L-2?1:2;g.fillRect(R2(x),R2(y),(Math.abs(dy)?w:1),(Math.abs(dy)?1:w))}}}
    else if(ty===9){/* くずれたレンガの山 */
      const n=3+(r*3|0);for(let row=0;row<n;row++){const w=(n-row)*4+1;for(let k=-w;k<=w;k+=1){const bw=(k+row*3)%5===0;if(bw)continue;px(x0+Math.cos(a0+1.57)*k+Math.cos(a0)*row*3,y0+Math.sin(a0+1.57)*k+Math.sin(a0)*row*3)}for(let j=0;j<3;j++)for(let k=-w;k<=w;k++)px(x0+Math.cos(a0+1.57)*k+Math.cos(a0)*(row*3+j),y0+Math.sin(a0+1.57)*k+Math.sin(a0)*(row*3+j))}}
    else if(ty===10){/* 折れた石の柱：まっすぐで、先が欠けている */
      const w=3+(r*3|0),L=8+r*16;for(let k=-w;k<=w;k++){const top=L-(((k*7+((r*50)|0))%5)+Math.abs(k)%3);for(let j=0;j<top;j++){if(j%6===5&&k!==-w&&k!==w)continue;px(x0+Math.cos(a0+1.57)*k+Math.cos(a0)*j,y0+Math.sin(a0+1.57)*k+Math.sin(a0)*j)}}}
    else if(ty===5){/* 岩の穴からのぞいて、ゆっくりうごめくシルエットの生き物（ヒモムシ風） */
      let x=0,y=0,a=a0||-1.5708;const N=9+(r*6|0);for(let k=0;k<N;k++){a+=sw(.9,ph,k*.35)*.16;x+=Math.cos(a)*1.6;y+=Math.sin(a)*1.6;g.fillRect(R2(x0+x),R2(y0+y),2,k<N-2?2:1)}}
    else if(ty===6){/* ムチ（ウミカラマツ）：細く長くしなる */
      let x=x0,y=y0;const L=16+r*16,bend=(r-.5)*.05;let a=a0;for(let k=0;k<L;k++){a+=bend+sw(.55,ph,k*.12)*.012;x+=Math.cos(a);y+=Math.sin(a);px(x,y);if(k<L*.3)px(x+Math.sin(a),y-Math.cos(a));if(k>4&&k%6===0&&r>.3){ln(x,y,a+(k%12?.7:-.7),3,0)}}}
    else if(ty===7){/* テーブルサンゴ：柄の先に平らな傘 */
      const L=4+r*5,[ex,ey]=ln(x0,y0,a0,L,.5),wd=6+r*7;for(let k=-wd;k<=wd;k++){const u=k/wd,off=-(Math.abs(u)*Math.abs(u))*2.2;const x=ex+Math.cos(a0+1.57)*k+Math.cos(a0)*off,y=ey+Math.sin(a0+1.57)*k+Math.sin(a0)*off;px(x,y);if(Math.abs(k)%3!==1)px(x-Math.cos(a0)*1,y-Math.sin(a0)*1);if(Math.abs(k)>wd*.5&&k%2===0)px(x-Math.cos(a0)*2,y-Math.sin(a0)*2)}}
    else{/* 半球のサンゴ（脳サンゴ）と、オルガンパイプ状のサンゴ */
      if(r<.5){const rad=3+r*8;for(let i=-rad;i<=rad;i++)for(let j=0;j<=rad;j++){if(i*i+j*j>rad*rad)continue;if((i*3+j*5+((r*50)|0))%7===0)continue;const x=x0+Math.cos(a0+1.57)*i+Math.cos(a0)*j,y=y0+Math.sin(a0+1.57)*i+Math.sin(a0)*j;px(x,y)}}
      else{const n=3+(r*4|0);for(let i=0;i<n;i++){const L=5+((r*131+i*17)%8),o=(i-(n-1)/2)*2.8,aa=a0+(i-(n-1)/2)*.07;for(let k=0;k<L;k++){const x=x0+Math.cos(aa)*k+Math.cos(a0+1.57)*o,y=y0+Math.sin(aa)*k+Math.sin(a0+1.57)*o;px(x,y);if(k<L-1)px(x+Math.cos(a0+1.57)*2,y+Math.sin(a0+1.57)*2)}}}}}}
/* 神殿：通れない壁を、一番手前の暗い層として、壁の位置にそのまま重ねる（細い柱や薄い壁も、必ず暗いレンガの壁に見える） */
let tfC=null,tfG=null;
function templeFront(ctx){if(cx>=740||cy+H<=3540||cy>=4780)return;if(!tfC||tfC.width!==W||tfC.height!==H){tfC=mk(W,H);tfG=tfC.getContext('2d')}
  const im=tfG.createImageData(W,H),d=im.data;let any=false;
  for(let y=0;y<H;y++){const wy=cy+y;if(wy<3540||wy>=4780)continue;for(let x=0;x<W;x++){const wx=cx+x;if(wx<0||wx>=740)continue;const p=wy*WW+wx;if(M[p]!==1)continue;
    if(DT[p]<2){/* 壁の縁に生える飾り：本当の壁の縁に合わせて置く */const hq=h1(wx*7919+wy*104729);if(hq<.05){let nx=0,ny=0;if(!M[p-WW])ny=-1;else if(!M[p-1])nx=-1;else if(!M[p+1])nx=1;else if(!M[p+WW])ny=1;if(nx||ny){const r2=h1(wx*31+wy*17+5),tl=[9,10,9,10,0,3,4,6,2];FGS.push([x+nx,y+ny,[0,0,tl[(r2*tl.length)|0],nx,ny,h1(wx*13+wy*7),[330,420,460]]])}}continue}
    {/* 一番手前の黒い層：レンガの壁のさらに内側。8px格子に合わせたカクカクの形 */const qp=(((wy>>3)<<3)+4)*WW+(((wx>>3)<<3)+4),dq=M[qp]===1?DT[qp]:0;
      if(dq>=13){const i2=(y*W+x)*4,bv=h1(((wx>>4)*73856093)^((wy>>4)*19349663)),edge=(dq<16)?3:0;d[i2]=5+bv*4+edge;d[i2+1]=8+bv*5+edge;d[i2+2]=11+bv*5+edge;d[i2+3]=255;any=true;continue}}
    const row=Math.floor(wy/9),off=(row%2)*13,bxp=(wx+off)%26,mort=bxp===0||wy%9===0,ch=h1(Math.floor((wx+off)/26)*7+row*131),k=mort?.02:(.05+ch*.035)*(ch>.94?.5:1)*(DT[p]<=3?1.35:1),i=(y*W+x)*4;
    d[i]=100*k*3.6;d[i+1]=125*k*3.6;d[i+2]=140*k*3.6;d[i+3]=DT[p]<=2?150:236;any=true}}
  if(any){tfG.putImageData(im,0,0);ctx.drawImage(tfC,0,0)}}
function drawLayer(ctx,li){if(li<3)return drawLayer0(ctx,li);
  if(!fgT||fgT.width!==W||fgT.height!==H){fgT=mk(W,H);fgTg=fgT.getContext('2d',{willReadFrequently:true});fgD=mk(W,H);fgDg=fgD.getContext('2d',{willReadFrequently:true})}
  FGS.length=0;fgTg.globalCompositeOperation='source-over';fgTg.clearRect(0,0,W,H);drawLayer0(fgTg,3);
  const im=fgTg.getImageData(0,0,W,H),d=im.data;
  for(let y=0;y<H;y++){const wy=cy+y;if(wy<0||wy>=WH){for(let x=0;x<W;x++)d[(y*W+x)*4+3]=0;continue}
    for(let x=0;x<W;x++){const j=(y*W+x)*4+3;if(!d[j])continue;const wx=cx+x;if(wx>=0&&wx<WW&&M[wy*WW+wx]===1)continue;d[j]=0}}
  fgTg.putImageData(im,0,0);ctx.drawImage(fgT,0,0);
  if(!FGS.length)return;fgDg.clearRect(0,0,W,H);fgDeco(fgDg);
  const im2=fgDg.getImageData(0,0,W,H),e=im2.data;
  for(let y=0;y<H;y++){const wy=cy+y;if(wy<0||wy>=WH){for(let x=0;x<W;x++)e[(y*W+x)*4+3]=0;continue}
    for(let x=0;x<W;x++){const j=(y*W+x)*4+3;if(!e[j])continue;const wx=cx+x;if(wx>=0&&wx<WW){const p=wy*WW+wx;if(M[p]===1||ADT[p]<9)continue}e[j]=0}}
  fgDg.putImageData(im2,0,0);ctx.globalAlpha=.92;ctx.drawImage(fgD,0,0);ctx.globalAlpha=1}
/* 光る植物の光は、手前の岩や壁の裏にあるときは出さない（岩の向こうの光が透けて、提灯で照らすと消えて見えるのを防ぐ） */
function glowHidden(li,x,y){const wx=cx+x,wy=cy+y;if(wx>=0&&wx<WW&&wy>=0&&wy<WH&&M[(wy|0)*WW+(wx|0)])return true;
  for(let j=li+1;j<3;j++){const f=BGL[j].f,bx=(x-W/2)/f+cx+W/2,by=(y-H/2)/f+cy+H/2;if(bgShape(j,bx,by))return true}return false}
function drawLayer0(ctx,li){const T=128,f=li<3?BGL[li].f:FGF,ox=(cx+W/2)*f-W/2,oy=(cy+H/2)*f-H/2,tx0=Math.floor(ox/T),ty0=Math.floor((oy-TMG)/T),tx1=Math.floor((ox+W)/T),ty1=Math.floor((oy+H+TMG)/T);/* 上下の余白ぶんも読む：区画の外から伸びる草が途切れないように */
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){if(ty<0||(li===3&&tx<0))continue;const k=li+':'+tx+','+ty;let c=bgcache.get(k);if(!c){if(tileBusy())continue;c=bgTile(li,tx,ty);bgcache.set(k,c);if(bgcache.size>360){bgcache.delete(bgcache.keys().next().value)}}else{bgcache.delete(k);bgcache.set(k,c)}
    const sx=Math.round(tx*T-ox),sy=Math.round(ty*T-oy);ctx.drawImage(c,sx,sy-TMG);if(li===3&&c.fs)for(const e of c.fs)FGS.push([sx+e[0],sy+e[1],e])
    if(c.glow&&li<3){const fade=[.35,.5,.7][li];for(const gp of c.glow){const x=sx+gp[0],y=sy+gp[1];if(x<0||y<0||x>=W||y>=H)continue;if(glowHidden(li,x,y))continue;const k=(y*W+x)*3,a=gp[3]*fade*(.6+.4*Math.sin(t*1.3+gp[0]*.7+gp[1]));Eb[k]+=gp[2][0]*a;Eb[k+1]+=gp[2][1]*a;Eb[k+2]+=gp[2][2]*a}}}}

/* 表面の向き（植物を生やす場所）：64pxごとの帯に分けて持つ */
const UPB=[],SLB=[],SRB=[],EDB=[];for(let i=0;i<=WH>>6;i++){UPB.push([]);SLB.push([]);SRB.push([]);EDB.push([])}
for(let y=150;y<WH-1;y++){const r=y*WW,bk=y>>6;for(let x=2;x<WW-2;x++){const p=r+x;if(!M[p])continue;
  if(!M[p-WW]&&!M[p-2*WW])UPB[bk].push([x,y]);
  if(!M[p+1]&&!M[p+2])SLB[bk].push([x,y]);
  if(!M[p-1]&&!M[p-2])SRB[bk].push([x,y]);
  if(DT[p]===2&&y>1150)EDB[bk].push([x,y])}}
const ups=UPB,sL=SLB,sR=SRB,edge=EDB;
function pick(B,y0,y1,x0=0,x1=WW){for(let k=0;k<400;k++){const b=B[clamp(((y0+R()*(y1-y0))>>6),0,B.length-1)];if(!b.length)continue;const p=b[(R()*b.length)|0];if(p[1]>=y0&&p[1]<=y1&&p[0]>=x0&&p[0]<=x1)return p}return null}
function freeSpot(x0,x1,y0,y1){for(let k=0;k<300;k++){const x=x0+R()*(x1-x0),y=y0+R()*(y1-y0);if(!solid(x,y)&&!solid(x,y-8)&&!solid(x,y+8)&&!solid(x-8,y)&&!solid(x+8,y))return[x,y]}return[(x0+x1)/2,(y0+y1)/2]}
/* 実行中に地形をくり抜く（天井の崩落など）：距離の表と絵の区画を作り直す */
function carveNow(cxr,cyr,rx,ry){carveE(cxr,cyr,rx,ry,16,.03);const x0=Math.max(1,(cxr-rx-60)|0),x1=Math.min(WW-2,(cxr+rx+60)|0),y0=Math.max(1,(cyr-ry-60)|0),y1=Math.min(WH-2,(cyr+ry+60)|0);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const p=y*WW+x;DT[p]=M[p]?20:0;ADT[p]=M[p]?0:120}
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const p=y*WW+x;if(DT[p])DT[p]=Math.min(DT[p],DT[p-1]+1,DT[p-WW]+1,DT[p-WW-1]+1,DT[p-WW+1]+1);if(ADT[p])ADT[p]=Math.min(ADT[p],ADT[p-1]+1,ADT[p-WW]+1,ADT[p-WW-1]+1,ADT[p-WW+1]+1)}
  for(let y=y1;y>=y0;y--)for(let x=x1;x>=x0;x--){const p=y*WW+x;if(DT[p])DT[p]=Math.min(DT[p],DT[p+1]+1,DT[p+WW]+1,DT[p+WW+1]+1,DT[p+WW-1]+1);if(ADT[p])ADT[p]=Math.min(ADT[p],ADT[p+1]+1,ADT[p+WW]+1,ADT[p+WW+1]+1,ADT[p+WW-1]+1)}
  for(const k of [...tcache.keys()]){const[tx,ty]=k.split(',').map(Number);if((tx+1)*TS>x0&&tx*TS<x1&&(ty+1)*TS>y0&&ty*TS<y1)tcache.delete(k)}bgcache.clear()}
