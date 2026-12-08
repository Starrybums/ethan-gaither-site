/* js/home.js (v4 home page). No dependencies. 1 hero: the word and the phone sample change together, once round. 2 build: scroll sets
   has-0..has-4 once the stage is stuck. 3 wash: --wash follows the section and card in view. 4 how: draws the line (--p). Reduced motion: nothing runs. */
const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const motion = root.classList.contains('motion-ok');
const wide = matchMedia('(min-width: 900px)');
const setWash = (c) => { if (c) root.style.setProperty('--wash', c); };

/* [word, slug, name, wash, host, fine print]. Ends on "businesses." and the Switchback phone: what the page shows without motion. */
const S = [
  ['coffee shops.', 'hollow-oak', 'Hollow Oak Coffee', '#1D3A2C', 'hollow-oak.example', 'sample site, not a real business'],
  ['plumbers.', 'summit-plumbing', 'Switchback Plumbing', '#12305A', 'switchback-plumbing.example', 'sample site, not a real business'],
  ['tint shops.', 'lumen-tint', 'Lumen Tint Studio', '#F2B04B', 'lumen-tint.example', 'screens from a build, not a real business'],
  ['restaurants.', 'casa-ortega', 'Casa Ortega', '#B3261E', 'casa-ortega.example', 'sample site, not a real business'],
  ['gyms.', 'tempo-fitness', 'Tempo Fitness', '#FF3D7F', 'tempo-fitness.example', 'sample site, not a real business'],
  ['shops.', 'north-fork-apparel', 'North Fork Apparel', '#9C3D1A', 'north-fork-apparel.example', 'sample site, not a real business'],
  ['businesses.', 'summit-plumbing', 'Switchback Plumbing', '#12305A', 'switchback-plumbing.example', 'sample site, not a real business'],
];
const LAST = S.length - 1;
let washBy = 'hero';

/* 1. hero. One turn through the list, then it stops (WCAG 2.2.2). */
function hero() {
  const sec = $('.hero'), rot = $('[data-rot]'), screen = $('[data-hero-screen]'), link = $('[data-hero-link]'), url = $('[data-hero-url]'), fine = $('[data-hero-fine]');
  if (!sec || !rot || !screen || !motion) return;
  $$('.st-only', sec).forEach((e) => e.parentNode.removeChild(e));
  const gone = (e) => { if (e && e.parentNode) e.parentNode.removeChild(e); };
  const cache = {};
  /* A failed image resolves to null and that sample is skipped. */
  const load = (kind, n) => {
    const k = kind + S[n][1];
    if (cache[k]) return cache[k];
    const im = new Image();
    im.decoding = 'async';
    const done = new Promise((res) => { im.onload = () => res(im.naturalWidth ? im : null); im.onerror = () => res(null); });
    im.src = `/assets/img/home/${kind}-${S[n][1]}.webp`;
    return (cache[k] = done.then(async (r) => { if (r && r.decode) { try { await r.decode(); } catch (e) { /* loaded: show it */ } } return r; }));
  };
  const browserView = $('.hbrowser__view');
  let i = 0, visible = true, timer = 0, busy = false, settled = false;
  const show = async (n) => {
    busy = true;
    const [phone, desk] = await Promise.all([load('phone', n), wide.matches ? load('desktop', n) : null]);
    if (!phone || (wide.matches && !desk)) { i = n; busy = false; return false; }
    if (!visible || document.hidden) { busy = false; return false; }
    i = n;
    const [word, slug, name, color, host, note] = S[n];
    const w = document.createElement('span');
    w.className = 'rot__w is-pre'; w.dataset.js = ''; w.textContent = word;
    const old = $('.rot__w:not(.is-pre):not(.is-out)', rot);
    rot.appendChild(w);
    const aphone = phone.cloneNode(), adesk = desk && browserView ? desk.cloneNode() : null;
    aphone.className = 'is-new'; aphone.width = 560; aphone.height = 1212; aphone.alt = `The ${name} sample site on a phone.`;
    const oldP = screen.querySelector('img:not(.is-new)');
    screen.appendChild(aphone);
    let oldD = null;
    if (adesk) { adesk.className = 'is-new'; adesk.width = 1100; adesk.height = 688; adesk.alt = ''; oldD = browserView.querySelector('img:not(.is-new)'); browserView.appendChild(adesk); }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      /* t = 0: the next screen slides up over the old one (no cross-fade); the old word leaves. */
      aphone.classList.remove('is-new'); if (adesk) adesk.classList.remove('is-new');
      if (old) old.classList.add('is-out');
      /* t = 220 ms, old word gone: the new word comes in and the name under the phone changes. */
      setTimeout(() => {
        w.classList.remove('is-pre');
        if (link) { link.textContent = name; link.href = `/samples/${slug}/`; }
        if (fine) fine.textContent = '· ' + note;
        if (url) url.textContent = host;
        sec.dataset.wash = color;
        if (washBy === 'hero') setWash(color);
      }, 220);
      [old, oldP, oldD].forEach((o) => setTimeout(() => gone(o), 760));
    }));
    busy = false;
    if (n < LAST) { load('phone', n + 1); if (wide.matches) load('desktop', n + 1); }
    return true;
  };
  const tick = () => {
    clearTimeout(timer);
    if (settled) return;
    timer = setTimeout(async () => {
      if (!busy && visible && !document.hidden) { await show(i + 1); if (i >= LAST) { settled = true; return; } }
      tick();
    }, 2800);
  };
  setWash(S[0][3]);
  const warm = () => setTimeout(() => { load('phone', 1); if (wide.matches) load('desktop', 1); }, 900);
  if (document.readyState === 'complete') warm(); else addEventListener('load', warm);
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { threshold: 0.05 }).observe(sec);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  tick();
}

