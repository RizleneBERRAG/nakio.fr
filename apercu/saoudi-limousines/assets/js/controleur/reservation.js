/* Saoudi Limousines · aperçu de l'application
   CONTRÔLEUR · La réservation, de l'accueil à la confirmation :
   accueil → trajet et horaire → véhicule → prix → confirmation.
   Chaque geste suit le même chemin : il change le modèle (modele/reservation.js),
   puis la vue concernée se redessine. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$, $$ = SL.vue.dom.$$, dire = SL.vue.dom.dire;
  const R = SL.modele.reservation, V = SL.vue, nav = SL.controleur.navigation;

  const majTrajet = () => V.trajet.maj(R.etat, R.complet());
  const majGamme = () => V.vehicule.maj(R.etat, R.prix);

  /* ---------- Accueil ---------- */
  nav.entrer.accueil = () => V.accueil.montrer(R.etat.course);
  nav.quitter.accueil = () => V.accueil.quitter();
  function ouvrirService(s) {
    R.choisirService(s);
    majTrajet();
    nav.aller('trajet');
  }

  /* ---------- Trajet et horaire ---------- */
  nav.entrer.trajet = () => V.trajet.entrer(R.etat, R.complet());
  function ecouterTrajet() {
    $('#durees').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { R.regler({ duree: +b.dataset.h }); majTrajet(); } });
    $('#jours').addEventListener('click', (e) => { const b = e.target.closest('.jour'); if (b) { R.regler({ jour: +b.dataset.j }); majTrajet(); } });
    // La règle des heures : au doigt, au clavier, ou par quart d'heure avec les deux boutons.
    V.trajet.surRegle((m) => {
      if (m !== R.etat.minutes && nav.ecran() === 'trajet') { R.regler({ minutes: m }); V.trajet.afficherHeure(m); }
    });
    $('#regle').addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 5 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -5 : 0;
      if (d) { e.preventDefault(); R.decalerHeure(d); V.trajet.afficherHeure(R.etat.minutes); V.trajet.placerRegle(R.etat.minutes, false); }
    });
    $$('.heure__pas').forEach((b) => b.addEventListener('click', () => {
      R.quartDHeure(+b.dataset.pas);
      V.trajet.afficherHeure(R.etat.minutes); V.trajet.placerRegle(R.etat.minutes, true);
    }));
    $('#sens').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.dataset.sens === R.etat.sens) { return; }
      R.inverserSens(b.dataset.sens); majTrajet();
    });
    $('#vol').addEventListener('input', (e) => { R.regler({ vol: e.target.value.trim().toUpperCase() }); });
    $$('.champ').forEach((b) => b.addEventListener('click', () => SL.controleur.recherche.ouvrir(b.dataset.champ)));
    $('#vers-vehicule').addEventListener('click', () => nav.aller('vehicule'));
  }

  /* ---------- Véhicule ---------- */
  nav.entrer.vehicule = majGamme;
  function ecouterVehicule() {
    $('#gamme').addEventListener('click', (e) => {
      const b = e.target.closest('.gamme__ligne');
      if (b && b.dataset.v !== R.etat.vehicule) { R.regler({ vehicule: b.dataset.v }); majGamme(); }
    });
    $('#vers-prix').addEventListener('click', () => nav.aller('prix'));
  }

  /* ---------- Prix, préférences et règlement ---------- */
  nav.entrer.prix = () => V.prix.montrer(R.courseEnCours(), R.trajet(), R.etat);
  nav.quitter.prix = () => V.prix.quitter();
  function ecouterPrix() {
    $('#options').addEventListener('change', (e) => {
      const i = e.target.closest('input[data-option]');
      if (i) { R.reglerOption(i.dataset.option, i.checked); V.prix.majReglages(R.etat); }
    });
    $('#message').addEventListener('input', (e) => { R.regler({ message: e.target.value.replace(/\s+/g, ' ') }); V.prix.majReglages(R.etat); });
    $('#ouvrir-preferences').addEventListener('click', () => { V.prix.ouvrirPreferences(R.etat); nav.ouvrirFeuille('preferences'); });
    $('#reglements').addEventListener('click', (e) => {
      const b = e.target.closest('.gamme__ligne'); if (!b) { return; }
      R.regler({ reglement: b.dataset.reglement }); V.prix.majReglages(R.etat);
      setTimeout(() => { if (nav.feuille() === 'reglement') { nav.fermerFeuille(); } }, 260);
    });
    $('#ouvrir-reglement').addEventListener('click', () => { V.prix.majReglages(R.etat); nav.ouvrirFeuille('reglement'); });
    $('#confirmer').addEventListener('click', confirmer);
  }

  /* ---------- Confirmation ---------- */
  function confirmer() {
    const r = R.confirmer();
    if (r.devis) { dire('Demande simulée : dans l’application, Saoudi Limousines vous répond avec un prix.'); return; }
    if (r.miseAJour) { nav.direEnsuite('Votre réservation est mise à jour.'); }
    nav.aller('confirmation');
  }
  // Modifier : on rouvre le parcours avec les choix de la course réservée.
  function modifier() {
    if (!R.reprendre()) { return; }
    V.trajet.poserVol(R.etat.vol);
    majTrajet(); nav.aller('trajet');
  }
  function demanderAnnulation() {
    const c = R.etat.course; if (!c) { return; }
    V.confirmation.annulation(c);
    nav.ouvrirFeuille('annulation');
  }
  function annuler() {
    R.annuler();
    nav.direEnsuite('Réservation annulée. Dans cet aperçu, rien n’avait été réservé.');
    nav.versAccueil();
  }
  nav.entrer.confirmation = () => { const c = R.etat.course; if (c) { V.confirmation.montrer(c); } };
  function ecouterConfirmation() {
    $('#modifier').addEventListener('click', modifier);
    $('#annuler').addEventListener('click', demanderAnnulation);
    $('#annulation-oui').addEventListener('click', annuler);
    $('#prochaine').addEventListener('click', () => nav.aller('confirmation'));
  }

  function demarrer() {
    V.trajet.construire(); V.vehicule.construire(); V.prix.construire();
    $('#entrer').addEventListener('click', () => nav.aller('accueil', true));
    ecouterTrajet(); ecouterVehicule(); ecouterPrix(); ecouterConfirmation();
    majTrajet();
  }

  SL.controleur.reservation = { demarrer: demarrer, ouvrirService: ouvrirService, majTrajet: majTrajet };
})(window.SL);
