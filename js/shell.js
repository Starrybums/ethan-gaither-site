/* js/shell.js — runs on every portfolio page (not the samples). Loaded as <script type="module" src="/js/shell.js">.
   Owned by the architect. Page modules (home, form, type morph) load separately and never depend on this file's
   timing; they can import SITE from /js/config.js themselves.

   1. applies js/config.js to [data-site], [data-site-mailto], [data-site-link]
   2. aria-current on the nav (also baked into each page), and the Menu (a <details>): closes on Escape, on an outside
      click, on focus leaving it, and when a link in it is used. It opens and closes without this script too.
   3. reveals: [data-reveal] and [data-reveal-stagger] children, IntersectionObserver, once
   4. copy-email buttons ([data-copy-email] + [data-copy-note])
   5. config-driven blocks: the sample cards ([data-samples-grid]), certifications ([data-certs]),
      the booking button ([data-booking]), the reply promise ([data-promise])
   6. the button family (js/buttons.js): the touch press state only
   6b. the phone Start a project pill (.start-fab): shown after [data-fab-after] has left the screen (or about one screen
      of scroll), hidden while a [data-fab-hide] element or the footer is on screen or a form field has focus
   7. lazy effects: after load, on idle (or a 1.2 s timer where requestIdleCallback is missing) or the first scroll/pointer
      move, imports js/background.js for #bg-canvas and js/scene3d.js
      for each [data-scene3d], unless the visitor asks for reduced motion or save-data. See WORKER-BRIEFS.md, "Effects contract".
   Page transitions are CSS only (@view-transition in styles/motion.css); nothing to do here. */

import SITE from './config.js';
import { initButtons } from './buttons.js';

const root = document.documentElement;
root.classList.add('shell-ready');

const $ = (sel, el) => (el || document).querySelector(sel);
const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
const media = (q) => (window.matchMedia ? window.matchMedia(q) : { matches: false, addEventListener() {} });
const reduceMq = media('(prefers-reduced-motion: reduce)');
const saveData = !!(navigator.connection && navigator.connection.saveData);

/* 1. Config ------------------------------------------------------------------------- */
function applyConfig() {
  $$('[data-site]').forEach((el) => {
    const v = SITE[el.getAttribute('data-site')];
    if (typeof v === 'string' && v) el.textContent = v;
  });
  $$('[data-site-mailto]').forEach((a) => { if (SITE.email) a.setAttribute('href', 'mailto:' + SITE.email); });
  // Phone links exist in the HTML but stay hidden until SITE.phone is set.
  const digits = (SITE.phone || '').replace(/[^\d+]/g, '');
  if (digits) {
    $$('[data-site-tel]').forEach((a) => { a.setAttribute('href', 'tel:' + digits); a.hidden = false; });
    if (SITE.texts !== false) $$('[data-site-sms]').forEach((a) => { a.setAttribute('href', 'sms:' + digits); a.hidden = false; });
  }
  $$('[data-site-link]').forEach((a) => {
    const u = SITE.links && SITE.links[a.getAttribute('data-site-link')];
    if (u) a.setAttribute('href', u);
  });
}

/* 2. Nav ------------------------------------------------------------------------------ */
const clean = (p) => (p.replace(/index\.html$/, '').replace(/\/?$/, '/'));
function navCurrent() {
  const here = clean(location.pathname);
  $$('.site-nav a').forEach((a) => {
    const target = clean(new URL(a.getAttribute('href'), location.href).pathname);
    const match = target === '/' ? here === '/' : here.startsWith(target);
    if (match) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}
function menu() {
  const m = $('.site-menu');
  if (!m) return;
  const btn = $('summary', m);
  const close = (back) => { if (m.open) { m.open = false; if (back && btn) btn.focus(); } };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.open) close(true); });
  document.addEventListener('click', (e) => { if (m.open && !m.contains(e.target)) close(false); });
  m.addEventListener('focusout', (e) => { if (m.open && e.relatedTarget && !m.contains(e.relatedTarget)) close(false); });
  m.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a')) close(false); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) close(false); });
}

