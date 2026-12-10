/* SOUQ — storefront + motion engine */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => 'EGP ' + n.toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover:hover) and (pointer:fine)');

const CAT_LABEL = { apparel: 'Apparel', footwear: 'Footwear', bags: 'Bags & Accessories', fragrance: 'Fragrance & Beauty', tech: 'Tech', living: 'Living' };
const CAT_ORDER = ['apparel', 'footwear', 'bags', 'fragrance', 'tech', 'living'];

let DATA = { products: [] }, CART = [];
const CART_KEY = 'souq_cart_v1';

const icon = {
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M4 7h16l-1.4 12.2a2 2 0 0 1-2 1.8H7.4a2 2 0 0 1-2-1.8L4 7Z"/><path d="M9 7V5.5a3 3 0 0 1 6 0V7"/></svg>'
};

/* ============ cart ============ */
function loadCart() { try { CART = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { CART = []; } }
function saveCart() { try { localStorage.setItem(CART_KEY, JSON.stringify(CART)); } catch (e) {} }
const cartCount = () => CART.reduce((n, l) => n + l.qty, 0);
const cartTotal = () => CART.reduce((n, l) => n + l.qty * l.price, 0);

function addToCart(id, opts = {}) {
  const p = DATA.products.find(x => x.id === id); if (!p) return;
  const color = opts.color || p.colors[0].name;
  const size = opts.size || p.sizes[0];
  const key = id + '|' + color + '|' + size;
  const line = CART.find(l => l.key === key);
  const qty = Math.max(1, opts.qty || 1);
  if (line) line.qty += qty; else CART.push({ key, id, name: p.name, price: p.price, color, size, img: p.thumb, qty });
  saveCart(); renderCart();
  const btn = $('#openCart');
  if (btn) { btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); }
  toast(p.name + ' — added to bag');
  const fly = window.__fly ? window.__fly() : 0;
  if (fly) setTimeout(openDrawer, fly); else openDrawer();
}
function changeQty(key, d) {
  const l = CART.find(x => x.key === key); if (!l) return;
  l.qty += d; if (l.qty < 1) CART = CART.filter(x => x.key !== key);
  saveCart(); renderCart();
}

