/* ---------- ふだんのプレイ：右下の円を長押しすると、細い線が0時から右回りに一周する（長押しで何かが起こると伝える）
   一周して魂が抜けたら、線は赤くなって、そのままじわっと消える（戻らない） ---------- */
{const a=$('abil');if(a&&!a.querySelector('.hg')){a.insertAdjacentHTML('beforeend',HG_SVG(2.8))}
 let p=0,lt=performance.now(),full=false,fullT=0;
 const loop=()=>{const n=performance.now(),dt=Math.min(.1,(n-lt)/1000);lt=n;
   if(a&&(full||p>0||(rp&&!rp.done))){const sv=a.querySelector('.hg');
     if(full){fullT+=dt;if(fullT>2.1){full=false;p=0;a.classList.remove('full','hold');a.style.opacity='';a.style.transition='';sv.style.transition='';hgSet(a,0)}}
     else if(rp&&rp.done&&p>.85){/* 一周した：赤くなって、じわっと消える */
       full=true;fullT=0;p=1;a.classList.remove('hold');a.classList.add('full');hgSet(a,1);
       setTimeout(()=>{if(!full)return;a.style.transition='opacity 1.7s ease-out';a.style.opacity=0;sv.style.transition='opacity 1.7s ease-out';sv.style.opacity=0},260)}
     else{const tg=(rp&&!rp.done&&host&&state==='play')?Math.min(1,Math.max(0,(n-rp.t-130)/570)):0;
       if(tg>=p)p=tg;else p=Math.max(tg,p-dt*2.4);
       hgSet(a,p);a.classList.toggle('hold',p>.004)}}
   requestAnimationFrame(loop)};
 requestAnimationFrame(loop)}
