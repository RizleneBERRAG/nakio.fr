/* Saoudi Limousines · aperçu de l'application
   VUE · L'espace chauffeur : la mission du moment (avec le bouton Waze), la course proposée
   qui se déplie sous l'interrupteur, et la suite du programme. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, $$ = SL.vue.dom.$$, F = SL.vue.format;
  const INS = SL.outils.INS, capitale = SL.outils.capitale, echapper = SL.outils.echapper;
  const K = SL.modele.catalogue, R = SL.modele.reservation, ETAPES = SL.modele.chauffeur.ETAPES;

  // Le bouton de guidage. « g » : vers qui guider, et le lien Waze (rien : pas de bouton).
  function gpsHtml(g) {
    if (!g) { return ''; }
    // L'adresse est déjà écrite juste au-dessus : le bouton dit seulement vers qui le guidage part.
    const but = g.versClient ? 'Guidage vers le client' : 'Guidage vers la destination';
    return '<a class="gps" href="' + g.lien + '" target="_blank" rel="noopener noreferrer" aria-label="Ouvrir dans Waze : ' + but.toLowerCase() + ', ' + g.lieu.nom + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l6.5 16-6.5-3.6-6.5 3.6z"/></svg>' +
      '<span class="gps__texte"><strong>Ouvrir dans Waze</strong><span>' + but + '</span></span>' +
      '<svg class="gps__sortie" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7h8v8M17 7L7 17"/></svg></a>';
  }
  // Ce que le client a précisé en réservant arrive jusqu'au chauffeur.
  function notesHtml(c) {
    const n = R.optionsDe(c).map((o) => o.note).concat(K.reglement(c.reglement).note);
    return '<ul class="mission__notes">' + n.map((x) => '<li>' + x + '</li>').join('') + '</ul>' +
      (c.message ? '<p class="mission__mot">«' + INS + echapper(c.message) + INS + '»</p>' : '');
  }
  const CONTACT = '<div class="contact">' +
    '<button type="button" data-simule="Appel simulé : dans l’application, ce bouton appelle le client.">Appeler le client</button>' +
    '<button type="button" data-simule="Message simulé : dans l’application, ce bouton écrit au client.">Écrire au client</button></div>';

  // La mission : la course « c », à l'étape « etape », avec son guidage « g ».
  function mission(c, etape, g) {
    const v = K.vehicule(c.vehicule), e = ETAPES[etape];
    $('#mission').innerHTML =
      '<div class="mission__tete"><div><p class="mission__heure">' + F.heureHtml(c.minutes) + '</p><p class="mission__date">' + F.dateLongue(c.date) + '</p></div>' +
      '<p class="mission__etat">' + e.etat + '</p></div>' + F.filHtml(c) +
      '<p class="mission__infos">' + K.SERVICES[c.service].court + ' · ' + v.nom + (c.vol ? ' · Vol ' + c.vol : '') + '</p>' + notesHtml(c) + gpsHtml(g) +
      (etape < ETAPES.length - 1 ? CONTACT : '') +
      '<button class="bouton bouton--clair" type="button" id="mission-bouton"' + (etape === ETAPES.length - 1 ? ' disabled' : '') + '>' + e.bouton + '</button>';
  }

  /* La disponibilité */
  const disponible = () => $('#dispo').checked;
  function dispo(oui) { $('#dispo-detail').textContent = oui ? 'Vous recevez les nouvelles courses' : 'Vous ne recevez plus de nouvelles courses'; }

  /* Une course proposée : « p » la course, « date » celle de la course du moment (la proposée tombe deux jours après). */
  function proposer(p, date) {
    $('#demande-carte').innerHTML = '<p class="demande__nom">Course proposée</p>' +
      '<p class="demande__titre">' + p.titre + '<small>' + capitale(F.jourApres(date, 2)) + ' à ' + F.heureTexte(p.min) + ' · ' + p.vehicule + '</small></p>' +
      '<div class="fil"><p>' + p.de[0] + '<small>' + p.de[1] + '</small></p><p>' + p.vers[0] + '<small>' + p.vers[1] + '</small></p></div>' +
      '<div class="graduation graduation--nuit" aria-hidden="true">' + new Array(13).join('<i class="on"></i>') + '</div>' +
      '<div class="demande__choix"><button class="bouton bouton--contour" type="button" data-demande="non">Refuser</button>' +
      '<button class="bouton bouton--clair" type="button" data-demande="oui">Accepter</button></div>';
    const d = $('#demande'); d.hidden = false; void d.offsetWidth; d.classList.add('est-ouverte');
  }
  // Le temps de répondre : il reste « reste » traits allumés.
  function eteindre(reste) { $$('#demande-carte .graduation i').forEach((t, i) => t.classList.toggle('on', i < reste)); }
  function retirerDemande() {
    const d = $('#demande'); d.classList.remove('est-ouverte');
    setTimeout(() => { if (!d.classList.contains('est-ouverte')) { d.hidden = true; } }, 600);
  }
  function cacherDemande() { $('#demande').hidden = true; $('#demande').classList.remove('est-ouverte'); }

  /* « Ensuite » : le reste du programme. « lignes » vient du modèle ; « date » est celle de la course du moment. */
  function programme(lignes, date) {
    const jour = F.jourApres(date, 1);
    $('#suite').innerHTML = lignes
      .map((x) => '<li><time>' + F.heureTexte(x.p.min) + (x.apres ? '' : '<small>' + jour + '</small>') + '</time><p>' + x.p.titre + '<small>' + x.p.detail + '</small></p></li>').join('');
    $('.chauffeur .contenu').scrollTop = 0;
  }
  // Une course acceptée rejoint le programme.
  function ajouterAuProgramme(p, date) {
    $('#suite').insertAdjacentHTML('beforeend', '<li><time>' + F.heureTexte(p.min) + '<small>' + F.jourApres(date, 2) + '</small></time><p>' + p.titre +
      '<small>' + p.de[0] + ' vers ' + p.vers[0] + '</small></p></li>');
  }

  SL.vue.chauffeur = {
    mission: mission, disponible: disponible, dispo: dispo, proposer: proposer, eteindre: eteindre,
    retirerDemande: retirerDemande, cacherDemande: cacherDemande, programme: programme, ajouterAuProgramme: ajouterAuProgramme
  };
})(window.SL);
