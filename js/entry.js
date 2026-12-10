(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sceneEl0 = document.getElementById('scene');
  const buildFrames = () => {
    if (!sceneEl0 || sceneEl0.children.length) return;
    (sceneEl0.dataset.frames || '').split(',').filter(Boolean).forEach(f => {
      const im = document.createElement('img');
      im.src = 'assets/img/' + f; im.alt = ''; sceneEl0.appendChild(im);
    });
  };
  const crop = new URLSearchParams(location.search).get('crop') || 'a';
  document.documentElement.classList.add('crop-' + (crop === 'b' ? 'b' : 'a'));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- wordmark split ---------- */
  const wm = $('.wordmark');
  if (wm) {
    const txt = wm.textContent.trim();
    wm.textContent = '';
    [...txt].forEach((ch, i) => {
      const s = document.createElement('span');
      s.textContent = ch;
      s.style.setProperty('--i', i);
      wm.append(s);
    });
  }

  /* ---------- opening timeline ---------- */
  const seen = (() => { try { return sessionStorage.getItem('souq:entry') === '1'; } catch (e) { return false; } })();
  const start = () => {
    document.body.classList.add('ready');
    wm?.classList.add('in');
    try { sessionStorage.setItem('souq:entry', '1'); } catch (e) {}
  };
  if (reduced.matches || seen) start();
  else window.addEventListener('load', () => setTimeout(start, 60), { once: true });

  /* ---------- menu overlay ---------- */
  const menu = document.getElementById('emenu');
  const mBtn = document.getElementById('menuBtn');
  const mClose = document.getElementById('menuClose');
  const setMenu = open => {
    if (!menu) return;
    menu.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    if (mBtn) { mBtn.setAttribute('aria-expanded', String(open)); mBtn.textContent = open ? 'Close' : 'Menu'; }
  };
  mBtn?.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  mClose?.addEventListener('click', () => setMenu(false));
  menu?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- bottom bar: clock, progress, section ---------- */
  const barFill = document.getElementById('barFill');
  const barWhere = document.getElementById('barWhere');
  const barTime = document.getElementById('barTime');
  const clockTick = () => {
    if (!barTime) return;
    const d = new Date();
    barTime.textContent = 'Cairo ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  clockTick(); setInterval(clockTick, 20000);
  const secs = [['hero', 'Entry'], ['estart', 'Start here'], ['story', 'The story'], ['depts', 'Departments'], ['gate', 'Open store']];
  let barTimer = 0;
  const barUpdate = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    document.body.classList.toggle('at-top', scrollY < 30);
    if (innerWidth <= 900) {
      if (scrollY < 30) { document.body.classList.add('bar-hidden'); return; }
      document.body.classList.add('bar-hidden');
      clearTimeout(barTimer);
      barTimer = setTimeout(() => document.body.classList.remove('bar-hidden'), 520);
    }
    if (barFill) barFill.style.width = (max > 0 ? (scrollY / max) * 100 : 0).toFixed(2) + '%';
    if (barWhere) {
      let name = 'Entry';
      for (const [id, label] of secs) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= innerHeight * 0.4) name = label;
      }
      barWhere.textContent = name;
    }
  };
  barUpdate();
  addEventListener('scroll', barUpdate, { passive: true });
  addEventListener('resize', barUpdate);

  /* ---------- hero film ---------- */
  const film = document.getElementById('entryFilm');
  (() => {
    if (!film) return;
    const c = navigator.connection || {};
    const small = innerWidth <= 900;
    const slow = /(^|-)2g|3g/.test(c.effectiveType || '');
    if (c.saveData || slow) return;
    film.poster = small ? 'assets/video/fennec-poster-1080-phone.jpg' : 'assets/video/fennec-poster.jpg';
    film.src = small ? 'assets/video/fennec-1080-phone.mp4' : 'assets/video/fennec-1080.mp4';
    film.load();
    const go = () => {
      const p = film.play();
      if (p && p.then) p.then(() => document.body.classList.add('has-film')).catch(() => {});
      else document.body.classList.add('has-film');
    };
    setTimeout(go, 300);
    film.addEventListener('playing', () => document.body.classList.add('has-film'), { once: true });
  })();

  /* ---------- scene + story scrub ---------- */
  const frames = $$('#scene img');
  const hero = $('#hero'), story = $('#story'), panels = $$('.story__panel'), dashes = $$('.story__dashes i');
  const range = () => {
    const heroH = hero ? hero.offsetHeight : 0;
    const storyH = story ? story.offsetHeight - innerHeight : 0;
    return Math.max(1, heroH * 0.6 + storyH);
  };
  let targetY = scrollY, curY = scrollY, raf = null;

  const paint = y => {
    const r = range();
    const p = clamp(y / r, 0, 1);
    if (frames.length) {
      const n = frames.length - 1;
      const pos = p * n;
      const near = Math.round(pos);
      frames.forEach((img, i) => {
        img.style.opacity = i === near ? '1' : '0';
      });
      const sc = 1 + p * 0.08;
      const scene = $('#scene');
      if (scene && !reduced.matches) scene.style.transform = `scale(${sc.toFixed(4)})`;
    }
    const sceneEl = $('.ehero__scene');
    const depts = $('#depts');
    if (sceneEl) {
      const exitStart = depts ? Math.max(depts.offsetTop - innerHeight * 1.75, innerHeight * 1.9) : 0;
      const out = depts ? clamp((y - exitStart) / (innerHeight * 0.95), 0, 1) : 0;
      sceneEl.style.setProperty('--depts-out', out.toFixed(4));
      sceneEl.style.opacity = '1';
    }
    paintPin(y);
    const sp = clamp((y - (hero ? hero.offsetHeight * 0.55 : 0)) / Math.max(1, story ? story.offsetHeight - innerHeight : 1), 0, 0.999);
    const idx = sp < 0.5 ? 0 : 1;
    panels.forEach((pn, i) => pn.classList.toggle('on', i === idx));
    dashes.forEach((d, i) => d.classList.toggle('on', i === idx));
  };

  const pinEl = $('.story__pin');
  const paintPin = y => {
    if (!pinEl || !story) return;
    const exitStart = story.offsetTop + story.offsetHeight - innerHeight;
    const p = clamp((y - exitStart) / (innerHeight * 0.45), 0, 1);
    pinEl.style.opacity = '1';
  };

  const tick = () => {
    curY += (targetY - curY) * 0.14;
    if (Math.abs(targetY - curY) < 0.5) { curY = targetY; raf = null; } else raf = requestAnimationFrame(tick);
    paint(curY);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  addEventListener('scroll', () => { targetY = scrollY; curY = reduced.matches ? targetY : curY; kick(); }, { passive: true });
  addEventListener('resize', () => { targetY = scrollY; curY = scrollY; paint(curY); });

  if (!reduced.matches) {
    addEventListener('wheel', e => {
      if (e.ctrlKey || e.target.closest('.track')) return;
      e.preventDefault();
      const max = document.documentElement.scrollHeight - innerHeight;
      targetY = clamp(targetY + e.deltaY * 1.15, 0, max);
      scrollTo(0, targetY);
      kick();
    }, { passive: false });
  }
  paint(scrollY);

  /* ---------- nav inversion over dark sections ---------- */
  const nav = $('.enav'), gate = $('#gate');
  if (nav) { const onScroll = () => nav.classList.toggle('enav--scrolled', scrollY > 40); addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
  if (nav && gate && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => {
      es.forEach(e => { nav.classList.toggle('enav--dark', e.isIntersecting); nav.classList.toggle('enav--gate', e.isIntersecting); });
    }, { rootMargin: '-1px 0px -100% 0px', threshold: 0 }).observe(gate);
  }

  /* ---------- departments ---------- */
  const rail = $('#rail'), track = $('#track'), fill = $('#deptFill');
  const CATS = [
    ['apparel', 'Apparel'], ['footwear', 'Footwear'], ['bags', 'Bags & Accessories'],
    ['fragrance', 'Fragrance & Beauty'], ['tech', 'Tech'], ['living', 'Living']
  ];
  fetch('data/products.json').then(r => r.json()).then(data => {
    const cards = [];
    CATS.forEach(([cat, label]) => {
      const items = data.products.filter(p => p.cat === cat);
      const hero = items[0];
      const img = hero ? (hero.colors?.[0]?.img || hero.img) : '';
      cards.push({ cat, label, img, n: items.length });
    });
    const html = [...cards, ...cards].map(c => `
      <a class="dcard" href="shop.html?c=${c.cat}" draggable="false">
        <div class="dcard__img"><img src="${c.img}" alt="${c.label}" loading="lazy" draggable="false"></div>
        <div class="dcard__cap"><span class="dcard__name">${c.label}</span><span class="dcard__n">${String(c.n).padStart(2, '0')}</span></div>
        <span class="dcard__go">Shop ${c.label.toLowerCase()} →</span>
      </a>`).join('');
    rail.innerHTML = html;

    let x = 0, dir = 1, dragging = false, lastX = 0, moved = 0, hovering = false;
    const maxScroll = () => Math.max(0, rail.scrollWidth - track.clientWidth);
    const step = () => {
      const m = maxScroll();
      if (!dragging && !hovering && !reduced.matches) {
        x += dir * 0.45;
        if (-x >= m) { x = -m; dir = -1; }
        if (x >= 0) { x = 0; dir = 1; }
        rail.style.transform = `translateX(${x.toFixed(1)}px)`;
      }
      if (fill) {
        const p = m ? clamp(-x / m, 0, 1) : 0;
        fill.style.width = '22%';
        fill.style.left = (p * 78).toFixed(2) + '%';
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);

    track.addEventListener('pointerdown', e => {
      dragging = true; lastX = e.clientX; moved = 0;
      track.classList.add('drag');
      track.setPointerCapture(e.pointerId);
    });
    track.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX; moved += Math.abs(dx);
      x = clamp(x + dx, -maxScroll(), 0);
      rail.style.transform = `translateX(${x.toFixed(1)}px)`;
    });
    const up = () => { dragging = false; track.classList.remove('drag'); };
    track.addEventListener('pointerup', up);
    track.addEventListener('pointercancel', up);
    track.addEventListener('pointerenter', () => { hovering = true; });
    track.addEventListener('pointerleave', () => { hovering = false; });
    track.addEventListener('click', e => { if (moved > 6) e.preventDefault(); }, true);
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { x = clamp(x - 260, -maxScroll(), 0); }
      if (e.key === 'ArrowLeft') { x = clamp(x + 260, -maxScroll(), 0); }
      rail.style.transform = `translateX(${x.toFixed(1)}px)`;
    });
  }).catch(() => {});
})();
