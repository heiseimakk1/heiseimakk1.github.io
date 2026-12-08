/* ---------- お試し版用：エリア移動（左上の「エリア」ボタン／URLの ?area=名前） ---------- */
const WARPS=[
  ['sea','海面（はじまり）',150,230,0],['angler','最初のアンコウ',84,980,1],['bottom','海の底（序盤）',300,2000,1],['mendako','メンダコ・怪魚のあたり',400,2370,1],
  ['pre','深海の水面の手前',660,2400,1],['lake0','深海の水面の下',660,3260,1],['lake','湖',600,3350,1],['forest','ゆらぎの森',1000,3450,1],
  ['canyon','峡谷',1650,3450,1],['maze','迷路',1150,3900,1],['storm','嵐のエリア',2000,3850,1],['garden','鯨骨の庭',1300,4300,1],['volc','鯨骨の庭の底（火山への道）',1300,4730,1],['temple','神殿',360,4100,1]];
function warpTo(x,y,withHost){
  if(typeof audioStart==='function')audioStart();
  const ti=$('title');if(ti){ti.style.opacity=0;ti.style.pointerEvents='none';ti.style.display='none'}const f=$('fade');if(f){f.style.transition='opacity .4s';f.style.opacity=0}
  const sk=$('skip');if(sk)sk.style.display='none';const hud=$('hud');if(hud)hud.style.opacity=1;
  const[fx,fy]=y>300?freeSpot(x-40,x+40,y-40,y+40):[x,y];
  soul.on=true;soul.form=1;state='play';cutDone=true;it=14;joy.on=false;joy.x=joy.y=0;
  G.descended=fy>LAKE_Y;
  if(host){host=null}
  soul.x=fx;soul.y=fy;soul.vx=soul.vy=0;soul.timed=false;
  if(withHost){host=newHost(fx,fy,1,0,SOULC.slice(),1,'angler');$('abil').classList.add('on')}
  camX=clamp(fx-W/2,0,WW-W);camY=clamp(fy-H*.42,-26,WH-H)}
