/* Ébauche A — « Le sentier d'hiver » : on avance dans la forêt jusqu'à la porte de la maison.
   Tout se règle sur une seule valeur, c : 0 au premier écran, 1 à 4 devant chaque chat, 5 sur le seuil. */
(function () {
  'use strict';
  var T = window.LFF;
  var scene = document.getElementById('scene');
  var imgS = document.getElementById('decor-foret');
  var imgT = document.getElementById('decor-porte');
  var voile = document.getElementById('voile');
  var lueur = document.getElementById('lueur');
  var invite = document.getElementById('invite');
  var air = document.getElementById('air');
  var seuil = document.getElementById('seuil');
  var plateau = document.querySelector('.plateau');
  var toile = document.getElementById('flocons');
  var encre = toile.getContext('2d');
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var N = 5;          /* la dernière halte : le seuil */
  var Z1 = 2.3;       /* de combien la forêt a grossi quand on arrive à la maison */
  var Q = 2.2;        /* profondeur entre deux haltes : plus c'est grand, plus les chats arrivent de loin */
  var B = 1.25;       /* le décor est posé un peu plus grand que l'écran, pour rester net en avançant */

  /* La porte de la maison dans chaque décor, en fractions de l'image (mesurée sur les fichiers). */
  var REPERES = {
    foretP: { cx: 0.682, cy: 0.452 },
    foretL: { cx: 0.503, cy: 0.655 },
    porte: { cx: 0.498, cy: 0.52, l: 0.311, h: 0.343 }
  };

  var G = { W: 0, H: 0, Hs: 0, pret: false, c: 0 };

  function deux(el, n) {
    var v = (el.getAttribute(n) || '0').split(',');
    return [parseFloat(v[0]), parseFloat(v.length > 1 ? v[1] : v[0])];
  }

  var cartes = [].map.call(document.querySelectorAll('.carte'), function (el) {
    var im = el.querySelector('img'), br = el.querySelector('.brume');
    return {
      el: el, im: im, br: br, nom: el.querySelector('.nom'), tete: parseFloat(el.getAttribute('data-tete')) || 0.5,
      k: +el.getAttribute('data-etape'),
      droite: el.getAttribute('data-colle') === 'droite',
      ecart: deux(el, 'data-ecart'), h: deux(el, 'data-h'), bas: deux(el, 'data-bas'),
      asp: (+im.getAttribute('width')) / (+im.getAttribute('height'))
    };
  });

  var etapes = [].map.call(document.querySelectorAll('.etape'), function (el) {
    return { el: el, k: +el.getAttribute('data-etape') };
  });
  var points = [].slice.call(document.querySelectorAll('#fil button'));
  points.forEach(function (b, i) {
    b.addEventListener('click', function () { T.allerA(scene, i / N); });
  });
  invite.addEventListener('click', function () { T.allerA(scene, 1 / N); });

  /* Au doigt (pas d'aimant, voir base.css), le défilement ne fait que choisir la halte la plus proche :
     la scène s'y rend à son propre rythme, toujours d'un mouvement doux, quel que soit l'élan du doigt. */
  var doigt = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  var PAUSE = 0.2;
  var R = { cible: null, v: 0, t: 0 };

  /* ── mise en place ── */
  function lire(im, rp, rl) {
    var nw = im.naturalWidth, nh = im.naturalHeight;
    if (!nw) return null;
    var rep = nw > nh ? rl : rp;
    var e = Math.max(G.W / nw, G.H / nh);
    var w0 = nw * e, h0 = nh * e;
    im.style.width = (w0 * B).toFixed(1) + 'px';
    im.style.height = (h0 * B).toFixed(1) + 'px';
    return { w0: w0, h0: h0, rep: rep, px: (G.W - w0) / 2 + rep.cx * w0, py: (G.H - h0) / 2 + rep.cy * h0 };
  }

  /* Pose une image pour que sa porte soit en (x, y) à l'échelle z, sans jamais découvrir un bord. */
  function placer(im, D, x, y, z) {
    var gx = T.borne(x - z * D.rep.cx * D.w0, G.W - z * D.w0, 0);
    var gy = T.borne(y - z * D.rep.cy * D.h0, G.H - z * D.h0, 0);
    im.style.transform = 'translate3d(' + gx.toFixed(2) + 'px,' + gy.toFixed(2) + 'px,0) scale(' + (z / B).toFixed(4) + ')';
  }

  function poser() {
    G.W = T.mesures.l; G.H = T.mesures.hg; G.Hs = T.mesures.h || G.H;
    if (!G.W || !G.H) return;
    G.paysage = G.W >= G.H;
    G.S = lire(imgS, REPERES.foretP, REPERES.foretL);
    G.Tm = lire(imgT, REPERES.porte, REPERES.porte);
    G.pret = !!(G.S && G.Tm);
    G.sale = true;
    if (!G.pret) return;

    /* Le seuil : la porte grandit jusqu'à encadrer la liste des pages. */
    var dl = G.Tm.rep.l * G.Tm.w0, dh = G.Tm.rep.h * G.Tm.h0;
    var b = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bandeau')) || 56;
    var milieu = b + (G.Hs - b - 14) / 2, dec = 0;
    if (G.paysage && G.H >= 520) {
      /* grand écran : le linteau sous le bandeau, les lanternes de chaque côté */
      G.zt1 = Math.max(1.05, 0.92 * G.H / dh);
      G.F = { x: G.W / 2, y: b + 10 + dh * G.zt1 / 2 };
    } else if (G.paysage) {
      G.zt1 = Math.max(1.05, 1.5 * G.H / dh);
      G.F = { x: G.W / 2, y: milieu };
    } else {
      /* téléphone : toute la porte tient dans l'écran visible (barres de Safari comprises), le linteau sous le bandeau */
      G.zt1 = Math.max(1.05, 0.86 * G.W / dl);
      G.F = { x: G.W / 2, y: dec + b + 4 + dh * G.zt1 / 2 };
    }
    var haut = G.F.y - dh * G.zt1 / 2, bas = Math.min(G.F.y + dh * G.zt1 / 2, dec + G.Hs - 14);
    seuil.style.setProperty('--porte-l', Math.max(228, Math.round(dl * G.zt1 - 34)) + 'px');
    seuil.style.top = Math.round(Math.max(haut, dec + b) + (bas - Math.max(haut, dec + b)) / 2) + 'px';
    /* porte étroite : deux colonnes couperaient « La vie à la maison », on revient à une seule */
    seuil.classList.toggle('etroit', G.paysage && G.H >= 520 && dl * G.zt1 - 34 < 420);

    var i = G.paysage ? 1 : 0;
    cartes.forEach(function (c) {
      /* Au téléphone, Safari cache jusqu'à 205 px du bas de l'écran sous ses barres : le chat se pose au bas
         de ce qui reste visible (Hs), ses pattes juste sous le bord, dans la neige soulevée. */
      var Hv = G.paysage ? G.H : G.Hs;
      var h = c.h[i] * Hv, w = h * c.asp;
      if (!G.paysage && w > 0.72 * G.W) { w = 0.72 * G.W; h = w / c.asp; }
      if (!G.paysage) {
        /* petit écran : le chat ne monte pas jusque dans le texte, son nom garde sa place */
        var t = document.querySelector('article.etape[data-etape="' + c.k + '"]');
        var libre = t ? c.bas[i] * Hv - (t.offsetTop + t.offsetHeight + 48) : h;
        if (h > libre && libre > 110) { h = libre; w = h * c.asp; }
      }
      c.ax = c.droite ? G.W * (1 + c.ecart[i]) - w / 2 : G.W * c.ecart[i] + w / 2;
      c.ay = c.bas[i] * Hv + (G.paysage ? 0 : Math.min(G.H - Hv, 0.08 * h));
      c.im.style.cssText = 'width:' + w.toFixed(1) + 'px;height:' + h.toFixed(1) + 'px;left:' + (-w / 2).toFixed(1) + 'px;top:' + (-h).toFixed(1) + 'px';
      var bl = w * 1.8, bh = h * 0.36, by = -h * 0.2;
      c.br.style.cssText = 'left:' + (-bl / 2).toFixed(1) + 'px;top:' + by.toFixed(1) + 'px;width:' + bl.toFixed(1) + 'px;height:' + bh.toFixed(1) + 'px';
      /* le nom au-dessus de la tête, sans sortir de l'écran */
      var ln = c.nom.offsetWidth / 2 + 14;
      var tx = T.borne(c.ax - w / 2 + c.tete * w, ln, G.W - ln - 16);
      c.nom.style.left = (tx - c.ax).toFixed(1) + 'px';
      c.nom.style.top = (-h - 7).toFixed(1) + 'px';
    });

    var dpr = doigt ? 1 : Math.min(window.devicePixelRatio || 1, 2);   /* au doigt : flocons flous, une toile légère */
    toile.width = Math.round(G.W * dpr); toile.height = Math.round(G.H * dpr);
    encre.setTransform(dpr, 0, 0, dpr, 0, 0);
    semer();
  }

  /* Où est la porte à l'écran quand on en est à c : elle glisse vers le centre à mesure qu'on approche. */
  function porte(c) {
    if (c <= 4) {
      var t = T.doux(T.borne(c / 4, 0, 1));
      return { x: G.S.px + (G.Tm.px - G.S.px) * t, y: G.S.py + (G.Tm.py - G.S.py) * t };
    }
    var e = T.doux(T.entre(c, 4.3, 5));
    return { x: G.Tm.px + (G.F.x - G.Tm.px) * e, y: G.Tm.py + (G.F.y - G.Tm.py) * e };
  }

  /* ── la neige qui tombe ── */
  var grains = [];
  var pastille = document.createElement('canvas');
  pastille.width = pastille.height = 32;
  (function () {
    var p = pastille.getContext('2d');
    var g = p.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(236,243,255,.75)');
    g.addColorStop(1, 'rgba(220,232,255,0)');
    p.fillStyle = g; p.fillRect(0, 0, 32, 32);
  })();
  function semer() {
    grains = [];
    var n = G.paysage ? 70 : 42;
    for (var i = 0; i < n; i++) {
      var p = Math.random();                      /* 0 = loin (petit, lent), 1 = tout près */
      grains.push({
        x: Math.random(), y: Math.random(), p: p, ph: Math.random() * 6.28,
        v: 0.018 + p * 0.05, g: 1.6 + p * p * 5.2
      });
    }
  }
  function neige(t) {
    if (!G.pret) return;
    encre.clearRect(0, 0, G.W, G.H);
    var fin = 1 - T.entre(G.c, 4.4, 4.9);
    if (fin <= 0.01) return;
    for (var i = 0; i < grains.length; i++) {
      var q = grains[i];
      /* avancer dans la forêt fait venir les flocons vers nous : ils s'écartent du point de fuite */
      var e = 1 + ((G.c * 0.5 * (0.4 + q.p)) % 1) * 0.35;
      var x = (((q.x + Math.sin(t * 0.3 + q.ph) * 0.012 + t * 0.004 * (q.p - 0.3)) % 1 + 1) % 1 - 0.5) * e + 0.5;
      var y = (((q.y + t * q.v) % 1) - 0.5) * e + 0.5;
      var s = q.g * e;
      encre.globalAlpha = (0.35 + 0.5 * q.p) * fin;
      encre.drawImage(pastille, x * G.W - s / 2, y * G.H - s / 2, s, s);
    }
    encre.globalAlpha = 1;
  }
  var impair = false;
  function boucle(maintenant) {
    if (!document.hidden) {
      marcher(maintenant / 1000);
      impair = !impair;
      if (!doigt || impair) neige(maintenant / 1000);   /* au doigt : 30 images par seconde suffisent à la neige */
    }
    requestAnimationFrame(boucle);
  }

  /* Au doigt : un ressort amorti mène c vers la halte choisie (départ et arrivée en douceur, vitesse bornée). */
  function marcher(t) {
    var dt = R.t ? Math.min(0.08, t - R.t) : 0.016;
    R.t = t;
    if (R.cible === null || !G.pret) return;
    var d = R.cible - G.c;
    if (Math.abs(d) < 0.0008 && Math.abs(R.v) < 0.01) {
      if (G.c !== R.cible) rendre(R.cible);
      R.v = 0;
      return;
    }
    var w = 5.2;
    R.v += (w * w * d - 2 * w * R.v) * dt;
    R.v = T.borne(R.v, -2.6, 2.6);              /* au plus 2,6 haltes par seconde */
    rendre(G.c + R.v * dt);
  }

  /* ── une image ── */
  function image() {
    if (!G.pret) return;
    var p = T.avancee(scene);
    var u = p * N;
    if (doigt) {
      /* la halte la plus proche, avec un peu de marge pour ne pas hésiter entre deux */
      var k = Math.round(u);
      if (R.cible === null) { R.cible = k; rendre(k); return; }
      if (k !== R.cible && Math.abs(u - R.cible) > 0.58) R.cible = k;
      if (calme) rendre(R.cible);
      else if (G.sale) rendre(G.c);              /* les mesures ont changé : on redessine sur place */
      G.sale = false;
      return;
    }
    var i = Math.min(Math.floor(u), N - 1), fr = u - i;
    rendre(i + T.doux(T.entre(fr, PAUSE, 1 - PAUSE)));   /* on s'arrête un moment à chaque halte */
  }

  function rendre(c) {
    G.c = c;
    var P = porte(c);

    placer(imgS, G.S, P.x, P.y, Math.pow(Z1, Math.min(c, 4.7) / 4));
    var ot = T.entre(c, 4.3, 4.62);
    imgT.style.opacity = ot.toFixed(3);
    if (ot > 0) {
      var e = T.doux(T.entre(c, 4.3, 5));
      placer(imgT, G.Tm, P.x, P.y, Math.pow(G.zt1, e));
    }

    /* la neige se lève au milieu de chaque trajet ; au dernier, c'est la lumière de la maison qui nous prend */
    var m = c >= N ? 0 : c - Math.floor(c);
    var leve = Math.pow(Math.sin(Math.PI * m), 1.2);
    voile.style.opacity = (c > 4 ? 0 : leve * 0.3).toFixed(3);
    lueur.style.opacity = (c > 4 ? leve * 0.95 : 0).toFixed(3);

    cartes.forEach(function (k) { avancer(k, c, P); });

    etapes.forEach(function (t) {
      var v = T.doux(1 - T.entre(Math.abs(c - t.k), 0.06, 0.26));
      t.el.style.opacity = v.toFixed(3);
      t.el.inert = v <= 0.004;   /* jamais « visibility » : WebKit tarde à réafficher les textes */
      t.el.style.setProperty('--dy', ((1 - v) * (c < t.k ? 16 : -16)).toFixed(1) + 'px');
      t.el.classList.toggle('vue', v > 0.6);
    });
    air.style.opacity = (1 - T.entre(c, 4.35, 4.8)).toFixed(3);
    plateau.classList.toggle('clair', c > 4.55);

    var ici = Math.round(c);
    points.forEach(function (b, n) {
      if (n === ici) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    if (calme) neige(0);
  }

  /* Un chat posé au bord du sentier : petit et noyé de neige au loin, à sa taille devant nous, puis il sort du champ. */
  function avancer(k, c, P) {
    var den = 1 + Q * (k.k - c);
    var s = den > 0.3 ? 1 / den : 9;
    var o = T.entre(s, 0.58, 0.84) * (1 - T.entre(s, 1.5, 2.7));
    if (o <= 0.004) { k.el.style.opacity = '0'; return; }
    var Pk = porte(k.k);
    var x = P.x + s * (k.ax - Pk.x), y = P.y + s * (k.ay - Pk.y);
    k.el.style.opacity = o.toFixed(3);
    k.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
  }

  T.quandMesure(function () { poser(); image(); });
  T.chaqueImage(image);
  [imgS, imgT].forEach(function (im) {
    im.addEventListener('load', function () { poser(); image(); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { poser(); image(); });
  if (!calme) requestAnimationFrame(boucle);
})();
