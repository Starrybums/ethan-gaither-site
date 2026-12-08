/* js/buttons.js — the one thing the button family needs from JavaScript: a visible press state on touch.
   import { initButtons } from '/js/buttons.js';  initButtons(rootElement?)  (shell.js calls it once for document;
   call it again with a container if you add buttons later; already-wired buttons are skipped).
   No dependencies. No pointer-following effects: the v3 glass, 3D tilt, magnetic, ink and border-draw techniques are gone.
   Old data-fx="..." attributes are ignored. Every effect in styles/buttons.css is plain CSS. */

export function initButtons(root = document) {
  root.querySelectorAll('.btn').forEach((btn) => {
    if (btn.dataset.fxReady) return;
    btn.dataset.fxReady = '1';
    const on = () => btn.classList.add('is-pressed');
    const off = () => btn.classList.remove('is-pressed');
    btn.addEventListener('pointerdown', on);
    ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach((t) => btn.addEventListener(t, off));
    btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') on(); });
    btn.addEventListener('keyup', off);
  });
}

export default initButtons;
