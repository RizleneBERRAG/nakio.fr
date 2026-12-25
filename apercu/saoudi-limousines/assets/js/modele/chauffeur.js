/* Saoudi Limousines · aperçu de l'application
   MODÈLE · L'espace chauffeur : la course du moment et ses étapes, le reste du programme,
   la course proposée, et le lien de guidage vers Waze. Des données d'exemple, là aussi. */
(function (SL) {
  'use strict';

  const INS = SL.outils.INS, Plan = SL.modele.plan, R = SL.modele.reservation;

  const ETAPES = [
    { etat: 'À venir', bouton: 'Je pars vers le client' },
    { etat: 'En route vers le client', bouton: 'Je suis sur place' },
    { etat: 'Sur place', bouton: 'Client à bord' },
    { etat: 'Course en cours', bouton: 'Terminer la course' },
    { etat: 'Terminée', bouton: 'Course terminée' }
  ];
  // Où en est le chauffeur : l'étape de sa course, et la course qu'on lui propose
  // (« non » : pas encore proposée, « ouverte », puis sa réponse : « oui », « non » ou « expiree »).
  const poste = { etape: 0, demande: 'non' };

  // La course montrée tant que rien n'est réservé : une soirée, pas un transfert aéroport,
  // pour que l'application ne paraisse pas faite pour les seuls aéroports.
  // Ses deux adresses sont contrôlées sur la carte de Waze.
  function courseDemo() {
    return {
      service: 'evenement', sens: 'vers', depart: 'montaigne', arrivee: 'vendome', duree: 3, date: R.JOURS[1], minutes: 20 * 60, vehicule: 'premiere', vol: '', prix: 0, ref: '',
      options: { calme: true, siege: false, volume: false, pancarte: false }, message: '', reglement: 'facture'
    };
  }
  // Le chauffeur voit la course réservée dans l'aperçu ; à défaut la dernière, sinon la course d'exemple.
  const course = () => R.etat.course || R.etat.derniere || courseDemo();

  // Le reste du programme du chauffeur : une course d'exemple de chaque type.
  const PROGRAMME = [
    { s: 'disposition', min: 10 * 60, titre: 'Mise à disposition, 3' + INS + 'heures', detail: 'Place Vendôme, Paris 1<sup>er</sup>' },
    { s: 'aeroport', min: 16 * 60, titre: 'Transfert aéroport', detail: 'Avenue George-V vers Paris-Orly' },
    { s: 'evenement', min: 20 * 60 + 15, titre: 'Événement', detail: 'Avenue Foch vers l’Opéra Garnier' }
  ];
  // « Ensuite » : les deux autres types de course, plus tard le même jour, sinon le lendemain.
  function suite(c) {
    return PROGRAMME.filter((p) => p.s !== c.service)
      .map((p) => ({ p: p, apres: p.min > c.minutes }))
      .sort((a, b) => (b.apres - a.apres) || (a.p.min - b.p.min));
  }
  /* Une course proposée au chauffeur : il accepte ou il refuse, le temps est compté. */
  const PROPOSEE = { min: 6 * 60 + 15, titre: 'Transfert aéroport', vehicule: 'Van', de: ['Saint-Germain-des-Prés', 'Paris 6<sup>e</sup>'], vers: ['Paris-Charles-de-Gaulle', 'Aéroport, Roissy-en-France'] };

  /* Le GPS du chauffeur : un vrai lien Waze (https://developers.google.com/waze/deeplinks).
     Sur un téléphone où Waze est installé, il ouvre l'application et lance le guidage ; sinon, la carte Waze du navigateur. */
  function lienWaze(id) {
    const p = Plan.gps(id);
    return p ? 'https://waze.com/ul?ll=' + p.lat.toFixed(5) + ',' + p.lon.toFixed(5) + '&navigate=yes' : '';
  }
  // Vers qui guider : le client d'abord ; une fois sur place, la destination.
  // Rien pour une mise à disposition sans destination, ni pour une course terminée.
  function guidage(c) {
    const versClient = poste.etape <= 1, id = versClient ? c.depart : poste.etape <= 3 ? c.arrivee : null, l = id ? Plan.lieu(id) : null;
    return l ? { lieu: l, versClient: versClient, lien: lienWaze(id) } : null;
  }

  /* Ce qui change l'état du poste */
  function reprendre() { poste.etape = 0; poste.demande = 'non'; }
  function avancer() {
    if (poste.etape >= ETAPES.length - 1) { return false; }
    poste.etape++;
    return true;
  }
  function poserDemande(d) { poste.demande = d; }

  SL.modele.chauffeur = {
    ETAPES: ETAPES, PROPOSEE: PROPOSEE, poste: poste, course: course, suite: suite, guidage: guidage,
    reprendre: reprendre, avancer: avancer, poserDemande: poserDemande
  };
})(window.SL);
