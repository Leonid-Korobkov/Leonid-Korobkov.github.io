import fs from 'node:fs/promises';
const source = await fs.readFile(new URL('../js/projectsData.js', import.meta.url), 'utf8');
const {projectsData: raw} = await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const dimensions = JSON.parse(await fs.readFile(new URL('image-dimensions.json', import.meta.url), 'utf8'));
const titles = ['Skynora','Skynora Bot','Zling','KRB Notes','Системы счисления','React Pizza','НОЭКС','Федерация хоккея с мячом','Art Efimov','Real-time Chat','Шахматы','Мини-Excel','Викторина по истории','Simple Notes','Таймер для медитации','GoldFish','Furniture Shop','Конструктор сайтов','Задай мне вопрос','Загрузка изображений','Bounce Balls','Random Colors','Змейка','Виселица','Aim Game','Мини-Trello','Доска для рисования','Slider','Cards','Productivity','Mitravel','ActiveBox'];
const tags = {product:'Продукт',astro:'Astro',frontend:'Frontend',bot:'Telegram Bot',telegram:'Telegram',backend:'Backend',fullstack:'Fullstack',social:'Соцсеть',react:'React',notes:'Заметки',tools:'Инструменты','vanilla-js':'JavaScript',typescript:'TypeScript',wordpress:'WordPress',business:'Бизнес',firebase:'Firebase',game:'Эксперимент',landing:'Лендинг',ecommerce:'E-commerce',canvas:'Canvas',book:'Учебный проект',components:'UI'};
const selected = [0,8,7,2,1,3,5,9];
const hero = [0,8,7,2,1];
const desc = {0:'Сайт и новостная система о северном сиянии, связанная с Telegram-ботом.',1:'Уведомления о северном сиянии на основе данных NOAA и наблюдений пользователей.',2:'Социальная сеть: клиентская и серверная части в одном проекте.',3:'Создание, редактирование и организация заметок.',5:'Каталог, корзина и оформление заказа на React и TypeScript.',7:'Новости, документы и информация о федерации. Полный цикл работы на Tilda.',8:'Сайт выездного детейлинга на Next.js с вниманием к SEO.',9:'Чат в реальном времени на React, Firebase и Material UI.'};
const p = raw.map((r,i)=>{
 const categories = [...r.categories];
 if(i===7) categories.push('tilda');
 if(i===8) categories.push('nextjs');
 const groups = [];
 if(categories.some(c=>['business','landing','ecommerce','wordpress'].includes(c)))groups.push('sites');
 if(categories.some(c=>['frontend','fullstack','react','tools','product'].includes(c)) && !groups.includes('sites') && !categories.includes('game'))groups.push('apps');
 if(categories.includes('bot'))groups.push('bots');
 if(categories.some(c=>['game','components'].includes(c)))groups.push('lab');
 if(!groups.length)groups.push('apps');
 return {id:i+1,title:titles[i],desc:desc[i]||r.alt.split('Данные для демо')[0].trim(),image:r.imageSrc,width:dimensions[r.imageSrc][0],height:dimensions[r.imageSrc][1],groups,selected:selected.includes(i),features:r.features||[],tags:[...new Set(categories.filter(c=>!['product','social','notes','tools','business','game','landing','ecommerce','book','components'].includes(c)).map(c=>({...tags,nextjs:'Next.js',tilda:'Tilda'}[c]||c)))],links:[r.link&&{label:categories.includes('bot')?'Открыть бота':'Открыть проект',url:r.link},r.githubLink&&{label:r.githubLinkBack?'Frontend на GitHub':'Код на GitHub',url:r.githubLink},r.githubLinkBack&&{label:'Backend на GitHub',url:r.githubLinkBack}].filter(Boolean)};
});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
const external='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10"/></svg>';
const mark='<svg viewBox="0 0 76 70" fill="currentColor" aria-hidden="true"><path d="M4 51 24 11H71L43 39V23H32L18 51ZM31 57 70 18V33L57 46 71 60H55L45 50V60H31Z"/></svg>';
const links=pr=>pr.links.map(l=>'<a href="'+esc(l.url)+'" target="_blank" rel="noopener noreferrer">'+esc(l.label)+' '+external+'</a>').join('');
const card=(pr,index)=>`<article class="project" data-project="${pr.id}" data-groups="${pr.groups.join(' ')}" data-selected="${pr.selected}">
  <a class="project-visual" href="${esc(pr.links[0]?.url||'#work')}" data-detail="${pr.id}" aria-label="Подробнее: ${esc(pr.title)}">
    <img src="${esc(pr.image)}" alt="Интерфейс ${esc(pr.title)}" loading="lazy" decoding="async" width="${pr.width}" height="${pr.height}">
    <span class="card-action">${external}</span>
  </a>
  <div class="project-text"><div class="card-top"><h3><a href="${esc(pr.links[0]?.url||'#work')}" data-detail="${pr.id}">${esc(pr.title)}</a></h3><span class="number">${String(index+1).padStart(2,'0')}</span></div>
  <p>${esc(pr.desc)}</p><div class="tech">${pr.tags.map(t=>'<span>'+esc(t)+'</span>').join('')}</div>
  <div class="project-links">${links(pr)}</div></div>
</article>`;
const order=[...selected,...p.map((_,i)=>i).filter(i=>!selected.includes(i))];
const featured=hero.map(i=>p[i]);
const html=`<!doctype html>
<html lang="ru" class="no-js">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Леонид Коробков — веб-разработчик</title>
<meta name="description" content="Портфолио Леонида Коробкова: веб-приложения, сайты, Telegram-боты и эксперименты с интерфейсами.">
<meta name="author" content="Леонид Коробков"><meta name="robots" content="all">
<meta name="yandex-verification" content="c2b53a53c55390c5"><meta name="theme-color" content="#191917">
<link rel="canonical" href="https://leonid-korobkov.github.io/">
<link rel="icon" href="brand-lk.svg" type="image/svg+xml">
<link rel="preload" href="fonts/onest-ru.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/onest-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">
<script>document.documentElement.classList.replace('no-js','js');if('IntersectionObserver' in window&&Element.prototype.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){document.documentElement.classList.add('motion-boot');setTimeout(()=>document.documentElement.classList.remove('motion-boot'),1800)}try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!location.hash&&!sessionStorage.getItem('lk-dev-intro')){document.documentElement.classList.add('intro');setTimeout(()=>document.documentElement.classList.remove('intro'),2100)}}catch{}</script>
</head>
<body>
<a class="skip" href="#work">Перейти к проектам</a>
<div class="preloader" aria-hidden="true"><div class="preloader-inner"><div class="focus-mark">${mark}</div><p>Леонид Коробков</p><span>Веб-разработчик</span></div></div>
<header class="site-header edge">
  <a class="brand" href="#" aria-label="Леонид Коробков, главная">${mark}</a>
  <nav id="nav" aria-label="Основное меню"><a href="#work">Проекты</a><a href="#about">Обо мне</a><a href="#contact">Контакты</a></nav>
  <a class="inquiry" href="https://github.com/Leonid-Korobkov" target="_blank" rel="noopener">GitHub ${external}</a>
  <button class="menu-toggle" type="button" aria-label="Открыть меню" aria-controls="nav" aria-expanded="false"><span></span><span></span></button>
</header>
<main>
<section class="hero edge" aria-label="Избранные проекты">
  <div class="hero-main">
    <div class="hero-copy"><div class="hero-kicker">Веб-разработка / Санкт-Петербург и ЛО</div>
      <h1>Леонид<br>Коробков</h1>
      <p class="hero-role">Frontend / Fullstack Developer</p>
      <p class="hero-description">Разрабатываю сайты и веб-приложения. От идеи и интерфейса до запуска.</p>
      <a class="hero-cta" href="#work">Смотреть проекты <span class="circle">${arrow}</span></a>
    </div>
    <div class="showcase">
      <div class="showcase-top"><span>Избранное</span><span class="number" id="hero-num">01 / 05</span></div>
      <div class="preview-frame">
        <div class="preview-toolbar"><span class="window-mark"><i></i><i></i><i></i></span><span id="preview-domain">skynora.ru</span><span class="window-end">↗</span></div>
        <div class="preview-screen" id="preview-screen"><img src="${featured[0].image}" alt="Интерфейс Skynora" width="1920" height="1080" fetchpriority="high"></div>
      </div>
      <div class="showcase-caption"><div><a id="feature-link" href="${featured[0].links[0].url}" data-detail="${featured[0].id}">${featured[0].title} ${external}</a><p id="feature-desc">${esc(featured[0].desc)}</p></div><span class="feature-tag" id="feature-tag">Astro / Frontend</span></div>
    </div>
  </div>
  <div class="hero-bottom">
    <span class="hero-foot">Избранные работы</span>
    <div class="filmstrip" role="group" aria-label="Выбрать проект">${featured.map((f,i)=>`<button type="button" class="thumb" data-slide="${i}" aria-label="${esc(f.title)}" aria-pressed="${i===0}"><img src="${f.image.replace('/min/','/thumbs/').replace(/\.[^.]+$/,'.webp')}" alt="" loading="${i===0?'eager':'lazy'}" width="192" height="192"></button>`).join('')}<span class="progress-track"><span id="progress"></span></span></div>
    <div class="pager"><button class="circle" id="pause" aria-label="Приостановить карусель"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path class="pause-icon" d="M9 6v12m6-12v12"/><path class="play-icon" d="m9 6 9 6-9 6Z"/></svg></button><button class="circle prev" id="prev" aria-label="Предыдущий проект">${arrow}</button><button class="circle" id="next" aria-label="Следующий проект">${arrow}</button></div>
  </div>
</section>
<section class="catalog edge" id="work">
  <div class="section-top reveal"><h2>Проекты</h2><p>Веб-приложения, сайты и небольшие эксперименты, созданные в разные годы.</p></div>
  <div class="catalog-bar"><div class="filters" role="group" aria-label="Категории проектов">
  ${[['featured','Избранное'],['all','Все'],['sites','Сайты'],['apps','Приложения'],['bots','Боты'],['lab','Эксперименты']].map(([key,title],i)=>`<button type="button" data-filter="${key}" aria-pressed="${i===0}">${title}</button>`).join('')}</div><span class="number" id="project-count" aria-live="polite">${p.length} проекта</span></div>
  <div class="projects-grid" id="projects-grid">${order.map((i,index)=>card(p[i],index)).join('')}</div>
</section>
<section class="about edge" id="about">
  <div class="section-top reveal"><h2>Обо мне</h2></div>
  <div class="about-grid"><div class="about-copy reveal"><p class="lead">Я программист по образованию, окончил колледж с красным дипломом.</p><p>Делаю сайты и веб-приложения. Особенно люблю работать над интерфейсами. Помимо разработки занимаюсь фотографией.</p></div>
    <div class="stack reveal"><h3>Технологии</h3><div class="stack-row"><span>Интерфейсы</span><p>React · TypeScript · JavaScript · HTML · CSS</p></div><div class="stack-row"><span>Веб-проекты</span><p>Next.js · Astro · Tilda · WordPress</p></div><div class="stack-row"><span>Сервер и данные</span><p>Node.js · Firebase · API</p></div><div class="stack-row"><span>Инструменты</span><p>Git · GitHub Actions · SEO</p></div></div>
  </div>
</section>
<footer id="contact" class="contact edge"><span>Контакты</span><h2 class="reveal">Обсудим<br>проект?</h2><p>Посмотреть исходный код и другие мои проекты можно на GitHub.</p><a class="paper-button" href="https://github.com/Leonid-Korobkov" target="_blank" rel="noopener">Открыть GitHub ${external}</a><div class="footer-end"><span>© <span id="year">2026</span> Леонид Коробков</span><a href="#work">Проекты ${arrow}</a></div></footer>
</main>
<button class="back-top" aria-label="Наверх" type="button" hidden>${arrow}</button>
<dialog id="detail" class="detail" aria-labelledby="detail-title"><div class="detail-inner"><button class="detail-close circle" aria-label="Закрыть" type="button">×</button><div class="detail-cover"><img id="detail-img" alt="" width="1600" height="900"></div><div class="detail-content"><span class="number" id="detail-index"></span><h2 id="detail-title"></h2><p id="detail-desc"></p><div class="tech" id="detail-tags"></div><ul id="detail-features"></ul><div class="detail-links" id="detail-links"></div></div></div></dialog>
<script type="application/json" id="portfolio-data">${JSON.stringify({projects:p,featured:featured.map(f=>f.id)}).replace(/</g,'\\u003c')}</script>
<script defer src="js/reveal.js"></script>
<script defer src="js/script.js"></script>
</body></html>`;
await fs.writeFile(new URL('../index.html',import.meta.url),html);
console.log(`Generated ${p.length} project cards.`);
