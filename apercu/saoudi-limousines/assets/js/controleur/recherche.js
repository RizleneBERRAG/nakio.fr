/* Saoudi Limousines · aperçu de l'application
   CONTRÔLEUR · Le choix d'une adresse : il ouvre la feuille pour un champ (départ ou destination),
   lance la recherche à mesure qu'on tape (modele/adresses.js), fait afficher la liste (vue/choix.js),
   puis pose l'adresse choisie dans la réservation. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$;
  const R = SL.modele.reservation, A = SL.modele.adresses, V = SL.vue, nav = SL.controleur.navigation;

  // Le champ en cours de choix : « depart » ou « arrivee ».
  let champ = 'depart';
  const groupes = () => R.groupesPour(champ);
  // L'aéroport d'un transfert se choisit dans une courte liste ; tout le reste passe par la vraie recherche.
  const recherche = () => groupes().join() !== 'aeroports';
  // L'adresse de l'autre champ : on ne la propose pas deux fois.
  const autre = () => R.etat[champ === 'depart' ? 'arrivee' : 'depart'];

  // Sans recherche en cours : les adresses déjà choisies pendant la visite, puis les lieux d'exemple.
  function listerExemples(filtre, panne, tete) {
    const sauf = autre();
    let exemples = A.exemples(groupes(), filtre, sauf);
    if (!exemples.length && panne) { exemples = A.exemples(groupes(), '', sauf); }
    V.choix.montrerExemples({
      recherche: recherche(), panne: panne, tete: tete,
      dernieres: filtre || !recherche() ? [] : A.dernieres(sauf), exemples: exemples
    });
  }
  function chercher(texte) {
    const q = A.normaliser(texte);
    A.arreter();
    if (!recherche() || q.length < 3) { listerExemples(texte.trim(), false); return; }
    // Un hôtel de la liste s'affiche tout de suite ; les adresses le rejoignent quand le service répond.
    const h = A.hotelsPour(q, autre());
    if (h.length) { A.retenir(h); V.choix.montrerTrouvees(h, true); }
    V.choix.attendre();
    A.chercher(q, (resultats) => {
      if (!resultats) {
        // Le service est en panne : les hôtels de la liste restent trouvables, les lieux d'exemple aussi.
        const hotels = A.hotelsPour(q, autre()); A.retenir(hotels);
        listerExemples(q, true, hotels);
        return;
      }
      const r = A.classer(q, resultats, autre());
      if (r.lieux.length) { V.choix.montrerTrouvees(r.lieux, r.avecHotels); }
      else { V.choix.montrerAucune(q, A.exemples(groupes(), q, autre())); }
    });
  }
  function ouvrir(c) {
    champ = c;
    V.choix.ouvrir(V.trajet.libelles(R.etat)[champ][0], recherche());
    A.arreter(); listerExemples('', false);
    nav.ouvrirFeuille('choix');
  }
  function choisir(id) {
    if (!A.choisir(id)) { return; }
    A.arreter();
    R.poserLieu(champ, id);
    SL.controleur.reservation.majTrajet();
    nav.fermerFeuille();
  }

  function demarrer() {
    const saisie = $('#recherche');
    saisie.addEventListener('input', (e) => chercher(e.target.value));
    // « Rechercher » sur le clavier du téléphone : le clavier se range, les résultats restent.
    saisie.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); saisie.blur(); } });
    $('#choix-liste').addEventListener('click', (e) => { const b = e.target.closest('.adresse'); if (b) { choisir(b.dataset.lieu); } });
  }

  SL.controleur.recherche = { demarrer: demarrer, ouvrir: ouvrir };
})(window.SL);