/* 2 + 4. scroll */
function scroll() {
  const b = $('[data-build]'), how = $('[data-how]');
  const track = b && $('.build__track', b), stage = b && $('.build__stage', b);
  const caps = b ? $$('.cap', b) : [], dots = b ? $$('.rail li', b) : [];
  let cur = -2, queued = 0, fetched = false;
  const frame = () => {
    queued = 0;
    const vh = window.innerHeight;
    if (b && motion) {
      const r = track.getBoundingClientRect();
      /* Nothing builds until the stage is stuck, so the wireframe is seen first and built on screen. */
      const top = parseFloat(getComputedStyle(stage).top) || 0;
      const pin = r.height - stage.offsetHeight;
      const p = pin > 0 ? Math.min(1, Math.max(0, (top - r.top) / pin)) : 0;
      const stuck = r.top <= top + 1;
      const s = stuck ? Math.min(4, Math.floor(p * 5)) : -1;
      if (s !== cur) {
        cur = s;
        for (let k = 0; k < 5; k++) b.classList.toggle('has-' + k, s >= k);
        if (s >= 1 && !fetched) { fetched = true; const im = $('img[data-src]', b); if (im) im.src = im.dataset.src; }
        b.dataset.step = Math.max(s, 0);
        caps.forEach((c, k) => c.classList.toggle('is-on', k === Math.max(s, 0)));
        dots.forEach((d, k) => d.classList.toggle('is-on', k <= Math.max(s, 0)));
        dots.forEach((d, k) => d.classList.toggle('is-cur', k === Math.max(s, 0)));
      }
    }
    if (how && motion) {
      const r = how.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * 0.62 - r.top) / r.height));
      how.style.setProperty('--p', p.toFixed(3));
      Array.from(how.children).forEach((li, k) => li.classList.toggle('is-on', k === 0 || li.getBoundingClientRect().top < vh * 0.62));
    }
  };
  const ask = () => { if (!queued) queued = requestAnimationFrame(frame); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  addEventListener('load', ask);
  frame();
}

/* 3. wash */
function wash() {
  if (!motion || !window.IntersectionObserver) return;
  const hero = $('.hero');
  let obs = [], cardWash = null, inSamples = false;
  const band = (cb, rm, rootEl) => { const o = new IntersectionObserver(cb, { root: rootEl || null, rootMargin: rm, threshold: 0 }); obs.push(o); return o; };
  const setup = () => {
    obs.forEach((o) => o.disconnect()); obs = [];
    const secs = $$('.hero, .samples, .how, .offer, .who, .faq');
    const sections = band((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      if (el.classList.contains('samples')) { inSamples = true; washBy = 'cards'; setWash(cardWash || '#1E4FD6'); return; }
      inSamples = false; washBy = el === hero ? 'hero' : 'page';
      setWash(el.dataset.wash || '#1E4FD6');
    }), '-45% 0px -45% 0px');
    secs.forEach((s) => sections.observe(s));
    const list = $('.cards__list');
    const cards = $$('.card');
    const pick = (e) => { if (e.isIntersecting) { cardWash = e.target.dataset.wash; if (inSamples) setWash(cardWash); } };
    if (wide.matches) { const o = band((es) => es.forEach(pick), '-45% 0px -45% 0px'); cards.forEach((c) => o.observe(c)); }
    else if (list) { const o = band((es) => es.forEach(pick), '0px -40% 0px -40%', list); cards.forEach((c) => o.observe(c)); }
  };
  /* Pointer and keyboard on a card, bound once; they act on a wide screen only. */
  $$('.card').forEach((c) => {
    const on = () => { if (wide.matches) { cardWash = c.dataset.wash; if (inSamples) setWash(cardWash); } };
    c.addEventListener('pointerenter', on); c.addEventListener('focusin', on);
  });
  setup();
  if (wide.addEventListener) wide.addEventListener('change', setup); else if (wide.addListener) wide.addListener(setup);
}

hero();
scroll();
wash();
root.classList.add('home-live');
