// The lighthouse, flight paths and water all remain on a single live surface.
// A window clips the original view. The desk moves faster than the distant scene.
(() => {
  const stage = document.getElementById('bbBoot');
  const q = selector => stage.querySelector(selector);
  const head = q('.headland'), gear = q('.gear'), pane = q('.casement');
  const ocean = q('.ocean'), desk = q('.desk');
  const route = stage.closest('.journey'), stop = document.getElementById('bb-gallery');
  const mast = document.querySelector('.mast'), site = document.getElementById('bbShore');
  const nav = [...mast.querySelectorAll('a[href^="#bb-"],a[href="#get-started"]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = a => Math.max(0, Math.min(1, a));
  function step(a,b,t){
    t=clamp((t-a)/(b-a));
    return t*t*(3-2*t);
  }
  const mix=(from,to,z)=>from+(to-from)*z;
  let w,h,tall,stack,bar,run,win,raf=0,last=-1;
  function layout(){
    w=stage.clientWidth;h=stage.clientHeight;
    if(!w||!h)return;
    tall=w/h<1.39; // Matches the two source compositions in BBCoast.
    stack=w/h<.88 || (w<665 && w/h<1.39);
    stage.toggleAttribute('data-stack',stack);
    stage.toggleAttribute('data-tall',tall);
    bar=mast.offsetHeight;
    run=Math.max(1,stop.offsetTop);
    ocean.style.width=w+'px';ocean.style.height=h+'px';
    const g=stack?Math.min(w*.93,h*.496,532):Math.min(w*.989,h*1.30,1560);
    const bottom=stack?Math.max(39,h*.055):Math.max(22,h*.059);
    const deskTop=h-bottom-g*(stack?.78:.222);
    stage.style.setProperty('--gear-width',g+'px');
    stage.style.setProperty('--desk-top',deskTop+'px');
    stage.style.setProperty('--desk-step',Math.max(34,g*.055)+'px');
    stage.style.setProperty('--gear-bottom',bottom+'px');
    const y=stack?.054*h:Math.max(33,h*.06);
    const ww=stack?w*.87:Math.min((tall?.84:.68)*w,1.46*h,1680);
    const wh=stack?Math.min(Math.max(w*.79,h*.36),h*.405):Math.min(deskTop-y-34,h*.545);
    // On portrait screens the top third is sky. Crop that before losing the boats.
    const k=Math.max(ww/w,wh/h);
    const anchorY=tall?.75:.72;
    const ty=Math.min(0,Math.max(wh-h*k,wh*.795-anchorY*h*k,-h*k*(tall?.365:.036)));
    const tx=Math.min(0,Math.max(ww-w*k,(ww-w*k)*(tall?.58:.65)));
    win={x:(w-ww)*.5,y,ww,wh,k,tx,ty};
    pane.style.width=ww+'px';pane.style.height=wh+'px';
    last=-1;
    paint();
  }
  function paint(){
    raf=0;
    if(!win)return;
    const showing=stage.classList.contains('bb-expanded');
    const pos=showing?1:clamp((bar-route.getBoundingClientRect().top)/run);
    let current=pos>.79?nav[0]:null;
    for(const link of nav.slice(1)){
      const section=document.querySelector(link.hash);
      if(section.getBoundingClientRect().top<innerHeight*.66)current=link;
    }
    for(const link of nav){
      if(link===current){
        if(!link.hasAttribute('aria-current'))link.setAttribute('aria-current','location');
      }
      else link.removeAttribute('aria-current');
    }
    const p=(reduced.matches||site.dataset.still==='true')?Number(pos>=.45):pos;
    if(last===p)return;
    last=p;
    const {x,y,ww,wh,k,tx,ty}=win;
    const retreat=step(.075,.96,p);
    const trim=step(.05,.88,p);
    const overscan=Math.max(68,w*.049);
    const l=mix(-overscan,x,trim), t=mix(-overscan,y,trim);
    const right=mix(w+overscan,x+ww,trim), bot=mix(h+overscan,y+wh,step(.07,.91,p));
    const sx=(right-l)/ww,sy=(bot-t)/wh;
    pane.style.transform='translate('+l+'px,'+t+'px) scale('+sx+','+sy+')';
    pane.style.setProperty('--reveal',trim);
    const factor=mix(1,k,retreat);
    // The nearest frame may begin outside the viewport; keep the canvas covering it.
    const scale=Math.max(factor,(Math.min(w,right)-Math.max(l,0))/w,(Math.min(h,bot)-Math.max(t,0))/h);
    const left=Math.max(Math.min(right,w)-w*scale,Math.min(Math.max(l,0),(x+tx)*retreat));
    const top=Math.max(Math.min(bot,h)-h*scale,Math.min(Math.max(t,0),(y+ty)*retreat));
    ocean.style.transform='translate('+((left-l)/sx)+'px,'+((top-t)/sy)+'px) scale('+scale/sx+','+scale/sy+')';
    const near=step(.16,1,p);
    desk.style.transform='translateY('+((1-near)*101)+'%) scale('+(1.18-near*.18)+')';
    const fade=step(.005,.225,p);
    head.style.opacity=1-fade;
    head.style.transform='translateY('+(-fade*4)+'%)';
    head.inert=fade>.75;
    head.hidden=fade===1;
    gear.inert=p<.72;
    stage.dataset.view=p<.02?'coast':p<.98?'moving':'room';
  }
  const request=()=>{if(!raf)raf=requestAnimationFrame(paint)};
  new ResizeObserver(layout).observe(stage);
  new MutationObserver(request).observe(site,{attributes:true,attributeFilter:['data-still']});
  addEventListener('scroll',request,{passive:true});
  addEventListener('pageshow',layout);
  addEventListener('resize',layout);
  reduced.addEventListener('change',request);
  layout();

  // A blocked fullscreen request must still leave a usable, dismissible desktop.
  let origin;
  window.BBDisplay={
    async enter(node){
      origin=scrollY;
      node.classList.add('bb-expanded');
      for(const el of [mast,...site.querySelectorAll('#bb-skins,#get-started,footer')])el.inert=true;
      layout();
      if(document.fullscreenEnabled && node.requestFullscreen && !document.fullscreenElement){
        try{await node.requestFullscreen()}catch{/* Fixed viewport fills the tab. */}
      }
    },
    async leave(node){
      if(document.fullscreenElement===node){
        try{await document.exitFullscreen()}catch{/* Esc may have closed it. */}
      }
      node.classList.remove('bb-expanded');
      for(const el of [mast,...site.querySelectorAll('#bb-skins,#get-started,footer')])el.inert=false;
      layout();
      const home=route.getBoundingClientRect().top+scrollY+run-bar;
      scrollTo({top:Math.max(home,Math.min(home+innerHeight*.13,origin)),behavior:'instant'});
      paint();
    }
  };
})();
