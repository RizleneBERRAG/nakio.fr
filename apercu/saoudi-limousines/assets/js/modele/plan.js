/* Saoudi Limousines · aperçu de l'application
   MODÈLE · Le plan comme réseau : la projection, le graphe des voies, le plus court chemin,
   l'itinéraire entre deux adresses, l'approche du chauffeur, et le raccord d'une adresse réelle
   trouvée par la recherche (voir « ajouter »). Aucune carte externe : tout se calcule dans la page.
   Aucun dessin ici : la carte se dessine dans vue/carte.js. */
(function (SL) {
  'use strict';

  var D = SL.modele.planDonnees, borne = SL.outils.borne;
  var PTS = D.PTS, VOIES = D.VOIES, SEINE = D.SEINE, MARNE = D.MARNE, ILES = D.ILES, JARDINS = D.JARDINS,
    PISTES = D.PISTES, NOMS = D.NOMS, LIEUX = D.LIEUX, GROUPES = D.GROUPES;

  /* ---------- Projection : des degrés vers des kilomètres autour de Paris ---------- */
  var KX = 73.2, KY = 111.2, LON0 = 2.32, LAT0 = 48.86;
  function xy(lat, lon) { return { x: (lon - LON0) * KX, y: (LAT0 - lat) * KY }; }

  /* ---------- Le graphe ---------- */
  var VITESSE = { a: 82, p: 48, q: 27, '1': 23, '2': 19, '3': 12 };
  var noeuds = {}, anonymes = 0;
  function noeud(ref) {
    if (typeof ref === 'string') {
      if (!noeuds[ref]) {
        if (!PTS[ref]) { throw new Error('Plan : point inconnu « ' + ref + ' »'); }
        var p = xy(PTS[ref][0], PTS[ref][1]);
        noeuds[ref] = { id: ref, x: p.x, y: p.y, e: [] };
      }
      return noeuds[ref];
    }
    var q = xy(ref[0], ref[1]), id = '_' + ref[0] + '_' + ref[1];
    if (!noeuds[id]) { noeuds[id] = { id: id, x: q.x, y: q.y, e: [] }; anonymes++; }
    return noeuds[id];
  }
  var voies = VOIES.map(function (v) {
    var cls = v[0], pts = v[1].map(noeud), i, a, b, d, w;
    var bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
    for (i = 0; i < pts.length; i++) {
      bx0 = Math.min(bx0, pts[i].x); bx1 = Math.max(bx1, pts[i].x);
      by0 = Math.min(by0, pts[i].y); by1 = Math.max(by1, pts[i].y);
      if (i === 0) { continue; }
      a = pts[i - 1]; b = pts[i];
      d = Math.hypot(a.x - b.x, a.y - b.y); w = d / VITESSE[cls] * 60;
      a.e.push({ to: b, d: d, w: w }); b.e.push({ to: a, d: d, w: w });
    }
    return { cls: cls, pts: pts, b: [bx0, by0, bx1, by1] };
  });
  var seine = SEINE.map(function (p) { return xy(p[0], p[1]); });
  var marne = MARNE.map(function (p) { return xy(p[0], p[1]); });
  var iles = ILES.map(function (i) { return { a: xy(i.a[0], i.a[1]), b: xy(i.b[0], i.b[1]), l: i.l }; });
  var pistes = PISTES.map(function (p) { return [xy(p[0][0], p[0][1]), xy(p[1][0], p[1][1])]; });
  var jardins = JARDINS.map(function (poly) { return poly.map(function (p) { return xy(p[0], p[1]); }); });
  var noms = NOMS.map(function (n) { var p = xy(n[1], n[2]); return { t: n[0], x: p.x, y: p.y, min: n[3], max: n[4], rot: n[5] || 0, teinte: n[6] || '' }; });

  /* Le plus court chemin, en minutes (Dijkstra, quelques centaines de points). */
  function distances(depart) {
    var dist = {}, prec = {}, vus = {}, u, du, k, i, e, nd;
    dist[depart] = 0;
    for (;;) {
      u = null; du = Infinity;
      for (k in dist) { if (!vus[k] && dist[k] < du) { du = dist[k]; u = k; } }
      if (u === null) { break; }
      vus[u] = true;
      for (i = 0; i < noeuds[u].e.length; i++) {
        e = noeuds[u].e[i]; nd = du + e.w;
        if (dist[e.to.id] === undefined || nd < dist[e.to.id]) { dist[e.to.id] = nd; prec[e.to.id] = u; }
      }
    }
    return { dist: dist, prec: prec };
  }
  function remonter(prec, arrivee) {
    var ids = [], k = arrivee;
    while (k !== undefined) { ids.unshift(k); k = prec[k]; }
    return ids.map(function (id) { return noeuds[id]; });
  }

  /* Une trace : des points, leurs distances cumulées, et de quoi se placer dessus. */
  function trace(pts) {
    var cum = [0], i;
    for (i = 1; i < pts.length; i++) { cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); }
    return { pts: pts, cum: cum, L: cum[cum.length - 1] };
  }
  function position(tr, d) {
    var n = tr.pts.length, i = 1, a, b, t, seg;
    if (n === 1) { return { x: tr.pts[0].x, y: tr.pts[0].y, ang: 0 }; }
    d = borne(d, 0, tr.L);
    while (i < n - 1 && tr.cum[i] < d) { i++; }
    a = tr.pts[i - 1]; b = tr.pts[i]; seg = tr.cum[i] - tr.cum[i - 1];
    t = seg > 0 ? (d - tr.cum[i - 1]) / seg : 0;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, ang: Math.atan2(b.y - a.y, b.x - a.x) };
  }

  var AUTRES = {};
  function lieu(id) { for (var i = 0; i < LIEUX.length; i++) { if (LIEUX[i].id === id) { return LIEUX[i]; } } return AUTRES[id] || null; }
  /* Les coordonnées réelles d'une adresse de l'aperçu, pour la confier à un GPS (Waze) :
     le point « gps » quand l'adresse en a un (dépose plus juste que le point du plan), sinon le point du plan.
     Contrôlés sur la carte de Waze le 08/12/2026 : Ponthieu, Montaigne, George-V, Vendôme, Concorde. */
  function gps(id) { var l = lieu(id), p = l ? (l.gps || PTS[l.n]) : null; return p ? { lat: p[0], lon: p[1] } : null; }

  /* ---------- Une adresse réelle, trouvée par la recherche ----------
     Elle devient un point du plan, à ses vraies coordonnées, relié aux voies dessinées les plus
     proches (trois au plus). L'itinéraire, la durée et le prix se calculent ensuite comme pour une
     adresse d'exemple. Loin des voies dessinées, le raccord est une ligne droite : distance et durée
     y sont estimées (un détour moyen, une vitesse qui monte avec la distance et hors de Paris). */
  var TRAFIC = 1.4, DETOUR = 1.22;
  // La vitesse de départ d'un raccord : 15 km/h dans Paris, jusqu'à 37 km/h à quinze kilomètres du centre.
  function allure(p) { return 15 + 22 * borne((Math.hypot(p.x, p.y) - 5) / 10, 0, 1); }
  function minutesRaccord(d, v0) { return d * DETOUR / (v0 + (140 - v0) * (1 - Math.exp(-d / 60))) * 60; }
  function relier(a, b, d, w) { a.e.push({ to: b, d: d, w: w }); b.e.push({ to: a, d: d, w: w }); }
  function ajouter(o) {
    if (AUTRES[o.id]) { return AUTRES[o.id]; }
    var p = xy(o.lat, o.lon), pieds = [], faits = {}, i, k, v, a, b, ux, uy, l2, t, d, m, f, q, da, db;
    // Le point le plus proche sur chaque voie
    for (i = 0; i < voies.length; i++) {
      v = voies[i]; m = null;
      for (k = 1; k < v.pts.length; k++) {
        a = v.pts[k - 1]; b = v.pts[k]; ux = b.x - a.x; uy = b.y - a.y; l2 = ux * ux + uy * uy;
        t = l2 > 0 ? borne(((p.x - a.x) * ux + (p.y - a.y) * uy) / l2, 0, 1) : 0;
        d = Math.hypot(p.x - a.x - ux * t, p.y - a.y - uy * t);
        if (!m || d < m.d) { m = { d: d, x: a.x + ux * t, y: a.y + uy * t, t: t, a: a, b: b, cls: v.cls }; }
      }
      if (m) { pieds.push(m); }
    }
    pieds.sort(function (g, h) { return g.d - h.d; });
    var n = { id: '@' + o.id, x: p.x, y: p.y, e: [] }, seuil = Math.max(pieds[0].d * 2.5, pieds[0].d + 0.6), v0 = allure(p);
    noeuds[n.id] = n;
    for (i = 0; i < pieds.length && i < 4 && pieds[i].d <= seuil; i++) {
      f = pieds[i];
      if (f.t < 0.03) { q = f.a; } else if (f.t > 0.97) { q = f.b; }
      else {
        // Un point d'entrée au milieu de la voie
        q = { id: n.id + '/' + i, x: f.x, y: f.y, e: [] }; noeuds[q.id] = q;
        da = Math.hypot(q.x - f.a.x, q.y - f.a.y); db = Math.hypot(q.x - f.b.x, q.y - f.b.y);
        relier(q, f.a, da, da / VITESSE[f.cls] * 60); relier(q, f.b, db, db / VITESSE[f.cls] * 60);
      }
      if (faits[q.id]) { continue; }
      faits[q.id] = true;
      relier(n, q, f.d, minutesRaccord(f.d, v0));
    }
    AUTRES[o.id] = {
      id: o.id, nom: o.nom, sous: o.sous, ville: o.ville || '', g: 'adresse', n: n.id, gps: [o.lat, o.lon],
      reel: true, accueil: !!o.accueil, loin: pieds[0].d > 4
    };
    return AUTRES[o.id];
  }

  /* Un itinéraire entre deux adresses, d'exemple ou réelles. */
  function itineraire(deId, versId) {
    var a = lieu(deId), b = lieu(versId);
    if (!a || !b) { return null; }
    var r = distances(a.n), na = noeuds[a.n], nb = noeuds[b.n], tr, n, bouts = 0;
    var parPlan = r.dist[b.n] === undefined ? Infinity : r.dist[b.n];
    // Deux adresses réelles : la ligne directe, quand passer par les voies du plan serait un vrai détour
    // (deux numéros d'une même rue, deux adresses d'une ville lointaine).
    var vol = Math.hypot(na.x - nb.x, na.y - nb.y), v0 = (allure(na) + allure(nb)) / 2;
    var droit = a.reel && b.reel ? minutesRaccord(vol, v0) : Infinity;
    if (parPlan === Infinity && droit === Infinity) { return null; }
    if (droit < parPlan * 0.6) { tr = trace([na, nb]); return { trace: tr, km: tr.L * DETOUR, min: droit * TRAFIC + 3 }; }
    tr = trace(remonter(r.prec, b.n)); n = tr.pts.length;
    if (!a.reel && !b.reel) { return { trace: tr, km: tr.L * 1.06, min: parPlan * TRAFIC + 3 }; }
    // Les raccords en ligne droite comptent avec leur détour ; le reste suit les voies du plan.
    if (n > 1 && a.reel) { bouts += tr.cum[1]; }
    if (n > 2 && b.reel) { bouts += tr.L - tr.cum[n - 2]; }
    // Le plan ne dessine que les grands axes : quand il impose un détour, les chiffres annoncés
    // restent ceux d'un trajet vraisemblable entre les deux points.
    return {
      trace: tr, km: Math.min((tr.L - bouts) * 1.06 + bouts * DETOUR, vol * 1.45 + 0.3),
      min: Math.min(parPlan, minutesRaccord(vol, v0) * 1.3) * TRAFIC + 3
    };
  }

  /* L'approche du chauffeur : il part d'un point du plan situé à quelques minutes.
     Autour d'une adresse loin des voies dessinées, aucun point n'est à la bonne distance :
     il part alors du chemin lui-même, à la bonne durée de l'arrivée. */
  function approche(lieuId, minutes) {
    var l = lieu(lieuId); if (!l) { return null; }
    var r = distances(l.n), cible = (minutes || 8) / TRAFIC, meilleur = null, ecart = Infinity, k, e, i, f, t0, t1, arrivee = noeuds[l.n];
    for (k in r.dist) {
      // Ni l'adresse elle-même, ni une autre adresse cherchée : le chauffeur vient d'un point du plan.
      if (k === l.n || k.charAt(0) === '@') { continue; }
      e = Math.abs(r.dist[k] - cible);
      // À écart égal, on préfère le point le plus éloigné à vol d'oiseau : l'arrivée se lit mieux.
      e -= Math.min(0.25, Math.hypot(noeuds[k].x - arrivee.x, noeuds[k].y - arrivee.y) * 0.05);
      if (e < ecart) { ecart = e; meilleur = k; }
    }
    if (meilleur === null) { return null; }
    var pts = remonter(r.prec, meilleur).reverse(), min = r.dist[meilleur];
    if (min > cible * 1.5) {
      for (i = 1; i < pts.length; i++) {
        t0 = r.dist[pts[i - 1].id]; t1 = r.dist[pts[i].id];
        if (t1 <= cible) {
          f = t0 > t1 ? (t0 - cible) / (t0 - t1) : 0;
          pts = [{ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f }].concat(pts.slice(i));
          break;
        }
      }
      min = cible;
    }
    return { trace: trace(pts), min: Math.max(2, Math.round(min * TRAFIC)) };
  }

  /* Vérification interne : toutes les adresses sont-elles reliées entre elles ? */
  function verifier() {
    var soucis = [], i, j, it;
    for (i = 0; i < LIEUX.length; i++) {
      if (!noeuds[LIEUX[i].n]) { soucis.push('Adresse hors plan : ' + LIEUX[i].id); continue; }
      for (j = 0; j < LIEUX.length; j++) {
        if (i === j) { continue; }
        it = itineraire(LIEUX[i].id, LIEUX[j].id);
        if (!it) { soucis.push('Pas de chemin : ' + LIEUX[i].id + ' → ' + LIEUX[j].id); }
      }
    }
    return { noeuds: Object.keys(noeuds).length, voies: voies.length, soucis: soucis };
  }

  SL.modele.plan = {
    lieux: LIEUX, groupes: GROUPES, lieu: lieu, gps: gps, ajouter: ajouter,
    itineraire: itineraire, approche: approche, verifier: verifier,
    // La géométrie projetée et les outils de tracé, pour la vue qui dessine la carte.
    xy: xy, noeuds: noeuds, voies: voies, seine: seine, marne: marne, iles: iles, pistes: pistes,
    jardins: jardins, noms: noms, distances: distances, remonter: remonter, trace: trace, position: position
  };
})(window.SL);
