/* La Folie Fauve — outils communs aux ébauches (moteur repris de l'aperçu « Le sentier »). */
(function () {
  'use strict';

  var doc = document.documentElement;

  /* Les sondes suivent --ecran-court (100svh) et --ecran (100lvh) de base.css : un essai peut les imposer. */
  /* ── mesures : la hauteur visible (barres de Safari comprises) et la grande.
     On ne re-mesure que si la largeur ou la sonde 100svh change vraiment :
     la barre de Safari qui se replie déclenche « resize » pendant le
     défilement, et tout recalculer à ce moment-là fait sauter la scène. ── */
  var sonde = document.createElement('div');
  sonde.style.cssText = 'position:fixed;left:0;top:0;width:0;height:var(--ecran-court);visibility:hidden;pointer-events:none';
  var sondeG = document.createElement('div');
  sondeG.style.cssText = 'position:fixed;left:0;top:0;width:0;height:var(--ecran);visibility:hidden;pointer-events:none';
  document.body.appendChild(sonde);
  document.body.appendChild(sondeG);

  var mesures = { l: 0, h: 0, hg: 0 };
  var abonnes = [];
  function mesurer(force) {
    var l = doc.clientWidth, h = sonde.offsetHeight, hg = sondeG.offsetHeight;
    if (!force && l === mesures.l && h === mesures.h && hg === mesures.hg) return;
    mesures.l = l; mesures.h = h; mesures.hg = hg;
    for (var i = 0; i < abonnes.length; i++) abonnes[i](mesures);
  }
  window.addEventListener('resize', function () { mesurer(false); });
  window.addEventListener('orientationchange', function () { setTimeout(function () { mesurer(false); }, 250); });

  /* ── boucle d'animation : une seule, incassable ── */
  var images = [];
  var demande = false;
  function tour() {
    demande = false;
    for (var i = 0; i < images.length; i++) {
      try { images[i](); } catch (e) { /* une image ratée ne doit pas arrêter la scène */ }
    }
  }
  function redessiner() {
    if (!demande) { demande = true; requestAnimationFrame(tour); }
  }
  window.addEventListener('scroll', redessiner, { passive: true });

  /* ── le menu déplié ── */
  var menu = document.querySelector('.menu');
  var cle = document.querySelector('.cle');
  function basculer(ouvrir) {
    if (!menu) return;
    menu.classList.toggle('ouvert', ouvrir);
    if (cle) cle.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
    document.body.style.overflow = ouvrir ? 'hidden' : '';
  }
  if (cle) cle.addEventListener('click', function () { basculer(true); });
  var fermer = document.querySelector('.menu-fermer');
  if (fermer) fermer.addEventListener('click', function () { basculer(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') basculer(false); });

  /* ── les liens vers les pages pas encore dessinées ── */
  var bulle = document.createElement('div');
  bulle.className = 'bulle';
  bulle.setAttribute('role', 'status');
  document.body.appendChild(bulle);
  var minuterie = 0;
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-plus-tard]') : null;
    if (!a) return;
    e.preventDefault();
    bulle.textContent = 'Aperçu : « ' + (a.getAttribute('data-plus-tard') || a.textContent.trim()) + ' » sera branché à la mise en ligne.';
    bulle.classList.add('vue');
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { bulle.classList.remove('vue'); }, 2600);
  });

  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function entre(v, a, b) { return borne((v - a) / (b - a), 0, 1); }
  function doux(t) { return t * t * (3 - 2 * t); }

  window.LFF = {
    mesures: mesures,
    quandMesure: function (f) { abonnes.push(f); },
    mesurer: mesurer,
    chaqueImage: function (f) { images.push(f); },
    redessiner: redessiner,
    borne: borne, entre: entre, doux: doux,
    /* avancée d'une scène collante : 0 en haut, 1 quand elle se décroche */
    avancee: function (scene) {
      var r = scene.getBoundingClientRect();
      var course = scene.offsetHeight - mesures.hg;
      return course > 0 ? borne(-r.top / course, 0, 1) : 0;
    },
    allerA: function (scene, part) {
      var haut = scene.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo({ top: haut + part * (scene.offsetHeight - mesures.hg), behavior: 'smooth' });
    }
  };

  window.addEventListener('load', function () { mesurer(true); redessiner(); });
  document.addEventListener('DOMContentLoaded', function () { mesurer(true); redessiner(); });
})();
