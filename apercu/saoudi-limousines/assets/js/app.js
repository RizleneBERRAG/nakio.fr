/* Saoudi Limousines · aperçu de l'application
   Le parcours : accueil → trajet et horaire → véhicule → prix → confirmation → suivi du chauffeur,
   puis de la course → reçu. À côté : l'espace chauffeur.
   Tout vit dans la page : aucune réservation, aucun paiement, aucune donnée envoyée. */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const INS = ' ';
  const borne = (v, a, b) => (v < a ? a : v > b ? b : v);
  const app = $('#app');
  const Plan = window.Plan;

  /* ---------- Les données d'exemple ---------- */
  const SERVICES = {
    aeroport: { titre: 'Transfert aéroport', court: 'Transfert aéroport', heure: 7 * 60 + 30 },
    evenement: { titre: 'Événement', court: 'Événement', heure: 19 * 60 + 30 },
    disposition: { titre: 'Mise à disposition', court: 'Mise à disposition', heure: 10 * 60 }
  };
  const VEHICULES = [
    { id: 'affaires', nom: 'Affaires', type: 'Berline', pax: 3, bag: 3, base: 25, km: 2.6, mini: 60, heure: 70 },
    { id: 'premiere', nom: 'Première', type: 'Berline de prestige', pax: 3, bag: 3, base: 45, km: 4.2, mini: 95, heure: 110 },
    { id: 'van', nom: 'Van', type: 'Van grand confort', pax: 7, bag: 7, base: 35, km: 3.4, mini: 80, heure: 90 }
  ];
  const DUREES = [2, 3, 4, 6, 8, 10];
  const PLAQUE = 'AB-123-CD';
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

  const etat = {
    service: 'aeroport', sens: 'vers', depart: null, arrivee: null, duree: 3,
    jour: 1, minutes: SERVICES.aeroport.heure, vol: '', vehicule: 'premiere',
    options: { calme: false, siege: false, volume: false, pancarte: false }, message: '', reglement: 'bord',
    course: null, derniere: null, modif: false
  };

  /* ---------- Les dates et les heures, à la française ---------- */
  const aujourdhui = new Date(); aujourdhui.setHours(12, 0, 0, 0);
  const JOURS = [];
  for (let i = 0; i < 14; i++) { const d = new Date(aujourdhui); d.setDate(d.getDate() + i); JOURS.push(d); }
  const fmtLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtSemaine = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });
  const fmtJour = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });
  const capitale = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const dateLongue = (d) => capitale(fmtLong.format(d).replace(/ 1 /, ' 1er '));
  const deux = (n) => String(n).padStart(2, '0');
  const heureTexte = (min) => Math.floor(min / 60) + INS + 'h' + INS + deux(min % 60);
  const heureHtml = (min) => '<span>' + Math.floor(min / 60) + '</span><i>h</i><span>' + deux(min % 60) + '</span>';
  const euros = (n) => n + INS + '€';
  const dureeTexte = (h) => (h >= 10 ? 'La journée (10' + INS + 'h)' : h + INS + 'heures');
  const kmTexte = (km) => (km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)) + INS + 'km';
  const minTexte = (m) => 'env.' + INS + (m < 20 ? Math.max(5, Math.round(m)) : Math.round(m / 5) * 5) + INS + 'min';
  const lieuHtml = (id) => { const l = Plan.lieu(id); return l ? l.nom + ' <small>' + l.sous + '</small>' : ''; };
  const vehicule = (id) => VEHICULES.filter((v) => v.id === id)[0];
  const reglement = (id) => REGLEMENTS.filter((x) => x.id === id)[0] || REGLEMENTS[0];
  const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // La pancarte n'a de sens qu'à la sortie d'un aéroport ou d'une gare.
  const pancartePossible = (depart) => { const l = depart ? Plan.lieu(depart) : null; return !!l && (l.g === 'aeroports' || l.g === 'gares'); };
  const optionsDe = (c) => OPTIONS.filter((o) => c.options && c.options[o.id] && (o.id !== 'pancarte' || pancartePossible(c.depart)));

  /* ---------- Le trajet et le prix ---------- */
  let memo = { cle: '', it: null };
  function trajet() {
    if (etat.service === 'disposition' || !etat.depart || !etat.arrivee) { return null; }
    const cle = etat.depart + '>' + etat.arrivee;
    if (memo.cle !== cle) { memo = { cle: cle, it: Plan.itineraire(etat.depart, etat.arrivee) }; }
    return memo.it;
  }
  function prix(v) {
    if (etat.service === 'disposition') { return v.heure * etat.duree; }
    const it = trajet(); if (!it) { return v.mini; }
    return Math.round(Math.max(v.mini, v.base + v.km * it.km) / 5) * 5;
  }

  /* ---------- La navigation entre les écrans ---------- */
  const RANG = { intro: 0, accueil: 1, trajet: 2, vehicule: 3, prix: 4, confirmation: 5, suivi: 6, recu: 7, chauffeur: 8 };
  let ecran = 'intro', pos = 0, feuille = null, apres = null;
  const entrer = {}, quitter = {};

  function montrer(nom, sens) {
    if (nom === ecran) { return; }
    const de = $('.ecran[data-ecran="' + ecran + '"]'), vers = $('.ecran[data-ecran="' + nom + '"]');
    if (!vers) { return; }
    if (quitter[ecran]) { quitter[ecran](); }
    vers.style.transition = 'none'; app.dataset.sens = sens; void vers.offsetWidth; vers.style.transition = '';
    de.classList.remove('est-actif'); de.classList.add('est-sortant');
    vers.classList.remove('est-sortant'); vers.classList.add('est-actif');
    setTimeout(() => de.classList.remove('est-sortant'), 460);
    const c = $('.contenu', vers); if (c && sens === 'avant') { c.scrollTop = 0; }
    ecran = nom; app.dataset.ecran = nom;
    $('#bulle').classList.remove('est-visible');
    if (entrer[nom]) { entrer[nom](); }
    // Un mot à dire une fois l'écran arrivé (une annulation, une mise à jour).
    if (apres) { const mot = apres; apres = null; setTimeout(() => dire(mot), 420); }
  }
  // Chaque entrée d'historique porte la marque de ce chargement de page.
  const SESSION = Date.now().toString(36);
  const marque = (nom, f) => (f ? { e: nom, i: pos, s: SESSION, f: f } : { e: nom, i: pos, s: SESSION });
  // Un écran ne s'affiche que s'il a de quoi se remplir.
  function possible(nom) {
    if (nom === 'confirmation' || nom === 'suivi') { return !!etat.course; }
    if (nom === 'recu') { return !!etat.derniere; }
    if (nom === 'vehicule' || nom === 'prix') { return !!(etat.depart && (etat.service === 'disposition' || etat.arrivee)); }
    return true;
  }
  function aller(nom, remplace, sens) {
    if (nom === ecran) { return; }
    montrer(nom, sens || (RANG[nom] < RANG[ecran] ? 'retour' : 'avant'));
    if (remplace) { history.replaceState(marque(nom), ''); } else { pos++; history.pushState(marque(nom), ''); }
  }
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

  /* ---------- Les feuilles (choix d'adresse, menu) ---------- */
  function ouvrirFeuille(id) {
    const f = $('#' + id); feuille = id; f.hidden = false;
    if (f.classList.contains('feuille--basse')) { const v = $('#voile'); v.hidden = false; void v.offsetWidth; v.classList.add('est-ouvert'); }
    void f.offsetWidth; f.classList.add('est-ouverte');
    pos++; history.pushState(marque(ecran, id), '');
  }
  function fermerFeuille(sansHistorique) {
    if (!feuille) { return; }
    const f = $('#' + feuille), v = $('#voile'); feuille = null;
    f.classList.remove('est-ouverte'); v.classList.remove('est-ouvert');
    setTimeout(() => { if (!f.classList.contains('est-ouverte')) { f.hidden = true; } if (!v.classList.contains('est-ouvert')) { v.hidden = true; } }, 480);
    if (document.activeElement && document.activeElement.blur) { document.activeElement.blur(); }
    if (!sansHistorique) { history.back(); }
  }

  let minuterie = 0;
  function dire(texte) {
    const b = $('#bulle'); b.textContent = texte; b.classList.add('est-visible');
    clearTimeout(minuterie); minuterie = setTimeout(() => b.classList.remove('est-visible'), 3200);
  }

  /* Faire glisser à la souris ce qui défile au doigt (pour l'ordinateur). */
  function glisser(el) {
    let x0 = 0, s0 = 0, actif = false, bouge = false;
    el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { return; } actif = true; bouge = false; x0 = e.clientX; s0 = el.scrollLeft; });
    window.addEventListener('pointermove', (e) => {
      if (!actif) { return; }
      const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k')) || 1, dx = (e.clientX - x0) / k;
      if (Math.abs(dx) > 4 && !bouge) { bouge = true; el.classList.add('se-tire'); }
      if (bouge) { el.scrollLeft = s0 - dx; }
    });
    window.addEventListener('pointerup', () => {
      if (!actif) { return; } actif = false;
      if (bouge) { setTimeout(() => el.classList.remove('se-tire'), 0); }
    });
    el.addEventListener('click', (e) => { if (bouge) { e.preventDefault(); e.stopPropagation(); bouge = false; } }, true);
    el.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  }

  /* ---------- Ouverture ---------- */
  function ouverture() {
    const chemin = $('#intro-seine'), lueur = $('#intro-lueur'), svg = chemin.ownerSVGElement;
    chemin.setAttribute('d', Plan.seineSvg(340, 170));
    const L = chemin.getTotalLength(), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t0 = 0;
    // Une lueur remonte le fleuve : la voiture, déjà.
    (function tour(t) {
      if (ecran !== 'intro') { return; }
      requestAnimationFrame(tour);
      if (!t0) { t0 = t; }
      const e = (t - t0) / 1000;
      if (e > 2.4 && !svg.classList.contains('est-trace')) { svg.classList.add('est-trace'); }
      const k = calme ? 0.62 : ((e - 2.4) / 9) % 1, p = chemin.getPointAtLength(L * (1 - Math.max(0, k)));
      lueur.setAttribute('cx', p.x); lueur.setAttribute('cy', p.y);
    })(performance.now());
    $('#entrer').addEventListener('click', () => aller('accueil', true));
  }

  /* ---------- Accueil ---------- */
  const carteAccueil = new Plan.Carte($('#plan-accueil'));
  entrer.accueil = () => {
    const h = new Date().getHours();
    $('#salut').textContent = h >= 18 || h < 5 ? 'Bonsoir.' : 'Bonjour.';
    const c = etat.course, p = $('#prochaine');
    p.hidden = !c; $('#gages').hidden = !!c;
    if (c) { $('#prochaine-detail').innerHTML = dateLongue(c.date) + ' à ' + heureTexte(c.minutes); }
    carteAccueil.ambiance(() => ({ h: 60, b: $('.accueil__feuille').offsetHeight }));
  };
  quitter.accueil = () => carteAccueil.arreter();

  function ouvrirService(s) {
    if (s !== etat.service) { etat.depart = null; etat.arrivee = null; etat.minutes = SERVICES[s].heure; etat.sens = 'vers'; }
    etat.service = s; etat.modif = false;
    majTrajet();
    aller('trajet');
  }

  /* ---------- Trajet et horaire ---------- */
  const regle = $('#regle'), PAS = 10;
  function libelles() {
    const s = etat.service, depuis = s === 'aeroport' && etat.sens === 'depuis';
    return {
      depart: depuis ? ['Aéroport', 'Choisir un aéroport'] : ['Prise en charge', 'Choisir une adresse'],
      arrivee: s === 'aeroport' ? (depuis ? ['Destination', 'Choisir une adresse'] : ['Aéroport', 'Choisir un aéroport'])
        : ['Lieu de l’événement', 'Choisir un lieu']
    };
  }
  function groupesPour(champ) {
    const s = etat.service, depuis = etat.sens === 'depuis';
    if (s === 'aeroport') { return (champ === 'depart') === depuis ? ['aeroports'] : ['paris', 'gares', 'lieux']; }
    if (s === 'evenement') { return champ === 'depart' ? ['paris', 'gares'] : ['lieux', 'paris']; }
    return ['paris', 'gares', 'aeroports'];
  }
  function majTrajet() {
    const s = etat.service, lib = libelles();
    $('#trajet-titre').textContent = SERVICES[s].titre;
    $('#sens').hidden = s !== 'aeroport';
    $$('#sens button').forEach((b) => { const on = b.dataset.sens === etat.sens; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#champ-arrivee').hidden = s === 'disposition';
    $('#itineraire').classList.toggle('est-seul', s === 'disposition');
    $('#bloc-duree').hidden = s !== 'disposition';
    $('#bloc-vol').hidden = s !== 'aeroport';
    ['depart', 'arrivee'].forEach((c) => {
      const v = $('#valeur-' + c), id = etat[c];
      $('#nom-' + c).textContent = lib[c][0];
      v.classList.toggle('est-vide', !id);
      v.innerHTML = id ? lieuHtml(id) : lib[c][1];
    });
    $$('#durees button').forEach((b) => b.classList.toggle('on', +b.dataset.h === etat.duree));
    $$('#jours .jour').forEach((b, i) => { b.classList.toggle('on', i === etat.jour); b.setAttribute('aria-pressed', i === etat.jour); });
    $('#date-affichee').textContent = dateLongue(JOURS[etat.jour]);
    afficherHeure();
    $('#vers-vehicule').disabled = !(etat.depart && (s === 'disposition' || etat.arrivee));
  }
  function afficherHeure() {
    $('#heure-affichee').innerHTML = heureHtml(etat.minutes);
    regle.setAttribute('aria-valuenow', etat.minutes); regle.setAttribute('aria-valuetext', heureTexte(etat.minutes));
  }
  function placerRegle(doux) { regle.scrollTo({ left: etat.minutes / 5 * PAS, behavior: doux ? 'smooth' : 'auto' }); }
  entrer.trajet = () => { majTrajet(); placerRegle(false); const j = $('#jours .jour.on'); if (j) { $('#jours').scrollLeft = Math.max(0, j.offsetLeft - 20 - 62); } };

  function construireTrajet() {
    // Les durées
    $('#durees').innerHTML = DUREES.map((h) => '<button type="button" data-h="' + h + '">' + (h >= 10 ? 'Journée' : h + INS + 'h') + '</button>').join('');
    $('#durees').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { etat.duree = +b.dataset.h; majTrajet(); } });
    // Les quatorze prochains jours
    $('#jours').innerHTML = JOURS.map((d, i) => '<button class="jour" type="button" data-j="' + i + '" aria-label="' + dateLongue(d) + '"><span>' + (i === 0 ? 'auj.' : fmtSemaine.format(d)) + '</span><strong>' + d.getDate() + '</strong></button>').join('');
    $('#jours').addEventListener('click', (e) => { const b = e.target.closest('.jour'); if (b) { etat.jour = +b.dataset.j; majTrajet(); } });
    glisser($('#jours'));
    // La règle des heures : un trait toutes les cinq minutes
    let traits = '';
    for (let i = 0; i < 288; i++) { traits += i % 12 === 0 ? '<i class="h" data-h="' + (i / 12) + INS + 'h"></i>' : i % 3 === 0 ? '<i class="q"></i>' : '<i></i>'; }
    $('#regle-piste').innerHTML = traits;
    let tic = 0;
    regle.addEventListener('scroll', () => {
      if (tic) { return; }
      tic = requestAnimationFrame(() => {
        tic = 0;
        const m = borne(Math.round(regle.scrollLeft / PAS), 0, 287) * 5;
        if (m !== etat.minutes && ecran === 'trajet') { etat.minutes = m; afficherHeure(); }
      });
    }, { passive: true });
    glisser(regle);
    regle.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 5 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -5 : 0;
      if (d) { e.preventDefault(); etat.minutes = borne(etat.minutes + d, 0, 1435); afficherHeure(); placerRegle(false); }
    });
    $$('.heure__pas').forEach((b) => b.addEventListener('click', () => {
      const pas = +b.dataset.pas, m = etat.minutes;
      etat.minutes = borne(pas > 0 ? Math.floor(m / 15) * 15 + 15 : Math.ceil(m / 15) * 15 - 15, 0, 1425);
      afficherHeure(); placerRegle(true);
    }));
    $('#sens').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.dataset.sens === etat.sens) { return; }
      etat.sens = b.dataset.sens; const d = etat.depart; etat.depart = etat.arrivee; etat.arrivee = d; majTrajet();
    });
    $('#vol').addEventListener('input', (e) => { etat.vol = e.target.value.trim().toUpperCase(); });
    $$('.champ').forEach((b) => b.addEventListener('click', () => ouvrirChoix(b.dataset.champ)));
    $('#vers-vehicule').addEventListener('click', () => aller('vehicule'));
  }

  /* ---------- Le choix d'une adresse ---------- */
  let champCourant = 'depart';
  const sansAccent = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/<[^>]+>/g, '');
  function listerAdresses(filtre) {
    const groupes = groupesPour(champCourant), autre = etat[champCourant === 'depart' ? 'arrivee' : 'depart'], f = sansAccent(filtre || '').trim();
    let html = '';
    groupes.forEach((g) => {
      const lignes = Plan.lieux.filter((l) => l.g === g && l.id !== autre && (!f || sansAccent(l.nom + ' ' + l.sous).indexOf(f) !== -1));
      if (!lignes.length) { return; }
      html += '<h3 class="groupe">' + Plan.groupes[g] + '</h3>';
      html += lignes.map((l) => '<button class="adresse" type="button" data-lieu="' + l.id + '"><span class="adresse__point"></span><span class="adresse__texte"><strong>' + l.nom + '</strong><span>' + l.sous + '</span></span></button>').join('');
    });
    $('#choix-liste').innerHTML = html || '<p class="vide">Aucune adresse d’exemple ne correspond. Dans l’application, la recherche trouvera toutes les adresses.</p>';
    $('#choix-liste').scrollTop = 0;
  }
  function ouvrirChoix(champ) {
    champCourant = champ;
    $('#choix-titre').textContent = libelles()[champ][0];
    $('#recherche').value = '';
    listerAdresses('');
    ouvrirFeuille('choix');
  }
  function construireChoix() {
    $('#recherche').addEventListener('input', (e) => listerAdresses(e.target.value));
    $('#choix-liste').addEventListener('click', (e) => {
      const b = e.target.closest('.adresse'); if (!b) { return; }
      etat[champCourant] = b.dataset.lieu; majTrajet(); fermerFeuille();
    });
  }

  /* ---------- Véhicule ---------- */
  function construireGamme() {
    $('#vitrine').innerHTML = VEHICULES.map((v) => '<div data-v="' + v.id + '">' + window.Vehicules.svg(v.id) + '</div>').join('');
    $('#gamme').innerHTML = VEHICULES.map((v) =>
      '<button class="gamme__ligne" type="button" role="radio" data-v="' + v.id + '" aria-checked="false">' +
      '<span class="gamme__puce"></span>' +
      '<span class="gamme__texte"><strong>' + v.nom + '</strong><span>' + v.pax + INS + 'passagers · ' + v.bag + INS + 'bagages</span></span>' +
      '<span class="gamme__prix"><strong></strong><span></span></span></button>').join('');
    $('#gamme').addEventListener('click', (e) => { const b = e.target.closest('.gamme__ligne'); if (b && b.dataset.v !== etat.vehicule) { etat.vehicule = b.dataset.v; majGamme(); } });
    $('#vers-prix').addEventListener('click', () => aller('prix'));
  }
  function majGamme() {
    const v = vehicule(etat.vehicule);
    $$('#gamme .gamme__ligne').forEach((b) => {
      const w = vehicule(b.dataset.v);
      b.setAttribute('aria-checked', b.dataset.v === etat.vehicule);
      $('.gamme__prix strong', b).textContent = euros(prix(w));
      $('.gamme__prix span', b).textContent = etat.service === 'disposition' ? euros(w.heure) + ' l’heure' : 'prix fixe';
    });
    $$('#vitrine > div').forEach((d) => {
      const on = d.dataset.v === etat.vehicule;
      if (!on && d.classList.contains('on')) { d.classList.add('sort'); setTimeout(() => d.classList.remove('sort'), 700); }
      d.classList.toggle('on', on);
    });
    $('#vitrine-nom').textContent = v.nom; $('#vitrine-type').textContent = v.type;
  }
  entrer.vehicule = majGamme;

  /* ---------- Prix ---------- */
  const cartePrix = new Plan.Carte($('#plan-prix'));
  function lignesRecap(c) {
    const v = vehicule(c.vehicule), depart = Plan.lieu(c.depart), arrivee = c.arrivee ? Plan.lieu(c.arrivee) : null, l = [];
    l.push(['Prise en charge', depart.nom + '<small>' + depart.sous + '</small>']);
    if (arrivee) { l.push(['Destination', arrivee.nom + '<small>' + arrivee.sous + '</small>']); }
    else { l.push(['Durée', dureeTexte(c.duree) + '<small>Votre chauffeur reste à votre disposition</small>']); }
    l.push(['Date', dateLongue(c.date) + '<small>à ' + heureTexte(c.minutes) + '</small>']);
    l.push(['Véhicule', v.nom + '<small>' + v.type + ' · ' + v.pax + INS + 'passagers</small>']);
    if (c.vol) { l.push(['Vol', c.vol]); }
    return l;
  }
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
  function majReglages() {
    const actives = optionsDe(etat), mot = etat.message.trim(), x = reglement(etat.reglement);
    $('#preferences-resume').innerHTML =
      (actives.length ? actives.map((o) => o.nom).join(' · ') : mot ? 'Un mot pour votre chauffeur' : 'Aucune pour l’instant') +
      '<small>' + (mot ? '«' + INS + echapper(mot) + INS + '»' : actives.length ? '' : 'Calme, siège enfant, mot pour le chauffeur…') + '</small>';
    $('#reglement-resume').innerHTML = x.nom + '<small>' + x.detail + '</small>';
    $$('#reglements .gamme__ligne').forEach((b) => b.setAttribute('aria-checked', b.dataset.reglement === etat.reglement));
  }
  function construireReglages() {
    $('#options').innerHTML = OPTIONS.map((o) =>
      '<label class="option" data-option="' + o.id + '"><span class="option__texte"><strong>' + o.nom + '</strong><span>' + o.detail + '</span></span>' +
      '<input type="checkbox" data-option="' + o.id + '"><span class="interrupteur" aria-hidden="true"></span></label>').join('');
    $('#options').addEventListener('change', (e) => { const i = e.target.closest('input[data-option]'); if (i) { etat.options[i.dataset.option] = i.checked; majReglages(); } });
    $('#message').addEventListener('input', (e) => { etat.message = e.target.value.replace(/\s+/g, ' '); majReglages(); });
    $('#ouvrir-preferences').addEventListener('click', () => {
      $$('#options input').forEach((i) => { i.checked = !!etat.options[i.dataset.option]; });
      $('#options .option[data-option="pancarte"]').hidden = !pancartePossible(etat.depart);
      $('#message').value = etat.message;
      $('#preferences .feuille__corps').scrollTop = 0;
      ouvrirFeuille('preferences');
    });
    $('#reglements').innerHTML = REGLEMENTS.map((x) =>
      '<button class="gamme__ligne" type="button" role="radio" data-reglement="' + x.id + '" aria-checked="false"><span class="gamme__puce"></span>' +
      '<span class="gamme__texte"><strong>' + x.nom + '</strong><span>' + x.detail + '</span></span></button>').join('');
    $('#reglements').addEventListener('click', (e) => {
      const b = e.target.closest('.gamme__ligne'); if (!b) { return; }
      etat.reglement = b.dataset.reglement; majReglages();
      setTimeout(() => { if (feuille === 'reglement') { fermerFeuille(); } }, 260);
    });
    $('#ouvrir-reglement').addEventListener('click', () => { majReglages(); ouvrirFeuille('reglement'); });
  }
  entrer.prix = () => {
    const c = courseEnCours(), it = trajet();
    $('#recap').innerHTML = lignesRecap(c).map((l) => '<div><dt>' + l[0] + '</dt><dd>' + l[1] + '</dd></div>').join('');
    $('#montant').innerHTML = c.prix + '<small>€</small>';
    majReglages();
    $('#prix-note').textContent = c.service === 'disposition' ? dureeTexte(c.duree) + ', connu avant de confirmer' : 'Connu avant de confirmer';
    $('#mesure').textContent = it ? kmTexte(it.km) + ' · ' + minTexte(it.min) : SERVICES.disposition.titre + ' · ' + dureeTexte(c.duree).toLowerCase();
    cartePrix.trajet(it, { depart: c.depart, marges: { h: 34, b: 56, g: 46, d: 46 } });
  };
  quitter.prix = () => cartePrix.arreter();

  /* ---------- Confirmation ---------- */
  function filHtml(c) {
    const d = Plan.lieu(c.depart), a = c.arrivee ? Plan.lieu(c.arrivee) : null;
    return '<div class="fil"><p>' + d.nom + '<small>' + d.sous + '</small></p>' +
      (a ? '<p>' + a.nom + '<small>' + a.sous + '</small></p>' : '<p>' + dureeTexte(c.duree) + '<small>Mise à disposition</small></p>') + '</div>';
  }
  function confirmer() {
    const c = courseEnCours(), ancienne = etat.modif ? etat.course : null;
    c.ref = ancienne ? ancienne.ref : 'SL-' + (1000 + Math.floor(Math.random() * 9000));
    etat.course = c; etat.modif = false;
    if (ancienne) { apres = 'Votre réservation est mise à jour.'; }
    aller('confirmation');
  }
  // Modifier : on rouvre le parcours avec les choix de la course réservée.
  function modifier() {
    const c = etat.course; if (!c) { return; }
    Object.assign(etat, {
      service: c.service, sens: c.sens, depart: c.depart, arrivee: c.arrivee, duree: c.duree, jour: Math.max(0, JOURS.indexOf(c.date)),
      minutes: c.minutes, vol: c.vol, vehicule: c.vehicule, options: Object.assign({}, c.options), message: c.message, reglement: c.reglement, modif: true
    });
    $('#vol').value = c.vol;
    majTrajet(); aller('trajet');
  }
  function demanderAnnulation() {
    const c = etat.course; if (!c) { return; }
    $('#annulation-texte').textContent = 'Votre course du ' + dateLongue(c.date).toLowerCase() + ' à ' + heureTexte(c.minutes) + ' sera annulée.';
    ouvrirFeuille('annulation');
  }
  function annuler() {
    etat.course = null; etat.modif = false;
    apres = 'Réservation annulée. Dans cet aperçu, rien n’avait été réservé.';
    versAccueil();
  }
  entrer.confirmation = () => {
    const c = etat.course; if (!c) { return; }
    const v = vehicule(c.vehicule), notes = optionsDe(c).map((o) => o.nom).concat(reglement(c.reglement).court);
    $('#carton').innerHTML =
      '<p class="carton__date">' + dateLongue(c.date) + '</p>' +
      '<p class="carton__heure">' + heureHtml(c.minutes) + '</p>' + filHtml(c) +
      '<p class="carton__notes">' + notes.join(' · ') + '</p>' +
      (c.message ? '<p class="carton__mot">«' + INS + echapper(c.message) + INS + '»</p>' : '') +
      '<div class="carton__bas"><div><span>Véhicule</span><strong>' + v.nom + '</strong></div>' +
      '<div><span>Prix fixe</span><strong>' + euros(c.prix) + '</strong></div>' +
      '<div><span>Référence</span><strong>' + c.ref + '</strong></div></div>';
    $('.confirmation .contenu').scrollTop = 0;
  };

  /* ---------- Suivi de l'arrivée du chauffeur ---------- */
  const carteSuivi = new Plan.Carte($('#plan-suivi')), ecranSuivi = $('.suivi');
  let phase = 'approche';
  const poserPhase = (p) => { phase = p; ecranSuivi.dataset.phase = p; };
  const allumer = (n) => $$('#graduation i').forEach((t, i) => t.classList.toggle('on', i < n));
  const graduer = (n) => { $('#graduation').innerHTML = new Array(n + 1).join('<i class="on"></i>'); };
  const margesSuivi = () => ({ h: 70, b: $('#suivi-feuille').offsetHeight });
  function finSuivi(bouton, mention) {
    $('#suivi-action').textContent = bouton;
    $('#suivi-mention').textContent = mention; $('#suivi-mention').hidden = !mention;
    $('#suivi-fin').hidden = false;
  }
  // Premier temps : le chauffeur approche du rendez-vous.
  entrer.suivi = () => {
    const c = etat.course; if (!c) { return; }
    const v = vehicule(c.vehicule), l = Plan.lieu(c.depart), ap = Plan.approche(c.depart, 8);
    poserPhase('approche'); $('#suivi-fin').hidden = true;
    $('#suivi-statut').textContent = 'Votre chauffeur est en route';
    $('#suivi-lieu').innerHTML = 'Rendez-vous : ' + l.nom;
    $('#suivi-vehicule').textContent = v.nom + ' · ' + PLAQUE;
    $('#suivi-min').textContent = ap.min;
    graduer(ap.min);
    carteSuivi.suivi(ap, {
      duree: 30, texte: 'Rendez-vous', marges: margesSuivi,
      surMinute: (reste) => {
        $('#suivi-min').textContent = Math.max(reste, 1); allumer(reste);
        if (reste <= 2 && reste > 0) { $('#suivi-statut').textContent = 'Votre chauffeur arrive'; }
      },
      surArrivee: () => {
        poserPhase('surplace');
        $('#suivi-statut').textContent = 'Votre chauffeur est arrivé';
        $('#suivi-lieu').innerHTML = 'Il vous attend : ' + l.nom;
        allumer(0);
        finSuivi('Monter à bord', 'Simulation : la course commence.');
      }
    });
  };
  // Second temps : la course elle-même, du rendez-vous à la destination.
  function monter() {
    const c = etat.course; if (!c) { return; }
    const it = c.arrivee ? Plan.itineraire(c.depart, c.arrivee) : null;
    $('#suivi-fin').hidden = true;
    if (!it) {
      // Mise à disposition : pas de destination, le chauffeur reste auprès du client.
      poserPhase('disposition');
      $('#suivi-statut').textContent = 'Votre chauffeur est à votre disposition';
      $('#suivi-lieu').innerHTML = 'Jusqu’à ' + heureTexte((c.minutes + c.duree * 60) % 1440) + ' · ' + dureeTexte(c.duree).toLowerCase();
      graduer(c.duree);
      finSuivi('Terminer la mise à disposition', 'Simulation : les heures passent en un instant.');
      return;
    }
    const d = Plan.lieu(c.arrivee), total = Math.max(2, Math.round(it.min)), fin = (Math.round((c.minutes + total) / 5) * 5) % 1440;
    let traits = 12;
    poserPhase('course');
    $('#suivi-statut').textContent = 'En route vers votre destination';
    $('#suivi-lieu').innerHTML = d.nom + '<br>Arrivée vers ' + heureTexte(fin);
    $('#suivi-min').textContent = total;
    graduer(12);
    carteSuivi.suivi({ trace: it.trace, min: total }, {
      duree: 24, texte: 'Destination', arrivee: true, enchaine: true, sMin: 4, marges: margesSuivi,
      surMinute: (reste) => { $('#suivi-min').textContent = Math.max(reste, 1); },
      surAvance: (k) => { const n = Math.ceil(12 * (1 - k) - 0.001); if (n !== traits) { traits = n; allumer(n); } },
      surArrivee: () => {
        poserPhase('arrivee');
        $('#suivi-statut').textContent = 'Vous êtes à destination';
        $('#suivi-lieu').innerHTML = d.nom + ', ' + d.sous;
        allumer(0);
        finSuivi('Voir le reçu', '');
      }
    });
  }
  function terminer() {
    const c = etat.course; if (!c) { return; }
    etat.derniere = c; etat.course = null; etat.modif = false;
    aller('recu', true);
  }
  quitter.suivi = () => carteSuivi.arreter();

  /* ---------- Reçu ---------- */
  // Le fil du trajet, en souvenir : le même tracé que sur le plan.
  function filSvg(it) {
    const pts = it.trace.pts, L = 300, H = 76, m = 9;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    pts.forEach((p) => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    const e = Math.min((L - 2 * m) / Math.max(x1 - x0, 0.01), (H - 2 * m) / Math.max(y1 - y0, 0.01));
    const ox = (L - (x1 - x0) * e) / 2, oy = (H - (y1 - y0) * e) / 2;
    const P = (p) => [((p.x - x0) * e + ox).toFixed(1), ((p.y - y0) * e + oy).toFixed(1)];
    const a = P(pts[0]), z = P(pts[pts.length - 1]);
    return '<svg class="ticket__fil" viewBox="0 0 ' + L + ' ' + H + '" aria-hidden="true"><path pathLength="1" d="M' + pts.map((p) => P(p).join(' ')).join(' L') + '"/>' +
      '<circle class="d" cx="' + a[0] + '" cy="' + a[1] + '" r="4.2"/><circle class="a" cx="' + z[0] + '" cy="' + z[1] + '" r="3.8"/></svg>';
  }
  entrer.recu = () => {
    const c = etat.derniere; if (!c) { return; }
    const v = vehicule(c.vehicule), it = c.arrivee ? Plan.itineraire(c.depart, c.arrivee) : null;
    const lignes = [
      it ? ['Trajet', kmTexte(it.km) + ' · ' + minTexte(it.min)] : ['Horaires', heureTexte(c.minutes) + ' à ' + heureTexte((c.minutes + c.duree * 60) % 1440)],
      ['Véhicule', v.nom + ' · ' + PLAQUE], ['Chauffeur', 'Alexandre'], ['Règlement', reglement(c.reglement).nom], ['Référence', c.ref]
    ];
    $('#recu-date').textContent = 'Course du ' + dateLongue(c.date).toLowerCase();
    $('#ticket').innerHTML = (it ? filSvg(it) : '') + filHtml(c) +
      '<dl class="ticket__lignes">' + lignes.map((l) => '<div><dt>' + l[0] + '</dt><dd>' + l[1] + '</dd></div>').join('') + '</dl>' +
      '<div class="prix prix--ticket"><div class="prix__texte"><p class="prix__nom">Prix fixe</p><p class="prix__note">Celui annoncé à la réservation</p></div>' +
      '<p class="prix__montant">' + c.prix + '<small>€</small></p></div>';
    $('#retour-course').textContent = c.arrivee ? 'Réserver le retour' : 'Réserver à nouveau';
    $('.recu .contenu').scrollTop = 0;
  };
  // Le retour : le même trajet à l'envers, à ajuster avant de confirmer.
  function reserverRetour() {
    const c = etat.derniere; if (!c) { return; }
    const retour = !!c.arrivee, soir = c.service === 'evenement', j = Math.max(0, JOURS.indexOf(c.date));
    Object.assign(etat, {
      service: c.service, sens: retour && c.service === 'aeroport' ? (c.sens === 'vers' ? 'depuis' : 'vers') : c.sens,
      depart: retour ? c.arrivee : c.depart, arrivee: retour ? c.depart : null, duree: c.duree,
      jour: soir ? j : Math.min(j + 1, JOURS.length - 1), minutes: soir ? Math.min(c.minutes + 180, 23 * 60 + 30) : c.minutes,
      vol: '', vehicule: c.vehicule, options: Object.assign({}, c.options, { pancarte: false }), message: '', reglement: c.reglement, modif: false
    });
    $('#vol').value = '';
    majTrajet(); aller('trajet', false, 'avant');
  }

  /* ---------- Espace chauffeur ---------- */
  const ETAPES = [
    { etat: 'À venir', bouton: 'Je pars vers le client' },
    { etat: 'En route vers le client', bouton: 'Je suis sur place' },
    { etat: 'Sur place', bouton: 'Client à bord' },
    { etat: 'Course en cours', bouton: 'Terminer la course' },
    { etat: 'Terminée', bouton: 'Course terminée' }
  ];
  let etape = 0;
  // La course montrée tant que rien n'est réservé : une soirée, pas un transfert aéroport,
  // pour que l'application ne paraisse pas faite pour les seuls aéroports.
  // Ses deux adresses sont contrôlées sur la carte de Waze.
  function courseDemo() {
    return {
      service: 'evenement', sens: 'vers', depart: 'montaigne', arrivee: 'vendome', duree: 3, date: JOURS[1], minutes: 20 * 60, vehicule: 'premiere', vol: '', prix: 0, ref: '',
      options: { calme: true, siege: false, volume: false, pancarte: false }, message: '', reglement: 'facture'
    };
  }
  // Le chauffeur voit la course réservée dans l'aperçu ; à défaut la dernière, sinon la course d'exemple.
  const courseChauffeur = () => etat.course || etat.derniere || courseDemo();
  // Le reste du programme du chauffeur : une course d'exemple de chaque type.
  const PROGRAMME = [
    { s: 'disposition', min: 10 * 60, titre: 'Mise à disposition, 3' + INS + 'heures', detail: 'Place Vendôme, Paris 1<sup>er</sup>' },
    { s: 'aeroport', min: 16 * 60, titre: 'Transfert aéroport', detail: 'Avenue George-V vers Paris-Orly' },
    { s: 'evenement', min: 20 * 60 + 15, titre: 'Événement', detail: 'Avenue Foch vers l’Opéra Garnier' }
  ];
  /* Le GPS du chauffeur : un vrai lien Waze (https://developers.google.com/waze/deeplinks).
     Sur un téléphone où Waze est installé, il ouvre l'application et lance le guidage ; sinon, la carte Waze du navigateur. */
  function lienWaze(id) {
    const p = Plan.gps(id);
    return p ? 'https://waze.com/ul?ll=' + p.lat.toFixed(5) + ',' + p.lon.toFixed(5) + '&navigate=yes' : '';
  }
  function gpsHtml(c) {
    // Le client d'abord ; une fois sur place, la destination. Rien pour une mise à disposition sans destination, ni course terminée.
    const versClient = etape <= 1, id = versClient ? c.depart : etape <= 3 ? c.arrivee : null, l = id ? Plan.lieu(id) : null;
    if (!l) { return ''; }
    // L'adresse est déjà écrite juste au-dessus : le bouton dit seulement vers qui le guidage part.
    const but = versClient ? 'Guidage vers le client' : 'Guidage vers la destination';
    return '<a class="gps" href="' + lienWaze(id) + '" target="_blank" rel="noopener noreferrer" aria-label="Ouvrir dans Waze : ' + but.toLowerCase() + ', ' + l.nom + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l6.5 16-6.5-3.6-6.5 3.6z"/></svg>' +
      '<span class="gps__texte"><strong>Ouvrir dans Waze</strong><span>' + but + '</span></span>' +
      '<svg class="gps__sortie" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7h8v8M17 7L7 17"/></svg></a>';
  }
  // Ce que le client a précisé en réservant arrive jusqu'au chauffeur.
  function notesHtml(c) {
    const n = optionsDe(c).map((o) => o.note).concat(reglement(c.reglement).note);
    return '<ul class="mission__notes">' + n.map((x) => '<li>' + x + '</li>').join('') + '</ul>' +
      (c.message ? '<p class="mission__mot">«' + INS + echapper(c.message) + INS + '»</p>' : '');
  }
  const CONTACT = '<div class="contact">' +
    '<button type="button" data-simule="Appel simulé : dans l’application, ce bouton appelle le client.">Appeler le client</button>' +
    '<button type="button" data-simule="Message simulé : dans l’application, ce bouton écrit au client.">Écrire au client</button></div>';
  function majMission() {
    const c = courseChauffeur(), v = vehicule(c.vehicule), e = ETAPES[etape];
    $('#mission').innerHTML =
      '<div class="mission__tete"><div><p class="mission__heure">' + heureHtml(c.minutes) + '</p><p class="mission__date">' + dateLongue(c.date) + '</p></div>' +
      '<p class="mission__etat">' + e.etat + '</p></div>' + filHtml(c) +
      '<p class="mission__infos">' + SERVICES[c.service].court + ' · ' + v.nom + (c.vol ? ' · Vol ' + c.vol : '') + '</p>' + notesHtml(c) + gpsHtml(c) +
      (etape < ETAPES.length - 1 ? CONTACT : '') +
      '<button class="bouton bouton--clair" type="button" id="mission-bouton"' + (etape === ETAPES.length - 1 ? ' disabled' : '') + '>' + e.bouton + '</button>';
  }
  /* Une course proposée au chauffeur : il accepte ou il refuse, le temps est compté. */
  const PROPOSEE = { min: 6 * 60 + 15, titre: 'Transfert aéroport', vehicule: 'Van', de: ['Saint-Germain-des-Prés', 'Paris 6<sup>e</sup>'], vers: ['Paris-Charles-de-Gaulle', 'Aéroport, Roissy-en-France'] };
  let demande = 'non', demandeAttente = 0, demandeTic = 0;
  const jourApres = (c, n) => { const d = new Date(c.date); d.setDate(d.getDate() + n); return fmtJour.format(d); };
  function fermerDemande() {
    clearTimeout(demandeAttente); clearInterval(demandeTic);
    const d = $('#demande'); d.classList.remove('est-ouverte');
    setTimeout(() => { if (!d.classList.contains('est-ouverte')) { d.hidden = true; } }, 600);
  }
  function proposer() {
    clearTimeout(demandeAttente);
    if (demande !== 'non' || !$('#dispo').checked) { return; }
    demandeAttente = setTimeout(() => {
      if (ecran !== 'chauffeur' || demande !== 'non' || !$('#dispo').checked) { return; }
      demande = 'ouverte';
      $('#demande-carte').innerHTML = '<p class="demande__nom">Course proposée</p>' +
        '<p class="demande__titre">' + PROPOSEE.titre + '<small>' + capitale(jourApres(courseChauffeur(), 2)) + ' à ' + heureTexte(PROPOSEE.min) + ' · ' + PROPOSEE.vehicule + '</small></p>' +
        '<div class="fil"><p>' + PROPOSEE.de[0] + '<small>' + PROPOSEE.de[1] + '</small></p><p>' + PROPOSEE.vers[0] + '<small>' + PROPOSEE.vers[1] + '</small></p></div>' +
        '<div class="graduation graduation--nuit" aria-hidden="true">' + new Array(13).join('<i class="on"></i>') + '</div>' +
        '<div class="demande__choix"><button class="bouton bouton--contour" type="button" data-demande="non">Refuser</button>' +
        '<button class="bouton bouton--clair" type="button" data-demande="oui">Accepter</button></div>';
      const d = $('#demande'); d.hidden = false; void d.offsetWidth; d.classList.add('est-ouverte');
      // Le temps de répondre : un trait s'éteint toutes les deux secondes.
      let reste = 12;
      demandeTic = setInterval(() => {
        reste--; $$('#demande-carte .graduation i').forEach((t, i) => t.classList.toggle('on', i < reste));
        if (reste <= 0) { repondre('expiree'); }
      }, 2000);
    }, 2600);
  }
  function repondre(rep) {
    if (demande !== 'ouverte') { return; }
    demande = rep; fermerDemande();
    if (rep === 'oui') {
      $('#suite').insertAdjacentHTML('beforeend', '<li><time>' + heureTexte(PROPOSEE.min) + '<small>' + jourApres(courseChauffeur(), 2) + '</small></time><p>' + PROPOSEE.titre +
        '<small>' + PROPOSEE.de[0] + ' vers ' + PROPOSEE.vers[0] + '</small></p></li>');
      dire('Course acceptée : elle rejoint votre programme.');
    } else if (rep === 'non') { dire('Course refusée. Dans l’application, elle est proposée à un autre chauffeur.'); }
    else { dire('Sans réponse, la course est proposée à un autre chauffeur.'); }
  }
  quitter.chauffeur = () => { if (demande === 'ouverte') { demande = 'non'; } fermerDemande(); };
  entrer.chauffeur = () => {
    etape = 0; majMission();
    demande = 'non'; $('#demande').hidden = true; $('#demande').classList.remove('est-ouverte'); proposer();
    // « Ensuite » : les deux autres types de course, plus tard le même jour, sinon le lendemain.
    const c = courseChauffeur(), jour = jourApres(c, 1);
    $('#suite').innerHTML = PROGRAMME.filter((p) => p.s !== c.service)
      .map((p) => ({ p: p, apres: p.min > c.minutes }))
      .sort((a, b) => (b.apres - a.apres) || (a.p.min - b.p.min))
      .map((x) => '<li><time>' + heureTexte(x.p.min) + (x.apres ? '' : '<small>' + jour + '</small>') + '</time><p>' + x.p.titre + '<small>' + x.p.detail + '</small></p></li>').join('');
    $('.chauffeur .contenu').scrollTop = 0;
  };
  function construireChauffeur() {
    $('#mission').addEventListener('click', (e) => {
      if (!e.target.closest('#mission-bouton') || etape >= ETAPES.length - 1) { return; }
      etape++; majMission();
      if (etape === 2) { dire('Dans l’application, le client est prévenu de votre arrivée.'); }
    });
    $('#dispo').addEventListener('change', (e) => {
      $('#dispo-detail').textContent = e.target.checked ? 'Vous recevez les nouvelles courses' : 'Vous ne recevez plus de nouvelles courses';
      // Indisponible : la course proposée se retire ; elle reviendra.
      if (e.target.checked) { proposer(); } else { if (demande === 'ouverte') { demande = 'non'; } fermerDemande(); }
    });
    $('#demande').addEventListener('click', (e) => { const b = e.target.closest('[data-demande]'); if (b) { repondre(b.dataset.demande); } });
  }

  /* ---------- Le menu ---------- */
  function majMenu() {
    const c = etat.course, d = etat.derniere, m = $('#menu-course');
    m.innerHTML = c
      ? '<span>Votre prochaine course</span><strong>' + dateLongue(c.date) + ' à ' + heureTexte(c.minutes) + '</strong><button class="bouton" type="button" id="menu-voir">Voir la réservation</button>'
      : d ? '<span>Votre dernière course</span><strong>' + dateLongue(d.date) + ', ' + Plan.lieu(d.depart).nom + '</strong><button class="bouton" type="button" id="menu-recu">Voir le reçu</button>'
        : '<span>Vos courses</span><strong>Aucune course réservée pour l’instant</strong>';
  }
  function construireMenu() {
    $('#ouvrir-menu').addEventListener('click', () => { majMenu(); $('.menu__apropos').open = false; ouvrirFeuille('menu'); });
    $('#voile').addEventListener('click', () => fermerFeuille());
    // Depuis le menu, on remplace l'entrée d'historique de la feuille par l'écran demandé.
    const depuisMenu = (nom) => { fermerFeuille(true); montrer(nom, 'avant'); history.replaceState(marque(nom), ''); };
    $('#menu-chauffeur').addEventListener('click', () => depuisMenu('chauffeur'));
    $('#menu-course').addEventListener('click', (e) => {
      if (e.target.closest('#menu-voir')) { depuisMenu('confirmation'); } else if (e.target.closest('#menu-recu')) { depuisMenu('recu'); }
    });
    $('#menu-recommencer').addEventListener('click', () => {
      etat.course = null; etat.derniere = null; etat.modif = false; etat.depart = null; etat.arrivee = null; etat.vol = ''; $('#vol').value = '';
      etat.options = { calme: false, siege: false, volume: false, pancarte: false }; etat.message = ''; etat.reglement = 'bord'; $('#message').value = '';
      fermerFeuille(); setTimeout(() => { entrer.accueil(); dire('L’aperçu est remis à zéro.'); }, 60);
    });
  }

  /* ---------- Le cadre de téléphone, sur ordinateur ---------- */
  function echelle() {
    const grand = matchMedia('(min-width: 880px) and (min-height: 540px)').matches;
    document.documentElement.style.setProperty('--k', grand ? Math.min(1, (window.innerHeight - 56) / 868).toFixed(4) : '1');
  }

  /* ---------- Mise en route ---------- */
  function demarrer() {
    echelle();
    history.replaceState(marque('intro'), '');
    construireTrajet(); construireChoix(); construireGamme(); construireReglages(); construireChauffeur(); construireMenu();
    majTrajet();
    ouverture();

    app.addEventListener('click', (e) => {
      const t = e.target.closest('[data-service],[data-retour],[data-accueil],[data-fermer],[data-simule]');
      if (!t) { return; }
      if (t.dataset.service) { ouvrirService(t.dataset.service); }
      else if (t.hasAttribute('data-retour')) { history.back(); }
      else if (t.hasAttribute('data-accueil')) { versAccueil(); }
      else if (t.hasAttribute('data-fermer')) { fermerFeuille(); }
      else if (t.dataset.simule) { dire(t.dataset.simule); }
    });
    $('#confirmer').addEventListener('click', confirmer);
    $('#modifier').addEventListener('click', modifier);
    $('#annuler').addEventListener('click', demanderAnnulation);
    $('#annulation-oui').addEventListener('click', annuler);
    $('#suivre').addEventListener('click', () => aller('suivi'));
    $('#suivi-action').addEventListener('click', () => { if (phase === 'surplace') { monter(); } else if (phase === 'disposition' || phase === 'arrivee') { terminer(); } });
    $('#retour-course').addEventListener('click', reserverRetour);
    $('#recu-chauffeur').addEventListener('click', () => aller('chauffeur'));
    $('#prochaine').addEventListener('click', () => aller('confirmation'));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && feuille) { fermerFeuille(); } });

    let attente = 0;
    window.addEventListener('resize', () => {
      echelle(); clearTimeout(attente);
      attente = setTimeout(() => { [carteAccueil, cartePrix, carteSuivi].forEach((c) => c.redessiner()); if (ecran === 'trajet') { placerRegle(false); } }, 120);
    });
    if (document.fonts && document.fonts.ready) {
      Promise.all([document.fonts.load('italic 12px Newsreader'), document.fonts.load('500 12px Jost')]).then(() => [carteAccueil, cartePrix, carteSuivi].forEach((c) => c.redessiner())).catch(() => {});
    }
  }

  demarrer();
})();
