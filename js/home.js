/* js/home.js (v4 home page). No dependencies. 1 hero: the last word and the sample in the phone change together.
   2 build: scroll (read in requestAnimationFrame) sets has-0..has-4, the caption and the rail. 3 wash: --wash on <html> follows the section
   and the sample card in view. 4 how: draws the line (--p). Only transform and opacity animate (home.css). Reduced motion: nothing runs. */
const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const motion = root.classList.contains('motion-ok');
const wide = matchMedia('(min-width: 900px)');
const setWash = (c) => { if (c) root.style.setProperty('--wash', c); };

/* [word, slug, name, wash colour, kind] */
const S = [
  ['coffee shops.', 'hollow-oak', 'Hollow Oak Coffee', '#1D3A2C', 'hollow-oak.example'],
  ['plumbers.', 'summit-plumbing', 'Switchback Plumbing', '#12305A', 'switchback-plumbing.example'],
  ['restaurants.', 'casa-ortega', 'Casa Ortega', '#B3261E', 'casa-ortega.example'],
  ['gyms.', 'tempo-fitness', 'Tempo Fitness', '#FF3D7F', 'tempo-fitness.example'],
  ['shops.', 'north-fork-apparel', 'North Fork Apparel', '#9C3D1A', 'north-fork-apparel.example'],
  ['tint shops.', 'lumen-tint', 'Lumen Tint Studio', '#F2B04B', 'lumen-tint.example'],
];
let washBy = 'hero';

/* 1. hero */
function hero() {
  const sec = $('.hero'), rot = $('[data-rot]'), screen = $('[data-hero-screen]'), link = $('[data-hero-link]'), url = $('[data-hero-url]');
  if (!sec || !rot || !screen) return;
  const cache = {};
  const load = (kind, i) => {
    const k = kind + i;
    if (cache[k]) return cache[k];
    const im = new Image();
    im.decoding = 'async';
    im.src = `/assets/img/home/${kind}-${S[i][1]}.webp`;
    return (cache[k] = (im.decode ? im.decode() : Promise.resolve()).then(() => im, () => im));
  };
  const browserView = $('.hbrowser__view');
  let i = 0, visible = true, timer = 0, busy = false;
  const show = async (n) => {
    busy = true;
    const [phone, desk] = await Promise.all([load('phone', n), wide.matches ? load('desktop', n) : null]);
    if (!visible || document.hidden) { busy = false; return; }
    i = n;
    const [word, slug, name, color, host] = S[n];
    const w = document.createElement('span');
    w.className = 'rot__w is-pre'; w.dataset.js = ''; w.textContent = word;
    const old = $('.rot__w:not(.is-pre)', rot);
    rot.appendChild(w);
    const aphone = phone.cloneNode(), adesk = desk && browserView ? desk.cloneNode() : null;
    aphone.className = 'is-new'; aphone.width = 560; aphone.height = 1212; aphone.alt = `The ${name} sample site on a phone.`;
    const oldP = screen.querySelector('img:not(.is-new):not(.is-old)');
    screen.appendChild(aphone);
    let oldD = null;
    if (adesk) { adesk.className = 'is-new'; adesk.width = 1100; adesk.height = 688; adesk.alt = ''; oldD = browserView.querySelector('img:not(.is-new):not(.is-old)'); browserView.appendChild(adesk); }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      w.classList.remove('is-pre'); aphone.classList.remove('is-new'); if (adesk) adesk.classList.remove('is-new');
      if (old) old.classList.add('is-out');
      [old, oldP, oldD].forEach((o) => { if (o) setTimeout(() => o.remove(), 700); });
      link.textContent = name; link.href = `/samples/${slug}/`; if (url) url.textContent = host;
      sec.dataset.wash = color;
      if (washBy === 'hero') setWash(color);
    }));
    busy = false;
    load('phone', (n + 1) % S.length); if (wide.matches) load('desktop', (n + 1) % S.length);
  };
  const tick = () => { clearTimeout(timer); timer = setTimeout(async () => { if (!busy && visible && !document.hidden) await show((i + 1) % S.length); tick(); }, 2800); };
  if (!motion) return;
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
  let live = false, cur = -2, queued = 0, fetched = false;
  const frame = () => {
    queued = 0;
    const vh = window.innerHeight;
    if (b && motion) {
      const r = track.getBoundingClientRect();
      const pin = r.height - stage.offsetHeight;
      const p = pin > 0 ? Math.min(1, Math.max(0, -r.top / pin)) : 0;
      if (!live && r.top < vh * 0.55) live = true;
      const s = live ? Math.min(4, Math.floor(p * 5)) : -1;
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
    if (wide.matches) {
      const o = band((es) => es.forEach(pick), '-45% 0px -45% 0px'); cards.forEach((c) => o.observe(c));
      const on = (c) => () => { cardWash = c.dataset.wash; if (inSamples) setWash(cardWash); };
      cards.forEach((c) => { c.addEventListener('pointerenter', on(c)); c.addEventListener('focusin', on(c)); });
    }
    else if (list) { const o = band((es) => es.forEach(pick), '0px -40% 0px -40%', list); cards.forEach((c) => o.observe(c)); }
  };
  setup();
  wide.addEventListener('change', setup);
}

hero();
scroll();
wash();
root.classList.add('home-live');
