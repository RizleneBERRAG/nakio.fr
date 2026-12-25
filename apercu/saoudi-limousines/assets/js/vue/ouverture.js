/* Saoudi Limousines · aperçu de l'application
   VUE · L'écran d'ouverture : la Seine se trace, une lueur la remonte. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$;

  // « tantQue » dit si l'écran d'ouverture est encore à l'image : l'animation s'arrête dès qu'on le quitte.
  function jouer(tantQue) {
    const chemin = $('#intro-seine'), lueur = $('#intro-lueur'), svg = chemin.ownerSVGElement;
    chemin.setAttribute('d', SL.vue.seineSvg(340, 170));
    const L = chemin.getTotalLength(), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t0 = 0;
    // Une lueur remonte le fleuve : la voiture, déjà.
    (function tour(t) {
      if (!tantQue()) { return; }
      requestAnimationFrame(tour);
      if (!t0) { t0 = t; }
      const e = (t - t0) / 1000;
      if (e > 2.4 && !svg.classList.contains('est-trace')) { svg.classList.add('est-trace'); }
      const k = calme ? 0.62 : ((e - 2.4) / 9) % 1, p = chemin.getPointAtLength(L * (1 - Math.max(0, k)));
      lueur.setAttribute('cx', p.x); lueur.setAttribute('cy', p.y);
    })(performance.now());
  }

  SL.vue.ouverture = { jouer: jouer };
})(window.SL);
