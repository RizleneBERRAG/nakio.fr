/* Saoudi Limousines · aperçu de l'application
   VUE · L'écran « Reçu » : le fil du trajet en souvenir, les lignes du reçu et le prix annoncé. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, F = SL.vue.format, K = SL.modele.catalogue;

  // Le fil du trajet, en souvenir : le même tracé que sur le plan.
  function filSvg(it) {
    const pts = it.trace.pts, L = 300, H = 76, m = 9;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    pts.forEach((p) => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    const e = Math.min((L - 2 * m) / Math.max(x1 - x0, 0.01), (H - 2 * m) / Math.max(y1 - y0, 0.01));
    const ox = (L - (x1 - x0) * e) / 2, oy = (H - (y1 - y0) * e) / 2;
    const P = (p) => [((p.x - x0) * e + ox).toFixed(1), ((p.y - y0) * e + oy).toFixed(1)];
    const a = P(pts[0]), z = P(pts[pts.length - 1]);
    return '<svg class="ticket__fil" viewBox="0 0 ' + L + ' ' + H + '" aria-hidden="true"><path pathLength="1" d="M' + pts.map((p) => P(p).join(' ')).join(' L') + '"/>' +
      '<circle class="d" cx="' + a[0] + '" cy="' + a[1] + '" r="4.2"/><circle class="a" cx="' + z[0] + '" cy="' + z[1] + '" r="3.8"/></svg>';
  }

  // « c » : la dernière course faite ; « it » : son itinéraire (rien pour une mise à disposition).
  function montrer(c, it) {
    const v = K.vehicule(c.vehicule);
    const lignes = [
      it ? ['Trajet', F.kmTexte(it.km) + ' · ' + F.minTexte(it.min)] : ['Horaires', F.heureTexte(c.minutes) + ' à ' + F.heureTexte((c.minutes + c.duree * 60) % 1440)],
      ['Véhicule', v.nom + ' · ' + K.PLAQUE], ['Chauffeur', K.CHAUFFEUR], ['Règlement', K.reglement(c.reglement).nom], ['Référence', c.ref]
    ];
    $('#recu-date').textContent = 'Course du ' + F.dateLongue(c.date).toLowerCase();
    $('#ticket').innerHTML = (it ? filSvg(it) : '') + F.filHtml(c) +
      '<dl class="ticket__lignes">' + lignes.map((l) => '<div><dt>' + l[0] + '</dt><dd>' + l[1] + '</dd></div>').join('') + '</dl>' +
      '<div class="prix prix--ticket"><div class="prix__texte"><p class="prix__nom">Prix fixe</p><p class="prix__note">Celui annoncé à la réservation</p></div>' +
      '<p class="prix__montant">' + c.prix + '<small>€</small></p></div>';
    $('#retour-course').textContent = c.arrivee ? 'Réserver le retour' : 'Réserver à nouveau';
    $('.recu .contenu').scrollTop = 0;
  }

  SL.vue.recu = { montrer: montrer };
})(window.SL);
