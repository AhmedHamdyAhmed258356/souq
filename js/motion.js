/* SOUQ motion layer: Lenis smooth scroll + GSAP / ScrollTrigger. Our own code. */
(() => {
'use strict';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const SHORT = { apparel: 'Apparel', footwear: 'Footwear', bags: 'Bags', fragrance: 'Fragrance', tech: 'Tech', living: 'Living' };
const CAT_LABEL = { apparel: 'Apparel', footwear: 'Footwear', bags: 'Bags & Accessories', fragrance: 'Fragrance & Beauty', tech: 'Tech', living: 'Living' };

function boot() {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- smooth scroll ---- */
  let lenis = null;
  if (!reduced && window.Lenis && fine) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    new MutationObserver(() => {
      document.body.classList.contains('is-locked') ? lenis.stop() : lenis.start();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  if (reduced) { $('#reel')?.remove(); return; }

  /* ---- magnetic buttons + card tilt (mouse devices only) ---- */
  if (fine) {
    $$('.btn, .icon-btn, .head .brand').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.22);
        yTo((e.clientY - r.top - r.height / 2) * 0.3);
      });
      el.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });
    const tiltAll = root => $$('.card__media', root).forEach(el => {
      if (el.dataset.tilt) return; el.dataset.tilt = '1';
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
      gsap.set(el, { transformPerspective: 900 });
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 7);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
      });
      el.addEventListener('mouseleave', () => { rx(0); ry(0); });
    });
    tiltAll(document);
  }


  /* ---- fly-to-bag: a snapshot of the product arcs into the bag button ---- */
  let lastSrc = null;
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-add], #addBtn, #stickyAdd'); if (!t) return;
    const card = t.closest('.card');
    lastSrc = card ? $('.card__media img', card) : ($('.spin__front img') || $('.gallery__shot img') || null);
  }, true);
  window.__fly = () => {
    const img = lastSrc, target = $('#openCart'); lastSrc = null;
    if (!img || !target || reduced) return 0;
    const head = $('#head'); if (head) head.classList.remove('hide');
    const r = img.getBoundingClientRect(), t = target.getBoundingClientRect();
    if (r.width < 4 || r.bottom < 0 || r.top > innerHeight) return 0;
    const size = Math.min(180, r.width), x0 = r.left + r.width / 2 - size / 2, y0 = Math.max(10, Math.min(innerHeight - size - 10, r.top + r.height / 2 - size / 2));
    const el = document.createElement('div'); el.className = 'fly'; el.style.width = size + 'px'; el.style.height = size * 1.18 + 'px';
    const im = new Image(); im.src = img.currentSrc || img.src; el.appendChild(im); document.body.appendChild(el);
    const dx = t.left + t.width / 2 - (x0 + size / 2), dy = t.top + t.height / 2 - (y0 + size * 0.59);
    gsap.set(el, { x: x0, y: y0 });
    const tl = gsap.timeline({ onComplete: () => {
      el.remove(); target.classList.add('landed'); const b = $('#cartCount'); if (b) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
      setTimeout(() => target.classList.remove('landed'), 450);
    } });
    tl.fromTo(el, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.18, ease: 'power2.out' }, 0)
      .to(el, { x: x0 + dx, duration: 0.8, ease: 'power2.inOut' }, 0.12)
      .to(el, { y: y0 - 70, duration: 0.32, ease: 'power2.out' }, 0.12)
      .to(el, { y: y0 + dy, duration: 0.48, ease: 'power3.in' }, 0.44)
      .to(el, { scale: 0.1, rotation: 14, duration: 0.8, ease: 'power2.in' }, 0.12)
      .to(el, { opacity: 0, duration: 0.15 }, 0.77);
    return 900;
  };


  /* ---- product turntable: drag to turn, inertia, snaps to front / detail ---- */
  const shot = $('.gallery .gallery__shot');
  if (shot && !reduced) {
    const imgs = $$('.gallery__shot img');
    const front = imgs[0]?.getAttribute('src'), back = imgs[1]?.getAttribute('src');
    if (front && back) {
      const alt = imgs[0].alt;
      shot.classList.add('spin'); shot.innerHTML = `
        <div class="spin__card" id="spinCard">
          <div class="spin__face spin__front"><img src="${front}" alt="${alt}" draggable="false"></div>
          <div class="spin__face spin__back"><img src="${back}" alt="${alt} (detail)" draggable="false"></div>
        </div>
        <div class="spin__sheen" id="spinSheen"></div>
        <div class="spin__ui"><span class="spin__hint" id="spinHint">Drag to turn</span>
          <div class="spin__caps"><button type="button" data-face="0" class="on">Front</button><button type="button" data-face="1">Detail</button></div></div>`;
      const card = $('#spinCard'), sheen = $('#spinSheen'), caps = $$('.spin__caps button', shot), hint = $('#spinHint');
      let a = 0, v = 0, drag = false, lastX = 0, lastT = 0, tween = null, idle = null, tiltX = 0;
      const render = () => {
        card.style.transform = `rotateX(${tiltX}deg) rotateY(${a}deg)`;
        const m180 = ((a % 360) + 360) % 360, face = m180 > 90 && m180 < 270 ? 1 : 0;
        sheen.style.opacity = String(Math.abs(Math.sin(a * Math.PI / 180)) * 0.55);
        sheen.style.transform = `translateX(${Math.sin(a * Math.PI / 180) * 40}%)`;
        caps.forEach((b, i) => b.classList.toggle('on', i === face));
      };
      const snap = (to) => { tween?.kill(); const o = { a }; tween = gsap.to(o, { a: to, duration: 0.9, ease: 'power3.out', onUpdate: () => { a = o.a; render(); } }); };
      const nearest = () => Math.round(a / 180) * 180;
      const loop = () => { if (drag) return; if (Math.abs(v) > 0.15) { a += v; v *= 0.93; render(); requestAnimationFrame(loop); } else snap(nearest()); };
      shot.addEventListener('pointerdown', e => { tween?.kill(); clearTimeout(idle); drag = true; lastX = e.clientX; lastT = performance.now(); v = 0; shot.setPointerCapture(e.pointerId); shot.classList.add('grab'); hint.classList.add('gone'); });
      shot.addEventListener('pointermove', e => {
        const r = shot.getBoundingClientRect();
        if (!drag) { tiltX = -((e.clientY - r.top) / r.height - 0.5) * 6; if (!tween || !tween.isActive()) render(); return; }
        const dx = e.clientX - lastX, now = performance.now(); a += dx * 0.5; v = dx * 0.5 * (16 / Math.max(8, now - lastT)); lastX = e.clientX; lastT = now; render();
      });
      const up = () => { if (!drag) return; drag = false; shot.classList.remove('grab'); loop(); };
      shot.addEventListener('pointerup', up); shot.addEventListener('pointercancel', up);
      shot.addEventListener('pointerleave', () => { tiltX = 0; if (!drag && (!tween || !tween.isActive())) render(); });
      caps.forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const want = +b.dataset.face; const base = Math.round(a / 360) * 360; snap(base + want * 180); }));
      /* entrance: a quarter turn that settles */
      a = -70; render(); ScrollTrigger.create({ trigger: shot, start: 'top 85%', once: true, onEnter: () => snap(0) });
    }
  }

  /* ---- the reel: pinned, scrubbed department film ---- */
  const reel = $('#reel');
  if (reel && window.__SOUQ_DATA) {
    const order = ['apparel', 'footwear', 'bags', 'fragrance', 'tech', 'living'];
    const picks = order.map(c => {
      const list = window.__SOUQ_DATA.products.filter(p => p.cat === c);
      const pin = { fragrance: 'cedar-vetiver' }[c];
      return { c, p: (pin && list.find(x => x.id === pin)) || list[Math.floor(list.length / 2)] || list[0], n: list.length };
    });
    picks.forEach((x, i) => { const pre = new Image(); pre.decoding = 'async'; if (i === 0) pre.fetchPriority = 'high'; pre.src = x.p.img; });
    reel.innerHTML = `
      <div class="reel__stage">
        <div class="reel__slides">${picks.map((x, i) => `<div class="reel__slide" data-i="${i}"><img src="${x.p.img}" alt="${CAT_LABEL[x.c]}" decoding="async" fetchpriority="${i === 0 ? 'high' : 'auto'}"></div>`).join('')}</div>
        <div class="reel__shade"></div>
        <div class="reel__ui wrap">
          <div class="reel__top"><span class="eyebrow">The departments</span><span class="reel__count"><b id="reelCur">01</b> / 06</span></div>
          <div class="reel__names">${picks.map((x, i) => `<h3 class="reel__name" data-i="${i}">${SHORT[x.c]}</h3>`).join('')}</div>
          <div class="reel__bot">
            <a class="btn btn--light" id="reelCta" href="shop.html?c=apparel"><span>Shop apparel</span><span class="arrow">→</span></a>
            <div class="reel__bar"><i id="reelBar"></i></div>
            <span class="reel__meta" id="reelMeta">${picks[0].n} pieces</span>
          </div>
        </div>
      </div>`;
    const slides = $$('.reel__slide', reel), names = $$('.reel__name', reel);
    gsap.set(slides.slice(1), { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set(slides.map(s => s.firstElementChild), { scale: 1.28 });
    gsap.set(names, { yPercent: 130, autoAlpha: 0 }); gsap.set(names[0], { yPercent: 0, autoAlpha: 1 });
    gsap.to(slides[0].firstElementChild, { scale: 1, ease: 'none', scrollTrigger: { trigger: reel, start: 'top bottom', end: 'top top', scrub: true } });

    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: reel, start: 'top top', end: () => '+=' + window.innerHeight * 4.2, pin: true, scrub: 0.7, anticipatePin: 1,
      onUpdate: self => {
        const i = Math.min(5, Math.round(self.progress * 5));
        $('#reelCur').textContent = String(i + 1).padStart(2, '0');
        const cta = $('#reelCta'); const c = picks[i].c;
        cta.href = 'shop.html?c=' + c; cta.firstElementChild.textContent = 'Shop ' + SHORT[c].toLowerCase();
        $('#reelMeta').textContent = picks[i].n + ' pieces';
        $('#reelBar').style.transform = 'scaleX(' + self.progress + ')';
      } } });
    for (let i = 1; i < 6; i++) {
      const at = i - 1;
      tl.to(slides[i], { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' }, at)
        .to(slides[i].firstElementChild, { scale: 1, duration: 1 }, at)
        .to(slides[i - 1].firstElementChild, { scale: 1.12, duration: 1 }, at)
        .to(names[i - 1], { yPercent: -130, duration: 0.45, ease: 'power2.in' }, at)
        .set(names[i - 1], { autoAlpha: 0 }, at + 0.45)
        .set(names[i], { autoAlpha: 1 }, at + 0.5)
        .fromTo(names[i], { yPercent: 130 }, { yPercent: 0, duration: 0.5, ease: 'power3.out', immediateRender: false }, at + 0.5);
    }
  }

  /* ---- scrubbed type: big words drift as you pass ---- */
  $$('.sec__head h2 .ln:nth-child(2) span').forEach(el => {
    gsap.fromTo(el, { x: 0 }, { x: () => (window.innerWidth < 700 ? 18 : 70), ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  /* quote band: slow scale on the picture */
  const qm = $('.quote__media img');
  if (qm) gsap.fromTo(qm, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.quote', start: 'top bottom', end: 'bottom top', scrub: true } });


  /* ---- spotlight reveal: a cursor (or finger) opens a soft window onto a second photo ---- */
  const q = $('.quote');
  if (q) {
    const src = $('.quote__media img', q)?.getAttribute('src');
    if (src) {
      const reveal = document.createElement('div'); reveal.className = 'quote__reveal'; reveal.setAttribute('aria-hidden', 'true');
      reveal.innerHTML = `<img src="${src.replace('.webp', '-d.webp')}" alt="">`;
      q.insertBefore(reveal, $('.quote__in', q));
      const hint = document.createElement('div'); hint.className = 'quote__hint'; hint.textContent = fine ? 'Move your cursor' : 'Touch and drag';
      $('.quote__in', q).appendChild(hint);
      q.classList.add('is-live');
      const N = 6, pts = Array.from({ length: N }, () => ({ x: -999, y: -999 }));
      let tx = -999, ty = -999, active = false, visible = false, raf = 0, auto = 0, lastInput = 0;
      const R = () => Math.max(110, Math.min(240, q.clientWidth * 0.17));
      const draw = () => {
        const r = R(); let any = false;
        pts.forEach((p, i) => { const k = 0.34 - i * 0.045; p.x += (tx - p.x) * k; p.y += (ty - p.y) * k; if (p.x > -500) any = true; });
        const layers = pts.map((p, i) => `radial-gradient(circle ${(r * (1 - i * 0.07)).toFixed(0)}px at ${p.x.toFixed(1)}px ${p.y.toFixed(1)}px,#000 0,#000 55%,transparent 100%)`).join(',');
        reveal.style.webkitMaskImage = layers; reveal.style.maskImage = layers;
        reveal.style.opacity = active || (performance.now() - lastInput < 1800) || !fine ? '1' : '0.0';
      };
      const loop = () => { raf = 0; if (!visible) return; draw();
        if (!fine && performance.now() - lastInput > 2500) { const t = performance.now() / 1000, b = q.getBoundingClientRect(); tx = b.width * (0.5 + 0.32 * Math.sin(t * 0.7)); ty = b.height * (0.5 + 0.26 * Math.sin(t * 1.1 + 1)); }
        raf = requestAnimationFrame(loop); };
      const set = e => { const b = q.getBoundingClientRect(); tx = e.clientX - b.left; ty = e.clientY - b.top; lastInput = performance.now(); active = true; };
      q.addEventListener('pointermove', set); q.addEventListener('pointerdown', set);
      q.addEventListener('pointerleave', () => { active = false; lastInput = performance.now() - 1000; });
      new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(q);
    }
  }

  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener('load', refresh);
  if (document.fonts?.ready) document.fonts.ready.then(refresh);
  setTimeout(refresh, 900);
}
document.addEventListener('souq:ready', boot, { once: true });
})();