/* ============ shell ============ */
function headerHTML(page) {
  const nav = [['Apparel', 'shop.html?c=apparel'], ['Footwear', 'shop.html?c=footwear'], ['Bags', 'shop.html?c=bags'], ['Fragrance', 'shop.html?c=fragrance'], ['Tech', 'shop.html?c=tech'], ['Living', 'shop.html?c=living'], ['All', 'shop.html']];
  return `<header class="head" id="head"><div class="head__in">
    <nav class="head__nav">${nav.map(([t, h]) => `<a href="${h}" data-t="${t}"><span>${t}</span></a>`).join('')}</nav>
    <a class="brand" href="index.html" aria-label="SOUQ home">SOUQ<sup>EG</sup></a>
    <div class="head__tools">
      <button class="icon-btn" id="openSearch" aria-label="Search">${icon.search}</button>
      <button class="icon-btn menu-btn" id="openMenu" aria-label="Menu">${icon.menu}</button>
      <button class="cart-btn" id="openCart">Bag <b id="cartCount">0</b></button>
    </div>
  </div></header>`;
}
function footerHTML() {
  const shelf = c => {
    const items = DATA.products.filter(p => p.cat === c);
    const p = items[Math.floor(items.length / 2)] || items[0];
    return p ? `<a class="cup__shelf" href="shop.html?c=${c}"><span class="cup__pic"><img src="${p.thumb}" alt="" loading="lazy"></span><span class="cup__plank"></span><b>${CAT_LABEL[c]}</b><i>${items.length} pieces</i></a>` : '';
  };
  return `<footer class="foot" id="foot">
    <div class="wrap foot__util">
      <div><h4>Delivery</h4><p>Cairo and Giza, two to four days. Delivery is calculated in the bag.</p></div>
      <div><h4>Returns</h4><p>Fourteen days, unworn and tagged, in the original packaging.</p></div>
      <div><h4>Care</h4><p>Cool wash cotton, wipe leather with a dry cloth, keep watches off the water.</p></div>
      <div><h4>Elsewhere</h4><p><a href="credits.html">Photography credits</a> · <a href="shop.html">All 85 objects</a> · <a href="index.html">Home</a></p></div>
    </div>
    <div class="cup" id="cup">
      <div class="cup__stage">
        <div class="cup__inside" id="cupInside" inert>
          <div class="ring" aria-hidden="true"><div class="ring__spin" data-squash="0.2" data-speed="3.4" data-words="Apparel,Footwear,Bags,Fragrance,Tech,Living"></div></div>
          <div class="cup__inside-top">
            <div>
              <span class="cup__inside-eyebrow">Inside the cupboard</span>
              <p class="cup__inside-title">Six departments<br><em>85 objects on the shelves</em></p>
            </div>
            <button class="cup__close" type="button" data-cup-close aria-label="Close the cupboard"><span>Close the doors</span><b aria-hidden="true">\u00d7</b></button>
          </div>
          <div class="cup__index">
            <div class="cup__col">
              <h4>Departments</h4>
              <ul class="cup__links" data-stagger>${CAT_ORDER.map(c => `<li><a href="shop.html?c=${c}"><span>${CAT_LABEL[c]}</span><i>${DATA.products.filter(p => p.cat === c).length}</i></a></li>`).join('')}</ul>
            </div>
            <div class="cup__col">
              <h4>Shop</h4>
              <ul class="cup__links" data-stagger>
                <li><a href="shop.html"><span>All objects</span><i>85</i></a></li>
                <li><a href="shop.html?sort=price-asc"><span>Cheapest first</span></a></li>
                <li><a href="shop.html?sort=featured"><span>New in</span><i>${DATA.products.filter(p => p.badge === 'new').length}</i></a></li>
                <li><a href="credits.html"><span>Photography credits</span></a></li>
              </ul>
            </div>
            <div class="cup__col cup__col--fine">
              <h4>Fine print</h4>
              <ul class="cup__facts" data-stagger><li>Prices in EGP</li><li>85 objects</li><li>Six departments</li><li>Cairo \u00b7 2026</li></ul>
              <p class="cup__note">Real photography, a filterable inventory, six departments. Prices and stock are illustrative, and orders are not placed from this catalogue.</p>
            </div>
          </div>
          <div class="cup__shelves" id="cupShelves">${CAT_ORDER.map(shelf).join('')}</div>
        </div>
        <div class="cup__door cup__door--l" id="cupDoorL">
          <div class="cup__face">
            <p class="cup__tag">SOUQ<br><em>the everything store</em></p>
            <div class="cup__cols"><div><h4>Departments</h4><ul>${CAT_ORDER.map(c => `<li><a href="shop.html?c=${c}">${CAT_LABEL[c]}</a></li>`).join('')}</ul></div></div>
            <div class="cup__mark" aria-hidden="true">SO</div>
          </div>
          <button class="cup__handle" type="button" aria-expanded="false" aria-controls="cupInside" aria-label="Open the cupboard"><span></span></button>
        </div>
        <div class="cup__door cup__door--r" id="cupDoorR">
          <div class="cup__face">
            <div class="cup__cols"><div><h4>Shop</h4><ul>
              <li><a href="shop.html">All objects</a></li>
              <li><a href="shop.html?sort=price-asc">Cheapest first</a></li>
              <li><a href="shop.html?sort=featured">New in</a></li>
              <li><a href="credits.html">Photography credits</a></li></ul></div>
              <div><h4>Fine print</h4><ul><li>Prices in EGP</li><li>85 objects</li><li>Six departments</li><li>Cairo · 2026</li></ul></div></div>
            <p class="cup__note">Real photography, a filterable inventory, six departments. Prices and stock are illustrative, and orders are not placed from this catalogue.</p>
            <div class="cup__mark" aria-hidden="true">UQ</div>
          </div>
          <button class="cup__handle" type="button" aria-expanded="false" aria-controls="cupInside" aria-label="Open the cupboard"><span></span></button>
        </div>
      </div>
      <div class="cup__hint" id="cupHint"><i></i><span>Pull a handle to open the shelves</span></div>
    </div>
    <div class="wrap foot__barwrap"><div class="foot__bar">
      <span>© 2026 SOUQ</span>
      <span>Photography: Pexels licence · 49 studio studies</span>
      <a href="index.html">Back to top ↑</a>
    </div></div>
  </footer>`;
}
function drawerHTML() {
  return `<div class="progress" id="progress" aria-hidden="true"></div>
  <div class="drawer" id="drawer" aria-hidden="true">
    <div class="drawer__bg" data-close></div>
    <aside class="drawer__panel" role="dialog" aria-label="Bag">
      <div class="drawer__head"><h3>Your bag</h3><button class="icon-btn" data-close aria-label="Close bag">${icon.close}</button></div>
      <div class="drawer__body" id="cartBody"></div>
      <div class="drawer__foot" id="cartFoot"></div>
    </aside></div>
  <div class="search" id="search" aria-hidden="true">
    <button class="icon-btn search__close" id="closeSearch" aria-label="Close search">${icon.close}</button>
    <div class="search__in">
      <input id="searchInput" type="search" placeholder="Search everything" autocomplete="off" aria-label="Search products">
      <div class="search__hint" id="searchHint">Try “sneaker”, “perfume”, “phone”</div>
      <div class="search__res" id="searchRes"></div>
    </div></div>
  <div class="menu" id="menu" aria-hidden="true">
    <button class="icon-btn menu__close" id="closeMenu" aria-label="Close menu">${icon.close}</button>
    ${CAT_ORDER.map(c => `<a href="shop.html?c=${c}">${CAT_LABEL[c]}</a>`).join('')}
    <a href="shop.html">Everything</a>
    <a href="credits.html">Credits</a>
    <div class="menu__foot"><span>SOUQ · Cairo</span><span>Everything, in one bag</span></div>
  </div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>`;
}

