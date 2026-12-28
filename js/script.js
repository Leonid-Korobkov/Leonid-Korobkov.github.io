(() => {
  'use strict';
  const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const data=JSON.parse(document.querySelector('#portfolio-data').textContent);
  const projects=new Map(data.projects.map(p=>[p.id,p])), featured=data.featured.map(id=>projects.get(id));
  const hero=document.querySelector('.hero'), screen=document.querySelector('#preview-screen'), thumbs=[...document.querySelectorAll('.thumb')];
  const thumbWindow=document.querySelector('.thumb-window'), progress=document.querySelector('#progress'), pause=document.querySelector('#pause');
  const dialog=document.querySelector('#detail'), header=document.querySelector('.site-header'), toggle=document.querySelector('.menu-toggle');
  const navigation=performance.getEntriesByType('navigation')[0];
  const saveData=!!navigator.connection?.saveData||matchMedia('(prefers-reduced-data:reduce)').matches;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  let introEnd, savedY=0, savedFilter='featured';
  try {savedY=Number(sessionStorage.getItem('lk-dev-scroll')||0);if(navigation?.type==='reload')savedFilter=sessionStorage.getItem('lk-dev-filter')||'featured'}catch{}
  let selectedFilter=savedFilter;
  const finishIntro=()=>{clearTimeout(introEnd);root.classList.remove('intro','micro-intro','intro-out');if(!reduced.matches&&scrollY<48){root.classList.add('header-enter');setTimeout(()=>root.classList.remove('header-enter'),600)}};
  async function startIntro(){
    if(!root.classList.contains('intro'))return;
    if(root.classList.contains('micro-intro')){
      let interacted=false;const cancel=()=>{interacted=true};const events=['wheel','touchstart','pointerdown','keydown'];events.forEach(e=>window.addEventListener(e,cancel,{once:true,passive:true}));
      await Promise.all([wait(500),Promise.race([document.fonts.ready,wait(180)])]);
      if(!interacted&&Number.isFinite(savedY)&&Math.abs(scrollY-savedY)>24)scrollTo({top:savedY,behavior:'instant'});
      events.forEach(e=>window.removeEventListener(e,cancel));
    }else{
      await Promise.all([wait(850),Promise.race([screen.querySelector('img').decode().catch(()=>{}),wait(2000)])]);
    }
    if(!root.classList.contains('intro'))return;
    root.classList.add('intro-out');introEnd=setTimeout(finishIntro,560);
  }
  window.addEventListener('pagehide',()=>{try{sessionStorage.setItem('lk-dev-scroll',String(scrollY));sessionStorage.setItem('lk-dev-filter',selectedFilter)}catch{}finishIntro()});
  document.fonts?.load('500 14px Onest','GitHub').then(()=>root.classList.add('header-font-ready')).catch(()=>{});
  let menuTimer;
  function setMenu(open,immediate=false){
    clearTimeout(menuTimer);
    if(open){header.classList.add('menu-present');root.classList.add('menu-open');requestAnimationFrame(()=>{if(header.classList.contains('menu-present'))header.classList.add('open')})}
    else{header.classList.remove('open');const close=()=>{header.classList.remove('menu-present');root.classList.remove('menu-open')};if(immediate||reduced.matches)close();else menuTimer=setTimeout(close,340)}
    toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
  }
  toggle.addEventListener('click',()=>setMenu(toggle.getAttribute('aria-expanded')!=='true'));
  header.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>setMenu(false,true)));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false);if(e.key==='Tab')root.removeAttribute('data-pointer-focus')});
  document.addEventListener('pointerdown',()=>root.setAttribute('data-pointer-focus',''),{passive:true});
  matchMedia('(min-width:761px)').addEventListener('change',()=>setMenu(false,true));
  const scrollHome=()=>{if(header.classList.contains('menu-present'))setMenu(false,true);scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});history.replaceState(null,'',location.pathname+location.search)};
  document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();scrollHome()});
  const backTop=document.querySelector('.back-top');backTop.addEventListener('click',scrollHome);document.querySelector('#year').textContent=new Date().getFullYear();
  let shown=0, requested=0, timer, progressAnimation, paused=reduced.matches, inView=true, moving=false, transition, preloading=false;
  const preloaded=new Set([0]);
  const duration=6500;
  function stopClock(){clearTimeout(timer);progressAnimation?.cancel();progressAnimation=null}
  function startClock(){stopClock();if(paused||!inView||document.hidden||dialog.open||moving)return;if(progress.animate)progressAnimation=progress.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration,easing:'linear',fill:'forwards'});timer=setTimeout(()=>show(shown+1),duration)}
  function syncPause(){pause.dataset.paused=String(paused);pause.setAttribute('aria-label',paused?'Возобновить карусель':'Приостановить карусель')}
  function positionThumbs(index,animate=true){
    thumbs.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===index));b.dataset.distance=Math.abs(i-index)>1?'far':'near'});
    const b=thumbs[index];if(!b)return;const x=b.offsetLeft+b.offsetWidth/2-thumbWindow.clientWidth/2;thumbWindow.scrollTo({left:Math.max(0,x),behavior:animate&&!reduced.matches?'smooth':'instant'});
  }
  function picture(p){let img=new Image();img.sizes='(max-width:760px) 90vw, 48vw';img.srcset=p.srcset;img.src=p.preview;img.alt='Интерфейс '+p.title;img.width=p.width;img.height=p.height;img.decoding='async';return img}
  function caption(index){const p=featured[index],a=document.querySelector('#feature-link');a.firstChild.textContent=p.title+' ';a.href=p.links[0].url;a.dataset.detail=p.id;document.querySelector('#feature-desc').textContent=p.desc;document.querySelector('#feature-tag').textContent=p.tags.slice(0,2).join(' / ');document.querySelector('#preview-domain').textContent=new URL(p.links[0].url).hostname;document.querySelector('#hero-num').textContent=String(index+1).padStart(2,'0')+' / '+String(featured.length).padStart(2,'0')}
  async function drain(){
    if(moving)return;moving=true;stopClock();
    try{while(shown!==requested){let target=requested,p=featured[target],img=picture(p);try{await img.decode()}catch{}if(target!==requested)continue;if(!img.naturalWidth){requested=shown;positionThumbs(shown);break}
      const old=screen.querySelector('img:last-child');const direction=(target-shown+featured.length)%featured.length<=featured.length/2?1:-1;
      screen.append(img);caption(target);
      if(!reduced.matches){transition=img.animate([{opacity:0,transform:`translateX(${direction*7}%)`},{opacity:1,transform:'none'}],{duration:480,easing:'cubic-bezier(.22,.82,.22,1)',fill:'both'});if(requested!==target)transition.playbackRate=2.8;await transition.finished.catch(()=>{});transition.cancel();transition=null}
      old?.remove();shown=target;
    }}finally{moving=false;positionThumbs(shown,false);startClock()}
  }
  function show(index){requested=(index+featured.length)%featured.length;positionThumbs(requested);stopClock();if(transition&&requested!==shown)transition.playbackRate=2.8;void drain()}
  async function preload(){if(preloading||saveData)return;preloading=true;try{for(let i=1;i<featured.length;i++){if(!inView||document.hidden)break;const index=(shown+i)%featured.length;if(preloaded.has(index))continue;const img=picture(featured[index]);try{await img.decode();preloaded.add(index)}catch{}await wait(70)}}finally{preloading=false}}
  thumbs.forEach((b,i)=>{b.addEventListener('click',()=>show(i));b.addEventListener('focus',()=>{if(b!==thumbs[requested])b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})})});
  document.querySelector('#prev').addEventListener('click',()=>show(requested-1));document.querySelector('#next').addEventListener('click',()=>show(requested+1));
  pause.addEventListener('click',()=>{paused=!paused;syncPause();startClock()});reduced.addEventListener('change',()=>{paused=reduced.matches;if(reduced.matches)transition?.finish();syncPause();startClock()});
  let touchStart=null;screen.addEventListener('touchstart',e=>{touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});screen.addEventListener('touchend',e=>{if(!touchStart)return;const x=e.changedTouches[0].clientX-touchStart.x,y=e.changedTouches[0].clientY-touchStart.y;touchStart=null;if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)*1.25)show(requested+(x<0?1:-1))},{passive:true});
  if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;backTop.hidden=inView;startClock();if(inView&&!root.classList.contains('intro'))void preload()},{threshold:0}).observe(hero);
  else window.addEventListener('scroll',()=>{backTop.hidden=scrollY<hero.offsetHeight},{passive:true});
  document.addEventListener('visibilitychange',startClock);window.addEventListener('resize',()=>positionThumbs(requested,false),{passive:true});positionThumbs(0,false);syncPause();startClock();
  const filters=[...document.querySelectorAll('[data-filter]')], cards=[...document.querySelectorAll('.project')], catalog=document.querySelector('.catalog'), gridSize=document.querySelector('.projects-grid-size'), grid=document.querySelector('.projects-grid'), filterGroup=document.querySelector('.filters'), pill=document.querySelector('.filter-pill');
  let motion,heightMotion,pillMotion;const moves=new Map();
  const lightLabels=filters.map(button=>{const el=document.createElement('span');el.textContent=button.textContent;pill.append(el);return el});
  function positionPill(animate=false){const button=filters.find(b=>b.getAttribute('aria-pressed')==='true');if(!button)return;const group=filterGroup.getBoundingClientRect(),target=button.getBoundingClientRect(),from=getComputedStyle(pill).clipPath;lightLabels.forEach((el,i)=>{const b=filters[i].getBoundingClientRect();el.style.left=b.left-group.left+'px';el.style.top=b.top-group.top+'px';el.style.width=b.width+'px';el.style.height=b.height+'px'});const x=target.left-group.left,y=target.top-group.top;const to=`inset(${y}px ${Math.max(0,group.width-x-target.width)}px ${Math.max(0,group.height-y-target.height)}px ${x}px round 999px)`;pillMotion?.cancel();pill.style.clipPath=to;filterGroup.dataset.pillReady='';if(animate&&!reduced.matches&&from!=='none')pillMotion=pill.animate([{clipPath:from},{clipPath:to}],{duration:280,easing:'cubic-bezier(.22,.82,.22,1)'})}
  function cancelHeight(){const old=heightMotion;heightMotion=null;old?.cancel();gridSize.removeAttribute('data-filter-sizing');catalog.removeAttribute('data-filter-resizing')}
  function filter(key,animate=true){
    if(!filters.some(b=>b.dataset.filter===key))key='featured';if(animate&&key===selectedFilter)return;
    const enabled=animate&&!reduced.matches&&!!gridSize.animate, from=enabled?gridSize.getBoundingClientRect().height:0;
    const before=new Map();if(enabled)for(const card of cards)if(!card.hidden)before.set(card,card.getBoundingClientRect());
    cancelHeight();moves.forEach(a=>a.cancel());moves.clear();selectedFilter=key;
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===key)));let count=0;
    for(const card of cards){const visible=key==='all'||(key==='featured'?card.dataset.selected==='true':card.dataset.groups.split(' ').includes(key));card.hidden=!visible;if(visible)count++}
    document.querySelector('#project-count').textContent=count+' '+(count%10===1&&count%100!==11?'проект':count%10>=2&&count%10<=4&&!(count%100>=12&&count%100<=14)?'проекта':'проектов');positionPill(enabled);
    if(!animate)return;
    const to=grid.getBoundingClientRect().height;if(enabled&&Math.abs(to-from)>1){gridSize.dataset.filterSizing='';catalog.dataset.filterResizing='';const a=gridSize.animate([{height:from+'px'},{height:to+'px'}],{duration:420,easing:'cubic-bezier(.22,.82,.22,1)'});heightMotion=a;a.finished.then(()=>{if(heightMotion===a)cancelHeight()},()=>{})}
    for(const card of cards){if(card.hidden)continue;const rect=card.getBoundingClientRect();if(rect.top>=innerHeight||rect.bottom<=0)continue;motion?.settleCard(card);if(!enabled)continue;const prev=before.get(card),x=prev?prev.left-rect.left:0,y=prev?prev.top-rect.top:9;if(prev&&Math.hypot(x,y)<1)continue;const a=card.animate(prev?[{transform:`translate(${x}px,${y}px)`},{transform:'none'}]:[{opacity:.72,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:prev?380:290,easing:'cubic-bezier(.22,.82,.22,1)'});moves.set(card,a);a.finished.catch(()=>{}).then(()=>{if(moves.get(card)===a)moves.delete(card)})}
  }
  filters.forEach(b=>b.addEventListener('click',()=>filter(b.dataset.filter)));filter(selectedFilter,false);if(window.ResizeObserver)new ResizeObserver(()=>positionPill(false)).observe(filterGroup);document.fonts?.ready.then(()=>positionPill(false));
  motion=window.LKPortfolioMotion?.init();void startIntro();setTimeout(()=>{if(inView)void preload()},1800);
  let lastFocus=null,detailId,closeMotion=false;
  function fillList(container,items,make){container.replaceChildren(...items.map(make))}
  function detail(id,trigger){const p=projects.get(Number(id));if(!p||typeof dialog.showModal!=='function'||dialog.open)return false;detailId=p.id;lastFocus=trigger;const image=document.querySelector('#detail-img');image.width=p.width;image.height=p.height;image.src=p.image;image.alt='Интерфейс '+p.title;
    document.querySelector('#detail-title').textContent=p.title;document.querySelector('#detail-index').textContent='Проект';document.querySelector('#detail-desc').textContent=p.desc;document.querySelector('.share-feedback').textContent='';
    fillList(document.querySelector('#detail-tags'),p.tags,t=>{const el=document.createElement('span');el.textContent=t;return el});fillList(document.querySelector('#detail-features'),p.features,t=>{const el=document.createElement('li');el.textContent=t;return el});fillList(document.querySelector('#detail-links'),p.links,l=>{const el=document.createElement('a');el.href=l.url;el.target='_blank';el.rel='noopener noreferrer';el.textContent=l.label+' ↗';return el});dialog.showModal();root.classList.add('dialog-open');dialog.scrollTop=0;stopClock();return true;
  }
  document.addEventListener('click',e=>{const a=e.target.closest('a[data-detail]');if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0&&detail(a.dataset.detail,a))e.preventDefault()});
  function closeDetail(){if(!dialog.open||closeMotion)return;if(reduced.matches||!dialog.animate){dialog.close();return}closeMotion=true;dialog.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(10px)'}],{duration:180,easing:'ease-in',fill:'forwards'}).finished.then(()=>{closeMotion=false;dialog.close();dialog.getAnimations().forEach(a=>a.cancel())},()=>{closeMotion=false;dialog.close()})}
  document.querySelector('.detail-close').addEventListener('click',closeDetail);dialog.addEventListener('cancel',e=>{e.preventDefault();closeDetail()});dialog.addEventListener('click',e=>{if(e.target===dialog)closeDetail()});
  dialog.addEventListener('close',()=>{root.classList.remove('dialog-open');lastFocus?.focus({preventScroll:true});const url=new URL(location.href);if(url.searchParams.has('project')){url.searchParams.delete('project');history.replaceState(null,'',url)}startClock()});
  document.querySelector('.detail-share').addEventListener('click',async()=>{const p=projects.get(detailId);if(!p)return;const url=new URL(location.pathname,location.origin);url.searchParams.set('project',String(p.id));url.searchParams.set('utm_source','portfolio');url.searchParams.set('utm_medium','share');url.searchParams.set('utm_campaign','project');const feedback=document.querySelector('.share-feedback');if(navigator.share){try{await navigator.share({title:p.title,url:url.href});return}catch(e){if(e.name==='AbortError')return}}try{await navigator.clipboard.writeText(url.href);feedback.textContent='Ссылка скопирована'}catch{const input=document.createElement('input');input.value=url.href;input.readOnly=true;feedback.replaceChildren(input);input.select();feedback.prepend('Скопируйте ссылку: ')}});
  const linked=new URLSearchParams(location.search).get('project');if(linked)detail(linked,null);
})();
