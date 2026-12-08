/* ---------- ダイオウイカのブラッシュアップ（胴・頭・ヒレを、ドットの四角を感じさせない曲線で描く）----------
   ・胴と頭はひと続きの滑らかな輪郭（頭のふくらみ→くびれ→胴→先のとがり）
   ・ヒレはハート形で、泳ぐたびにうねってひらめく
   ・腕の付け根は頭の先端で隠す */
const GSQP=[[-18.2,1.4],[-17.4,2.7],[-15.6,3.7],[-13.2,4.05],[-11,3.9],[-9.4,3.3],[-7,3.9],[-3,5],[2,5.5],[8,4.9],[13,3.4],[17,1.6],[19.4,0]];
const GSQW=(()=>{const N=Math.round((22+19)/.1)+1,T=new Float32Array(N),P=GSQP;const cr=(a,b,c,d,u)=>.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u);
  for(let i=0;i<N;i++){const x=-19+i*.1;if(x<=P[0][0]||x>=P[P.length-1][0]){T[i]=0;continue}let j=0;while(j<P.length-2&&P[j+1][0]<x)j++;const u=(x-P[j][0])/(P[j+1][0]-P[j][0]);
    const a=P[Math.max(0,j-1)][1],b=P[j][1],c=P[j+1][1],d=P[Math.min(P.length-1,j+2)][1];T[i]=Math.max(0,cr(a,b,c,d,u))}return T})();
function gsqWAt(x){const i=(x+19)*10;if(i<0||i>=GSQW.length-1)return 0;const j=Math.floor(i),f=i-j;return GSQW[j]*(1-f)+GSQW[j+1]*f}
function gsqBody(Gd,gw,gh,ox,oy,sc,tt,pump,wk,sp,fp){
  const RP=wk?[[60,40,44],[110,70,70],[150,90,86],[190,140,130],[220,176,164]]:[[62,18,24],[104,36,34],[150,58,50],[196,104,88],[228,142,118]],SPc=wk?[90,60,60]:[86,24,26];
  const amp=.3+Math.min(1,sp)*.25,ph0=fp,bend=Math.sin(tt*1.3)*.8;
  const X0=Math.max(0,Math.floor(ox-18.6*sc)),X1=Math.min(gw-1,Math.ceil(ox+22*sc));
  for(let Y=0;Y<gh;Y++)for(let X=X0;X<=X1;X++){
    const u=(X-ox)/sc,v=(Y-oy)/sc,k=Math.max(0,(u+16)/36),dv=v-bend*k*k,ad=Math.abs(dv);let col=null;
    const w=gsqWAt(u)*(1+(u>-9?pump*.035:0));
    /* ヒレ：ハート形。泳ぐたびに前から後ろへ波打ち、上下の葉が少しずれてひらめく */
    if(u>2&&u<21){const F=u<13.5?7.2*Math.pow((u-2)/11.5,.9):7.2*Math.sqrt(Math.max(0,1-((u-13.5)/7)*((u-13.5)/7))),ph=ph0-u*.42,fl=1+amp*.45*Math.sin(ph+(dv<0?0:1.7)),fe=F*fl,edge=w+fe;
      if(fe>.25&&ad>w-.4&&ad<edge&&!(u>17.2&&ad<(u-17.2)*1.5)){const q=Math.min(1,(ad-w)/Math.max(.1,edge-w));let idx=Math.max(1,Math.min(4,Math.round(1.2+q*2.3)));
        if(dv<0){const a=Math.atan2(ad,u-2);if((a*7.5)%1<.2&&q>.1)idx=Math.max(1,idx-1)}if(q>.93)idx=1;col=RP[idx]}}
    /* 胴と頭 */
    if(w>0&&ad<=w){const e=dv/w;let idx=Math.max(0,Math.min(4,Math.floor((e+1)/2*4.3)));
      if(e>-.45&&e<-.28&&u>-5&&u<14)idx=Math.min(4,idx+1);if(Math.abs(u+9.3)<.2)idx=Math.max(0,idx-1);
      if((w-ad)*sc<1)idx=0;else if(u>-6){const hh=h2(Math.round(u*3),(v*2)|0);if(hh>.93)idx=-1}
      col=idx<0?SPc:RP[idx]}
    else if(u>-10.4&&u<-8.6&&dv>w-.2&&dv<w+1)col=RP[3];/* 漏斗 */
    if(col)Gd[Y*gw+X]=col}
  /* 目（頭の横に小さく） */
  const ex=-12.8,ey=-.8+bend*0;for(let Y=0;Y<gh;Y++)for(let X=Math.floor(ox+(ex-3)*sc);X<=Math.ceil(ox+(ex+3)*sc);X++){if(X<0||X>=gw)continue;const d=Math.hypot((X-ox)/sc-ex,(Y-oy)/sc-ey);if(d>2.2)continue;
    Gd[Y*gw+X]=d>1.7?[226,218,196]:d<.85?(Math.hypot((X-ox)/sc-ex,(Y-oy)/sc-ey)<.85?[8,8,12]:[8,8,12]):wk?[170,140,90]:[196,150,70]}
  const hx=Math.round(ox+(ex-.7)*sc),hy=Math.round(oy+(ey-.8)*sc);if(hx>=0&&hy>=0&&hx<gw&&hy<gh)Gd[hy*gw+hx]=[255,255,255]}
