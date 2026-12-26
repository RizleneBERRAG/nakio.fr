/* Accueil · « La traversée » : 7 arrêts le long du panorama.
   0 l'arrivée (le nom) · 1 le pays (on lève les yeux vers le Perche) · 2 le troupeau (la mère et son petit) ·
   3 les robes · 4 les chevreaux de l'année (la liste de l'espace éleveur, quel que soit leur nombre) ·
   5 les tailles (les gabarits de ces chevreaux) · 6 la barrière au bout du pré (réserver).
   Les chèvres du décor sont celles du troupeau : elles ne changent pas d'une portée à l'autre.
   La caméra déplace et zoome le monde ; l'herbe du premier plan suit plus vite (profondeur) ; la brume se lève et la lumière
   monte d'un arrêt à l'autre. */
(function () {
  "use strict";
  var intro = document.getElementById("ouverture");
  var monde = intro.querySelector(".monde");
  var avant = intro.querySelector(".avant");
  var blocs = [].slice.call(intro.querySelectorAll(".bloc"));
  var vue = intro.querySelector(".repere__vue");
  var ici = intro.querySelector(".repere__ici");
  var points = [].slice.call(intro.querySelectorAll(".repere__point"));
  var C = window.Chevreaux;

  // x : où regarde la caméra (fraction de la largeur du panorama) · y : hauteur visée (fraction) · z : zoom
  var ARRETS = [
    { x: 0, z: 1, nom: "L'arrivée", brume: .85, soleil: .22 },
    { x: .1, y: .4, z: 1.45, nom: "L'élevage", brume: .75, soleil: .32 },
    { x: .27, y: .67, z: 1.06, nom: "Le troupeau", brume: .6, soleil: .4 },
    { x: .43, y: .67, z: 1.06, nom: "Les robes", droite: true, brume: .5, soleil: .48 },
    { x: .6, y: .66, z: 1.02, nom: "Les chevreaux de l'année", brume: .42, soleil: .55 },
    { x: .82, z: 1, nom: "Les tailles", brume: .35, soleil: .62 },
    { x: .905, z: 1.04, nom: "La barrière", brume: .3, soleil: .66 }
  ];
  var mode = "mode-portrait", W = 0, H = 0, Hm = 0;

  function choisitMode() {
    var l = window.innerWidth, h = intro.clientHeight;
    var m = (l >= 980 && h >= 560) ? "mode-large" : (l > h ? "mode-paysage" : "mode-portrait");
    if (m !== mode) intro.classList.remove(mode);
    mode = m; intro.classList.add(mode);
  }

  // ---------- Ce qui vient de la liste des chevreaux ----------
  function remplit() {
    var vis = C.visibles(), dispo = C.disponibles(), n = dispo.length, an = C.annee();
    var e = C.echappe;

    // l'arrivée et le menu : le nombre de chevreaux disponibles
    var dt = intro.querySelector("[data-compte]"), dd = intro.querySelector("[data-compte-texte]");
    if (n) { dt.textContent = n; dd.textContent = n > 1 ? "chevreaux disponibles" : "chevreau disponible"; }
    else { dt.textContent = "Printemps"; dd.textContent = "prochaines naissances"; }
    var m = document.querySelector("[data-compte-menu]");
    if (m) m.textContent = n ? C.compte(n, "disponible", "disponibles") : "bientôt";

    // l'arrêt des chevreaux de l'année : autant de photos qu'il y en a, jusqu'à la place disponible, puis « + N »
    var reserves = vis.length - n;
    intro.querySelector("[data-portee-sur]").textContent = an ? "Les chevreaux nés en " + an : "Les chevreaux de l'année";
    var titre = n ? C.compte(n, "chevreau disponible", "chevreaux disponibles")
      : (reserves ? "Tous réservés cette année." : "La prochaine portée arrive au printemps.");
    if (n && reserves) titre += ", " + C.compte(reserves, "réservé", "réservés");
    intro.querySelector("[data-portee-titre]").textContent = titre;
    var place = mode === "mode-large" ? 6 : mode === "mode-paysage" ? 5 : 4;
    var montres = vis.length > place ? vis.slice(0, place - 1) : vis;
    var html = montres.map(function (k) {
      var t = C.taille(k.taille);
      return '<li class="' + (k.statut === "reserve" ? "reserve" : "") + '"><span class="portee__photo"><img class="tard" data-tard="' + e(C.vignette(k)) + '" alt="" width="300" height="400">' +
        (k.statut === "reserve" ? "<em>Réservé</em>" : "") + '</span><b>' + e(k.nom) + '</b><small>' + (k.sexe === "Femelle" ? "Femelle" : "Mâle") + " · " + t.court + "</small></li>";
    }).join("");
    if (vis.length > montres.length) html += '<li class="plus"><a href="#chevreaux" data-passer><span>+ ' + (vis.length - montres.length) + "</span><small>Voir tout</small></a></li>";
    var ul = intro.querySelector("[data-portee-photos]");
    ul.innerHTML = html;
    ul.style.setProperty("--n", Math.max(1, Math.min(place, vis.length)));
    ul.hidden = !vis.length;
    if (window.Intro && Intro.tard) Intro.tard();
    [].forEach.call(ul.querySelectorAll("[data-passer]"), function (a) { a.addEventListener("click", function (ev) { ev.preventDefault(); Intro.passer(); }); });

    // les tailles : les gabarits des chevreaux de la liste
    var parTaille = {};
    vis.forEach(function (k) { (parTaille[k.taille] = parTaille[k.taille] || []).push(k.nom); });
    var ids = C.TAILLES.map(function (t) { return t.id; }).filter(function (id) { return parTaille[id]; });
    [].forEach.call(intro.querySelectorAll(".echelle li"), function (li) { li.classList.toggle("oui", !!parTaille[li.getAttribute("data-t")]); });
    intro.querySelector("[data-tailles-titre]").textContent = ids.length
      ? (ids.length === 1 ? "Un gabarit cette année." : C.MOTS[ids.length] + " gabarits cette année.")
      : "Cinq tailles, d'Extra Toy à Demi-naine.";
    intro.querySelector("[data-tailles-legende]").innerHTML = ids.map(function (id) {
      return "<span><b>" + C.taille(id).nom + "</b> " + parTaille[id].map(e).join(", ") + "</span>";
    }).join("");

    // la liste sous l'ouverture
    var liste = document.querySelector("[data-liste]");
    if (liste) {
      liste.innerHTML = vis.length ? vis.map(C.carte).join("")
        : '<li class="vide">Pas de chevreau disponible pour le moment. Les naissances arrivent au printemps : contactez-nous pour réserver dans la prochaine portée.</li>';
      document.querySelector("[data-liste-sur]").textContent = an ? "Chevreaux nés en " + an : "Prochaine portée au printemps";
      document.querySelector("[data-maj]").textContent = "Liste tenue à jour par l'éleveur · dernière mise à jour le " + C.dateLongue(C.lit().maj) + ".";
      if (window.Intro && Intro.tard) Intro.tard();
    }
  }

  function mesure() {
    var avantMode = mode;
    choisitMode();
    W = intro.clientWidth; H = intro.clientHeight;
    intro.classList.toggle("court", H < 600);
    // ordinateur : le monde est un peu plus grand que l'écran, pour que la caméra voyage vraiment
    Hm = Math.round(mode === "mode-large" ? H * 1.3 : Math.max(H, W * .4));
    monde.style.setProperty("--Hm", Hm + "px");
    avant.style.setProperty("--avant-l", Math.round(W + Hm * 4 * 1.5 * 1.3 + 400) + "px");
    if (mode !== avantMode) remplit();
  }

  function camera(a, immediat) {
    var s = a.z || 1, Ww = Hm * 4 * s, Hh = Hm * s, px;
    if (mode === "mode-portrait") px = .5;
    else if (mode === "mode-paysage") px = .68;
    else px = a.droite ? .36 : .64;
    var tx = a.x === 0 ? 0 : W * px - a.x * Ww;
    tx = Math.min(0, Math.max(W - Ww, tx));
    var py = mode === "mode-portrait" ? .66 : .6;
    var ty = a.y == null ? (H - Hh) * .85 : H * py - a.y * Hh;
    ty = Math.min(0, Math.max(H - Hh, ty));
    var elems = [monde, avant, vue];
    if (immediat) elems.forEach(function (e) { e.style.transition = "none"; });
    monde.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) scale(" + s.toFixed(3) + ")";
    // le premier plan est plus près : il glisse 1,3 fois plus vite et grossit un peu plus au zoom
    avant.style.transform = "translate3d(" + (tx * 1.3).toFixed(1) + "px,0,0) scale(" + (1 + (s - 1) * 1.2).toFixed(3) + ")";
    vue.style.left = (-tx / Ww * 100).toFixed(2) + "%";
    vue.style.width = (W / Ww * 100).toFixed(2) + "%";
    if (immediat) { monde.offsetWidth; elems.forEach(function (e) { e.style.transition = ""; }); }
  }

  function surEtape(i, prec, immediat) {
    var a = ARRETS[i];
    blocs.forEach(function (b) { b.classList.toggle("actif", +b.getAttribute("data-i") === i); });
    points.forEach(function (p) { p.classList.toggle("actif", +p.getAttribute("data-aller") === i); });
    intro.classList.toggle("cote-droit", !!a.droite);
    intro.style.setProperty("--brume", a.brume);
    intro.style.setProperty("--soleil", a.soleil);
    ici.textContent = a.nom;
    camera(a, immediat);
  }

  points.forEach(function (p) {
    p.addEventListener("click", function () { Intro.aller(+p.getAttribute("data-aller")); });
  });
  // l'éleveur a changé la liste dans un autre onglet (espace éleveur) : la page suit
  window.addEventListener("storage", remplit);

  Intro.init({
    el: intro, total: ARRETS.length, apres: document.getElementById("suite"),
    surMesure: mesure,
    surEtape: surEtape
  });
  remplit();
  Intro.menu();
  // « Tailles » (en-tête et menu) : on remonte à l'arrêt des tailles de la prairie
  document.querySelectorAll("[data-etape]").forEach(function (a) {
    a.addEventListener("click", function (ev) {
      ev.preventDefault();
      window.scrollTo(0, 0);
      Intro.aller(+a.getAttribute("data-etape"));
    });
  });
})();
