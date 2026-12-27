(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const data = JSON.parse(document.querySelector('#portfolio-data').textContent);
  const projects = new Map(data.projects.map(p => [p.id, p]));
  const featured = data.featured.map(id => projects.get(id));
  const hero = document.querySelector('.hero');
  const screen = document.querySelector('#preview-screen');
  const thumbs = [...document.querySelectorAll('.thumb')];
  const progress = document.querySelector('#progress');
  const pause = document.querySelector('#pause');
  let introTimer;
  if (root.classList.contains('intro')) {
    try { sessionStorage.setItem('lk-dev-intro','1'); } catch {}
    introTimer = setTimeout(() => {
      root.classList.add('intro-out');
      setTimeout(() => root.classList.remove('intro','intro-out'), 600);
    }, 850);
  }
  window.addEventListener('pagehide', () => {clearTimeout(introTimer);root.classList.remove('intro','intro-out')});
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const setMenu = open => {
    header.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
  };
  toggle.addEventListener('click',()=>setMenu(!header.classList.contains('open')));
  header.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
  matchMedia('(min-width:761px)').addEventListener('change',()=>setMenu(false));
  const smooth = () => !reduced.matches && 'scrollBehavior' in root.style;
  document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();window.scrollTo({top:0,behavior:smooth()?'smooth':'auto'});history.replaceState(null,'',location.pathname+location.search);});
  const backTop = document.querySelector('.back-top');
  backTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:smooth()?'smooth':'auto'}));
  document.querySelector('#year').textContent = new Date().getFullYear();

  let active=0, timer, progressAnimation, paused=reduced.matches, inView=true, generation=0;
  const duration=6500;
  function stopClock() {
    clearTimeout(timer);
    progressAnimation?.cancel();
    progressAnimation=null;
  }
  function startClock() {
    stopClock();
    if(paused||!inView||document.hidden||document.querySelector('#detail').open) return;
    if(progress.animate) progressAnimation=progress.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration,easing:'linear',fill:'forwards'});
    timer=setTimeout(()=>show(active+1),duration);
  }
  function syncPause(){
    pause.dataset.paused=String(paused);
    pause.setAttribute('aria-label',paused?'Возобновить карусель':'Приостановить карусель');
  }
  async function show(index){
    index=(index+featured.length)%featured.length;
    const token=++generation;
    stopClock();
    active=index;
    thumbs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    const p=featured[index], old=screen.lastElementChild;
    if(old.getAttribute('src')!==p.image){
      const img=new Image();
      img.src=p.image;img.alt='Интерфейс '+p.title;img.width=1920;img.height=1080;
      try{await img.decode()}catch{}
      if(token!==generation)return;
      if(img.naturalWidth){
        screen.replaceChildren(old);
        screen.append(img);
        if(!reduced.matches){img.classList.add('enter');img.addEventListener('animationend',()=>old.remove(),{once:true});}
        else old.remove();
      }
    }
    const a=document.querySelector('#feature-link');
    a.firstChild.textContent=p.title+' ';
    a.href=p.links[0].url;a.dataset.detail=p.id;
    document.querySelector('#feature-desc').textContent=p.desc;
    document.querySelector('#feature-tag').textContent=p.tags.slice(0,2).join(' / ');
    document.querySelector('#preview-domain').textContent=new URL(p.links[0].url).hostname;
    document.querySelector('#hero-num').textContent=String(index+1).padStart(2,'0')+' / '+String(featured.length).padStart(2,'0');
    startClock();
  }
  thumbs.forEach((b,i)=>b.addEventListener('click',()=>show(i)));
  document.querySelector('#prev').addEventListener('click',()=>show(active-1));
  document.querySelector('#next').addEventListener('click',()=>show(active+1));
  pause.addEventListener('click',()=>{paused=!paused;syncPause();startClock()});
  reduced.addEventListener('change',()=>{paused=reduced.matches;syncPause();startClock()});
  let touchStart=null;
  screen.addEventListener('touchstart',e=>{touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
  screen.addEventListener('touchend',e=>{if(!touchStart)return;const x=e.changedTouches[0].clientX-touchStart.x,y=e.changedTouches[0].clientY-touchStart.y;touchStart=null;if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)*1.25)show(active+(x<0?1:-1));},{passive:true});
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;backTop.hidden=inView;startClock()},{threshold:0}).observe(hero);
  else window.addEventListener('scroll',()=>{backTop.hidden=scrollY<hero.offsetHeight},{passive:true});
  document.addEventListener('visibilitychange',startClock);
  syncPause();startClock();

  const filters=[...document.querySelectorAll('[data-filter]')], cards=[...document.querySelectorAll('.project')];
  let motion;
  const moves = new Map();
  function filter(key, animate=true){
    if(animate&&filters.find(b=>b.dataset.filter===key)?.getAttribute('aria-pressed')==='true')return;
    const before = new Map();
    if(animate) for(const card of cards) if(!card.hidden)before.set(card,card.getBoundingClientRect());
    for(const animation of moves.values())animation.cancel();
    moves.clear();
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===key)));
    let count=0;
    for(const card of cards){
      const show=key==='all'||(key==='featured'?card.dataset.selected==='true':card.dataset.groups.split(' ').includes(key));
      card.hidden=!show;
      if(show)count++;
    }
    document.querySelector('#project-count').textContent=count+' '+(count%10===1&&count%100!==11?'проект':count%10>=2&&count%10<=4&&!(count%100>=12&&count%100<=14)?'проекта':'проектов');
    if(!animate)return;
    const visible=cards.filter(card=>!card.hidden).map(card=>({card,rect:card.getBoundingClientRect()}));
    for(const {card,rect} of visible){
      if(rect.top<innerHeight&&rect.bottom>0)motion?.settleCard(card);
      if(reduced.matches||!card.animate)continue;
      const prev=before.get(card);
      if(rect.top>=innerHeight||rect.bottom<=0)continue;
      const x=prev?prev.left-rect.left:0,y=prev?prev.top-rect.top:9;
      if(prev&&Math.hypot(x,y)<1)continue;
      const a=card.animate(prev?[{transform:'translate('+x+'px,'+y+'px)'},{transform:'none'}]:[{opacity:.72,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:prev?380:290,easing:'cubic-bezier(.22,.82,.22,1)'});
      moves.set(card,a);
      a.finished.catch(()=>{}).then(()=>{if(moves.get(card)===a)moves.delete(card)});
    }
  }
  filters.forEach(b=>b.addEventListener('click',()=>filter(b.dataset.filter)));
  filter('featured',false);
  motion=window.LKPortfolioMotion?.init();

  const dialog=document.querySelector('#detail');
  let lastFocus=null;
  function fillList(container,items,make){container.replaceChildren(...items.map(make))}
  function detail(id,trigger){
    const p=projects.get(Number(id));
    if(!p||typeof dialog.showModal!=='function')return false;
    lastFocus=trigger;
    const detailImage=document.querySelector('#detail-img');
    detailImage.width=p.width;detailImage.height=p.height;detailImage.src=p.image;
    document.querySelector('#detail-img').alt='Интерфейс '+p.title;
    document.querySelector('#detail-title').textContent=p.title;
    document.querySelector('#detail-index').textContent='Проект';
    document.querySelector('#detail-desc').textContent=p.desc;
    fillList(document.querySelector('#detail-tags'),p.tags,t=>{const el=document.createElement('span');el.textContent=t;return el});
    fillList(document.querySelector('#detail-features'),p.features,t=>{const el=document.createElement('li');el.textContent=t;return el});
    fillList(document.querySelector('#detail-links'),p.links,l=>{const el=document.createElement('a');el.href=l.url;el.target='_blank';el.rel='noopener noreferrer';el.textContent=l.label+' ↗';return el});
    dialog.showModal();root.classList.add('dialog-open');dialog.scrollTop=0;stopClock();
    return true;
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[data-detail]');
    if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0&&detail(a.dataset.detail,a))e.preventDefault();
  });
  document.querySelector('.detail-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>{root.classList.remove('dialog-open');lastFocus?.focus({preventScroll:true});startClock()});
})();
