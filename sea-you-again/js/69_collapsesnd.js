/* ---------- 天井崩落の音：ぶつかった瞬間の重低音＋そのまま続く崩落音（録音ファイル、約14秒） ----------
   読み込めなかったときは、これまでの合成音で代用する */
const CSD={buf:null,loading:false,failed:false,src:null,g:null};
async function csdLoad(){if(CSD.buf||CSD.loading||CSD.failed||!AC)return;CSD.loading=true;
  for(const ext of['ogg','mp3']){try{const r=await fetch('audio/collapse.'+ext);if(!r.ok)continue;const ab=await r.arrayBuffer();CSD.buf=await new Promise((ok,ng)=>{const p=AC.decodeAudioData(ab,ok,ng);if(p&&p.catch)p.catch(ng)});break}catch(e){CSD.buf=null}}
  CSD.loading=false;if(!CSD.buf)CSD.failed=true}
{const _imp=FXC.impact;FXC.impact=function(){if(!AC||!master||!CSD.buf){csdLoad();return _imp()}
  try{if(AC.state!=='running')AC.resume()}catch(e){}
  try{const g=AC.createGain();g.gain.value=1;g.connect(master);const s=AC.createBufferSource();s.buffer=CSD.buf;s.connect(g);s.start(AC.currentTime+.01);CSD.src=s;CSD.g=g}catch(e){_imp()}}}
/* 最初のタップのあと、裏で読み込んでおく */
setInterval(()=>{try{if(AC&&!CSD.buf&&!CSD.loading&&!CSD.failed)csdLoad()}catch(e){}},1500);
