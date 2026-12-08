/* ---------- エンディング曲：録音楽器で作った曲（約58秒）に差し替え ----------
   場面の時間割に合わせて作ってある：17.4秒＝魂が四方へ解き放たれる瞬間に最強打、44.4秒＝END が出る瞬間に鐘が降り始める。
   読み込めなかったときは、これまでの合成音の曲で代用する */
const EMU={buf:null,loading:false,failed:false,src:null,g:null};
async function emuLoad(){if(EMU.buf||EMU.loading||EMU.failed||!AC)return;EMU.loading=true;
  for(const ext of['ogg','mp3']){try{const r=await fetch('audio/ending_music.'+ext);if(!r.ok)continue;const ab=await r.arrayBuffer();EMU.buf=await new Promise((ok,ng)=>{const p=AC.decodeAudioData(ab,ok,ng);if(p&&p.catch)p.catch(ng)});break}catch(e){EMU.buf=null}}
  EMU.loading=false;if(!EMU.buf)EMU.failed=true}
const _emuScore0=endScore;
endScore=function(){if(!AC)return;try{if(AC.state!=='running')AC.resume()}catch(e){}
  if(!EMU.buf){emuLoad();return _emuScore0()}
  emuStop(.2);const n=AC.currentTime,g=AC.createGain();g.gain.value=.85;g.connect(master);
  const s=AC.createBufferSource();s.buffer=EMU.buf;s.connect(g);s.start(n+.05);EMU.src=s;EMU.g=g;_es.end=n+EMU.buf.duration};
function emuStop(sec){const s=EMU.src,g=EMU.g;if(!s)return;EMU.src=EMU.g=null;try{const n=AC.currentTime;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(0,n+sec);setTimeout(()=>{try{s.stop();g.disconnect()}catch(e){}},sec*1000+200)}catch(e){}}
/* 最初のタップのあと、裏で読み込んでおく。エンディングから出たら、ゆっくり消す */
setInterval(()=>{try{if(AC&&!EMU.buf&&!EMU.loading&&!EMU.failed)emuLoad();if(EMU.src&&state!=='ending')emuStop(1.5)}catch(e){}},1500);
