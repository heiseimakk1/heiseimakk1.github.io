/* ---------- セーブ（端末に残す）----------
   ・オートセーブ：これまで「死んだとき戻る地点」(sv) を作っていた所で、そのまま端末にも書き込む
   ・さらに20秒ごとに、安全な時だけ今の場所を書き込む
   ・タイトルに「つづきから」、設定に「いまの場所でセーブ」「はじめから」を追加 */
const SAVEK='sya_save1';
function snapNow(){const P=host||soul;return{kind:host?host.kind:'angler',x:P.x,y:P.y,host:!!host,dir:host?host.dir:1,gim:saveGim(),frails:frails.filter(c=>!c.isWhale).map(c=>({...c})),weak:weak.on,maxSave:maxSave}}
function saveWrite(s){try{if(typeof escaping!=='undefined'&&escaping)return false;if(!s||!s.host)return false;localStorage.setItem(SAVEK,JSON.stringify({v:1,t:Date.now(),sv:s}));return true}catch(e){return false}}
function saveRead(){try{const o=JSON.parse(localStorage.getItem(SAVEK)||'null');if(o&&o.v===1&&o.sv&&typeof o.sv.x==='number'&&typeof o.sv.gim==='string')return o}catch(e){}return null}
function saveClearAll(){try{localStorage.removeItem(SAVEK)}catch(e){}}
/* 今までのセーブ地点づくり：そのとき端末にも保存する */
{const _sn=saveNow;saveNow=function(){_sn.apply(this,arguments);try{if(sv&&host&&!soul.timed){sv.maxSave=maxSave;saveWrite(sv)}}catch(e){}}}
/* クリアしたら続きのデータは消す（次は最初から） */
{const _u=update;let tk=0;update=function(dt){_u(dt);
  if(state==='ending'&&!saveClearAll.done){saveClearAll.done=true;saveClearAll()}
  if(state==='play'&&host&&!soul.timed&&(!BOSS||!BOSS.on)){tk+=dt;if(tk>20){tk=0;let near=false;for(const b of beasts){if(Math.hypot(b.x-host.x,b.y-host.y)<80){near=true;break}}if(!near)saveWrite(snapNow())}}}}
/* つづきから */
function continueGame(){if(state!=='title')return;const o=saveRead();if(!o)return;
  audioStart();const T=$('title');T.style.opacity=0;T.style.pointerEvents='none';const f=$('fade');f.style.transition='opacity .7s';f.style.opacity=1;
  setTimeout(()=>{T.style.display='none';sv=o.sv;maxSave=sv.maxSave||0;
    soul.on=true;soul.form=1;cutDone=true;cutDone2=true;it=14;joy.on=false;joy.x=joy.y=0;
    const sk=$('skip');if(sk)sk.style.display='none';const hud=$('hud');if(hud)hud.style.opacity=1;
    respawn()},760)}
(function(){
  const T=document.getElementById('title');if(!T)return;
  const css=document.createElement('style');css.textContent='#cont{position:relative;margin-top:22px;padding:10px 26px;background:rgba(10,24,44,.55);color:#cfe9ff;border:1px solid rgba(150,210,255,.55);border-radius:22px;font-size:15px;letter-spacing:.2em;box-shadow:0 0 14px rgba(80,150,255,.35);cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;transition:transform .1s,background .1s}#cont:active,#cont.dn{transform:scale(.95);background:rgba(30,60,100,.7)}#cont small{display:block;font-size:10px;letter-spacing:.08em;opacity:.7;margin-top:3px}';
  document.head.appendChild(css);
  const when=t=>{try{const d=new Date(t);return (d.getMonth()+1)+'/'+d.getDate()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)}catch(e){return ''}};
  const b=document.createElement('div');b.id='cont';b.style.display='none';T.appendChild(b);
  const o=saveRead();if(o){b.innerHTML='つづきから<small>'+when(o.t)+' のセーブ</small>';b.style.display='block'}
  b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b.classList.add('dn');try{tone(660,.2,.04,'sine',880)}catch(x){}});
  b.addEventListener('pointerup',e=>{e.preventDefault();e.stopPropagation();b.classList.remove('dn');continueGame()});
  b.addEventListener('pointercancel',()=>b.classList.remove('dn'));
  b.addEventListener('contextmenu',e=>e.preventDefault());
  /* 設定の「ゲーム」欄 */
  const t=document.getElementById('stTitle');if(!t)return;
  const mk=(id,txt)=>{const r=document.createElement('div');r.className='row';r.id=id;r.textContent=txt;t.parentNode.insertBefore(r,t);return r};
  const sv1=mk('stSaveNow','いまの場所でセーブ');
  const note=document.createElement('div');note.className='cap';note.style.cssText='text-transform:none;margin:-2px 0 8px';note.textContent='深く進むたびに自動でも保存されます。タイトルの「つづきから」で再開できます';t.parentNode.insertBefore(note,t);
  sv1.onclick=()=>{let msg;
    if(state!=='play'||!host||soul.timed||(BOSS&&BOSS.on)||(typeof escaping!=='undefined'&&escaping))msg='いまはセーブできません';
    else{saveNow();msg=saveWrite(snapNow())?'セーブしました':'セーブできませんでした'}
    sv1.textContent=msg;try{tone(msg==='セーブしました'?880:200,.2,.04,'sine',msg==='セーブしました'?1320:140)}catch(e){}
    setTimeout(()=>{sv1.textContent='いまの場所でセーブ'},2200)};
  const rs=mk('stReset','セーブを消して、はじめからにする');rs.classList.add('danger');
  let arm=0;rs.onclick=()=>{if(!arm){arm=1;rs.textContent='本当に消す？（もう一度押すと消えます）';setTimeout(()=>{arm=0;rs.textContent='セーブを消して、はじめからにする'},4000)}else{saveClearAll();location.reload()}};
  t.onclick=null;let arm2=0;t.onclick=()=>{if(!arm2){arm2=1;t.textContent='本当に戻る（セーブ済みの所から続けられます）';setTimeout(()=>{arm2=0;t.textContent='タイトルに戻る'},4000)}else location.reload()};
})();
