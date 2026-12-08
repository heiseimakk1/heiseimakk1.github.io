/* ---------- 開発用ボタン（エリア・ボス・撃破から・エンディング・導魚・黄ヒント・大深海）は、公開版では隠す ----------
   見たいとき：アドレスの最後に「?dev」を付けて開く */
(function(){
  const dev=/[?&]dev\b/.test(location.search)||location.hash==='#dev';if(dev)return;
  const names=['エリア','ボス','撃破から','エンディング','導魚50','導魚色','黄ヒント','大深海'];
  const hide=()=>{for(const b of document.querySelectorAll('button')){if(names.includes((b.textContent||'').trim()))b.style.setProperty('display','none','important')}};
  hide();setTimeout(hide,0);setTimeout(hide,1500);
  new MutationObserver(hide).observe(document.body,{childList:true})})();