function renderCart() {
  const n = cartCount();
  const cc = $('#cartCount'); if (cc) cc.textContent = n;
  const body = $('#cartBody'), foot = $('#cartFoot'); if (!body) return;
  if (!CART.length) {
    body.innerHTML = `<div class="drawer__empty">Your bag is empty.<br><a href="shop.html">Start with the new arrivals</a></div>`;
    foot.innerHTML = '';
    return;
  }
  body.innerHTML = CART.map(l => `<div class="line-item">
    <img src="${l.img}" alt="" loading="lazy">
    <div><h4>${esc(l.name)}</h4><div class="meta">${esc(l.color)} · ${esc(l.size)}</div>
      <div class="qty"><button data-q="-1" data-key="${esc(l.key)}" aria-label="One less">−</button><span>${l.qty}</span><button data-q="1" data-key="${esc(l.key)}" aria-label="One more">+</button></div>
      <button class="rm" data-rm="${esc(l.key)}">Remove</button></div>
    <div class="price">${money(l.price * l.qty)}</div></div>`).join('');
  const ship = cartTotal() >= 3000 ? 0 : 75;
  const left = Math.max(0, 3000 - cartTotal());
  const pctDone = Math.min(100, Math.round((cartTotal() / 3000) * 100));
  foot.innerHTML = `<div class="shipbar"><div class="shipbar__txt">${left ? money(left) + ' away from free delivery' : 'Free delivery unlocked'}</div><i style="width:${pctDone}%"></i></div>
    <div class="sum"><span>Subtotal</span><span>${money(cartTotal())}</span></div>
    <div class="sum"><span>Delivery</span><span>${ship ? money(ship) : 'Free'}</span></div>
    <div class="sum total"><span>Total</span><span>${money(cartTotal() + ship)}</span></div>
    <button class="btn btn--solid btn--full" id="checkoutBtn"><span>Checkout</span><span class="arrow">→</span></button>
    <a class="drawer__more" href="shop.html">Continue shopping</a>`;
  const cb = $('#checkoutBtn');
  if (cb) cb.addEventListener('click', () => toast('No payment is taken in this catalogue'));
}
function openDrawer() { const d = $('#drawer'); if (!d) return; d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); document.body.classList.add('is-locked'); }
function closeDrawer() { const d = $('#drawer'); if (!d) return; d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); if (!$('#search')?.classList.contains('open')) document.body.classList.remove('is-locked'); }
let toastT;
function toast(msg) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2300); }

/* ============ search ============ */
function openSearch() { const s = $('#search'); if (!s) return; s.classList.add('open'); s.setAttribute('aria-hidden', 'false'); document.body.classList.add('is-locked'); setTimeout(() => $('#searchInput')?.focus(), 80); }
function closeSearch() { const s = $('#search'); if (!s) return; s.classList.remove('open'); s.setAttribute('aria-hidden', 'true'); if (!$('#drawer')?.classList.contains('open')) document.body.classList.remove('is-locked'); }
const CAT_SYNONYMS = {
  apparel: 'clothing clothes fashion',
  footwear: 'shoes shoe',
  bags: 'bag bags accessories',
  fragrance: 'perfume fragrance scent beauty',
  tech: 'electronics gadget tech',
  living: 'home decor furniture living'
};

function searchTokens(p) {
  if (!p.__sidx) {
    const seen = new Map();
    const norm = str => String(str || '').toLowerCase().replace(/ph/g, 'f').replace(/[^a-z0-9]+/g, ' ').trim();
    const add = (str, w) => {
      norm(str).split(' ').filter(Boolean)
        .forEach(t => { const prev = seen.get(t); if (prev === undefined || w < prev) seen.set(t, w); });
    };
    add(p.name, 0);
    add(CAT_LABEL[p.cat] || p.cat, 0);
    add(CAT_SYNONYMS[p.cat] || '', 0);
    add((p.tags || []).join(' '), 0);
    add(p.id.replace(/-/g, ' '), 0);
    add(p.desc, 1.5);
    add((p.colors || []).map(c => c.name).join(' '), 2.5);
    p.__sidx = [...seen.entries()];
  }
  return p.__sidx;
}

function editDistance(a, b, max) {
  const al = a.length, bl = b.length;
  if (Math.abs(al - bl) > max) return max + 1;
  let prev2 = new Array(bl + 1).fill(0), prev = new Array(bl + 1), cur = new Array(bl + 1);
  for (let j = 0; j <= bl; j++) prev[j] = j;
  for (let i = 1; i <= al; i++) {
    cur[0] = i;
    let rowMin = i;
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    const t = prev2; prev2 = prev; prev = cur; cur = t;
  }
  return prev[bl];
}

function tokenScore(qt, toks) {
  const k = qt.length <= 4 ? 1 : 2;
  let best = Infinity, bestWeak = false;
  const take = (score, weak) => {
    if (score < best || (score === best && !weak)) { best = score; bestWeak = weak; }
  };
  for (const [t, w] of toks) {
    if (t === qt) return { s: w, weak: false };
    if (t.startsWith(qt)) { take(1 + w, false); continue; }
    if (qt.length >= 3 && t.includes(qt) && !(t.endsWith(qt) && t.length > qt.length)) { take(2 + w, false); continue; }
    if (Math.abs(t.length - qt.length) <= k) {
      const dd = editDistance(qt, t, k);
      if (dd <= k) {
        let cp = 0;
        while (cp < qt.length && cp < t.length && qt[cp] === t[cp]) cp++;
        take(2 + dd + w + (qt.length - cp) * 0.15, true);
      }
    }
    if (t.length > qt.length && t[0] === qt[0]) {
      const lo = Math.max(2, qt.length - k), hi = Math.min(t.length - 1, qt.length + k);
      for (let n = lo; n <= hi; n++) {
        const dd = editDistance(qt, t.slice(0, n), k);
        if (dd <= k) take(3 + dd + w + (qt.length - n) * 0.5, true);
      }
    }
  }
  return { s: best, weak: bestWeak };
}

