/* Saoudi Limousines · aperçu de l'application
   MODÈLE · Le catalogue : ce que l'aperçu propose (les types de course, les véhicules et leurs
   tarifs, les durées, les préférences, les modes de règlement).
   Tout y est donnée d'exemple : la vraie liste et les vrais prix restent à établir avec M. Amghar. */
(function (SL) {
  'use strict';

  const SERVICES = {
    aeroport: { titre: 'Transfert aéroport', court: 'Transfert aéroport', heure: 7 * 60 + 30 },
    evenement: { titre: 'Événement', court: 'Événement', heure: 19 * 60 + 30 },
    disposition: { titre: 'Mise à disposition', court: 'Mise à disposition', heure: 10 * 60 }
  };
  // Le tarif d'un véhicule : une prise en charge (base), un prix au kilomètre (km), un minimum (mini),
  // et un prix à l'heure pour la mise à disposition (heure). Le calcul est dans modele/reservation.js.
  const VEHICULES = [
    { id: 'affaires', nom: 'Affaires', type: 'Berline', pax: 3, bag: 3, base: 25, km: 2.6, mini: 60, heure: 70 },
    { id: 'premiere', nom: 'Première', type: 'Berline de prestige', pax: 3, bag: 3, base: 45, km: 4.2, mini: 95, heure: 110 },
    { id: 'van', nom: 'Van', type: 'Van grand confort', pax: 7, bag: 7, base: 35, km: 3.4, mini: 80, heure: 90 }
  ];
  const DUREES = [2, 3, 4, 6, 8, 10];
  // Exemple de règle, à fixer avec M. Amghar : au-delà de 150 km, pas de prix affiché, un devis.
  const LOIN = 150;
  const PLAQUE = 'AB-123-CD';
  const CHAUFFEUR = 'Alexandre';
  // Préférences et modes de règlement : des exemples, la vraie liste reste à établir avec M. Amghar.
  const OPTIONS = [
    { id: 'calme', nom: 'Trajet au calme', detail: 'Votre chauffeur limite la conversation', note: 'Trajet au calme' },
    { id: 'siege', nom: 'Siège enfant', detail: 'Installé avant votre prise en charge', note: 'Siège enfant à installer' },
    { id: 'volume', nom: 'Bagages volumineux', detail: 'Poussette, skis, instrument de musique', note: 'Bagages volumineux' },
    { id: 'pancarte', nom: 'Accueil avec pancarte', detail: 'À votre nom, à la sortie des arrivées', note: 'Accueil avec pancarte' }
  ];
  const REGLEMENTS = [
    { id: 'bord', nom: 'À bord', detail: 'Par carte, auprès de votre chauffeur', court: 'Règlement à bord', note: 'Règlement à bord, par carte' },
    { id: 'carte', nom: 'Carte enregistrée', detail: 'Débitée une fois la course terminée', court: 'Règlement par carte enregistrée', note: 'Réglé par carte, rien à encaisser' },
    { id: 'facture', nom: 'Facture d’entreprise', detail: 'Regroupée en fin de mois', court: 'Sur facture d’entreprise', note: 'Sur facture, rien à encaisser' }
  ];

  SL.modele.catalogue = {
    SERVICES: SERVICES, VEHICULES: VEHICULES, DUREES: DUREES, LOIN: LOIN, PLAQUE: PLAQUE, CHAUFFEUR: CHAUFFEUR,
    OPTIONS: OPTIONS, REGLEMENTS: REGLEMENTS,
    vehicule: (id) => VEHICULES.filter((v) => v.id === id)[0],
    reglement: (id) => REGLEMENTS.filter((x) => x.id === id)[0] || REGLEMENTS[0]
  };
})(window.SL);
