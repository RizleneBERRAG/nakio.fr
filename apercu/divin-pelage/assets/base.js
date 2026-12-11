/* Chatterie du Divin Pelage — aperçu. Mécanique commune aux ébauches : une scène fixe, des haltes qu'on atteint en défilant.
   Règles iPhone : on ne lit jamais innerHeight pour la mise en page ; la hauteur visible est mesurée sur une sonde de 100svh,
   et on ne re-mesure que si la largeur change (la barre de Safari qui se replie déclenche « resize » en plein défilement). */
(function () {
  'use strict';
  var html = document.documentElement;
  var scene = document.getElementById('scene');
  var sonde = document.getElementById('sonde');
  var pas = document.querySelectorAll('.pas section');
  var N = pas.length;
  var halte = -1;
  var largeur = 0;
  /* pendant la saisie dans un formulaire, l'iPhone fait défiler la page pour montrer le champ : on fige l'étape */
  var gel = false;
  function champ(el) { return !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName); }

  function mesure() {
    var l = html.clientWidth;
    if (l === largeur) return;
    largeur = l;
    var vu = sonde ? sonde.getBoundingClientRect().height : 700;
    var large = window.matchMedia('(min-width:900px),(min-width:640px) and (orientation:landscape)').matches;
    html.classList.toggle('large', large);
    html.classList.toggle('petit', !large && vu < 600);
    html.classList.toggle('couche', large && vu < 480);
    applique(true);
  }

  function hauteurPas() { return pas.length ? pas[0].getBoundingClientRect().height : 1; }

  function applique(force) {
    if (!scene || !N || gel || (!fin && champ(document.activeElement))) return;
    var y = window.pageYOffset || html.scrollTop || 0;
    var i = Math.max(0, Math.min(N - 1, Math.round(y / hauteurPas())));
    if (i === halte && !force) return;
    halte = i;
    scene.setAttribute('data-halte', i);
    var large = html.classList.contains('large');
    scene.classList.toggle('gauche', large && i % 2 === 1);
    scene.style.setProperty('--tour', large ? (i % 2 === 1 ? -1 : 0) : i);
    if (i > 0) scene.classList.add('vrai');
    try { scene.dispatchEvent(new CustomEvent('halte', { detail: i })); } catch (e) {}
  }

  function va(i, doux) {
    i = Math.max(0, Math.min(N - 1, i));
    var y = Math.round(i * hauteurPas());
    try { window.scrollTo({ top: y, behavior: doux === false ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, y); }
  }

  var enAttente = false;
  window.addEventListener('scroll', function () {
    if (enAttente) return;
    enAttente = true;
    requestAnimationFrame(function () { enAttente = false; try { applique(false); } catch (e) {} });
  }, { passive: true });
  window.addEventListener('resize', mesure);
  window.addEventListener('orientationchange', function () { largeur = 0; setTimeout(mesure, 250); });

  /* molette et clavier : une halte à la fois (au doigt, c'est l'aimantation CSS qui fait le travail) */
  var verrou = 0;
  var fin = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (fin) {
    window.addEventListener('wheel', function (e) {
      if (document.querySelector('.menu.ouvert')) return;
      e.preventDefault();
      var t = Date.now();
      if (t < verrou || Math.abs(e.deltaY) < 8) return;
      verrou = t + 900;
      va(halte + (e.deltaY > 0 ? 1 : -1));
    }, { passive: false });
  }
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { ferme(); return; }
    if (champ(e.target)) return;
    var d = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!d || document.querySelector('.menu.ouvert')) return;
    e.preventDefault();
    va(halte + d);
  });

  /* au doigt seulement : à la souris, la molette doit continuer de changer d'étape */
  document.addEventListener('focusin', function (e) { if (!fin && champ(e.target)) gel = true; });
  document.addEventListener('focusout', function (e) {
    if (!champ(e.target)) return;
    setTimeout(function () {
      if (champ(document.activeElement) || !gel) return;
      gel = false;
      va(halte, false);
    }, 260);
  });

  /* liens internes vers une halte, et liens des pages pas encore dessinées */
  var bulle = document.getElementById('bulle');
  var minuteur = 0;
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-halte],[data-apres]') : null;
    if (!a || a === scene) return;
    if (a.hasAttribute('data-apres')) {
      e.preventDefault();
      if (!bulle) return;
      bulle.classList.add('vue');
      clearTimeout(minuteur);
      minuteur = setTimeout(function () { bulle.classList.remove('vue'); }, 2200);
      return;
    }
    e.preventDefault();
    ferme();
    va(parseInt(a.getAttribute('data-halte'), 10));
  });

  /* menu du téléphone */
  var menu = document.getElementById('menu');
  var bouton = document.querySelector('.bouton-menu');
  function ouvre() { if (!menu) return; menu.classList.add('ouvert'); menu.setAttribute('aria-hidden', 'false'); bouton.setAttribute('aria-expanded', 'true'); }
  function ferme() { if (!menu) return; menu.classList.remove('ouvert'); menu.setAttribute('aria-hidden', 'true'); if (bouton) bouton.setAttribute('aria-expanded', 'false'); }
  if (bouton) bouton.addEventListener('click', ouvre);
  var croix = document.querySelector('.menu-fermer');
  if (croix) croix.addEventListener('click', ferme);

  mesure();
  applique(true);
  /* ébauche A : le dessin du logo laisse place au vrai chat, une seconde après l'arrivée */
  setTimeout(function () { if (scene) scene.classList.add('vrai'); }, 1300);
  window.__divin = { va: va, halte: function () { return halte; }, n: N };
})();