function searchProducts(q) {
  const tokens = String(q).toLowerCase().replace(/ph/g, 'f').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  if (!tokens.length) return [];
  const strong = [], weak = [];
  for (const p of DATA.products) {
    const toks = searchTokens(p);
    let total = 0, ok = true, fuzzy = false;
    for (const t of tokens) {
      const m = tokenScore(t, toks);
      if (m.s === Infinity) { ok = false; break; }
      total += m.s;
      if (m.weak) fuzzy = true;
    }
    if (!ok) continue;
    (fuzzy ? weak : strong).push([total, p]);
  }
  const rank = list => list.sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const band = (list, slack) => { const floor = Math.min(...list.map(x => x[0])); return list.filter(x => x[0] <= floor + slack); };
  if (strong.length) return rank(band(strong, 1));
  return rank(band(weak, 0.01));
}

function runSearch(q) {
  const res = $('#searchRes'), hint = $('#searchHint');
  const raw = q.trim();
  if (!raw) { res.innerHTML = ''; hint.textContent = 'Try “sneaker”, “perfume”, “phone”'; return; }
  const hits = searchProducts(raw).slice(0, 8);
  hint.textContent = hits.length ? hits.length + ' result' + (hits.length > 1 ? 's' : '') : 'No matches for “' + esc(raw) + '” — try a shorter word or a department';
  res.innerHTML = hits.map(p => cardHTML(p, 0, true)).join('');
}

/* ============ cards ============ */
const W400 = u => String(u || '').replace('/assets/img/', '/assets/img/w400/');
const HOVER_OK = (typeof matchMedia === 'function') && matchMedia('(hover:hover) and (min-width:901px)').matches;
function cardHTML(p, i = 0, bare = false) {
  const badge = p.badge ? `<span class="card__badge${p.badge === 'new' ? ' card__badge--new' : ''}">${p.badge === 'bestseller' ? 'Best seller' : p.badge}</span>` : '';
  return `<article class="card ${bare ? '' : 'rv'}"${bare ? '' : ` style="--i:${i % 4}"`}>
    <a href="product.html?id=${p.id}" class="card__media" aria-label="${esc(p.name)}">
      ${badge}
      <img src="${p.img}" srcset="${W400(p.img)} 400w, ${p.img} 900w" sizes="(max-width:700px) 45vw, (max-width:1100px) 30vw, 22vw" alt="${esc(p.name)}" loading="${i < 4 ? 'eager' : 'lazy'}"${i === 0 ? ' fetchpriority="high"' : ''} decoding="async" width="900" height="1125">
      ${HOVER_OK ? `<img src="${p.detail}" alt="" aria-hidden="true" loading="lazy" decoding="async">` : ''}
      <span class="card__quick" data-add="${p.id}">Quick add</span>
    </a>
    <div class="card__info">
      <div><a class="card__name" href="product.html?id=${p.id}">${esc(p.name)}</a>
      <div class="card__sub">${CAT_LABEL[p.cat]} · ${p.colors.length} colour${p.colors.length > 1 ? 's' : ''}</div></div>
      <span class="card__price">${money(p.price)}</span>
    </div>
  </article>`;
}

/* ============ reveal + counters ============ */
let io;
function observeReveals() {
  if (!io) {
    io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      if (e.target.matches('[data-count]')) countUp(e.target);
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
  }
  $$('.rv:not(.in), .clip:not(.in), .tile:not(.in), .lines:not(.in), .zoom:not(.in), [data-count]:not(.in)').forEach(el => io.observe(el));
}
function countUp(el) {
  const target = +el.dataset.count; if (reduced.matches) { el.textContent = target; return; }
  const t0 = performance.now(), dur = 1200;
  const step = now => {
    const p = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * e);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ============ motion engine ============ */
const M = { y: window.scrollY, vel: 0, last: window.scrollY, hero: null, band: null, rail: null, head: null, cursor: null };
let ticking = false;

function initMotion() {
  M.hero = $('#heroMedia');
  M.band = $('#bandTrack');
  M.head = $('#head');

  /* cursor */
  if (fine.matches && !reduced.matches) {
    const cur = $('#cursor');
    if (cur) {
      let cx = window.innerWidth / 2, cy = window.innerHeight / 2, tx = cx, ty = cy;
      document.addEventListener('mousemove', e => {
        tx = e.clientX; ty = e.clientY;
        cur.classList.add('on');
        const hit = e.target.closest('a,button,.card__quick,[data-add],.tile,.swatch,.size,summary');
        cur.classList.toggle('grow', !!hit);
      }, { passive: true });
      document.addEventListener('mouseleave', () => cur.classList.remove('on'));
      const loop = () => { cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18; cur.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); };
      loop();
    }
  }

  /* scroll-driven */
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { layoutRail(); observeReveals(); }, { passive: true });
  layoutRail();
  frame();
}

let railDist = 0;
function layoutRail() {
  const sec = $('#railSec'), track = $('#railTrack');
  if (!sec || !track) return;
  if (matchMedia('(max-width:900px)').matches) {
    sec.classList.add('is-native'); sec.style.height = ''; track.style.transform = '';
    railDist = 0; return;
  }
  sec.classList.remove('is-native');
  railDist = Math.max(0, track.scrollWidth - window.innerWidth + 40);
  sec.style.height = (window.innerHeight + railDist) + 'px';
}

