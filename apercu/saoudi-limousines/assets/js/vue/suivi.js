/* Saoudi Limousines · aperçu de l'application
   VUE · L'écran « Suivi » : la voiture sur le plan, le temps restant, les traits de la graduation.
   Deux temps : le chauffeur approche du rendez-vous, puis la course elle-même.
   C'est une simulation : la voiture suit l'itinéraire calculé par le modèle du plan. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, $$ = SL.vue.dom.$$, F = SL.vue.format;
  const INS = SL.outils.INS, deux = SL.outils.deux;
  const K = SL.modele.catalogue, Plan = SL.modele.plan;
  const carte = new SL.vue.Carte($('#plan-suivi')), ecran = $('.suivi');

  const poserPhase = (p) => { ecran.dataset.phase = p; };
  const allumer = (n) => $$('#graduation i').forEach((t, i) => t.classList.toggle('on', i < n));
  const graduer = (n) => { $('#graduation').innerHTML = new Array(n + 1).join('<i class="on"></i>'); };
  const marges = () => ({ h: 70, b: $('#suivi-feuille').offsetHeight });
  // Le temps restant : en minutes, ou en heures pour un long trajet.
  const poserReste = (m) => {
    const long = m >= 100;
    $('#suivi-min').textContent = long ? Math.floor(m / 60) + INS + 'h' + INS + deux(m % 60) : m;
    $('#suivi-minutes').classList.toggle('suivi__minutes--long', long);
  };
  // Le bouton qui fait passer au temps suivant, et sa mention.
  function conclure(bouton, mention) {
    $('#suivi-action').textContent = bouton;
    $('#suivi-mention').textContent = mention; $('#suivi-mention').hidden = !mention;
    $('#suivi-fin').hidden = false;
  }

  // Premier temps : le chauffeur approche du rendez-vous. « ap » : son chemin d'approche ;
  // « surPlace » est appelé quand il est arrivé.
  function approche(c, ap, surPlace) {
    const v = K.vehicule(c.vehicule), l = Plan.lieu(c.depart);
    poserPhase('approche'); $('#suivi-fin').hidden = true;
    $('#suivi-statut').textContent = 'Votre chauffeur est en route';
    $('#suivi-lieu').innerHTML = 'Rendez-vous : ' + l.nom;
    $('#suivi-vehicule').textContent = v.nom + ' · ' + K.PLAQUE;
    poserReste(ap.min);
    graduer(ap.min);
    carte.suivi(ap, {
      duree: 30, texte: 'Rendez-vous', marges: marges,
      surMinute: (reste) => {
        poserReste(Math.max(reste, 1)); allumer(reste);
        if (reste <= 2 && reste > 0) { $('#suivi-statut').textContent = 'Votre chauffeur arrive'; }
      },
      surArrivee: () => {
        poserPhase('surplace');
        $('#suivi-statut').textContent = 'Votre chauffeur est arrivé';
        $('#suivi-lieu').innerHTML = 'Il vous attend : ' + l.nom;
        allumer(0);
        conclure('Monter à bord', 'Simulation : la course commence.');
        surPlace();
      }
    });
  }
  // Mise à disposition : pas de destination, le chauffeur reste auprès du client.
  function disposition(c) {
    $('#suivi-fin').hidden = true;
    poserPhase('disposition');
    $('#suivi-statut').textContent = 'Votre chauffeur est à votre disposition';
    $('#suivi-lieu').innerHTML = 'Jusqu’à ' + F.heureTexte((c.minutes + c.duree * 60) % 1440) + ' · ' + F.dureeTexte(c.duree).toLowerCase();
    graduer(c.duree);
    conclure('Terminer la mise à disposition', 'Simulation : les heures passent en un instant.');
  }
  // Second temps : la course elle-même, du rendez-vous à la destination. « aDestination » est appelé à l'arrivée.
  function course(c, it, aDestination) {
    $('#suivi-fin').hidden = true;
    const d = Plan.lieu(c.arrivee), total = Math.max(2, Math.round(it.min)), fin = (Math.round((c.minutes + total) / 5) * 5) % 1440;
    let traits = 12;
    poserPhase('course');
    $('#suivi-statut').textContent = 'En route vers votre destination';
    $('#suivi-lieu').innerHTML = d.nom + '<br>Arrivée vers ' + F.heureTexte(fin);
    poserReste(total);
    graduer(12);
    carte.suivi({ trace: it.trace, min: total }, {
      // Un long trajet : la caméra recule assez pour garder la voiture et la destination à l'image.
      duree: 24, texte: 'Destination', arrivee: true, enchaine: true, sMin: Math.min(4, 150 / Math.max(it.trace.L, 1)), marges: marges,
      surMinute: (reste) => poserReste(Math.max(reste, 1)),
      surAvance: (k) => { const n = Math.ceil(12 * (1 - k) - 0.001); if (n !== traits) { traits = n; allumer(n); } },
      surArrivee: () => {
        poserPhase('arrivee');
        $('#suivi-statut').textContent = 'Vous êtes à destination';
        $('#suivi-lieu').innerHTML = d.nom + ', ' + d.sous;
        allumer(0);
        conclure('Voir le reçu', '');
        aDestination();
      }
    });
  }

  SL.vue.suivi = { carte: carte, approche: approche, disposition: disposition, course: course, quitter: () => carte.arreter() };
})(window.SL);
