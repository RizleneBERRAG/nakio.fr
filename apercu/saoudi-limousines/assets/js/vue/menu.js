/* Saoudi Limousines · aperçu de l'application
   VUE · Le menu : la prochaine course, ou la dernière, et les raccourcis. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, F = SL.vue.format, Plan = SL.modele.plan;

  // « course » : la course réservée ; « derniere » : la dernière course faite.
  function maj(course, derniere) {
    const c = course, d = derniere, m = $('#menu-course');
    m.innerHTML = c
      ? '<span>Votre prochaine course</span><strong>' + F.dateLongue(c.date) + ' à ' + F.heureTexte(c.minutes) + '</strong><button class="bouton" type="button" id="menu-voir">Voir la réservation</button>'
      : d ? '<span>Votre dernière course</span><strong>' + F.dateLongue(d.date) + ', ' + Plan.lieu(d.depart).nom + '</strong><button class="bouton" type="button" id="menu-recu">Voir le reçu</button>'
        : '<span>Vos courses</span><strong>Aucune course réservée pour l’instant</strong>';
  }
  function ouvrir(course, derniere) { maj(course, derniere); $('.menu__apropos').open = false; }

  SL.vue.menu = { ouvrir: ouvrir };
})(window.SL);