function frame() {
  const y = window.scrollY;
  const vh = window.innerHeight;
  M.vel = M.vel * 0.82 + (y - M.last) * 0.18;
  M.last = y;

  if (!reduced.matches) {
    /* hero parallax */
    if (M.hero) {
      const p = Math.min(1, y / vh);
      M.hero.style.transform = `translate3d(0,${y * 0.32}px,0) scale(${1 + p * 0.06})`;
    }
    /* band skew from velocity */
    const band = M.band ? M.band.parentElement : null;
    if (band) {
      const skew = Math.max(-6, Math.min(6, M.vel * 0.06));
      band.style.transform = `skewY(${skew * 0.35}deg)`;
    }
    /* generic parallax */
    $$('[data-parallax]').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const speed = +(el.dataset.parallax || 0.1);
      el.style.transform = `translate3d(0,${(r.top + r.height / 2 - vh / 2) * -speed}px,0)`;
    });
    /* split image parallax */
    const sp = $('#splitImg img');
    if (sp) {
      const r = sp.parentElement.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        const p = (vh - r.top) / (vh + r.height);
        sp.style.transform = `translate3d(0,${(-p * 10).toFixed(2)}%,0)`;
      }
    }
    /* pinned horizontal rail */
    const sec = $('#railSec'), track = $('#railTrack');
    if (sec && track && railDist > 0) {
      const start = sec.offsetTop;
      const p = Math.max(0, Math.min(1, (y - start) / railDist));
      track.style.transform = `translate3d(${-p * railDist}px,0,0)`;
    }
  }

  /* header state */
  if (M.head) {
    M.head.classList.toggle('solid', y > (document.body.dataset.page === 'home' && window.innerWidth > 900 ? vh * 0.85 : 40));
    const stickyFilters = !!document.querySelector('.filters');
    M.head.classList.remove('hide');
  }

  /* progress */
  const prog = $('#progress');
  if (prog) {
    const max = document.documentElement.scrollHeight - vh;
    prog.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
  }

  /* pdp sticky bar */
  const sticky = $('#pdpSticky'), buy = $('#addBtn');
  if (sticky && buy) {
    const r = buy.getBoundingClientRect();
    sticky.classList.toggle('show', r.bottom < 0);
  }

  ticking = false;
}

/* ============ loader ============ */
function runLoader() {
  const loader = $('#loader');
  if (!loader) { document.body.classList.add('ready'); return; }
  const bar = $('#loadBar'), pct = $('#loadPct');
  loader.remove(); document.body.classList.add('ready'); return;
  let p = 0;
  const tick = () => {
    p = Math.min(100, p + Math.random() * 34 + 24);
    if (bar) bar.style.transform = `scaleX(${p / 100})`;
    if (pct) pct.textContent = String(Math.round(p)).padStart(2, '0');
    if (p < 100) setTimeout(tick, 45 + Math.random() * 35);
    else {
      setTimeout(() => {
        loader.classList.add('done');
        document.body.classList.add('ready');
        setTimeout(() => loader.remove(), 1200);
      }, 220);
    }
  };
  setTimeout(tick, 180);
}

/* ============ shell binding ============ */
function bindCupboard() {
  const cup = $('#cup'); if (!cup) return;
  const inside = $('#cupInside'), doors = $$('.cup__door', cup), hint = $('#cupHint span');
  const set = open => {
    cup.classList.toggle('open', open);
    $$('.cup__handle', cup).forEach(h => { h.setAttribute('aria-expanded', String(open)); h.setAttribute('aria-label', open ? 'Close the cupboard' : 'Open the cupboard'); });
    inside.toggleAttribute('inert', !open); doors.forEach(d => d.toggleAttribute('inert', open));
    if (hint) hint.textContent = open ? 'Pull a handle to close the doors' : 'Pull a handle to open the shelves';
    if (open) $$('[data-stagger]', cup).forEach(u => u.classList.add('in'));
  };
  doors.forEach(d => d.setAttribute('data-ready', '1'));
  $$('.cup__handle', cup).forEach(h => h.addEventListener('click', () => set(!cup.classList.contains('open'))));
  $$('[data-cup-close]', cup).forEach(b => b.addEventListener('click', () => { set(false); const h = $('.cup__handle', cup); if (h) h.focus(); }));
  cup.addEventListener('keydown', e => { if (e.key === 'Escape' && cup.classList.contains('open')) set(false); });
}

