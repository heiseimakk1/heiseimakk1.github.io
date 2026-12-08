var rp=null;
/* ---------- 状態 ---------- */
const CORPSE={x:150,y:230,ang:-.85};
const rips=[];
function surf(x){let h=2.2*Math.sin(x*.045+t*.9)+1.3*Math.sin(x*.11-t*1.4+1)+.6*Math.sin(x*.23+t*2.1)+.3*Math.sin(x*.5-t*3.1);
  for(const r of rips){const a=t-r.t,d=Math.abs(x-r.x);if(d<a*9)h+=Math.sin(d*.8-a*7)*Math.exp(-a*1.3-d*.09)*r.s}return h}
const vents=[];
const soul={x:150,y:52,vx:0,vy:0,on:false,form:0};
for(const[a,b,n]of VENTS)for(let k=0;k<n;k++){const p=pick(ups,a,b);if(p)vents.push({x:p[0],y:p[1],next:R()*4,burst:0,n:a>2300?12:7,gap:a>2300?2.2:6})}
const downs=[],pull=[];const HPMAX={angler:3};
let frails=[],ejectT=0,pushT=0,inv=0,sv=null,deadT=0,maxSave=0;
/* 衰弱体：生きる力が弱った生き物（赤く鈍く光る）。魂はこれに乗り移れる */
{const put=(x,y0)=>{for(let y=y0;y<y0+300;y++)if(M[y*WW+x]&&!M[(y-1)*WW+x]){frails.push({x,y:y-10,vx:0,vy:0,dir:R()<.5?1:-1,tilt:.2,tt:.2,ph:R()*6,mouth:.35,col:[210,52,40],glow:.5,ok:true});return}};put(240,1560);put(70,2180)}
let host=null,cutT=0,cutDone=false,abil=0,abilCd=0,bumpCd=0,levi=null,hbT=0;const dust=[],burst=[];
let state='title',t=0,it=0,camX=0,camY=2300,flash=0,shake=0,bounced=false,ended=false,playT=0,flc=[255,255,255],fishCd=0;
const keys={};

/* ---------- 音 ---------- */
let AC=null,master,lp,droneG,muted=false,fearLP=null,fearSt=0;
function audioStart(){if(AC)return;try{try{AC=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'})}catch(e){AC=new(window.AudioContext||window.webkitAudioContext)()}/* iPhoneでプツプツしないよう、音の先読みを長めにとる */master=AC.createGain();master.gain.value=muted?0:.7;fearLP=AC.createBiquadFilter();fearLP.type='lowpass';fearLP.frequency.value=20000;fearLP.Q.value=.7;master.connect(fearLP);fearLP.connect(AC.destination);
  const len=AC.sampleRate*4,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);let l=0;for(let i=0;i<len;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.2}
  const src=AC.createBufferSource();src.buffer=buf;src.loop=true;lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;const ng=AC.createGain();ng.gain.value=.3;src.connect(lp).connect(ng).connect(master);src.start();
  droneG=AC.createGain();droneG.gain.value=.1;droneG.connect(master);
  [[55,.05],[82.4,.03],[110.6,.014],[164.8,.006]].forEach(([f,g],i)=>{const o=AC.createOscillator();o.frequency.value=f;const gg=AC.createGain();gg.gain.value=g;const lf=AC.createOscillator(),lg=AC.createGain();lf.frequency.value=.05+i*.03;lg.gain.value=g*.8;lf.connect(lg).connect(gg.gain);o.connect(gg).connect(droneG);o.start();lf.start()})
}catch(e){AC=null}}
function tone(f,dur,vol,type='sine',f2){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+dur);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(vol,n+.02);g.gain.exponentialRampToValueAtTime(.0001,n+dur);o.connect(g).connect(master);o.start(n);o.stop(n+dur+.05)}
const chime=()=>{[0,1,2].forEach(i=>setTimeout(()=>tone([880,1318,1760][i]*(.98+Math.random()*.04),2.2,.035),i*140))};
let sparkT=0;
$('mute').onclick=e=>{e.stopPropagation();muted=!muted;$('mute').style.opacity=muted?.35:1;if(master)master.gain.value=muted?0:.7};

/* ---------- 字幕・表示 ---------- */
const gest=()=>{const g=$('gest');g.classList.remove('on');void g.offsetWidth;g.classList.add('on')};

/* ---------- 入力 ---------- */
const joy={on:false,ox:0,oy:0,x:0,y:0,id:null},jel=$('joy'),knob=$('knob');
function start(){if(state!=='title')return;audioStart();$('title').style.opacity=0;$('title').style.pointerEvents='none';const f=$('fade');f.style.transition='opacity .9s';f.style.opacity=1;
  setTimeout(()=>{state='intro';it=0;camX=clamp(150-W/2,0,WW-W);camY=230-H*.45+320;f.style.transition='opacity 3.5s';f.style.opacity=0;$('skip').style.display='block'},950)}
$('title').addEventListener('pointerdown',e=>{e.preventDefault();start()});
addEventListener('pointerdown',e=>{if(state==='title'||e.target.closest('.btn'))return;audioStart();if(host&&e.clientX>innerWidth/2){rp={id:e.pointerId,t:performance.now(),done:false};return}if(!host&&soul.on&&state==='play'&&e.clientX>innerWidth/2){soulPulse(true);return}joy.on=true;joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.x=joy.y=0;jel.style.left=e.clientX+'px';jel.style.top=e.clientY+'px';jel.style.opacity=soul.on?1:0;knob.style.transform=''});
addEventListener('pointermove',e=>{if(!joy.on||e.pointerId!==joy.id)return;let dx=(e.clientX-joy.ox)/38,dy=(e.clientY-joy.oy)/38;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}joy.x=dx;joy.y=dy;knob.style.transform=`translate(${dx*30}px,${dy*30}px)`});
const jend=e=>{if(rp&&e.pointerId===rp.id){if(!rp.done&&performance.now()-rp.t<450)useAbility();rp=null;return}if(e.pointerId!==joy.id)return;joy.on=false;joy.x=joy.y=0;jel.style.opacity=0};
addEventListener('pointerup',jend);addEventListener('pointercancel',jend);

addEventListener('keydown',e=>{if(e.key===' '&&!keys[' ']&&host)rp={id:'key',t:performance.now(),done:false};else if(e.key===' '&&!keys[' ']&&!host)soulPulse(true);keys[e.key]=1;if(state==='title'&&(e.key==='Enter'||e.key===' '))start()});addEventListener('keyup',e=>{keys[e.key]=0;if(e.key===' '&&rp&&rp.id==='key'){if(!rp.done&&performance.now()-rp.t<450)useAbility();rp=null}});
$('skip').onclick=e=>{e.stopPropagation();if(state==='intro'){it=13.4;soul.form=1}};

