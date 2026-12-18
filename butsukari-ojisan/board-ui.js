
/* Visual layout for Starter Board. No save data, timing, reward, audio or combat rules. */
const boardRanks=[
  {label:'N',key:'#b4c2cd',bed:'#2b3b50',shape:'<circle cx="8" cy="8" r="4.5" fill="currentColor"/>'},
  {label:'R',key:'#71c8f3',bed:'#244673',shape:'<path d="M8 2 13 4.5v4.1c0 2.5-2.2 4.4-5 5.5-2.8-1.1-5-3-5-5.5V4.5L8 2Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m6 8 1.5 1.6L10.5 6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>'},
  {label:'SR',key:'#bb9ff9',bed:'#563c88',shape:'<path d="m8 1.5 5.1 6.5L8 14.5 2.9 8Z" fill="currentColor"/>'},
  {label:'SSR',key:'#ffd177',bed:'#6d4a13',shape:'<path d="M8 1.2 9.6 6.3 14.8 8 9.6 9.7 8 14.8 6.4 9.7 1.2 8 6.4 6.3Z" fill="currentColor"/>'},
  {label:'UR',key:'#ff705c',bed:'#79373a',shape:'<path d="m8 1 1.7 2.8 3-.9-.1 3.1L15 8l-2.4 2 .1 3.1-3-.9L8 15l-1.7-2.8-3 .9.1-3.1L1 8l2.4-2-.1-3.1 3 .9Z" fill="currentColor"/>'}
]
function boardTier(n,filled=false){
 const m=boardRanks[n]||boardRanks[0],style='--rank-key:'+m.key+';--rank-bed:'+m.bed;
 return '<b class="tier boardTier'+(filled?' boardTierFilled':'')+'" data-board-rank="'+m.label+'" style="'+style+'"><svg aria-hidden="true" focusable="false" viewBox="0 0 16 16">'+m.shape+'</svg><span>'+m.label+'</span></b>'
}
const boardViewport=(()=>{
 const root=document.querySelector('main'),front=document.querySelector('#ui')
 let snap=null,ro=null,watch=()=>{snap=null}
 if(typeof ResizeObserver==='function')ro=new ResizeObserver(watch)
 const visibility=()=>{if(root.dataset.boardPaused!==String(+document.hidden))root.dataset.boardPaused=String(+document.hidden)};
 document.addEventListener('visibilitychange',visibility);visibility()
 globalThis.addEventListener('resize',watch,{passive:true})
 if(typeof visualViewport!=='undefined')visualViewport?.addEventListener('resize',watch,{passive:true})
 function route(){
  snap=null;
  if(ro){ro.disconnect();ro.observe(root);for(const sel of ['.matchHeadStack','.bar','.foot','.leagueTitle']){const el=front.querySelector(sel);if(el)ro.observe(el);}}
 }
 function read(logicalH){
  if(snap&&snap.h===logicalH)return snap
  const r=root.getBoundingClientRect(),ratio=logicalH/(r.height||1)
  const stack=front.querySelector('.matchHeadStack')
  const head=(stack||front.querySelector('.bar,.leagueTitle'))?.getBoundingClientRect()
  const side=typeof OjiDesk!=='undefined'&&OjiDesk.large()&&['profile','inspect','outfit','train','result'].includes(root.dataset.mode)
  const foot=side?null:front.querySelector('.foot')?.getBoundingClientRect()
  let lo=head?Math.max(12,(head.bottom-r.top)*ratio+(stack?39:10)):50
  const hi=foot?Math.min(logicalH-12,(foot.top-r.top)*ratio-10):logicalH*.81
  return snap={h:logicalH,lo,hi}
 }
 return {route,read}
})()
function boardBackdrop(){
 // Clear to alpha so the data grid runs on a compositor layer, under the 3D assets.
 c.clearRect(0,0,W,H)
}
function boardStage(items,{maxY=.84,maxK=142,dip=1,pair=false,tone='#78b5e6',job='',poseBudget=2.83,fitX=1.81,art=0,jolt=0,area=null}={}){
 // One reserve for the actual header and buttons and a conservative whole-model silhouette.
 // This is used only by these menu portraits, never the fight camera or live hitboxes.
 const view=boardViewport.read(H)
 const lo=area?.lo??view.lo,hi=Math.min(area?.hi??view.hi,H*maxY)
 const span=hi-lo
 if(!Number.isFinite(span)||span<35)return null
 const safe=clamp((span-23)/(poseBudget+.16),8,maxK)
 const lane=pair?185:items.length>1?122:W-48
 const geometryK=Math.min(safe,(lane-23)/fitX)
 const baseline=Math.min(hi-8-geometryK*.10,lo+(span+geometryK*poseBudget)*.5)
 const l=16,r=W-16,up=lo,dn=hi,n=pair?2:1,cw=(r-l-10*(n-1))/n
 if(art){
  for(let i=0;i<n;i++){
    const x=l+i*(cw+10),s=i===1?'#ff9178':tone,g=c.createLinearGradient(x,up,x+cw,dn)
    g.addColorStop(0,s+'26');g.addColorStop(.38,'#0b2331d9');g.addColorStop(1,'#0b1e2bde')
    rect(x,up,cw,dn-up,g);line(s+'b0',1.05,x,up,x+cw,up)
    line('#48758e88',.9,x,dn,x+cw,dn)
    line('#3c617482',.75,x,up+1,x,dn);line('#3c617482',.75,x+cw,up+1,x+cw,dn)
    line(s,1.25,x+5,up+10,x+5,up+5,x+11,up+5)
    line(s+'a5',1.1,x+cw-11,dn-5,x+cw-5,dn-5,x+cw-5,dn-10)
  }
 }
 if(job&&span>130)txt(job,41,up+17,9,'#a2c5dc')
 for(const [o,x,turn] of items)oval(x,baseline+3,Math.min(geometryK*.60,62),clamp(geometryK*.073,1.75,8),'#030b15ac')
 ringScene.studio(items,geometryK*(1+clamp(jolt,0,.04)),baseline, {lo,hi})
 return {lo,hi,k:geometryK,baseline,span}
}
function boardCover(){
 boardBackdrop()
 if(mode==='scout'){
  const zone=ui.querySelector('.scoutHero')
  const root=cv.getBoundingClientRect(),r=zone?.getBoundingClientRect(),view=zone?.parentElement?.getBoundingClientRect()
  if(r&&root.height>0&&r.height>0&&view){
   const px=H/root.height,lo=(r.top-root.top)*px,hi=(r.bottom-root.top)*px
   c.save();c.beginPath();c.rect(0,(view.top-root.top)*px,W,view.height*px);c.clip()
   if(typeof scoutPackBoard==='function'){
    const desk=typeof OjiDesk!=='undefined'&&OjiDesk.large(),unit=W/root.width
    if(desk){c.beginPath();c.rect((r.left-root.left)*unit,lo,r.width*unit,hi-lo);c.clip()}
    scoutPackBoard({lo,hi,...(desk?{x:(r.left-root.left)*unit,w:r.width*unit}:{})})
   }
   else boardStage([[cast[0],118,.44],[cast[1],302,-.41]],{area:{lo,hi},art:1,maxY:1,maxK:112,poseBudget:2.75,fitX:1.58,job:''})
   c.restore()
  }
 }else{
  boardStage([[cast[2],246,.14,0,0,0,1]],{art:1,maxY:.79,maxK:155,poseBudget:2.71})
 }
}