function buildRings() {
  $$('.ring__spin').forEach(spin => {
    const words = (spin.dataset.words || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!words.length) return;
    const n = words.length;
    const step = 360 / n;
    const items = Array.from({ length: n }, (_, i) => {
      const el = document.createElement('span');
      el.className = 'ring__w';
      el.textContent = words[i % words.length];
      spin.append(el);
      return el;
    });
    const squash = parseFloat(spin.dataset.squash) || 0.30;
    const speed = parseFloat(spin.dataset.speed) || 4.5;
    let R = parseFloat(getComputedStyle(spin).getPropertyValue('--r')) || 240;
    const measure = () => { R = parseFloat(getComputedStyle(spin).getPropertyValue('--r')) || R; };
    let t = 0, last = 0, visible = true;
    const render = () => {
      for (let i = 0; i < n; i++) {
        const a = (t + step * i) * Math.PI / 180;
        const c = Math.cos(a), s = Math.sin(a);
        const depth = (c + 1) / 2;
        const op = 0.16 + 0.84 * Math.pow(depth, 1.6);
        const el = items[i];
        el.style.transform = 'translate(-50%,-50%) translate(' + (R * s).toFixed(1) + 'px,' + (R * c * squash).toFixed(1) + 'px) scale(' + (0.68 + 0.44 * depth).toFixed(3) + ')';
        el.style.opacity = op.toFixed(3);
        el.style.zIndex = String(Math.round(100 + 100 * c));
      }
    };
    measure();
    render();
    window.addEventListener('resize', () => { measure(); render(); }, { passive: true });
    if (reduced.matches) return;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { visible = es[0].isIntersecting; last = 0; }, { threshold: 0 }).observe(spin);
    }
    const loop = now => {
      if (visible) { if (!last) last = now; const dt = Math.min(80, now - last) / 1000; last = now; t = (t + speed * dt) % 360; render(); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
}

function bindStagger() {
  const groups = $$('[data-stagger]');
  if (!groups.length) return;
  const focal = g => {
    const scope = g.closest('.cup__inside') || g.closest('.info') || g.parentElement;
    const ring = scope && scope.querySelector('.ring');
    const r = (ring || g).getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const arm = g => {
    const f = focal(g);
    [...g.children].forEach(c => {
      const b = c.getBoundingClientRect();
      const dx = (b.left + b.width / 2) - f.x, dy = (b.top + b.height / 2) - f.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      c.style.transitionDelay = Math.min(170, Math.round(d * 0.17)) + 'ms';
    });
  };
  groups.forEach(arm);
  if (reduced.matches || !('IntersectionObserver' in window)) { groups.forEach(g => g.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.05, rootMargin: '0px 0px -6% 0px' });
  groups.forEach(g => io.observe(g));
}

function bindShell() {
  $('#openCart')?.addEventListener('click', openDrawer);
  $('#openSearch')?.addEventListener('click', openSearch);
  $('#closeSearch')?.addEventListener('click', closeSearch);
  $('#openMenu')?.addEventListener('click', () => { const m = $('#menu'); m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); document.body.classList.add('is-locked'); });
  $('#closeMenu')?.addEventListener('click', () => { const m = $('#menu'); m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); document.body.classList.remove('is-locked'); });
  $('#searchInput')?.addEventListener('input', e => runSearch(e.target.value));
  $$('[data-close]').forEach(b => b.addEventListener('click', closeDrawer));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeDrawer(); closeSearch(); const m = $('#menu'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); document.body.classList.remove('is-locked'); } }
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); openSearch(); }
  });
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    if (add) { e.preventDefault(); e.stopPropagation(); addToCart(add.dataset.add); return; }
    const q = e.target.closest('[data-q]');
    if (q) { changeQty(q.dataset.key, +q.dataset.q); return; }
    const rm = e.target.closest('[data-rm]');
    if (rm) { CART = CART.filter(x => x.key !== rm.dataset.rm); saveCart(); renderCart(); }
  });
}

/* ============ home ============ */
function renderHome() {
  const byCat = c => DATA.products.filter(p => p.cat === c);
  const newest = DATA.products.filter(p => p.badge === 'new');
  const best = DATA.products.filter(p => p.badge === 'bestseller');

  if ($('#catGrid')) {
    $('#catGrid').innerHTML = CAT_ORDER.map((c, i) => {
      const items = byCat(c), p = items[Math.floor(items.length / 3)] || items[0];
      return `<a class="tile" href="shop.html?c=${c}" style="--i:${i}">
        <img src="${p.img}" alt="${CAT_LABEL[c]}" loading="lazy">
        <div class="tile__in">
          <div><div class="tile__no">0${i + 1}</div><h3>${CAT_LABEL[c]}</h3></div>
          <span class="tile__count">${items.length} items</span>
        </div></a>`;
    }).join('');
  }

  if ($('#railTrack')) {
    $('#railTrack').innerHTML = newest.slice(0, 10).map((p, i) => cardHTML(p, i)).join('');
    const meta = $('#railMeta');
    if (meta) meta.innerHTML = `${Math.min(10, newest.length)} pieces<br><span style="opacity:.6">scroll to travel →</span>`;
  }

  if ($('#bestGrid')) $('#bestGrid').innerHTML = best.slice(0, 8).map((p, i) => cardHTML(p, i)).join('');

  const ed = DATA.products.find(p => p.id === 'long-wool-coat') || DATA.products[10];
  if ($('#splitImg') && ed) $('#splitImg').innerHTML = `<img src="${ed.img}" alt="${esc(ed.name)}" loading="lazy">`;

  const heroImg = $('#heroMedia img');
  const heroPick = DATA.products.find(p => p.id === 'column-dress') || DATA.products[0];
  if (heroImg && heroPick) heroImg.src = heroPick.img;
}

