/* KRIS Auto Service · ce qui sert sur toutes les pages : le menu du téléphone, et le devis par WhatsApp. */
(function () {
  'use strict';

  var html = document.documentElement;

  /* Le menu : une feuille blanche par-dessus la page */
  var bouton = document.getElementById('menu-btn');
  var menu = document.getElementById('menu');
  var fermer = document.getElementById('menu-fermer');
  if (bouton && menu && fermer) {
    var ouvrir = function (oui) {
      html.classList.toggle('menu-ouvert', oui);
      bouton.setAttribute('aria-expanded', oui ? 'true' : 'false');
      if (oui) menu.removeAttribute('aria-hidden'); else menu.setAttribute('aria-hidden', 'true');
      (oui ? fermer : bouton).focus({ preventScroll: true });
    };
    bouton.addEventListener('click', function () { ouvrir(true); });
    fermer.addEventListener('click', function () { ouvrir(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && html.classList.contains('menu-ouvert')) ouvrir(false);
    });
    /* si l'écran s'élargit, le menu du téléphone n'a plus lieu d'être */
    window.addEventListener('resize', function () {
      if (html.classList.contains('menu-ouvert') && window.matchMedia('(min-width: 900px)').matches) ouvrir(false);
    });
  }

  /* Le devis : on choisit ce qu'il faut, WhatsApp s'ouvre avec le message déjà commencé.
     Rien n'est envoyé par le site : la personne relit et envoie elle-même. */
  var lien = document.getElementById('devis-wa');
  var choix = [].slice.call(document.querySelectorAll('.choix button'));
  if (lien && choix.length) {
    var base = 'https://wa.me/33664623004?text=';
    var ecrire = function (objet) {
      var m = 'Bonjour Kris, je souhaite un devis' + (objet ? ' pour : ' + objet : '') + '.\nMon véhicule : \nMa commune : ';
      lien.setAttribute('href', base + encodeURIComponent(m));
    };
    choix.forEach(function (b) {
      b.addEventListener('click', function () {
        var deja = b.getAttribute('aria-pressed') === 'true';
        choix.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
        if (!deja) b.setAttribute('aria-pressed', 'true');
        ecrire(deja ? '' : b.getAttribute('data-objet'));
      });
    });
    ecrire('');
  }
})();
