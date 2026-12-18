SET.tutDone=true;window.__ev=[];window.__ph='title';window.__sh=[];
(()=>{const gl=renderer.getContext();
 const w=(n,lab)=>{const o=gl[n].bind(gl);gl[n]=function(...a){const t=performance.now();const r=o(...a);const wd=lab==='tex'?(a[a.length-1]&&a[a.length-1].width||a[3]||0):0;if(!(lab==='tex'&&wd<=64))__ev.push([__ph,Math.round(gT*10)/10,lab,Math.round((performance.now()-t)*10)/10,wd]);return r}};
 w('linkProgram','link');w('texImage2D','tex');
 const ss=gl.shaderSource.bind(gl);gl.shaderSource=function(sh,src){if(/gl_FragColor/.test(src)&&__ph==='play'){
   const d=(src.match(/#define [A-Z_0-9]+/g)||[]).map(x=>x.replace('#define ','')).filter(x=>/^(USE_|SHADOWMAP|DOUBLE|FLIP|FLAT|ALPHATEST|PREMULT|DITHER)/.test(x)).join(',');
   const nm=(src.match(/SHADER_NAME (\w+)/)||[])[1];const uni=(src.match(/uniform \w+ \w+/g)||[]).slice(-3).join(';');__sh.push(Math.round(gT*10)/10+' '+nm+' ['+d+'] len'+src.length+' '+uni)}return ss(sh,src)};
 const oc=document.createElement.bind(document);document.createElement=function(t){if(t==='canvas'&&__ph==='play'){const st=(new Error().stack||'').split('\n').slice(2,6).map(x=>(x.match(/at (\S+)/)||[])[1]+':'+(x.match(/:(\d+):\d+\)?$/)||[])[1]).join('<');__sh.push(Math.round(gT*10)/10+' CANVAS '+st)}return oc(t)};
 let rt=0;const or=renderer.render.bind(renderer);renderer.render=function(a,c){const t=performance.now();or(a,c);rt+=performance.now()-t};
 const cf=renderer.copyFramebufferToTexture.bind(renderer);renderer.copyFramebufferToTexture=function(a,c){const t=performance.now();cf(a,c);rt+=performance.now()-t};
 window.__js=[];window.__sum=[0,0];const of=frame;frame=function(ts){const t=performance.now();rt=0;of(ts);const d=performance.now()-t-rt;if(__ph==='play'&&rt>0){__sum[0]+=d;__sum[1]++;if(d>5)__js.push([Math.round(gT*10)/10,Math.round(d)])}};
 const rc=resolveContact;resolveContact=function(k){const r=Math.random();if(r<.4){ant.guard=true;ant.guardT=gT}else if(r<.7){ant.guard=true;ant.guardT=gT-9;ant.bubble=100}else{ant.inv=gT+.5}const v=rc(k);ant.guard=false;return v};
})()
