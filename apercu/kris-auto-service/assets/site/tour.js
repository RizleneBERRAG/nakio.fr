/* KRIS Auto Service · le tour.
   Le défilement ne fait que choisir l'arrêt. La caméra y va par une transition : où qu'on s'arrête,
   l'écran montre un arrêt complet. Chaque arrêt (.txt) dit ce que la caméra cadre :
     data-vue="x,y,l,h"        un rectangle du monde (l'image de la voiture mesure 1920 × 1080,
                               sa fourgonnette est garée à droite, à partir de x = 2150)
     data-vue-tel="…"          le même, pour le téléphone tenu droit, quand il faut cadrer autrement
     data-fg                   la fourgonnette est visible à cet arrêt
     data-seule                la fourgonnette seule : la voiture s'efface
     data-carte="x,y,l,h"      à la place de la voiture : la carte du secteur, en kilomètres autour d'Ayse
     data-pose="intro|g|d"     où se tient le texte (au départ ; à gauche ; à droite) */
(function () {
  'use strict';

  var html = document.documentElement;
  var scene = document.getElementById('scene');
  if (!scene || !scene.classList.contains('scene--tour')) return;
  html.classList.add('avec-tour');

  function q(sel, racine) { return [].slice.call((racine || document).querySelectorAll(sel)); }
  function nums(s) { return s ? s.split(',').map(Number) : null; }
  function px(v) { return v.toFixed(1) + 'px'; }

  var vu = scene.querySelector('.vu');
  var auto = document.getElementById('voiture');
  var fg = document.getElementById('fg');
  var fgo = document.getElementById('fg-ombre');
  var fond = document.getElementById('fond');     /* le fond de la carte : un groupe SVG, en dixièmes de kilomètre */
  var rail = document.getElementById('rail');
  var illus = scene.querySelector('.illus');
  var crans = q('.cran');
  var txts = q('.txt', scene);
  var N = txts.length - 1;
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Sa fourgonnette, dans le monde de la voiture */
  var FG = { x: 2150, y: 362, l: 1150, h: 687.5 };

  var ARRETS = txts.map(function (t) {
    return {
      el: t,
      intro: t.classList.contains('txt--intro'),
      pose: t.getAttribute('data-pose') || 'g',
      vue: nums(t.getAttribute('data-vue')),
      vueTel: nums(t.getAttribute('data-vue-tel')),
      fg: t.hasAttribute('data-fg'),
      seule: t.hasAttribute('data-seule'),
      carte: nums(t.getAttribute('data-carte')),
      detail: +t.getAttribute('data-detail') || 0,      /* en dessous de tant de pixels par kilomètre, la carte s'allège */
      carteTel: nums(t.getAttribute('data-carte-tel')),
      rail: t.classList.contains('txt--arret')
    };
  });

  var pts = q('.pt', scene).map(function (el) {
    return { el: el, x: +el.getAttribute('data-x'), y: +el.getAttribute('data-y') };
  });
  var lieux = q('.lieu', scene).map(function (el) {
    return { el: el, x: +el.getAttribute('data-x'), y: +el.getAttribute('data-y'),
      cote: el.getAttribute('data-cote') || 'e', coteTel: el.getAttribute('data-cote-tel'),
      arrets: nums(el.getAttribute('data-arrets')) || [], noms: nums(el.getAttribute('data-noms')) || [],
      /* quand la carte est petite (téléphone, écran bas), certains points ou certains noms n'y sont pas */
      arretsPeu: el.hasAttribute('data-arrets-peu') ? (nums(el.getAttribute('data-arrets-peu')) || []) : null,
      nomsPeu: el.hasAttribute('data-noms-peu') ? (nums(el.getAttribute('data-noms-peu')) || []) : null };
  });
  var premiereCarte = -1;
  ARRETS.forEach(function (a, k) { if (a.carte && premiereCarte < 0) premiereCarte = k; });

  /* Le fil : un trait par arrêt du tour */
  var traits = [];
  if (rail) {
    var boite = rail.querySelector('.rail__traits');
    ARRETS.forEach(function (a, k) {
      if (!a.rail) return;
      var b = document.createElement('button');
      b.type = 'button';
      var sur = a.el.querySelector('.sur');
      b.setAttribute('aria-label', sur ? sur.textContent : 'Arrêt ' + k);
      b.appendChild(document.createElement('i'));
      b.addEventListener('click', function () { allerA(k); });
      boite.appendChild(b);
      traits.push({ el: b, k: k });
    });
  }

  var G = { W: 0, Hs: 0, H: 0, cote: false, etape: -1, zones: [] };

  function mesurer() {
    var r = vu.getBoundingClientRect();
    G.W = r.width; G.Hs = r.height; G.H = scene.offsetHeight;
    G.cote = G.W >= 640 && G.W > G.Hs * 1.2;
    html.classList.toggle('cote', G.cote);
    html.classList.toggle('vu-620', G.Hs < 620);
    html.classList.toggle('court', G.cote && G.Hs < 440);   /* téléphone couché */
    /* de quel côté du point s'écrit le nom : au téléphone, la place n'est pas la même */
    lieux.forEach(function (l) { l.el.setAttribute('data-c', (!G.cote && l.coteTel) || l.cote); });
    var tete = parseFloat(getComputedStyle(html).getPropertyValue('--tete')) || 68;
    var vr = vu.getBoundingClientRect();
    G.zones = ARRETS.map(function (a) {
      var t = a.el;
      if (G.cote) {
        var b = G.W >= 900 ? 44 : 20, haut = tete + 4, h = G.Hs - 30 - haut;
        if (a.intro) return { z: [G.W * 0.33, haut - 14, G.W * 0.67 - b, h + 30] };
        if (a.pose === 'd') return { z: [b, haut, G.W * 0.55 - b, h] };
        return { z: [G.W * 0.45, haut, G.W * 0.55 - b, h] };
      }
      if (a.intro) {
        var p = t.querySelector('.haut').getBoundingClientRect(), c = t.querySelector('.bas').getBoundingClientRect();
        var y0 = p.bottom - vr.top + 6, y1 = c.top - vr.top - 10;
        return { z: [6, y0, G.W - 12, y1 - y0] };
      }
      var bl = t.querySelector('.bloc').getBoundingClientRect();
      var top = bl.top - vr.top;
      return { z: [12, tete, G.W - 24, top - 12 - tete], bloc: top };
    });
  }

  /* La carte à l'arrêt k : combien de pixels pour un kilomètre, et où tombe Ayse à l'écran */
  function carteDe(k) {
    var a = ARRETS[k], z = G.zones[k].z, b = (!G.cote && a.carteTel) || a.carte;
    var e = Math.min(z[2] / b[2], z[3] / b[3]);
    return { e: e, x: z[0] + z[2] / 2 - e * (b[0] + b[2] / 2), y: z[1] + z[3] / 2 - e * (b[1] + b[3] / 2) };
  }
  function largeurFg() { return G.cote ? (G.Hs < 440 ? 40 : (G.Hs < 720 ? 64 : 84)) : (G.Hs < 620 ? 46 : 56); }   /* sa fourgonnette, posée sur Ayse */

  function camera(k) {
    var a = ARRETS[k], z = G.zones[k].z;
    if (a.carte) {
      var m = carteDe(k), e = largeurFg() / FG.l;
      return { s: e, tx: m.x - e * (FG.x + FG.l / 2), ty: m.y - e * (FG.y + FG.h * 0.5), carte: m };
    }
    var v = (!G.cote && a.vueTel) || a.vue;
    var s = Math.min(z[2] / v[2], z[3] / v[3]);
    s = Math.max(0.05, Math.min(s, 1.7));
    var ty = z[1] + z[3] / 2 - s * (v[1] + v[3] / 2);
    /* au téléphone, la pièce reste près du texte : pas de grand blanc entre les deux */
    if (!G.cote && !a.intro) ty = Math.max(ty, z[1] + z[3] - 20 - s * (v[1] + v[3]));
    return { s: s, tx: z[0] + z[2] / 2 - s * (v[0] + v[2] / 2), ty: ty };
  }

  function ecrire(c) {
    var ech = ' scale(' + c.s.toFixed(4) + ')';
    auto.style.transform = 'translate(' + px(c.tx) + ',' + px(c.ty) + ')' + ech;
    var f = 'translate(' + px(c.tx + c.s * FG.x) + ',' + px(c.ty + c.s * FG.y) + ')' + ech;
    if (fg) fg.style.transform = f;
    if (fgo) fgo.style.transform = f;
  }

  function appliquer() {
    var k = Math.max(0, G.etape), c = camera(k);
    ecrire(c);
    pts.forEach(function (p) { p.el.style.transform = 'translate(' + px(c.tx + c.s * p.x) + ',' + px(c.ty + c.s * p.y) + ')'; });

    if (premiereCarte >= 0) {
      /* hors de la carte, elle attend autour de la fourgonnette, en plus grand : elle se resserrera en arrivant */
      var m = c.carte;
      if (!m) {
        var suiv = carteDe(premiereCarte);
        m = { e: suiv.e * 2.6, x: c.tx + c.s * (FG.x + FG.l / 2), y: c.ty + c.s * (FG.y + FG.h * 0.5) };
      }
      if (fond) fond.style.transform = 'translate(' + px(m.x) + ',' + px(m.y) + ') scale(' + (m.e / 10).toFixed(4) + ')';
      var peu = !!c.carte && m.e < ARRETS[k].detail;
      lieux.forEach(function (l) {
        l.el.style.transform = 'translate(' + px(m.x + m.e * l.x) + ',' + px(m.y + m.e * l.y) + ')';
        l.el.classList.toggle('is-on', ((peu && l.arretsPeu) || l.arrets).indexOf(k) >= 0);
        l.el.classList.toggle('avec-nom', ((peu && l.nomsPeu) || l.noms).indexOf(k) >= 0);
      });
      scene.style.setProperty('--sous', px(largeurFg() * 0.3 + 8));
    }

    var zone = G.zones[k];
    scene.style.setProperty('--vb', zone.bloc == null ? '0px' : px(G.H - zone.bloc + 14));
    if (rail) rail.style.top = zone.bloc == null ? '' : px(zone.bloc);
    if (illus) illus.style.top = (!G.cote && ARRETS[k].intro) ? px(zone.z[1] + zone.z[3] - 16) : '';
  }

  function poser(k) {
    var a = ARRETS[k];
    G.etape = k;
    scene.setAttribute('data-etape', k);
    scene.setAttribute('data-pose', a.intro ? 'intro' : a.pose);
    scene.setAttribute('data-fg', a.fg || a.carte ? '1' : '0');
    scene.setAttribute('data-carte', a.carte ? '1' : '0');
    scene.setAttribute('data-auto', a.carte || a.seule ? '0' : '1');
    scene.setAttribute('data-rail', a.rail ? '1' : '0');
    scene.setAttribute('data-illus', a.carte ? 'c' : (a.fg ? 'b' : 'a'));
    txts.forEach(function (t, i) { t.classList.toggle('is-on', i === k); });
    traits.forEach(function (t) {
      t.el.classList.toggle('is-on', t.k === k);
      if (t.k === k) t.el.setAttribute('aria-current', 'step'); else t.el.removeAttribute('aria-current');
    });
    appliquer();
  }

  function pas() { return crans[0].offsetHeight || 1; }
  function lire() {
    var k = Math.max(0, Math.min(N, Math.round(window.scrollY / pas())));
    if (k !== G.etape) poser(k);
  }
  function allerA(k) {
    k = Math.max(0, Math.min(N, k));
    window.scrollTo({ top: Math.round(k * pas()), behavior: calme ? 'auto' : 'smooth' });
  }
  window.__allerA = allerA;

  q('[data-suite]').forEach(function (b) { b.addEventListener('click', function () { allerA(G.etape + 1); }); });
  q('[data-vers]', scene).forEach(function (b) { b.addEventListener('click', function () { allerA(+b.getAttribute('data-vers')); }); });
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || html.classList.contains('menu-ouvert')) return;
    var t = e.target && e.target.tagName;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && t !== 'BUTTON' && t !== 'A')) { e.preventDefault(); allerA(G.etape + 1); }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); allerA(G.etape - 1); }
  });
  window.addEventListener('scroll', lire, { passive: true });

  /* La barre de Safari qui se replie déclenche « resize » : on ne remesure que si l'écran change vraiment. */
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
    lire();   /* la hauteur d'un cran a changé : l'étape affichée suit la position de la page */
  }
  window.addEventListener('resize', surTaille);
  window.addEventListener('orientationchange', function () { setTimeout(surTaille, 250); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remesurer);
  window.addEventListener('load', remesurer);

  /* L'arrivée : l'image se pose, un peu plus petite d'abord. */
  scene.classList.add('sans-anim');
  mesurer();
  var k0 = Math.max(0, Math.min(N, Math.round(window.scrollY / pas())));
  poser(k0);
  if (k0 === 0 && !calme && !ARRETS[0].carte) {
    var c = camera(0), z = G.zones[0].z, cx = z[0] + z[2] / 2, cy = z[1] + z[3] / 2 + 18, r = 0.94;
    ecrire({ s: c.s * r, tx: cx - (cx - c.tx) * r, ty: cy - (cy - 18 - c.ty) * r });
  }
  void scene.offsetWidth;
  scene.classList.remove('sans-anim');
  var parti = false;
  function partir() { if (parti) return; parti = true; html.classList.add('pret'); appliquer(); }
  var premiere = ARRETS[k0].fg && fg ? fg : auto;
  if (premiere.complete) setTimeout(partir, 60); else premiere.addEventListener('load', function () { setTimeout(partir, 60); });
  setTimeout(partir, 2500);
})();
