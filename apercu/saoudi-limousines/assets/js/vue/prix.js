/* Saoudi Limousines · aperçu de l'application
   VUE · L'écran « Récapitulatif et prix » : le trajet sur le plan, le récapitulatif, le prix
   (ou « Sur devis »), et les deux feuilles de réglage : les préférences et le règlement. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, $$ = SL.vue.dom.$$, F = SL.vue.format;
  const INS = SL.outils.INS, echapper = SL.outils.echapper;
  const K = SL.modele.catalogue, R = SL.modele.reservation, Plan = SL.modele.plan;
  const carte = new SL.vue.Carte($('#plan-prix'));

  function lignesRecap(c) {
    const v = K.vehicule(c.vehicule), depart = Plan.lieu(c.depart), arrivee = c.arrivee ? Plan.lieu(c.arrivee) : null, l = [];
    l.push(['Prise en charge', depart.nom + '<small>' + depart.sous + '</small>']);
    if (arrivee) { l.push(['Destination', arrivee.nom + '<small>' + arrivee.sous + '</small>']); }
    else { l.push(['Durée', F.dureeTexte(c.duree) + '<small>Votre chauffeur reste à votre disposition</small>']); }
    l.push(['Date', F.dateLongue(c.date) + '<small>à ' + F.heureTexte(c.minutes) + '</small>']);
    l.push(['Véhicule', v.nom + '<small>' + v.type + ' · ' + v.pax + INS + 'passagers</small>']);
    if (c.vol) { l.push(['Vol', c.vol]); }
    return l;
  }

  /* Une fois pour toutes : les préférences et les modes de règlement. */
  function construire() {
    $('#options').innerHTML = K.OPTIONS.map((o) =>
      '<label class="option" data-option="' + o.id + '"><span class="option__texte"><strong>' + o.nom + '</strong><span>' + o.detail + '</span></span>' +
      '<input type="checkbox" data-option="' + o.id + '"><span class="interrupteur" aria-hidden="true"></span></label>').join('');
    $('#reglements').innerHTML = K.REGLEMENTS.map((x) =>
      '<button class="gamme__ligne" type="button" role="radio" data-reglement="' + x.id + '" aria-checked="false"><span class="gamme__puce"></span>' +
      '<span class="gamme__texte"><strong>' + x.nom + '</strong><span>' + x.detail + '</span></span></button>').join('');
  }

  // Les deux lignes qu'on peut encore régler avant de confirmer : les préférences et le règlement.
  function majReglages(etat) {
    const actives = R.optionsDe(etat), mot = etat.message.trim(), x = K.reglement(etat.reglement);
    $('#preferences-resume').innerHTML =
      (actives.length ? actives.map((o) => o.nom).join(' · ') : mot ? 'Un mot pour votre chauffeur' : 'Aucune pour l’instant') +
      '<small>' + (mot ? '«' + INS + echapper(mot) + INS + '»' : actives.length ? '' : 'Calme, siège enfant, mot pour le chauffeur…') + '</small>';
    $('#reglement-resume').innerHTML = x.nom + '<small>' + x.detail + '</small>';
    $$('#reglements .gamme__ligne').forEach((b) => b.setAttribute('aria-checked', b.dataset.reglement === etat.reglement));
  }
  // La feuille des préférences reprend les choix en cours ; la pancarte ne se propose qu'à une gare ou un aéroport.
  function ouvrirPreferences(etat) {
    $$('#options input').forEach((i) => { i.checked = !!etat.options[i.dataset.option]; });
    $('#options .option[data-option="pancarte"]').hidden = !R.pancartePossible(etat.depart);
    $('#message').value = etat.message;
    $('#preferences .feuille__corps').scrollTop = 0;
  }
  function viderMessage() { $('#message').value = ''; }

  // « c » : la course telle qu'elle serait réservée ; « it » : son itinéraire (rien pour une mise à disposition).
  function montrer(c, it, etat) {
    $('#recap').innerHTML = lignesRecap(c).map((l) => '<div><dt>' + l[0] + '</dt><dd>' + l[1] + '</dd></div>').join('');
    // Longue distance : pas de prix inventé, la demande part en devis (simulé).
    const devis = c.prix === null;
    $('#montant').innerHTML = devis ? 'Sur devis' : c.prix + '<small>€</small>';
    $('#montant').classList.toggle('prix__montant--devis', devis);
    $('#prix-nom').textContent = devis ? 'Longue distance' : 'Prix fixe';
    $('#confirmer').textContent = devis ? 'Demander un devis' : 'Confirmer la réservation';
    majReglages(etat);
    $('#prix-note').textContent = devis ? 'Au-delà de ' + K.LOIN + INS + 'km'
      : c.service === 'disposition' ? F.dureeTexte(c.duree) + ', connu avant de confirmer' : 'Connu avant de confirmer';
    $('#mesure').textContent = it ? F.kmTexte(it.km) + ' · ' + F.minTexte(it.min) : K.SERVICES.disposition.titre + ' · ' + F.dureeTexte(c.duree).toLowerCase();
    carte.trajet(it, { depart: c.depart, arrivee: c.arrivee, marges: { h: 34, b: 56, g: 46, d: 46 } });
  }

  SL.vue.prix = {
    carte: carte, construire: construire, montrer: montrer, majReglages: majReglages,
    ouvrirPreferences: ouvrirPreferences, viderMessage: viderMessage, quitter: () => carte.arreter()
  };
})(window.SL);
