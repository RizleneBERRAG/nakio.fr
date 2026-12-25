/* Saoudi Limousines · aperçu de l'application
   CONTRÔLEUR · Le suivi et le reçu : confirmation → suivi (le chauffeur approche, puis la course)
   → reçu → réserver le retour. Le contrôleur sait à quel temps du suivi on en est ;
   la vue (vue/suivi.js) le montre. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$;
  const R = SL.modele.reservation, Plan = SL.modele.plan, V = SL.vue, nav = SL.controleur.navigation;

  // Les temps du suivi : approche → surplace → course → arrivee, ou approche → surplace → disposition.
  let phase = 'approche';

  // Premier temps : le chauffeur approche du rendez-vous.
  nav.entrer.suivi = () => {
    const c = R.etat.course; if (!c) { return; }
    phase = 'approche';
    V.suivi.approche(c, Plan.approche(c.depart, 8), () => { phase = 'surplace'; });
  };
  nav.quitter.suivi = () => V.suivi.quitter();
  // Second temps : la course elle-même, du rendez-vous à la destination.
  function monter() {
    const c = R.etat.course; if (!c) { return; }
    const it = c.arrivee ? Plan.itineraire(c.depart, c.arrivee) : null;
    // Mise à disposition : pas de destination, le chauffeur reste auprès du client.
    if (!it) { phase = 'disposition'; V.suivi.disposition(c); return; }
    phase = 'course';
    V.suivi.course(c, it, () => { phase = 'arrivee'; });
  }
  function terminer() {
    if (!R.terminer()) { return; }
    nav.aller('recu', true);
  }

  /* ---------- Reçu ---------- */
  nav.entrer.recu = () => {
    const c = R.etat.derniere; if (!c) { return; }
    V.recu.montrer(c, c.arrivee ? Plan.itineraire(c.depart, c.arrivee) : null);
  };
  // Le retour : le même trajet à l'envers, à ajuster avant de confirmer.
  function reserverRetour() {
    if (!R.preparerRetour()) { return; }
    V.trajet.poserVol('');
    SL.controleur.reservation.majTrajet(); nav.aller('trajet', false, 'avant');
  }

  function demarrer() {
    $('#suivre').addEventListener('click', () => nav.aller('suivi'));
    $('#suivi-action').addEventListener('click', () => {
      if (phase === 'surplace') { monter(); } else if (phase === 'disposition' || phase === 'arrivee') { terminer(); }
    });
    $('#retour-course').addEventListener('click', reserverRetour);
    $('#recu-chauffeur').addEventListener('click', () => nav.aller('chauffeur'));
  }

  SL.controleur.suivi = { demarrer: demarrer };
})(window.SL);
