/* Saoudi Limousines · aperçu de l'application
   VUE · Les outils de la page : trouver un élément, dire un mot dans la bulle,
   faire glisser à la souris ce qui défile au doigt. */
(function (SL) {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

  /* La bulle : un mot bref au bas de l'écran, qui s'efface seul. */
  let minuterie = 0;
  function dire(texte) {
    const b = $('#bulle'); b.textContent = texte; b.classList.add('est-visible');
    clearTimeout(minuterie); minuterie = setTimeout(() => b.classList.remove('est-visible'), 3200);
  }

  /* Faire glisser à la souris ce qui défile au doigt (pour l'ordinateur). */
  function glisser(el) {
    let x0 = 0, s0 = 0, actif = false, bouge = false;
    el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { return; } actif = true; bouge = false; x0 = e.clientX; s0 = el.scrollLeft; });
    window.addEventListener('pointermove', (e) => {
      if (!actif) { return; }
      const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k')) || 1, dx = (e.clientX - x0) / k;
      if (Math.abs(dx) > 4 && !bouge) { bouge = true; el.classList.add('se-tire'); }
      if (bouge) { el.scrollLeft = s0 - dx; }
    });
    window.addEventListener('pointerup', () => {
      if (!actif) { return; } actif = false;
      if (bouge) { setTimeout(() => el.classList.remove('se-tire'), 0); }
    });
    el.addEventListener('click', (e) => { if (bouge) { e.preventDefault(); e.stopPropagation(); bouge = false; } }, true);
    el.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  }

  SL.vue.dom = { $: $, $$: $$, dire: dire, glisser: glisser };
})(window.SL);
