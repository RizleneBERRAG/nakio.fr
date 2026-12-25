/* Saoudi Limousines · aperçu de l'application
   VUE · L'écran « Confirmation » : le carton de la course réservée, et la question posée avant d'annuler. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, F = SL.vue.format, INS = SL.outils.INS, echapper = SL.outils.echapper;
  const K = SL.modele.catalogue, R = SL.modele.reservation;

  function montrer(c) {
    const v = K.vehicule(c.vehicule), notes = R.optionsDe(c).map((o) => o.nom).concat(K.reglement(c.reglement).court);
    $('#carton').innerHTML =
      '<p class="carton__date">' + F.dateLongue(c.date) + '</p>' +
      '<p class="carton__heure">' + F.heureHtml(c.minutes) + '</p>' + F.filHtml(c) +
      '<p class="carton__notes">' + notes.join(' · ') + '</p>' +
      (c.message ? '<p class="carton__mot">«' + INS + echapper(c.message) + INS + '»</p>' : '') +
      '<div class="carton__bas"><div><span>Véhicule</span><strong>' + v.nom + '</strong></div>' +
      '<div><span>Prix fixe</span><strong>' + F.euros(c.prix) + '</strong></div>' +
      '<div><span>Référence</span><strong>' + c.ref + '</strong></div></div>';
    $('.confirmation .contenu').scrollTop = 0;
  }
  function annulation(c) {
    $('#annulation-texte').textContent = 'Votre course du ' + F.dateLongue(c.date).toLowerCase() + ' à ' + F.heureTexte(c.minutes) + ' sera annulée.';
  }

  SL.vue.confirmation = { montrer: montrer, annulation: annulation };
})(window.SL);
