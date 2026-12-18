/* Preferences and data management inside the existing paused menu. */
const OjiSettings=(()=>{
 'use strict'
 const heading='セーブデータ',intro='このブラウザ・端末のゲーム進行です。音量や画質などの設定は含みません。'
 const report={route:'セーブの復元・初期化は、おじリウム・おじ名簿・タイトルから行ってください。',pending:'開封中のガチャ結果を先に確認してください。',cup:'進行中の大会があるため、ファイルからの復元はできません。',busy:'進行中の初戦・訓練・試合結果を先に確認してください。',reload:'別のタブでデータが更新されました。このページを再読み込みしてください。',stale:'確認後にデータが変わりました。再読み込みしてからやり直してください。',storage:'このブラウザではセーブを読み取れませんでした。',empty:'書き出せるセーブデータがありません。',tooLarge:'ファイルが大きすぎます。書き出したセーブデータを選んでください。',invalidJSON:'ファイルを読み取れません。書き出したJSONファイルを選んでください。',invalidSave:'ゲームのセーブデータとして確認できませんでした。',wrongGame:'このゲーム用のセーブデータではありません。',wrongVersion:'この版では読み込めない形式です。',badEnvelope:'ファイルの中身が壊れているか、変更されています。',confirmation:'確認が切れました。最初からやり直してください。',write:'保存できませんでした。端末の空き容量・ブラウザ設定を確認してください。',readback:'変更結果を確認できません。ページを再読み込みするまで再実行しないでください。',uncertain:'変更結果を確認できません。ページを再読み込みするまで再実行しないでください。'}
 const keys=[['master','全体'],['bgm','BGM'],['sfx','効果音'],['voice','住人の声']]
 const group=(n,title,b)=>'<section class="ojiV53Group" aria-labelledby="ojiV53-'+n+'"><h3 id="ojiV53-'+n+'">'+title+'</h3>'+b+'</section>'
 const btn=(label,code,attr='')=>'<button type="button" onclick="OjiSettings.'+code+'" '+attr+'>'+label+'</button>'
 const sep=(v)=>Number.isFinite(v)?new Intl.NumberFormat('ja-JP').format(v):'—'
 const esc=s=>escapeFighter(s)
 let stage='', token=null, summary=null, current=null, serial=0, message='', blocked=false
 const flick=(q)=>typeof matchMedia==='function'&&matchMedia(q).matches
 const hasTouch=()=>Number(globalThis.navigator?.maxTouchPoints)>0||flick('(any-pointer: coarse)')
 const hasPointer=()=>flick('(any-pointer: fine)')||!hasTouch()
 const byId=s=>document.getElementById?.(s)
 function render(focus=''){OjiDrawer.settingsRefresh(focus)}
 function tell(s,scope='ojiV53DataStatus'){
  message=s
  const n=byId(scope);if(n)n.textContent=s
 }
 function leave(){if(token)OjiSaveData.cancel(token);stage='';token=summary=current=null;message='';blocked=false;serial++}
 function back(){
  if(!stage)return false
  const dest=stage==='restore'?'ojiV53File':'ojiV53Reset'
  leave();render(dest);return true
 }
 function readChoices(key,value,choices,label,description=''){
  return '<label class="ojiV53Select"><span>'+label+(description?'<small>'+description+'</small>':'')+'</span><select data-oji-option="'+key+'" aria-label="'+label+'" onchange="OjiSettings.change(this)">'+
   choices.map(([v,n])=>'<option value="'+v+'"'+(v===String(value)?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'
 }
 function soundMarkup(p){
  return group('audio','サウンド',
   '<div class="ojiV53Line"><div>ゲームの音<small>全体のオン・オフ。音量は覚えたままにします。</small></div>'+
   '<button type="button" id="ojiSoundOption" aria-label="音" aria-pressed="'+String(!muted)+'" onclick="OjiChrome.toggleSound()">'+(muted?'OFF':'ON')+'</button></div>'+
   keys.map(([k,n])=>'<div class="ojiV53Range"><label for="ojiV53Vol-'+k+'">'+n+'</label><input id="ojiV53Vol-'+k+'" type="range" min="0" max="100" step="5" value="'+p[k]+'" data-oji-option="'+k+'" oninput="OjiSettings.volume(this)" onchange="OjiSettings.change(this)"><output for="ojiV53Vol-'+k+'" id="ojiV53Out-'+k+'">'+p[k]+'%</output></div>').join(''))
 }
 function fullAvailable(){
  const node=document.documentElement
  return !!(document.fullscreenEnabled&&typeof node?.requestFullscreen==='function'&&typeof document.exitFullscreen==='function')
 }
 function displayMarkup(p){
  const desktop=OjiDesk.large()
  const aspect='<p>画面の比率：'+(desktop?'16:9固定（ウィンドウに合わせて全体を拡大・縮小）':'スマートフォン向けの縦表示')+'</p>'
  const full=desktop&&fullAvailable()?'<div class="ojiV53Line"><span>画面表示<small>対応ブラウザのみ。Escで元に戻せます。</small></span>'+
   btn(document.fullscreenElement?'ウィンドウに戻す':'全画面にする','fullscreen()','id="ojiV53Full"')+'</div>':desktop?'<p>このブラウザでは全画面に切り替えられません。ウィンドウ内に表示します。</p>':''
  return group('display','映像',
   readChoices('quality',p.quality,[['auto','端末に合わせる'],['low','軽い'],['standard','標準'],['high','高精細']],'3D画質','部屋・対戦など、3Dの描画解像度を変えます。')+
   readChoices('fps',p.fps,[['auto','自動'],['30','30 FPS'],['60','60 FPS']],'描画の上限','実際に出るフレーム数は端末・ブラウザによります。')+
   readChoices('motion',p.motion,[['auto','端末に合わせる'],['reduce','控えめ']],'画面の演出','一部のアニメーション・揺れを控えめにします。')+aspect+full)
 }
 function controlMarkup(){
  const pc='<div class="ojiV53Map"><b>キーボード・マウス</b><dl><dt>移動</dt><dd>WASD / 方向キー</dd><dt>攻撃</dt><dd>左クリック / X（長押しで溜め）</dd><dt>回避</dt><dd>右クリック / Z</dd><dt>ガード</dt><dd>右ボタン長押し / Space長押し</dd><dt>ウルト</dt><dd>Q</dd><dt>肩ぜり合い</dt><dd>画面の左クリック / X を連打</dd></dl><p>おじリウム：ドラッグで回す、ホイールで拡大・縮小。対戦中は Esc でメニュー。</p></div>'
  const touch='<div class="ojiV53Map"><b>タッチ操作</b><p>左側をスワイプで移動。右下は攻撃、右中は回避・長押しでガード、右上はウルト。おじリウムは2本指で拡大できます。</p></div>'
  return group('control','操作',(hasPointer()?pc:'')+(hasTouch()?touch:'')+
   '<div class="ojiV53Shortcuts"><button type="button" onclick="OjiDrawer.page(\'help\')">遊び方</button><button type="button" onclick="OjiDrawer.page(\'tutorial\')">チュートリアル</button></div>')
 }
 function summaryMarkup(s){
  if(!s)return ''
  return '<dl class="ojiV53Summary"><dt>おじ</dt><dd>'+sep(s.count)+'人</dd><dt>コイン</dt><dd>'+sep(s.coins)+'枚</dd>'+
   (s.savedAt?'<dt>書き出し日時</dt><dd>'+esc(new Date(s.savedAt).toLocaleString('ja-JP'))+'</dd>':'')+'</dl>'+
   (s.legacy?'<p>旧形式のファイルです。内容を確認してから進めてください。</p>':'')
 }
 function saveMarkup(){
  const why=OjiSaveData.modifyReason('import'), lock=why?report[why]||report.route:''
  const resetWhy=OjiSaveData.modifyReason('reset'),resetNote=resetWhy&&resetWhy!==why?(report[resetWhy]||report.route):''
  const file='<label class="ojiV53File'+(lock?' is-disabled':'')+'"><span>ファイルから復元する</span><input type="file" id="ojiV53File" aria-label="ファイルから復元する" accept=".json,application/json" '+(lock?'disabled ':'')+'onchange="OjiSettings.readFile(this)"></label>'
  const archive=btn('バックアップを保存する','download()','id="ojiV53Save"')
  return group('save',heading,'<p>'+intro+'</p><div class="ojiV53DataActions">'+archive+
   '<small>おじ、コイン、持ち物、部屋、大会・実績の進行をJSONファイルで保存します。</small>'+
   file+(lock?'<p>'+lock+'</p>':'')+'</div>'+
   '<div class="ojiV53DangerZone">'+btn('ゲームデータをリセット','askReset()','class="ojiV53Danger" id="ojiV53Reset"'+(resetWhy?' disabled':''))+
   (resetNote?'<p>'+resetNote+'</p>':'')+'</div>'+
   '<p id="ojiV53DataStatus" role="status" class="ojiV53Status">'+esc(message)+'</p>')
 }
 function transferMarkup(){
  const restore=stage==='restore',step1=stage==='reset1', label=restore?'復元の確認':step1?'ゲームデータをリセット':'最終確認';
  const replace=restore?'選んだバックアップの内容で、このブラウザの現在の進行を置き換えます。':'このブラウザのおじ、コイン、持ち物、部屋、大会・実績の進行が消えます。設定は残ります。'
  const contents=restore?'<h4>読み込むバックアップ</h4>'+summaryMarkup(summary)+(current?'<h4>現在の進行</h4>'+summaryMarkup(current):''):summaryMarkup(current)
  const lock='<label class="ojiV53Ack"><input id="ojiV53Ack" type="checkbox" onchange="OjiSettings.ack(this)"><span>'+(restore?'現在の進行が置き換わることを確認しました':'セーブデータを初期化することを確認しました')+'</span></label>'
  const cupWarning=!restore&&current?.cupLive?'<p><strong>進行中の大会も消えます。</strong> 試合の続きや途中の戦績は残りません。</p>':''
  return group('transfer',label,'<p>'+replace+'</p>'+cupWarning+contents+
   '<p>必要なら、先に現在のバックアップを保存してください。</p>'+btn('現在のバックアップを保存','download()')+
   '<div class="ojiV53TransferActions">'+btn('キャンセル','back()','id="ojiV53Cancel"')+
   (step1?btn('最終確認へ','nextReset()'):'')+'</div>'+
   (step1?'':lock+btn(restore?'復元して再読み込み':'データを消去して初期化','apply()','class="ojiV53Danger" id="ojiV53Commit" disabled'))+
   '<p id="ojiV53DataStatus" class="ojiV53Status" role="status">'+esc(message)+'</p>')
 }
 function markup(){
  if(stage)return '<div class="ojiSettingsDesk">'+transferMarkup()+'</div>'
  const p=OjiOptions.get()
  return '<div class="ojiSettingsDesk"><button type="button" class="ojiV53SaveJump" aria-controls="ojiV53-save" onclick="OjiSettings.jumpToSave()"><span><b>セーブデータへ</b><small>バックアップ・復元・リセット</small></span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4v14m-5-5 5 5 5-5"/></svg></button>'+soundMarkup(p)+displayMarkup(p)+controlMarkup()+saveMarkup()+
   group('reset','設定の初期化','<p>音量・画質・表示を既定値に戻します。ゲーム進行は消えません。</p>'+btn('設定だけを既定に戻す','resetOptions()')+'<p id="ojiV53OptStatus" class="ojiV53Status" role="status"></p>')+group('credits','使用素材・クレジット','<ul class="ojiV53Credits"><li>VFX by vinish.dev (https://vinish.dev/free-vfx), <span style="white-space:nowrap">CC BY 4.0</span> (https://creativecommons.org/<wbr>licenses/by/4.0/)<br><small>Punch Impact / Hit Flash and Impact Ring / Critical Hit Burst<span style="white-space:nowrap">（使うコマだけ切り出し・WebP化、再生の速さ・長さ・大きさを調整）</span></small></li><li>人物の体・服：MakeHuman Community（CC0 1.0）を改変</li><li>Three.js（MIT License）</li><li>カードの英字：Barlow（SIL Open Font License 1.1）</li></ul>')+'</div>'
 }
 function jumpToSave(){
  if(stage)return false
  const h=byId('ojiV53-save'),scroller=h?.closest?.('.ojiDrawerBody')
  if(!h||!scroller)return false
  const top=(h.getBoundingClientRect().top-scroller.getBoundingClientRect().top)/OjiDesk.scale()+scroller.scrollTop-11
  h.tabIndex=-1;h.focus?.({preventScroll:true})
  scroller.scrollTop=Math.max(0,top)
  OjiUIFeedback.cue('uiForward')
  return true
 }
 function volume(input){const k=input?.dataset?.ojiOption;if(!keys.some(([id])=>id===k))return;const out=byId('ojiV53Out-'+k);if(out)out.textContent=input.value+'%'}
 function change(el){
  const k=el?.dataset?.ojiOption
  if(!k)return false
  const result=OjiOptions.set(k,el.type==='range'?Number(el.value):el.value)
  if(!result){
   el.value=String(OjiOptions.get()[k]);if(el.type==='range')volume(el)
   tell('設定を保存できませんでした。','ojiV53OptStatus');return false
  }
  if(k==='aspect'){resize();OjiDrawer.relayout()}
  tell('設定を保存しました。','ojiV53OptStatus');return true
 }
 function resetOptions(){
  if(!OjiOptions.reset()){tell('設定を保存できませんでした。','ojiV53OptStatus');return}
  if(muted)OjiChrome.toggleSound()
  resize();render('ojiV53-display');tell('設定を既定値に戻しました。','ojiV53OptStatus')
 }
 async function fullscreen(){
  const n=byId('ojiV53Full'),root=document.documentElement
  if(!fullAvailable())return
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await root.requestFullscreen()
  }catch{tell('この画面では全画面表示に切り替えられませんでした。','ojiV53OptStatus')}
  if(n?.isConnected)n.textContent=document.fullscreenElement?'全画面を終了':'全画面にする'
 }
 document.addEventListener?.('fullscreenchange',()=>{const n=byId('ojiV53Full');if(n)n.textContent=document.fullscreenElement?'全画面を終了':'全画面にする'})
 function download(){
  const res=OjiSaveData.exportCurrent()
  if(!res.ok){tell(report[res.why]||report.storage);return false}
  if(typeof URL==='undefined'||typeof URL.createObjectURL!=='function'||typeof Blob!=='function'){
   tell('このブラウザではファイルを書き出せません。');return false
  }
  let href='',a
  try{
   href=URL.createObjectURL(new Blob([res.text],{type:'application/json'}));a=document.createElement('a')
   a.href=href;a.download=res.filename;document.body.appendChild(a);a.click()
   tell('バックアップを書き出しました。ブラウザのダウンロード先をご確認ください。');return true
  }catch{tell('バックアップを書き出せませんでした。');return false}
  finally{a?.remove?.();if(href)setTimeout(()=>URL.revokeObjectURL(href),30000)}
 }
 async function readFile(input){
  const file=input?.files?.[0]
  if(!file||blocked)return
  const n=++serial
  input.value=''
  if(file.size>OjiSaveData.maxBytes){tell(report.tooLarge);return}
  tell('ファイルを確認しています。')
  try{
   const s=typeof file.text==='function'?await file.text():await new Promise((yes,no)=>{const r=new FileReader();r.onload=()=>yes(r.result);r.onerror=no;r.readAsText(file)})
   if(serial!==n||!input.isConnected)return
   const res=await OjiSaveData.previewImport(s)
   if(serial!==n||!input.isConnected)return
   if(!res.ok){tell(report[res.why]||report.invalidSave);return}
   stage='restore';token=res.token;summary=res.summary;current=res.currentSummary;message='';render('ojiV53Cancel')
  }catch{if(serial===n&&input.isConnected)tell(report.invalidJSON)}
 }
 function askReset(){
  if(blocked)return false
  const res=OjiSaveData.previewReset()
  if(!res.ok){tell(report[res.why]||report.route);return false}
  stage='reset1';token=res.token;current=res.currentSummary;message='';render('ojiV53Cancel');return true
 }
 function nextReset(){if(stage==='reset1'&&!blocked){stage='reset2';render('ojiV53Cancel')}}
 function ack(el){
  const n=byId('ojiV53Commit')
  if(n)n.disabled=!el?.checked||blocked
 }
 function apply(){
  const n=byId('ojiV53Commit')
  if(blocked||!['restore','reset2'].includes(stage)||!token||!byId('ojiV53Ack')?.checked||n?.disabled)return false
  blocked=true;if(n)n.disabled=true
  const res=OjiSaveData.apply(token)
  if(res.ok&&res.reload){tell('再読み込みしています。');location.reload();return true}
  tell(report[res.why]||report.write)
  return false
 }
 return Object.freeze({jumpToSave,markup,leave,back,volume,change,resetOptions,fullscreen,download,readFile,askReset,nextReset,ack,apply})
})()
