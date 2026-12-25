/* Saoudi Limousines · aperçu de l'application
   MODÈLE · La réservation : l'état de la course en préparation, le calcul du trajet et du prix,
   puis la course réservée et la dernière course faite.
   Tout vit dans la page : aucune réservation réelle, aucun paiement, rien d'enregistré.
   Une vue lit cet état ; seules les fonctions de ce fichier le modifient. */
(function (SL) {
  'use strict';

  const borne = SL.outils.borne, Plan = SL.modele.plan;
  const SERVICES = SL.modele.catalogue.SERVICES, OPTIONS = SL.modele.catalogue.OPTIONS, LOIN = SL.modele.catalogue.LOIN;
  const vehicule = SL.modele.catalogue.vehicule;

  /* ---------- Les quatorze prochains jours : ceux que l'aperçu propose ---------- */
  const aujourdhui = new Date(); aujourdhui.setHours(12, 0, 0, 0);
  const JOURS = [];
  for (let i = 0; i < 14; i++) { const d = new Date(aujourdhui); d.setDate(d.getDate() + i); JOURS.push(d); }

  /* ---------- L'état ---------- */
  const etat = {
    service: 'aeroport', sens: 'vers', depart: null, arrivee: null, duree: 3,
    jour: 1, minutes: SERVICES.aeroport.heure, vol: '', vehicule: 'premiere',
    options: { calme: false, siege: false, volume: false, pancarte: false }, message: '', reglement: 'bord',
    course: null, derniere: null, modif: false
  };

  /* ---------- Les règles ---------- */
  // Les adresses proposées pour un champ dépendent du type de course et du sens du transfert.
  function groupesPour(champ) {
    const s = etat.service, depuis = etat.sens === 'depuis';
    if (s === 'aeroport') { return (champ === 'depart') === depuis ? ['aeroports'] : ['paris', 'gares', 'lieux']; }
    if (s === 'evenement') { return champ === 'depart' ? ['paris', 'gares'] : ['lieux', 'paris']; }
    return ['paris', 'gares', 'aeroports'];
  }
  // La pancarte n'a de sens qu'à la sortie d'un aéroport ou d'une gare (d'exemple, ou trouvés par la recherche).
  const pancartePossible = (depart) => { const l = depart ? Plan.lieu(depart) : null; return !!l && (l.g === 'aeroports' || l.g === 'gares' || !!l.accueil); };
  // Les préférences retenues pour une course (ou pour la course en préparation).
  const optionsDe = (c) => OPTIONS.filter((o) => c.options && c.options[o.id] && (o.id !== 'pancarte' || pancartePossible(c.depart)));
  // De quoi passer au choix du véhicule : un départ, et une destination sauf pour une mise à disposition.
  const complet = () => !!(etat.depart && (etat.service === 'disposition' || etat.arrivee));

  /* ---------- Le trajet et le prix ---------- */
  let memo = { cle: '', it: null };
  function trajet() {
    if (etat.service === 'disposition' || !etat.depart || !etat.arrivee) { return null; }
    const cle = etat.depart + '>' + etat.arrivee;
    if (memo.cle !== cle) { memo = { cle: cle, it: Plan.itineraire(etat.depart, etat.arrivee) }; }
    return memo.it;
  }
  // Le prix d'un véhicule pour la course en préparation. Mise à disposition : le prix à l'heure, fois
  // la durée. Trajet : la prise en charge plus le kilométrage, jamais sous le minimum, arrondi à 5 €.
  // Longue distance : « null », la demande part en devis.
  function prix(v) {
    if (etat.service === 'disposition') { return v.heure * etat.duree; }
    const it = trajet(); if (!it) { return v.mini; }
    if (it.km > LOIN) { return null; }
    return Math.round(Math.max(v.mini, v.base + v.km * it.km) / 5) * 5;
  }
  // La course telle qu'elle serait réservée maintenant.
  function courseEnCours() {
    const it = trajet(), v = vehicule(etat.vehicule);
    return {
      service: etat.service, sens: etat.sens, depart: etat.depart, arrivee: etat.service === 'disposition' ? null : etat.arrivee,
      duree: etat.duree, date: JOURS[etat.jour], minutes: etat.minutes, vehicule: etat.vehicule,
      vol: etat.service === 'aeroport' ? etat.vol : '', prix: prix(v), km: it ? it.km : 0, min: it ? it.min : 0,
      options: Object.assign({}, etat.options, { pancarte: etat.options.pancarte && pancartePossible(etat.depart) }),
      message: etat.message.trim(), reglement: etat.reglement
    };
  }

  /* ---------- Ce qui change l'état ---------- */
  function choisirService(s) {
    if (s !== etat.service) { etat.depart = null; etat.arrivee = null; etat.minutes = SERVICES[s].heure; etat.sens = 'vers'; }
    etat.service = s; etat.modif = false;
  }
  // Inverser le sens d'un transfert : le départ et la destination changent de place.
  function inverserSens(sens) { etat.sens = sens; const d = etat.depart; etat.depart = etat.arrivee; etat.arrivee = d; }
  function poserLieu(champ, id) { etat[champ] = id; }
  // Les réglages simples : la durée, le jour, l'heure, le vol, le véhicule, le mot au chauffeur, le règlement.
  function regler(valeurs) { Object.assign(etat, valeurs); }
  function reglerOption(id, oui) { etat.options[id] = oui; }
  function decalerHeure(d) { etat.minutes = borne(etat.minutes + d, 0, 1435); }
  // Au quart d'heure suivant (sens > 0) ou précédent.
  function quartDHeure(sens) {
    const m = etat.minutes;
    etat.minutes = borne(sens > 0 ? Math.floor(m / 15) * 15 + 15 : Math.ceil(m / 15) * 15 - 15, 0, 1425);
  }
  // Confirmer : la course en préparation devient la course réservée. Une modification garde sa référence.
  function confirmer() {
    const c = courseEnCours(), ancienne = etat.modif ? etat.course : null;
    if (c.prix === null) { return { devis: true }; }
    c.ref = ancienne ? ancienne.ref : 'SL-' + (1000 + Math.floor(Math.random() * 9000));
    etat.course = c; etat.modif = false;
    return { devis: false, miseAJour: !!ancienne };
  }
  // Modifier : on rouvre le parcours avec les choix de la course réservée.
  function reprendre() {
    const c = etat.course; if (!c) { return false; }
    Object.assign(etat, {
      service: c.service, sens: c.sens, depart: c.depart, arrivee: c.arrivee, duree: c.duree, jour: Math.max(0, JOURS.indexOf(c.date)),
      minutes: c.minutes, vol: c.vol, vehicule: c.vehicule, options: Object.assign({}, c.options), message: c.message, reglement: c.reglement, modif: true
    });
    return true;
  }
  function annuler() { etat.course = null; etat.modif = false; }
  // La course est faite : elle devient la dernière course, celle du reçu.
  function terminer() {
    const c = etat.course; if (!c) { return false; }
    etat.derniere = c; etat.course = null; etat.modif = false;
    return true;
  }
  // Le retour : le même trajet à l'envers, à ajuster avant de confirmer.
  function preparerRetour() {
    const c = etat.derniere; if (!c) { return false; }
    const retour = !!c.arrivee, soir = c.service === 'evenement', j = Math.max(0, JOURS.indexOf(c.date));
    Object.assign(etat, {
      service: c.service, sens: retour && c.service === 'aeroport' ? (c.sens === 'vers' ? 'depuis' : 'vers') : c.sens,
      depart: retour ? c.arrivee : c.depart, arrivee: retour ? c.depart : null, duree: c.duree,
      jour: soir ? j : Math.min(j + 1, JOURS.length - 1), minutes: soir ? Math.min(c.minutes + 180, 23 * 60 + 30) : c.minutes,
      vol: '', vehicule: c.vehicule, options: Object.assign({}, c.options, { pancarte: false }), message: '', reglement: c.reglement, modif: false
    });
    return true;
  }
  function remettreAZero() {
    etat.course = null; etat.derniere = null; etat.modif = false; etat.depart = null; etat.arrivee = null; etat.vol = '';
    etat.options = { calme: false, siege: false, volume: false, pancarte: false }; etat.message = ''; etat.reglement = 'bord';
  }

  SL.modele.reservation = {
    JOURS: JOURS, etat: etat,
    groupesPour: groupesPour, pancartePossible: pancartePossible, optionsDe: optionsDe, complet: complet,
    trajet: trajet, prix: prix, courseEnCours: courseEnCours,
    choisirService: choisirService, inverserSens: inverserSens, poserLieu: poserLieu, regler: regler, reglerOption: reglerOption,
    decalerHeure: decalerHeure, quartDHeure: quartDHeure,
    confirmer: confirmer, reprendre: reprendre, annuler: annuler, terminer: terminer, preparerRetour: preparerRetour,
    remettreAZero: remettreAZero
  };
})(window.SL);
