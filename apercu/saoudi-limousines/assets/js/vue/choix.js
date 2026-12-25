/* Saoudi Limousines · aperçu de l'application
   VUE · La feuille « choix d'une adresse » : le champ de recherche, la liste, et la note du bas,
   qui dit toujours ce que montre la liste et ce qui sort de la page. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, INS = SL.outils.INS, echapper = SL.outils.echapper;

  const SERVICE = 'le service public de l’adresse (IGN), qui ne reçoit que le texte tapé.';
  const NOTE_EXEMPLES = 'Lieux d’exemple. La recherche interroge ' + SERVICE, NOTE_AEROPORTS = 'Aéroports proposés à titre d’exemple.';

  const ligne = (l) => '<button class="adresse" type="button" data-lieu="' + l.id + '"><span class="adresse__point"></span><span class="adresse__texte"><strong>' + l.nom + '</strong><span>' + l.sous + '</span></span></button>';
  const groupesHtml = (groupes) => groupes.map((g) => '<h3 class="groupe">' + g.titre + '</h3>' + g.lieux.map(ligne).join('')).join('');

  function poser(html, note) {
    const l = $('#choix-liste'); l.classList.remove('attend'); l.innerHTML = html; l.scrollTop = 0;
    $('#choix-note').textContent = note;
  }

  // À l'ouverture : le titre du champ, la recherche vidée (elle est masquée pour la liste des aéroports).
  function ouvrir(titre, recherche) {
    $('#choix-titre').textContent = titre;
    $('#recherche').value = ''; $('#choix .recherche').hidden = !recherche;
  }
  // La liste pâlit le temps que le service réponde.
  function attendre() { $('#choix-liste').classList.add('attend'); }

  /* Sans recherche en cours : les adresses déjà choisies pendant la visite, puis les lieux d'exemple.
     o.recherche : la recherche réelle est-elle ouverte pour ce champ ?
     o.panne : le service ne répond pas ; o.tete : des hôtels reconnus, à garder en tête de liste. */
  function montrerExemples(o) {
    let html = (o.tete || []).map(ligne).join('') +
      (o.dernieres.length ? '<h3 class="groupe">Vos dernières adresses</h3>' + o.dernieres.map(ligne).join('') : '') + groupesHtml(o.exemples);
    if (!html) { html = '<p class="vide">La recherche commence à la troisième lettre.</p>'; }
    poser((o.panne ? '<p class="avis">La recherche d’adresses ne répond pas pour l’instant. Voici des lieux d’exemple.</p>' : '') + html,
      o.recherche ? NOTE_EXEMPLES : NOTE_AEROPORTS);
  }
  // Les adresses trouvées, hôtels de la liste en tête s'il y en a.
  function montrerTrouvees(lieux, avecHotels) {
    poser(lieux.map(ligne).join(''), (avecHotels ? 'Hôtels : liste de l’aperçu. Adresses : ' : 'Adresses trouvées par ') + SERVICE);
  }
  function montrerAucune(q, exemples) {
    poser('<p class="avis">Aucune adresse trouvée pour «' + INS + echapper(q) + INS + '». Vérifiez l’orthographe, ou ajoutez la ville.</p>' + groupesHtml(exemples), NOTE_EXEMPLES);
  }

  SL.vue.choix = { ouvrir: ouvrir, attendre: attendre, montrerExemples: montrerExemples, montrerTrouvees: montrerTrouvees, montrerAucune: montrerAucune };
})(window.SL);
