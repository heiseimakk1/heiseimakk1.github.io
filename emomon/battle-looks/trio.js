function deck31(live=false){
// All controls use one 16-unit pixel grid. The second path is a quieter value.
function gameIcon26(name){
 const bars=['M1 9H5V14H1Z','M6 6H10V14H6Z','M11 2H15V14H11Z']
 const glyphs={
  camera:['M1 3H9V4H10V12H9V13H1V12H0V4H1ZM2 5V7H5V5ZM11 6H12V5H13V4H15V12H13V11H12V10H11Z'],
  pause:['M3 2H7V14H3ZM9 2H13V14H9Z'],
  play:['M3 1H5V2H7V3H8V4H10V5H11V6H13V7H14V9H13V10H11V11H10V12H8V13H7V14H5V15H3Z'],
  fast:['M1 3H3V4H4V5H5V6H7V7H8V9H7V10H5V11H4V12H3V13H1ZM8 3H10V4H11V5H12V6H14V7H15V9H14V10H12V11H11V12H10V13H8V9H9V7H8Z'],
  log:['M3 1H13V2H14V14H13V15H3V14H2V2H3ZM4 4V6H12V4ZM4 8V9H12V8ZM4 11V12H10V11Z'],
  exit:['M1 1H9V4H7V3H3V13H7V12H9V15H1ZM10 3H11V4H12V5H13V6H14V7H15V9H14V10H13V11H12V12H11V13H10V10H11V9H5V7H11V6H10Z'],
  replay:['M1 2H3V4H4V3H5V2H11V3H13V4H14V6H15V11H14V13H12V14H10V15H6V14H4V13H3V11H5V12H7V13H10V12H12V10H13V7H12V5H10V4H6V5H5V6H7V8H1Z'],
  map:['M1 3H3V2H5V13H3V14H1ZM11 3H13V2H15V13H13V14H11Z','M6 2H8V3H10V14H8V13H6Z'],
  auto:['M1 6V5H2V3H4V2H10V0H11V1H12V2H13V3H14V4H13V5H12V6H11V7H10V5H5V6H4V7H1ZM15 10V11H14V13H12V14H6V16H5V15H4V14H3V13H2V12H3V11H4V10H5V9H6V11H11V10H12V9H15Z'],
  sound:['M1 5H4V4H5V3H6V2H8V14H6V13H5V12H4V11H1ZM9 5H10V6H11V10H10V11H9ZM12 3H13V4H14V6H15V10H14V12H13V13H12V10H13V6H12Z'],
  mute:['M1 5H4V4H5V3H6V2H8V14H6V13H5V12H4V11H1ZM10 5H11V6H12V7H13V6H14V5H15V7H14V9H15V11H14V10H13V9H12V10H11V11H10V9H11V7H10Z'],
  gear:['M6 1H10V3H11V2H13V3H14V5H13V6H15V10H13V11H14V13H13V14H11V13H10V15H6V13H5V14H3V13H2V11H3V10H1V6H3V5H2V3H3V2H5V3H6ZM6 5H10V6H11V10H10V11H6V10H5V6H6Z'],
  near:[bars[0],bars[1]+bars[2]],
  middle:[bars[0]+bars[1],bars[2]],
  far:[bars.join('')],
  jewel:['M7 0H9V2H11V4H13V6H15V10H13V12H11V14H9V16H7V14H5V12H3V10H1V6H3V4H5V2H7ZM7 4V6H5V7H4V9H5V10H7V12H9V10H11V9H12V7H11V6H9V4Z','M7 5H9V7H11V9H9V11H7V9H5V7H7Z'],
  lightning:['M7 1H13V2H12V3H11V5H10V6H14V7H13V8H12V9H11V10H10V11H9V12H8V13H7V14H6V15H4V13H5V11H6V9H2V8H3V7H4V6H5V4H6V3H7Z']
 }
 const shape=Object.hasOwn(glyphs,name)&&glyphs[name]
 if(!shape)return ''
 return '<svg class="gameIcon26" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" fill-rule="evenodd" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><path d="'+shape[0]+'"/>'+(shape[1]?'<path fill-opacity=".35" d="'+shape[1]+'"/>':'')+'</svg>'
}

// 12 × 12 emblems. Each coloured run snaps to the device grid at draw time.
const statusIcon27=(()=>{
 const sprites={
  burn:['db3641 ff6938 ffb324 fff798 fffff4',
   '......2.....',
   '.....22.....',
   '....232..2..',
   '..2.2332.2..',
   '..222332.21.',
   '.2233432221.',
   '.23334433321',
   '.23344434321',
   '.12345444321',
   '..123554321.',
   '...1233321..',
   '....11111...'],
  whirlpool:['5370ea 479bff 5ceaff e2ffff ffffff',
   '....3333....',
   '..334433232.',
   '.3422...1222',
   '342..333..12',
   '32.3442232.1',
   '32.32...32..',
   '23.32..142.2',
   '22..222321.3',
   '.22..111..32',
   '..122...332.',
   '...1223321..',
   '....121.....'],
  slow:['b27547 e7a552 ffe07a fffbcc 8de2fc',
   '.4444444444.',
   '.2222222222.',
   '..5......5..',
   '..53333335..',
   '...533335...',
   '....5335....',
   '....5335....',
   '...5.3..5...',
   '..5..4...5..',
   '..5.3433.5..',
   '.4444444444.',
   '.2222222222.'],
  blind:['8b4ebe c580fa ecbbff fff8e5 ff786e',
   '..........55',
   '.........545',
   '...33333545.',
   '..33...545..',
   '.33.22545.3.',
   '33.22545..33',
   '23..54521.32',
   '.2354521.32.',
   '..545...32..',
   '.54533322...',
   '545.........',
   '55..........'],
  seal:['b23351 f85964 ffb253 fff4b4 fffff4',
   '....3333....',
   '..33444333..',
   '.3322111233.',
   '.3214444123.',
   '34214..41243',
   '34214..41243',
   '.3214444123.',
   '.3322111233.',
   '..33344333..',
   '..22233222..',
   '.2211..1122.',
   '.21......12.'],
  lock:['834aae b877e2 e5b6ff fffbdb ffdb66',
   '....3443....',
   '...43..32...',
   '..43....32..',
   '..43....32..',
   '.3333333333.',
   '.3211155212.',
   '.3211555112.',
   '.3215555512.',
   '.3211551112.',
   '.3211511112.',
   '.2222222222.',
   '..11111111..'],
  guard:['1d81b1 42cdee 83f6e7 fff8b2 fffff8',
   '.....44.....',
   '..44455444..',
   '.4433341124.',
   '.4333341114.',
   '.4333341114.',
   '.4322241114.',
   '.4322241114.',
   '..42224114..',
   '..34224143..',
   '...342443...',
   '....3443....',
   '.....33.....'],
  evade:['408cb2 42c4d0 8cfbda fffff1 ffffbd',
   '...........4',
   '.........443',
   '......44443.',
   '....444332..',
   '...44322.34.',
   '..443.3443..',
   '..43.4432...',
   '.43.32..33..',
   '.432.3332...',
   '.43.321.....',
   '.332........',
   '.2..........'],
  double:['ba772e ffa635 ffd451 fffbc3 ffffff',
   '.....44.....',
   '....4554....',
   '...453354...',
   '..45322354..',
   '.4532..2354.',
   '.332.44.233.',
   '....4554....',
   '...453354...',
   '..45322354..',
   '.4532..2354.',
   '.332....233.',
   '.21......12.'],
  rage:['d13b56 ff5655 ff9e4c fff585 fffff4',
   '.....22.....',
   '.2...33...2.',
   '.22.2332.22.',
   '..32344323..',
   '..23455432..',
   '223455554322',
   '223455554322',
   '..23455432..',
   '..32344323..',
   '.22.2332.22.',
   '.2...33...2.',
   '.....22.....']
 }
 const runs={}
 for(const [k,[colours,...rows]] of Object.entries(sprites)){
   const pal=colours.split(' ').map(c=>'#'+c)
   runs[k]=[]
   rows.forEach((row,j)=>{for(const hit of row.matchAll(/([1-5])\1*/g))runs[k].push([hit.index,j,hit[0].length,pal[hit[1]-1]])})
 }
 return function statusIcon27(g,key,x,y,size=16){
   if(!Object.hasOwn(runs,key))return
   const m=g.getTransform?.(),sx=Math.abs(m?.a)||1,sy=Math.abs(m?.d)||1
   const X=i=>Math.round((x+(i-6)*size/12)*sx)/sx
   const Y=i=>Math.round((y+(i-6)*size/12)*sy)/sy
   g.save()
   for(const [i,j,w,c] of runs[key]){
     const l=X(i),t=Y(j)
     g.fillStyle=c;g.fillRect(l,t,X(i+w)-l,Y(j+1)-t)
   }
   g.restore()
 }
})()


 const seals29=live||/^\?ui=T[1-3]$/i.test(location.search||'')
 const images=new Map(),glyphs=new Map()
 function pair(){
   const a=stagePair21()[0],b=emojiBorn(charmParse('⚡🐺'))
   a.moves=[0,42,46,60];b.moves=[14,33,34,32]
   a.pass=1;b.pass=1
   return [a,b]
 }
 // Start all three treatments at this single deterministic moment.
 function opening(m,now){
   m.time=32.5;m.u[0].hp=146;m.u[1].hp=139
   m.u[0].ki=66;m.u[1].ki=47;m.u[0].cd=1.3;m.u[1].cd=.65
   m.walk=1;m.cam22={start:1,goal:1,walk:1,shot:0,hold:.3,time:1.2,last:now,push:0,pan:0,lastHit:0,finish:0}
   const u=m.u[0],n=42,t=tempo[u.m.k][1]
   u.pending={n,t:.38,showcase:true}
   actors[0].skill22=n;actors[0].mode=3;actors[0].len=t;actors[0].start=now-t*tempo[u.m.k][2]*1000
   fieldFrame(m,now);fxDuel21.cast(m,0,n,.38)
   impact(m,0,n,true);u.pending=null
   actors[1].start=now;actors[1].hit22=now
   for(let i=0;i<=10;i++)fieldFrame(m,now+i*40)
   m.time=32.5
   hud()
 }

 const W=390,H=628,S=390/320,F=366
 const faces=['Crest26','Clear26','Rush26','Pixel24']
 const iconMap=[26,27,34,33,41,51,50]

 function frame26(canvas,b,style,taps){
   const choice29=style,quiet=seals29&&choice29===2
   if(seals29)style=2
   const g=canvas.getContext('2d'),scale=canvas.width/W,A=style===0,B=style===1,C=style===2,D=false,E=style===2
   const gold='#edc47d',cream='#fff3d3',navy='#101c30',charcoal='#201d34'
   const ink='#fff6dc',muted='#dce3ef'
   const metal=['#f0c780','#bad4ef','#edce95','#c1c9d4','#edce95'][style]
   const accentSide=['#81eedc','#ffb296']
   const act=(key,title,x,y,w,h)=>taps?.push({key,title,x,y,w,h})
   const grad=(x,y,x2,y2,...colors)=>{
     const p=g.createLinearGradient(x,y,x2,y2)
     colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));return p
   }
   const vertical=(y,h,...cols)=>grad(0,y,0,y+h,...cols)
   const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
   function path(points,c,stroke,width=1,close=true){
     g.beginPath();for(let i=0;i<points.length;i+=2)if(i)g.lineTo(points[i],points[i+1]);else g.moveTo(points[i],points[i+1])
     if(close)g.closePath()
     if(c){g.fillStyle=c;g.fill()}
     if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
   }
   const line=(p,c,w=1)=>path(p,null,c,w,false)
   const gem=(x,y,r,c,stroke)=>path([x-r,y,x,y-r,x+r,y,x,y+r],c,stroke)
   const star=(x,y,r,c)=>path([x,y-r,x+r*.22,y-r*.22,x+r,y,x+r*.22,y+r*.22,x,y+r,x-r*.22,y+r*.22,x-r,y,x-r*.22,y-r*.22],c)
   function cut(x,y,w,h,r,c,stroke,l=1){path([x+r,y,x+w-r,y,x+w,y+r,x+w,y+h-r,x+w-r,y+h,x+r,y+h,x,y+h-r,x,y+r],c,stroke,l)}
   function angle(x,y,w,h,r,c,stroke,l=1){path([x+r,y,x+w,y,x+w-r,y+h,x,y+h],c,stroke,l)}
   function edge(x,y,w,h,r,c,stroke,l=1){
     path([x+r,y,x+w-r,y,x+w-r,y+r/2,x+w-r/2,y+r/2,x+w-r/2,y+r,x+w,y+r,x+w,y+h-r,x+w-r/2,y+h-r,x+w-r/2,y+h-r/2,x+w-r,y+h-r/2,x+w-r,y+h,x+r,y+h,x+r,y+h-r/2,x+r/2,y+h-r/2,x+r/2,y+h-r,x,y+h-r,x,y+r,x+r/2,y+r,x+r/2,y+r/2,x+r,y+r/2],c,stroke,l)
   }
   function circle(x,y,r,c,s,width=1,from=0,to=Math.PI*2){
     g.beginPath();g.arc(x,y,r,from,to)
     if(c){g.fillStyle=c;g.fill()}
     if(s){g.lineWidth=width;g.strokeStyle=s;g.stroke()}
   }
   function type(t,x,y,sz,c,font=1,align='center',max=999,stroke='',border=2,spacing=0){
     t=String(t);g.save()
     g.font=(font===2?'italic ':'')+(font===3?'400 ':'700 ')+sz+'px "'+faces[font]+'", sans-serif'
     g.textAlign=align;g.textBaseline='alphabetic';g.lineJoin='round'
     if(spacing&&'letterSpacing' in g)g.letterSpacing=spacing+'px'
     const m=g.measureText(t),base=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
     if(stroke){g.lineWidth=border;g.strokeStyle=stroke;g.strokeText(t,x,base,max)}
     g.fillStyle=c;g.fillText(t,x,base,max);g.restore()
   }
   // The pixel grid lies over a complete word. No masked reveals or delayed characters.
   function word(t,x,y,sz,c,align='center',max=999,mode=0){
     const key=[t,sz,c,mode].join('/'),pixel=mode===1,ff=mode===0?'Crest26':'Clear26'
     if(!glyphs.has(key)){
       const k=pixel?18:Math.ceil(sz*3.2),step=Math.ceil(k*(pixel?1.07:1.04))
       const cv=surface(step*Array.from(t).length+4,k+8),p=cv.getContext('2d',{willReadFrequently:true})
       p.font='700 '+k+'px "'+ff+'",sans-serif';p.textBaseline='alphabetic';p.textAlign='center'
       const m=p.measureText('国'),base=Math.round(cv.height/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
       p.fillStyle=c
       Array.from(t).forEach((ch,j)=>p.fillText(ch,2+step*(j+.5),base))
       const im=p.getImageData(0,0,cv.width,cv.height),d=im.data
       for(let q=0;q<d.length;q+=4){
          const a=d[q+3]
          if(!a)continue
          const x=(q/4)%cv.width,y=Math.floor(q/(4*cv.width))
          if(pixel)d[q+3]=a<64?0:a<119?136:255
          const checker=((x>>2)+(y>>2))%2===0
          const light=pixel?(y<k*.7?1:.96):mode===0?((checker?.94:1)*(y>k*.74?.91:1)):1
          d[q]*=light;d[q+1]*=light;d[q+2]*=light
       }
       p.putImageData(im,0,0)
       if(glyphs.size>=160)glyphs.clear()
       glyphs.set(key,{cv,k})
     }
     const {cv,k}=glyphs.get(key),w=Math.min(cv.width*sz/k,max),h=cv.height*sz/k
     g.save();g.translate(x,y)
     if(mode===2)g.transform(1,0,-.115,1,0,0)
     g.imageSmoothingEnabled=!pixel||sz*scale<k
     g.drawImage(cv,align==='center'?-w/2:align==='right'?-w:0,-h/2,w,h)
     g.restore()
   }
   function symbol(n,x,y,size,tint,shade=false){
     const icon=typeof n==='string',full=icon?16:18
     if(!images.has(n)){
       const str=icon?gameIcon26(n):badgeIcon15(n),arr=[]
       for(const r of str.matchAll(/<path([^>]*?) d="([^"]+)"\s*\/>/g)){
          const [,attrs,d]=r
          arr.push([new Path2D(d),attrs.match(/fill="([^"]+)"/)?.[1],attrs.includes('opacity')?.35:1])
       }
       images.set(n,arr)
     }
     const paths=images.get(n)
     g.save();g.translate(x-size/2,y-size/2);g.scale(size/full,size/full)
     if(shade){
       g.save();g.translate(0,1);g.fillStyle='#0b101cb3'
       for(const [path] of paths)g.fill(path,'evenodd')
       g.restore()
     }
     for(const [path,fill,alpha] of paths){g.save();g.globalAlpha*=alpha;g.fillStyle=tint||fill;g.fill(path,'evenodd');g.restore()}
     g.restore()
   }
   function corners(x,y,w,h,c){
      for(const i of [0,1])for(const j of [0,1]){
        g.save();g.translate(i?x+w:x,j?y+h:y);g.scale(i?-1:1,j?-1:1)
        line([0,13,0,6,6,0,15,0],c,1.25);gem(5.5,5.5,2,c);g.restore()
      }
   }
   const along=(i,x)=>i?390-x:x
   function reflect(i,fn){g.save();if(i){g.translate(390,0);g.scale(-1,1)}fn();g.restore()}
   g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,W,H)
   g.imageSmoothingEnabled=false;g.drawImage($('terrain'),0,0,W,F);g.drawImage($('vfx21'),0,0,W,F)
   g.imageSmoothingEnabled=true

   function rect(x,y,w,h,r,c,s,k=1){
     g.beginPath();g.roundRect(x,y,w,h,r)
     if(c){g.fillStyle=c;g.fill()}
     if(s){g.lineWidth=k;g.strokeStyle=s;g.stroke()}
   }
   function radial(x,y,r,a,z){const t=g.createRadialGradient(x,y,0,x,y,r);t.addColorStop(0,a);t.addColorStop(1,z);return t}
   function curve(d,c,stroke,w=1){
     const p=new Path2D(d)
     if(c){g.fillStyle=c;g.fill(p)}
     if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke(p)}
   }
   const tau=Math.PI*2
   function sun(x,y,r,n,col,offset=0){
     const p=[]
     for(let i=0;i<n*2;i++){
       let a=i*Math.PI/n+offset,r1=i%2?r*.62:r
       p.push(x+r1*Math.cos(a),y+r1*Math.sin(a))
     }
     path(p,col)
   }
   function mask(f){g.save();f();g.clip()}
   const notch=(x,y,w,h,r,c,s,l=1)=>{
      path([x+r,y,x+w-r,y,x+w-r*.62,y+r*.62,x+w,y+r,x+w,y+h-r,x+w-r*.62,y+h-r*.62,x+w-r,y+h,x+r,y+h,x+r*.62,y+h-r*.62,x,y+h-r,x,y+r,x+r*.62,y+r*.62],c,s,l)
   }
   function ring(x,y,r,base,accent,num,stars){
     circle(x,y,r,base,accent,1.2)
     circle(x,y,r-2,null,accent+'85',.8)
     if(num)for(let k=0;k<num;k++){
       const a=k*tau/num
       g.save();g.translate(x,y);g.rotate(a)
       if(stars&&k%4===0)gem(0,r-3,1.75,accent)
       else box(-.42,r-(k%2?3.8:5),.84,k%2?1.8:3,accent+'ac')
       g.restore()
     }
   }
   function moon(x,y,r,c){
     g.save();g.translate(x,y);g.scale(r/10,r/10)
     curve('M5 -9 A10 10 0 1 0 10 5 A9.8 9.8 0 0 1 5 -9Z',c)
     star(6,-4,3.4,c);g.restore()
   }
   function crown(x,y,r,c){
     g.save();g.translate(x,y);g.scale(r/10,r/10)
     path([-9,-4,-4,1,0,-6,4,1,9,-4,7,5,-7,5],c)
     for(const i of [-1,0,1])circle(i*9,i?-4:-6,1.3,c)
     box(-7,6.6,14,1.6,c);g.restore()
   }
   function stud(x,y,c='#ffdc93'){circle(x,y,1.65,'#100d19');circle(x,y-.5,1.25,c);circle(x-.3,y-.8,.54,'#fffeda')}
   function facet(x,y,w,h,c,ed){
     const V=[x,y-h,x+w*.8,y-h*.45,x+w,y+h*.27,x+w*.56,y+h*.86,x,y+h,x-w*.56,y+h*.86,x-w,y+h*.27,x-w*.8,y-h*.45]
     path(V,c,ed,1.4)
     path([x,y-h+1,x+w*.73,y-h*.42,x+w*.42,y,x-w*.42,y,x-w*.73,y-h*.42],'#ffffff58')
     path([x-w*.91,y+h*.27,x,y+h*.42,x+w*.91,y+h*.27,x,y+h*.96],'#060a2766')
     path([x,y-h+1,x-w*.33,y-h*.08,x-w*.71,y-h*.42],'#ffffff66')
   }
   function noise(x,y,w,h,rate,c){
     g.fillStyle=c
     for(let j=0;j<rate;j++){
       const q=Math.imul((j+11)*2893,0x8d3456f9)>>>0
       g.fillRect(x+q%w,y+((q>>>14)%h),.6+(q%4)*.44,.8)
     }
   }
   function press(key,fn){
     const z=b.touch27===key
     g.save()
     if(z){g.translate(0,2.5);g.globalAlpha=.91}
     fn(z);g.restore()
   }
   const bevel=(x,y,w,h,kind='navy',r=6,shape=cut,down=false)=>{
     const kits={
       navy:['#3b5273','#203857','#142641','#091326','#8093b5','#90aaca'],
       ocean:['#35636c','#1d4853','#113740','#071c27','#9cb9bc','#93cfd2'],
       stone:['#444756','#333641','#242731','#11151e','#8793ab','#a8b0bd'],
       paper:['#fff2cf','#f6deac','#dfbb82','#815332','#915b30','#fff9dc'],
       wine:['#a64e46','#803131','#60242a','#441825','#5e2a28','#f7b178'],
       glass:['#504d86','#33335c','#242346','#12132e','#938bb5','#d4c8fa'],
       brass:['#fff0b1','#f4cf7b','#dca550','#784520','#ffe8a9','#ffffda'],
       royal:['#37659b','#214a7a','#1a3458','#101628','#d6b979','#afcef1']
     }
     const p=kits[kind]
     const lift=down?0:3
     shape(x,y+lift+1,w,h,r,'#04091ac9','#050b1880',1)
     shape(x,y+lift,w,h,r,p[3],p[3],1.5)
     shape(x,y,w,h,r,vertical(y,h,p[0],p[1],p[2]),p[4],1)
     shape(x+1.65,y+1.65,w-3.3,h-3.3,Math.max(r-1,1),null,vertical(y,h,p[5]+'b8',p[5]+'26',p[5]+'13'),.9)
     line([x+r+2,y+1.5,x+w-r-2,y+1.5],p[5]+'9f',.82)
   }
   const arc=(x,y,r,a,z,c,w=1)=>circle(x,y,r,null,c,w,a,z)
   function parchment(x,y,w,h){
      const c=grad(x,y,x+w,y,'#c39557','#f6db9f','#fff0c5','#f0d7a2','#c28e58')
      cut(x,y,w,h,4,c,'#532e25',1.7)
      cut(x+3,y+3,w-6,h-6,3,null,'#9a653cb3',.8)
      noise(x+3,y+3,Math.floor(w-6),Math.floor(h-6),Math.ceil((w*h)/58),'#552d1718')
   }
   function windowPath(x,y,w,h,t){
      const r=w/2
      return 'M'+x+' '+(y+h-5)+' V'+(y+t)+' Q'+x+' '+(y+t*.43)+' '+(x+r)+' '+y+' Q'+(x+w)+' '+(y+t*.43)+' '+(x+w)+' '+(y+t)+' V'+(y+h-5)+' l-5 5 h-'+(w-10)+'Z'
   }

   const time=String(Math.ceil(b.time)).padStart(2,'0'),clockColor=b.time<=10?'#ff8869':cream
   const range=['近距離','中距離','遠距離']
   const back=['#29131d','#101832','#081f26'][style]
   const gleam=['#ffda85','#ffde9c','#f3cf8a'][style]
   const clear=['#ffa570','#92e3ff','#abffdb'][style]
   const edgeTint=vertical(4,64,'#fff1c4','#aa723a','#ffe099')
   const inner=x=>x
   function chevron(x,y,r,c){
      line([x-r,y-r*.5,x,y+r*.42,x+r,y-r*.5],c,1.3)
   }
   function petal(x,y,r,n,fg,bg,outline){
     g.save();g.translate(x,y)
     for(let j=0;j<n;j++){
       const h=tau/n
       g.rotate(h)
       g.beginPath();g.moveTo(0,0)
       g.quadraticCurveTo(Math.sin(h)*r*.66,-r*.53,0,-r)
       g.quadraticCurveTo(-Math.sin(h)*r*.66,-.53*r,0,0)
       g.fillStyle=j%2===0?fg:bg;g.fill()
       g.strokeStyle=outline;g.lineWidth=.7;g.stroke()
     }
     g.restore()
   }
   function branch(x,y,dir,r,color){
      g.save();g.translate(x,y);g.scale(dir*r/20,r/20)
      curve('M1 1 Q18 -3 21 -24',null,color,1)
      for(let j=0;j<5;j++){
        g.save()
        const a=.21+j*.253
        g.translate(20*Math.sin(a),20*Math.cos(a)-20);g.rotate(-a)
        path([0,0,1.3,-4,4.2,-6.3,3.6,-2],color)
        path([1,0,6.2,.5,7.3,2.8,4,2.5],color)
        g.restore()
      }
      g.restore()
   }
   function foil(x,y,w,h,hi,light,r=6){
     cut(x,y+3,w,h,r,'#080c1b','#040810',1.45)
     cut(x,y,w,h,r,hi,light,1.2)
     cut(x+2.3,y+2.3,w-4.6,h-4.6,r-1,null,vertical(y,h,'#ffffff55','#ffffff0d','#ffeba555'),.75)
   }
   function miniStar(x,y,r,col){
     star(x,y,r,col);star(x,y,r*.43,'#fffede')
   }
   function wheel(x,y,r){
     g.save();g.translate(x,y)
     const t=tau/24
     for(let j=0;j<24;j++){
       g.rotate(t)
       if(j%3===0)path([-2,-r+3,0,-r-4,2,-r+3],gold)
       else line([0,-r+1,0,-r-1],'#e6bc6a',.8)
     }
     circle(0,0,r-1,null,'#d9b072',.8)
     g.restore()
   }
   box(0,0,W,127,vertical(0,127,back+'fe',back+'ce','#08142b00'))
   function meters(i){
      const u=b.u[i],x=v=>along(i,v),al=i?'right':'left',a=i?'#ed8b80':'#60c8ee'
      reflect(i,()=>{
       if(A){
        path([0,0,177,0,165,24,165,60,156,69,0,69],vertical(1,68,'#361720','#5c2031','#230f19'))
        line([0,69,156,69,165,60,165,20],edgeTint,1)
        box(35,27,124,1,grad(35,0,159,0,'#f7c37690','#f7c37610'))
        path([8,0,34,0,34,25,21,33,8,25],vertical(0,33,i?'#a83820':'#137094',i?'#531424':'#183663'),gold,.9)
        line([11,0,11,23,21,29,31,23,31,0],'#ffdd9180',.65)
        stud(12,4);stud(30,4)
       }else if(B){
        notch(6,7,158,61,8,vertical(7,61,'#24234a','#161b38','#10162f'),'#a5afd7',.95)
        notch(8,9,154,57,7,null,'#7376b57e',.8)
        line([12,29,147,29,155,21],'#ada9d574',.7)
        gem(154,21,3,metal);gem(147,29,1.4,gold)
        petal(21,17,12,8,'#4f437e','#235587','#989ac9')
       }else{
        path([3,5,149,5,163,18,163,54,152,66,3,66],vertical(5,61,'#062129','#0e373b','#081626'))
        line([11,5,149,5,163,18,163,54,152,66,11,66],'#bc9857',.9)
        if(quiet){
          line([10,28,148,28],'#e9cca545',.8)
          return
        }
        miniStar(148,6,3.8,gold);star(161,53,3,'#d9a966')
        line([10,28,127,28,134,23,145,22],'#cfbd8e88',.85)
        star(132,24,2.7,cream);star(145,22,3,cream)
       }
      })
      symbol(u.m.moves[0],x(21),A?16:17.5,17,null,true)
      word(Array.from(u.m.name).length>8?Array.from(u.m.name).slice(0,7).join('')+'…':u.m.name,x(A?40:36),17,14.35,cream,al,103)
      for(let j=0;j<2;j++){
        const v=j?u.ki/100:u.hp/u.max,amt=j?Math.floor(u.ki):Math.ceil(u.hp)
        const h=j?10:13,y=j?56:40.5,l=39,w=115
        const color=j?['#95bfff','#80baff','#8ebcff'][style]:v<.26?'#ff7b65':v<.5?'#ffbf62':['#77dfaf','#62edc0','#74e0cb'][style]
        reflect(i,()=>{
          const shape=C?rect:cut
          shape(l-1,y-h/2-1,w+2,h+2,C?8:2,'#08111c',j?'#8c9eb5':'#d2b688',.8)
          mask(()=>shape(l,y-h/2,w,h,C?6:1,null))
          if(!j&&(b.trail26?.[i]||0)>v)box(l,y-h/2,w*b.trail26[i],h,'#df725b')
          box(l,y-h/2,w*v,h,color)
          box(l,y-h/2,w*v,2,'#ffffff73')
          box(l,y+h*.18,w*v,h*.32,'#0f224466')
          for(let z=1;z<5;z++)box(l+z*w/5-.5,y-h/2,1,h,'#11153065')
          g.restore()
        })
        type(j?'気力':'HP',x(23),y,10.6,j?'#cfddff':cream,1)
        type(amt,x(l+4),y,j?9.8:11,'#ffffff',3,al,40,'#071622',2.4)
      }
   }
   meters(0);meters(1)
   if(A){
     path([165,0,225,0,225,46,217,61,195,73,173,61,165,46],vertical(0,72,'#953d37','#4a1c2b','#2a141f'),edgeTint,1.7)
     line([169,0,169,44,175,57,195,69,215,57,221,44,221,0],'#f1b36a9b',.9)
     crown(195,11,8,gold)
     branch(195,59,1,18,gold);branch(195,59,-1,18,gold);gem(195,60,2.6,cream)
     type(time,195,34,23.5,clockColor,0)
   }else if(B){
     ring(195,36,31,'#18203a','#d5c9a0')
     petal(195,36,30,16,'#706ab9','#4b769b','#deb883')
     ring(195,36,22,'#101936','#ffd18f')
     type(time,195,36,23,clockColor,0)
     for(let k of [0,1,2,3])star(195+30*Math.cos(k*tau/4),36+30*Math.sin(k*tau/4),4.6,cream)
   }else{
     if(quiet){
       circle(195,35,29,'#081e29','#d7b476',1)
       arc(195,35,25.5,0,tau,'#26464b',1.8)
       arc(195,35,25.5,-Math.PI*.5,tau*(b.time/(b.ctx.tint70==="gold"?15:45)-.25),'#79dccc',1.8)
       type(time,195,35,22,clockColor,0)
     }else if(seals29)magicTimer29()
     else{
     ring(195,35,29,'#0c2232',gold)
     wheel(195,35,32);arc(195,35,25,-Math.PI*.5,tau*(b.time/(b.ctx.tint70==="gold"?15:45)-.25),'#6ce7cb',1.9)
     type(time,195,35,21,clockColor,0)
     miniStar(195,9,5,gold);gem(195,64,3.2,gold)
     }
   }
   const fxNames={guard:'鉄壁',burn:'継続傷',whirlpool:'渦潮',slow:'足止め',evade:'回避',double:'強化',rage:'怒り',blind:'暗闇',seal:'封印',lock:'気力停止'}
   function ailments(i){
     if(b.end)return
     const f=b.u[i].fx
     const tags=Object.keys(f).filter(k=>f[k]>0&&fxNames[k])
     let track=8
     for(let j=0;j<tags.length&&j<4;j++){
       const key=tags[j],txt=fxNames[key],life=Math.ceil(f[key]),short=tags.length>2,more=j===3&&tags.length>4
       const w=short?38:Math.min(84,50+txt.length*11.2)
       const x=i?W-track-w:track
       const good=['guard','evade','double','rage'].includes(key)
       const fg=good?'#aeffde':'#ffe9c1'
       rect(x,73,w,21,C?10:3,good?'#0f3542f9':'#351d2af7',good?'#6ebea1':'#e59879',.8)
       if(more)type('+'+(tags.length-j),x+19,83.5,12,fg)
       else{
         statusIcon27(g,key,x+11,83.5,14)
         if(!short)type(txt,x+21,83.5,11.4,fg,1,'left',w-46)
         type(life+(short?'s':'秒'),x+w-5,83.5,10.9,'#fff9e4',1,'right',20)
       }
       track+=w+3
     }
     const tip=$('pass24'+i).textContent
     if(tip&&track<90){
       const w=165-track
       rect(i?225:track,73,w,21,3,'#121930f9','#d1a868',.8)
       type(tip,i?225+w/2:track+w/2,83.5,11,'#ffe585',1,'center',w-8)
     }
   }
   ailments(0);ailments(1)
   for(let i=0;i<2;i++){
     const info=b.u[i].banner24
     if(!info)continue
     const s=skills[info.n],rare=rarity15(info.n)>1
     const w=Math.min(173,48+s.n.length*16),x=v=>along(i,v)
     const y=Object.values(b.u[i].fx).some(v=>v>0)||$('pass24'+i).textContent?98:78
     g.save();g.globalAlpha=cap((.6-info.t)*5,0,1)
     reflect(i,()=>{
       const fade=grad(0,0,w+12,0,back,back+'f2',back+'c8',back+'05')
       box(0,y,w+10,29,fade)
       line([0,y,w-8,y,w+5,y+14,w-8,y+29,0,y+29],gleam,.85)
       if(A)line([4,y+2,4,y+27],gold,2)
       else miniStar(w+5,y+14,4.4,gold)
     })
     symbol(info.n,x(21),y+14.5,21,null,true)
     word(s.n,x(37),y+14.5,14.85,rare?'#ffeb9d':cream,i?'right':'left',w-41)
     g.restore()
   }

   for(const q of b.pops24||[]){
     const st=q.el.style,x=parseFloat(st.left)*3.9,y=(parseFloat(st.top)*1.8+98)*S
     if(!Number.isFinite(x+y))continue
     const num=q.el.getAttribute?.('aria-label')||q.el['aria-label'],top=y+(q.big?22:18)
     g.save()
     g.globalAlpha=cap(+(st.opacity||1),0,1)
     g.translate(x,Math.max(148,top))
     const p=Number((st.transform||'').match(/scale\(([0-9.]+)\)/)?.[1]||1);g.scale(p,p)
     if(num!=null){
       const d=number24(num,num[0]==='+',q.big),[,,w,h]=d.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
       if(!images.has(d)){
         if(images.size>200)for(const name of images.keys())if(String(name).length>50)images.delete(name)
         images.set(d,Array.from(d.matchAll(/<path fill="([^"]+)"(.*?) d="([^"]+)"/g),r=>[r[1],r[2],new Path2D(r[3])]))
       }
       const size=Math.min(q.big?3.5:2.92,98/w)
    
       g.scale(size,size);g.translate(1-w/2,1-h/2)
       for(const [color,opts,form] of images.get(d)){
         g.save();if(opts.includes('translate'))g.translate(0,1)
         if(opts.includes('stroke=')){g.strokeStyle=color;g.lineWidth=2;g.stroke(form)}
         g.fillStyle=color;g.fill(form);g.restore()
       }
     }else{
       const t=q.el.textContent,w=Math.min(111,t.length*19+20)
       cut(-w/2,-15,w,30,6,'#0a152fe6',q.positive?'#89ffbb':'#ccf9ff')
       word(t,0,0,15.5,q.positive?'#afffcc':'#ebffff','center',w-12)
     }
     g.restore()
   }

   const cards=b.u[0].m.moves
   const current=j=>cards[j]!=null&&(b.u[0].pending?.n===cards[j]||b.u[0].banner24?.n===cards[j])
   const tint=['#75cfff','#ff9251','#45d9df','#ffd556']
   const deep=['#1f3f70','#77291d','#0b5063','#64411a']
   const fxText=k=>range[skills[k].r]||'自身'
   const iso=(j,x,y,w,h,fn)=>{
     const s=skills[cards[j]],key='skill'+j
     act(key,s.n+'　'+fxText(cards[j])+'　気力'+s.cost,x,y,w,h)
     press(key,p=>{
       fn(s,cards[j],current(j),p)
       if(b.order===j){
         const m=x+(C&&j%2===0?17:w-17)
         rect(m-12,y+1,24,16,4,'#114647','#a2ffdb',1.2)
         type('次',m,y+9,11.5,'#e9fff6')
       }
     })
   }
   const playColor=b.paused?'brass':C?'ocean':B?'glass':'wine'
   function base(){
     const sep=vertical(352,8,'#efc07e','#ffedac','#a47643')
     box(0,352,W,276,vertical(352,276,...(A?['#360f1d','#2e141e','#190e1b']:B?['#122746','#24325a','#0e182e']:['#0e3440','#06212c','#091527'])))
     box(0,352,W,3,sep)
     if(A){
       noise(0,355,W,270,1400,'#ffa58313')
       for(let i=0;i<2;i++)reflect(i,()=>{
         path([0,354,29,354,39,359,80,359,80,361,20,361],'#c79359')
         line([0,355,163,355,172,349,189,349,195,341],gold,1.3)
         gem(164,354,3.3,gold)
       })
       gem(195,351,11,'#471529',gold)
       facet(195,351,5,7,'#c1373e','#ffe7ac')
       box(7,405,376,4,vertical(405,4,'#ffd97b','#794325'))
       for(let x of [8,132,258,382])stud(x,407)
     }
     if(B){
       box(0,355,390,50,'#15213e');box(0,404,390,1,'#586986')
       for(const i of [0,1])reflect(i,()=>{
         for(let k=0;k<9;k++){
           const x=12+k*21
           path([x-11,352,x,347,x+11,352,x,358],k%2?'#32416b':'#2e637d','#cbae74',.8)
           gem(x,352,1.7,gold)
         }
       })
       ring(195,351,10,'#18213a',gold)
       petal(195,351,10,6,'#84dffe','#ffcc7c',gold)
       for(let j=0;j<26;j++)line([0,406+j*9,390,406+j*9],'#8ea8ff0b',.85)
     }
     if(C){
       if(quiet)return
       for(let j=1;j<119;j++)star(7+(j*67)%375,356+(j*41)%266,.65+(j%4)*.61,j%7===0?'#e9f5e7b8':'#a3ece558')
       for(let j=0;j<2;j++)reflect(j,()=>{
         line([0,357,137,357,158,345,186,345,195,340],gold,.9)
         gem(137,357,2.8,gold);gem(158,345,3.1,gold)
       })
       circle(195,349,12,'#112735',gold);if(seals29)mark29(195,349,11,true);else moon(195,349,7,'#ffdd88')
       if(seals29)return
       g.save();g.translate(195,492);g.scale(1.7,1)
       for(let z of [79,84,89])circle(0,0,z,null,'#e9bf6077',.5)
       g.restore()
       circle(195,490,57,'#0e2836','#b79c66')
       wheel(195,490,62)
     }
   }
   function tool(k,x,y,w,txt,icon,lit=false){
     const label={field:'マップ切替',log:'戦闘ログ',lens:'カメラ切替',auto:b.auto?'オート解除':'オートにする',fast:'速度変更',pause:b.paused?'再生':'一時停止',reset:'同じ場面に戻す'}[k]
     const action=live?({field:b.field==='ring'?'草原に切り替え':'闘技場に切り替え',fast:'速度変更　現在'+b.speed+'倍',lens:uiPrefs.camera22==='side'?'カメラを自動に':'カメラを固定'}[k]||label):label
     act(k,action,x-2,y-3,w+4,43)
     press(k,down=>{
       const skin=k==='pause'||k==='reset'?playColor:lit?(B?'royal':A?'wine':'ocean'):(A?'stone':B?'navy':'ocean')
       const fg=skin==='brass'?'#39250d':lit?'#ffe395':cream
       bevel(x,y,w,36,skin,A?5:B?9:15,A?cut:rect,down)
       let has=!!txt&&icon
       const shift=has?txt.length*5.7+3.5:0
       if(icon)symbol(icon,x+w*.5-shift,y+18,has?14:16,skin==='brass'?fg:gold)
       if(txt)type(txt,x+w*.5+(has?9:0),y+18,k==='fast'?14.5:12,fg,1,'center',w-(has?22:8))
       if(lit&&k==='auto')rect(x+10,y+31,w-20,2,1,'#f8dd7e')
     })
   }
   function toolbar(){
     const field=b.field==='ring'?'闘技場':'草原',camera=uiPrefs.camera22==='auto'?'カメラ':'固定'
     const y=A?362:B?576:362
     if(live&&!['practice','free'].includes(b.ctx.mode)){
       symbol('map',26,y+18,15,gold)
       type(field,60,y+18,13,cream)
     }else tool('field',10,y,C?86:71,field,'map')
     tool('lens',C?104:87,y,C?83:65,camera,'camera')
     tool('log',C?202:158,y,C?56:45,'ログ')
     if(!b.end){
       if(!C)tool('auto',209,y,67,b.auto?'オート':'手動','auto',b.auto)
       tool('fast',C?266:282,y,C?49:43,'×'+b.speed)
     }
     tool(b.end?'reset':'pause',C?323:331,y,C?57:49,'',b.end?'replay':b.paused?'play':'pause')
   }
   function distance(j,x,y,w,h){
      const here=b.d===j,want=b.goal===j
      act('dist'+j,range[j]+'を指定',x-2,y-2,w+4,h+6)
      press('dist'+j,down=>{
        const skin=here?'brass':A?'wine':B?'navy':'ocean',c=here?'#38250e':cream
        bevel(x,y,w,h,skin,C?17:B?8:5,C?rect:B?notch:cut,down)
        const m=x+.5*w
        type(range[j],m,y+h*.5,13.4,c,0,'center',58,'',0,.75)
        if(here){
          for(let n of [-1,1]){
            const a=m+36*n
            path([a+3*n,y+h*.5-4,a-2.5*n,y+h*.5,a+3*n,y+h*.5+4],c)
          }
        }else if(!quiet){
          for(let n of [-1,1])gem(m+n*40,y+h/2,2,'#e7cb8973')
        }
        if(want)gem(m,y+h+1,4,'#41c3ac',cream)
      })
   }
   function flags(){
     for(let r=0;r<3;r++){
       const x=10+125*r,w=120,m=x+w/2,here=b.d===r
       path([x+5,405,x+w-5,405,x+w-5,619,m,608,x+5,619],here?'#94393b':'#542031','#ba8346',1)
       line([x+8,610,x+8,417,x+w-8,417,x+w-8,610],'#e8b774b0',.8)
       for(let z of [x+15,x+w-15]){rect(z-4,402,8,16,2,'#a86b39',gold,.8);stud(z,405)}
       distance(r,x,412,w,38)
       const indices=cards.map((id,i)=>[id,i]).filter(([id])=>skills[id].r===r).map(a=>a[1])
       for(const [row,j] of indices.entries()){
         const short=indices.length>1,ky=459+row*76,h=short?68:144
         iso(j,x+1,ky,w-2,h+4,(s,id,lit,p)=>{
           const c=lit?'#401b0e':'#fff4d5'
           bevel(x+2,ky+1,w-4,h-2,lit?'brass':'navy',7,cut,p)
           cut(x+6,ky+5,w-12,h-10,5,null,lit?'#844320b0':'#dbb67591',.9)
           if(short){
             ring(x+24,ky+33,16.5,'#102036','#c3a36d')
             symbol(id,x+24,ky+33,24,null,true)
             word(s.n,x+76,ky+23,13.7,c,'center',66)
             type('気力',x+63,ky+44,11.2,lit?'#653c19':'#bdcfe9')
             type(s.cost,x+91,ky+44,14,c)
           }else{
             const my=ky+45
             sun(m,my,37,16,lit?'#9d622a5c':'#365580')
             ring(m,my,30,deep[j],lit?'#ffeabd':'#d3b384',16,false)
             symbol(id,m,my,42,null,true)
             for(const a of [x+16,x+w-16])star(a,my,4,lit?'#884324':gold)
             word(s.n,m,ky+91,14.4,c,'center',98)
             line([x+23,ky+106,x+w-23,ky+106],lit?'#a36528ac':'#ffdd9f85',.75)
             type('気力',m-11,ky+121,11.7,lit?'#66351a':'#d2e2f4')
             type(s.cost,m+16,ky+121,14,c)
           }
         })
       }
     }
   }
   function pane(j){
     const x=10+188*j%376,y=409+79*Math.floor(j/2),w=181,h=70
     iso(j,x-1,y-1,w+2,h+5,(s,id,on,p)=>{
       const c=on?'#422512':'#102843',bg=on?'#f4c675':'#d5dfec'
       cut(x,y+(p?0:4),w,h,11,'#050c22','#060a19',2)
       notch(x,y,w,h,10,vertical(y,h,on?'#ffedbc':'#fffaf0',bg,on?'#d79a4a':'#afc2db'),on?'#fff6c3':'#a2b8d7',1)
       g.save()
       notch(x+3,y+3,w-6,h-6,9,null);g.clip()
       const cx=x+29,cy=y+35
       path([x,y,x+57,y,x+68,y+h*.5,x+57,y+h,x,y+h],deep[j])
       for(let k=0;k<12;k++){
         const a=k*Math.PI/6,a2=a+Math.PI/6
         const at=(t,n)=>[cx+n*Math.sin(t),cy+n*Math.cos(t)]
         path([cx,cy,...at(a,47),...at(a2,47)],k%2?tint[j]+'77':tint[j]+'42','#091a35',.9)
       }
       circle(cx,cy,29,null,'#f7e4aa',.9)
       ring(cx,cy,22,deep[j],on?'#ffdb87':'#e9dfc6')
       symbol(id,cx,cy,33,null,true)
       path([x+57,y+2,x+66,cy,x+57,y+h-2,x+58,y+h,x+70,cy,x+58,y],on?'#9e6938':'#3b5573')
       facet(x+67,cy,3.6,6,tint[j],deep[j])
       g.restore()
       notch(x+3,y+3,w-6,h-6,9,null,on?'#9e6233':'#5c729499',.85)
       word(s.n,x+78,y+20,14.8,c,'left',91)
       const r=fxText(id)
       rect(x+78,y+39,44,18,4,on?'#6a3226':'#263c61')
       type(r,x+100,y+48,10.95,'#fff9eb')
       type('気力',x+138,y+48,10.8,c)
       type(s.cost,x+162,y+48,12.7,c)
       if(on)star(x+163,y+20,4,'#8b531e')
     })
   }
   // All button faces and their hit regions share one outline, in the
   // battle's logical 390px coordinate system. The centre never steals corners.
   function loop29(cx,cy,r,n=40,offset=0){
     return Array.from({length:n},(_,k)=>[cx+r*Math.cos(offset+k*tau/n),cy+r*Math.sin(offset+k*tau/n)]).flat()
   }
   function sweep29(cx,cy,r,from,to,n=16){
     return Array.from({length:n+1},(_,k)=>[cx+r*Math.cos(from+(to-from)*k/n),cy+r*Math.sin(from+(to-from)*k/n)]).flat()
   }
   function sigil29(x,y,r,n,tone,w=.85,turn=0){
      for(let j=0;j<n;j++)path(loop29(x,y,r,3,turn-Math.PI/2+j*tau/(n*3)),null,tone,w)
   }
   function glyphBand29(x,y,r,n,size,c,offset=0){
     const marks=[
       [-2,-2,0,2,2,-2,0,-1,-2,-2],[-1.6,2,-1.6,-2,1.5,0,-1.5,.6],
       [-2,-1,0,-2,2,-1,0,2,0,-1],[-2,-2,2,2,1,0,2,-2,-2,2],
       [-2,2,1,-2,1,1,2,2],[-2,-1,0,-2,0,2,1.6,0,-2,-1],
       [-1.6,2,0,-2,1.6,2,-1.6,1],[0,2,0,-2,-2,0,0,1,2,0,0,-2]
     ]
     g.save();g.translate(x,y);g.rotate(offset)
     for(let j=0;j<n;j++){
       g.save();g.translate(0,-r);g.scale(size/4,size/4)
       if(j%6===0)gem(0,0,1.4,c)
       else line(marks[((j*5)+(j>>2))%marks.length],c,.69)
       g.restore();g.rotate(tau/n)
     }
     g.restore()
   }
   function touched29(key,title,pts){
     if(!taps)return
     const dx=pts.filter((p,j)=>j%2===0),dy=pts.filter((p,j)=>j%2===1)
     const x=Math.min(...dx),y=Math.min(...dy),w=Math.max(...dx)-x,h=Math.max(...dy)-y
     const css=dx.map((u,i)=>((u-x)*100/w).toFixed(3)+'% '+((dy[i]-y)*100/h).toFixed(3)+'%').join(',')
     taps.push({key,title,x,y,w,h,clip:'polygon('+css+')',pts})
   }
   function mark29(x,y,r,active){
     const light=active?'#fff0bd':'#74ebdf'
     circle(x,y,r,'#0a1a29','#e2c17e',.9)
     sigil29(x,y,r*.89,2,light,.8)
     circle(x,y,r*.54,null,light,.65)
     gem(x,y,r*.28,light)
   }
   function magicTimer29(){
      const X=195,Y=35
      circle(X,Y,32.5,'#091927',gold,1.1)
      sigil29(X,Y,32,2,'#87f6dc',.84)
      circle(X,Y,26,null,'#63ebdd',.75)
      circle(X,Y,22.4,'#0a2430','#d6af69',1)
      arc(X,Y,24.5,-Math.PI*.5,tau*(b.time/(b.ctx.tint70==="gold"?15:45)-.25),'#94f7e5',2)
      for(let j=0;j<6;j++){
        const a=tau*j/6
        gem(X+31.5*Math.sin(a),Y-31.5*Math.cos(a),2.5,'#fff0bd')
      }
      type(time,X,Y,20.8,clockColor,0)
   }
   // The lettering and the hit target share one centre. The geometry under the
   // lettering is printed on the key face and has no independent highlight.
   function quietSeal(x,y){
     const auto=b.auto
     touched29('auto',auto?'オート解除':'オートにする',loop29(x,y,46))
     circle(x,y,56,'#071924','#39616a',.9)
     for(let j=0;j<4;j++){
       const direction=(j===0?-3:j===1?-1:j===2?3:1)*Math.PI/4
       const lit=current(j),reserved=b.order===j
       const tone=reserved?'#67f7dc':lit?'#ffda86':'#416266'
       g.save()
       if(lit||reserved){
         g.shadowBlur=4*scale;g.shadowColor=tone
       }
       arc(x,y,53.3,direction-.64,direction+.64,tone,lit||reserved?2.6:1.2)
       g.restore()
     }
     press('auto',down=>{
       const rim=auto?'#ffe3a3':'#80c2c5'
       const fill=auto?['#fff1c0','#f9d88a','#dfa552']:['#25525c','#163d47','#102735']
       const ink=auto?'#382008':'#ffefd2'
       if(!down)circle(x,y+3,45.7,auto?'#995b2b':'#091b29','#050d18',1)
       circle(x,y,45.7,vertical(y-46,92,...fill),rim,1.1)
       arc(x,y,44,Math.PI*1.08,Math.PI*1.92,auto?'#fff9de':'#b3e9e94d',1.3)
       g.save()
       const etch=auto?'#854709':'#a4eee4'
       g.globalAlpha*=auto?.155:.14
       circle(x,y,35.5,null,etch,1.05)
       sigil29(x,y,34.5,2,etch,1.25)
       circle(x,y,21.4,null,etch,.86)
       for(let k=0;k<6;k++){
         const a=tau*k/6
         gem(x+35.5*Math.sin(a),y-35.5*Math.cos(a),2.45,etch)
       }
       g.restore()
       type(auto?'オート':'手動',x,y,20,ink,1,'center',68,auto?'#ffdf99b3':'#15323bf0',1.7)
     })
   }
   function pad29(){
     const ox=195,oy=488
     box(0,405,390,164,radial(195,488,205,'#124b54c4','#08172900'))
     for(const yy of [409,569])line([5,yy,385,yy],'#a1c6a629',.65)
     g.save()
     g.beginPath();g.rect(0,404,390,165);g.clip()
     circle(ox,oy,81,'#071c2b','#627d71',.8)
     for(const r of [80,76,73,59,55])circle(ox,oy,r,null,r===76?'#eec075':'#7ce6d396',.9)
     sigil29(ox,oy,76,2,'#5fe8da9c',1,Math.PI*.5)
     path(loop29(ox,oy,76,4),null,'#eda6528a',.76)
     for(let i=0;i<16;i++){
       const a=i*tau/16
       g.save();g.translate(ox,oy);g.rotate(a)
       if(i%4===0){
         gem(0,-69,9,'#1b434c','#e2b86a')
         gem(0,-69,5,'#8af7dd')
       }else if(i%2===0)circle(0,-68,4,'#081521',gold,.7)
       else miniStar(0,-68,3,gold)
       g.restore()
     }
     for(let j=0;j<4;j++){
       const a=Math.atan2(j>=2?42:-42,j%2?127:-127)
       const lit=current(j),next=b.order===j
       const ray=next?'#65ffff':lit?'#ffca6b':'#80ccb6'
       g.save();g.translate(ox,oy);g.rotate(a)
       line([51,0,168,0],ray+'94',1)
       if(lit||next){
         g.shadowBlur=7*scale;g.shadowColor=ray
         path([41,0,64,-5,91,0,64,5],ray+'a1')
         line([46,0,125,0],ray,2)
         arc(0,0,56,-.30,.30,ray,2)
         gem(60,0,4,cream)
       }
       g.restore()
     }
     g.restore()
   }
   function seal29(x,y){
      const auto=b.auto
      touched29('auto',auto?'オート解除':'オートにする',loop29(x,y,46))
      press('auto',down=>{
        const lum=auto?'#84fff0':'#94bbcc'
        circle(x,y,53,'#04121d',gold,1.1)
        circle(x,y,49.5,null,'#228e91',1.1)
        glyphBand29(x,y,45.7,36,4.3,lum)
        circle(x,y,41.7,null,'#a7e8d6',.9)
        circle(x,y+2,39,'#331e1a','#41321f',1)
        circle(x,y,39,vertical(y-39,78,'#ffe9ae','#7b492f','#f8dea1'))
        circle(x,y,36.5,auto?vertical(y-35,70,'#fff5ca','#f6d081','#d99035'):vertical(y-35,70,'#1d5f64','#14404a','#0f283c'),'#594227',1.1)
        circle(x,y,33,null,auto?'#9c6119':'#a0e7dc',.8)
        const fg=auto?'#452b0c':'#fff0be'
        circle(x,y-10,12.5,null,fg,.9)
        sigil29(x,y-10,13.8,2,fg,1)
        circle(x,y-10,5.7,null,fg,.81)
        star(x,y-10,4,fg)
        word(auto?'オート':'手動',x,y+14,13.6,fg)
        for(let k=0;k<4;k++){
          const a=Math.atan2(k>=2?42:-42,k%2?127:-127)
          const lit=current(k),next=b.order===k
          const hi=next?'#63ffe4':lit?'#ffe280':'#75bbae'
          if(lit||next){
             g.save();g.shadowBlur=5*scale;g.shadowColor=hi
             arc(x,y,50.5,a-.285,a+.285,hi,2.4)
             arc(x,y,47.8,a-.262,a+.262,hi,.7)
             g.restore()
          }
          facet(x+Math.cos(a)*51.4,y+Math.sin(a)*51.4,3.5,5.3,hi,lit||next?'#fff5c3':'#ad9160')
        }
      })
   }
   function outline29(j,k){
     const p=choice29
     // One quadrant, reflected across the vertical and horizontal axes.
     let left=8+k,right=139-k,top=414+k,low=480-k
     let points=[]
     if(p===0){
       const r=(low-top)/2,m=(low+top)/2
       points=[...sweep29(left+r,m,r,Math.PI/2,Math.PI*1.5,22),...sweep29(right-r,m,r,-Math.PI/2,Math.PI/2,22)]
     }else if(p===1){
       right=135-k;top=412+k
       const d=12-k*.48
       points=[left+d,top,right-d,top,right,top+d,right,low-d,right-d,low,left+d,low,left,low-d,left,top+d]
     }else{
       const R=64+k,edge=6+k,delta=Math.asin(edge/R),bend=23-k
       top=410+k;low=488-edge
       points=[left+bend,top,195-edge-4,top,195-edge,top+4,
         ...sweep29(195,488,R,1.5*Math.PI-delta,Math.PI+delta,25),
         left+5,low,left,low-5,left,top+bend,
         ...sweep29(left+bend,top+bend,bend,Math.PI,Math.PI*1.5,12)]
     }
     return points.map((v,i)=>i%2===0?(j%2?390-v:v):(j>=2?976-v:v))
   }
   function arcaneKey29(j,id){
     const p=choice29,s=skills[id],name=s.n,key='skill'+j,lit=current(j),next=b.order===j
     const flip=j%2===1,lower=j>=2
     const X=v=>flip?390-v:v, Y=v=>lower?976-v:v
     const x=X([39,37,34][p]),tx=X([99,97.7,92][p]),y=Y([447,446,446][p])
     const rim=lit?'#ffe9a3':next?'#9affed':['#83c8c5','#e5c38c','#90aca6'][p]
     const fg=lit?'#3d210f':'#fff5d7'
     const pts=outline29(j,0)
     const raised=pts.map((v,i)=>i%2?v+3:v)
     touched29(key,s.n+'　'+fxText(id)+'　気力'+s.cost,pts)
     press(key,down=>{
       if(lit||next){
         g.save();g.shadowColor=lit?'#ffbd54b0':'#55ffe4dd';g.shadowBlur=8*scale;path(pts,'#284854');g.restore()
       }
       if(!down)path(raised,'#060e1a','#010915',2.1)
       const fil=lit?['#fff4cc','#f4cf84','#de9b44']:next?['#296c70','#0e444d','#0a2a37']:[
         ['#3b717b','#1e4655','#0c263b'],
         ['#294758','#102636','#112032'],
         ['#27535c','#183e47','#102a39']
       ][p]
       path(pts,vertical(y-33,66,...fil),rim,1.25)
       path(outline29(j,2.1),null,vertical(y-31,62,'#fff9e78c','#ffffff04','#081c2452'),1)
       if(p===0){
          circle(x,y,26,'#071c28','#07121a',1.4)
          circle(x,y,25,vertical(y-25,50,'#ffedbd','#ae7d3d','#f7d997'))
          circle(x,y,22,radial(x-5,y-13,30,tint[j],deep[j]),'#4a3a2b')
          arc(x,y,19,-2.7,-.72,'#fffcdfc9',1.3)
          arc(x,y,19,.4,2.74,'#030d287b',1.45)
          symbol(id,x,y,31,null,true)
       }else if(p===1){
          path(outline29(j,4.5),null,lit?'#965623b0':'#edc06a59',.9)
          for(const a of [0,1])gem(X(71.5),y+(a?-28:28),2.25,lit?'#ad7528':gold)
          const corners=loop29(x,y,25,4)
          path(corners,deep[j],lit?'#7b541b':gold,1.15)
          path(loop29(x,y,22,4),null,tint[j]+'a1',.86)
          sigil29(x,y,17,2,tint[j]+'59',.8)
          for(let k=0;k<4;k++)gem(corners[k*2],corners[k*2+1],2,lit?'#92571f':gold)
          symbol(id,x,y,29,null,true)
       }else{
          circle(x,y,20.7,lit?'#583015':deep[j]+'9a',lit?'#b97838':tint[j]+'65',.85)
          symbol(id,x,y,31,null,true)
       }
       word(name,tx,y-10,quiet?14.6:14.1,fg,'center',63)
       const secondary=lit?'#654019':'#c3e9e6'
       rect(tx-29,y+4,17,16,3,lit?'#68401c':'#081b2b',lit?'#e8bc74':'#77b7bc',.65)
       type(dist[s.r]||'自',tx-20.5,y+12,10.8,cream)
       type('気力',tx+1.2,y+12,quiet?11.2:10.25,secondary,1,'center',quiet?22:20)
       type(s.cost,tx+22,y+12,12.7,fg,1,'center',17)
       if(next){
         const tag=X(quiet?32:47)
         rect(tag-12,y-34,24,15,4,'#10474b','#99ffde',1)
         type('次',tag,y-26,10.5,'#e0fff6')
       }
     })
   }
   function spellPanel29(){
     if(!quiet)pad29()
     for(let j=0;j<4;j++){
       if(cards[j]!=null)arcaneKey29(j,cards[j])
       else{
         path(outline29(j,0),'#0d2330','#304853',.92)
         type('未習得',j%2?317:73,j>=2?530:446,13,'#91a8b4')
       }
     }
     if(quiet)quietSeal(195,488);else seal29(195,488)
   }
   function globe(){
     const X=195,Y=490
     for(let j=0;j<4;j++){
       const r=j%2===1,x=r?243:10,y=j>=2?494:414,w=137,h=69,m=y+h/2
       iso(j,x-2,y-1,w+4,h+6,(s,id,on,p)=>{
         const cx=r?x+w-30:x+30,tx=r?cx-62:cx+62
         const dark=on?'#402812':'#fff5d4'
         const side=r?1:-1
         function wing(delta,col,stroke,sz){
           g.save();g.translate(cx,m+delta);g.scale(-side,1)
           curve('M0 -32 C29 -32 79 -36 110 -25 L101 -9 L101 9 L110 25 Q91 31 59 31 L0 32 A32 32 0 1 1 0 -32Z',col,stroke,sz);g.restore()
         }
         wing(p?1:4,'#040e18','#040e18',1.6)
         wing(0,vertical(-32,64,on?'#fff0be':'#29616b',on?'#f7c66d':'#154251',on?'#ca8740':'#0b2430'),on?'#ffefae':'#83a8a3',1.2)
         circle(cx,m,28,vertical(y+8,52,'#ffdfa3','#9b6835','#ffeab3'))
         ring(cx,m,25,radial(cx-5,m-9,28,tint[j]+'ba',deep[j]),'#423528')
         arc(cx,m,21,3.7,5.6,'#ffeabbab',.9)
         symbol(id,cx,m,33,null,true)
         word(s.n,tx,m-9,13.9,dark,'center',70)
         type(dist[s.r],tx-20,m+12,11.6,on?'#754220':'#c8e8ee')
         gem(tx-7,m+12,2.3,on?'#8c5e17':gold)
         type(s.cost,tx+11,m+12,13,dark)
       })
     }
     act('auto',b.auto?'オート解除':'オートにする',153,448,84,84)
     press('auto',down=>{
       const c=b.auto?'#412a10':cream
       sun(X,Y,55,16,'#e6be72')
       circle(X,Y+3,49,'#041223','#e7bd75',1)
       ring(X,Y,47,'#121f2b',gold,40,true)
       circle(X,Y,38,vertical(Y-38,78,...(b.auto?['#fff7ce','#f3c169','#cc8642']:['#226068','#0c303e','#0e2434'])),gold,1.5)
       circle(X,Y,34,null,b.auto?'#99652f':'#ffdf9585')
       symbol('auto',X,Y-10,20,c)
       word(b.auto?'オート':'手動',X,Y+12,13.6,c)
       for(const t of [0,1,2,3])facet(X+46*Math.sin(t*tau/4),Y+46*Math.cos(t*tau/4),3.3,5.3,'#68d9ce',gold)
     })
   }
   if(live&&b.end)return
   base();toolbar()
   if(b.end){
      word(b.won?'勝利':'敗北',195,468,26,cream)
      act('again','もう一度対戦する',78,517,234,50)
      press('again',p=>{bevel(78,517,234,49,'brass',8,cut,p);symbol('replay',145,541,16,'#3a2617');word('もう一度',207,541,15,'#3a2617')})
      return
   }
   if(A)flags()
   else if(B){
     for(let i=0;i<3;i++)distance(i,10+i*125,362,120,38)
     cards.forEach((_,j)=>pane(j))
   }else{
     if(seals29)spellPanel29();else globe()
     for(let i=0;i<3;i++)distance(i,10+i*125,575,120,39)
   }

 }
 // The comparison reads one match. Switching panels never rolls another
 // result and never calls the career save, sharing or preference writers.
 // The live match keeps the simulation, save data, result and sound handlers of
 // arena.html. Only the instruments and hit shapes are shared with study T3.
 function livePanel(){
   let scene=null,screen,cv,controls,speech,lastKey='',stamp='',lastTime=0
   let hold=null,refresh=true
   function lift(){
     if(!hold)return
     hold=null
     if(duel===scene){scene.touch27='';refresh=true}
   }
   function connect(b){
     scene=b;stamp=lastKey='';hold=null;lastTime=0;refresh=true
     b.trail26=b.u.map(u=>u.hp/u.max)
     screen=document.createElement('section')
     screen.className='board31';screen.setAttribute('aria-label','対戦フィールド')
     screen.innerHTML='<canvas aria-hidden="true"></canvas><div class="pads31"></div><div class="read31" role="status" aria-atomic="true"></div>'
     cv=screen.firstChild;controls=cv.nextSibling;speech=screen.lastChild
     const res=Math.max(1.5,Math.min(3,window.devicePixelRatio||1))
     cv.width=Math.round(W*res);cv.height=Math.round(H*res)
     $('arena').before(screen)
     screen.addEventListener('pointerdown',ev=>{
       const key=ev.target.closest('button')?.dataset.key
       if(!key||scene!==duel||scene.end)return
       hold=ev.pointerId;scene.touch27=key;refresh=true;draw(b,0)
     })
     screen.addEventListener('click',ev=>{
       const key=ev.target.closest('button')?.dataset.key
       if(!key||scene!==duel||scene.end)return
       const action={auto:toggleAuto,fast:speed,pause,field:swapGround,lens:cameraFlip22,log:battleHistory24}
       if(action[key])action[key]()
       else if(key.startsWith('skill'))order(+key.slice(-1))
       else if(key.startsWith('dist'))goal(+key.slice(-1))
       refresh=true;draw(b,0)
     })
     const quitButton=$('app').querySelector('header button:last-child')
     quitButton.setAttribute('aria-label',b.ctx.dexState?'技図鑑へ':'試合を中断')
     draw(b,0)
     document.body.classList.add('playing31')
   }
   function draw(b,dt){
     if(!b||scene!==b)return
     const key=[b.end,b.paused,b.auto,b.speed,b.field,b.goal,b.order,uiPrefs.camera22].join('/')
     if(b.paused&&key===lastKey&&!refresh)return
     if(!b.paused&&dt>0)b.u.forEach((u,i)=>{
       const v=u.hp/u.max
       if(b.trail26[i]-v>.045&&!u.lag26)u.lag26=.14
       u.lag26=Math.max(-.4,(u.lag26||0)-dt)
       b.trail26[i]=v>=b.trail26[i]?v:u.lag26<=0?Math.max(v,b.trail26[i]-.84*dt):b.trail26[i]
     })
     const taps=key!==lastKey?[]:null
     frame26(cv,b,2,taps)
     if(taps){
       if(b.end){
         controls.replaceChildren()
         document.body.classList.add('ended31')
         const quitButton=$('app').querySelector('header button:last-child')
         if(!b.ctx.dexState){quitButton.textContent='戻る';quitButton.setAttribute('aria-label','戻る')}
       }else{
         taps.forEach((a,j)=>{
           let el=controls.children[j]
           if(!el){
             el=document.createElement('button');el.type='button'
             el.dataset.key=a.key
             Object.assign(el.style,{clipPath:a.clip||'',left:a.x/W*100+'%',top:a.y/H*100+'%',width:a.w/W*100+'%',height:a.h/H*100+'%'})
             controls.append(el)
           }
           el.setAttribute('aria-label',a.title)
           if(a.key==='auto')el.setAttribute('aria-pressed',String(b.auto))
           else if(a.key.startsWith('skill')||a.key.startsWith('dist')){
             const current=a.key.startsWith('skill')?b.order:b.goal
             el.setAttribute('aria-pressed',String(current===+a.key.slice(-1)))
           }
         })
       }
       lastKey=key
     }
     const stats=b.u.map((u,i)=>u.m.name+' HP'+Math.ceil(u.hp)+' 気力'+Math.floor(u.ki)+' '+$('s'+i).textContent+(u.banner24?' '+skills[u.banner24.n].n:'')).join('　')
     if(stats!==stamp||Math.ceil(b.time)!==lastTime){
       stamp=stats;lastTime=Math.ceil(b.time)
       speech.textContent='残り'+lastTime+'秒　'+stats
     }
     refresh=false
   }
   function clear(){
     scene=null;screen=cv=controls=speech=hold=null
     document.body.classList.remove('playing31','ended31')
   }
   window.addEventListener('pointerup',lift,true)
   window.addEventListener('pointercancel',lift,true)
   window.addEventListener('blur',lift)
   if(document.fonts)Promise.all(['Crest26','Clear26','Pixel24'].map((name,i)=>document.fonts.load((i===2?'400':'700')+' 17px '+name).catch(()=>null))).then(()=>{glyphs.clear();refresh=true})
   return {connect,draw,clear}
 }
 if(live)return livePanel()
 const themes=seals29?['月輪','結晶','魔法陣']:['軍旗','聖印','天球'],keys=seals29?['T1','T2','T3']:['A6','A7','A8']
 const wide=matchMedia('(min-width:1000px) and (min-height:620px)')
 let chosen26=Math.max(0,keys.indexOf(new URLSearchParams(location.search).get('ui')?.toUpperCase()))
 let changed=true,stopped=false,post=0,rendered='',tapState='',views=[]
 const stage=document.createElement('div')
 stage.id='lab26'
 const artRoot='battle-looks/'
 const types=[['Crest26','normal'],['Clear26','normal']]
 async function prepare(){
   document.title=seals29?'天球 ｜ 魔法陣と技のボタン':'対戦画面 ｜ 紋章の3つの操作案'
   document.body.classList.add('lab26')
   document.body.append(stage)
   stage.innerHTML='<p class=load26>対戦画面を準備中…</p>'
   const css=document.createElement('link')
   css.rel='stylesheet';css.href=artRoot+'trio.css'
   const ready=new Promise(resolve=>{css.onload=css.onerror=resolve})
   document.head.append(css)
   await Promise.all([ready,document.fonts.load('400 20px Pixel24'),...types.map(async([name,style])=>{
     try{const face=new FontFace(name,'url('+artRoot+name+'.woff2)',{weight:'700',style});await face.load();document.fonts.add(face)}catch(e){console.warn('Font fallback',name)}
   })])
   uiPrefs.audio=false;uiPrefs.music=false;uiPrefs.speed=1
   stage.innerHTML='<div id="chooser26" aria-label="デザイン切替">'+themes.map((t,j)=>'<button type="button" data-skin="'+j+'"><b>0'+(j+1)+'</b><span>'+t+'</span></button>').join('')+
     '<button type="button" data-action="reset" aria-label="同じ場面に戻す" title="同じ場面に戻す">'+gameIcon26('replay')+'</button></div>'+
     '<div id="panes26">'+themes.map((t,j)=>'<section class="view26" data-pane="'+j+'" aria-label="'+keys[j]+t+'"><div class="label28"><b>0'+(j+1)+'</b> '+t+'</div><div class="screen26"><canvas aria-hidden="true"></canvas><div class="buttons26"></div></div></section>').join('')+'</div>'+
     '<footer><span id="hint26">▶ で対戦を再生</span><button class="back28" data-action="reset">同じ場面に戻す</button><a href="battle-looks/'+(seals29?'Sigils.png':'Battle_Trio.png')+'" target="_blank" rel="noopener">3案の一覧</a><a href="arena.html#stage">通常版へ</a></footer><span id=read26 role=status></span>'
   const res=Math.min(3,Math.max(1.5,devicePixelRatio||1))
   views=Array.from(stage.querySelectorAll('.view26')).map((v,i)=>{
     const cv=v.querySelector('canvas')
     cv.width=Math.round(W*res);cv.height=Math.round(H*res)
     return {pane:v,cv,i,buttons:v.querySelector('.buttons26'),sig:''}
   })
   let held=null
   function lift(){
     if(held==null)return
     duel.touch27=null;held=null;changed=true
   }
   stage.addEventListener('pointerdown',e=>{
     const t=e.target.closest('.buttons26 button')
     if(!t||!duel)return
     held=t.dataset.action;duel.touch27=held;changed=true;repaint()
   })
   window.addEventListener('pointerup',lift)
   window.addEventListener('pointercancel',lift)
   window.addEventListener('blur',lift)
   stage.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')lift()})
   stage.addEventListener('click',e=>{
     const t=e.target.closest('button');if(!t)return
     if(t.dataset.skin!==undefined){
       chosen26=Number(t.dataset.skin)
       try{history.replaceState(null,'','?ui='+keys[chosen26])}catch{}
       choose();return
     }
     input(t.dataset.action)
   })
   if(wide.addEventListener)wide.addEventListener('change',choose)
   else wide.addListener(choose)
   document.addEventListener('visibilitychange',()=>{last=performance.now();if(duel?.cam22)duel.cam22.last=last})
   $('more').addEventListener('close',()=>{changed=true})
   reset()
   choose()
   requestAnimationFrame(loop)
 }
 function choose(){
   stage.querySelectorAll('#chooser26 [data-skin]').forEach((b,i)=>b.setAttribute('aria-pressed',i===chosen26?'true':'false'))
   views.forEach(v=>{
     const active=chosen26===v.i
     v.pane.classList.toggle('large27',active)
     v.pane.hidden=!wide.matches&&!active
     v.buttons.hidden=!wide.matches&&!active
     const res=active||wide.matches?Math.min(3,Math.max(1.5,devicePixelRatio||1)):1
     if(v.cv.width!==Math.round(W*res)){v.cv.width=Math.round(W*res);v.cv.height=Math.round(H*res)}
   })
   changed=true;repaint()
 }
 function reset(live=false){
   const [a,b]=pair()
   const field=duel?.field||'ring'
   fight(a,b,{field,mode:'practice',showcase:true,title:'お試し対戦'})
   document.body.classList.add('lab26')
   if(!live){
     const now=performance.now()
     opening(duel,now-400)
     duel.trail26=[0,139/duel.u[1].max]
     pause()
   }else duel.trail26=[1,1]
   stopped=false;post=0;changed=true;last=performance.now()
 }
 function input(action){
   if(action==='reset'||action==='again')reset(action==='again')
   else if(action==='field')swapGround()
   else if(action==='log')battleHistory24()
   else if(action==='lens'){
     uiPrefs.camera22=uiPrefs.camera22==='side'?'auto':'side'
     const cam=duel.cam22
     cam.hold=0;cam.shot=0;cam.pan=cam.push=0
     fieldFrame(duel,duel.paused?duel.stop22:performance.now())
   }
   else if(!duel.end){
     if(action==='pause')pause()
     if(action==='auto')toggleAuto()
     if(action==='fast')speed()
     if(action?.startsWith('dist'))goal(Number(action.slice(-1)))
     if(action?.startsWith('skill'))order(Number(action.slice(-1)))
   }
   changed=true;repaint()
 }
 function repaint(){
   const d=duel
   if(!d)return
   const newTapState=[d.end,d.paused,d.auto,d.speed,d.field,d.goal,d.order].join('/')
   for(const v of views){
     if(v.pane.hidden)continue
     const taps=v.sig===newTapState?null:[]
     frame26(v.cv,d,v.i,taps)
     if(taps){
       v.sig=newTapState
       const buttons=Array.from(v.buttons.children)
       for(let i=0;i<taps.length;i++){
         const a=taps[i],el=buttons[i]||document.createElement('button')
         el.setAttribute('aria-label',a.title)
         el.title=a.title;el.dataset.action=a.key
         if(a.key.startsWith('skill')||a.key.startsWith('dist')){
           const current=a.key.startsWith('skill')?d.order:d.goal
           el.setAttribute('aria-pressed',String(current===Number(a.key.slice(-1))))
         }else el.removeAttribute('aria-pressed')
         Object.assign(el.style,{clipPath:a.clip||'',left:(a.x/W*100)+'%',top:(a.y/H*100)+'%',width:(a.w/W*100)+'%',height:(a.h/H*100)+'%'})
         if(!buttons[i])v.buttons.append(el)
       }
       for(let j=taps.length;j<buttons.length;j++)buttons[j].remove()
     }
   }
   if(newTapState!==tapState){
     const tip=d.end?(d.won?'勝利':'敗北'):d.paused?'▶ で再生　↻ で同じ場面に戻す':'再生中　'+(d.auto?'オート':'手動')+' ×'+d.speed
     $('hint26').textContent=tip
     tapState=newTapState
   }
   const msg=d.u.map((u,i)=>u.m.name+' HP'+Math.ceil(u.hp)+' 気力'+Math.floor(u.ki)+' '+$('s'+i).textContent+(u.banner24?' '+skills[u.banner24.n].n:'')).join('　')
   if(changed||Math.ceil(d.time)!==rendered||(d.end&&post===0)||stopped){$('read26').textContent='残り'+Math.ceil(d.time)+'秒　'+msg;rendered=Math.ceil(d.time)}
   changed=false
 }
 function loop(now){
   requestAnimationFrame(loop)
   const d=duel
   if(document.hidden||!d){last=now;return}
   if(d.paused||stopped){last=now;if(changed)repaint();return}
   if(now-last<39&&!changed)return
   const dt=Math.max(0,Math.min(.24,(now-last)*.001));last=now
   if(!d.end)tick(dt)
   else{post+=dt;if(post>2.6)stopped=true}
   d.u.forEach((u,i)=>{
     const pct=u.hp/u.max
     if(d.trail26[i]-pct>.045&&!u.lag26)u.lag26=.14
     u.lag26=Math.max(-.4,(u.lag26||0)-dt)
     if(pct>=d.trail26[i]){d.trail26[i]=pct;u.lag26=0}
     else if(u.lag26<=0)d.trail26[i]=Math.max(pct,d.trail26[i]-.84*dt)
   })
   fieldFrame(d,now)
   repaint()
 }
 prepare().catch(e=>{console.error(e);stage.innerHTML='<a href="arena.html#stage">通常版に戻る</a>'})
}
