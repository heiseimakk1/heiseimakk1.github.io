 

const SLgroove=(()=>{
 const bpm=150,beat=60/bpm,rate=24000,TAU=Math.PI*2,loop=beat*16
 
 const eighth=beat/2,sixteenth=beat/4,thirtySecond=beat/8
 const stamp=()=>performance.now()*.001
 const mod=(x,m)=>((x%m)+m)%m
 function chart(ranks,rapid=false){
  if(rapid){
   let ms=380
   const cards=ranks.map((rank,i)=>{
    const lead=[40,42,85,108,125][rank]??40,hold=[60,67,230,335,470][rank]??60
    const p={i,rank,start:ms/1000,impact:(ms+lead)/1000,end:(ms+lead+hold)/1000}
    ms+=lead+hold
    return p
   })
   return {bpm,beat,cards,duration:ms/1000,peak:Math.max(...ranks),rapid:true}
  }
  const time=b=>Math.round(1000*b*beat)/1000
  let b=3
  const cards=ranks.map((rank,i)=>{
   const lead=[1,1,2,2,3][rank]||1,hold=i===ranks.length-1?2:1
   const p={i,rank,lead,start:time(b),impact:time(b+lead),end:time(b+lead+hold),bar:b+lead}
   b+=lead+hold
   return p
  })
  return {bpm,beat,cards,last:b,duration:time(b),peak:Math.max(...ranks),tail:2.1}
 }
 function make(duration,circular=false){
  const a=new Float32Array(Math.ceil(duration*rate))
  const mtof=n=>440*2**((n-69)/12)
  let seed=circular?731533:928217
  function voice(start,len,v,src,attack=.003,d=.95){
   const at=Math.round(start*rate),span=Math.round(len*rate)
   for(let n=0;n<span;n++){
    let i=at+n
    if(circular){if(i<0||i>=a.length)i=mod(i,a.length)}
    else if(i<0)continue
    else if(i>=a.length)break
    const t=n/rate,u=n/span
    a[i]+=v*Math.min(1,t/attack)*(1-u)**d*src(t,u)
   }
  }
  function tone(at,dur,f,v,mul=.08,bend=f,att=.008,decay=1.8){
   let p=0
   voice(at,dur,v,(t,u)=>{
    p+=TAU/rate*(f+(bend-f)*(1-u)**6)
    return Math.sin(p)+mul*(.55*Math.sin(p*2.002)+Math.sin(p*3.005)+.4*Math.sin(p*5.015))
   },att,decay)
  }
  function air(at,dur,lo,hi,v,att=.004,s=1.62){
   const l=1-Math.exp(-TAU*lo/rate),h=1-Math.exp(-TAU*hi/rate)
   let a=0,b=0
   voice(at,dur,v,()=>{
    const n=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1
    a+=h*(n-a);b+=l*(n-b);return a-b
   },att,s)
  }
  function note(at,n,d,v,m=.15,att=.006){tone(at,d,mtof(n),v,m,mtof(n),att)}
  function shimmer(at,n,v,dec=.43){
   const f=mtof(n)
   tone(at,dec,f,v,.085,f*1.012,.003,1.3)
   tone(at+.002,.11,f*2.63,.18*v,0,f*2.63,.004)
   tone(at+thirtySecond,dec*.67,f*1.996,v*.23,.02,f*2.00,.01)
   tone(at+sixteenth,dec*.64,f*.997,.24*v,.03,f*.996,.018)
  }
  return {a,tone,note,air,shimmer,voice,mtof}
 }
 function bedMap(){
  const {a,tone,note,air,voice,mtof}=make(loop,true)
  
  
  const chords=[[50,53,57,60,64],[46,50,53,57,60],[53,57,60,62,67],[48,52,55,57,62]]
  const bass=[38,34,41,36], riff=[[74,,72,69,65,,69,72],[69,,72,74,77,,74,72],[72,,74,77,79,,77,72],[67,,69,72,76,,72,69]]
  for(let b=0;b<4;b++){
   const t=b*4*beat;const chord=chords[b]
   chord.forEach((n,z)=>{
    const f=mtof(n)
    
    voice(t-.093,1.84,.091-z*.008,(s,u)=>{
     const p=TAU*f*s
     const drift=.84+.12*Math.sin(TAU*(s*.62+z*.18))
     const cut=Math.min(1,Math.max(0,(1-u)*8.25))
     return drift*cut*(Math.sin(p+Math.PI*z*.17)+.28*Math.sin(p*1.003+z)+.13*Math.sin(p*2.001+.43*z))
    },.136,.5)
   })
   for(let n=0;n<8;n++){
    const p=t+n*.5*beat,q=n%2?bass[b]+(n===3?7:12):bass[b]
    note(p+.002,q,.243,n%2?.103:.168,.81,.009)
    if(n===6)note(p+.125,bass[b]+7,.20,.076,.66,.01)
    const lead=riff[b][n]
    if(lead){
     note(p+.015,lead,.188,.045,.26,.017)
     note(p+.165,lead,.20,.017,.23,.015)
    }
    air(p+.006,n%2?.075:.097,3870,9440,n%2?.152:.108,.004)
    if(n===7||n===5)air(p+.086,.056,3610,8920,.088,.004)
   }
   for(let k=0;k<4;k++){
    const p=t+k*beat
    if(k===0||k===2||b%2&&k===3){
     tone(p,.23,45,.43,.08,191,.002,1.8)
     air(p+.004,.055,1990,7400,.116)
    }
    if(k===1||k===3){
     tone(p,.129,169,.122,.2,250,.001)
     air(p,.128,718,7470,.294,.003)
     air(p+.016,.114,936,5840,.164)
    }
   }
  }
  
  for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*1.17)*.74
  return a
 }
 function fxMap(score){
  const {a,tone,note,air,shimmer}=make(score.duration+(score.tail||.012))
  air(0,.182,1390,9250,.58);air(.013,.135,510,3680,.29)
  tone(.004,.24,56,.38,.12,189,.001)
  for(let j=0;j<Math.min(10,score.cards.length);j++)air(eighth+j*thirtySecond,.105,458,6080,.084+(j%4)*.01,.006)
  if(score.peak>=2){
   [74,79,81,86,88,91].slice(0,3+Math.min(3,score.peak)).forEach((n,i)=>shimmer(sixteenth+thirtySecond*i,n,.072-i*.004))
   air(sixteenth,beat,513,5970,.22,eighth)
  }
  for(const card of score.cards){
   const p=card.impact,n=card.rank
   if(score.rapid){
    air(p-.021,.047,1170,5050+n*830,.11+n*.038,.002)
    if(n>=2){
     tone(p,.23+n*.022,67-4*n,.18+n*.028,.16,190,.003)
     const ring=n===2?[77,84,88]:n===3?[74,81,86,91]:[74,81,86,90,93]
     ring.forEach((m,j)=>shimmer(p+j*.042,m,.065+n*.009-j*.003,.26+n*.038))
    }
    continue
   }
   
   
   if(n>=2){
    air(p-beat,beat-.012,1230+n*154,6090,.23+n*.025,beat-.065,.32)
    const lift=n===2?[69,74]:n===3?[65,69,74,77]:[62,65,69,72,74,77]
    lift.forEach((key,j)=>{
     const left=lift.length-j
     const delta=n===4&&left<=4?left*thirtySecond:
      n===4?eighth+(left-4)*sixteenth:n===2?left*eighth:left*sixteenth
     shimmer(p-delta,key,.046+j*.007,Math.min(.155,delta-.008))
    })
    if(n===4){tone(p-2*beat,beat+eighth,53,.12,.11,141,eighth,1.35);air(p-2*beat,beat+eighth,191,797,.2,eighth)}
   }else air(p-sixteenth,sixteenth-.009,1260,4590,.088,.054)
   air(p,.058,1136,8433,.60,.001)
   tone(p,.165,83-7*n,.45,.20,242,.001)
   air(p,.128,179,2430,.38,.002)
   if(n>=1){
    const palette=[[79,86,91],[74,81,86,90,93],[77,81,86,89,93,98],[74,79,81,86,90,93,98]]
    palette[n-1].forEach((m,j)=>shimmer(p+j*thirtySecond,m,.096+(n>=2?.018:0)-j*.007,n===1?.205:.29))
   }
   if(n>=2){
    tone(p,.246+n*.024,44,.14+n*.03,.24,79+n*7,.002)
    air(p,.24+n*.024,64,531,.21+n*.026,.004)
   }
   if(n>=3){
    
    const ring=n===3?[86,92,96]:[86,88,93,96]
    ring.forEach((m,j)=>shimmer(p+beat+j*thirtySecond,m,.035-j*.005,.23))
    air(p+sixteenth,.25,2158,9822,.085,.018)
   }
  }
  if(score.tail){
   
   
   const T=score.duration
   air(T-beat*.5,beat*.5,1800,9000,.1,beat*.45,.4)
   ;[62,65,69,74].forEach((m,j)=>note(T-beat*.5+j*beat*.125,m,.16,.05+j*.008,.2,.006))
   tone(T,.75,46,.52,.08,160,.002,1.25)
   air(T+.004,.09,1900,7600,.22)
   note(T+.002,38,1.5,.2,.62,.012)
   note(T+.004,50,1.35,.11,.4,.014)
   ;[62,65,69,72,76].forEach((m,j)=>note(T+.006+j*.004,m,1.55-j*.08,.062-j*.006,.18,.02))
   ;[74,77,81,86,89].forEach((m,j)=>shimmer(T+j*thirtySecond,m,.078-j*.006,.62+j*.05))
   air(T+.01,1.6,2600,9800,.15,.004,1.05)
   air(T+.02,1.1,220,1500,.12,.01,1.4)
  }
  for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*.91)*.63
  return a
 }
 function tracks(score){return {bed:bedMap(),fx:fxMap(score)}}
 function soundMap(score){
  const {bed,fx}=tracks(score),a=new Float32Array(Math.ceil((score.duration+.02)*rate))
  for(let i=0;i<a.length;i++)a[i]=(bed[i%bed.length]+(fx[i]||0))*.85*Math.min(1,Math.max(0,(score.duration+.012-i/rate)*16))
  return a
 }
 function transport(score){
  let buffers=null,bg=null,sfx=null,worker,ctx,audioZero=null,preparing=false,disposed=false,playing=false
  let wall=0,abs=0,seen=0,cursor=0,anchor=0,ending=false
  function hush(node){
   if(!node)return
   try{
    const t=ctx.currentTime
    if(ctx.state==='running'){
     node.g.gain.cancelScheduledValues(t);node.g.gain.setValueAtTime(node.g.gain.value,t)
     node.g.gain.linearRampToValueAtTime(0,t+.013);node.s.stop(t+.015)
    }else{node.s.stop();node.s.disconnect();node.g.disconnect()}
   }catch{}
  }
  function fade(node,len){
   if(!node)return
   try{
    const t=ctx.currentTime
    if(ctx.state!=='running')return hush(node)
    node.g.gain.cancelScheduledValues(t);node.g.gain.setValueAtTime(node.g.gain.value,t)
    node.g.gain.linearRampToValueAtTime(0,t+len);node.s.stop(t+len+.02)
   }catch{hush(node)}
  }
  function silent(){
   hush(bg);hush(sfx);bg=sfx=audioZero=null
  }
  function output(){
   let p=ctx.currentTime
   if(typeof ctx.getOutputTimestamp==='function'){
    const q=ctx.getOutputTimestamp()
    if(q.contextTime>0&&q.performanceTime>0){
     const a=q.contextTime+Math.min(.06,Math.max(0,stamp()-q.performanceTime*.001))
     if(p-a>=0&&p-a<=.5)return a
    }
   }
   return p-Math.min(.22,ctx.outputLatency||0)
  }
  function logical(){
   if(!playing)return abs
   if(audioZero!==null&&ctx?.state==='running')return seen=Math.max(seen,output()-audioZero)
   return seen=Math.max(seen,stamp()-wall)
  }
  function position(a){return Math.min(score.duration,cursor+Math.max(0,a-anchor))}
  function accept(pcm){
   worker?.terminate();worker=null
   if(disposed||!ac||!pcm?.bed||!pcm?.fx)return
   try{
    ctx=ac
    buffers={}
    for(const k of ['bed','fx']){
     const buf=ctx.createBuffer(1,pcm[k].length,rate)
     buf.getChannelData(0).set(pcm[k]);buffers[k]=buf
    }
   }catch{buffers=null}
  }
  function warm(){
   if(disposed||preparing||muted||!ac||typeof ac.createBuffer!=='function')return
   preparing=true
   const fallback=()=>{if(!disposed&&!buffers)accept(tracks(score))}
   try{
    worker=new Worker('sl-score.js')
    worker.onmessage=e=>accept(e.data)
    worker.onerror=e=>{e.preventDefault?.();fallback()}
    worker.postMessage(score)
   }catch{fallback()}
  }
  function part(buffer,time,offset,repeating){
   const s=ctx.createBufferSource(),g=ctx.createGain(),vol=.85
   s.buffer=buffer;s.loop=repeating
   s.connect(g);g.connect(typeof OjiOptions==='undefined'?ctx.destination:OjiOptions.bus(ctx,repeating?'bgm':'sfx'))
   const fade=repeating&&offset>.002?.022:.002
   g.gain.setValueAtTime(.0001,time);g.gain.linearRampToValueAtTime(vol,time+fade)
   s.onended=()=>{try{s.disconnect();g.disconnect()}catch{}}
   s.start(time,offset)
   return {s,g}
  }
  function accents(a){
   hush(sfx);sfx=null
   if(audioZero===null||!buffers)return
   const when=Math.max(ctx.currentTime+.004,a+audioZero,anchor+audioZero)
   const off=position(when-audioZero)
   if(off>=score.duration)return
   sfx=part(buffers.fx,when,off,false)
  }
  function audio(a){
   if(muted||!ctx||ctx.state!=='running'){
    if(bg){silent();wall=stamp()-a}
   }else if(!bg&&buffers&&playing&&position(a)<score.duration){
    const when=ctx.currentTime+.018
    try{
     bg=part(buffers.bed,when,mod(a,loop),true)
     audioZero=when-a
     accents(a)
    }catch{silent();wall=stamp()-a}
   }
  }
  function read(){
   const a=logical();audio(a);return position(a)
  }
  function play(at=position(abs)){
   if(playing)return seek(at)
   if(Math.abs(at-position(abs))>.00008){
    cursor=at;anchor=abs
   }
   playing=true;seen=abs;wall=stamp()-abs
   warm();audio(abs)
  }
  function pause(){
   abs=logical();playing=false;silent()
   return position(abs)
  }
  function seek(at,immediate=false){
   const a=logical(),grid=Math.ceil((a+.087)/beat)*beat
   cursor=Math.max(0,Math.min(score.duration,at))
   
   
   anchor=playing&&!immediate?grid:a
   if(playing)try{accents(a)}catch{hush(sfx);sfx=null}
   return cursor
  }
  function stop(){
   playing=false;disposed=true;worker?.terminate();worker=null
   
   if(ending&&ctx){fade(bg,.25);fade(sfx,.45);bg=sfx=audioZero=null}else silent()
   ctx=buffers=null
  }
  function outro(){
   
   
   if(!playing||!ctx||!bg||ctx.state!=='running')return stop()
   abs=logical();playing=false;ending=true
   fade(bg,.16);bg=null
  }
  return {warm,read,play,pause,seek,stop,outro}
 }
 return {chart,soundMap,tracks,rate,loop,transport}
})()

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=e=>{const t=SLgroove.tracks(e.data);self.postMessage(t,[t.bed.buffer,t.fx.buffer]);self.close()}
}
