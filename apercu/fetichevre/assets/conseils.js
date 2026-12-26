/* Conseils · « le tour de l'enclos » : un seul décor (l'enclos prêt), la caméra va de conseil en conseil.
   0 = le titre, 1 le duo (deux chèvres du troupeau), 2 la pâture, 3 l'abri, 4 la clôture, 5 le râtelier, 6 = le départ.
   Puis la liste des 12 conseils, à cocher (gardée sur l'appareil). */
(function () {
  "use strict";
  var intro = document.getElementById("ouverture");
  var plan = intro.querySelector(".plan");
  var avant = intro.querySelector(".avant");
  var kids = {}; [].forEach.call(intro.querySelectorAll(".kid"), function (k) { kids[k.getAttribute("data-k")] = k; });
  var points = [].slice.call(intro.querySelectorAll(".point"));
  var blocs = [].slice.call(intro.querySelectorAll(".bloc"));
  var boutons = [].slice.call(intro.querySelectorAll(".saisons button"));
  var PW = 2400, PH = 1800;
  var RATIO = { "070": 1.157, "064": 1.529 };
  // les deux chèvres dans l'herbe, devant l'abri (x, y des pieds, hauteur, en fractions du plan)
  var POSES = { "070": [.17, .93, .19], "064": [.3, .965, .17] };

  // caméra (centre cx, cy en fractions du plan, zoom z au-dessus du « cover ») ; texte en haut ? à droite ?
  var ETAPES = [
    { cx: .5, cy: .5, z: 1, avant: 1 },
    { cx: .25, cy: .82, z: 1.5, avant: 1, haut: true },
    { cx: .55, cy: .8, z: 1.15, avant: 1, haut: true, droite: true },
    { cx: .36, cy: .6, z: 1.45, avant: .4 },
    { cx: .86, cy: .62, z: 1.5, avant: .4, haut: true },
    { cx: .6, cy: .64, z: 1.65, avant: 0, droite: true },
    { cx: .45, cy: .62, z: 1.04, avant: 1, haut: true }
  ];
  var mode = "mode-portrait", W = 0, H = 0;

  function choisitMode() {
    var l = window.innerWidth, h = intro.clientHeight;
    var m = (l >= 980 && h >= 560) ? "mode-large" : (l > h ? "mode-paysage" : "mode-portrait");
    if (m !== mode) intro.classList.remove(mode);
    mode = m; intro.classList.add(mode);
  }

  function pose() {
    Object.keys(POSES).forEach(function (k) {
      var v = POSES[k], el = kids[k], hh = v[2] * PH, ww = hh * RATIO[k];
      el.style.left = (v[0] * PW).toFixed(0) + "px"; el.style.top = (v[1] * PH).toFixed(0) + "px";
      el.style.height = hh.toFixed(0) + "px"; el.style.width = ww.toFixed(0) + "px";
      el.style.setProperty("--kw", ww.toFixed(0) + "px");
    });
  }

  function mesure() {
    choisitMode(); W = intro.clientWidth; H = intro.clientHeight;
    intro.classList.toggle("court", H < 600);
    pose();
  }

  function camera(v, immediat) {
    var cover = Math.max(W / PW, H / PH), s = cover * v.z;
    var tx = W * .5 - v.cx * PW * s, ty = H * .5 - v.cy * PH * s;
    tx = Math.min(0, Math.max(W - PW * s, tx));
    ty = Math.min(0, Math.max(H - PH * s, ty));
    if (immediat) { plan.style.transition = "none"; avant.style.transition = "none"; }
    plan.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";
    plan.style.setProperty("--inv", (1 / s).toFixed(3));   // les repères gardent la même taille à l'écran
    avant.style.transform = "translate3d(" + ((v.cx - .5) * -90).toFixed(1) + "px,0,0) scale(" + (1 + (v.z - 1) * 1.5).toFixed(3) + ")";
    if (immediat) { plan.offsetWidth; plan.style.transition = ""; avant.style.transition = ""; }
    return { tx: tx, ty: ty, s: s };
  }

  // un repère déjà vu qui tomberait sur l'en-tête, la barre du bas ou le texte est masqué
  function degage(c) {
    var b = intro.querySelector(".bloc.actif"), zone = null;
    if (b) [].forEach.call(b.children, function (e) {
      var r = e.getBoundingClientRect(); if (!r.width) return;
      zone = zone ? { l: Math.min(zone.l, r.left), t: Math.min(zone.t, r.top), r: Math.max(zone.r, r.right), b: Math.max(zone.b, r.bottom) } : { l: r.left, t: r.top, r: r.right, b: r.bottom };
    });
    var o = intro.getBoundingClientRect();
    points.forEach(function (p) {
      var x = c.tx + parseFloat(p.style.left) / 100 * PW * c.s, y = c.ty + parseFloat(p.style.top) / 100 * PH * c.s, m = 26;
      var gene = y < 100 || y > H - 80 ||
        (zone && x > zone.l - o.left - m && x < zone.r - o.left + m && y > zone.t - o.top - m && y < zone.b - o.top + m);
      p.classList.toggle("masque", gene && !p.classList.contains("actif"));
    });
  }

  function surEtape(i, prec, immediat) {
    var v = ETAPES[i], fin = i === ETAPES.length - 1;
    blocs.forEach(function (b) { b.classList.toggle("actif", +b.getAttribute("data-i") === i); });
    boutons.forEach(function (b) { b.classList.toggle("actif", +b.getAttribute("data-aller") === i); });
    points.forEach(function (p) { var n = +p.getAttribute("data-p"); p.classList.toggle("actif", n === i); p.classList.toggle("vu", n < i); });
    intro.classList.toggle("fin", fin);
    intro.classList.toggle("depart", i === 0 || fin);
    intro.classList.toggle("texte-haut", !!v.haut);
    intro.classList.toggle("cote-droit", !!v.droite);
    intro.style.setProperty("--avant", v.avant);
    degage(camera(v, immediat));
  }

  boutons.forEach(function (b) { b.addEventListener("click", function () { Intro.aller(+b.getAttribute("data-aller")); }); });
  points.forEach(function (p) { p.addEventListener("click", function () { Intro.aller(+p.getAttribute("data-p")); }); });

  var m = document.querySelector("[data-compte-menu]");
  function menuCompte() { var n = window.Chevreaux.disponibles().length; if (m) m.textContent = n ? window.Chevreaux.compte(n, "disponible", "disponibles") : "bientôt"; }
  menuCompte(); window.addEventListener("storage", menuCompte);

  // La liste à cocher, gardée sur l'appareil
  var CLE = "fetichevre-conseils-1", cases = [].slice.call(document.querySelectorAll("[data-liste-conseils] input")), compte = document.querySelector("[data-liste-compte]");
  var coches = {}; try { coches = JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) {}
  function bilan() {
    var n = cases.filter(function (c) { return c.checked; }).length;
    compte.textContent = n === cases.length ? "Tout est prêt pour l'arrivée." : n ? n + " sur " + cases.length + " : c'est en bonne voie." : "";
  }
  cases.forEach(function (c) {
    c.checked = !!coches[c.getAttribute("data-c")];
    c.addEventListener("change", function () {
      coches[c.getAttribute("data-c")] = c.checked;
      try { localStorage.setItem(CLE, JSON.stringify(coches)); } catch (e) {}
      bilan();
    });
  });
  bilan();

  Intro.init({
    el: intro, total: ETAPES.length, apres: document.getElementById("liste"),
    surMesure: mesure,
    surEtape: surEtape
  });
  Intro.menu();
})();