/* ============ shop ============ */
function renderShop() {
  const q = new URLSearchParams(location.search);
  const cat = q.get('c') || 'all';
  const term = (q.get('q') || '').toLowerCase();
  let sort = q.get('sort') || 'featured';

  const titles = { all: 'Everything', ...CAT_LABEL };
  const head = $('#shopTitle'), sub = $('#shopSub'), eyebrow = $('#shopEyebrow');
  if (head) head.childNodes[0].nodeValue = titles[cat] || 'Everything';
  if (sub) sub.textContent = cat === 'all' ? 'six departments, one bag' : CAT_LABEL[cat].toLowerCase() + ' — every piece we carry';
  if (eyebrow) eyebrow.textContent = 'Catalog · ' + DATA.products.length + ' objects';

  const price = q.get('p') || '';
  const onlyNew = q.get('n') === '1';
  const PRICE_FACETS = [
    ['u1500', 'Under 1.5k', x => x.price < 1500],
    ['m1500', '1.5–3k', x => x.price >= 1500 && x.price < 3000],
    ['m3000', '3–6k', x => x.price >= 3000 && x.price < 6000],
    ['o6000', '6k +', x => x.price >= 6000]
  ];
  const shopHref = over => {
    const u = new URLSearchParams();
    if (cat !== 'all') u.set('c', cat);
    if (sort !== 'featured') u.set('sort', sort);
    if (term) u.set('q', term);
    if (price) u.set('p', price);
    if (onlyNew) u.set('n', '1');
    Object.entries(over).forEach(([k, v]) => { if (v) u.set(k, v); else u.delete(k); });
    const str = u.toString();
    return 'shop.html' + (str ? '?' + str : '');
  };
  const inCat = DATA.products.filter(p => (cat === 'all' || p.cat === cat) && (!term || (p.name + ' ' + p.desc + ' ' + p.cat).toLowerCase().includes(term)));
  const catCount = c => c === 'all' ? DATA.products.length : DATA.products.filter(p => p.cat === c).length;
  $('#chips').innerHTML = ['all', ...CAT_ORDER].map(c =>
    `<a class="chip${c === cat ? ' is-on' : ''}" href="${shopHref({ c: c === 'all' ? '' : c })}">${c === 'all' ? 'All' : CAT_LABEL[c]}<i>${catCount(c)}</i></a>`).join('');

  const facets = $('#facets');
  if (facets) {
    const isOn = price || onlyNew || cat !== 'all' || term;
    facets.innerHTML = `<span class="facets__label">Price</span>` +
      PRICE_FACETS.map(([k, label, test]) =>
        `<a class="facet${price === k ? ' is-on' : ''}" href="${shopHref({ p: price === k ? '' : k })}">${label}<i>${inCat.filter(test).length}</i></a>`).join('') +
      `<span class="facets__sep" aria-hidden="true"></span>` +
      `<a class="facet${onlyNew ? ' is-on' : ''}" href="${shopHref({ n: onlyNew ? '' : '1' })}">New in<i>${inCat.filter(p => p.badge === 'new').length}</i></a>` +
      (isOn ? `<a class="facets__clear" href="shop.html">Clear all</a>` : '');
  }
  $('#sortSel').value = sort;

  const priceTest = (PRICE_FACETS.find(f => f[0] === price) || [null, null, () => true])[2];
  let list = inCat.filter(p => priceTest(p) && (!onlyNew || p.badge === 'new'));
  if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
  else list.sort((a, b) => (b.badge === 'new') - (a.badge === 'new') || a.name.localeCompare(b.name));

  $('#count').textContent = list.length + ' object' + (list.length === 1 ? '' : 's');
  if (eyebrow) eyebrow.textContent = 'Catalog · ' + list.length + ' object' + (list.length === 1 ? '' : 's');
  $('#shopGrid').innerHTML = list.length ? list.map((p, i) => cardHTML(p, i)).join('')
    : `<div class="empty" style="grid-column:1/-1">Nothing here yet. <a href="shop.html">See everything</a></div>`;
  $('#sortSel').onchange = e => { const u = new URL(location.href); u.searchParams.set('sort', e.target.value); location.href = u; };
  document.title = (titles[cat] || 'Everything') + ' — SOUQ';
}

