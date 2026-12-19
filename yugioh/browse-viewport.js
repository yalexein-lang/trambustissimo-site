(() => {
  const browse=document.getElementById('browse'),stage=document.getElementById('stage'),nav=document.querySelector('.main-nav'),controls=browse.querySelector('.browse-controls');
  const mobile=matchMedia('(max-width:760px)');
  let frame=0;
  function fit(){
    frame=0;
    if(!mobile.matches||browse.hidden||document.body.classList.contains('market-visible')){browse.style.removeProperty('--browse-fit-height');stage.style.removeProperty('--browse-fit-card');return;}
    const viewport=window.visualViewport;
    const visibleBottom=viewport?viewport.offsetTop+viewport.height:innerHeight;
    const navLift=Math.max(0,nav.getBoundingClientRect().bottom-visibleBottom+parseFloat(nav.style.getPropertyValue('--nav-lift')||'0'));
    nav.style.setProperty('--nav-lift',Math.ceil(navLift)+'px');
    const bottom=Math.min(visibleBottom-nav.getBoundingClientRect().height,nav.getBoundingClientRect().top);
    const height=Math.max(0,Math.floor(bottom-browse.getBoundingClientRect().top));
    browse.style.setProperty('--browse-fit-height',height+'px');
    const available=Math.max(1,height-controls.getBoundingClientRect().height-8);
    const ratio=parseFloat(getComputedStyle(browse).getPropertyValue('--card-ratio'))||.686;
    stage.style.setProperty('--browse-fit-card',Math.max(1,Math.floor(Math.min(490,available*ratio,stage.clientWidth-38)))+'px');
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(fit);}
  const observer=new ResizeObserver(schedule);[controls,nav,document.querySelector('.masthead')].forEach(e=>observer.observe(e));
  new MutationObserver(schedule).observe(browse,{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);mobile.addEventListener('change',schedule);schedule();
})();
