/* L'en-tête : transparent sur l'image du premier écran (le grand logo y est posé),
   puis une barre sombre avec le logo dès qu'on est descendu sous l'image. */
(function () {
    'use strict';
    var tete = document.querySelector('[data-tete]'), hero = document.querySelector('.cime');
    if (!tete || !hero) return;
    function maj() {
        var surImage = hero.getBoundingClientRect().bottom > tete.offsetHeight * .6;
        tete.classList.toggle('tete--clair', surImage);
        tete.classList.toggle('tete--barre', !surImage);
    }
    window.addEventListener('scroll', maj, { passive: true });
    window.addEventListener('resize', maj);
    maj();
})();
