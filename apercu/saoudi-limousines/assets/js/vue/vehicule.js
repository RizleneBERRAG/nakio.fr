/* Saoudi Limousines · aperçu de l'application
   VUE · L'écran « Véhicule » : la vitrine (la silhouette du véhicule choisi) et la gamme avec ses prix. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, $$ = SL.vue.dom.$$, F = SL.vue.format, INS = SL.outils.INS;
  const VEHICULES = SL.modele.catalogue.VEHICULES, vehicule = SL.modele.catalogue.vehicule;

  /* Une fois pour toutes : les trois silhouettes et les trois lignes de la gamme. */
  function construire() {
    $('#vitrine').innerHTML = VEHICULES.map((v) => '<div data-v="' + v.id + '">' + SL.vue.silhouettes.svg(v.id) + '</div>').join('');
    $('#gamme').innerHTML = VEHICULES.map((v) =>
      '<button class="gamme__ligne" type="button" role="radio" data-v="' + v.id + '" aria-checked="false">' +
      '<span class="gamme__puce"></span>' +
      '<span class="gamme__texte"><strong>' + v.nom + '</strong><span>' + v.pax + INS + 'passagers · ' + v.bag + INS + 'bagages</span></span>' +
      '<span class="gamme__prix"><strong></strong><span></span></span></button>').join('');
  }

  // « prix » donne le prix d'un véhicule pour la course en préparation (null : sur devis).
  function maj(etat, prix) {
    const v = vehicule(etat.vehicule);
    $$('#gamme .gamme__ligne').forEach((b) => {
      const w = vehicule(b.dataset.v);
      b.setAttribute('aria-checked', b.dataset.v === etat.vehicule);
      const p = prix(w);
      $('.gamme__prix strong', b).textContent = p === null ? 'Sur devis' : F.euros(p);
      $('.gamme__prix span', b).textContent = p === null ? 'longue distance' : etat.service === 'disposition' ? F.euros(w.heure) + ' l’heure' : 'prix fixe';
    });
    $$('#vitrine > div').forEach((d) => {
      const on = d.dataset.v === etat.vehicule;
      if (!on && d.classList.contains('on')) { d.classList.add('sort'); setTimeout(() => d.classList.remove('sort'), 700); }
      d.classList.toggle('on', on);
    });
    $('#vitrine-nom').textContent = v.nom; $('#vitrine-type').textContent = v.type;
  }

  SL.vue.vehicule = { construire: construire, maj: maj };
})(window.SL);
