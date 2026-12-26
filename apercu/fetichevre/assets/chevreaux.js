/* Les chevreaux de l'élevage : une seule liste, que l'éleveur tient à jour depuis son espace (espace.html).
   Toutes les pages la lisent : l'ouverture de l'accueil, la liste des chevreaux, les tailles, la page L'élevage, le menu.
   Aperçu : la liste de départ est celle de leur site au 25/12/2026 ; les changements faits dans l'espace éleveur
   restent dans ce navigateur (localStorage). Dans le vrai site, ils iront dans une base en ligne. */
window.Chevreaux = (function () {
  "use strict";
  var CLE = "fetichevre-chevreaux-1";

  // Les tailles de leur site : au garrot, à 3 ans
  var TAILLES = [
    { id: "extra-toy", nom: "Extra Toy", court: "Extra Toy", cm: "moins de 38 cm", echelle: "< 38" },
    { id: "toy", nom: "Toy / Miniature", court: "Toy", cm: "39 à 42 cm", echelle: "39–42" },
    { id: "extra-naine", nom: "Extra Naine", court: "Extra Naine", cm: "43 à 45 cm", echelle: "43–45" },
    { id: "naine", nom: "Naine", court: "Naine", cm: "46 à 50 cm", echelle: "46–50" },
    { id: "demi-naine", nom: "Demi-naine", court: "Demi-naine", cm: "environ 50 cm", echelle: "~ 50" }
  ];
  var SEXES = ["Femelle", "Mâle castré", "Mâle"];
  var STATUTS = { disponible: "Disponible", reserve: "Réservé", vendu: "Vendu" };

  // Leur base au 25/12/2026 : les 5 chevreaux disponibles, avec leurs photos
  var DEPART = {
    maj: "2026-12-25",
    liste: [
      { id: "arakel", nom: "ARAKEL", sexe: "Mâle castré", ne: "2026-06-21", taille: "extra-naine", statut: "disponible", photo: "assets/img/arakel-600.jpg" },
      { id: "lally-f", nom: "LALLY F", sexe: "Femelle", ne: "2026-03-21", taille: "toy", statut: "disponible", photo: "assets/img/lally-f-600.jpg" },
      { id: "izia-f2", nom: "IZIA F2", sexe: "Femelle", ne: "2026-03-24", taille: "extra-naine", statut: "disponible", photo: "assets/img/izia-f2-600.jpg" },
      { id: "penelope-f", nom: "PENELOPE F", sexe: "Femelle", ne: "2026-03-27", taille: "extra-naine", statut: "disponible", photo: "assets/img/penelope-f-600.jpg" },
      { id: "endza-f", nom: "ENDZA F", sexe: "Femelle", ne: "2026-03-27", taille: "toy", statut: "disponible", photo: "assets/img/endza-f-600.jpg" }
    ]
  };

  function lit() {
    try { var s = localStorage.getItem(CLE); if (s) { var d = JSON.parse(s); if (d && d.liste) return d; } } catch (e) {}
    return JSON.parse(JSON.stringify(DEPART));
  }
  function ecrit(d) {
    d.maj = new Date().toISOString().slice(0, 10);
    localStorage.setItem(CLE, JSON.stringify(d));
  }

  function taille(id) { for (var i = 0; i < TAILLES.length; i++) if (TAILLES[i].id === id) return TAILLES[i]; return TAILLES[2]; }
  function date(iso) { if (!iso) return ""; var p = iso.split("-"); return p[2] + "/" + p[1] + "/" + p[0].slice(2); }
  function dateLongue(iso) { var p = iso.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function ne(k) { return k.sexe === "Femelle" ? "née" : "né"; }
  function echappe(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // Ce que voit le public : pas les vendus ; les disponibles d'abord, puis les réservés ; du plus âgé au plus jeune
  function visibles() {
    return lit().liste.filter(function (k) { return k.statut !== "vendu"; }).sort(function (a, b) {
      if (a.statut !== b.statut) return a.statut === "disponible" ? -1 : 1;
      return a.ne < b.ne ? -1 : a.ne > b.ne ? 1 : 0;
    });
  }
  function disponibles() { return visibles().filter(function (k) { return k.statut === "disponible"; }); }

  var MOTS = ["Aucun", "Un", "Deux", "Trois", "Quatre", "Cinq"];
  function compte(n, un, plusieurs) { return n + " " + (n > 1 ? plusieurs : un); }

  // L'année de la dernière portée (année de naissance la plus récente)
  function annee() { var v = visibles(), a = ""; v.forEach(function (k) { if (k.ne.slice(0, 4) > a) a = k.ne.slice(0, 4); }); return a; }

  function etiquette(k) {
    return k.statut === "reserve" ? '<span class="etat etat--reserve">Réservé</span>' : '<span class="etat">Disponible de suite</span>';
  }

  // La carte d'un chevreau, pour la liste (accueil) et l'aperçu de l'espace éleveur
  // petite version d'une photo de départ (les photos ajoutées dans l'espace éleveur restent telles quelles)
  function vignette(k) { return /-600\.jpg$/.test(k.photo || "") ? k.photo.replace(/-600\.jpg$/, "-300.jpg") : k.photo; }

  function carte(k) {
    var t = taille(k.taille);
    return '<li class="carte' + (k.statut === "reserve" ? " carte--reserve" : "") + '">' +
      '<img class="tard" data-tard="' + echappe(k.photo) + '" width="600" height="800" alt="' + echappe(k.nom) + ", " + echappe(k.sexe.toLowerCase()) + '" loading="lazy">' +
      '<div class="carte__corps"><p class="carte__nom">' + echappe(k.nom) + '</p>' +
      '<p class="carte__info">' + echappe(k.sexe) + " · " + ne(k) + " le " + date(k.ne) + '</p>' +
      '<p class="carte__info">' + t.nom + " · " + t.cm + ' adulte</p>' + etiquette(k) +
      (k.statut === "disponible" ? '<a class="carte__lien" href="reserver.html?chevreau=' + encodeURIComponent(k.id) + '">' + (k.sexe === "Femelle" ? "La" : "Le") + " réserver</a>" : "") +
      '</div></li>';
  }

  return {
    TAILLES: TAILLES, SEXES: SEXES, STATUTS: STATUTS,
    lit: lit, ecrit: ecrit, reinitialise: function () { localStorage.removeItem(CLE); },
    visibles: visibles, disponibles: disponibles, annee: annee,
    taille: taille, date: date, dateLongue: dateLongue, ne: ne, echappe: echappe, carte: carte, etiquette: etiquette, vignette: vignette,
    MOTS: MOTS, compte: compte
  };
})();