(function(){
  const css=document.createElement('style');css.textContent='#wpBtn{position:fixed;top:10px;left:10px;z-index:60;background:rgba(10,20,40,.72);color:#cfe;border:1px solid rgba(160,220,255,.4);border-radius:14px;padding:6px 12px;font-size:13px}#wpBox{position:fixed;inset:0;z-index:61;background:rgba(2,6,14,.9);display:none;overflow:auto;padding:54px 16px 24px}#wpBox button{display:block;width:100%;margin:0 0 8px;padding:12px;background:rgba(40,80,120,.5);color:#fff;border:1px solid rgba(160,220,255,.35);border-radius:10px;font-size:15px;text-align:left}#wpBox .x{position:fixed;top:10px;right:12px;width:auto;display:inline-block}';document.head.appendChild(css);
  const b=document.createElement('button');b.id='wpBtn';b.textContent='エリア';document.body.appendChild(b);
  const hb=document.createElement('button');hb.textContent='黄ヒント';hb.style.cssText='position:fixed;top:46px;left:160px;z-index:60;background:rgba(40,34,8,.75);color:#fe9;border:1px solid rgba(255,220,100,.5);border-radius:14px;padding:6px 12px;font-size:13px';hb.onclick=e=>{e.stopPropagation();HF.force=true;HF.on=false;HF.allowOpt=true};document.body.appendChild(hb);
  const box=document.createElement('div');box.id='wpBox';
  const cl=document.createElement('button');cl.className='x';cl.textContent='閉じる';box.appendChild(cl);
  for(const[k,name,x,y,h]of WARPS){const e=document.createElement('button');e.textContent=name+'　（'+k+'）';e.onclick=ev=>{ev.stopPropagation();box.style.display='none';warpTo(x,y,h)};box.appendChild(e)}
  /* ボス戦へすぐ飛ぶ（開発用） */
  const bb=document.createElement('button');bb.id='wpBoss';bb.textContent='ボス';bb.style.cssText='position:fixed;top:10px;left:84px;z-index:60;background:rgba(40,10,20,.72);color:#fcd;border:1px solid rgba(255,160,160,.4);border-radius:14px;padding:6px 12px;font-size:13px';document.body.appendChild(bb);
  for(const ev of['pointerdown','pointerup','click','touchstart'])bb.addEventListener(ev,e=>e.stopPropagation());
  bb.onclick=()=>{warpTo(HC[0],3860,1);try{G.doors.D3.open=1}catch(e){}BOSS.done=false;BOSS.phase=1;BOSS.lit=false;BOSS.stun=0;BOSS.on=false;BOSS.mode='hide';try{hallEnsure()}catch(e){}setTimeout(()=>{if(!BOSS.on)bossStart()},700)};
  /* ボスを倒した瞬間から、クリア後の演出を通して見る（開発用） */
  const db=document.createElement('button');db.id='wpDef';db.textContent='撃破から';db.style.cssText='position:fixed;top:10px;left:270px;z-index:60;background:rgba(40,10,40,.72);color:#fef;border:1px solid rgba(255,160,255,.4);border-radius:14px;padding:6px 12px;font-size:13px';document.body.appendChild(db);
  for(const ev of['pointerdown','pointerup','click','touchstart'])db.addEventListener(ev,e=>e.stopPropagation());
  db.onclick=()=>{warpTo(HC[0],3860,1);try{G.doors.D3.open=1}catch(e){}BOSS.done=false;BOSS.phase=1;BOSS.lit=true;BOSS.on=false;BOSS.mode='hide';try{hallEnsure()}catch(e){}
    setTimeout(()=>{if(!BOSS.on)bossStart()},700);setTimeout(()=>{BOSS.phase=3;BOSS.mode='circle';BOSS.mt=0;BOSS.stun=1;bossHit()},1800)};
  /* クリア後のムービー（エンディング）だけをすぐ見る（開発用） */
  const eb=document.createElement('button');eb.id='wpEnd';eb.textContent='エンディング';eb.style.cssText='position:fixed;top:10px;left:158px;z-index:60;background:rgba(40,40,10,.72);color:#ffe;border:1px solid rgba(255,230,160,.4);border-radius:14px;padding:6px 12px;font-size:13px';document.body.appendChild(eb);
  for(const ev of['pointerdown','pointerup','click','touchstart'])eb.addEventListener(ev,e=>e.stopPropagation());
  eb.onclick=()=>{warpTo(HC[0],3860,0);BOSS.done=false;BOSS.on=false;setTimeout(()=>{beginEscape();possess(WHALE,false)},500)};
  document.body.appendChild(box);
  const stop=e=>e.stopPropagation();for(const el of[b,box])for(const ev of['pointerdown','pointerup','click','touchstart'])el.addEventListener(ev,stop);
  b.onclick=()=>{box.style.display='block'};cl.onclick=()=>{box.style.display='none'};
  /* URLから直接：?area=forest（またはURL末尾の #forest） */
  const q=(location.search.match(/[?&]area=([\w-]+)/)||location.hash.match(/#(?:area=)?([\w-]+)/)||[])[1],w=q&&WARPS.find(a=>a[0]===q);
  if(w)setTimeout(()=>warpTo(w[2],w[3],w[4]),900)})();
/* お試し版用：導魚を全50匹ついてくる状態にする（左上の「導魚50」ボタン／URLの &fish=50） */
(function(){const give=n=>{const P=host||soul;FF.fish.forEach((f,i)=>{f.found=i<n;if(f.found){f.x=P.x-6+R()*12;f.y=P.y-6+R()*12;f.vx=f.vy=0}});
    /* 祭壇の15匹ぶんも付ける */G.sockets.forEach(s=>s.filled=true)};
  const b=document.createElement('button');b.id='wpFish';b.textContent='導魚50';b.style.cssText='position:fixed;top:46px;left:10px;z-index:60;background:rgba(10,30,40,.72);color:#cef;border:1px solid rgba(160,230,255,.4);border-radius:14px;padding:6px 12px;font-size:13px';document.body.appendChild(b);
  b.onclick=e=>{e.stopPropagation();if(typeof audioStart==='function')audioStart();give(35)};
  const q=(location.search.match(/[?&]fish=(\d+)/)||[])[1];if(q)setTimeout(()=>{give(35)},1200)})();

/* お試し版用：導魚の色パネル（左上「導魚色」） */
(function(){const C=()=>FF.col,save=()=>{try{localStorage.setItem('seaYouAgain_fishcolor',JSON.stringify(FF.col))}catch(e){}};
  const b=document.createElement('button');b.id='wpFishCol';b.textContent='導魚色';b.style.cssText='position:fixed;top:46px;left:84px;z-index:60;background:rgba(10,30,40,.72);color:#cef;border:1px solid rgba(160,230,255,.4);border-radius:14px;padding:6px 12px;font-size:13px';document.body.appendChild(b);
  const box=document.createElement('div');box.style.cssText='position:fixed;top:84px;left:10px;z-index:62;background:rgba(8,18,30,.9);color:#cde;border:1px solid rgba(160,220,255,.35);border-radius:12px;padding:10px 12px;font-size:13px;display:none;width:230px';
  box.innerHTML='<div style="margin-bottom:6px">色のモード</div><select id="fcMode" style="width:100%;margin-bottom:8px;font-size:14px"><option value="rainbow">にじ色（今まで）</option><option value="var">同じ色＋少しふれ幅</option><option value="single">全部同じ色</option><option value="two">2色（交互）</option><option value="warm">あたたかい色いろいろ</option><option value="cool">つめたい色いろいろ</option></select>'+
   '<div>色あい <span id="fcH"></span></div><input id="fcHue" type="range" min="0" max="359" style="width:100%"><div>あざやかさ <span id="fcS"></span></div><input id="fcSat" type="range" min="0" max="100" style="width:100%"><div>あかるさ <span id="fcV"></span></div><input id="fcVal" type="range" min="30" max="100" style="width:100%"><div>ふれ幅 <span id="fcR"></span></div><input id="fcSpr" type="range" min="0" max="200" style="width:100%"><div style="margin-top:8px;border-top:1px solid #fff3;padding-top:6px">50匹そろった時の画面の明るさ（エリアごと）<br><span style="opacity:.7;font-size:11px">あんこうのフラッシュ＝約160。場所の境目はなめらかにつながります</span></div><select id="fcArea" style="width:100%;margin:4px 0;font-size:14px">'+FF_AREAS.map(a=>'<option value="'+a[0]+'">'+a[1]+'</option>').join('')+'</select><button id="fcHere" style="width:100%;margin-bottom:4px;font-size:12px">いま居る場所を選ぶ</button><div><span id="fcAN"></span> <span id="fcA"></span></div><input id="fcAmb" type="range" min="0" max="200" style="width:100%"><div style="margin-top:6px;opacity:.7;font-size:11px">「同じ色＋ふれ幅」「全部同じ色」「2色」で色あい・あざやかさ・あかるさが効きます</div>';
  document.body.appendChild(box);['pointerdown','touchstart','mousedown'].forEach(ev=>box.addEventListener(ev,e=>e.stopPropagation()));
  const $$=id=>document.getElementById(id),sync=()=>{$$('fcMode').value=C().mode;$$('fcHue').value=C().hue;$$('fcSat').value=C().sat*100;$$('fcVal').value=C().val*100;$$('fcH').textContent=C().hue;$$('fcS').textContent=Math.round(C().sat*100);$$('fcV').textContent=Math.round(C().val*100);$$('fcSpr').value=(C().spread===undefined?1:C().spread)*100;$$('fcR').textContent=Math.round((C().spread===undefined?1:C().spread)*100);const ar=$$('fcArea').value,A=ffAmbOf(ar);$$('fcAmb').value=A*100;$$('fcA').textContent=Math.round(A*100);$$('fcAN').textContent=$$('fcArea').selectedOptions[0].textContent};
  const apply=()=>{FF.col.mode=$$('fcMode').value;FF.col.hue=+$$('fcHue').value;FF.col.sat=+$$('fcSat').value/100;FF.col.val=+$$('fcVal').value/100;FF.col.spread=+$$('fcSpr').value/100;(FF.col.ambR=FF.col.ambR||{})[$$('fcArea').value]=+$$('fcAmb').value/100;sync();save()};
  ['fcMode','fcHue','fcSat','fcVal','fcSpr','fcAmb'].forEach(id=>$$(id).addEventListener('input',apply));$$('fcArea').addEventListener('change',sync);const here=()=>{const P=host||soul;$$('fcArea').value=(P.y>=4604&&P.x>=720&&P.x<1920)?'volc':regionAt(P.x,P.y);sync()};$$('fcHere').onclick=e=>{e.stopPropagation();here()};
  b.onclick=e=>{e.stopPropagation();box.style.display=box.style.display==='none'?'block':'none';here()}})();
