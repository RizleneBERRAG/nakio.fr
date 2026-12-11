/* Chatterie du Divin Pelage · le site entier. Complète base.js :
   - une étape sans photo montre le chat dessiné du logo (classe « trait ») ;
   - une étape marquée « haut » (formulaire) efface l'anneau (classe « libre ») ;
   - le paysage des pages intérieures s'approche d'un pas à chaque étape (--pas) ;
   - les formulaires de l'aperçu n'envoient rien. */
(function () {
  'use strict';
  var scene = document.getElementById('scene');
  if (!scene) return;
  function etape(i) {
    var t = scene.querySelector('.t' + i);
    scene.classList.toggle('libre', !!(t && t.classList.contains('haut')));
    scene.classList.toggle('trait', !scene.querySelector('.rond .v' + i));
    scene.style.setProperty('--pas', i);
  }
  scene.addEventListener('halte', function (e) { etape(e.detail); });
  etape(window.__divin ? Math.max(0, window.__divin.halte()) : 0);

  var bulle = document.getElementById('bulle');
  var minuteur = 0;
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (!bulle) return;
    bulle.textContent = "Aperçu : rien n'est envoyé pour l'instant";
    bulle.classList.add('vue');
    clearTimeout(minuteur);
    minuteur = setTimeout(function () { bulle.classList.remove('vue'); }, 2600);
  });
})();