/* Broad-cut sports lettering, redrawn on the same 46-unit grid.
   The I is deliberately a single stem, not a machine-font serif. */
const boardLetter={
 W:[46,'M0 0H11L16 32 23 9 31 9 37 32 42 0H52L44 46H32L27 25 20 46H8Z'],
 I:[12,'M2 4 6 0H14V46H2Z'],
 N:[33,'M0 46V0H10L25 28V0H36V46H25L11 20V46Z'],
 L:[29,'M0 4 4 0H12V35H31V46H0Z'],
 O:[35,'M5 0H33L38 5V41L33 46H5L0 41V5ZM12 11V35H26V11Z'],
 S:[34,'M6 0H36V10H12V18H29L36 24V40L30 46H0V36H24V28H7L0 22V6Z'],
 E:[29,'M0 4 4 0H32V10H12V17H29V27H12V36H32V46H0Z'],
 D:[34,'M0 0H25L37 9V37L26 46H0ZM12 10V36H23L25 32V14L21 10Z'],
 R:[34,'M0 0H29L36 6V24L29 30 39 46H26L16 32H12V46H0ZM12 10V22H24V10Z'],
 A:[36,'M12 0H27L40 46H28L25 35H14L11 46H0ZM17 26H23L20 10Z']
}
function boardOutcome(label){
 let x=0,parts=[]
 const advance={W:52,I:16,N:36,L:31,O:38,S:36,E:32,D:37,R:38,A:41}
 for(const c of label){const d=boardLetter[c]?.[1];if(!d)continue;parts.push('<path transform="translate('+x+' 0)" d="'+d+'"/>');x+=(advance[c]||34)+4}
 const w=x+9
 return '<strong class="boardOutcome"><span class="boardSpeak">'+label+'</span><svg viewBox="0 0 '+w+' 50" aria-hidden="true" focusable="false"><g fill-rule="evenodd" transform="translate(2 2) skewX(-9) translate(8 0)">'+parts.join('')+'</g></svg></strong>'
}
function boardNamed(o){
 const age=Number(o?.age)
 return '<span class="boardNameText">'+SLRivalNames.withReading(o)+(Number.isFinite(age)&&age>0?'<small class="boardNameAge">('+Math.floor(age)+')</small>':'')+'</span>'
}
/* Stable growth grade. Older saves retain their original F/G label without writes. */
const DRAW_GROWTH_GRADES=Object.freeze(['C','D','E','F','G'])
function growthHash(o,salt){
 let h=0x811c9dc5, key=String(o?.seed??0)+'|'+String(o?.name??'')+'|'+String(o?.age??'')+'|'+salt
 for(let j=0;j<key.length;j++)h=Math.imul(h^key.charCodeAt(j),0x01000193)
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16
 return (h>>>0)%100
}
function drawGrowthGrade(o){
 const n=growthHash(o,'growth-draw-v1')
 return n<4?'C':n<12?'D':n<28?'E':n<53?'F':'G'
}
function boardGrowth(o){
 return DRAW_GROWTH_GRADES.includes(o?.growthGrade)?o.growthGrade:growthHash(o,'growth-label')<13?'F':'G'
}
function boardGrowthLabel(o){
 return '<span class="boardGrowth" title="Lv.5以降に解放される訓練枠の伸びやすさ。Cが最高です。">成長 <b>'+boardGrowth(o)+'</b></span>'
}
/* Presentation-only broadcast crops. The matchup and defeat use close-up
   framing; WIN, DRAW, the live ring and full-body collector cards are separate. */

