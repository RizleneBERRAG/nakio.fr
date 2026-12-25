/* Saoudi Limousines · aperçu de l'application
   VUE · Le plan de nuit, dessiné sur une toile : le fond (la Seine, les jardins, les voies), les noms,
   le fil du trajet, la voiture et ses phares, et trois scènes animées (l'accueil, le trajet avant
   de confirmer, le suivi). La carte ne décide de rien : elle dessine ce que le modèle du plan
   (modele/plan.js) a calculé. */
(function (SL) {
  'use strict';

  var P = SL.modele.plan, borne = SL.outils.borne;
  var xy = P.xy, noeuds = P.noeuds, voies = P.voies, seine = P.seine, marne = P.marne, iles = P.iles,
    pistes = P.pistes, jardins = P.jardins, noms = P.noms, lieu = P.lieu,
    distances = P.distances, remonter = P.remonter, trace = P.trace, position = P.position;

  function tracerPortion(ctx, tr, d0, d1) {
    var i, p0 = position(tr, d0), p1 = position(tr, d1);
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y);
    for (i = 1; i < tr.pts.length - 1; i++) { if (tr.cum[i] > d0 && tr.cum[i] < d1) { ctx.lineTo(tr.pts[i].x, tr.pts[i].y); } }
    ctx.lineTo(p1.x, p1.y);
  }

  /* ---------- Le dessin ---------- */
  var C = { fond: '#0D1117', eau: '#16212F', eau2: '#1B2939', jardin: '#101B18', trait: '243,238,228', or: '217,195,154' };
  var SERIF = '"Newsreader", Georgia, "Times New Roman", serif';
  var SANS = '"Jost", system-ui, -apple-system, "Segoe UI", sans-serif';

  function courbe(ctx, pts) {
    var i, mx, my;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length - 1; i++) {
      mx = (pts[i].x + pts[i + 1].x) / 2; my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }

  var STYLES = {
    '3': { l: 0.8, a: 0.15, r: 0.012 },
    '2': { l: 1.0, a: 0.22, r: 0.026 },
    'q': { l: 1.1, a: 0.26, r: 0.026 },
    '1': { l: 1.3, a: 0.36, r: 0.038 },
    'p': { l: 1.5, a: 0.30, r: 0.034 },
    'a': { l: 1.4, a: 0.32, r: 0.034 }
  };
  var ORDRE = ['3', '2', 'q', '1', 'p', 'a'];

  function dessinerFond(ctx, w, h, dpr, cam) {
    var s = cam.s, px = 1 / s, i, j, v, st, alpha, pts, il;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = C.fond; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2); ctx.scale(s, s); ctx.translate(-cam.x, -cam.y);
    var vx0 = cam.x - w / 2 / s, vx1 = cam.x + w / 2 / s, vy0 = cam.y - h / 2 / s, vy1 = cam.y + h / 2 / s;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // Les jardins
    ctx.fillStyle = C.jardin;
    for (i = 0; i < jardins.length; i++) {
      pts = jardins[i]; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (j = 1; j < pts.length; j++) { ctx.lineTo(pts[j].x, pts[j].y); }
      ctx.closePath(); ctx.fill();
    }

    // Les pistes des aéroports
    ctx.lineCap = 'butt'; ctx.strokeStyle = 'rgba(' + C.trait + ',.13)'; ctx.lineWidth = Math.max(0.06, 1.4 * px);
    ctx.beginPath();
    for (i = 0; i < pistes.length; i++) { ctx.moveTo(pistes[i][0].x, pistes[i][0].y); ctx.lineTo(pistes[i][1].x, pistes[i][1].y); }
    ctx.stroke(); ctx.lineCap = 'round';

    // La Seine et la Marne
    var le = Math.max(0.15, 2.6 * px);
    ctx.strokeStyle = C.eau; ctx.lineWidth = le * 0.7; courbe(ctx, marne); ctx.stroke();
    ctx.lineWidth = le; courbe(ctx, seine); ctx.stroke();
    if (s > 26) {
      // Le bras élargi autour des îles, puis les îles elles-mêmes
      var b0 = xy(48.8583, 2.3405), b1 = xy(48.8504, 2.3598);
      ctx.lineWidth = 0.33; ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
    }
    ctx.strokeStyle = C.eau2; ctx.lineWidth = le * 0.42; courbe(ctx, seine); ctx.stroke();
    if (s > 26) {
      ctx.strokeStyle = C.fond;
      for (i = 0; i < iles.length; i++) {
        il = iles[i]; ctx.lineWidth = il.l; ctx.beginPath(); ctx.moveTo(il.a.x, il.a.y); ctx.lineTo(il.b.x, il.b.y); ctx.stroke();
      }
    }

    // Les voies : d'abord leur emprise (visible de près), puis le trait fin
    var zoom = borne((s - 60) / 200, 0, 1);
    for (j = 0; j < ORDRE.length; j++) {
      st = STYLES[ORDRE[j]];
      alpha = st.a;
      if (ORDRE[j] === '2' || ORDRE[j] === 'q') { alpha *= borne((s - 6) / 16, 0.18, 1); }
      if (ORDRE[j] === '3') { alpha *= borne((s - 44) / 40, 0, 1); }
      if (alpha <= 0.004) { continue; }
      ctx.beginPath();
      for (i = 0; i < voies.length; i++) {
        v = voies[i];
        if (v.cls !== ORDRE[j]) { continue; }
        if (v.b[2] < vx0 || v.b[0] > vx1 || v.b[3] < vy0 || v.b[1] > vy1) { continue; }
        ctx.moveTo(v.pts[0].x, v.pts[0].y);
        for (var k = 1; k < v.pts.length; k++) { ctx.lineTo(v.pts[k].x, v.pts[k].y); }
      }
      if (st.r * s > 2.2) {
        ctx.strokeStyle = 'rgba(' + C.trait + ',' + (0.05 * borne((st.r * s - 2.2) / 3, 0, 1)).toFixed(3) + ')';
        ctx.lineWidth = st.r; ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(' + C.trait + ',' + alpha.toFixed(3) + ')';
      ctx.lineWidth = st.l * (1 + zoom * 0.35) * px; ctx.stroke();
    }
    ctx.restore();
  }

  /* « eviter » : des points à l'écran (repères) que les noms ne doivent pas recouvrir. */
  function dessinerNoms(ctx, w, h, cam, opacite, eviter) {
    var s = cam.s, i, j, n, X, Y, teinte, demi, gene;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (i = 0; i < noms.length; i++) {
      n = noms[i];
      if (s < n.min || s > n.max || (n.teinte === 'lieu' && s < 2.2)) { continue; }
      X = (n.x - cam.x) * s + w / 2; Y = (n.y - cam.y) * s + h / 2;
      if (X < -80 || X > w + 80 || Y < -20 || Y > h + 20) { continue; }
      ctx.font = 'italic 400 ' + (n.teinte === 'voie' ? 11.5 : 12.5) + 'px ' + SERIF;
      demi = ctx.measureText(n.t).width / 2;
      // Un nom de lieu dont le point est à l'image ne se laisse pas couper par le bord.
      if (n.teinte === 'lieu' && X > 0 && X < w && w > 2 * demi + 20) { X = borne(X, demi + 10, w - demi - 10); }
      if (eviter) {
        gene = false;
        for (j = 0; j < eviter.length; j++) {
          // Les noms de lieux ne cèdent la place qu'aux repères marqués « tout ».
          if (n.teinte === 'lieu' && !eviter[j].tout) { continue; }
          if (n.rot ? Math.hypot(X - eviter[j].x, Y - eviter[j].y) < demi * 0.75 + eviter[j].r
            : Math.abs(X - eviter[j].x) < demi + eviter[j].r
              && Math.abs(Y - (n.teinte === 'lieu' ? 13 : 0) - eviter[j].y) < 9 + (eviter[j].ry === undefined ? eviter[j].r : eviter[j].ry)) { gene = true; break; }
        }
        if (gene) { continue; }
      }
      teinte = n.teinte === 'eau' ? 'rgba(140,168,204,' + (0.62 * opacite) + ')'
        : n.teinte === 'voie' ? 'rgba(' + C.trait + ',' + (0.4 * opacite) + ')'
        : n.teinte === 'lieu' ? 'rgba(' + C.trait + ',' + (0.72 * opacite) + ')'
        : 'rgba(' + C.trait + ',' + (0.52 * opacite) + ')';
      ctx.save(); ctx.translate(X, Y);
      if (n.rot) { ctx.rotate(n.rot * Math.PI / 180); }
      ctx.font = 'italic 400 ' + (n.teinte === 'voie' ? 11.5 : 12.5) + 'px ' + SERIF;
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(13,17,23,' + (0.82 * opacite) + ')';
      ctx.strokeText(n.t, 0, n.teinte === 'lieu' ? -13 : 0);
      ctx.fillStyle = teinte; ctx.fillText(n.t, 0, n.teinte === 'lieu' ? -13 : 0);
      ctx.restore();
    }
  }

  function versEcran(p, w, h, cam) { return { x: (p.x - cam.x) * cam.s + w / 2, y: (p.y - cam.y) * cam.s + h / 2 }; }

  function dessinerFil(ctx, w, h, cam, tr, d0, d1, force) {
    var s = cam.s, px = 1 / s;
    if (d1 - d0 <= 0) { return; }
    ctx.save();
    ctx.translate(w / 2, h / 2); ctx.scale(s, s); ctx.translate(-cam.x, -cam.y);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    tracerPortion(ctx, tr, d0, d1);
    ctx.strokeStyle = 'rgba(' + C.or + ',' + (0.13 * force) + ')'; ctx.lineWidth = 9 * px; ctx.stroke();
    ctx.strokeStyle = 'rgba(' + C.or + ',' + (0.2 * force) + ')'; ctx.lineWidth = 5 * px; ctx.stroke();
    ctx.strokeStyle = 'rgba(' + C.or + ',' + force + ')'; ctx.lineWidth = 2 * px; ctx.stroke();
    ctx.restore();
  }

  function etiquette(ctx, texte, x, y, aligne) {
    ctx.font = '500 12px ' + SANS; ctx.textAlign = aligne || 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(13,17,23,.9)'; ctx.strokeText(texte, x, y);
    ctx.fillStyle = 'rgba(' + C.trait + ',.94)'; ctx.fillText(texte, x, y);
  }

  function repereDepart(ctx, e, t, texte, cote) {
    var onde = (t / 2200) % 1;
    ctx.beginPath(); ctx.arc(e.x, e.y, 7 + onde * 16, 0, 6.2832);
    ctx.strokeStyle = 'rgba(' + C.trait + ',' + (0.42 * (1 - onde)).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.arc(e.x, e.y, 7, 0, 6.2832); ctx.fillStyle = C.fond; ctx.fill();
    ctx.strokeStyle = 'rgba(' + C.trait + ',.95)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(e.x, e.y, 2.4, 0, 6.2832); ctx.fillStyle = 'rgba(' + C.trait + ',.95)'; ctx.fill();
    if (texte) { etiquette(ctx, texte, e.x + (cote === 'right' ? -14 : 14), e.y, cote === 'right' ? 'right' : 'left'); }
  }
  function repereArrivee(ctx, e, texte, cote) {
    ctx.beginPath(); ctx.arc(e.x, e.y, 8.5, 0, 6.2832); ctx.fillStyle = 'rgba(' + C.or + ',.18)'; ctx.fill();
    ctx.beginPath(); ctx.arc(e.x, e.y, 4.2, 0, 6.2832); ctx.fillStyle = 'rgb(' + C.or + ')'; ctx.fill();
    if (texte) { etiquette(ctx, texte, e.x + (cote === 'right' ? -14 : 14), e.y, cote === 'right' ? 'right' : 'left'); }
  }

  function rectRond(ctx, x, y, l, hh, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + l - r, y); ctx.quadraticCurveTo(x + l, y, x + l, y + r);
    ctx.lineTo(x + l, y + hh - r); ctx.quadraticCurveTo(x + l, y + hh, x + l - r, y + hh); ctx.lineTo(x + r, y + hh);
    ctx.quadraticCurveTo(x, y + hh, x, y + hh - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  /* La voiture vue du dessus, et ses phares. */
  function dessinerVoiture(ctx, e, ang, phares) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(ang);
    var g = ctx.createLinearGradient(10, 0, 78, 0);
    g.addColorStop(0, 'rgba(255,241,208,' + (0.46 * phares) + ')'); g.addColorStop(0.55, 'rgba(255,241,208,' + (0.12 * phares) + ')'); g.addColorStop(1, 'rgba(255,241,208,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(10, -4.5); ctx.lineTo(78, -22); ctx.lineTo(78, 22); ctx.lineTo(10, 4.5); ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 8;
    rectRond(ctx, -13, -6, 26, 12, 4.2); ctx.fillStyle = '#0A0C10'; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgb(' + C.or + ')'; ctx.lineWidth = 1.2; ctx.stroke();
    rectRond(ctx, 1.5, -4, 4.5, 8, 1.4); ctx.fillStyle = 'rgba(' + C.or + ',.34)'; ctx.fill();
    rectRond(ctx, -9, -3.6, 3, 7.2, 1.2); ctx.fillStyle = 'rgba(' + C.or + ',.2)'; ctx.fill();
    ctx.fillStyle = '#FFF3D6';
    ctx.beginPath(); ctx.arc(11.6, -3.7, 1.35, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(11.6, 3.7, 1.35, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(214,74,58,.95)'; ctx.fillRect(-13.4, -4.8, 1.5, 2.6); ctx.fillRect(-13.4, 2.2, 1.5, 2.6);
    ctx.restore();
  }

  function cadrage(pts, w, h, m, sMax, sMin) {
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, i;
    for (i = 0; i < pts.length; i++) { x0 = Math.min(x0, pts[i].x); x1 = Math.max(x1, pts[i].x); y0 = Math.min(y0, pts[i].y); y1 = Math.max(y1, pts[i].y); }
    var lw = Math.max(40, w - m.g - m.d), lh = Math.max(40, h - m.h - m.b);
    var s = borne(Math.min(lw / Math.max(x1 - x0, 0.02), lh / Math.max(y1 - y0, 0.02)), sMin || 3, sMax || 240);
    return { x: (x0 + x1) / 2 - (m.g - m.d) / (2 * s), y: (y0 + y1) / 2 - (m.h - m.b) / (2 * s), s: s };
  }

  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- La carte : une toile, une caméra, trois scènes ---------- */
  function Carte(toile) {
    this.c = toile; this.ctx = toile.getContext('2d');
    this.cam = { x: 0, y: 0, s: 50 }; this.w = 0; this.h = 0; this.dpr = 1; this.raf = 0; this.scene = null;
  }
  Carte.prototype.mesurer = function () {
    var w = this.c.clientWidth, h = this.c.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (!w || !h) { return false; }
    if (w !== this.w || h !== this.h || dpr !== this.dpr) {
      this.w = w; this.h = h; this.dpr = dpr;
      this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
    }
    return true;
  };
  Carte.prototype.arreter = function () { if (this.raf) { cancelAnimationFrame(this.raf); } this.raf = 0; };
  Carte.prototype.jouer = function (image) {
    var moi = this; this.arreter(); this.scene = image;
    (function tour(t) { moi.raf = requestAnimationFrame(tour); if (moi.mesurer()) { image(t || performance.now()); } })();
  };
  Carte.prototype.redessiner = function () { if (this.scene && this.mesurer()) { this.scene(performance.now()); } };

  /* Scène 1 : l'accueil. Paris la nuit, quelques voitures au loin. */
  Carte.prototype.ambiance = function (marges) {
    var moi = this, ctx = this.ctx, t0 = 0, impair = false;
    var centre = xy(48.8652, 2.3170);
    var rondes = [['etoile', 'bastille', 0], ['austn', 'garign', 0.35], ['clichy', 'nation', 0.6], ['denfert', 'gareest', 0.15], ['maillot', 'ecolemil', 0.8], ['opera', 'montparnasse', 0.45], ['trocadero', 'republique', 0.7]]
      .map(function (r) { var d = distances(r[0]); return { tr: trace(remonter(d.prec, r[1])), dec: r[2] }; });
    this.jouer(function (t) {
      if (!t0) { t0 = t; }
      impair = !impair; if (impair && !calme) { return; }
      var e = (t - t0) / 1000, m = typeof marges === 'function' ? marges() : marges, s = borne(moi.w / 6.4, 46, 72);
      moi.cam.s = s;
      moi.cam.x = centre.x + (calme ? 0 : Math.sin(e / 19) * 0.22);
      moi.cam.y = centre.y + (calme ? 0 : Math.cos(e / 23) * 0.14) - (m.h - m.b) / (2 * s);
      dessinerFond(ctx, moi.w, moi.h, moi.dpr, moi.cam);
      dessinerNoms(ctx, moi.w, moi.h, moi.cam, 0.8);
      if (calme) { moi.arreter(); return; }
      // Les lueurs : des voitures au loin
      var i, r, d, p, q, pe, qe, g;
      for (i = 0; i < rondes.length; i++) {
        r = rondes[i]; d = ((e * 0.16 + r.dec * r.tr.L) % (r.tr.L + 1.2)) - 0.6;
        if (d < 0 || d > r.tr.L) { continue; }
        p = position(r.tr, d); q = position(r.tr, Math.max(0, d - 0.42));
        pe = versEcran(p, moi.w, moi.h, moi.cam); qe = versEcran(q, moi.w, moi.h, moi.cam);
        var bord = borne(Math.min(d, r.tr.L - d) / 0.5, 0, 1);
        g = ctx.createLinearGradient(qe.x, qe.y, pe.x, pe.y);
        g.addColorStop(0, 'rgba(' + C.or + ',0)'); g.addColorStop(1, 'rgba(' + C.or + ',' + (0.55 * bord) + ')');
        ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
        ctx.save(); ctx.translate(moi.w / 2, moi.h / 2); ctx.scale(moi.cam.s, moi.cam.s); ctx.translate(-moi.cam.x, -moi.cam.y);
        tracerPortion(ctx, r.tr, Math.max(0, d - 0.42), d); ctx.restore(); ctx.stroke();
        ctx.beginPath(); ctx.arc(pe.x, pe.y, 5, 0, 6.2832); ctx.fillStyle = 'rgba(255,241,208,' + (0.13 * bord) + ')'; ctx.fill();
        ctx.beginPath(); ctx.arc(pe.x, pe.y, 1.7, 0, 6.2832); ctx.fillStyle = 'rgba(255,244,220,' + (0.95 * bord) + ')'; ctx.fill();
      }
    });
  };

  /* Scène 2 : le trajet avant de confirmer. Le fil se tend du départ à la destination. */
  Carte.prototype.trajet = function (it, o) {
    var moi = this, ctx = this.ctx, t0 = 0, tr = it ? it.trace : null;
    var lDep = lieu(o.depart), lArr = o.arrivee ? lieu(o.arrivee) : null, depart = noeuds[lDep.n];
    this.jouer(function (t) {
      if (!t0) { t0 = t; }
      var m = o.marges || { h: 34, b: 34, g: 44, d: 44 }, av = calme ? 1 : borne((t - t0 - 250) / 1500, 0, 1), k = 1 - Math.pow(1 - av, 3);
      if (tr) {
        moi.cam = cadrage(tr.pts, moi.w, moi.h, m, 150, 0.12);
      } else {
        moi.cam = { x: depart.x, y: depart.y - (m.h - m.b) / (2 * 120), s: 120 };
      }
      dessinerFond(ctx, moi.w, moi.h, moi.dpr, moi.cam);
      var de = versEcran(depart, moi.w, moi.h, moi.cam);
      // Les noms s'écartent du repère de départ et du coin où s'inscrit la distance.
      dessinerNoms(ctx, moi.w, moi.h, moi.cam, 0.7, [{ x: de.x, y: de.y, r: 12 }, { x: 86, y: moi.h - 22, r: 90, ry: 12, tout: true }]);
      if (tr) {
        dessinerFil(ctx, moi.w, moi.h, moi.cam, tr, 0, tr.L * k, 1);
        var fin = tr.pts[tr.pts.length - 1], fe = versEcran(fin, moi.w, moi.h, moi.cam);
        if (k > 0.98) { repereArrivee(ctx, fe, '', ''); }
        else { var pe = versEcran(position(tr, tr.L * k), moi.w, moi.h, moi.cam); ctx.beginPath(); ctx.arc(pe.x, pe.y, 2.6, 0, 6.2832); ctx.fillStyle = '#FFF3D6'; ctx.fill(); }
      } else {
        // Mise à disposition : un cercle discret autour du point de rendez-vous
        ctx.beginPath(); ctx.arc(de.x, de.y, 62, 0, 6.2832); ctx.strokeStyle = 'rgba(' + C.or + ',.5)'; ctx.setLineDash([2, 5]); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
      }
      repereDepart(ctx, de, calme ? 0 : t, '', '');
      // Loin des voies dessinées, le nom de la ville situe le repère.
      if (lDep.loin && lDep.ville) { etiquette(ctx, lDep.ville, de.x + (de.x > moi.w / 2 ? -14 : 14), de.y, de.x > moi.w / 2 ? 'right' : 'left'); }
      if (tr && k > 0.98 && lArr && lArr.loin && lArr.ville && !(lDep.loin && lDep.ville === lArr.ville)) {
        etiquette(ctx, lArr.ville, fe.x + (fe.x > moi.w / 2 ? -14 : 14), fe.y, fe.x > moi.w / 2 ? 'right' : 'left');
      }
      if (calme || t - t0 > 9000) { moi.arreter(); }
    });
  };

  /* Scène 3 : le suivi. La voiture approche, phares allumés ; la caméra l'accompagne.
     La même scène sert ensuite à la course : « arrivee » pose le repère de destination,
     « enchaine » repart de la caméra en place, « sMin » laisse reculer assez pour un long trajet. */
  Carte.prototype.suivi = function (ap, o) {
    var moi = this, ctx = this.ctx, tr = ap.trace, t0 = 0, duree = (o.duree || 40) * 1000, arrive = false, cap = null, premier = !o.enchaine;
    var but = tr.pts[tr.pts.length - 1], dernierMin = null, cote = null;
    this.jouer(function (t) {
      if (!t0) { t0 = t; }
      var av = borne((t - t0 - 900) / duree, 0, 1);
      var k = av < 0.5 ? 2 * av * av : 1 - Math.pow(-2 * av + 2, 2) / 2;     // départ et arrivée en douceur
      var d = tr.L * k, p = position(tr, d), m = typeof o.marges === 'function' ? o.marges() : o.marges;
      // La caméra garde la voiture et le point de rendez-vous à l'image, puis se rapproche
      var vise = cadrage([p, but], moi.w, moi.h, { h: m.h + 46, b: m.b + 46, g: 64, d: 64 }, 210, o.sMin || 14);
      if (premier) { moi.cam = vise; premier = false; }
      else { moi.cam.x += (vise.x - moi.cam.x) * 0.06; moi.cam.y += (vise.y - moi.cam.y) * 0.06; moi.cam.s += (vise.s - moi.cam.s) * 0.045; }
      if (cap === null) { cap = p.ang; }
      var da = Math.atan2(Math.sin(p.ang - cap), Math.cos(p.ang - cap)); cap += da * 0.14;

      dessinerFond(ctx, moi.w, moi.h, moi.dpr, moi.cam);
      var be = versEcran(but, moi.w, moi.h, moi.cam), pe = versEcran(p, moi.w, moi.h, moi.cam);
      // Le libellé du rendez-vous se range sous le repère, ou au-dessus si la voiture arrive par le bas
      // (avec une marge, pour ne pas sauter) ; il ne sort jamais de l'image.
      if (cote === null || Math.abs(pe.y - be.y) > 30) { cote = pe.y > be.y ? 'haut' : 'bas'; }
      var lx = borne(be.x, 48, moi.w - 48), ly = be.y + (cote === 'haut' ? -25 : 25);
      dessinerNoms(ctx, moi.w, moi.h, moi.cam, 0.85, [{ x: be.x, y: be.y, r: 14 }, { x: lx, y: ly, r: 40, ry: 6, tout: true }]);
      dessinerFil(ctx, moi.w, moi.h, moi.cam, tr, 0, d, 0.22);
      dessinerFil(ctx, moi.w, moi.h, moi.cam, tr, d, tr.L, 1);
      if (o.arrivee) { repereArrivee(ctx, be, '', ''); } else { repereDepart(ctx, be, t, '', ''); }
      if (o.texte) { etiquette(ctx, o.texte, lx, ly, 'center'); }
      dessinerVoiture(ctx, pe, cap, 1);
      if (o.surAvance) { o.surAvance(k); }

      var reste = Math.ceil(ap.min * (1 - k) - 0.001);
      if (reste !== dernierMin) { dernierMin = reste; if (o.surMinute) { o.surMinute(Math.max(reste, 0), k); } }
      if (av >= 1 && !arrive) { arrive = true; if (o.surArrivee) { o.surArrivee(); } }
    });
  };

  /* Le tracé de la Seine dans Paris, pour l'écran d'ouverture (un chemin SVG). */
  function seineSvg(l, h) {
    var pts = seine.slice(5, 34), x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, i, d, e, mx, my;
    for (i = 0; i < pts.length; i++) { x0 = Math.min(x0, pts[i].x); x1 = Math.max(x1, pts[i].x); y0 = Math.min(y0, pts[i].y); y1 = Math.max(y1, pts[i].y); }
    e = Math.min(l / (x1 - x0), h / (y1 - y0));
    var ox = (l - (x1 - x0) * e) / 2, oy = (h - (y1 - y0) * e) / 2;
    function P(p) { return [((p.x - x0) * e + ox).toFixed(1), ((p.y - y0) * e + oy).toFixed(1)]; }
    d = 'M' + P(pts[0]).join(' ');
    for (i = 1; i < pts.length - 1; i++) {
      mx = (pts[i].x + pts[i + 1].x) / 2; my = (pts[i].y + pts[i + 1].y) / 2;
      d += ' Q' + P(pts[i]).join(' ') + ' ' + P({ x: mx, y: my }).join(' ');
    }
    return d + ' L' + P(pts[pts.length - 1]).join(' ');
  }

  SL.vue.Carte = Carte;
  SL.vue.seineSvg = seineSvg;
})(window.SL);
