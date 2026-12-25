/* Saoudi Limousines · aperçu de l'application
   La mise en route. Tout le reste est rangé en modèle, vue et contrôleur :

     outils.js             l'espace de noms « SL » et quelques fonctions partagées
     modele/               ce que l'application sait : les données d'exemple, l'état, les calculs
       catalogue.js          les types de course, les véhicules et leurs tarifs, les préférences
       plan-donnees.js       Paris relevé à la main, les adresses d'exemple
       plan.js               le graphe des voies, l'itinéraire, l'approche du chauffeur
       reservation.js        la course en préparation, le prix, la course réservée
       adresses.js           la recherche d'adresse (service public de l'adresse) et son classement
       chauffeur.js          la course du chauffeur, ses étapes, le lien Waze
     vue/                  ce qu'elle montre : une vue par écran, la carte, les silhouettes
     controleur/           ce qui relie les deux : les gestes, la navigation, les minuteries

   Parcours : accueil → trajet et horaire → véhicule → prix → confirmation → suivi → reçu.
   À côté : l'espace chauffeur. Aucune réservation réelle, aucun paiement : tout vit dans la page.
   La seule chose qui en sort : le texte tapé dans la recherche d'adresse (voir modele/adresses.js). */
(function (SL) {
  'use strict';

  const V = SL.vue, C = SL.controleur, nav = C.navigation, R = SL.modele.reservation;
  const cartes = [V.accueil.carte, V.prix.carte, V.suivi.carte];

  V.ecrans.echelle();
  nav.demarrer();
  C.reservation.demarrer(); C.recherche.demarrer(); C.suivi.demarrer(); C.chauffeur.demarrer(); C.menu.demarrer();
  V.ouverture.jouer(() => nav.ecran() === 'intro');

  // Les gestes communs à tous les écrans : choisir un type de course, revenir, rentrer à l'accueil,
  // fermer une feuille, et les boutons simulés (appeler, écrire).
  V.ecrans.app.addEventListener('click', (e) => {
    const t = e.target.closest('[data-service],[data-retour],[data-accueil],[data-fermer],[data-simule]');
    if (!t) { return; }
    if (t.dataset.service) { C.reservation.ouvrirService(t.dataset.service); }
    else if (t.hasAttribute('data-retour')) { history.back(); }
    else if (t.hasAttribute('data-accueil')) { nav.versAccueil(); }
    else if (t.hasAttribute('data-fermer')) { nav.fermerFeuille(); }
    else if (t.dataset.simule) { V.dom.dire(t.dataset.simule); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.feuille()) { nav.fermerFeuille(); } });

  // La fenêtre change de taille, les polices arrivent : les cartes se redessinent.
  let attente = 0;
  window.addEventListener('resize', () => {
    V.ecrans.echelle(); clearTimeout(attente);
    attente = setTimeout(() => {
      cartes.forEach((c) => c.redessiner());
      if (nav.ecran() === 'trajet') { V.trajet.placerRegle(R.etat.minutes, false); }
    }, 120);
  });
  if (document.fonts && document.fonts.ready) {
    Promise.all([document.fonts.load('italic 12px Newsreader'), document.fonts.load('500 12px Jost')]).then(() => cartes.forEach((c) => c.redessiner())).catch(() => {});
  }
})(window.SL);