/* Loss still: three body silhouettes, selected once from immutable bout inputs. */
function boardLossVariant(player,opponent,boutReason,count,distance){
 let h=0x6d2b79f5, key=[player?.name,player?.seed,opponent?.seed,boutReason,count,Math.round(Number(distance||0)*100)].join('|')
 for(let j=0;j<key.length;j++)h=Math.imul(h^key.charCodeAt(j),0x45d9f3b)
 return (h>>>0)%3
}
function boardDown(bone,direction,facing){
 const y=direction.clone().normalize().negate()
 const z=facing.clone().addScaledVector(y,-facing.dot(y))
 if(z.lengthSq()<.003)z.set(1,0,0).addScaledVector(y,-y.x)
 z.normalize()
 const x=y.clone().cross(z).normalize()
 z.crossVectors(x,y)
 bone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))
}
function boardHand(m,part,target,pole,closed,palmIn=null){
 // Calculate shoulder->elbow->palm in chest space; binding keeps both wrists attached.
 const S=part.arm.position,a=.402,b=.475,D=target.clone().sub(S)
 const d=clamp(D.length(),.14,a+b-.028)
 D.normalize()
 const u=(a*a+d*d-b*b)/(2*d),v=Math.sqrt(Math.max(0,a*a-u*u))
 const bend=pole.clone().addScaledVector(D,-pole.dot(D)).normalize()
 const arm=D.clone().multiplyScalar(u).addScaledVector(bend,v)
 const fore=D.clone().multiplyScalar(d).sub(arm)
 // The neutral hand's broad palm plane is local YZ; the palm is the medial (-j X)
 // face. For skull contact, aim that face inwards without changing arm reach.
 const F=palmIn?palmIn.clone().multiplyScalar(-part.j).cross(fore.clone().normalize().negate()):new THREE.Vector3(closed?.35*part.j:0,0,1)
 boardDown(part.arm,arm,new THREE.Vector3(0,0,1))
 const inv=part.arm.quaternion.clone().invert()
 boardDown(part.lower,fore.applyQuaternion(inv),F.applyQuaternion(inv))
}
// v100: the result screen poses move with the time since the screen opened (age).
// Arms stay as the standing rig puts them, so no hand passes through a sleeve or the head.
const boardEase=(x,a,b)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
function boardDefeat(m){
 // Looks down, then shakes the head slowly side to side; repeats every 4.2 s.
 const still=OjiOptions.reduced?.()?1:0,down=still?1:boardEase(age,.05,.55),c=still?9:(age-.45)%4.2
 const on=age<.45||c>2.1?0:Math.sin(Math.PI*c/2.1)
 const shake=on*Math.sin(c/2.1*Math.PI*3)
 m.root.position.y=1.075-.012*down
 m.chest.rotation.set(.04+.07*down,0,0)
 m.head.rotation.set(.05+.15*down+.03*on,.42*shake,-.06*shake)
 m.head.userData.expression?.(.62)
}
function boardCheer(m){
 // Both fists come up to the shoulders (guts pose), pump twice and nod; repeats every 3 s.
 const still=OjiOptions.reduced?.()?1:0,up=still?1:boardEase(age,.05,.42),c=still?9:(age-.42)%3
 const live=age>=.42&&!still
 const pump=live?boardEase(c,0,.10)-boardEase(c,.10,.26)+boardEase(c,.34,.44)-boardEase(c,.44,.62):0
 const nod=live?boardEase(c,.05,.25)-boardEase(c,.25,.45)+boardEase(c,.45,.65)-boardEase(c,.65,.88):0
 m.head.userData.expression?.(0)
 // v101: a little dance — the whole body sways side to side while the fists stay up.
 const sway=still?0:Math.sin(age*Math.PI*1.8)*up,bob=still?0:Math.abs(Math.sin(age*Math.PI*1.8))*up
 m.body.rotation.z=.15*sway
 m.body.position.x+=.07*sway
 m.chest.rotation.z=-.09*sway
 m.root.position.y=1.085-.012*pump-.014*bob
 m.chest.rotation.set(-.04*up+.05*pump,0,0)
 m.head.rotation.set(-.05*up+.30*nod,m.head.rotation.y,-.05*sway)
 for(const p of m.parts){
  const j=p.j
  p.arm.rotation.x=-.12-BOARD_CHEER.ax*up+BOARD_CHEER.pa*pump
  p.arm.rotation.z=j*(.22+BOARD_CHEER.az*up)
  p.lower.rotation.x=-.30-BOARD_CHEER.lx*up+BOARD_CHEER.pl*pump
  p.lower.rotation.y=-j*BOARD_CHEER.ly*up
  p.lower.rotation.z=j*BOARD_CHEER.lz*up
 }
}
const BOARD_CHEER={ax:.55,az:.22,lx:2.0,ly:.30,lz:.05,pa:.18,pl:.30}
function boardBroadcast(items,{pair=false,loss=-1,bust=false,maxSpan=Infinity,maxScale=Infinity,square=false,costumeLoss=false,cheer=false}={}){
 const frame=boardViewport.read(H)
 let lo=frame.lo,hi=Math.min(frame.hi,lo+maxSpan),margin=16,lane=pair?(W-2*margin-6)/2:W-2*margin
 if(square&&pair){
  // Real equal squares, centered in the available portrait slot. Short
  // windows scale both down together instead of cropping a face.
  const nominal=lane,side=Math.min(nominal,hi-lo),center=(lo+hi)*.5
  lane=side;margin=(W-2*side-6)*.5;lo=center-side*.5;hi=center+side*.5
  const tag=document.querySelector('.cupCardLabel'),top=(Math.round(lo/H*10000)/100)+'%'
  if(tag?.style?.getPropertyValue?.('--cup-image-edge')!==top)tag?.style?.setProperty?.('--cup-image-edge',top)
  items=items.map(([o,x,...p],i)=>{
   const self=W*.5+(i?1:-1)*(nominal+6)*.5,target=W*.5+(i?1:-1)*(lane+6)*.5
   return [o,target+(x-self)*side/nominal,...p]
  })
 }
 const span=hi-lo
 if(!Number.isFinite(span)||span<34)return
 const tones=pair?['#71baff','#ff9d85']:[loss>=0?'#ffac98':'#80c8ff']
 const beds=pair?['#183954','#392a39']:[loss>=0?'#392a3d':'#204260']
 for(let i=0;i<tones.length;i++){
  let x=margin+i*(lane+6),w=lane,s=tones[i],base=beds[i]
  let glow=c.createLinearGradient(x,lo,x+w*.81,hi)
  glow.addColorStop(0,base);glow.addColorStop(.68,'#0b2234e7');glow.addColorStop(1,'#0a1b2ac9')
  rect(x,lo,w,span,glow)
  const rim=c.createRadialGradient(x+w*.51,lo+span*.38,0,x+w*.51,lo+span*.42,Math.max(w,span)*.62)
  rim.addColorStop(0,s+'57');rim.addColorStop(.65,s+'10');rim.addColorStop(1,s+'00');
  rect(x,lo,w,span,rim)
  poly(s+'11',0,x+3,lo+span*.66,x+w*.47,lo,x+w*.61,lo,x+6,lo+span*.85)
  line(s+'b5',1.2,x,lo,x+w,lo);line(s+'44',1,x,hi,x+w,hi);
  line(s+'50',.9,x,lo,x,hi);line(s+'46',.9,x+w,lo,x+w,hi)
  line(s,1.1,x+5,lo+15,x+5,lo+5,x+18,lo+5)
  line(s+'ba',1.1,x+w-15,hi-5,x+w-5,hi-5,x+w-5,hi-15)
 }
 const scale=bust
  ? Math.min(maxScale,pair?340:533,(span-16)/(pair?.91:loss===2?1.01:.96),lane/(pair?.56:.71))
  : Math.min(maxScale,pair?205:302,(span-13)/(pair?1.565:1.61),lane/(pair?.91:1.15))
 const headTop=bust
  ? lo+clamp(span*.052,12,23)
  : lo+(pair?Math.min(77,(span-scale*1.55)*.72):Math.max(9,(span-scale*1.59)*.28))
 // Anchor the crown for each authored pose: the lowered chin in the third
 // pose sits lower than the two hand-to-head poses. Keep the hands in view.
 const crown=bust?(loss<0?2.407:[2.355,2.337,2.217][loss]):2.535
 const base=headTop+scale*crown
 c.save();c.beginPath();c.rect(margin,lo,W-2*margin,span-.65);c.clip()
 const framed=loss===2?items.map(([o,x,turn,...pose])=>[o,x-scale*.138*Math.sign(turn),turn,...pose]):items
 ringScene.studio(framed,scale,base,loss>=0?{yaw:0,elevation:0,perform:m=>costumeLoss?OjiSpecials.finishPose(m,age,true):boardDefeat(m)}:cheer?{yaw:0,elevation:0,cardGrip:true,perform:boardCheer}:null)
 const shade=c.createLinearGradient(0,hi-Math.min(66,scale*.36),0,hi)
 shade.addColorStop(0,'#091a2700');shade.addColorStop(.65,'#0a1c2d51');shade.addColorStop(1,'#091925d6')
 rect(margin,hi-Math.min(66,scale*.36),W-2*margin,Math.min(66,scale*.36),shade)
 c.restore()
 if(pair&&span>73){
  const y=square?(lo+hi)*.5:lo+span*.505,x=W/2,q=clamp(span*.065,11,18)
  move(x,y,0,q/17)
  poly('#071725ef',0,-25,0,-13,-14,13,-14,25,0,13,14,-13,14)
  line('#bfd8ed5e',.9,-25,0,-13,-14,13,-14,25,0,13,14,-13,14,-25,0)
  poly(tones[0],0,-17,-8,-10,-8,0,0,-10,8,-17,8,-7,0)
  poly(tones[1],0,17,-8,10,-8,1,0,10,8,17,8,8,0)
  end()
 }
}
/* Desktop matchup contact print; one attempt stream for both actual fighters.
   Rendering is optional and never changes the opponent, credits or workout state. */
