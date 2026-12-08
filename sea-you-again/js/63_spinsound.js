/* ---------- ダイオウイカの回転攻撃に、乗り移る時と同じ「ボコボコ」という泡の音をつける（プレイヤーが操作する時も、敵の時も）---------- */
{const _u=update;update=function(dt){_u(dt);try{
  const P=host||soul,list=[];if(host&&host.grabT!==undefined&&typeof isSquid==='function'&&isSquid(host))list.push(host);for(const b of beasts)if(b.kind==='gsquid')list.push(b);
  for(const o of list){const on=o.grabT!==undefined&&o.grabT<.15;
    if(on&&!o._spSnd){o._spSnd=true;const d=P?Math.hypot(P.x-o.x,P.y-o.y):0,v=o===host?.55:.55*Math.max(0,1-d/320);if(v>.03&&typeof sfxOne==='function')sfxOne('bub',.4*v/.55,{lp:3500,cd:.3})}
    else if(!on&&o.grabT!==undefined&&o.grabT>.3)o._spSnd=false;else if(o.grabT===undefined)o._spSnd=false}}catch(e){}}}
