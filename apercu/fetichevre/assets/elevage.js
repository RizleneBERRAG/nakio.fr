/* L'élevage · « Une année au pré » : 6 arrêts sur un seul cadrage. 0 = le titre (printemps), 1 printemps, 2 été,
   3 automne, 4 hiver, 5 = le printemps suivant : le troupeau arrive devant la clôture, et le texte dit combien de chevreaux
   sont disponibles (liste de l'espace éleveur, chevreaux.js). */
(function () {
  "use strict";
  var intro = document.getElementById("ouverture");
  var plan = intro.querySelector(".plan");
  var avant = intro.querySelector(".avant");
  var saisons = {}; [].forEach.call(intro.querySelectorAll(".saison"), function (im) { saisons[im.getAttribute("data-s")] = im; });
  var kids = {}; [].forEach.call(intro.querySelectorAll(".kid"), function (k) { kids[k.getAttribute("data-k")] = k; });
  var blocs = [].slice.call(intro.querySelectorAll(".bloc"));
  var boutons = [].slice.call(intro.querySelectorAll(".saisons button"));
  var PW = 2400, PH = 1800;
  var RATIO = { "084": 1.287, "070": 1.157, "064": 1.529, "083": 1.192 };

  // saison, caméra (centre cx, cy en fractions du plan, zoom z au-dessus du « cover »), brume, herbe du premier plan, texte en haut ?
  var ETAPES = [
    { s: "printemps", cx: .5, cy: .45, z: 1, brume: .45, avant: 1 },
    { s: "printemps", cx: .45, cy: .5, z: 1.08, brume: .55, avant: 1 },
    { s: "ete", cx: .58, cy: .42, z: 1.04, brume: 0, avant: 1, haut: true, droite: true },
    { s: "automne", cx: .6, cy: .38, z: 1.1, brume: .6, avant: .55 },
    { s: "hiver", cx: .43, cy: .55, z: 1.12, brume: .35, avant: 0, nuit: true },
    { s: "printemps", cx: .52, cy: .8, z: 1, brume: .2, avant: 1, haut: true }
  ];
  // où se posent les chevreaux devant la clôture (x, y des pieds et hauteur t, en fractions du plan)
  var POSES = { "084": [.27, .975, .22], "070": [.47, .965, .2], "064": [.63, .95, .16], "083": [.8, .975, .22] };
  // téléphone debout : l'écran ne montre que 40 % du plan, la caméra passe lentement sur le groupe, de gauche à droite
  var PANO_DEBUT = { cx: .3, cy: .8, z: 1.08 }, PANO_FIN = { cx: .72, cy: .8, z: 1.08 }, tPano = null;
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
    plan.style.setProperty("--inv", (1 / s).toFixed(3)); // les étiquettes gardent la même taille à l'écran
    // l'herbe du premier plan est plus près : elle glisse un peu plus que le décor
    avant.style.transform = "translate3d(" + ((v.cx - .5) * -90).toFixed(1) + "px,0,0) scale(" + (1 + (v.z - 1) * 1.5).toFixed(3) + ")";
    if (immediat) { plan.offsetWidth; plan.style.transition = ""; avant.style.transition = ""; }
  }

  // une seule saison chargée à l'ouverture, les trois autres une fois la page affichée (ou dès qu'on y va)
  function charge(s) {
    var im = saisons[s], src = im && im.getAttribute("data-src");
    if (src && !im.getAttribute("src")) im.setAttribute("src", src);
  }
  window.addEventListener("load", function () { setTimeout(function () { Object.keys(saisons).forEach(charge); }, 400); });

  function surEtape(i, prec, immediat) {
    var v = ETAPES[i];
    charge(v.s);
    Object.keys(saisons).forEach(function (s) { saisons[s].classList.toggle("on", s === v.s); });
    blocs.forEach(function (b) { b.classList.toggle("actif", +b.getAttribute("data-i") === i); });
    boutons.forEach(function (b) { b.classList.toggle("actif", i > 0 && i < 5 && b.getAttribute("data-s") === v.s); });
    intro.classList.toggle("fin", i === ETAPES.length - 1);
    intro.classList.toggle("nuit", !!v.nuit);
    intro.classList.toggle("texte-haut", !!v.haut);
    intro.classList.toggle("cote-droit", !!v.droite);
    intro.style.setProperty("--brume", v.brume);
    intro.style.setProperty("--avant", v.avant);
    clearTimeout(tPano); plan.classList.remove("pano");
    if (i === ETAPES.length - 1 && mode === "mode-portrait") {
      camera(PANO_DEBUT, immediat);
      tPano = setTimeout(function () { plan.classList.add("pano"); camera(PANO_FIN); }, immediat ? 900 : 2600);
    } else camera(v, immediat);
  }

  boutons.forEach(function (b) { b.addEventListener("click", function () { Intro.aller(+b.getAttribute("data-aller")); }); });

  // Le dernier arrêt et le menu : d'après la liste des chevreaux de l'espace éleveur
  function remplit() {
    var C = window.Chevreaux, dispo = C.disponibles(), vis = C.visibles(), n = dispo.length, an = C.annee();
    intro.querySelector("[data-fin-sur]").textContent = an ? "Chevreaux nés en " + an : "Le printemps suivant";
    intro.querySelector("[data-fin-titre]").textContent = n ? "Au printemps, le troupeau s'agrandit."
      : (vis.length ? "Tous réservés cette année." : "La prochaine portée arrive au printemps.");
    intro.querySelector("[data-fin-noms]").textContent = n
      ? C.compte(n, "chevreau disponible", "chevreaux disponibles") + " : " + dispo.map(function (k) { return k.nom; }).join(", ") + "."
      : "Réservez dès maintenant un chevreau de la prochaine portée.";
    var m = document.querySelector("[data-compte-menu]");
    if (m) m.textContent = n ? C.compte(n, "disponible", "disponibles") : "bientôt";
  }
  remplit();
  window.addEventListener("storage", remplit);

  Intro.init({
    el: intro, total: ETAPES.length, apres: document.getElementById("suite"),
    surMesure: mesure,
    surEtape: surEtape
  });
  Intro.menu();
})();