const boardMatchFigure=(i)=>'<figure class="boardPcFace" aria-hidden="true"><svg class="boardPcFaceEmpty" viewBox="0 0 88 88"><circle cx="44" cy="33" r="16"/><path d="M12 83c2-18 15-28 32-28s30 10 32 28z"/></svg><canvas width="200" height="200" data-board-pc-face="'+i+'" hidden></canvas></figure>'
function boardMatchPaint(player,opponent){
 const cards=[...ui.querySelectorAll('[data-board-pc-face]')],pair=[player,opponent]
 if(cards.length!==2)return
 const retry=[40,90,160,320,640,880,1300,1550]
 let attempt=0
 const paint=()=>{
  if(mode!=='vs'||me()!==player||foe!==opponent||cards.some(n=>!n.isConnected))return
  for(const [i,n] of cards.entries()){
   if(!n.hidden)continue
   try{
    if(ringScene.roomProfilePortrait?.(pair[i],n,{matchSide:i===0?1:-1})){
     n.hidden=false;n.parentElement.classList.add('pcFaceReady')
    }
   }catch{} // A clean generic silhouette is safer than exposing a split UV atlas.
  }
  if(cards.some(n=>n.hidden)&&attempt<retry.length)setTimeout(paint,retry[attempt++])
 }
 requestAnimationFrame(paint)
}

function boardVsResult(){
 boardBackdrop()
 if(!me()||!foe)return
 if(mode==='vs'){if(!OjiDesk.large())boardBroadcast([[me(),89,1.105],[foe,331,-1.105]],{pair:true,bust:true,square:true})}
 else if(drawn)boardBroadcast([[me(),103,.74],[foe,317,-.74]],{pair:true})
 else if(won)boardBroadcast([[me(),210,.17]],{cheer:true})
 else {
  const player=me(),pose=0 // v100: one loss motion for everyone (looks down, shakes the head)
  const side=Number(player.seed||0)%2===0?1:-1
  const costumeLoss=player.ojiLook?.skin==="skin.baby"
  boardBroadcast([[player,210,.02]],{loss:pose,bust:!costumeLoss,costumeLoss})
 }
}
