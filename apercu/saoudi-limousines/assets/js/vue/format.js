/* Saoudi Limousines · aperçu de l'application
   VUE · L'écriture à la française : les dates, les heures, les prix, les distances,
   et deux morceaux de HTML que plusieurs écrans partagent (une adresse, le fil d'une course). */
(function (SL) {
  'use strict';

  const INS = SL.outils.INS, deux = SL.outils.deux, capitale = SL.outils.capitale, Plan = SL.modele.plan;

  const fmtLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtSemaine = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });
  const fmtJour = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });

  const dateLongue = (d) => capitale(fmtLong.format(d).replace(/ 1 /, ' 1er '));
  const jourCourt = (d) => fmtSemaine.format(d);
  // Le nom du jour, n jours après une date.
  const jourApres = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return fmtJour.format(d); };
  const heureTexte = (min) => Math.floor(min / 60) + INS + 'h' + INS + deux(min % 60);
  const heureHtml = (min) => '<span>' + Math.floor(min / 60) + '</span><i>h</i><span>' + deux(min % 60) + '</span>';
  const euros = (n) => n + INS + '€';
  const dureeTexte = (h) => (h >= 10 ? 'La journée (10' + INS + 'h)' : h + INS + 'heures');
  const kmTexte = (km) => (km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)) + INS + 'km';
  const minTexte = (m) => {
    const a = m < 20 ? Math.max(5, Math.round(m)) : Math.round(m / 5) * 5;
    return 'env.' + INS + (a < 90 ? a + INS + 'min' : Math.floor(a / 60) + INS + 'h' + (a % 60 ? INS + deux(a % 60) : ''));
  };

  const lieuHtml = (id) => { const l = Plan.lieu(id); return l ? l.nom + ' <small>' + l.sous + '</small>' : ''; };
  // Le fil d'une course : son départ, puis sa destination (ou sa durée, pour une mise à disposition).
  function filHtml(c) {
    const d = Plan.lieu(c.depart), a = c.arrivee ? Plan.lieu(c.arrivee) : null;
    return '<div class="fil"><p>' + d.nom + '<small>' + d.sous + '</small></p>' +
      (a ? '<p>' + a.nom + '<small>' + a.sous + '</small></p>' : '<p>' + dureeTexte(c.duree) + '<small>Mise à disposition</small></p>') + '</div>';
  }

  SL.vue.format = {
    dateLongue: dateLongue, jourCourt: jourCourt, jourApres: jourApres, heureTexte: heureTexte, heureHtml: heureHtml,
    euros: euros, dureeTexte: dureeTexte, kmTexte: kmTexte, minTexte: minTexte, lieuHtml: lieuHtml, filHtml: filHtml
  };
})(window.SL);
