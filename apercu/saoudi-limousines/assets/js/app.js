/* Saoudi Limousines · aperçu de l'application
   Le parcours : accueil → trajet et horaire → véhicule → prix → confirmation → suivi.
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

  const etat = {
    service: 'aeroport', sens: 'vers', depart: null, arrivee: null, duree: 3,
    jour: 1, minutes: SERVICES.aeroport.heure, vol: '', vehicule: 'premiere', course: null
  };

  /* ---------- Les dates et les heures, à la française ---------- */
  const aujourdhui = new Date(); aujourdhui.setHours(12, 0, 0, 0);
  const JOURS = [];
  for (let i = 0; i < 14; i++) { const d = new Date(aujourdhui); d.setDate(d.getDate() + i); JOURS.push(d); }
  const fmtLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtSemaine = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });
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
  const RANG = { intro: 0, accueil: 1, trajet: 2, vehicule: 3, prix: 4, confirmation: 5, suivi: 6, chauffeur: 7 };
  let ecran = 'intro', pos = 0, feuille = null;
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
  }
  // Chaque entrée d'historique porte la marque de ce chargement de page.
  const SESSION = Date.now().toString(36);
  const marque = (nom, f) => (f ? { e: nom, i: pos, s: SESSION, f: f } : { e: nom, i: pos, s: SESSION });
  // Un écran ne s'affiche que s'il a de quoi se remplir.
  function possible(nom) {
    if (nom === 'confirmation') { return !!etat.course; }
    if (nom === 'vehicule' || nom === 'prix') { return !!(etat.depart && (etat.service === 'disposition' || etat.arrivee)); }
    return true;
  }
  function aller(nom, remplace) {
    if (nom === ecran) { return; }
    montrer(nom, RANG[nom] < RANG[ecran] ? 'retour' : 'avant');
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
    if (id === 'menu') { const v = $('#voile'); v.hidden = false; void v.offsetWidth; v.classList.add('est-ouvert'); }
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
    etat.service = s;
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
      vol: etat.service === 'aeroport' ? etat.vol : '', prix: prix(v), km: it ? it.km : 0, min: it ? it.min : 0
    };
  }
  entrer.prix = () => {
    const c = courseEnCours(), it = trajet();
    $('#recap').innerHTML = lignesRecap(c).map((l) => '<div><dt>' + l[0] + '</dt><dd>' + l[1] + '</dd></div>').join('');
    $('#montant').innerHTML = c.prix + '<small>€</small>';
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
    const c = courseEnCours();
    c.ref = 'SL-' + (1000 + Math.floor(Math.random() * 9000));
    etat.course = c;
    aller('confirmation');
  }
  entrer.confirmation = () => {
    const c = etat.course; if (!c) { return; }
    const v = vehicule(c.vehicule);
    $('#carton').innerHTML =
      '<p class="carton__date">' + dateLongue(c.date) + '</p>' +
      '<p class="carton__heure">' + heureHtml(c.minutes) + '</p>' + filHtml(c) +
      '<div class="carton__bas"><div><span>Véhicule</span><strong>' + v.nom + '</strong></div>' +
      '<div><span>Prix fixe</span><strong>' + euros(c.prix) + '</strong></div>' +
      '<div><span>Référence</span><strong>' + c.ref + '</strong></div></div>';
    $('.confirmation .contenu').scrollTop = 0;
  };

  /* ---------- Suivi de l'arrivée du chauffeur ---------- */
  const carteSuivi = new Plan.Carte($('#plan-suivi'));
  entrer.suivi = () => {
    const c = etat.course || courseDemo(), v = vehicule(c.vehicule), l = Plan.lieu(c.depart), ap = Plan.approche(c.depart, 8);
    const ecr = $('.suivi'), grad = $('#graduation');
    ecr.classList.remove('est-arrive'); $('#suivi-fin').hidden = true;
    $('#suivi-statut').textContent = 'Votre chauffeur est en route';
    $('#suivi-lieu').innerHTML = 'Rendez-vous : ' + l.nom;
    $('#suivi-vehicule').textContent = v.nom + ' · ' + PLAQUE;
    $('#suivi-min').textContent = ap.min;
    grad.innerHTML = new Array(ap.min + 1).join('<i class="on"></i>');
    carteSuivi.suivi(ap, {
      duree: 38, texte: 'Rendez-vous',
      marges: () => ({ h: 70, b: $('#suivi-feuille').offsetHeight }),
      surMinute: (reste) => {
        $('#suivi-min').textContent = Math.max(reste, 1);
        $$('i', grad).forEach((t, i) => t.classList.toggle('on', i < reste));
        if (reste <= 2 && reste > 0) { $('#suivi-statut').textContent = 'Votre chauffeur arrive'; }
      },
      surArrivee: () => {
        ecr.classList.add('est-arrive');
        $('#suivi-statut').textContent = 'Votre chauffeur est arrivé';
        $('#suivi-lieu').innerHTML = 'Il vous attend : ' + l.nom;
        $$('i', grad).forEach((t) => t.classList.remove('on'));
        $('#suivi-fin').hidden = false;
      }
    });
  };
  quitter.suivi = () => carteSuivi.arreter();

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
    return { service: 'evenement', sens: 'vers', depart: 'montaigne', arrivee: 'vendome', duree: 3, date: JOURS[1], minutes: 20 * 60, vehicule: 'premiere', vol: '', prix: 0, ref: '' };
  }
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
  function majMission() {
    const c = etat.course || courseDemo(), v = vehicule(c.vehicule), e = ETAPES[etape];
    $('#mission').innerHTML =
      '<div class="mission__tete"><div><p class="mission__heure">' + heureHtml(c.minutes) + '</p><p class="mission__date">' + dateLongue(c.date) + '</p></div>' +
      '<p class="mission__etat">' + e.etat + '</p></div>' + filHtml(c) +
      '<p class="mission__infos">' + SERVICES[c.service].court + ' · ' + v.nom + (c.vol ? ' · Vol ' + c.vol : '') + '</p>' + gpsHtml(c) +
      '<button class="bouton bouton--clair" type="button" id="mission-bouton"' + (etape === ETAPES.length - 1 ? ' disabled' : '') + '>' + e.bouton + '</button>';
  }
  entrer.chauffeur = () => {
    etape = 0; majMission();
    // « Ensuite » : les deux autres types de course, plus tard le même jour, sinon le lendemain.
    const c = etat.course || courseDemo(), lendemain = new Date(c.date); lendemain.setDate(lendemain.getDate() + 1);
    const jour = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }).format(lendemain);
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
    $('#dispo').addEventListener('change', (e) => { $('#dispo-detail').textContent = e.target.checked ? 'Vous recevez les nouvelles courses' : 'Vous ne recevez plus de nouvelles courses'; });
  }

  /* ---------- Le menu ---------- */
  function majMenu() {
    const c = etat.course, m = $('#menu-course');
    m.innerHTML = c
      ? '<span>Votre prochaine course</span><strong>' + dateLongue(c.date) + ' à ' + heureTexte(c.minutes) + '</strong><button class="bouton" type="button" id="menu-voir">Voir la réservation</button>'
      : '<span>Vos courses</span><strong>Aucune course réservée pour l’instant</strong>';
  }
  function construireMenu() {
    $('#ouvrir-menu').addEventListener('click', () => { majMenu(); $('.menu__apropos').open = false; ouvrirFeuille('menu'); });
    $('#voile').addEventListener('click', () => fermerFeuille());
    // Depuis le menu, on remplace l'entrée d'historique de la feuille par l'écran demandé.
    const depuisMenu = (nom) => { fermerFeuille(true); montrer(nom, 'avant'); history.replaceState(marque(nom), ''); };
    $('#menu-chauffeur').addEventListener('click', () => depuisMenu('chauffeur'));
    $('#menu-course').addEventListener('click', (e) => { if (e.target.closest('#menu-voir')) { depuisMenu('confirmation'); } });
    $('#menu-recommencer').addEventListener('click', () => {
      etat.course = null; etat.depart = null; etat.arrivee = null; etat.vol = ''; $('#vol').value = '';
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
    construireTrajet(); construireChoix(); construireGamme(); construireChauffeur(); construireMenu();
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
    $('#suivre').addEventListener('click', () => aller('suivi'));
    $('#vers-chauffeur').addEventListener('click', () => aller('chauffeur'));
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
