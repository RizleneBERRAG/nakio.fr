/* Saoudi Limousines · aperçu de l'application
   CONTRÔLEUR · La navigation : quel écran est à l'image, quelle feuille est ouverte, et l'historique
   du navigateur (le bouton « retour » du téléphone ramène à l'écran précédent, ou ferme la feuille).
   Les autres contrôleurs y inscrivent ce qu'il faut faire en entrant sur un écran et en le quittant. */
(function (SL) {
  'use strict';

  const R = SL.modele.reservation, E = SL.vue.ecrans, dire = SL.vue.dom.dire;

  // Le parcours : accueil → trajet et horaire → véhicule → prix → confirmation → suivi → reçu. À côté : l'espace chauffeur.
  const RANG = { intro: 0, accueil: 1, trajet: 2, vehicule: 3, prix: 4, confirmation: 5, suivi: 6, recu: 7, chauffeur: 8 };
  let ecran = 'intro', pos = 0, feuille = null, apres = null;
  // entrer.prix = … : ce qu'il faut faire en arrivant sur l'écran « prix » ; quitter.prix : en le quittant.
  const entrer = {}, quitter = {};

  function montrer(nom, sens) {
    if (nom === ecran || !E.existe(nom)) { return; }
    if (quitter[ecran]) { quitter[ecran](); }
    E.passer(ecran, nom, sens);
    ecran = nom;
    if (entrer[nom]) { entrer[nom](); }
    // Un mot à dire une fois l'écran arrivé (une annulation, une mise à jour).
    if (apres) { const mot = apres; apres = null; setTimeout(() => dire(mot), 420); }
  }
  // Chaque entrée d'historique porte la marque de ce chargement de page.
  const SESSION = Date.now().toString(36);
  const marque = (nom, f) => (f ? { e: nom, i: pos, s: SESSION, f: f } : { e: nom, i: pos, s: SESSION });
  // Un écran ne s'affiche que s'il a de quoi se remplir.
  function possible(nom) {
    if (nom === 'confirmation' || nom === 'suivi') { return !!R.etat.course; }
    if (nom === 'recu') { return !!R.etat.derniere; }
    if (nom === 'vehicule' || nom === 'prix') { return R.complet(); }
    return true;
  }
  function aller(nom, remplace, sens) {
    if (nom === ecran) { return; }
    montrer(nom, sens || (RANG[nom] < RANG[ecran] ? 'retour' : 'avant'));
    if (remplace) { history.replaceState(marque(nom), ''); } else { pos++; history.pushState(marque(nom), ''); }
  }
  // Depuis une feuille (le menu) : l'écran demandé remplace l'entrée d'historique de la feuille.
  function remplacerPar(nom) { fermerFeuille(true); montrer(nom, 'avant'); history.replaceState(marque(nom), ''); }
  function versAccueil() {
    if (feuille) { fermerFeuille(true); }
    if (ecran === 'accueil') { return; }
    if (pos > 0) { history.go(-pos); } else { montrer('accueil', 'retour'); history.replaceState(marque('accueil'), ''); }
  }
  window.addEventListener('popstate', (ev) => {
    let st = ev.state;
    // Une entrée laissée par un chargement précédent, ou un écran devenu vide : on revient à l'accueil.
    if (!st || st.s !== SESSION || !possible(st.e)) {
      pos = st && st.s === SESSION ? st.i || 0 : 0;
      st = marque('accueil'); history.replaceState(st, '');
    }
    pos = st.i || 0;
    if (feuille && !st.f) { fermerFeuille(true); }
    const cible = st.e === 'intro' ? 'accueil' : st.e;
    if (cible !== ecran) { montrer(cible, RANG[cible] < RANG[ecran] ? 'retour' : 'avant'); }
  });

  /* Les feuilles (choix d'adresse, préférences, règlement, menu) : une entrée d'historique chacune. */
  function ouvrirFeuille(id) {
    feuille = id; E.ouvrirFeuille(id);
    pos++; history.pushState(marque(ecran, id), '');
  }
  function fermerFeuille(sansHistorique) {
    if (!feuille) { return; }
    const id = feuille; feuille = null;
    E.fermerFeuille(id);
    if (!sansHistorique) { history.back(); }
  }

  SL.controleur.navigation = {
    entrer: entrer, quitter: quitter,
    ecran: () => ecran, feuille: () => feuille,
    demarrer: () => history.replaceState(marque('intro'), ''),
    aller: aller, remplacerPar: remplacerPar, versAccueil: versAccueil,
    ouvrirFeuille: ouvrirFeuille, fermerFeuille: fermerFeuille,
    // Un mot à dire dès que le prochain écran sera arrivé.
    direEnsuite: (mot) => { apres = mot; }
  };
})(window.SL);
