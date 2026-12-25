/* Saoudi Limousines · aperçu de l'application
   CONTRÔLEUR · Le menu : voir la réservation ou le reçu, passer à l'espace chauffeur,
   remettre l'aperçu à zéro. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, dire = SL.vue.dom.dire;
  const R = SL.modele.reservation, A = SL.modele.adresses, V = SL.vue, nav = SL.controleur.navigation;

  function recommencer() {
    R.remettreAZero(); A.oublier();
    V.trajet.poserVol(''); V.prix.viderMessage();
    nav.fermerFeuille(); setTimeout(() => { nav.entrer.accueil(); dire('L’aperçu est remis à zéro.'); }, 60);
  }

  function demarrer() {
    $('#ouvrir-menu').addEventListener('click', () => { V.menu.ouvrir(R.etat.course, R.etat.derniere); nav.ouvrirFeuille('menu'); });
    $('#voile').addEventListener('click', () => nav.fermerFeuille());
    // Depuis le menu, l'écran demandé remplace l'entrée d'historique de la feuille.
    $('#menu-chauffeur').addEventListener('click', () => nav.remplacerPar('chauffeur'));
    $('#menu-course').addEventListener('click', (e) => {
      if (e.target.closest('#menu-voir')) { nav.remplacerPar('confirmation'); } else if (e.target.closest('#menu-recu')) { nav.remplacerPar('recu'); }
    });
    $('#menu-recommencer').addEventListener('click', recommencer);
  }

  SL.controleur.menu = { demarrer: demarrer };
})(window.SL);
