 
globalThis.OjiAuraDepth=(()=>{
 const pi=Math.PI,tau=pi*2,clamp=x=>Math.max(0,Math.min(1,x)),wave=x=>x-Math.floor(x);
 const tones={red:0xff5945,blue:0x4eacff,green:0x37e983,violet:0xbd75ff,gold:0xf8d17c,counter:0xffbd54,downRed:0xff7d65,downBlue:0x86cbff,downGreen:0x81ef9a};
 const arrowTones={downPurple:0xb768ff,downViolet:0xb768ff,downRed:0xff503e,downBlue:0x349bff,downGreen:0x36ee68,upRed:0xff503e,upBlue:0x349bff,upGreen:0x36ee68};
 const upKinds={red:"upRed",blue:"upBlue",green:"upGreen"};
 const count=12,seg=9,cols=3,block=(seg+1)*cols,size=block*count;
 function create(T,world){
  const actors=[],p=new T.Vector3(),sorted=new Float32Array(count),ids=new Uint8Array(count);
  function make(){
   const geo=new T.BufferGeometry(), pos=new Float32Array(size*3), opacity=new Float32Array(size), order=new Uint16Array(count*seg*12)
   geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
   geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(size*3),3));
   geo.setAttribute('auraA',new T.BufferAttribute(opacity,1).setUsage(T.DynamicDrawUsage));
   const slot=new Float32Array(size);geo.setAttribute('auraSlot',new T.BufferAttribute(slot,1).setUsage(T.DynamicDrawUsage));
   const groupRgb=new Uint32Array(3);
   const whit=new Float32Array(size);geo.setAttribute('auraW',new T.BufferAttribute(whit,1).setUsage(T.DynamicDrawUsage))
   geo.setIndex(new T.BufferAttribute(order,1).setUsage(T.DynamicDrawUsage));
   const tone=new T.Color(), material=new T.ShaderMaterial({side:T.DoubleSide,transparent:true, depthTest:true,depthWrite:false,
    uniforms:{strongEdge:{value:false},tone:{value:tone},tone2:{value:new T.Color()},tone3:{value:new T.Color()}},
    vertexShader:'attribute float auraSlot; varying float band; attribute float auraA; attribute float auraW; varying float alpha; varying float whiteCore; void main(){ band=auraSlot; alpha=auraA; whiteCore=auraW; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'uniform bool strongEdge; uniform vec3 tone; uniform vec3 tone2; uniform vec3 tone3; varying float band; varying float alpha; varying float whiteCore; void main(){if(alpha<.004)discard; gl_FragColor=vec4(mix(band<.5?tone:band<1.5?tone2:tone3,vec3(1.),max(strongEdge?pow(whiteCore,1.45):whiteCore,smoothstep(.22,.60,alpha)*.27)),alpha); #include <colorspace_fragment>\n}'.replace('; #include',';\n#include')
   });
   material.color=tone;material.flatShading=true;
   const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.visible=false;mesh.userData.abilityAura=true;world.add(mesh);
   mesh.userData.abilityGroupRgb=groupRgb;
   return {mesh,pos,opacity,order,whit,slot,groupRgb};
  }
  function step(fighters,t,calm,camera){
   let active=0;
   for(let n=0;n<4;n++){
    const a=fighters[n%2],st=globalThis.OjiAbilityStateFx?.kind(a,t);
    const k=n<2?st?.kind:upKinds[st?.kind];
    if(!tones[k]&&!arrowTones[k]&&!(n<2&&st?.colors?.length)){if(actors[n])actors[n].mesh.visible=false;continue}
    const card=actors[n]||(actors[n]=make()),mesh=card.mesh;
    const age=Math.max(0,t-st.t),fade=clamp(age*9+.12)*clamp((st.life-age)*5.0);
    mesh.visible=fade>0.004;if(!mesh.visible)continue;
    active++;
    const down=k.startsWith('down'),up=k.startsWith('up'),arrow=down||up,gold=k==='gold',counter=k==='counter',head=Math.min(1.28,Math.max(.84,(a.o?.cm||170)/170));
    const headDrop=k==='downPurple'||k==='downViolet';
    const panels=calm?5:8;
    const wmax=arrow?(up||headDrop||calm?6:9):calm?7:count;
    const rvx=camera.matrixWorld.elements[0],rvz=camera.matrixWorld.elements[2];
    const baseX=a.x,baseZ=a.z,mic=.018;
    mesh.position.set(baseX,0,baseZ);
    mesh.userData.abilityStrongEdge=arrow;mesh.material.uniforms.strongEdge.value=arrow;
    const colors=down&&st.colors?.length?st.colors:null;
    for(let j=0;j<3;j++){const hue=colors?.[j%colors.length]??k;card.groupRgb[j]=arrowTones[hue]??tones[hue];}
    mesh.material.color.setHex(card.groupRgb[0]);
    mesh.material.uniforms.tone2.value.setHex(card.groupRgb[1]);
    mesh.material.uniforms.tone3.value.setHex(card.groupRgb[2]);
    for(let j=0;j<wmax;j++){
     ids[j]=j;
     let cx=0,cz=0,cy=0;
     if(arrow){
      
      const pack=(j/3)|0, row=j%3, p0=wave(age*.75+pack*.337), drift=pack===1?-.052:.069;
      const side=(up?-1:1)*((headDrop?.48:.62)+pack*.12+drift*Math.sin(p0*pi));
      const baseY=(headDrop?1.89-.48*p0+row*.077:up?.22+1.39*p0+row*.079:1.73-1.51*p0+row*.100)*head;
      const depth=pack===0?.090:pack===1?-.080:.005, dim=fade*clamp(p0/.13)*clamp((1-p0)/.19)*(pack===2?.78:1);
      const forwardX=camera.matrixWorld.elements[8],forwardZ=camera.matrixWorld.elements[10];
      const nColors=colors?.length||1, colorSlot=(row+pack+Math.floor(age*.75+pack*.337))%nColors;
      const s2=(pack===0?.167:pack===1?.142:.125)*head*(up||headDrop?.78:1);
      for(let m=0;m<=seg;m++){
       const u=m/seg, arm=Math.abs(2*u-1), dx=side+(u*2-1)*s2, yy=Math.max(.035,baseY+(up?-.071:.092)*head*arm);
       for(let c=0;c<cols;c++){
        const at=j*block+m*cols+c,v=at*3;
        card.pos[v]=rvx*dx+forwardX*depth;card.pos[v+1]=yy+(c-1)*.044*head;card.pos[v+2]=rvz*dx+forwardZ*depth;
        card.slot[at]=colorSlot;card.opacity[at]=dim*(c===1?.99:.51);card.whit[at]=c===1?.88:0;
       }
      }
      p.set(baseX+rvx*side+forwardX*depth,baseY,baseZ+rvz*side+forwardZ*depth).applyMatrix4(camera.matrixWorldInverse);sorted[j]=p.z;continue;
     }
     const line=j>=panels;
     const tubeHeight=(gold?1.98:2.35)*head;
     const radius=(counter?.58:gold?.40:k==='violet'?.52:.48)*Math.sqrt(head);
     const angularStart=(line?(j-panels)/(wmax-panels):j/panels)*tau;
     const offset=wave(age*(k==='green'?.96:gold?.49:.72)+j*.294);
     
     
     for(let m=0;m<=seg;m++){
      const u=m/seg;
      const h=line?offset*(1.31)-.36+u*(gold?.32:.42):u;
      const top=clamp((1-h)/.33),ground=clamp(h/.09),f=fade*top*ground;

      const tint=(counter?.41:gold?.13:k==='violet'?.24:.23);
      const linePulse=Math.sin(pi*u)*(.67+.33*Math.sin(pi*offset));
      const lineBend=(k==='green'?.30:gold?.08:.13)*h+(k==='blue'?.022*Math.sin(m*2.4+j):.015*Math.sin(age*2.7+h*4+j));
      for(let c=0;c<cols;c++){
       const at=j*block+m*cols+c,i=at*3;
       const arc=line?angularStart+lineBend+(c-1)*(gold?.030:.043):angularStart+c*.5*tau/panels;
       const lift=wave(h*2.15-age*(counter?1.65:k==='green'?1.43:gold?.83:1.12)+Math.sin(arc*3)*.10);
       const ridge=Math.pow(Math.sin(pi*lift),4);
       const pattern=.45+.55*Math.sin(arc+h*5.5-age*1.85)**2;
       const taper=.94+.08*clamp(h);
       const spread=radius*taper+(line?.012:0);
       const x=Math.cos(arc)*spread,z=Math.sin(arc)*spread,y=Math.max(.012,h*tubeHeight);
       card.pos[i]=x;card.pos[i+1]=y;card.pos[i+2]=z;
       card.slot[at]=0;card.whit[at]=line?(c===1?.70:.21):.05+.14*ridge;
       card.opacity[at]=f*(line?(gold?.76:.94)*linePulse*(c===1?1:.32):tint*(.24+.76*ridge)*pattern);
       if(m===(seg/2|0)&&c===1){cx=x;cz=z;cy=y;}
      }
     }
     p.set(baseX+cx, cy, baseZ+cz).applyMatrix4(camera.matrixWorldInverse);
     sorted[j]=p.z;
    }
    
    for(let j=1;j<wmax;j++){let a=ids[j],k=j-1;while(k>=0&&sorted[ids[k]]>sorted[a]){ids[k+1]=ids[k];k--}ids[k+1]=a}
    let row=0;
    for(let j=0;j<wmax;j++)for(let m=0;m<seg;m++)for(let c=0;c<cols-1;c++){
     const v=ids[j]*block+m*cols+c;
     card.order[row++]=v;card.order[row++]=v+cols;card.order[row++]=v+1;
     card.order[row++]=v+1;card.order[row++]=v+cols;card.order[row++]=v+cols+1;
    }
    mesh.geometry.setDrawRange(0,row);
    mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.attributes.auraA.needsUpdate=true;mesh.geometry.attributes.auraW.needsUpdate=true;mesh.geometry.attributes.auraSlot.needsUpdate=true;mesh.geometry.index.needsUpdate=true;
   }
   return active;
  }
  function hide(){for(const a of actors)if(a)a.mesh.visible=false}
  return {step,hide}
 }
 return {create};
})();
