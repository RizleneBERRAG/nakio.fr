/* Réserver : leurs quatre étapes. 1 choisir (d'après la liste de l'espace éleveur), 2 écrire, puis 3 acompte et 4 arrivée
   (ce qui se passe une fois la demande partie). Démonstration : rien n'est envoyé. À chaque étape, on s'approche de la barrière. */
(function () {
  "use strict";
  var C = window.Chevreaux, e = C.echappe;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var resa = $(".resa"), form = $("[data-form]"), choixBox = $("[data-choix]");
  var PROCHAINE = "prochaine-portee";
  var choisis = {};

  // Arrivée depuis la carte d'un chevreau : reserver.html?chevreau=lally-f
  var demande = (location.search.match(/[?&]chevreau=([^&]+)/) || [])[1];
  if (demande) choisis[decodeURIComponent(demande)] = true;

  function remplitChoix() {
    var vis = C.visibles();
    choixBox.innerHTML = vis.map(function (k) {
      var t = C.taille(k.taille), pris = k.statut === "reserve";
      if (pris) delete choisis[k.id];
      return '<label class="choix__k' + (pris ? " choix__k--pris" : "") + '">' +
        '<input type="checkbox" value="' + e(k.id) + '"' + (choisis[k.id] ? " checked" : "") + (pris ? " disabled" : "") + '>' +
        '<img src="' + e(C.vignette(k)) + '" alt="" width="300" height="400" loading="lazy">' +
        '<span class="choix__texte"><b>' + e(k.nom) + '</b><small>' + e(k.sexe) + " · " + t.nom + "</small>" +
        (pris ? '<em>Réservé</em>' : "") + '</span><i class="choix__coche" aria-hidden="true"></i></label>';
    }).join("") +
      '<label class="choix__k choix__k--futur"><input type="checkbox" value="' + PROCHAINE + '"' + (choisis[PROCHAINE] ? " checked" : "") + '>' +
      '<span class="choix__vide" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-9"/><path d="M12 12c0-4 2.5-6.5 7-7 0 4.5-2.5 7-7 7z"/><path d="M12 15c0-3-2-5-6-5.5 0 3.5 2 5.5 6 5.5z"/></svg></span>' +
      '<span class="choix__texte"><b>La prochaine portée</b><small>' + (vis.length ? "Réserver un chevreau à naître" : "Aucun chevreau pour l'instant : réservez à naître") + '</small></span><i class="choix__coche" aria-hidden="true"></i></label>';
    var m = $("[data-compte-menu]"), n = C.disponibles().length;
    if (m) m.textContent = n ? C.compte(n, "disponible", "disponibles") : "bientôt";
  }

  choixBox.addEventListener("change", function (ev) {
    var c = ev.target; if (!c.matches("input")) return;
    choisis[c.value] = c.checked; if (!c.checked) delete choisis[c.value];
    $('[data-erreur="1"]').hidden = true;
  });

  function noms() {
    var tous = C.lit().liste, l = [];
    Object.keys(choisis).forEach(function (id) {
      if (id === PROCHAINE) return;
      var k = tous.filter(function (x) { return x.id === id; })[0]; if (k) l.push(k.nom);
    });
    if (choisis[PROCHAINE]) l.push("un chevreau de la prochaine portée");
    return l;
  }

  function va(n) {
    resa.setAttribute("data-pas-actif", n);
    [].forEach.call(document.querySelectorAll("[data-volet]"), function (v) { v.hidden = +v.getAttribute("data-volet") !== n; });
    [].forEach.call(document.querySelectorAll(".pas li"), function (li) {
      var p = +li.getAttribute("data-pas");
      li.classList.toggle("fait", n === 3 ? p <= 2 : p < n);
      li.classList.toggle("actif", n === 3 ? p >= 3 : p === n);
      if (p === n || (n === 3 && p === 3)) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    var carte = $(".carte-resa"), r = carte.getBoundingClientRect();
    if (r.top < 0) carte.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $("[data-suite]").addEventListener("click", function () {
    var l = noms();
    if (!l.length) { var p = $('[data-erreur="1"]'); p.textContent = "Choisissez au moins un chevreau, ou la prochaine portée."; p.hidden = false; return; }
    $("[data-recap]").innerHTML = "Votre choix : <b>" + e(l.join(", ")) + "</b>";
    va(2);
    setTimeout(function () { form.nom.focus({ preventScroll: true }); }, 400);
  });
  $("[data-retour]").addEventListener("click", function () { va(1); });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var p = $('[data-erreur="2"]');
    if (!form.nom.value.trim()) { p.textContent = "Indiquez votre prénom et votre nom."; p.hidden = false; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value.trim())) { p.textContent = "Vérifiez votre adresse e-mail : l'éleveur vous répond par écrit."; p.hidden = false; return; }
    p.hidden = true;
    va(3);   // démonstration : la demande n'est envoyée nulle part
  });

  $("[data-nouvelle]").addEventListener("click", function () {
    form.reset(); choisis = {}; remplitChoix(); va(1);
  });

  remplitChoix();
  window.addEventListener("storage", remplitChoix);
  window.Intro && window.Intro.menu();
})();
