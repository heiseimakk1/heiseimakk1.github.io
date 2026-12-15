/* ---------- 設定（右上の歯車）：iPhoneの「設定」風のシート。サウンド・省電力・操作方法・タイトルへ戻る・クレジット ---------- */
(function(){
  const credit="Blue whale recording: NOAA PMEL Acoustics Program, https://www.pmel.noaa.gov/acoustics/multimedia.html (edited for the game). Humpback whale: MBARI_MARS, https://freesound.org/people/MBARI_MARS/sounds/496438/, CC BY 4.0 (edited: excerpted, filtered, faded, level-adjusted). Sperm whale: NOAA Fisheries, NEFSC Passive Acoustics Branch, 2023, https://www.fisheries.noaa.gov/national/science-data/sounds-ocean-mammals. Monster growls: felix.blume / ItsThatRoboGuy (CC0).";
  const css=document.createElement('style');css.textContent=`
#stBox{position:fixed;inset:0;z-index:70;display:none;background:rgba(0,0,0,.38);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Hiragino Sans","Hiragino Kaku Gothic ProN",system-ui,sans-serif;color:#fff;-webkit-font-smoothing:antialiased}
#stBox.open{display:block;animation:stFade .25s ease-out}
#stBox .sheet{position:absolute;left:0;right:0;bottom:0;top:calc(env(safe-area-inset-top,0px) + 28px);background:rgba(22,22,26,.94);-webkit-backdrop-filter:blur(30px) saturate(1.6);backdrop-filter:blur(30px) saturate(1.6);border-radius:26px 26px 0 0;overflow:auto;-webkit-overflow-scrolling:touch;padding:0 16px calc(env(safe-area-inset-bottom,0px) + 32px);box-shadow:0 -10px 40px rgba(0,0,0,.45);animation:stUp .38s cubic-bezier(.2,.9,.25,1)}
#stBox .bar{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:center;height:56px;margin:0 -16px 6px;background:linear-gradient(rgba(22,22,26,.98),rgba(22,22,26,.82));-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}
#stBox .bar b{font-size:17px;font-weight:600;letter-spacing:.01em}
#stBox .bar button{position:absolute;right:14px;top:11px;height:34px;padding:0 14px;border:0;border-radius:17px;background:rgba(120,120,128,.28);color:#fff;font:600 15px -apple-system,"Hiragino Sans",system-ui,sans-serif;cursor:pointer}
#stBox .cap{margin:22px 16px 7px;font-size:13px;letter-spacing:.02em;color:rgba(235,235,245,.55)}
#stBox .grp{background:rgba(58,58,62,.62);border-radius:14px;overflow:hidden}
#stBox .row{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:50px;padding:10px 16px;font-size:16px;position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent}
#stBox .row+.row::before{content:"";position:absolute;left:16px;right:0;top:0;height:.5px;background:rgba(255,255,255,.14)}
#stBox .row:active{background:rgba(255,255,255,.08)}
#stBox .row small{display:block;margin-top:2px;font-size:12.5px;line-height:1.35;color:rgba(235,235,245,.55)}
#stBox .sw{flex:none;width:51px;height:31px;border-radius:16px;background:rgba(120,120,128,.4);position:relative;transition:background .25s}
#stBox .sw::after{content:"";position:absolute;left:2px;top:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.35);transition:transform .25s cubic-bezier(.3,1.2,.4,1)}
#stBox .sw.on{background:#34c759}#stBox .sw.on::after{transform:translateX(20px)}
#stBox .row.danger{justify-content:center;color:#ff453a;font-weight:500}
#stBox .how{padding:6px 16px 12px;font-size:14.5px;line-height:1.75;color:rgba(255,255,255,.88)}
#stBox .how ul{margin:0;padding-left:1.15em}#stBox .how li{margin:6px 0}
#stBox .cr{margin:0 16px;font-size:11.5px;line-height:1.6;color:rgba(235,235,245,.38);word-break:break-all}
@keyframes stUp{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}@keyframes stFade{from{opacity:0}to{opacity:1}}`;
  document.head.appendChild(css);
  const coarse=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&innerWidth<900);
  const mob='<ul><li>画面の左半分：触れたまま動かすと、その方向へ進みます</li><li>画面の右半分：タップ<br>魂のとき → 光を放って、近くの命を引き寄せる<br>体に入っているとき → その体の特技<br>長押し → 体から出る</li></ul>',
        pc='<ul><li>移動：矢印キー または W A S D</li><li>スペースキー<br>魂のとき → 光を放って、近くの命を引き寄せる<br>体に入っているとき → その体の特技<br>押し続ける → 体から出る</li><li>マウス：左半分をドラッグで移動、右半分をクリックでも操作できます</li></ul>';
  const box=document.createElement('div');box.id='stBox';
  box.innerHTML='<div class="sheet"><div class="bar"><b>設定</b><button id="stX">完了</button></div>'
   /* 共通の並び（2026-12-15）：音→画面→操作→その他。全画面はPCだけ */
   +'<div class="cap">音</div><div class="grp"><div class="row" id="stSnd"><span>サウンド</span><i class="sw"></i></div></div>'
   +'<div class="cap">画面</div><div class="grp"><div class="row" id="stSave"><span>省電力モード<small>熱を抑えます。動きは少し粗くなります</small></span><i class="sw"></i></div>'
   +((!coarse&&document.documentElement.requestFullscreen)?'<div class="row" id="stFs"><span>全画面<small>Escで戻ります</small></span><i class="sw"></i></div>':'')+'</div>'
   +'<div class="cap">操作（'+(coarse?'スマホ':'PC')+'）</div><div class="grp" id="stCtl"><div class="how">'+(coarse?mob:pc)+'</div></div>'
   +'<div class="cap">その他</div><div class="grp"><div class="row danger" id="stTitle">タイトルに戻る</div></div>'
   +'<div class="cap">クレジット</div><div class="cr"></div></div>';
  box.querySelector('.cr').textContent=credit;document.body.appendChild(box);
  const g=document.getElementById('gear'),sn=document.getElementById('stSnd'),sv=document.getElementById('stSave'),tt=document.getElementById('stTitle');
  const sync=()=>{sn.querySelector('.sw').classList.toggle('on',!muted);sv.querySelector('.sw').classList.toggle('on',typeof SAVER!=='undefined'&&!!SAVER)};sync();
  const stop=e=>e.stopPropagation();for(const el of[g,box])for(const ev of['pointerdown','pointerup','click','touchstart'])el.addEventListener(ev,stop);
  g.onclick=()=>{box.classList.add('open');sync();tt.textContent='タイトルに戻る'};
  document.getElementById('stX').onclick=()=>{box.classList.remove('open')};
  box.addEventListener('click',e=>{if(e.target===box)box.classList.remove('open')});
  sn.onclick=()=>{document.getElementById('mute').click();sync()};
  const fs=document.getElementById('stFs');if(fs){const fsy=()=>fs.querySelector('.sw').classList.toggle('on',!!document.fullscreenElement);fsy();document.addEventListener('fullscreenchange',fsy);fs.onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}}
  sv.onclick=()=>{if(typeof setSaver==='function')setSaver(!SAVER);sync()};
  let arm=0;tt.onclick=()=>{if(!arm){arm=1;tt.textContent='本当に戻る（進行状況は消えます）';setTimeout(()=>{arm=0;tt.textContent='タイトルに戻る'},4000)}else location.reload()};
  /* タイトル画面では歯車を出さない */
  setInterval(()=>{g.style.display=(typeof state!=='undefined'&&state==='title')?'none':'flex'},300);
})();
