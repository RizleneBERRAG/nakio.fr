/* La Folie Fauve — pages intérieures : la neige, la taille des fenêtres, la porte, les points. */
(function () {
  'use strict';
  var T = window.LFF;
  var doc = document.documentElement;
  var scenes = [].slice.call(document.querySelectorAll('.scene'));
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var doigt = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  var G = { W: 0, H: 0, Hs: 0 };

  doc.classList.add('js');

  /* La porte dans son décor, en fractions de l'image (mesurée sur le fichier). */
  var PORTE = { cx: 0.498, cy: 0.52, l: 0.311, h: 0.343 };

  /* ── les fenêtres : la plus grande taille qui tient dans la place laissée par le texte ── */
  function partages(n) {
    /* façons de ranger n fenêtres : une rangée, deux rangées, ou une par rangée */
    var p = [[n]];
    if (n > 1) p.push([Math.ceil(n / 2), Math.floor(n / 2)]);
    if (n === 3) p.push([1, 2]);
    if (n > 2) p.push(Array.apply(null, Array(n)).map(function () { return 1; }));
    return p;
  }
  function regler(v) {
    var fen = [].slice.call(v.querySelectorAll('.fenetre'));
    if (!fen.length) return;
    [].slice.call(v.querySelectorAll('.saut')).forEach(function (s) { s.parentNode.removeChild(s); });
    var W = v.clientWidth, H = v.clientHeight;
    var g = parseFloat(getComputedStyle(v).columnGap) || 16;
    var large = G.W >= G.H;
    var r = fen.map(function (f) { return parseFloat(f.getAttribute('data-r')) || 0.8; });
    var plafond = large ? Math.min(0.66 * G.Hs, 560) : 0.62 * G.Hs;
    /* une fenêtre encore éteinte reste discrète */
    if (fen.every(function (f) { return f.classList.contains('eteinte'); })) plafond = Math.min(plafond, 0.36 * G.Hs, 300);
    var mieux = null;
    /* deux passes : la plaque peut passer sur deux lignes quand la fenêtre rétrécit */
    for (var passe = 0; passe < 2; passe++) {
      var dessous = fen.map(function (f) {
        var p = f.querySelector('.plaque');
        return 9 + 8 + (p ? p.offsetHeight + 9 : 0);          /* appui, neige du linteau, plaque */
      });
      var extra = Math.max.apply(null, dessous);
      mieux = null;
      partages(fen.length).forEach(function (rangs) {
        var h = (H - (rangs.length - 1) * g - rangs.length * extra) / rangs.length, k = 0;
        rangs.forEach(function (n) {
          var somme = 0;
          for (var i = 0; i < n; i++) somme += r[k + i];
          h = Math.min(h, (W - (n - 1) * g - n * 44) / somme);
          k += n;
        });
        h = Math.min(h, plafond);
        /* à hauteur presque égale, on préfère le moins de rangées (sur grand écran, les fenêtres côte à côte) */
        if (!mieux || h > mieux.h * (large ? 1.3 : 1.06)) mieux = { h: h, rangs: rangs };
      });
      var hf = Math.max(60, Math.floor(mieux.h));
      fen.forEach(function (f, i) {
        f.style.setProperty('--fh', hf + 'px');
        f.style.setProperty('--fl', Math.round(hf * r[i]) + 'px');
      });
    }
    var k = 0;
    mieux.rangs.slice(0, -1).forEach(function (n) {
      k += n;
      var s = document.createElement('i');
      s.className = 'saut';
      s.style.cssText = 'flex-basis:100%;height:0';
      v.insertBefore(s, fen[k]);
    });
  }

  /* ── la porte : elle encadre le texte de la dernière scène ── */
  function ouvrir(sc) {
    var im = sc.querySelector('.decor-porte'), seuil = sc.querySelector('.seuil');
    if (!im || !im.naturalWidth) return;
    var nw = im.naturalWidth, nh = im.naturalHeight;
    var e = Math.max(G.W / nw, G.H / nh);
    var w0 = nw * e, h0 = nh * e;
    var dl = PORTE.l * w0, dh = PORTE.h * h0;
    var b = parseFloat(getComputedStyle(doc).getPropertyValue('--bandeau')) || 56;
    /* Téléphone debout : la porte est le dernier écran, et tout en bas Safari ressort sa barre ; l'écran remonte
       alors de (100lvh - 100svh). On cale donc la porte et son texte sur le bas de la scène, pas sur le haut. */
    var dec = G.W < G.H ? Math.max(0, G.H - G.Hs) : 0;
    var z, fx = G.W / 2, fy;
    if (G.W >= G.H && G.H >= 520) { z = Math.max(1.05, 0.92 * G.H / dh); fy = b + 10 + dh * z / 2; }
    else if (G.W >= G.H) { z = Math.max(1.05, 1.5 * G.H / dh); fy = b + (G.Hs - b - 14) / 2; }
    else { z = Math.max(1.05, 0.86 * G.W / dl); fy = dec + b + 4 + dh * z / 2; }
    var gx = T.borne(fx - z * PORTE.cx * w0, G.W - z * w0, 0);
    var gy = T.borne(fy - z * PORTE.cy * h0, G.H - z * h0, 0);
    im.style.width = w0.toFixed(1) + 'px';
    im.style.height = h0.toFixed(1) + 'px';
    im.style.transform = 'translate3d(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px,0) scale(' + z.toFixed(4) + ')';
    var haut = Math.max(fy - dh * z / 2, dec + b), bas = Math.min(fy + dh * z / 2, dec + G.Hs - 14);
    seuil.style.setProperty('--pl', Math.max(228, Math.round(dl * z - 34)) + 'px');
    seuil.style.setProperty('--py', Math.round(haut + (bas - haut) / 2) + 'px');
  }

  /* ── la neige qui tombe ── */
  var toile = document.getElementById('flocons');
  var encre = toile ? toile.getContext('2d') : null;
  var grains = [];
  var pastille = document.createElement('canvas');
  pastille.width = pastille.height = 32;
  (function () {
    var p = pastille.getContext('2d');
    var d = p.createRadialGradient(16, 16, 0, 16, 16, 16);
    d.addColorStop(0, 'rgba(255,255,255,1)');
    d.addColorStop(0.3, 'rgba(236,243,255,.75)');
    d.addColorStop(1, 'rgba(220,232,255,0)');
    p.fillStyle = d; p.fillRect(0, 0, 32, 32);
  })();
  function semer() {
    if (!toile) return;
    var dpr = doigt ? 1 : Math.min(window.devicePixelRatio || 1, 2);   /* au doigt : flocons flous, une toile légère */
    toile.width = Math.round(G.W * dpr); toile.height = Math.round(G.H * dpr);
    encre.setTransform(dpr, 0, 0, dpr, 0, 0);
    grains = [];
    var n = G.W >= G.H ? 64 : 38;
    for (var i = 0; i < n; i++) {
      var p = Math.random();
      grains.push({ x: Math.random(), y: Math.random(), p: p, ph: Math.random() * 6.28, v: 0.018 + p * 0.05, g: 1.6 + p * p * 5 });
    }
  }
  function neige(t) {
    if (!encre || !G.W) return;
    encre.clearRect(0, 0, G.W, G.H);
    for (var i = 0; i < grains.length; i++) {
      var q = grains[i];
      var x = ((q.x + Math.sin(t * 0.3 + q.ph) * 0.012 + t * 0.004 * (q.p - 0.3)) % 1 + 1) % 1;
      var y = (q.y + t * q.v) % 1;
      encre.globalAlpha = 0.3 + 0.5 * q.p;
      encre.drawImage(pastille, x * G.W - q.g / 2, y * G.H - q.g / 2, q.g, q.g);
    }
    encre.globalAlpha = 1;
  }
  var impair = false;
  function boucle(maintenant) {
    impair = !impair;
    if (!document.hidden && (!doigt || impair)) neige(maintenant / 1000);   /* au doigt : 30 images par seconde */
    requestAnimationFrame(boucle);
  }

  /* ── les points : un par scène ── */
  var fil = document.getElementById('fil');
  var points = [];
  if (fil && scenes.length > 1) {
    scenes.forEach(function (sc, i) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', sc.getAttribute('aria-label') || ('Écran ' + (i + 1)));
      b.addEventListener('click', function () { aller(i); });
      li.appendChild(b); fil.appendChild(li); points.push(b);
    });
  }
  function aller(i) {
    var sc = scenes[Math.max(0, Math.min(scenes.length - 1, i))];
    window.scrollTo({ top: sc.getBoundingClientRect().top + window.pageYOffset, behavior: calme ? 'auto' : 'smooth' });
  }
  [].slice.call(document.querySelectorAll('.suite')).forEach(function (b) {
    b.addEventListener('click', function () {
      var sc = b.closest('.scene');
      aller(scenes.indexOf(sc) + 1);
    });
  });

  function poser() {
    G.W = T.mesures.l; G.H = T.mesures.hg; G.Hs = T.mesures.h || G.H;
    if (!G.W || !G.H) return;
    [].slice.call(document.querySelectorAll('.vitrine')).forEach(regler);
    [].slice.call(document.querySelectorAll('.scene.porte')).forEach(ouvrir);
    semer();
  }

  function image() {
    if (!G.H) return;
    var y = window.pageYOffset, ici = 0;
    scenes.forEach(function (sc, i) {
      var haut = sc.offsetTop;
      if (y >= haut - G.H * 0.5) ici = i;
      if (y >= haut - G.H * 0.92) sc.classList.add('vue');   /* dès que l'écran entre, pas quand il est déjà à moitié là */
    });
    points.forEach(function (b, n) {
      if (n === ici) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    if (fil) fil.classList.toggle('clair', scenes[ici].classList.contains('porte') && G.W < G.H);
  }

  T.quandMesure(function () { poser(); image(); });
  T.chaqueImage(image);
  [].slice.call(document.querySelectorAll('.decor-porte, .chassis img')).forEach(function (im) {
    im.addEventListener('load', function () { poser(); image(); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { poser(); image(); });
  /* arrivée sur une ancre (« #olympe ») : la scène visée est tout de suite visible */
  window.addEventListener('load', function () { poser(); image(); });
  if (calme) neige(0); else requestAnimationFrame(boucle);
})();
