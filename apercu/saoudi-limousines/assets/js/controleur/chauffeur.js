/* Saoudi Limousines · aperçu de l'application
   CONTRÔLEUR · L'espace chauffeur : les étapes de la course du moment, la disponibilité,
   et la course proposée, qui arrive après un court instant et attend une réponse, le temps compté. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, dire = SL.vue.dom.dire;
  const C = SL.modele.chauffeur, V = SL.vue.chauffeur, nav = SL.controleur.navigation;

  // Les deux minuteries de la course proposée : avant qu'elle arrive, puis le temps de répondre.
  let attente = 0, tic = 0;

  function majMission() { const c = C.course(); V.mission(c, C.poste.etape, C.guidage(c)); }

  /* Une course proposée au chauffeur : il accepte ou il refuse, le temps est compté. */
  function fermerDemande() { clearTimeout(attente); clearInterval(tic); V.retirerDemande(); }
  function proposer() {
    clearTimeout(attente);
    if (C.poste.demande !== 'non' || !V.disponible()) { return; }
    attente = setTimeout(() => {
      if (nav.ecran() !== 'chauffeur' || C.poste.demande !== 'non' || !V.disponible()) { return; }
      C.poserDemande('ouverte');
      V.proposer(C.PROPOSEE, C.course().date);
      // Le temps de répondre : un trait s'éteint toutes les deux secondes.
      let reste = 12;
      tic = setInterval(() => {
        reste--; V.eteindre(reste);
        if (reste <= 0) { repondre('expiree'); }
      }, 2000);
    }, 2600);
  }
  function repondre(rep) {
    if (C.poste.demande !== 'ouverte') { return; }
    C.poserDemande(rep); fermerDemande();
    if (rep === 'oui') {
      V.ajouterAuProgramme(C.PROPOSEE, C.course().date);
      dire('Course acceptée : elle rejoint votre programme.');
    } else if (rep === 'non') { dire('Course refusée. Dans l’application, elle est proposée à un autre chauffeur.'); }
    else { dire('Sans réponse, la course est proposée à un autre chauffeur.'); }
  }
  // Une proposition restée sans réponse se retire ; elle reviendra.
  function retirer() { if (C.poste.demande === 'ouverte') { C.poserDemande('non'); } fermerDemande(); }

  nav.quitter.chauffeur = retirer;
  nav.entrer.chauffeur = () => {
    C.reprendre(); majMission();
    V.cacherDemande(); proposer();
    const c = C.course();
    V.programme(C.suite(c), c.date);
  };

  function demarrer() {
    $('#mission').addEventListener('click', (e) => {
      if (!e.target.closest('#mission-bouton') || !C.avancer()) { return; }
      majMission();
      if (C.poste.etape === 2) { dire('Dans l’application, le client est prévenu de votre arrivée.'); }
    });
    $('#dispo').addEventListener('change', (e) => {
      V.dispo(e.target.checked);
      // Indisponible : la course proposée se retire ; elle reviendra.
      if (e.target.checked) { proposer(); } else { retirer(); }
    });
    $('#demande').addEventListener('click', (e) => { const b = e.target.closest('[data-demande]'); if (b) { repondre(b.dataset.demande); } });
  }

  SL.controleur.chauffeur = { demarrer: demarrer };
})(window.SL);