/* 3. Reveals -------------------------------------------------------------------------- */
function reveals() {
  $$('[data-reveal-stagger]').forEach((parent) => {
    Array.from(parent.children).forEach((child, i) => { if (!child.style.getPropertyValue('--i')) child.style.setProperty('--i', String(i)); });
  });
  const els = $$('[data-reveal], [data-reveal-stagger]');
  const show = (el) => el.classList.add('is-in');
  if (reduceMq.matches || !root.classList.contains('motion-ok') || !('IntersectionObserver' in window)) { els.forEach(show); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((el) => io.observe(el));
  window.addEventListener('beforeprint', () => els.forEach(show));
}

/* 4. Copy email ------------------------------------------------------------------------- */
function copyEmail() {
  $$('[data-copy-email]').forEach((btn) => {
    const scope = btn.closest('[data-copy-scope]') || btn.parentElement;
    const note = $('[data-copy-note]', scope);
    const addr = $('[data-site-mailto]', scope);
    btn.hidden = false;
    const say = (t) => { if (note) { note.textContent = ''; requestAnimationFrame(() => { note.textContent = t; }); } };
    const select = () => {
      if (!addr || !window.getSelection) return;
      const r = document.createRange(); r.selectNodeContents(addr);
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    };
    btn.addEventListener('click', () => {
      const email = SITE.email || (addr && addr.textContent.trim()) || '';
      const fail = () => { select(); say('Could not copy. The address is selected, so copy it by hand.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(email).then(() => say('Copied.'), fail);
      else fail();
    });
  });
}

/* 5. Config-driven blocks ------------------------------------------------------------------ */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function sampleCard(s) {
  return '<li class="sample-card" style="--card-accent:' + esc(s.accent) + '">' +
    '<a class="sample-card__link" href="/samples/' + esc(s.slug) + '/">' +
    (s.thumb
      ? '<img class="sample-card__thumb" src="' + esc(s.thumb) + '" width="1200" height="750" loading="lazy" decoding="async" alt="' + esc(s.thumbAlt) + '">'
      : '<span class="sample-card__swatch" aria-hidden="true"></span>') +
    '<span class="label">Sample site · fictional business</span>' +
    '<span class="sample-card__name">' + esc(s.name) + '</span>' +
    '<span class="sample-card__kind">' + esc(s.kind) + '</span>' +
    '<span class="sample-card__blurb">' + esc(s.blurb) + '</span>' +
    '</a></li>';
}
function samples() {
  const list = (SITE.samples || []).filter((s) => s.ready);
  $$('[data-samples-grid]').forEach((grid) => {
    const limit = parseInt(grid.getAttribute('data-limit'), 10) || list.length;
    if (!list.length) return;
    grid.innerHTML = list.slice(0, limit).map(sampleCard).join('');
    grid.setAttribute('data-rendered', '');
  });
}
function certifications() {
  const certs = SITE.certifications || [];
  $$('[data-certs]').forEach((block) => {
    if (!certs.length) { block.remove(); return; }
    const ul = $('[data-certs-list]', block);
    if (ul) ul.innerHTML = certs.map((c) => {
      const name = c.url ? '<a href="' + esc(c.url) + '">' + esc(c.name) + '</a>' : esc(c.name);
      return '<li><span class="cert-name">' + name + '</span>' +
        (c.issuer || c.year ? ' <span class="cert-meta">' + esc([c.issuer, c.year].filter(Boolean).join(', ')) + '</span>' : '') + '</li>';
    }).join('');
    block.hidden = false;
  });
}
function booking() {
  $$('[data-booking]').forEach((el) => {
    if (!SITE.bookingUrl) { el.hidden = true; return; }
    const a = el.matches('a') ? el : $('a', el);
    if (a) a.setAttribute('href', SITE.bookingUrl);
    el.hidden = false;
  });
}
function promise() {
  $$('[data-promise]').forEach((el) => {
    if (SITE.promiseReply && SITE.promiseReplyText) { el.textContent = SITE.promiseReplyText; el.hidden = false; }
    else el.hidden = true;
  });
}

/* 6b. The phone Start a project pill ------------------------------------------------------ */
function fab() {
  const el = $('.start-fab');
  if (!el) return;
  const after = $('[data-fab-after]');
  const hide = $$('[data-fab-hide], .site-footer');
  const blocked = new Set();
  let past = false, typing = false, queued = false, scrolling = false, lastY = window.scrollY, idleT = 0;
  const paint = () => { queued = false; el.classList.toggle('is-on', past && !typing && !scrolling && blocked.size === 0); };
  const update = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  if ('IntersectionObserver' in window) {
    if (after) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => { past = !en.isIntersecting && en.boundingClientRect.bottom <= 0; });
        update();
      }).observe(after);
    }
    // 80 px of margin below the screen, so the pill leaves just before the closing block arrives.
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) blocked.add(en.target); else blocked.delete(en.target); });
      update();
    }, { rootMargin: '0px 0px 80px 0px' });
    hide.forEach((n) => io.observe(n));
  }
  if (!after) {
    const onScroll = () => { past = window.scrollY > window.innerHeight * 0.9; update(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  // Hide the pill while the page scrolls down so it never sits over text or links; show it on a pause or on scroll up.
  window.addEventListener('scroll', () => {
    const y = window.scrollY, down = y > lastY + 2;
    if (y < lastY - 2) { scrolling = false; lastY = y; clearTimeout(idleT); update(); return; }
    if (down) {
      lastY = y; scrolling = true; update();
      clearTimeout(idleT); idleT = setTimeout(() => { scrolling = false; update(); }, 350);
    }
  }, { passive: true });
  // On iPhone a fixed pill jumps around when the keyboard opens: hide it while a field has focus.
  const field = (t) => t && t.matches && t.matches('input, textarea, select');
  document.addEventListener('focusin', (e) => { typing = field(e.target); update(); });
  document.addEventListener('focusout', () => { typing = false; update(); });
}

/* 7. Lazy effects ------------------------------------------------------------------------- */
function readTokens() {
  const cs = getComputedStyle(root);
  const v = (n) => cs.getPropertyValue(n).trim();
  return {
    ink: v('--fx-ink'), paper: v('--fx-paper'), accent: v('--fx-accent'), warm: v('--fx-warm'),
    alpha: parseFloat(v('--fx-alpha')) || 0.1,
    dark: media('(prefers-color-scheme: dark)').matches ? root.getAttribute('data-theme') !== 'light' : root.getAttribute('data-theme') === 'dark'
  };
}
const effects = [];
function lazyEffects() {
  if (reduceMq.matches || saveData) return;
  const canvas = document.getElementById('bg-canvas');
  const scenes = $$('[data-scene3d]');
  if (!canvas && !scenes.length) return;
  // requestIdleCallback does not exist on iOS Safari: fall back to a timer, and start early on the first scroll or
  // pointer move (whichever comes first). saveData is Chromium-only, so it is a bonus guard, not the main one.
  const idle = window.requestIdleCallback ? (cb) => window.requestIdleCallback(cb, { timeout: 2500 }) : (cb) => setTimeout(cb, 1200);
  let started = false;
  const run = async () => {
    if (started) return;
    started = true;
    ['scroll', 'pointermove'].forEach((t) => window.removeEventListener(t, early));
    const opts = () => ({ tokens: readTokens(), reducedMotion: false, intensity: (canvas && canvas.dataset.intensity) || 'low' });
    if (canvas) {
      try {
        const m = await import('./background.js');
        const ctl = m.init(canvas, opts());
        if (ctl) effects.push(ctl);
      } catch (e) { /* the static gradient stays */ }
    }
    if (scenes.length) {
      try {
        const m = await import('./scene3d.js');
        scenes.forEach((el) => { const ctl = m.init(el, opts()); if (ctl) effects.push(ctl); });
      } catch (e) { /* the static composition stays */ }
    }
  };
  const early = () => run();
  // The idle wait starts only once the first contentful paint is in: on a fast load, "load" can fire before the first
  // paint, and modules fetched then sit on the critical path of the first paint and of LCP. A 3 s timer covers
  // browsers without paint timing.
  const afterPaint = (cb) => {
    let done = false;
    const go = () => { if (!done) { done = true; cb(); } };
    try {
      if (performance.getEntriesByName('first-contentful-paint').length) return go();
      const po = new PerformanceObserver((list) => { if (list.getEntriesByName('first-contentful-paint').length) { po.disconnect(); go(); } });
      po.observe({ type: 'paint', buffered: true });
      setTimeout(() => { po.disconnect(); go(); }, 3000);
    } catch (e) { go(); }
  };
  const start = () => {
    afterPaint(() => idle(run));
    window.addEventListener('scroll', early, { passive: true, once: true });
    window.addEventListener('pointermove', early, { passive: true, once: true });
  };
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });

  // If the visitor turns on reduced motion mid-visit, stop everything; colour-scheme changes re-read the tokens.
  reduceMq.addEventListener && reduceMq.addEventListener('change', (e) => { if (e.matches) effects.splice(0).forEach((c) => c.destroy && c.destroy()); });
  const scheme = media('(prefers-color-scheme: dark)');
  scheme.addEventListener && scheme.addEventListener('change', () => { const t = readTokens(); effects.forEach((c) => c.update && c.update({ tokens: t })); });
}

applyConfig();
navCurrent();
menu();
samples();
certifications();
booking();
promise();
reveals();
copyEmail();
initButtons(document);
fab();
lazyEffects();