/* ============ product ============ */
function renderProduct() {
  const id = new URLSearchParams(location.search).get('id');
  const p = DATA.products.find(x => x.id === id) || DATA.products[0];
  document.title = p.name + ' — SOUQ';

  const shotFor = c => p.colors.find(x => x.name === c) || p.colors[0];
  const renderGallery = (c, fade) => {
    const s = shotFor(c);
    const gi = s.img || p.img;
    const alt = `${esc(p.name)}${c ? ' in ' + esc(c) : ''}`;
    const g = $('#gallery');
    const shot = g.querySelector('.gallery__shot--main');
    const cur = shot ? shot.querySelector('img') : null;
    if (!fade || !cur) {
      g.innerHTML = `<div class="gallery__shot gallery__shot--main"><img src="${gi}" srcset="${W400(gi)} 400w, ${gi} 900w" sizes="(max-width:1190px) 92vw, 46vw" alt="${alt}" width="900" height="1125"></div>`;
      return;
    }
    if (cur.getAttribute('src') === gi) return;
    const next = document.createElement('img');
    next.className = 'swap'; next.alt = alt; next.width = 900; next.height = 1125;
    next.sizes = '(max-width:1190px) 92vw, 46vw';
    next.setAttribute('srcset', `${W400(gi)} 400w, ${gi} 900w`);
    next.src = gi;
    shot.appendChild(next);
    requestAnimationFrame(() => { next.classList.add('in'); cur.classList.add('out'); });
    setTimeout(() => { cur.remove(); next.classList.remove('swap', 'in'); }, 240);
  };
  renderGallery(p.colors[0].name);
  $('#crumb').innerHTML = `<a href="index.html">Home</a> <span>/</span> <a href="shop.html?c=${p.cat}">${CAT_LABEL[p.cat]}</a> <span>/</span> <span style="color:var(--ink)">${esc(p.name)}</span>`;
  $('#pdpCat').textContent = CAT_LABEL[p.cat];
  $('#pdpTitle').textContent = p.name;
  $('#pdpPrice').textContent = money(p.price);
  $('#pdpDesc').textContent = p.desc;

  const needsSize = p.sizes.length > 1;
  const defSize = p.sizes.length === 1 ? p.sizes[0] : '';
  const ctaLabel = () => {
    const label = (needsSize && !size) ? 'Select a size' : 'Add to bag';
    ['#addBtn', '#stickyAdd'].forEach(sel => { const b = $(sel); if (b) { const sp = b.querySelector('span'); if (sp) sp.textContent = label; } });
  };
  $('#colorLabel').textContent = p.colors[0].name;
  $('#sizeLabel').textContent = defSize || 'Select a size';
  $('#swatches').innerHTML = p.colors.map((c, i) => `<button class="swatch${i === 0 ? ' on' : ''}" style="background:${c.hex}" data-color="${esc(c.name)}" aria-label="${esc(c.name)}" title="${esc(c.name)}"></button>`).join('');
  $('#sizes').innerHTML = p.sizes.map(s => `<button class="size${s === defSize ? ' on' : ''}" data-size="${esc(s)}">${esc(s)}</button>`).join('');

  let color = p.colors[0].name, size = p.sizes.length ? (defSize || (needsSize ? '' : p.sizes[0])) : 'One size', qty = 1;
  ctaLabel();
  $('#swatches').addEventListener('click', e => {
    const b = e.target.closest('[data-color]'); if (!b) return;
    color = b.dataset.color;
    $$('#swatches .swatch').forEach(s => s.classList.toggle('on', s === b));
    $('#colorLabel').textContent = color;
    renderGallery(color, true);
  });
  const gal = $('#gallery');
  if (gal) {
    gal.addEventListener('pointermove', e => {
      const shot = e.target.closest('.gallery__shot--main'); if (!shot) return;
      const r = shot.getBoundingClientRect();
      shot.style.setProperty('--zx', (((e.clientX - r.left) / r.width) * 100).toFixed(2) + '%');
      shot.style.setProperty('--zy', (((e.clientY - r.top) / r.height) * 100).toFixed(2) + '%');
    });
    gal.addEventListener('pointerover', e => { const s = e.target.closest('.gallery__shot--main'); if (s) s.classList.add('is-zoom'); });
    gal.addEventListener('pointerout', e => {
      const s = e.target.closest('.gallery__shot--main'); if (!s) return;
      if (s.contains(e.relatedTarget)) return;
      s.classList.remove('is-zoom');
      s.style.setProperty('--zx', '50%'); s.style.setProperty('--zy', '50%');
    });
  }
  $('#sizes').addEventListener('click', e => {
    const b = e.target.closest('[data-size]'); if (!b) return;
    size = b.dataset.size;
    $$('#sizes .size').forEach(s => s.classList.toggle('on', s === b));
    $('#sizeLabel').textContent = size;
    ctaLabel();
  });

  const qtyEl = $('#pdpQtyVal');
  const qBox = $('#pdpQty');
  if (qBox) qBox.addEventListener('click', e => {
    const b = e.target.closest('[data-pq]'); if (!b) return;
    qty = Math.max(1, Math.min(9, qty + Number(b.dataset.pq)));
    if (qtyEl) qtyEl.textContent = qty;
  });
  const add = () => {
    if (!size) {
      const box = $('#sizes');
      if (box) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); box.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      $('#sizeLabel').textContent = 'Pick a size';
      toast('Pick a size to continue'); return;
    }
    addToCart(p.id, { color, size, qty });
  };
  $('#addBtn').addEventListener('click', add);
  $('#stickyAdd').addEventListener('click', add);
  const detail = {
    apparel: 'Care: cold machine wash, line dry, warm iron inside out. Runs true to size.',
    footwear: 'Fit: true to size, go up a half size with thick socks. Care: wipe clean, air dry away from heat.',
    bags: 'Care: wipe with a damp cloth, store stuffed and upright.',
    fragrance: 'Eau de parfum, 50 ml. Spray on pulse points, not on fabric. Keep out of direct sun.',
    tech: 'Two-year limited warranty. Charge with the supplied cable.',
    living: 'Dishwasher safe on a low cycle. Not for direct heat.'
  }[p.cat] || p.desc;
  const body = $('#detailBody');
  if (body) body.innerHTML = `${esc(p.desc)}<br><br>${esc(detail)}<br><br>Colourways: ${p.colors.map(c => esc(c.name)).join(', ')}.`;
  $('#stickyName').textContent = p.name;
  $('#stickyPrice').textContent = money(p.price);

  const rel = DATA.products.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  $('#related').innerHTML = rel.map((r, i) => cardHTML(r, i)).join('');
}

/* ============ boot ============ */
(async function boot() {
  loadCart();
  const page = document.body.dataset.page || 'home';
  document.body.insertAdjacentHTML('afterbegin', headerHTML(page));
  document.body.insertAdjacentHTML('beforeend', drawerHTML());
  bindShell();
  renderCart();
  if (page !== 'home') document.body.classList.add('ready');
  runLoader();

  try {
    const res = await fetch('data/products.json');
    DATA = await res.json();
  } catch (e) { console.error('catalog failed', e); }

  document.body.insertAdjacentHTML('beforeend', footerHTML());
  bindCupboard();
  buildRings();
  bindStagger();
  if (page === 'home') renderHome();
  if (page === 'shop') renderShop();
  if (page === 'product') renderProduct();

  window.__SOUQ_DATA = DATA;
  initMotion();
  observeReveals();
  document.dispatchEvent(new Event('souq:ready'));
  /* re-measure once images/fonts settle */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layoutRail(); observeReveals(); });
  window.addEventListener('load', () => { layoutRail(); observeReveals(); });
})();
})();
