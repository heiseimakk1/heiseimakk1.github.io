const $=id=>document.getElementById(id);
const cv=$('c'),octx=cv.getContext('2d');
const WW=2400,WH=4800;
let W=180,H=320,SC=2,ac,ax,lc,lx,oImg,Eb,vig,ZM=1,ZMT=1,SLOW=1,vshake=0;/* ZM：画面の寄り引き（1より大きいと寄る、小さいと引く）。SLOW：スローモーション（1が通常） */
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function resize(){
  const iw=innerWidth,ih=innerHeight;
  SC=Math.max(1,Math.round(Math.min(iw/170,ih/290)))*ZM;
  W=Math.min(WW,Math.ceil(iw/SC));H=Math.ceil(ih/SC);
  cv.width=W;cv.height=H;cv.style.width=W*SC+'px';cv.style.height=H*SC+'px';
  cv.style.left=Math.floor((iw-W*SC)/2)+'px';cv.style.top=Math.floor((ih-H*SC)/2)+'px';
  ac=mk(W,H);ax=ac.getContext('2d',{willReadFrequently:true});
  lc=mk(W,H);lx=lc.getContext('2d',{willReadFrequently:true});
  oImg=octx.createImageData(W,H);Eb=new Float32Array(W*H*3);vig=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=(x/W-.5)*1.6,dy=(y/H-.5)*1.4;vig[y*W+x]=Math.max(.45,1-.5*(dx*dx+dy*dy))}
}
resize();addEventListener('resize',resize);
let zmTick=0;function zoomUpdate(){if(Math.abs(ZMT-ZM)<.001)return;if(++zmTick<4)return;zmTick=0;const nz=Math.round((ZM+clamp(ZMT-ZM,-.05,.05))*100)/100;ZM=nz;resize()}

/* ---------- 乱数とノイズ ---------- */
let seed=20261202;
function R(){seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function h1(n){n=Math.imul(n^61^(n>>>16),9);n^=n>>>4;n=Math.imul(n,0x27d4eb2d);n^=n>>>15;return(n>>>0)/4294967296}
function n1(x){const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return h1(i)*(1-u)+h1(i+1)*u}
const h2=(x,y)=>h1(Math.imul(x,374761393)^Math.imul(y,668265263));
function n2(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);const a=h2(i,j),b=h2(i+1,j),c=h2(i,j+1),d=h2(i+1,j+1);return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy}
const f1=x=>n1(x)*.55+n1(x*2.03+17)*.3+n1(x*4.1+41)*.15;
const f2=(x,y)=>n2(x,y)*.55+n2(x*2.1+5,y*2.1+9)*.3+n2(x*4.3+11,y*4.3+3)*.15;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
function hsl(h,s,l){h=((h%360)+360)%360/60;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h%2-1)),m=l-c/2;let r,g,b;
  if(h<1)[r,g,b]=[c,x,0];else if(h<2)[r,g,b]=[x,c,0];else if(h<3)[r,g,b]=[0,c,x];else if(h<4)[r,g,b]=[0,x,c];else if(h<5)[r,g,b]=[x,0,c];else[r,g,b]=[c,0,x];
  return[(r+m)*255,(g+m)*255,(b+m)*255]}
function lerpTable(T,v){if(v<=T[0][0])return T[0][1];for(let k=0;k<T.length-1;k++)if(v<=T[k+1][0]){const t=(v-T[k][0])/(T[k+1][0]-T[k][0]);return mix(T[k][1],T[k+1][1],t)}return T[T.length-1][1]}

