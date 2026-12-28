/* Keep the long document in normal flow on touch devices until the footer is near. */
(() => {
  const main=document.querySelector('#content'), stage=document.querySelector('.contact-stage');
  if(!main||!stage||!window.ResizeObserver)return;
  const touch=matchMedia('(hover:none) and (pointer:coarse)'), reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let active=false, height=-1, proximity;
  const size=new ResizeObserver(([entry])=>{if(active)setHeight(entry.borderBoxSize?.[0]?.blockSize??main.offsetHeight)});
  function setHeight(h){if(Math.abs(h-height)<.5)return;height=h;main.style.setProperty('--main-height',h+'px')}
  function setActive(next){if(active===next)return;active=next;if(next){setHeight(main.getBoundingClientRect().height);main.setAttribute('data-footer-sticky','');size.observe(main)}else{size.disconnect();main.removeAttribute('data-footer-sticky');main.style.removeProperty('--main-height');height=-1}}
  function mode(){proximity?.disconnect();proximity=undefined;if(reduced.matches){setActive(false);return}if(!touch.matches){setActive(true);return}if(!window.IntersectionObserver){setActive(false);return}setActive(stage.getBoundingClientRect().top<=innerHeight+200);const observer=new IntersectionObserver(([entry])=>{if(proximity===observer)setActive(entry.isIntersecting)},{rootMargin:'0px 0px 200px 0px'});proximity=observer;observer.observe(stage)}
  mode();touch.addEventListener('change',mode);reduced.addEventListener('change',mode);window.addEventListener('pageshow',mode);window.addEventListener('pagehide',()=>{proximity?.disconnect();proximity=undefined;setActive(false)});
  main.addEventListener('focusin',event=>{if(!(event.target instanceof HTMLElement)||getComputedStyle(main).position!=='sticky')return;const top=stage.getBoundingClientRect().top;if(top<innerHeight&&event.target.getBoundingClientRect().bottom>top)scrollBy({top:top-innerHeight,behavior:'instant'})});
})();
