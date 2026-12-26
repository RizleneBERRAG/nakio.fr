/* Espace éleveur (démonstration) : ajouter les chevreaux d'une portée avec une photo de téléphone, changer leur statut.
   Tout passe par window.Chevreaux (chevreaux.js) : le site lit la même liste. Dans le vrai site : base en ligne + mot de passe. */
(function () {
  "use strict";
  var C = window.Chevreaux, e = C.echappe;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var liste = $("[data-liste]"), resume = $("[data-resume]");
  var fiche = $("[data-fiche]"), form = $("[data-form]");
  var etat = null;   // le chevreau en cours d'édition

  var ORDRE = { disponible: 0, reserve: 1, vendu: 2 };
  function tries(l) {
    return l.slice().sort(function (a, b) {
      if (a.statut !== b.statut) return ORDRE[a.statut] - ORDRE[b.statut];
      return a.ne < b.ne ? 1 : a.ne > b.ne ? -1 : 0;
    });
  }

  function enregistre(d) {
    try { C.ecrit(d); return true; }
    catch (err) { alert("La mémoire de démonstration de ce navigateur est pleine : retirez un chevreau ou remettez la démonstration à zéro."); return false; }
  }

  // ---------- La liste ----------
  function affiche() {
    var d = C.lit(), l = tries(d.liste);
    var n = { disponible: 0, reserve: 0, vendu: 0 };
    l.forEach(function (k) { n[k.statut]++; });
    resume.textContent = C.compte(n.disponible, "disponible", "disponibles") + " · " + C.compte(n.reserve, "réservé", "réservés") + " · " + C.compte(n.vendu, "vendu", "vendus") +
      " · mis à jour le " + C.dateLongue(d.maj);
    if (!l.length) { liste.innerHTML = '<li class="ee-vide">Aucun chevreau pour l\'instant. Ajoutez ceux de la nouvelle portée : ils apparaîtront aussitôt sur le site.</li>'; return; }
    liste.innerHTML = l.map(function (k) {
      var t = C.taille(k.taille);
      return '<li class="ee-ligne ee-ligne--' + k.statut + '" data-id="' + e(k.id) + '">' +
        '<img class="ee-ligne__photo" src="' + e(k.photo) + '" alt="" width="600" height="800">' +
        '<div class="ee-ligne__texte"><p class="ee-ligne__nom">' + e(k.nom) + '</p>' +
        '<p class="ee-ligne__info">' + e(k.sexe) + " · " + C.ne(k) + " le " + C.date(k.ne) + "<br>" + t.nom + " · " + t.cm + "</p></div>" +
        '<div class="ee-statut" role="group" aria-label="Statut de ' + e(k.nom) + '">' +
        Object.keys(C.STATUTS).map(function (s) {
          return '<button type="button" data-statut="' + s + '" aria-pressed="' + (k.statut === s) + '">' + C.STATUTS[s] + "</button>";
        }).join("") + "</div>" +
        '<button class="ee-modifier" type="button" data-modifier>Modifier</button></li>';
    }).join("");
  }

  liste.addEventListener("click", function (ev) {
    var li = ev.target.closest("[data-id]"); if (!li) return;
    var id = li.getAttribute("data-id"), d = C.lit(), k = d.liste.filter(function (x) { return x.id === id; })[0];
    if (!k) return;
    var b = ev.target.closest("[data-statut]");
    if (b) { k.statut = b.getAttribute("data-statut"); if (enregistre(d)) affiche(); return; }
    if (ev.target.closest("[data-modifier]")) ouvre(k);
  });

  // ---------- La fiche ----------
  function pastilles(conteneur, choix, valeur, champ) {
    conteneur.innerHTML = choix.map(function (c) {
      return '<button type="button" class="ee-pastille" data-v="' + e(c.v) + '" aria-pressed="' + (c.v === valeur) + '">' + c.html + "</button>";
    }).join("");
    conteneur.onclick = function (ev) {
      var b = ev.target.closest("[data-v]"); if (!b) return;
      etat[champ] = b.getAttribute("data-v");
      [].forEach.call(conteneur.children, function (x) { x.setAttribute("aria-pressed", x === b); });
      if (champ === "sexe") $("[data-ne-etiquette]").textContent = etat.sexe === "Femelle" ? "Née le" : "Né le";
    };
  }

  function ouvre(k) {
    var nouveau = !k;
    etat = k ? JSON.parse(JSON.stringify(k)) : { id: "", nom: "", sexe: "Femelle", ne: "", taille: "", statut: "disponible", photo: "" };
    $("[data-fiche-titre]").textContent = nouveau ? "Nouveau chevreau" : "Modifier " + etat.nom;
    form.nom.value = etat.nom; form.ne.value = etat.ne;
    $("[data-ne-etiquette]").textContent = etat.sexe === "Femelle" ? "Née le" : "Né le";
    pastilles($("[data-sexes]"), C.SEXES.map(function (s) { return { v: s, html: s }; }), etat.sexe, "sexe");
    pastilles($("[data-tailles]"), C.TAILLES.map(function (t) { return { v: t.id, html: "<b>" + t.nom + "</b><small>" + t.cm + "</small>" }; }), etat.taille, "taille");
    pastilles($("[data-statuts]"), Object.keys(C.STATUTS).map(function (s) { return { v: s, html: C.STATUTS[s] }; }), etat.statut, "statut");
    montrePhoto(etat.photo);
    $("[data-supprimer]").hidden = nouveau;
    $("[data-erreur]").hidden = true;
    $("[data-photo]").value = "";
    if (fiche.showModal) fiche.showModal(); else fiche.setAttribute("open", "");
    document.documentElement.classList.add("fiche-ouverte");
  }
  function ferme() {
    if (fiche.close) fiche.close(); else fiche.removeAttribute("open");
  }
  fiche.addEventListener("close", function () { document.documentElement.classList.remove("fiche-ouverte"); });

  function montrePhoto(src) {
    var img = $("[data-photo-apercu]");
    img.hidden = !src; if (src) img.src = src;
    $("[data-photo-vide]").hidden = !!src;
  }

  // La photo du téléphone, recadrée en 3 × 4 (600 × 800) et allégée en JPEG : aucune retouche à faire
  $("[data-photo]").addEventListener("change", function () {
    var f = this.files && this.files[0]; if (!f) return;
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      var W = 600, H = 800, r = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      var w = img.naturalWidth * r, h = img.naturalHeight * r;
      var c = document.createElement("canvas"); c.width = W; c.height = H;
      c.getContext("2d").drawImage(img, (W - w) / 2, (H - h) * .4, w, h);   // un peu vers le haut : la tête reste dans le cadre
      URL.revokeObjectURL(url);
      etat.photo = c.toDataURL("image/jpeg", .82);
      montrePhoto(etat.photo);
    };
    img.onerror = function () { URL.revokeObjectURL(url); erreur("Cette image n'a pas pu être lue. Essayez une autre photo."); };
    img.src = url;
  });

  function erreur(t) { var p = $("[data-erreur]"); p.textContent = t; p.hidden = false; }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    etat.nom = form.nom.value.trim().toUpperCase();
    etat.ne = form.ne.value;
    if (!etat.photo) return erreur("Ajoutez une photo du chevreau.");
    if (!etat.nom) return erreur("Donnez-lui un nom.");
    if (!etat.ne) return erreur("Indiquez sa date de naissance.");
    if (!etat.taille) return erreur("Choisissez son gabarit estimé.");
    var d = C.lit();
    if (etat.id) d.liste = d.liste.map(function (k) { return k.id === etat.id ? etat : k; });
    else {
      etat.id = etat.nom.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString(36);
      d.liste.push(etat);
    }
    if (enregistre(d)) { ferme(); affiche(); }
  });

  $("[data-supprimer]").addEventListener("click", function () {
    if (!confirm("Retirer " + etat.nom + " de la liste ? Il disparaîtra du site.")) return;
    var d = C.lit(); d.liste = d.liste.filter(function (k) { return k.id !== etat.id; });
    if (enregistre(d)) { ferme(); affiche(); }
  });
  $("[data-fermer]").addEventListener("click", ferme);
  $("[data-ajouter]").addEventListener("click", function () { ouvre(null); });
  $("[data-zero]").addEventListener("click", function () {
    if (!confirm("Remettre la démonstration à zéro ? La liste revient aux 5 chevreaux de départ.")) return;
    C.reinitialise(); affiche();
  });
  window.addEventListener("storage", affiche);

  affiche();
})();
