/* « La tournée » · la page des tarifs : son tapis de travail (repris de l'ébauche E « Le tapis », 11/12/2026).
   Un seul écran. Chaque pièce posée sur le tapis est un bouton : on la survole ou on la touche,
   la lumière se pose dessus et sa prestation s'écrit à côté, avec les tarifs de son dépliant. */
(function () {
  'use strict';

  var html = document.documentElement;
  var scene = document.getElementById('scene');
  var vu = scene.querySelector('.vu');
  var imgL = document.getElementById('tapis-l'), imgP = document.getElementById('tapis-p');
  var boite = document.getElementById('objets');
  var repos = document.getElementById('repos'), fiche = document.getElementById('fiche');
  var bloc = fiche.querySelector('.bloc');
  var illus = scene.querySelector('.illus');
  var el = { sur: document.getElementById('f-sur'), titre: document.getElementById('f-titre'), texte: document.getElementById('f-texte'), prix: document.getElementById('f-prix'), note: document.getElementById('f-note') };
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var survol = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* Chaque pièce : où elle se trouve dans l'image large (l) et dans l'image en hauteur (p), en pixels de l'image,
     et ce que dit son dépliant 2027. */
  var MO = 'Main-d’œuvre, hors pièces.';
  var PIECES = {
    freins: { nom: 'Freinage', sur: 'Freinage', titre: 'Plaquettes, disques, purge.', l: [710, 115, 473, 646], p: [86, 553, 624, 420],
      prix: [['Plaquettes avant', 'à partir de 80 €'], ['Plaquettes arrière', 'à partir de 90 €'], ['Disques + plaquettes avant', 'à partir de 140 €'], ['Disques + plaquettes arrière', 'à partir de 150 €'], ['Purge de freins', '80 €']] },
    revision: { nom: 'Révision', sur: 'Forfaits révision', titre: 'La révision, sans bouger de chez vous.', l: [1225, 227, 484, 449], p: [854, 530, 557, 437],
      prix: [['Petite révision', 'à partir de 130 €'], ['Révision intermédiaire', 'à partir de 170 €'], ['Grande révision', 'à partir de 220 €']],
      note: 'Forfaits pièces (filtres, huile…) hors main-d’œuvre. Main-d’œuvre mécanique : 90 € TTC / heure.' },
    batterie: { nom: 'Batterie', sur: 'Mécanique courante', titre: 'La batterie.', l: [1795, 230, 417, 446], p: [163, 1013, 480, 340],
      prix: [['Batterie', 'à partir de 60 €']], note: MO },
    bougies: { nom: 'Bougies', sur: 'Mécanique courante', titre: 'Les bougies.', l: [2294, 288, 336, 327], p: [858, 1032, 501, 302],
      prix: [['Bougies d’allumage (essence)', 'à partir de 50 €'], ['Bougies de préchauffage (diesel)', 'à partir de 70 €']], note: MO },
    diagnostic: { nom: 'Diagnostic', sur: 'Diagnostic', titre: 'Voyant allumé ? Perte de puissance ? Défaut moteur ?', l: [676, 874, 415, 513], p: [163, 1378, 470, 407],
      texte: 'Lecture et analyse des codes défauts, contrôle des valeurs réelles, recherche de panne, avec du matériel professionnel.',
      prix: [['Diagnostic et recherche de panne', '70 € / heure'], ['Temps supplémentaire', '70 € / heure']] },
    amortisseurs: { nom: 'Amortisseurs', sur: 'Mécanique courante', titre: 'Les amortisseurs.', l: [1129, 1033, 574, 181], p: [745, 1468, 691, 173],
      prix: [['Amortisseurs avant', 'à partir de 270 €'], ['Amortisseurs arrière', 'à partir de 130 €']], note: MO },
    alternateur: { nom: 'Alternateur', sur: 'Mécanique courante', titre: 'Démarreur ou alternateur.', l: [1743, 912, 334, 398], p: [169, 1833, 426, 393],
      prix: [['Démarreur ou alternateur', 'à partir de 160 €']], note: MO },
    pneus: { nom: 'Pneus', sur: 'Pneumatiques', titre: 'Le montage des pneus.', l: [2112, 806, 557, 580], p: [768, 1704, 598, 609],
      prix: [['Pneumatiques', 'à partir de 40 €']], note: 'Montage, équilibrage, permutation des 4 roues, remplacement de valves.' }
  };
  var ORDRE = ['freins', 'revision', 'batterie', 'bougies', 'diagnostic', 'amortisseurs', 'alternateur', 'pneus'];
  var SECTEUR = { sur: 'Secteur', titre: 'Kris se déplace chez vous.',
    texte: 'Dans un rayon de 50 km autour d’Ayse (74130). Appel ou WhatsApp : 06 64 62 30 04.',
    prix: [['Déplacement, à partir de 20 km', '20 €'], ['À partir de 33 km', '25 €'], ['À partir de 45 km', '30 €']],
    note: 'Assurance RC Pro · Devis gratuit et personnalisé · Facture et garantie pro. Tarifs TTC.' };
  var AUTRES = { sur: 'Autres interventions', titre: 'Et tout le reste, sur devis.',
    texte: 'Distribution, embrayage, turbo, vanne EGR, injecteurs, échappement, cardan, courroie d’accessoires, filtre à particules, réparation de crevaison, climatisation, pré-contrôle technique…',
    note: 'Devis gratuit et personnalisé, avant toute intervention. Pièces de ses fournisseurs professionnels uniquement.' };
  /* Le rectangle qui contient toutes les pièces, et la taille du carreau de tapis posé dessous. */
  var TOUT = { l: [676, 115, 1997, 1272], p: [86, 530, 1350, 1783] };
  var CARREAU = { l: [500, 1000], p: [1310, 360] };

  var G = { W: 0, Hs: 0, H: 0, cote: false, cle: 'l', choix: '', epingle: false, zRepos: null };

  var boutons = {};
  ORDRE.forEach(function (id) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'objet'; b.setAttribute('data-id', id);
    b.setAttribute('aria-label', PIECES[id].sur + ' : ' + PIECES[id].titre);
    b.setAttribute('aria-pressed', 'false');
    var s = document.createElement('span'); s.textContent = PIECES[id].nom; s.setAttribute('aria-hidden', 'true');
    b.appendChild(s); boite.appendChild(b); boutons[id] = b;
  });

  function mesurer() {
    var r = vu.getBoundingClientRect();
    G.W = r.width; G.Hs = r.height; G.H = scene.offsetHeight;
    G.cote = G.W >= 640 && G.W > G.Hs * 1.2;
    G.cle = G.cote ? 'l' : 'p';
    html.classList.toggle('cote', G.cote);
    html.classList.toggle('portrait', !G.cote);
    html.classList.toggle('vu-620', G.Hs < 620);
    html.classList.toggle('court', G.cote && G.Hs < 440);   /* téléphone couché */
    var img = G.cote ? imgL : imgP, autre = G.cote ? imgP : imgL;
    if (!img.getAttribute('src')) img.setAttribute('src', img.getAttribute('data-src'));
    img.classList.add('is-on'); autre.classList.remove('is-on');
    G.img = img;
    var tete = parseFloat(getComputedStyle(html).getPropertyValue('--tete')) || 68;
    G.tete = tete;
    if (G.cote) {
      var b = G.W >= 900 ? 44 : 20;
      G.zRepos = [G.W * 0.375, tete + 2, G.W * 0.625 - b, G.Hs - 66 - (tete + 2)];
    } else {
      var a = repos.querySelector('.haut').getBoundingClientRect(), c = repos.querySelector('.bas').getBoundingClientRect();
      var y0 = a.bottom - r.top + 10, y1 = c.top - r.top - 30;
      G.zRepos = [16, y0, G.W - 32, y1 - y0];
    }
  }

  function cadrer(v, z, max) {
    var s = Math.max(0.03, Math.min(z[2] / v[2], z[3] / v[3], max));
    return { s: s, tx: z[0] + z[2] / 2 - s * (v[0] + v[2] / 2), ty: z[1] + z[3] / 2 - s * (v[1] + v[3] / 2) };
  }

  function camera() {
    var piece = PIECES[G.choix];
    if (G.cote || !piece) return cadrer(TOUT[G.cle], G.zRepos, G.cote ? 0.8 : 0.5);
    /* au téléphone, on s'approche de la pièce choisie, au-dessus de son texte */
    var v = piece.p, haut = bloc.getBoundingClientRect().top - vu.getBoundingClientRect().top;
    var m = 0.1, r = [v[0] - v[2] * m, v[1] - v[3] * m, v[2] * (1 + 2 * m), v[3] * (1 + 2 * m)];
    return cadrer(r, [24, G.tete + 4, G.W - 48, haut - 26 - G.tete], 0.6);
  }

  function px(v) { return v.toFixed(1) + 'px'; }

  function appliquer() {
    var c = camera(), cle = G.cle;
    G.img.style.transform = 'translate(' + px(c.tx) + ',' + px(c.ty) + ') scale(' + c.s.toFixed(4) + ')';
    scene.style.backgroundSize = px(CARREAU[cle][0] * c.s) + ' ' + px(CARREAU[cle][1] * c.s);
    scene.style.backgroundPosition = px(c.tx) + ' ' + px(c.ty);
    ORDRE.forEach(function (id) {
      var v = PIECES[id][cle], b = boutons[id];
      /* jamais moins de 44 px au toucher, même pour une pièce fine */
      var l = Math.max(44, c.s * v[2]), h = Math.max(44, c.s * v[3]);
      b.style.left = px(c.tx + c.s * (v[0] + v[2] / 2) - l / 2); b.style.top = px(c.ty + c.s * (v[1] + v[3] / 2) - h / 2);
      b.style.width = px(l); b.style.height = px(h);
    });
    /* au téléphone : le noir remonte sous le texte de la fiche, et « Illustration » se range sous les pièces */
    var haut = (!G.cote && G.choix) ? bloc.getBoundingClientRect().top - vu.getBoundingClientRect().top : null;
    scene.style.setProperty('--vb', haut == null ? '0px' : px(G.H - haut + 10));
    illus.style.top = (!G.cote && !G.choix) ? px(G.zRepos[1] + G.zRepos[3] + 8) : '';
    var piece = PIECES[G.choix];
    if (piece) {
      var p = piece[cle], rx = c.s * p[2] * 0.95 + 26, ry = c.s * p[3] * 0.95 + 26;
      ry = Math.max(ry, rx * 0.62); rx = Math.max(rx, ry * 0.62);
      scene.style.setProperty('--lx', px(c.tx + c.s * (p[0] + p[2] / 2)));
      scene.style.setProperty('--ly', px(c.ty + c.s * (p[1] + p[3] / 2)));
      scene.style.setProperty('--rx', px(rx));
      scene.style.setProperty('--ry', px(ry));
    }
  }

  function remplir(d) {
    el.sur.textContent = d.sur;
    el.titre.textContent = d.titre;
    el.texte.textContent = d.texte || '';
    el.note.textContent = d.note || '';
    el.prix.textContent = '';
    (d.prix || []).forEach(function (l) {
      var li = document.createElement('li'), a = document.createElement('span'), i = document.createElement('i'), b = document.createElement('b');
      a.textContent = l[0]; b.textContent = l[1];
      li.appendChild(a); li.appendChild(i); li.appendChild(b); el.prix.appendChild(li);
    });
  }

  function choisir(id) {
    if (id && id !== 'secteur' && id !== 'autres' && !PIECES[id]) id = '';
    var d = id === 'secteur' ? SECTEUR : id === 'autres' ? AUTRES : PIECES[id];
    G.choix = id || '';
    if (d) remplir(d);
    /* « Demander un devis » : le formulaire s'ouvre avec cette intervention déjà cochée */
    var devis = document.getElementById('devis');
    if (devis) devis.setAttribute('href', 'contact.html' + (G.choix && G.choix !== 'secteur' ? '?pour=' + G.choix : ''));
    scene.setAttribute('data-choix', G.choix);
    repos.classList.toggle('is-on', !d);
    fiche.classList.toggle('is-on', !!d);
    ORDRE.forEach(function (k) { boutons[k].setAttribute('aria-pressed', k === G.choix ? 'true' : 'false'); });
    appliquer();
  }
  function voisin(pas) {
    var i = ORDRE.indexOf(G.choix);
    if (i < 0) return;
    G.epingle = true;
    choisir(ORDRE[(i + pas + ORDRE.length) % ORDRE.length]);
  }
  window.__choisir = function (id) { G.epingle = !!id; choisir(id === 'contact' ? 'secteur' : id); };

  /* Au survol (souris) : un aperçu, qui s'efface quand on quitte les pièces. Au clic ou au doigt : on reste dessus. */
  var minuterie = 0;
  ORDRE.forEach(function (id) {
    var b = boutons[id];
    b.addEventListener('click', function () { G.epingle = true; clearTimeout(minuterie); choisir(id); });
    if (!survol) return;
    b.addEventListener('mouseenter', function () {
      clearTimeout(minuterie);
      if (G.epingle || G.choix === id) return;
      minuterie = setTimeout(function () { choisir(id); }, 70);
    });
    b.addEventListener('mouseleave', function () {
      clearTimeout(minuterie);
      if (G.epingle) return;
      minuterie = setTimeout(function () { choisir(''); }, 650);
    });
  });
  document.getElementById('retour').addEventListener('click', function () { G.epingle = false; choisir(''); });
  document.getElementById('secteur').addEventListener('click', function () { G.epingle = true; choisir('secteur'); });
  document.getElementById('autres').addEventListener('click', function () { G.epingle = true; choisir('autres'); });
  document.getElementById('prec').addEventListener('click', function () { voisin(-1); });
  document.getElementById('suiv').addEventListener('click', function () { voisin(1); });
  scene.addEventListener('click', function (e) {
    if (!G.choix || e.target.closest('.objet, .txt a, .txt button, .bloc')) return;
    G.epingle = false; choisir('');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && G.choix) { G.epingle = false; choisir(''); }
    else if (e.key === 'ArrowRight' && PIECES[G.choix]) voisin(1);
    else if (e.key === 'ArrowLeft' && PIECES[G.choix]) voisin(-1);
  });
  /* Au doigt : glisser sur le côté passe à la pièce voisine */
  var doigt = null;
  scene.addEventListener('touchstart', function (e) { var t = e.touches[0]; doigt = { x: t.clientX, y: t.clientY }; }, { passive: true });
  scene.addEventListener('touchend', function (e) {
    if (!doigt || !PIECES[G.choix]) { doigt = null; return; }
    var t = e.changedTouches[0], dx = t.clientX - doigt.x, dy = t.clientY - doigt.y;
    doigt = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) voisin(dx < 0 ? 1 : -1);
  }, { passive: true });

  function remesurer() {
    scene.classList.add('sans-anim');
    mesurer(); appliquer();
    void scene.offsetWidth;
    scene.classList.remove('sans-anim');
  }
  function surTaille() {
    var r = vu.getBoundingClientRect();
    if (Math.abs(r.width - G.W) < 1 && Math.abs(r.height - G.Hs) < 1) return;
    remesurer();
  }
  window.addEventListener('resize', surTaille);
  window.addEventListener('orientationchange', function () { setTimeout(surTaille, 250); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remesurer);
  window.addEventListener('load', remesurer);

  remesurer();
  var parti = false;
  function partir() { if (parti) return; parti = true; html.classList.add('pret'); }
  if (G.img.complete && G.img.naturalWidth) setTimeout(partir, 60); else G.img.addEventListener('load', function () { setTimeout(partir, 60); });
  setTimeout(partir, 2500);
})();
