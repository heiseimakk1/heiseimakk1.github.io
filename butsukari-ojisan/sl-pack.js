 

const SLpack=(()=>{
 let movie=null,book=null
 const el=name=>ui.querySelector?.('[data-sl="'+name+'"]')
 const active=()=>mode==='show'&&!!movie&&pendingReceipt()
 const starting=()=>mode==='show'&&movie?.starter===true&&!bag.length&&!data.pending&&!noSave
 const interactive=()=>active()||starting()
 const listing=()=>mode==='list'&&pendingReceipt()&&data.pending.screen==='roster'
 const ownedActive=()=>mode==='list'&&!!book?.owned&&!pendingReceipt()&&!!ui.querySelector('[data-sl-owned-card]')
 const viewing=()=>listing()||ownedActive()
 const viewSize=10
 const calm=()=>typeof prefersCalm==='function'&&prefersCalm()
 const control=(text,action,cl='',name='')=>'<button type="button" class="'+cl+'" data-sl="'+name+'" onclick="SLpack.act(\''+action+'\')">'+text+'</button>'
 const surface='<div class="slTouch" aria-hidden="true" onpointerdown="SLpack.touch(event,0)" onpointermove="SLpack.touch(event,1)" onpointerup="SLpack.touch(event,2)" onpointercancel="SLpack.touch(event,3)" onlostpointercapture="SLpack.touch(event,4)" oncontextmenu="return false"></div>'
 const foilSurface='<div class="slCardTouch" role="group" tabindex="0" aria-label="おじカード。指でなぞると傾きます。方向キーで光り方を確認できます。" onpointerdown="SLpack.reflection(event,0)" onpointermove="SLpack.reflection(event,1)" onpointerup="SLpack.reflection(event,3)" onpointercancel="SLpack.reflection(event,3)" onlostpointercapture="SLpack.reflection(event,3)" oncontextmenu="return false" onkeydown="SLpack.cardKey(event)" onblur="SLpack.cardBlur()"><canvas class="slCardFace" width="628" height="936" aria-hidden="true"></canvas></div>'
 const previewSurface='<div class="slBrowseCard" aria-hidden="true"><canvas class="slCardFace" width="628" height="936"></canvas></div>'
 const icons={
  prev:'<path d="m15 5-7 7 7 7"/>',
  next:'<path d="m9 5 7 7-7 7"/>',
  zoom:'<circle cx="10.5" cy="10.5" r="6.1"/><path d="m15 15 5.25 5.25M7.8 10.5h5.4m-2.7-2.7v5.4"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>'
 }
 const navButton=(label,icon,a,name,extra='',disabled=false)=>
  '<button type="button" class="slBrowseButton '+extra+'" data-sl="'+name+'" aria-label="'+label+'" title="'+label+'" '+(icon==='zoom'?'aria-haspopup="dialog" ':'')+(disabled?'disabled ':'')+'onclick="SLpack.act(&quot;'+a+'&quot;)"><svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true" focusable="false">'+icons[icon]+'</svg></button>'
 const soundButton=()=>control(muted?'音 OFF':'音 ON','sound','','sound')
 const header=s=>topbar('<span data-sl="title">'+s+'</span>',movie?.fullTen?'':control('スキップ','finish','','skip'))
 function shell(title,body){
  start('show',surface+header(title)+foot('<div class="slPanel">'+body+'</div>'))
 }
 function wake(){
  if(muted)return
  try{
   if(!ac)ac=new (globalThis.AudioContext||globalThis.webkitAudioContext)()
   if(ac.state==='suspended'||ac.state==='interrupted')ac.resume()?.catch?.(()=>{})
  }catch{}
 }
 function store(p,selected=id){
  
  if(!pendingReceipt())return false
  const next={...data,id:selected,pending:p}
  if(!commit(next))return false
  data=next;id=selected;return true
 }
 function atIndex(i){
  const p=data.pending
  return p.first+clamp(i,0,p.count-1)
 }
 function checkpoint(i){
  const p=data.pending
  if(p.opened===true&&p.cursor===i)return true
  return store({...p,opened:true,cursor:i})
 }
 function reset(){
  if(movie?.rapidPhoto){movie.rapidPhoto.width=movie.rapidPhoto.height=1}
  movie?.track?.stop();movie=null;book=null;SLprint.release()
 }
 function starter(){
  if(bag.length||data.pending||noSave)return
  reset()
  movie={starter:true,state:'foil',point:null,drag:0,progress:0,dir:1,index:0,tilt:0,lift:0}
  starterPanel(false)
 }
 function starterPanel(close){
  start('show',surface+topbar('初回無料パック','')+
   foot('<div class="slPanel slFirstPack"><div class="slHint">'+
    (close?'光のラインを左右どちらかにスワイプ':'パックをタップして拡大')+'</div>'+
    (close?control('無料で10人を迎える','cut','slWide big','action'):control('パックに寄る','zoom','slWide big','action'))+'</div>'))
 }
 function open(starterDir=0){
  if(!pendingReceipt())return title()
  const cutFrom=starterDir?movie?.progress||0:0
  reset()
  const p=data.pending,arr=bag.slice(p.first,p.first+p.count)
  if(p.count===50){
   
   
   if(p.screen!=='roster'&&!store({...p,screen:'roster'},p.first)){
    start('show',topbar('50連の結果','')+foot('<div class="slPanel"><p>保存を確認してから結果を開いてください。</p><button type="button" class="big" onclick="SLpack.open()">再試行</button></div>'))
    return
   }
   return receipt([],true)
  }
  const allRanks=arr.map(a=>a.rank),isLarge=p.count>viewSize,fullTen=p.count===10
  const debut=SLTutorial.starter(p)&&data.starterBoutV1===undefined
  
  const reel=arr.map((_,i)=>i),opener=isLarge?[]:allRanks
  const score=SLgroove.chart(allRanks,isLarge)
  const saved=Number.isInteger(p.cursor)?clamp(p.cursor,0,p.count-1):0,found=reel.findIndex(i=>i>=saved)
  const i=found<0?reel.length-1:found
  movie={score,arr,reel,opener,cutFrom,isLarge,fullTen,debut,seenImpact:false,done:false,rapidPhoto:null,index:i,track:SLgroove.transport(score),state:'foil',point:null,drag:0,tilt:0,lift:0,progress:0,
   dir:1,paused:false,at:0,lastKey:'',autoresume:false,stalled:false,photos:[],warmFill:0,faceAt:performance.now(),holdCut:0}
  
  
  if(!isLarge)try{ringScene.prefaces?.(arr)}catch{}
  if(p.opened===true){
   if(starterDir&&p.first===0&&p.count===10&&i===0){
    movie.dir=starterDir
    wake();movie.track.warm()
    if(calm())film(0,false)
    else{
     movie.state='focus'
     shell('パック開封','<div class="slHint">開封中</div>')
     if(!facesSettled(movie,0))waitCut(movie,2200)
    }
    return
   }
   film(score.cards[i].start,true)
   return
  }
  shell(p.count>1?p.count+'連パック':'おじパック','<div class="slHint">ドラッグで傾ける　・　'+((typeof OjiDesk!=='undefined'&&OjiDesk.large())?'クリック':'タップ')+'で開封へ</div>'+control('パックに寄る　›','zoom','slWide big','action'))
  movie.track.warm()
 }
 function zoom(){
  if(!interactive()||movie.state!=='foil')return
  wake();movie.track?.warm();sound('step',.54)
  movie.state='cut';movie.point=null;movie.drag=movie.lift=movie.tilt=0
  if(movie.starter)return starterPanel(true)
  shell('パック開封','<div class="slHint">光のラインを左右どちらかにスワイプ</div><div class="slNav">'+control('戻す','back','','back')+control('開封する　›','cut','slWide big','action')+'</div>')
 }
 function cut(dir=1){
  if(starting()){
   if(document.hidden||movie.state!=='cut')return
   wake()
   return drawBatch(10,dir)
  }
  if(!active()||movie.state!=='cut'||movie.holdCut)return
  if(!checkpoint(0))return
  movie.dir=dir;movie.cutFrom=movie.progress;movie.progress=0
  wake()
  
  
  if(facesSettled(movie,0)){film(0,false);return}
  movie.holdCut=performance.now();movie.progress=1
  waitCut(movie,1400)
 }
 function waitCut(m,ms){
  if(typeof SLWait==='undefined')return
  const proceed=()=>{
   if(movie!==m||!active()||document.hidden)return
   m.holdCut=0;film(0,false)
  }
  SLWait.run(signal=>ringScene.prefaces(m.arr,ms,true,signal),proceed,'カードを準備中',proceed)
 }
 function facesSettled(m,limit){
  try{if(!ringScene.facesReady||ringScene.facesReady(m.arr))return true}catch{return true}
  return limit>0&&performance.now()-m.faceAt>limit
 }
 function film(at,paused){
  const m=movie
  m.state='film';m.at=at;m.point=null;m.paused=paused;m.lastKey='';m.drag=0
  const count=m.reel.length
  shell(m.debut?'初回無料10連':m.isLarge?'50連カードめくり':'新加入',(!m.isLarge?'<div class="slDots" data-sl="beats" aria-hidden="true">'+m.reel.map(()=>'<span></span>').join('')+'</div>':'')+
   '<div class="slStatus" aria-live="off" data-sl="info">新加入</div>'+
   '<div class="slNav">'+(!m.fullTen&&!m.isLarge&&count>1?control('‹ 前へ','prev','','prev'):'')+
    (m.fullTen?control('スキップ ›','finish','big','next'):m.isLarge?'':control('一覧へ ›','next','big','next'))+'</div>')
  if(!paused){
   if(at===0&&!calm()){try{navigator.vibrate?.(12)}catch{}}
   m.track.play(at)
  }
  sync()
 }
 
 
 function reviewValues(o){
  return '<span class="slReviewValues">'+abilities(o).map((v,j)=>
   '<span data-board-stat="'+j+'"><span class="boardStatName">'+stats[j]+'</span> <strong>'+v+'</strong></span>'
  ).join('')+'</span>'
 }
 function sync(){
  const m=movie,i=m.index,k=m.score.cards[i],picked=m.reel[i],q=m.arr[picked],n=m.reel.length
  const inOpen=m.at<m.score.cards[0].start,shown=m.at>=k.impact-.00001
  const dealt=inOpen?SLprint.cascadeCount(m.at,m.opener.length,m.score.cards[0].start):m.arr.length
  const key=[inOpen,i,shown,m.paused,m.stalled,dealt,m.done].join('/')
  if(key===m.lastKey)return
  m.lastKey=key
  const text=(key,s)=>{const node=el(key);if(node)node.textContent=s}
  text('title',inOpen?(m.debut?'初回無料10連':'パック開封'):(m.isLarge?'カードめくり':m.debut?'初回無料10連':'新加入')+'　'+ordinal(i+1)+' / '+ordinal(n))
  const info=el('info')
  if(info)info.innerHTML=m.stalled?'保存を確認してから、もう一度お試しください':m.done?'10人全員のムービーを再生しました':inOpen?(dealt?'カード '+dealt+' / '+m.arr.length:'カードを開封中'):shown?
   '<span>'+boardTier(q.rank,true)+' <b>'+escapeFighter(q.name)+'</b></span>'+reviewValues(q):m.paused?'画面をタップすると続きを再生':'おじ入場'
  text('next',m.fullTen?(m.done?'10人の結果へ ›':'スキップ ›'):inOpen?'登場へ ›':'一覧へ ›')
  if(el('prev'))el('prev').disabled=i===0
  const dots=el('beats')?.children||[]
  for(let j=0;j<dots.length;j++)dots[j].style.background=j<i||j===i&&shown?gradeGlow[m.arr[m.reel[j]].rank]:j===i?'#d4ecff':'#304c62'
 }
 function freeze(){
  if(!movie||movie.paused)return
  const m=movie
  const at=m.track.pause()
  
  if(m.isLarge&&m.score.rapid)m.track.seek(m.at,true)
  else m.at=at
  m.paused=true;sync()
 }
 function resume(){
  if(!active()||movie.state!=='film'||!movie.paused||document.hidden)return
  const m=movie
  if(m.done)return
  m.paused=false;m.autoresume=m.stalled=false;m.track.play(m.at)
  
  sync()
 }
 function seek(dir,origin){
  if(!active()||movie.state!=='film')return
  const m=movie
  if(m.fullTen||m.isLarge)return
  const next=m.at<m.score.cards[0].start?0:(origin??m.index)+dir
  if(next<0)return
  if(next>=m.reel.length)return finish()
  if(!checkpoint(m.reel[next])){m.stalled=true;sync();return}
  if(m.isLarge&&next!==m.index)SLCardArt.drop(m.arr[m.reel[m.index]])
  m.stalled=false;m.index=next;m.at=m.score.cards[next][m.paused?'impact':'start']
  m.track.seek(m.at);sync()
 }
 function finish(){
  if(!active())return
  const m=movie,p=data.pending
  
  
  if(m.state==='film'&&!m.paused&&!m.done){m.track.outro();m.paused=true}
  if(m.state==='film')freeze()
  const initial=SLTutorial.starter(p)&&data.starterBoutV1===undefined
  const selected=initial?p.first+Math.max(0,SLTutorial.strongest(m.arr)):p.first
  if(!store({...p,screen:'roster'},selected)){
   if(m.state==='film'){m.stalled=true;sync()}
   return
  }
  m.track.stop();if(m.rapidPhoto){m.rapidPhoto.width=m.rapidPhoto.height=1};movie=null
  ten=page=p.first
  OjiUIFeedback.cue('uiGet');receipt(m.photos,true)
 }
 function renderStamp(arr,i,photos){
  const mini=photos[i]??document.createElement('canvas')
  mini.width=124;mini.height=201;SLprint.photo(arr[i],mini)
  mini.needsFace=!facesSettled({arr:[arr[i]]},0)
  photos[i]=mini
 }
 function frame(){
  if(!interactive())return
  boardBackdrop()
  const m=movie,quiet=calm()
  if(m.state==='focus'){
   
   
   if(facesSettled(m,2200))film(0,false)
   SLprint.pouch(0,0,1,m.cutFrom,m.dir,age,quiet)
   return
  }
  if(m.state!=='film'){
   const z=m.state==='cut'?quiet?1:Math.min(1,age/.39):0
   if(!m.point){m.tilt*=.87;m.lift*=.87;m.progress*=.71}
   if(m.holdCut){
    m.progress=m.cutFrom
    if(facesSettled(m,0)||performance.now()-m.holdCut>1400){m.holdCut=0;film(0,false);return}
   }
   SLprint.pouch(m.tilt,m.lift,z*z*(3-2*z),m.progress,m.dir,age,quiet)
   
   if(!m.starter&&!m.point&&m.state==='foil'&&age>.12&&m.warmFill<Math.min(viewSize,m.arr.length)&&age>.12+m.warmFill*.052){
    
    const i=m.warmFill++,at=performance.now()
    if(!m.slowStamp&&facesSettled({arr:[m.arr[i]]},0)){
     renderStamp(m.arr,i,m.photos);m.slowStamp=performance.now()-at>14
    }
   }
   return
  }
  if(m.done){
   SLprint.player(m.arr[m.index],m.score.cards[m.index],m.at,m.arr.length,0,true);return
  }
  if(!m.paused){
   const previous=m.at;m.at=m.track.read()
   
   
   
   const onBeat=!m.score.rapid
   if(!onBeat&&m.fullTen&&m.at>previous+.21){m.at=previous+.21;m.track.seek(m.at,true)}
   if(m.fullTen||m.isLarge){
    const current=m.score.cards[m.index]
    if(m.at>=current.end-.00001&&!m.seenImpact){
     
     
     m.at=current.impact;m.track.seek(m.at,!onBeat)
    }else if(m.index+1<m.score.cards.length&&m.at>=m.score.cards[m.index+1].impact){
     m.at=m.score.cards[m.index+1].start;m.track.seek(m.at,!onBeat)
    }
   }
  }
  if(m.at>=m.score.duration-.00001&&!m.paused){
   if(!m.fullTen){m.track.outro();m.paused=true;return finish()}
   m.done=true;m.track.outro();m.paused=true;sync()
   SLprint.player(m.arr[m.index],m.score.cards[m.index],m.at,m.arr.length,0,true);return
  }
  if(m.at<m.score.cards[0].start){SLprint.burst(m.at,m.opener,m.dir,quiet,m.score.cards[0].start,m.cutFrom);sync();return}
  const item=m.score.cards.find(p=>p.end>m.at+.00001)||m.score.cards[m.reel.length-1]
  if(item.i!==m.index){
   if((!m.isLarge||item.i%5===0||item.i+1===m.arr.length)&&!checkpoint(m.reel[item.i])){
    freeze();m.stalled=true;m.at=m.score.cards[m.index].end-.02;sync()
   }else{
    if(m.isLarge)SLCardArt.drop(m.arr[m.reel[m.index]])
    m.index=item.i;m.seenImpact=false
   }
  }
  if(!m.point)m.drag*=.76
  const current=m.score.cards[m.index],fighter=m.arr[m.reel[m.index]]
  if(m.isLarge){
   if(m.at>=current.impact&&m.rapidPhotoFor!==m.index){
    m.rapidPhoto??=document.createElement('canvas')
    const stamp=m.photos[m.index],p=m.rapidPhoto
    p.width=124;p.height=201
    if(stamp)p.getContext('2d').drawImage(stamp,0,0)
    else SLprint.photo(fighter,p)
    m.rapidPhotoFor=m.index
   }
   SLprint.rapidCard(fighter,current,m.at,m.rapidPhotoFor===m.index?m.rapidPhoto:null,quiet)
  }else SLprint.player(fighter,current,m.at,m.arr.length,quiet?0:m.drag,quiet||m.paused&&m.at===current.start)
  if(m.at>=current.impact-.00001)m.seenImpact=true
  sync()
 }
 function abortGesture(){
  if(!movie)return
  movie.point=null;movie.progress=0;movie.drag=0
 }
 function touch(e,step){
  if(!interactive()||document.hidden||movie.state==='focus')return
  const m=movie,x=e.clientX,y=e.clientY,element=e.currentTarget
  if(step===0){
   if(e.button!==undefined&&e.button!==0||m.point||e.isPrimary===false)return
   const rc=cv.getBoundingClientRect()
   if(!Number.isFinite(x+y)||!rc.width||!rc.height)return
   const fy=(y-rc.top)*H/rc.height
   if(m.holdCut)return
   const pos=SLprint.measure(1)
   m.point={id:e.pointerId,x,y,localX:(x-rc.left)/rc.width,limit:rc.width,axis:'',from:m.index,canCut:fy>=pos.lo-12&&fy<=pos.lo+pos.room+12}
   try{element.setPointerCapture(e.pointerId)}catch{}
   e.preventDefault?.();return
  }
  const p=m.point
  if(!p||p.id!==e.pointerId)return
  if(step===4&&element.hasPointerCapture?.(p.id))return
  if(step>=3||!Number.isFinite(x+y)){abortGesture();return}
  const dx=x-p.x,dy=y-p.y,dist=Math.hypot(dx,dy),hx=Math.abs(dx),hy=Math.abs(dy)
  if(dist>8&&!p.axis)p.axis=hx>hy*1.52?'x':'other'
  if(p.axis==='x'&&hy>Math.max(21,hx*.66))p.axis='other'
  if(m.state==='foil'){
   m.tilt=clamp(dx/(p.limit*.28),-1,1);m.lift=clamp(dy/(p.limit*.35),-1,1)
  }else if(m.state==='cut'&&p.axis!=='x'){m.progress=0
  }else if(p.axis==='x'){
   if(m.state==='cut'&&p.canCut){
    
    
    m.dir=dx<0?-1:1
    const width=SLprint.measure(1).w/420
    const available=width/2+(.5-p.localX)*m.dir
    m.progress=clamp(hx/(p.limit*clamp(available,.34,width)),0,1)
   }
   if(m.state==='film'&&m.at>=m.score.cards[0].start){
    m.drag=clamp(dx*420/p.limit,-106,106)
   }
  }
  if(step!==2)return
  e.preventDefault?.()
  m.point=null;m.drag=0
  if(m.state==='foil'){if(!p.axis&&dist<9)zoom();return}
  const swipe=p.axis==='x'&&hx>Math.max(38,p.limit*(m.state==='cut'?.19:.145))&&hx>hy*1.6
  if(m.state==='cut'){
   if(swipe&&p.canCut&&m.progress>=.68)cut(dx<0?-1:1)
   else m.progress=0
   return
  }
  if(m.state==='film'&&m.paused&&!m.done&&!swipe&&dist<12){wake();resume();return}
  if(swipe&&m.at>=m.score.cards[0].start)seek(dx<0?1:-1,p.from)
 }
 function act(a){
  if(!interactive())return
  const m=movie
  abortGesture()
  if(m.starter&&a!=='sound')return a==='zoom'?zoom():a==='cut'?cut():undefined
  if(a==='sound'){
   if(m.state==='film'&&!m.paused)m.at=m.track.read()
   soundSwitch();wake();m.track?.warm()
   if(m.state==='film'&&!m.paused)m.at=m.track.read()
   if(el('sound'))el('sound').textContent=muted?'音 OFF':'音 ON'
   return
  }
  if(a==='finish')return finish()
  if(m.fullTen&&m.done&&a==='next')return finish()
  if(a==='zoom')return zoom()
  if(a==='back'&&m.state==='cut'&&!m.holdCut)return open()
  if(a==='cut')return cut()
  if(m.state!=='film')return
  wake()
  if(a==='play'&&m.paused)resume()
  if(a==='prev')seek(-1)
  if(a==='next')seek(1)
 }
 function viewOwned(i){
  
  
  const fromDetail=mode==='profile'&&!!ui.querySelector('.profileTools')&&i===rosterViewed()
  if((!fromDetail&&(mode!=='list'||!ui.querySelector('.rosterDeck')))||pendingReceipt()||OjiChrome.paused()||
     !Number.isInteger(i)||!bag[i])return false
  releaseFoil()
  book={arr:[bag[i]],photos:[],focus:0,detail:true,owned:true,fromDetail,zoom:false,slide:0,queue:[],
   first:i,x:0,y:0,yaw:0,pitch:0,keys:null,hold:null,rect:'',at:0}
  sheet()
  return true
 }
 function closeOwned(){
  if(!ownedActive())return
  const detail=book.fromDetail
  releaseFoil();book=null
  if(detail)return profile()
  if(typeof boardResumeRoster==='function')boardResumeRoster()
  else roster(false)
 }
 function receipt(photos=[],fromFilm=false){
  if(!pendingReceipt()||data.pending.screen!=='roster')return
  const p=data.pending;ten=page=p.first
  const arr=bag.slice(p.first,p.first+p.count)
  const initial=SLTutorial.starter(p)&&data.starterBoutV1===undefined
  const best=initial?Math.max(0,SLTutorial.strongest(arr)):-1
  const savedStarter=Number.isInteger(p.starterPick)&&p.starterPick>=0&&p.starterPick<p.count?p.starterPick:null
  const focus=initial?(savedStarter??best):Number.isInteger(id)?clamp(id-p.first,0,p.count-1):0
  book={arr,photos,focus,initial,best,tap:null,fromFilm,detail:p.count===1,zoom:false,slide:0,queue:[],first:p.first,x:0,y:0,yaw:0,pitch:0,keys:null,hold:null,rect:'',at:0}
  if(p.count===50){
   book.bulk=true;book.bulkIntro=fromFilm;book.bulkAnimate=fromFilm&&!calm();book.bulkQueue=arr.map((q,i)=>({i,tries:0,after:0}))
   book.bulkPainted=[]
  }
  if(p.count>1&&p.count<=viewSize){
   for(let i=0;i<arr.length;i++)if(!photos[i])book.queue.push({i,after:0})
   for(let i=0;i<arr.length;i++)if(photos[i]?.needsFace||!facesSettled({arr:[arr[i]]},0))book.queue.push({i,after:1.06})
  }
  sheet()
 }
 function gallery(b){
  if(b.bulk)return {start:0,end:50}
  const n=b.arr.length,start=n>viewSize?Math.floor(b.focus/viewSize)*viewSize:0,end=Math.min(start+viewSize,n)
  if(n>viewSize&&b.galleryStart!==start){
   
   
   for(let i=0;i<n;i++)if(i<start||i>=end){
    const photo=b.photos[i]
    if(photo){photo.width=photo.height=1;delete b.photos[i]}
    SLCardArt.drop(b.arr[i])
   }
   b.galleryStart=start;b.queue=[]
   for(let i=start;i<end;i++)if(!b.photos[i])b.queue.push({i,after:0})
   for(let i=start;i<end;i++)b.queue.push({i,after:1.06})
  }
  return {start,end}
 }
 function bulkSheet(b){
  const intro=b.bulkIntro&&!calm(),selected=b.arr[b.focus]
  b.bulkIntro=false;b.fromFilm=false
  const tally=b.arr.reduce((nums,o)=>(nums[o.rank]++,nums),Array(5).fill(0))
  const legend='<div class="slBulkTally" aria-label="レアリティ別の加入人数">'+[4,3,2,1,0].filter(rank=>tally[rank]>0)
   .map(rank=>'<span data-rank="'+rank+'"><b>'+ranks[rank]+'</b> '+tally[rank]+'</span>').join('')+'</div>'
  
  
  
  let t=260
  const plan=b.arr.map(o=>{
   const hold=intro?(o.rank===4?700:o.rank===3?470:0):0
   const at=t+hold;t=at+(o.rank>=3?190:o.rank===2?84:68)
   return {at,hold}
  })
  const total=intro?t+260:0
  const tiles=b.arr.map((o,i)=>{
   const live=b.focus===i
   const label=ranks[o.rank]+' '+o.name
   return '<button type="button" class="slPick slBulkPick" data-sl="pick'+i+'" data-rank="'+o.rank+'" aria-pressed="'+live+'" aria-label="'+ordinal(i+1)+' '+escapeFighter(label)+'" style="--sl-ink:'+gradeGlow[o.rank]+';--sl-at:'+plan[i].at+'ms;--sl-hold:'+plan[i].hold+'ms" onclick="SLpack.select('+i+',event)" onkeydown="if(event.repeat)event.preventDefault()">'+
    '<span class="slBulkPrint" aria-hidden="true"><canvas width="72" height="86" data-sl="mini'+i+'"></canvas><i class="slBulkShade"></i><i class="slBulkGlint"></i><small class="slBulkRank">'+ranks[o.rank]+'</small><span class="slBulkName">'+escapeFighter(o.name)+'</span></span>'+
    (intro?'<i class="slBulkBack" aria-hidden="true"></i>'+(o.rank>=3?'<i class="slBulkBurst" aria-hidden="true"></i>':''):'')+
    '<span class="slBulkMark" aria-hidden="true">✓ 選択中</span></button>'
  })
  
  const mount=fragment=>{
   if(book!==b||!pendingReceipt())return
  bulkStop(b)
  start('list',topbar('50連の結果','')+'<section class="slBulkReceipt'+(intro?' is-reveal':'')+'" data-sl="bulkReceipt" style="--sl-total:'+total+'ms" aria-label="加入おじ50人">'+
   '<div class="slBulkHeading"><strong>50人が加入</strong>'+legend+'</div>'+
   '<div class="slBulkGrid" aria-label="加入順のカード50枚">'+(fragment?'':tiles.join(''))+'</div>'+
   '<div class="slBulkDock"><div class="slBulkSelected" aria-live="polite"><small data-sl="bulkIndex">'+ordinal(b.focus+1)+' / 50</small><b data-sl="bulkName">'+escapeFighter(selected.name)+'</b></div>'+
   control('カード詳細','bulk-detail','','bulkDetail')+control('おじリウムへ','bulk-home','big','bulkHome')+'</div></section>')
  if(fragment)ui.querySelector('.slBulkGrid').appendChild(fragment)
  if(intro)bulkBeat(b,plan,total)
  for(let i=0;i<50;i++)if(b.bulkPainted[i])copyBulk(i,true)
  }
  if(typeof SLWait==='undefined'||b.bulkPainted.some(Boolean))return mount()
  SLWait.run(async signal=>{
   const template=document.createElement('template'),fragment=document.createDocumentFragment()
   let tick=performance.now()
   for(let i=0;i<tiles.length;i+=10){
    if(signal.aborted)return
    template.innerHTML=tiles.slice(i,i+10).join('')
    fragment.appendChild(template.content)
    if(i===0)try{ringScene.prefaces(b.arr,0,true,signal)}catch{}
    if(i+10<tiles.length&&performance.now()-tick>5){await SLWait.yieldTask();tick=performance.now()}
   }
   return fragment
  },mount,'50人のカードを準備中',()=>mount())
 }
 
 
 function bulkBeat(b,plan,total){
  const live=()=>book===b&&b.bulk&&!b.detail&&mode==='list'&&el('bulkReceipt')?.classList.contains('is-reveal')
  const at=(ms,f)=>b.bulkTimers.push(setTimeout(()=>{if(live())f()},ms))
  b.bulkTimers=[]
  plan.forEach((q,i)=>{
   const rank=b.arr[i].rank
   if(q.hold)at(q.at-q.hold,()=>sound('chargeBuild',rank===4?.62:.48))
   at(q.at,()=>{sound('page',rank>=2?.34:.24);if(rank>=3)sound('chargeFull',rank===4?.74:.56)})
  })
  at(total,()=>bulkStop(b,true))
 }
 function bulkStop(b,settle=false){
  for(const id of b.bulkTimers??[])clearTimeout(id)
  b.bulkTimers=[]
  if(settle)el('bulkReceipt')?.classList.add('is-done')
 }
 function copyBulk(i,instant=false){
  const cell=el('pick'+i),node=el('mini'+i),sample=book.bulkPainted[i]
  if(!cell||!node||!sample)return
  const g=node.getContext('2d');g.clearRect(0,0,72,86);g.drawImage(sample,0,0)
  if(!instant&&book.bulkAnimate&&!calm())cell.classList.add('is-new')
  cell.classList.add('has-portrait')
 }
 function bulkFocus(b,i){
  const from=el('pick'+b.focus);from?.setAttribute('aria-pressed','false')
  b.focus=i
  const cell=el('pick'+i);cell?.setAttribute('aria-pressed','true')
  const number=el('bulkIndex'),name=el('bulkName')
  if(number)number.textContent=ordinal(i+1)+' / 50'
  if(name)name.textContent=b.arr[i].name
 }
 function bulkDetails(b){
  bulkStop(b,true)
  OjiUIFeedback.cue('uiDrawerOpen')
  resetReviewPose();b.tap=null;b.detail=true;b.slide=0;sheet()
  focusNav('grid')
 }
 function bulkFrame(b){
  
  
  if(!b.bulkQueue.length)return
  const at=performance.now(),until=at+5.4
  for(let i=0;i<3&&b.bulkQueue.length&&(i===0||performance.now()<until);i++){
   const q=b.bulkQueue[0]
   if(q.after>at)break
   b.bulkQueue.shift()
   if(!b.bulkScratch){b.bulkScratch=document.createElement('canvas');b.bulkScratch.width=72;b.bulkScratch.height=86}
   const stamp=b.bulkScratch
   let painted=false
   try{painted=ringScene.recruitMiniPortrait(b.arr[q.i],stamp)}catch{}
   if(painted){
    b.bulkPainted[q.i]=stamp;b.bulkScratch=null;copyBulk(q.i)
   }else if(++q.tries<36){
    q.after=at+Math.min(550,80+22*q.tries)
    b.bulkQueue.push(q)
   }
  }
 }
 
 
 const reviewUlt=o=>ultimates[ultimateOf(o)]?.name??'なし'
 const reviewPassive=o=>specialties[specialtyOf(o)]?.name??'なし'
 const firstPick='初戦で選択中：',bestNote='おすすめ（10人の中で総合力が最高）。',otherNote='別のおじも選べます。'
 const starterNote=b=>b.focus===b.best&&!Number.isInteger(data.pending.starterPick)?bestNote:otherNote
 const pickLabel=(b,i)=>ordinal(i+1)+' '+ranks[b.arr[i].rank]+' '+b.arr[i].name+(i===b.focus?'（選択中）':'')
 function reviewWidths(b){
  if(!b.widths){
   const widest=f=>b.arr.map(f).reduce((a,c)=>a.length>=c.length?a:c,'')
   b.widths={name:widest(o=>o.name),ult:widest(reviewUlt),passive:widest(reviewPassive)}
  }
  return b.widths
 }
 function reviewField(tag,id,value,measure){
  return '<'+tag+' class="slReviewField" data-fit="'+escapeFighter(measure)+'"><span data-sl="'+id+'">'+escapeFighter(value)+'</span></'+tag+'>'
 }
 function summaryPanel(b,o){
  const w=reviewWidths(b)
  return '<section class="slReviewSummary" aria-label="プレビュー中のおじ">'+
   '<div class="slReviewLead">'+reviewField('b','reviewName',o.name,w.name)+reviewValues(o)+'</div>'+
   '<div class="slReviewSkills"><span><small>ウルト</small> '+reviewField('span','reviewUlt',reviewUlt(o),w.ult)+'</span>'+
   '<span><small>常時</small> '+reviewField('span','reviewPassive',reviewPassive(o),w.passive)+'</span></div></section>'
 }
 function starterExplain(b,o){
  return '<div class="slStarterExplain">'+reviewField('b','starterName',firstPick+o.name,firstPick+reviewWidths(b).name)+
   reviewField('span','starterNote',starterNote(b),bestNote)+'</div>'
 }
 function sheet(){
  if(!book||(!book.owned&&!pendingReceipt()))return
  const b=book,n=b.arr.length,o=b.arr[b.focus]
  if(b.bulk&&!b.detail&&!b.zoom)return bulkSheet(b)
  const veil=b.fromFilm&&!calm()?'<i class="slReceiptWipe" aria-hidden="true"></i>':''
  b.fromFilm=false;b.nextThumb=0
  const ownedMarker=b.owned?'<span hidden data-sl-owned-card></span>':''
  const viewed=ordinal(b.focus+1)+' / '+ordinal(n)
  let surface=b.detail||b.zoom?foilSurface:previewSurface
  if(b.zoom){
   start('list',ownedMarker+'<div class="slZoomStage" role="dialog" aria-modal="true" aria-label="おじカードの拡大表示"><span hidden><span data-oji-header-slot></span></span>'+surface+navButton('拡大表示を閉じる','close','close-card','zoomClose','slZoomClose')+'</div>')
   el('zoomClose')?.focus({preventScroll:true})
   return
  }
  if(b.slide&&!calm())surface=surface.replace('class="slCardTouch"','class="slCardTouch slIncoming"').replace('class="slBrowseCard"','class="slBrowseCard slIncoming"').replace(' slIncoming"',' slIncoming" style="--sl-enter:'+String(b.slide*42)+'px"')
  b.slide=0
  
  
  const pageSlice=gallery(b),slice=b.detail?{start:0,end:0}:pageSlice
  const groupNo=Math.floor(b.focus/viewSize)+1,groups=Math.ceil(n/viewSize)
  const pager=!b.detail&&groups>1?'<div class="slGalleryPager" role="group" aria-label="10人ずつ表示">'+
   navButton('前の10人','prev','page-prev','pagePrev','slGalleryKey',groupNo===1)+
   '<span>'+ordinal(groupNo)+' / '+ordinal(groups)+' ページ</span>'+
   navButton('次の10人','next','page-next','pageNext','slGalleryKey',groupNo===groups)+'</div>':''
  const browse=n>1?'<div class="slBrowseArrows '+(b.detail?'slBrowseDetail':'slBrowseList')+'" role="group" aria-label="加入おじを一人ずつ切り替える">'+
   navButton('前のおじ','prev','review-prev','reviewPrev','slBrowsePrev',b.focus===0)+
   '<output class="slBrowseCount" aria-label="'+String(b.focus+1)+'人目、全'+String(n)+'人">'+viewed+'</output>'+
   navButton('次のおじ','next','review-next','reviewNext','slBrowseNext',b.focus===n-1)+'</div>':''
  const magnifier=navButton('カードを拡大','zoom','zoom-card','zoomOpen','slZoomOpen')
  const summary=!b.detail&&n>1?summaryPanel(b,o):''
  const statsLine='<div class="slSelected"><b>'+boardNamed(o)+'</b>'+abilities(o).map((a,i)=>'<span data-board-stat="'+i+'"><span class="boardStatName">'+stats[i]+'</span> <b>'+a+'</b></span>').join('')+'</div>'
  let content=''
  if(b.detail){
   content='<div class="slInspect"><div class="slBio">'+tier(o)+'<div class="boardRecruitIdentity"><span>'+escapeFighter(o.job)+'</span><span class="boardPhysical">'+o.cm+' cm　'+o.kg+' kg</span>'+boardGrowthLabel(o)+'</div>'+'</div>'+statsLine+profileSkillPanel(o)+'</div>'
  }else{
   content='<div class="slPicks" aria-label="加入したおじのカード">'+b.arr.slice(slice.start,slice.end).map((q,j)=>{
    const i=slice.start+j
    const selected=b.focus===i
   return '<button type="button" class="slPick" data-sl="pick'+i+'" aria-label="'+escapeFighter(pickLabel(b,i))+'" aria-pressed="'+selected+'" style="--sl-key:'+gradeGlow[q.rank]+';--sl-bg:'+boardRanks[q.rank].bed+'" onclick="SLpack.select('+i+',event)" onkeydown="if(event.repeat)event.preventDefault()"><canvas width="124" height="201" data-sl="thumb'+i+'" aria-hidden="true"></canvas><span class="slPreviewMark" aria-hidden="true">✓ 選択中</span>'+(b.initial?'<small class="slInitialNumber" aria-hidden="true">'+(i+1)+'</small><small class="slInitialName">'+escapeFighter(q.name)+'</small>':'')+'</button>'
   }).join('')+'</div>'
  }
  const below=b.detail&&!b.owned?(n>1?control('一覧へ','grid','slBrowseBack','grid'):btn('戻る',"SLpack.confirmFighter('scout')",'slBrowseBack')):''
  const debut=b.first===0&&n===10
  const initialControls=b.initial?starterExplain(b,o)+
   '<div class="slActions">'+(b.detail?below:control('詳しく見る','starter-detail','slBrowseBack','starterDetail'))+control('このおじさんで戦う','starter-fight','big','starterFight')+'</div>':''
  const controls=b.initial?initialControls:b.owned?'<div class="slActions slOwnedActions">'+control(b.fromDetail?'詳細へ':'名簿へ','owned-back','slBrowseBack','ownedBack')+'</div>':debut?
   '<div class="slActions">'+below+btn('すぐに対戦',"SLpack.confirmFighter('fight')")+btn('おじリウムへ ›',"SLpack.confirmFighter('home')",'big')+'</div>':
   (b.detail?'<div class="slActions">'+below+btn('このおじで対戦へ ›',"SLpack.confirmFighter('fight')",'big')+'</div>':
   '<div class="slActions slHalf">'+btn('このおじで対戦',"SLpack.confirmFighter('fight')")+btn('おじリウムへ ›',"SLpack.confirmFighter('home')",'big')+'</div>')
  start('list',veil+ownedMarker+surface+browse+magnifier+topbar(b.owned?'おじカード':b.initial&&!b.detail?'初回10連｜10人加入':b.detail?'加入おじの詳細':n+'人全員が加入！','')+summary+foot('<div class="slReceipt'+(b.detail?' slReceiptDetail':'')+'">'+(b.detail?'':'<div class="slSmall">カードを2回'+((typeof OjiDesk!=='undefined'&&OjiDesk.large())?'クリック':'タップ')+'で詳細。</div>')+pager+content+controls+'</div>'))
  for(let i=slice.start;i<slice.end;i++)copyThumb(i)
 }
 function copyThumb(i){
  const node=el('thumb'+i),image=book.photos[i]
  if(!node||!image)return
  const g=node.getContext('2d');g.clearRect(0,0,124,201);g.drawImage(image,0,0)
 }
 function resetReviewPose(){
  releaseFoil()
  book.yaw=book.pitch=book.at=0;book.rect=''
 }
 function focusNav(key,fallback=''){
  const item=el(key),other=fallback?el(fallback):null,node=item&&!item.disabled?item:other
  node?.focus?.({preventScroll:true})
 }
 function setReviewFocus(i){
  const b=book,p=data.pending
  if(b.initial&&i!==b.focus&&p.starterPick!==i&&!store({...p,starterPick:i}))return false
  b.focus=i
  return true
 }
 
 function inspectSelection(b){
  OjiUIFeedback.cue('uiDrawerOpen')
  resetReviewPose();b.tap=null;b.detail=true;b.slide=0;sheet()
  focusNav('grid','starterFight')
 }
 
 
 function updatePick(b,previous){
  const i=b.focus,o=b.arr[i],count=ui.querySelector('.slBrowseCount')
  if(!count||!el('reviewName')||!el('pick'+i)||!el('pick'+previous))return sheet()
  if(previous===i)return
  for(const k of [previous,i]){
   const cell=el('pick'+k)
   cell.setAttribute('aria-pressed',String(k===i))
   cell.setAttribute('aria-label',pickLabel(b,k))
  }
  count.textContent=ordinal(i+1)+' / '+ordinal(b.arr.length)
  count.setAttribute('aria-label',(i+1)+'人目、全'+b.arr.length+'人')
  el('reviewPrev').disabled=i===0
  el('reviewNext').disabled=i===b.arr.length-1
  el('reviewName').textContent=o.name
  el('reviewUlt').textContent=reviewUlt(o)
  el('reviewPassive').textContent=reviewPassive(o)
  const stats=abilities(o)
  ui.querySelectorAll('.slReviewLead .slReviewValues strong').forEach((node,j)=>node.textContent=stats[j])
  if(b.initial){
   el('starterName').textContent=firstPick+o.name
   el('starterNote').textContent=starterNote(b)
  }
 }
 function select(i,event=null){
  if(!listing()||!book||book.detail||book.zoom||OjiChrome.paused()||!Number.isInteger(i)||i<0||i>=book.arr.length||event?.defaultPrevented)return
  const b=book,now=performance.now()
  if(b.tap?.i===i&&b.focus===i){
   
   
   if(now-b.tap.at<125)return
   return inspectSelection(b)
  }
  if(b.bulk){
   bulkStop(b,true)
   bulkFocus(b,i);b.tap={i,at:now};OjiUIFeedback.cue('uiSelect');focusNav('pick'+i);return
  }
  const previous=b.focus
  if(!setReviewFocus(i))return
  b.tap={i,at:now}
  OjiUIFeedback.cue('uiSelect')
  updatePick(b,previous);focusNav('pick'+i)
 }
 function advance(delta){
  if(!listing()||!book||book.zoom||book.arr.length<2||OjiChrome.paused())return
  const b=book,want=b.focus+delta
  if(want<0||want>=b.arr.length)return
  if(b.bulk&&!b.detail){
   bulkFocus(b,want);b.tap=null;OjiUIFeedback.cue('uiSelect')
   focusNav('pick'+want);return
  }
  const active=document.activeElement?.dataset?.sl
  const inPick=document.activeElement?.classList?.contains('slPick')
  if(!setReviewFocus(want))return
  b.tap=null;OjiUIFeedback.cue(delta>0?'uiForward':'uiBack');resetReviewPose();b.slide=Math.sign(delta);sheet()
  if(active==='pagePrev'||active==='pageNext'){
   focusNav(active,active==='pagePrev'?'pageNext':'pagePrev')
  }else if(active==='reviewPrev'||active==='reviewNext'){
   
   
   focusNav(active,active==='reviewPrev'?'reviewNext':'reviewPrev')
  }else if(inPick){ui.querySelector('.slPick[aria-pressed="true"]')?.focus({preventScroll:true})}
 }
 function starterReady(){
  return listing()&&book?.initial&&!book.zoom&&SLTutorial.starter(data.pending)&&data.starterBoutV1===undefined
 }
 function offerStarter(){
  if(!starterReady())return false
  return OjiChrome.starterChoice(book.arr[book.focus],el('starterFight'))
 }
 function confirmStarter(){
  if(!starterReady()||!OjiChrome.starterChoiceOpen())return false
  if(!SLTutorial.stageStarter(book.first+book.focus))return false
  OjiUIFeedback.cue('uiConfirm')
  reset();return SLTutorial.resume()
 }
 function confirmFighter(destination){
  if(!listing()||!book||book.initial||book.zoom||!['stats','fight','home','scout'].includes(destination)||(destination==='scout'&&book.arr.length!==1))return
  
  
  const previous=id
  
  
  const keep=destination==='home'||destination==='scout'
  if(keep)globalThis.roomSpaceAfterPack=true
  const before=globalThis.packPrevEntrant
  id=keep?(Number.isInteger(before)&&before>=0&&before<book.first?before:previous):book.first+book.focus
  try{newSelection(destination)}
  finally{if(pendingReceipt())id=previous}
 }
 function menu(a){
  if(!viewing()||!book||OjiChrome.paused())return
  const b=book
  if(a==='close-card'&&b.zoom){
   resetReviewPose();b.zoom=false;b.slide=0;sheet();focusNav('zoomOpen');return
  }
  if(b.zoom)return
  if(a==='starter-detail'&&!b.detail&&starterReady())return inspectSelection(b)
  if(a==='starter-fight')return offerStarter()
  if(b.bulk&&!b.detail&&a==='bulk-detail')return bulkDetails(b)
  if(b.bulk&&!b.detail&&a==='bulk-home')return confirmFighter('home')
  if(a==='owned-back'&&b.owned)return closeOwned()
  if(a==='zoom-card'){resetReviewPose();b.tap=null;b.zoom=true;b.slide=0;sheet();return}
  if(a==='review-prev')return advance(-1)
  if(a==='review-next')return advance(1)
  if(!b.detail&&b.arr.length>viewSize){
   if(a==='page-prev')return advance(-viewSize)
   if(a==='page-next')return advance(viewSize)
  }
  if(a==='grid'&&b.detail&&b.arr.length>1){
   const from=document.activeElement?.dataset?.sl
   resetReviewPose();b.tap=null;b.detail=false;b.slide=0;sheet()
   if(from==='grid')ui.querySelector('.slPick[aria-pressed="true"]')?.focus({preventScroll:true})
  }
 }
 function releaseFoil(e=null){
  const b=book;if(!b||(e&&b.hold?.id!==e.pointerId))return
  const hold=b.hold;b.hold=null;b.keys=null;b.x=b.y=0
  const pane=ui.querySelector('.slCardTouch')
  if(pane){
   pane.dataset.held='0'
   try{if(hold&&pane.hasPointerCapture?.(hold.id))pane.releasePointerCapture(hold.id)}catch{}
  }
 }
 function reflection(e,type){
  if(!e)return
  if(type===3){releaseFoil(e);return}
  if(!viewing()||!(book?.detail||book?.zoom)||OjiChrome.paused())return
  const b=book,pane=e.currentTarget
  if(!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return
  if(type===0){
   if(e.isPrimary===false||(e.button!=null&&e.button!==0)||b.hold)return
   const r=pane.getBoundingClientRect();if(r.width<1||r.height<1)return
   b.keys=null
   b.hold={id:e.pointerId,sx:e.clientX,sy:e.clientY,
    x:.30*clamp(2*(e.clientX-r.left)/r.width-1,-1,1),
    y:.30*clamp(2*(e.clientY-r.top)/r.height-1,-1,1),
    w:Math.max(30,r.width*.46),h:Math.max(38,r.height*.37)}
   pane.dataset.held='1'
   try{pane.setPointerCapture?.(e.pointerId)}catch{}
  }
  const p=b.hold
  if(!p||p.id!==e.pointerId)return
  b.x=clamp(p.x+(e.clientX-p.sx)/p.w,-1,1)
  b.y=clamp(p.y+(e.clientY-p.sy)/p.h,-1,1)
  
  
 }
 function cardKey(e){
  if(!viewing()||!(book?.detail||book?.zoom)||book.hold||OjiChrome.paused()||e.altKey||e.metaKey||e.ctrlKey)return
  const key=e.key,b=book
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(key))return
  e.preventDefault();e.stopPropagation()
  if(key==='Home'){releaseFoil();return}
  
  const k=b.keys??{x:0,y:0}
  if(key==='ArrowLeft'||key==='ArrowRight')k.x=clamp(k.x+(key==='ArrowLeft'?-.45:.45),-1,1)
  else k.y=clamp(k.y+(key==='ArrowUp'?-.45:.45),-1,1)
  b.keys=k
 }
 function cardSurface(b,still){
  const pane=ui.querySelector(b.detail||b.zoom?'.slCardTouch':'.slBrowseCard');if(!pane)return null
  const natural=SLprint.cardRect(),rect=OjiDesk.logicalRect(ui),pw=rect.width||W,ph=rect.height||H
  const u=W/pw,v=H/ph,ratio=natural.w/natural.h
  let {x,y,w,h}=natural
  if(b.zoom){
   
   
   const ox=Math.max(0,Number(ui.querySelector('.slZoomStage')?.offsetTop)||0)
   const close=OjiDesk.logicalRect(ui.querySelector('.slZoomClose'))
   const top=Math.max(ox+60,(close?.bottom??rect.top)-rect.top+8),bottom=ph-11,usable=Math.max(12,bottom-top)
   const width=Math.max(12,Math.min(pw-24,usable*ratio))
   const height=width/ratio
   w=width*u;h=height*v;x=(W-w)/2;y=(top+(usable-height)/2)*v
  }else{
   const nav=ui.querySelector('.slBrowseArrows'),gridNav=nav&&!b.detail
   const compact=!!gridNav&&(ph<520||h/v<137)
   const magnifier=ui.querySelector('.slZoomOpen'),home=ui.querySelector('.bar .ojiHome')
   const homeRect=OjiDesk.logicalRect(home),footRect=OjiDesk.logicalRect(ui.querySelector('.foot'))
   const maxFoot=(footRect?.top??rect.bottom)-rect.top
   const top=ui.querySelector('.slReviewSummary')
   const bar=OjiDesk.logicalRect(ui.querySelector('.bar'))
   const topAt=Math.max(8,(bar?.bottom??rect.top+50)-rect.top+5)
   
   
   const zoomRight=homeRect&&(!gridNav||OjiDesk.large())?Math.max(5,rect.right-homeRect.right):pw*.04
   if(top){
    top.style.top=topAt+'px'
    top.style.right=(zoomRight+52)+'px'
   }
   const deckTop=top?topAt+(top.offsetHeight||36)+8:0
   const room=top?Math.max(29,maxFoot-deckTop-8):Infinity
   const zoomTop=Math.max(topAt,homeRect?.height?homeRect.bottom-rect.top+6:0)
   const maxNavCenter=maxFoot-(compact?24:gridNav?61:24)
   const clearance=zoomTop+44+8+(compact?22:gridNav?59:22)
   const crowded=compact&&maxNavCenter<clearance
   if(magnifier){
    magnifier.style.right=zoomRight+'px';magnifier.style.top=zoomTop+'px'
   }
   let center=210
   if(gridNav)center-=Math.min(pw*.056,compact?16:11)*u
   const reserved=b.detail&&nav?112:gridNav?(compact&&!crowded?146:110):102
   const scale=Math.min(1,(W-reserved*u)/w,room*v/h)
   const k=Math.max(.18,scale)
   if(k<1){y+=(h-h*k)/2;w*=k;h*=k}
   if(top)y=(deckTop+(room-h/v)/2)*v
   x=center-w/2
   if(nav){
    nav.classList.toggle('slBrowseCompact',compact);nav.classList.toggle('slBrowseCrowded',crowded)
    const mid=clamp((y+h/2)/v,Math.min(maxNavCenter,clearance),Math.max(23,maxNavCenter))
    nav.style.top=mid+'px'
   }
  }
  const r=[x/W,y/H,w/W,h/H].map(n=>(100*n).toFixed(3)+'%')
  if(r.join()!==b.rect){
   b.rect=r.join()
   pane.style.left=r[0];pane.style.top=r[1];pane.style.width=r[2];pane.style.height=r[3]
  }
  const face=pane.querySelector('.slCardFace');if(!face)return null
  
  
  const radius=Math.max(1,Math.hypot(b.yaw,b.pitch))
  const yaw=still?0:-18*b.yaw/radius,pitch=still?0:15*b.pitch/radius
  const transform=pitch||yaw?'rotateX('+pitch.toFixed(3)+'deg) rotateY('+yaw.toFixed(3)+'deg)':'none'
  if(face.style.transform!==transform)face.style.transform=transform
  const lx=b.keys?.x??(still?b.yaw:Math.sin(-yaw*Math.PI/180)/Math.sin(Math.PI*.1))
  const ly=b.keys?.y??(still?b.pitch:Math.sin(pitch*Math.PI/180)/Math.sin(Math.PI/12))
  return {canvas:face,sweep:ly,foil:clamp(.77*lx+.32*ly,-1,1)}
 }
 function receiptFrame(){
  if(!viewing())return
  if(listing()&&(!book||book.owned||book.first!==data.pending.first))receipt()
  const b=book,i=b.focus
  if(b.bulk&&!b.detail&&!b.zoom){
   
   
   bulkFrame(b);return
  }
  boardBackdrop()
  if(b.queue.length&&!b.detail&&!b.zoom&&age>=Math.max(b.queue[0].after,b.nextThumb??0)){
   const shot=b.queue.shift();if(b.initial)b.nextThumb=age+.115
   renderStamp(b.arr,shot.i,b.photos);copyThumb(shot.i)
  }
  const still=calm(),now=performance.now(),dt=b.at?Math.max(0,Math.min(.12,(now-b.at)/1000)):.017
  b.at=now
  const move=still?1:1-Math.exp(-dt/(b.hold ? .041 : .050))
  b.yaw+=(b.x-b.yaw)*move;b.pitch+=(b.y-b.pitch)*move
  if(!b.x&&Math.abs(b.yaw)<.003)b.yaw=0
  if(!b.y&&Math.abs(b.pitch)<.003)b.pitch=0
  const held=cardSurface(b,still)
  SLprint.player(b.arr[i],{i,impact:0,start:0},.6,b.arr.length,0,still,true,.09,held?.foil??0,held)
 }
 function leave(){reset()}
 function suspend(){
  if(!interactive())return
  const m=movie
  abortGesture()
  if(m.state==='film'&&!m.paused&&!m.done){freeze();m.autoresume=true}
 }
 function visible(){
  if(document.hidden){releaseFoil();return suspend()}
  if(active()&&movie.autoresume)resume()
 }
 document.addEventListener('visibilitychange',visible)
 globalThis.addEventListener?.('pagehide',()=>{releaseFoil();suspend()})
 globalThis.addEventListener?.('pageshow',e=>{
  if(e.persisted&&pendingReceipt()&&data.pending.count===50&&!el('bulkReceipt')&&!book?.detail&&!book?.zoom)resumeRecruitment()
  visible()
 })
 globalThis.addEventListener?.('blur',()=>{releaseFoil();if(interactive())abortGesture()})
 document.addEventListener('keydown',e=>{
  if(OjiChrome.paused()||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
  if(viewing()&&book){
   const key=e.key,target=e.target,b=book
   if(b.zoom){
    if(key==='Escape'){e.preventDefault();e.stopPropagation();menu('close-card');return}
    if(key==='Tab'){
     const close=el('zoomClose'),card=ui.querySelector('.slZoomStage .slCardTouch')
     const next=document.activeElement===close?card:close
     if(next){e.preventDefault();next.focus({preventScroll:true})}
    }
    return
   }
   if(key==='Escape'&&b.owned){e.preventDefault();closeOwned();return}
   if(key==='Escape'&&b.detail){e.preventDefault();menu('grid');return}
   if(b.bulk&&!b.detail&&(key==='ArrowUp'||key==='ArrowDown')&&target?.closest?.('.slBulkPick')){
    const stride=OjiDesk.large()?10:5
    e.preventDefault();advance(key==='ArrowUp'?-stride:stride);return
   }
   if(b.arr.length>1&&(key==='ArrowLeft'||key==='ArrowRight')&&target?.closest?.('.slBrowseArrows,.slPick')){
    e.preventDefault();advance(key==='ArrowLeft'?-1:1);return
   }
  }
  if(!interactive())return
  const key=e.key
  if((key==='Enter'||key===' ')&&e.target?.closest?.('button'))return
  const a=key==='Escape'?'finish':movie.state==='film'?
    ({ArrowLeft:'prev',ArrowRight:'next',Enter:'next',' ':'play'}[key]):
    ['Enter',' ','ArrowRight','ArrowLeft'].includes(key)?movie.state==='foil'?'zoom':'cut':''
  if(a){e.preventDefault();act(a)}
 })
 function holdForOjiHome(){
  if(!active()||movie.state!=='film'||movie.paused)return false
  freeze();return true
 }
 function resumeAfterOjiHome(){resume()}
 return {starter,starting,open,frame,finish,receipt,receiptFrame,viewOwned,ownedActive,select,confirmStarter,confirmFighter,touch,leave,reflection,cardKey,cardBlur:releaseFoil,holdForOjiHome,resumeAfterOjiHome,act(a){
  if(viewing())return menu(a)
  return act(a)
 }}
})()
