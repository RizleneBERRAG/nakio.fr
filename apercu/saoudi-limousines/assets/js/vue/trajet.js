/* Saoudi Limousines · aperçu de l'application
   VUE · L'écran « Trajet et horaire » : les deux adresses, le sens du transfert, la durée,
   les quatorze jours, la règle des heures et le numéro de vol. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, $$ = SL.vue.dom.$$, glisser = SL.vue.dom.glisser, F = SL.vue.format;
  const INS = SL.outils.INS, borne = SL.outils.borne;
  const SERVICES = SL.modele.catalogue.SERVICES, DUREES = SL.modele.catalogue.DUREES, JOURS = SL.modele.reservation.JOURS;

  // La règle des heures : un trait toutes les cinq minutes, dix points d'écart entre deux traits.
  const regle = $('#regle'), PAS = 10;

  // Le nom de chaque champ et son invite, selon le type de course et le sens du transfert.
  function libelles(etat) {
    const s = etat.service, depuis = s === 'aeroport' && etat.sens === 'depuis';
    return {
      depart: depuis ? ['Aéroport', 'Choisir un aéroport'] : ['Prise en charge', 'Choisir une adresse'],
      arrivee: s === 'aeroport' ? (depuis ? ['Destination', 'Choisir une adresse'] : ['Aéroport', 'Choisir un aéroport'])
        : ['Lieu de l’événement', 'Choisir un lieu']
    };
  }

  /* Une fois pour toutes : les durées, les jours, les traits de la règle. */
  function construire() {
    // Les durées
    $('#durees').innerHTML = DUREES.map((h) => '<button type="button" data-h="' + h + '">' + (h >= 10 ? 'Journée' : h + INS + 'h') + '</button>').join('');
    // Les quatorze prochains jours
    $('#jours').innerHTML = JOURS.map((d, i) => '<button class="jour" type="button" data-j="' + i + '" aria-label="' + F.dateLongue(d) + '"><span>' + (i === 0 ? 'auj.' : F.jourCourt(d)) + '</span><strong>' + d.getDate() + '</strong></button>').join('');
    glisser($('#jours'));
    // La règle des heures : un trait toutes les cinq minutes
    let traits = '';
    for (let i = 0; i < 288; i++) { traits += i % 12 === 0 ? '<i class="h" data-h="' + (i / 12) + INS + 'h"></i>' : i % 3 === 0 ? '<i class="q"></i>' : '<i></i>'; }
    $('#regle-piste').innerHTML = traits;
    glisser(regle);
  }

  function afficherHeure(minutes) {
    $('#heure-affichee').innerHTML = F.heureHtml(minutes);
    regle.setAttribute('aria-valuenow', minutes); regle.setAttribute('aria-valuetext', F.heureTexte(minutes));
  }
  function placerRegle(minutes, doux) { regle.scrollTo({ left: minutes / 5 * PAS, behavior: doux ? 'smooth' : 'auto' }); }
  // Quand la règle défile : « suite » reçoit l'heure qu'elle montre, une fois par image au plus.
  function surRegle(suite) {
    let tic = 0;
    regle.addEventListener('scroll', () => {
      if (tic) { return; }
      tic = requestAnimationFrame(() => { tic = 0; suite(borne(Math.round(regle.scrollLeft / PAS), 0, 287) * 5); });
    }, { passive: true });
  }

  // Tout l'écran, d'après l'état de la réservation ; « complet » ouvre le bouton vers le véhicule.
  function maj(etat, complet) {
    const s = etat.service, lib = libelles(etat);
    $('#trajet-titre').textContent = SERVICES[s].titre;
    $('#sens').hidden = s !== 'aeroport';
    $$('#sens button').forEach((b) => { const on = b.dataset.sens === etat.sens; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#champ-arrivee').hidden = s === 'disposition';
    $('#itineraire').classList.toggle('est-seul', s === 'disposition');
    $('#bloc-duree').hidden = s !== 'disposition';
    $('#bloc-vol').hidden = s !== 'aeroport';
    ['depart', 'arrivee'].forEach((c) => {
      const v = $('#valeur-' + c), id = etat[c];
      $('#nom-' + c).textContent = lib[c][0];
      v.classList.toggle('est-vide', !id);
      v.innerHTML = id ? F.lieuHtml(id) : lib[c][1];
    });
    $$('#durees button').forEach((b) => b.classList.toggle('on', +b.dataset.h === etat.duree));
    $$('#jours .jour').forEach((b, i) => { b.classList.toggle('on', i === etat.jour); b.setAttribute('aria-pressed', i === etat.jour); });
    $('#date-affichee').textContent = F.dateLongue(JOURS[etat.jour]);
    afficherHeure(etat.minutes);
    $('#vers-vehicule').disabled = !complet;
  }
  // À l'arrivée sur l'écran : la règle et la rangée des jours se calent sur le choix en cours.
  function entrer(etat, complet) {
    maj(etat, complet); placerRegle(etat.minutes, false);
    const j = $('#jours .jour.on'); if (j) { $('#jours').scrollLeft = Math.max(0, j.offsetLeft - 20 - 62); }
  }
  function poserVol(vol) { $('#vol').value = vol; }

  SL.vue.trajet = {
    libelles: libelles, construire: construire, maj: maj, entrer: entrer,
    afficherHeure: afficherHeure, placerRegle: placerRegle, surRegle: surRegle, poserVol: poserVol
  };
})(window.SL);
