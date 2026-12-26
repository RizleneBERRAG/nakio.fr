/* FétiChèvre · moteur de l'ouverture (repris de l'aperçu Nouba, validé sur iPhone le 25/12/2026) : une scène plein écran en étapes, puis la page défile normalement.
   Doigt : un glissé = une étape tant que l'ouverture n'est pas finie (la page ne bouge pas, les barres de Safari
   restent sorties). Molette et clavier : pareil en haut de page. À la dernière étape, le geste suivant fait défiler. */
(function () {
  "use strict";
  var racine = document.documentElement;

  /* Hauteur visible : sonde en 100svh (ou forcée par ?ecran=641 pour les essais) */
  var forcee = (location.search.match(/[?&]ecran=(\d+)/) || [])[1];
  if (forcee) racine.style.setProperty("--ecran-court", forcee + "px");
  var sonde = document.createElement("div");
  sonde.className = "sonde";
  document.body.appendChild(sonde);
  var derniereLargeur = 0, derniereHauteur = 0;
  function mesure(force) {
    var l = window.innerWidth, h = Math.round(sonde.getBoundingClientRect().height);
    if (!force && l === derniereLargeur && h === derniereHauteur) return false;
    derniereLargeur = l; derniereHauteur = h;
    racine.style.setProperty("--h", h + "px");
    return true;
  }
  mesure(true);

  var Intro = {
    etape: 0, total: 1, verrou: false, el: null, surEtape: null, surMesure: null, apres: null,
    init: function (opts) {
      this.el = opts.el; this.total = opts.total; this.surEtape = opts.surEtape; this.surMesure = opts.surMesure || function () {};
      this.apres = opts.apres || null;
      var self = this;
      this.surMesure();
      this.surEtape(0, -1, true);
      racine.setAttribute("data-etape", 0);
      racine.classList.add("intro-en-cours");
      window.addEventListener("resize", function () { if (mesure(false)) { self.surMesure(); self.surEtape(self.etape, self.etape, true); } });
      if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { self.surMesure(); self.surEtape(self.etape, self.etape, true); });
      this.ecoute();
      var demande = (location.search.match(/[?&]etape=(\d+)/) || [])[1];
      if (demande) this.aller(+demande, true);
      // arrivée sur une ancre (index.html#avis) : l'ouverture est passée d'office
      var ancre = location.hash && document.getElementById(location.hash.slice(1));
      if (ancre && !this.el.contains(ancre)) {
        this.aller(this.total - 1, true);
        setTimeout(function () { ancre.scrollIntoView(); }, 60);
      }
      document.querySelectorAll("[data-passer]").forEach(function (b) {
        b.addEventListener("click", function (e) { e.preventDefault(); self.passer(); });
      });
    },
    enHaut: function () { return (window.scrollY || window.pageYOffset) <= 2; },
    aller: function (i, immediat) {
      i = Math.max(0, Math.min(this.total - 1, i));
      if (i === this.etape && !immediat) return;
      var prec = this.etape; this.etape = i;
      racine.setAttribute("data-etape", i);
      racine.classList.toggle("intro-en-cours", i < this.total - 1);
      this.surEtape(i, prec, !!immediat);
      var self = this; this.verrou = true;
      clearTimeout(this._t); this._t = setTimeout(function () { self.verrou = false; }, immediat ? 0 : 720);
    },
    /* Fin de l'ouverture, puis on descend vers un élément (par défaut la suite de la page) */
    passer: function (cible) {
      this.aller(this.total - 1, true);
      cible = cible || this.apres;
      if (cible) setTimeout(function () { cible.scrollIntoView({ behavior: "smooth" }); }, 30);
    },
    suivante: function () {
      if (this.etape < this.total - 1) { this.aller(this.etape + 1); return true; }
      return false;
    },
    precedente: function () {
      if (this.etape > 0) { this.aller(this.etape - 1); return true; }
      return false;
    },
    ecoute: function () {
      var self = this, el = this.el, y0 = null, x0 = null, decide = null;
      el.addEventListener("touchstart", function (e) {
        if (e.touches.length !== 1) { y0 = null; return; }
        y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; decide = null;
      }, { passive: true });
      el.addEventListener("touchmove", function (e) {
        if (y0 === null) return;
        var dy = y0 - e.touches[0].clientY;
        if (decide === null) {
          // décidé dès le premier mouvement (Safari ignore un preventDefault tardif)
          // vers le bas de la page (dy >= 0) : on garde la main tant qu'il reste des étapes
          if (!self.enHaut()) decide = "natif";
          else if (dy >= 0) decide = self.etape < self.total - 1 ? "etape" : "natif";
          else decide = self.etape > 0 ? "etape" : "natif";
        }
        if (decide === "etape" && e.cancelable) e.preventDefault();
      }, { passive: false });
      el.addEventListener("touchend", function (e) {
        if (y0 === null) return;
        var t = e.changedTouches[0], dy = y0 - t.clientY, dx = x0 - t.clientX;
        if (decide === "etape" && Math.abs(dy) > 28 && Math.abs(dy) > Math.abs(dx) && !self.verrou) {
          if (dy > 0) self.suivante(); else self.precedente();
        }
        y0 = null; decide = null;
      }, { passive: true });

      var cumul = 0, tCumul = 0;
      el.addEventListener("wheel", function (e) {
        if (!self.enHaut()) return;
        var bas = e.deltaY > 0;
        if (bas && self.etape >= self.total - 1) return; // dernière étape : la page défile
        if (!bas && self.etape === 0) return;
        e.preventDefault();
        var now = Date.now();
        if (now - tCumul > 260) cumul = 0;
        tCumul = now; cumul += e.deltaY;
        if (self.verrou || Math.abs(cumul) < 40) return;
        cumul = 0;
        if (bas) self.suivante(); else self.precedente();
      }, { passive: false });

      window.addEventListener("keydown", function (e) {
        if (!self.enHaut() || e.target.closest("input,textarea,select,button")) return;
        var bas = ["ArrowDown", "PageDown", " "].indexOf(e.key) >= 0, haut = ["ArrowUp", "PageUp"].indexOf(e.key) >= 0;
        if (bas && self.etape < self.total - 1) { e.preventDefault(); if (!self.verrou) self.suivante(); }
        else if (haut && self.etape > 0) { e.preventDefault(); if (!self.verrou) self.precedente(); }
      });
    }
  };

  /* Caméra sur une image : centre (cx, cy) de l'image, en fractions, posé au point (px, py) de la boîte, zoom z
     au-dessus du « cover ». La transformation est sur l'<img> elle-même. */
  Intro.camera = function (img, boite, v) {
    var W = boite.clientWidth, H = boite.clientHeight;
    var iw = img.naturalWidth || +img.getAttribute("width"), ih = img.naturalHeight || +img.getAttribute("height");
    if (!iw || !ih || !W || !H) return;
    var cover = Math.max(W / iw, H / ih), s = cover * (v.z || 1);
    var tx = W * (v.px == null ? .5 : v.px) - v.cx * iw * s;
    var ty = H * (v.py == null ? .5 : v.py) - v.cy * ih * s;
    tx = Math.min(0, Math.max(W - iw * s, tx));
    ty = Math.min(0, Math.max(H - ih * s, ty));
    img.style.width = iw + "px"; img.style.height = ih + "px";
    img.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";
  };

  /* Images secondaires (chèvres du décor, vignettes) : chargées une fois le décor arrivé, pour qu'il ait tout le débit
     sur un téléphone en 4G. Elles apparaissent en fondu. Au plus tard après 12 s (décor en panne). */
  var tardPret = false;
  Intro.tard = function () {
    if (!tardPret) return;
    [].forEach.call(document.querySelectorAll("img[data-tard]"), function (im) {
      var src = im.getAttribute("data-tard");
      im.removeAttribute("data-tard");
      im.addEventListener("load", function () { im.classList.add("arrive"); });
      im.addEventListener("error", function () { im.classList.add("arrive"); });
      im.setAttribute("src", src);
    });
  };
  function tardGo() { if (tardPret) return; tardPret = true; Intro.tard(); }
  var decor = document.querySelector("img[data-decor]");
  if (!decor || (decor.complete && decor.naturalWidth)) tardGo();
  else { decor.addEventListener("load", tardGo); decor.addEventListener("error", tardGo); setTimeout(tardGo, 12000); }

  /* Menu plein écran : un seul écouteur touchmove non passif, posé seulement menu ouvert */
  Intro.menu = function () {
    var menu = document.querySelector(".menu"); if (!menu) return;
    function bloque(e) { if (!e.target.closest(".menu__liens")) e.preventDefault(); }
    function ouvre() { menu.classList.add("ouvert"); racine.classList.add("menu-actif"); window.addEventListener("touchmove", bloque, { passive: false }); }
    function ferme() { menu.classList.remove("ouvert"); racine.classList.remove("menu-actif"); window.removeEventListener("touchmove", bloque); }
    document.querySelectorAll("[data-menu]").forEach(function (b) { b.addEventListener("click", ouvre); });
    menu.querySelectorAll("[data-fermer], a").forEach(function (b) { b.addEventListener("click", ferme); });
    window.addEventListener("keydown", function (e) { if (e.key === "Escape") ferme(); });
  };

  window.Intro = Intro;
})();
