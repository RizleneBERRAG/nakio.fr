/* Saoudi Limousines · aperçu de l'application
   VUE · L'accueil : le salut, Paris la nuit, et la prochaine course quand il y en a une. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, F = SL.vue.format;
  const carte = new SL.vue.Carte($('#plan-accueil'));

  // « course » : la course réservée, ou rien.
  function montrer(course) {
    const h = new Date().getHours();
    $('#salut').textContent = h >= 18 || h < 5 ? 'Bonsoir.' : 'Bonjour.';
    const c = course, p = $('#prochaine');
    p.hidden = !c; $('#gages').hidden = !!c;
    if (c) { $('#prochaine-detail').innerHTML = F.dateLongue(c.date) + ' à ' + F.heureTexte(c.minutes); }
    carte.ambiance(() => ({ h: 60, b: $('.accueil__feuille').offsetHeight }));
  }

  SL.vue.accueil = { carte: carte, montrer: montrer, quitter: () => carte.arreter() };
})(window.SL);
