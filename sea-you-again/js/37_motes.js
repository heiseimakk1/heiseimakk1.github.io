/* ---------- 光に照らされて浮かぶ細かいちり（マリンスノー）：光の届く所だけがきらめいて、光の広がりと奥行きが見える ---------- */
const MOTE=[];for(let i=0;i<110;i++)MOTE.push({bx:R()*180,by:R()*180,vx:(R()-.5)*.5,vy:.25+R()*.7,ph:R()*6,z:R()});
function moteDraw(){const P=host||soul;if(!P||state==='title')return;const T=180,dp=P.y>500?1:.25;if(dp<=0)return;
  const lc=host?[170,215,255]:(typeof SOULC!=='undefined'?mix(SOULC,[255,255,255],.35):[200,235,255]);
  for(const m of MOTE){const sw=Math.sin(t*.4+m.ph)*3;let x=((m.bx+m.vx*t*4+sw)%T+T)%T,y=((m.by+m.vy*t*4)%T+T)%T;
    x+=T*Math.round((P.x-x)/T);y+=T*Math.round((P.y-y)/T);
    const d=Math.hypot(x-P.x,y-P.y);if(d>74)continue;const wxm=Math.round(x),wym=Math.round(y);if(solidM(wxm,wym))continue;
    const f=Math.pow(1-d/74,1.6),tw=.45+.55*Math.max(0,Math.sin(t*(1.2+m.z*1.6)+m.ph*3)),a=f*tw*dp*(.35+.5*m.z);
    if(a<.03)continue;eP(wxm,wym,lc,a*.85);if(m.z>.82&&a>.18)eP(wxm+1,wym,lc,a*.3)}}
{const _pd=pulseDraw;pulseDraw=function(){_pd();try{moteDraw()}catch(e){}}}
