/* EmomonTour: a non-modal, input-transparent spotlight. Game owns progression. */
;(() => {
  'use strict';
  let active = null;
  const clamp = (v,min,max) => Math.max(min,Math.min(v,max));
  const descId = 'em-tour-copy';
  const interactive = 'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),[tabindex="0"]';
  function hide(){
    if (!active) return;
    const old=active;
    active=null;
    old.dispose();
  }
  function show(options={}){
    const {target,title='はじめてのエモモン',text='',step,total,primaryLabel='次へ',modalPause=false}=options;
    const el=typeof target==='string' ? document.querySelector(target) : target;
    if (!(el instanceof HTMLElement) || !el.isConnected || !el.getClientRects().length) {
      hide(); return false;
    }
    const hasNext=typeof options.onNext==='function';
    const key=JSON.stringify([title,text,step,total,hasNext,primaryLabel,modalPause]);
    if (active && active.el===el && active.key===key && active.root.isConnected) {
      active.options=options; active.schedule(); return true;
    }
    hide();
    const root=document.createElement('div');
    root.id='em-tour';
    if(modalPause)root.classList.add('et-paused');
    root.innerHTML='<div class="et-hole" aria-hidden="true"></div>'+
      '<aside class="et-panel" aria-labelledby="em-tour-title">'+
      '<div class="et-head"><span class="et-count"></span><strong id="em-tour-title"></strong>'+
      '<button class="et-skip" type="button" aria-label="案内をスキップ">スキップ</button></div>'+
      '<div id="em-tour-copy" role="status" aria-live="polite" aria-atomic="true"></div>'+
      '<button type="button" class="et-next"></button></aside>';
    const get=s=>root.querySelector(s);
    const hole=get('.et-hole'),panel=get('.et-panel'),copy=get('#em-tour-copy');
    if(modalPause){
      panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
      panel.setAttribute('aria-describedby',descId);
    }
    const count=get('.et-count'),skip=get('.et-skip'),next=get('.et-next');
    if(step && total) count.textContent=step+' / '+total;
    else count.remove();
    get('#em-tour-title').textContent=title;
    if(hasNext) {
      next.textContent=primaryLabel;
      if(!modalPause){
        next.textContent='×';next.setAttribute('aria-label','この案内を閉じる');
        get('.et-head').appendChild(next);
      }
    } else next.remove();
    const modal=el.closest('dialog[open]');
    (modal||document.body).appendChild(root);
    copy.textContent=text;
    const anchor=el.matches(interactive) ? el : el.querySelector(interactive)||el;
    const desc=(anchor.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);
    anchor.setAttribute('aria-describedby', [...desc,descId].join(' '));
    const clips=[];
    for(let node=el.parentElement;node && node!==document.body;node=node.parentElement){
      const cs=getComputedStyle(node);
      if(/auto|scroll|clip|hidden/.test(cs.overflowY+cs.overflowX)) clips.push(node);
    }
    let frame=0;
    function schedule(){ if(!frame) frame=requestAnimationFrame(layout); }
    function bounds(){
      const vv=window.visualViewport, x=vv?.offsetLeft||0, y=vv?.offsetTop||0;
      const w=vv?.width||document.documentElement.clientWidth,h=vv?.height||window.innerHeight;
      const style=getComputedStyle(root);
      const left=x+parseFloat(style.paddingLeft||0),right=x+w-parseFloat(style.paddingRight||0);
      const top=y+parseFloat(style.paddingTop||0),bottom=y+h-parseFloat(style.paddingBottom||0);
      let ceiling=y,floor=y+h,west=x,east=x+w;
      for(const node of clips){
        const b=node.getBoundingClientRect();
        ceiling=Math.max(ceiling,b.top);floor=Math.min(floor,b.bottom);
        west=Math.max(west,b.left);east=Math.min(east,b.right);
      }
      const tabs=document.querySelector('#tabs');
      if(!modal && tabs && !tabs.contains(el) && getComputedStyle(tabs).position==='fixed'){
        const box=tabs.getBoundingClientRect();
        if(box.height>0 && box.top>ceiling) floor=Math.min(floor,box.top);
      }
      return {left,right,top,bottom,west,east,ceiling,floor};
    }
    function layout(){
      frame=0;
      if(active!==state) return;
      if(!el.isConnected || !root.isConnected || !el.getClientRects().length || (modal&&!modal.open)){
        hide();return;
      }
      const {left,right,top,bottom,west,east,ceiling,floor}=bounds();
      const b=el.getBoundingClientRect();
      const l=Math.max(west,b.left)-4,r=Math.min(east,b.right)+4;
      const u=Math.max(ceiling,b.top)-4,d=Math.min(floor,b.bottom)+4;
      const visible = r-l>8 && d-u>8;
      // The game uses a transformed dialog in a few views; measure its actual fixed origin.
      const origin=root.getBoundingClientRect();
      const pos=(node,x,y)=>{
        node.style.left=Math.round(x-origin.left)+'px';
        node.style.top=Math.round(y-origin.top)+'px';
      };
      root.classList.toggle('et-away',!visible);
      pos(hole,l,u);
      hole.style.width=Math.ceil(Math.max(0,r-l))+'px';hole.style.height=Math.ceil(Math.max(0,d-u))+'px';
      const gap=10, W=right-left, H=bottom-top, midX=(l+r)/2, midY=(u+d)/2;
      const above=u-gap-top, below=bottom-d-gap, before=l-gap-left, after=right-r-gap;
      if(modalPause){
        const width=Math.min(360,W);
        panel.style.width=width+'px';
        panel.style.maxHeight=Math.max(80,H)+'px';
        pos(panel,clamp(midX-width/2,left,right-width),clamp(midY-panel.offsetHeight/2,top,bottom-panel.offsetHeight));
        return;
      }
      let width=Math.min(348,W),x,y;
      panel.style.width=width+'px';
      panel.style.maxHeight=Math.max(50,H)+'px';
      const ideal=panel.scrollHeight+4;
      if(visible && Math.max(above,below)<ideal && Math.max(before,after)>=265){
        const toRight=after>=before;
        width=Math.min(width,toRight?after:before);
        panel.style.width=width+'px';
        x=toRight?r+gap:l-gap-width;
        y=midY-panel.offsetHeight/2;
      }else{
        x=midX-width/2;
        const preferBelow=below>=ideal || below>=above;
        const room=preferBelow?below:above;
        if(visible && room<ideal) panel.style.maxHeight=Math.min(H,Math.max(48,Math.floor(room)))+'px';
        y=preferBelow?d+gap:u-gap-panel.offsetHeight;
      }
      pos(panel,clamp(x,left,right-width),clamp(y,top,bottom-panel.offsetHeight));
    }
    function finish(name){
      if(active!==state)return;
      const cb=state.options[name];
      hide(); if(typeof cb==='function')cb();
    }
    function escape(e){
      if(modalPause&&e.key==='Tab'){
        e.preventDefault();
        (document.activeElement===next?skip:next)?.focus({preventScroll:true});
        return;
      }
      if(e.key!=='Escape'||e.isComposing||e.defaultPrevented||(!modal&&document.querySelector('dialog[open]')))return;
      e.preventDefault();e.stopPropagation();finish('onSkip');
    }
    const clean=[];
    function listen(node,name,fn,flags=false){
      if(!node)return;
      node.addEventListener(name,fn,flags);
      clean.push(()=>node.removeEventListener(name,fn,flags));
    }
    const state=active={el,options,key,root,schedule,dispose(){
      if(frame)cancelAnimationFrame(frame);
      for(const off of clean)off();
      const ids=(anchor.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==descId);
      if(ids.length)anchor.setAttribute('aria-describedby',ids.join(' '));else anchor.removeAttribute('aria-describedby');
      const restore=root.contains(document.activeElement);
      root.remove();
      if(restore && anchor.isConnected && anchor.matches('button,a[href]'))anchor.focus({preventScroll:true});
    }};
    listen(skip,'click',()=>finish('onSkip'));
    if(hasNext)listen(next,'click',()=>finish('onNext'));
    listen(window,'keydown',escape,true);
    listen(window,'resize',schedule);
    listen(window,'scroll',schedule,{capture:true,passive:true});
    listen(window.visualViewport,'resize',schedule);listen(window.visualViewport,'scroll',schedule);
    listen(modal,'close',hide);
    if(window.ResizeObserver){
      const observer=new ResizeObserver(schedule);
      [el,panel,document.body,...clips].forEach(n=>observer.observe(n));
      clean.push(()=>observer.disconnect());
    }
    const rect=el.getBoundingClientRect(),bound=bounds();
    if(!modalPause && (rect.bottom<=bound.ceiling || rect.top>=bound.floor || rect.right<=bound.west || rect.left>=bound.east))
      el.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
    layout();
    // Do not summon a phone keyboard, interrupt text entry or trap focus on the coach mark.
    const focus=document.activeElement;
    if(modalPause)next.focus({preventScroll:true});
    else if((!focus||focus===document.body||focus.matches(':focus-visible')) &&
       !focus?.matches('input,textarea,select,[contenteditable]') &&
       !el.contains(focus) && matchMedia('(pointer:fine)').matches){
      if(hasNext&&modalPause)next.focus({preventScroll:true});
      else if(anchor.matches('button,a[href]'))anchor.focus({preventScroll:true});
    }
    return active===state;
  }
  window.EmomonTour={show,hide};
})();
