 
const OjiDesk=(()=>{
 const nav=globalThis.navigator
 function device(n){
  if(!n)return false
  const ua=String(n.userAgent||''),platform=String(n.platform||'')
  return !(n.userAgentData?.mobile||/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(ua)||
   (/^MacIntel$/.test(platform)&&Number(n.maxTouchPoints)>1))
 }
 const inPC=device(nav),medium=()=>inPC
 let zoom=1
 const logicalRect=node=>{
  const r=node?.getBoundingClientRect?.()
  if(!r||zoom===1)return r
  return Object.fromEntries(['left','right','top','bottom','width','height'].map(k=>[k,r[k]/zoom]))
 }
 
 const calculateScale=(w,h)=>Math.max(.42,Math.min(1.35,(w-12)/1024,(h-12)/576))
 function fit(){
  if(!inPC)return
  const el=document.documentElement
  const w=Number(globalThis.innerWidth)||Number(el?.clientWidth)||1024
  const h=Number(globalThis.innerHeight)||Number(el?.clientHeight)||576
  zoom=calculateScale(w,h)
  el?.style?.setProperty?.('--oji-desk-scale',String(zoom))
 }
 document.documentElement?.setAttribute?.('data-oji-platform',inPC?'desktop':'mobile')
 fit()
 globalThis.addEventListener?.('resize',fit)
 document.addEventListener?.('fullscreenchange',fit)
 let keySeen=false
 const pressed=new Set()
 const north=['w','arrowup'],south=['s','arrowdown'],east=['d','arrowright'],west=['a','arrowleft']
 const movement=[...north,...south,...east,...west]
 const down=(k)=>{if(!movement.includes(k))return false;keyboard();pressed.add(k);return true}
 const up=(k)=>pressed.delete(k)
 const flags=ks=>+ks.some(k=>pressed.has(k))
 function vector(){
  if(!pressed.size)return null
  const x=flags(east)-flags(west),y=flags(south)-flags(north),l=Math.hypot(x,y)
  return l>0?{ux:x/l,uy:y/l,len:1}:null
 }
 function keyboard(){
  if(keySeen)return
  keySeen=true;document.documentElement?.setAttribute?.('data-oji-keys','yes')
 }
 const supportsKeyboard=()=>keySeen||typeof matchMedia==='function'&&matchMedia('(any-pointer:fine)').matches
 const clear=()=>pressed.clear()
 const targetIsControl=e=>Boolean(e.target?.closest?.('input,select,textarea,[contenteditable],button,a[href],summary'))
 const reserved=e=>e.ctrlKey||e.altKey||e.metaKey||e.isComposing
 function fightHint(){
  if(!inPC)return ''
  return '<div class="ojiDeskKeys" role="group" aria-label="PCの対戦操作">'+
   '<span class="deskMove"><kbd>WASD</kbd> / <kbd>方向キー</kbd> 移動　<kbd>Esc</kbd> メニュー</span>'+
   '<span class="deskAttack"><b>左クリック / X</b>攻撃・長押しで溜め</span>'+
   '<span class="deskGuard"><b>右クリック / Z</b>中立・長押しでガード<br>移動中に短押しで回避<br><strong>Space</strong> はガードのみ</span>'+
   '<span class="deskUlt"><b>Q</b>ウルト</span></div>'
 }
 function motionText(){
  return '<span class="ojiTouchHints"><span>スワイプで回す</span><span>2本指で拡大</span><span>長押しで運ぶ</span></span>'+
   '<span class="ojiPointerHints"><span>ドラッグで回す</span><span>ホイールで拡大・縮小</span><span>長押しで運ぶ</span></span>'
 }
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)clear()})
 globalThis.addEventListener?.('blur',clear)
 return Object.freeze({large:medium,device,calculateScale,logicalRect,scale:()=>zoom,down,up,vector,clear,keyboard,supportsKeyboard,targetIsControl,reserved,fightHint,motionText})
})()
