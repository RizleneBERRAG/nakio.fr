/* Nouba · ce qui sert sur toutes les pages : menu plein écran, choix de commande, liens vers les sections de l'accueil,
   horaires (jour en cours, ouvert ou fermé). */
(function () {
  "use strict";
  var racine = document.documentElement;
  var COMMANDE = {
    livraison: "https://nouba-restaurant.com/order?type=delivery",
    emporter: "https://nouba-restaurant.com/order?type=pickup"
  };

  /* Fenêtres plein écran (menu, commande) : la page derrière ne bouge plus */
  function bloque(e) { if (!e.target.closest("[data-defile]")) e.preventDefault(); }
  function ouvrir(el) {
    el.classList.add("ouvert"); el.setAttribute("aria-hidden", "false");
    racine.classList.add("menu-actif");
    window.addEventListener("touchmove", bloque, { passive: false });
  }
  function fermer(el) {
    el.classList.remove("ouvert"); el.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".fenetre.ouvert")) {
      racine.classList.remove("menu-actif");
      window.removeEventListener("touchmove", bloque);
    }
  }

  window.Menu = {
    init: function () {
      var m = document.querySelector(".menu-plein");
      if (!m) return;
      document.querySelectorAll("[data-menu-ouvrir]").forEach(function (x) { x.addEventListener("click", function () { ouvrir(m); }); });
      m.querySelectorAll("[data-fermer], a").forEach(function (x) { x.addEventListener("click", function () { fermer(m); }); });
    }
  };

  var Commande = {
    init: function () {
      var c = document.querySelector(".commande");
      if (!c) return;
      document.querySelectorAll("[data-commande]").forEach(function (x) {
        x.addEventListener("click", function (e) {
          e.preventDefault();
          var m = document.querySelector(".menu-plein.ouvert");
          if (m) fermer(m);
          ouvrir(c);
        });
      });
      c.querySelectorAll("[data-fermer]").forEach(function (x) { x.addEventListener("click", function () { fermer(c); }); });
      c.addEventListener("click", function (e) { if (e.target === c) fermer(c); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") { document.querySelectorAll(".fenetre.ouvert").forEach(fermer); } });
    }
  };

  /* Sur l'accueil, un lien vers une section (#avis, index.html#avis) termine l'ouverture puis descend */
  function ancres() {
    var accueil = document.body.classList.contains("page-accueil");
    if (!accueil) return;
    document.querySelectorAll('a[href^="#"], a[href^="index.html#"]').forEach(function (a) {
      var id = a.getAttribute("href").split("#")[1];
      var cible = id && document.getElementById(id);
      if (!cible) return;
      a.addEventListener("click", function (e) {
        if (window.Intro && Intro.el && Intro.el.contains(cible)) return;
        e.preventDefault();
        if (window.Intro && Intro.el) Intro.passer(cible); else cible.scrollIntoView({ behavior: "smooth" });
        history.replaceState(null, "", "#" + id);
      });
    });
  }

  /* Horaires : minutes depuis minuit, une plage qui finit après minuit dépasse 1440. 0 = dimanche. */
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  var PLAGES = {
    0: [[900, 1440]],
    1: [],
    2: [[690, 900], [1080, 1440]],
    3: [[690, 900], [1080, 1440]],
    4: [[690, 900], [1080, 1440]],
    5: [[690, 1500]],
    6: [[690, 1500]]
  };
  function heure(m) {
    m = m % 1440;
    if (m === 0) return "minuit";
    var h = Math.floor(m / 60), mn = m % 60;
    return h + " h" + (mn ? " " + (mn < 10 ? "0" : "") + mn : "");
  }
  function statut(maintenant) {
    var j = maintenant.getDay(), m = maintenant.getHours() * 60 + maintenant.getMinutes();
    var hier = (j + 6) % 7, i, p;
    for (i = 0; i < PLAGES[hier].length; i++) { p = PLAGES[hier][i]; if (p[1] > 1440 && m < p[1] - 1440) return { ouvert: true, fin: p[1] }; }
    for (i = 0; i < PLAGES[j].length; i++) { p = PLAGES[j][i]; if (m >= p[0] && m < p[1]) return { ouvert: true, fin: p[1] }; }
    // prochaine ouverture
    for (var d = 0; d < 8; d++) {
      var jj = (j + d) % 7;
      for (i = 0; i < PLAGES[jj].length; i++) {
        p = PLAGES[jj][i];
        if (d > 0 || p[0] > m) return { ouvert: false, jour: d === 0 ? "aujourd'hui" : d === 1 ? "demain" : JOURS[jj], debut: p[0] };
      }
    }
    return { ouvert: false };
  }
  window.Horaires = { PLAGES: PLAGES, JOURS: JOURS, heure: heure, statut: statut };

  function horaires() {
    var maintenant = new Date(), j = maintenant.getDay();
    document.querySelectorAll("[data-jour]").forEach(function (li) {
      if (+li.getAttribute("data-jour") === j) li.classList.add("aujourdhui");
    });
    var s = statut(maintenant);
    document.querySelectorAll("[data-statut]").forEach(function (el) {
      el.classList.toggle("statut--ouvert", s.ouvert);
      el.textContent = s.ouvert ? "Ouvert maintenant, jusqu'à " + heure(s.fin)
        : s.debut != null ? "Fermé pour l'instant, ouvre " + s.jour + " à " + heure(s.debut) : "Fermé";
    });
  }

  function init() {
    Menu.init();
    Commande.init();
    ancres();
    horaires();
  }
  window.Site = { COMMANDE: COMMANDE, init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
