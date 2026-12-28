(() => {
  'use strict';
  // Same motion language as photograph-portfolio, adapted for static HTML.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktopText = matchMedia('(hover: hover) and (pointer: fine)');
  const desktopSafari = navigator.vendor === 'Apple Computer, Inc.' && /Safari\//.test(navigator.userAgent);
  const prepared = new WeakSet();
  const coverMotions = new WeakMap();
  const captionTargets = '.card-top h3, .card-top .number, .project-text > p, .project-text > .tech, .project-text > .project-links';
  // Only actual headings use the word mask; metadata and body text use one
  // inexpensive layer for the entire block.
  const isHeading = target => target.matches('h1,h2,h3');
  const timing = target => isHeading(target)
    ? {duration:800,distance:12}
    : {duration:520,distance:4};
  const safariFades = new Map();
  const motions = new Map();
  let safariFrame = 0;

  function stopSafariFade(target) {
    const fade = safariFades.get(target);
    if (!fade) return;
    target.style.opacity = fade.opacity;
    target.style.transform = fade.transform;
    safariFades.delete(target);
    if (!safariFades.size && safariFrame) {
      cancelAnimationFrame(safariFrame);
      safariFrame = 0;
    }
  }

  function drawSafariFades(now) {
    safariFrame = 0;
    for (const [target, fade] of safariFades) {
      if (!target.isConnected || reduced.matches) { stopSafariFade(target); continue; }
      const t = Math.max(0, Math.min(1, (now - fade.start) / fade.duration));
      if (t === 1) { stopSafariFade(target); continue; }
      const p = t * t * (3 - 2 * t);
      target.style.opacity = String(p);
      target.style.transform = 'translateY(' + (fade.distance * (1 - p)).toFixed(3) + 'px)';
    }
    if (safariFades.size) safariFrame = requestAnimationFrame(drawSafariFades);
  }

  function prepareTextRise(target) {
    if (!isHeading(target) || desktopText.matches || prepared.has(target)) return;
    prepared.add(target);
    for (const heading of [target, ...target.querySelectorAll('h1,h2,h3')]) {
      if (heading.matches('h1,h2,h3') && !heading.querySelector('[aria-live], a, button')) {
        heading.setAttribute('aria-label', heading.textContent.trim());
      }
    }
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.textContent?.trim() && !node.parentElement?.closest('svg, .zs-text-rise-part')
          ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let index = 0;
    for (const node of nodes) {
      const fragment = document.createDocumentFragment();
      for (const word of node.data.split(/(\s+)/u)) {
        if (!word) continue;
        if (!word.trim()) { fragment.append(word); continue; }
        const mask = document.createElement('span');
        mask.className = 'zs-text-rise-mask';
        const part = document.createElement('span');
        part.className = 'zs-text-rise-part';
        part.textContent = word;
        part.style.setProperty('--zs-text-rise-delay', (index++ * 50) + 'ms');
        mask.append(part);
        fragment.append(mask);
      }
      node.replaceWith(fragment);
    }
  }

  function track(target, animation) {
    motions.set(target, animation);
    animation.finished.catch(() => {}).then(() => {
      if (motions.get(target) === animation) motions.delete(target);
    });
  }

  function stopMotion(target) {
    stopSafariFade(target);
    motions.get(target)?.cancel();
    motions.delete(target);
    target.removeAttribute('data-zs-text-rise');
    target.removeAttribute('data-text-pending');
  }

  function revealTitle(target, delay = 0) {
    if (reduced.matches) { stopMotion(target); return; }
    const heading = isHeading(target);
    const {duration,distance} = timing(target);
    if (desktopText.matches || !heading) {
      if (desktopText.matches && desktopSafari) {
        stopSafariFade(target);
        safariFades.set(target, {start: performance.now() + delay, opacity: target.style.opacity, transform: target.style.transform,duration,distance});
        target.style.opacity = '0';
        target.style.transform = 'translateY('+distance+'px)';
        target.removeAttribute('data-text-pending');
        if (!safariFrame) safariFrame = requestAnimationFrame(drawSafariFades);
        return;
      }
      motions.get(target)?.cancel();
      const effect = target.animate([{opacity: 0, transform:'translateY('+distance+'px)'}, {opacity:1,transform:'translateY(0px)'}],
        {duration,delay,easing:heading?'cubic-bezier(.22,0,.22,1)':'cubic-bezier(.2,.65,.3,1)',fill:'backwards'});
      track(target,effect);
      target.removeAttribute('data-text-pending');
      return;
    }
    prepareTextRise(target);
    const parts = target.querySelectorAll('.zs-text-rise-part');
    target.removeAttribute('data-text-pending');
    if (!parts.length) return;
    target.style.setProperty('--zs-text-rise-start', delay+'ms');
    target.setAttribute('data-zs-text-rise','');
    parts[parts.length-1].addEventListener('animationend', () => target.removeAttribute('data-zs-text-rise'), {once:true});
  }

  function init() {
    const root = document.documentElement;
    const inertMotion = {settleCard: () => {}};
    if (reduced.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) {
      root.classList.remove('motion-boot');
      return inertMotion;
    }
    const booting = root.classList.contains('motion-boot');
    const pendingText = new Set();
    const pendingImages = new Set();
    let textObserver, photoObserver;
    let inset = Math.round(innerHeight * .1), resizeTimer;
    let switched = false;
    const inView = el => {
      const b = el.getBoundingClientRect();
      return b.height && b.bottom > 0 && b.top < innerHeight;
    };

    async function revealCover(visual, delay) {
      const img = visual.querySelector('img');
      if (!img) { visual.removeAttribute('data-wipe-pending'); return; }
      try {
        if (!img.complete || !img.naturalWidth) {
          img.loading = 'eager';
          await img.decode();
        }
        if (reduced.matches || !visual.hasAttribute('data-wipe-pending') || !visual.getClientRects().length) return;
        const effect = img.animate([
          {clipPath:'inset(0 0 100% 0)',easing:'cubic-bezier(.36,.03,.24,1)'},
          {clipPath:'inset(0 0 0% 0)'}
        ],{duration:900,delay,fill:'backwards'});
        visual.setAttribute('data-wipe-running','');
        coverMotions.set(visual,effect);
        track(img,effect);
        effect.finished.catch(()=>{}).then(()=>{if(coverMotions.get(visual)===effect){coverMotions.delete(visual);visual.removeAttribute('data-wipe-running')}});
      } catch {
        // Leave the image available when decoding fails.
      } finally {
        visual.removeAttribute('data-wipe-pending');
      }
    }

    photoObserver = new IntersectionObserver(entries => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting || !entry.intersectionRect.height) continue;
        const visual = entry.target;
        photoObserver.unobserve(visual);
        pendingImages.delete(visual);
        if (visual.hasAttribute('data-wipe-pending')) void revealCover(visual, Math.min(order++, 2) * 110);
      }
    }, {rootMargin:'0px 0px -4% 0px',threshold:.12});

    const createTextObserver = () => new IntersectionObserver((entries, current) => {
      if (current !== textObserver) return;
      // In one viewport entry, mount elements in visual order and stagger
      // their start times. Separate observer callbacks still keep captions
      // tied to when their own text enters the screen.
      const arriving = entries.filter(entry => entry.isIntersecting && entry.intersectionRect.height)
        .sort((a,b) => a.boundingClientRect.top-b.boundingClientRect.top ||
          (a.target.compareDocumentPosition(b.target)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1));
      let order = 0;
      const cardOrder = new Map();
      for (const entry of arriving) {
        const el = entry.target;
        current.unobserve(el);
        pendingText.delete(el);
        if (!el.hasAttribute('data-text-pending')) continue;
        const card = el.closest('.project');
        const visual = card?.querySelector('.project-visual');
        const image = visual?.querySelector('img');
        // If a cover has only just started, let it lead the caption slightly.
        const leadingCover = visual?.hasAttribute('data-wipe-pending') || (image && motions.has(image));
        let delay;
        if (card) {
          if (!cardOrder.has(card)) cardOrder.set(card,cardOrder.size);
          // Keep the hierarchy within each card distinct even if a large
          // viewport intersects two or more entire cards in one callback.
          const local = el.matches('h3') ? 0
            : el.matches('.number') ? 45
            : el.matches('.project-text > p') ? 100
            : el.matches('.tech') ? 160
            : 220;
          delay = Math.min(cardOrder.get(card),2)*80 + local + (leadingCover ? 95 : 0);
        } else {
          delay = Math.min(order++,5)*65;
        }
        revealTitle(el,delay);
      }
      if (!pendingText.size) window.removeEventListener('resize', resizeTextObserver);
    }, {rootMargin:'0px 0px -'+inset+'px 0px',threshold:.01});
    textObserver = createTextObserver();

    function preparePending(target) {
      prepareTextRise(target);
      target.setAttribute('data-text-pending','');
    }
    function observeText(target) {
      const b = target.getBoundingClientRect();
      if (!b.height || b.bottom <= 0 || b.top >= innerHeight || booting) {
        preparePending(target);
        pendingText.add(target);
        textObserver.observe(target);
      }
    }
    function resizeTextObserver() {
      clearTimeout(resizeTimer);resizeTimer=setTimeout(rebindTextObserver,140);
    }
    function rebindTextObserver() {
      const next = Math.round(innerHeight * .1);
      if (next === inset || !pendingText.size) return;
      inset = next;
      textObserver.disconnect();
      textObserver = createTextObserver();
      pendingText.forEach(t => textObserver.observe(t));
    }

    for (const visual of document.querySelectorAll('.project-visual')) {
      const b = visual.getBoundingClientRect();
      if (!b.height || b.bottom <= 0 || b.top >= innerHeight || booting) {
        visual.setAttribute('data-wipe-pending','');
        pendingImages.add(visual);
        photoObserver.observe(visual);
      }
    }
    for (const el of document.querySelectorAll(captionTargets + ', .section-top h2, .section-top p, .about-copy p, .stack h3, .stack-row, .contact h2, .contact>p, .catalog-bar')) observeText(el);
    if (pendingText.size) window.addEventListener('resize', resizeTextObserver, {passive:true});

    // First screen reveals after the preloader's shutter finishes. Unlike
    // scroll reveals, it runs once on mount and never follows scroll progress.
    const heroTargets = [
      ['.hero-kicker',0], ['.hero h1',95], ['.hero-role',220],
      ['.hero-description',310], ['.hero-cta',400],
      ['.showcase-top',140], ['.showcase-caption',270], ['.hero-bottom',430]
    ].map(([selector,delay])=>[document.querySelector(selector),delay]).filter(([target])=>target);
    const heroVisual = document.querySelector('.preview-screen');
    const nearTop = scrollY < 48 && !root.classList.contains('micro-intro');
    if (nearTop) {
      heroTargets.forEach(([target])=>preparePending(target));
      heroVisual?.setAttribute('data-wipe-pending','');
      const enter = () => {
        if (switched) return;
        switched = true;
        heroTargets.forEach(([target,delay]) => revealTitle(target,delay));
        if (heroVisual) void revealCover(heroVisual,125);
      };
      if (root.classList.contains('intro')) {
        const observer = new MutationObserver(() => {
          if (!root.classList.contains('intro')) { observer.disconnect(); enter(); }
        });
        observer.observe(root,{attributes:true,attributeFilter:['class']});
        setTimeout(() => {observer.disconnect();enter()},6500);
      } else requestAnimationFrame(enter);
    }
    root.classList.remove('motion-boot');

    function settleCard(card) {
      const visual = card.querySelector('.project-visual');
      const textTargets = card.querySelectorAll(captionTargets);
      if (visual && inView(visual)) {
        photoObserver.unobserve(visual);
        pendingImages.delete(visual);
        visual.removeAttribute('data-wipe-pending');
        visual.removeAttribute('data-wipe-running');
        const image = visual.querySelector('img');
        motions.get(image)?.cancel();
        motions.delete(image);
      }
      for (const text of textTargets) {
        if (!inView(text)) continue;
        textObserver.unobserve(text);
        pendingText.delete(text);
        stopMotion(text);
      }
    }
    function finish() {
      photoObserver.disconnect();
      textObserver.disconnect();
      clearTimeout(resizeTimer);window.removeEventListener('resize',resizeTextObserver);
      for (const target of safariFades.keys()) stopSafariFade(target);
      for (const animation of motions.values()) animation.cancel();
      motions.clear();
      document.querySelectorAll('[data-wipe-pending],[data-wipe-running]').forEach(t=>{t.removeAttribute('data-wipe-pending');t.removeAttribute('data-wipe-running')});
      document.querySelectorAll('[data-text-pending],[data-zs-text-rise]').forEach(stopMotion);
      pendingText.clear();
      pendingImages.clear();
      root.classList.remove('motion-boot');
    }
    reduced.addEventListener('change',()=>{if(reduced.matches)finish()});
    // A cached page must never come back with half-hidden content.
    window.addEventListener('pagehide',finish,{once:true});
    return {settleCard};
  }

  window.LKPortfolioMotion = {init};
})();
