/* Saoudi Limousines · aperçu de l'application
   VUE · Le cadre commun : le passage d'un écran à l'autre, les feuilles qui se déplient
   (le choix d'une adresse, le menu), et le cadre de téléphone sur ordinateur.
   Quand passer d'un écran à l'autre se décide dans controleur/navigation.js. */
(function (SL) {
  'use strict';

  const $ = SL.vue.dom.$;
  const app = $('#app');
  const ecran = (nom) => $('.ecran[data-ecran="' + nom + '"]');

  /* D'un écran à l'autre : « sens » dit de quel côté le nouvel écran arrive (avant ou retour). */
  function passer(de, vers, sens) {
    const d = ecran(de), v = ecran(vers);
    v.style.transition = 'none'; app.dataset.sens = sens; void v.offsetWidth; v.style.transition = '';
    d.classList.remove('est-actif'); d.classList.add('est-sortant');
    v.classList.remove('est-sortant'); v.classList.add('est-actif');
    setTimeout(() => d.classList.remove('est-sortant'), 460);
    const c = $('.contenu', v); if (c && sens === 'avant') { c.scrollTop = 0; }
    app.dataset.ecran = vers;
    $('#bulle').classList.remove('est-visible');
  }

  /* Les feuilles */
  function ouvrirFeuille(id) {
    const f = $('#' + id); f.hidden = false;
    if (f.classList.contains('feuille--basse')) { const v = $('#voile'); v.hidden = false; void v.offsetWidth; v.classList.add('est-ouvert'); }
    void f.offsetWidth; f.classList.add('est-ouverte');
  }
  function fermerFeuille(id) {
    const f = $('#' + id), v = $('#voile');
    f.classList.remove('est-ouverte'); v.classList.remove('est-ouvert');
    setTimeout(() => { if (!f.classList.contains('est-ouverte')) { f.hidden = true; } if (!v.classList.contains('est-ouvert')) { v.hidden = true; } }, 480);
    if (document.activeElement && document.activeElement.blur) { document.activeElement.blur(); }
  }

  /* Le cadre de téléphone, sur ordinateur : il se met à l'échelle de la fenêtre. */
  function echelle() {
    const grand = matchMedia('(min-width: 880px) and (min-height: 540px)').matches;
    document.documentElement.style.setProperty('--k', grand ? Math.min(1, (window.innerHeight - 56) / 868).toFixed(4) : '1');
  }

  SL.vue.ecrans = {
    app: app, existe: (nom) => !!ecran(nom), passer: passer,
    ouvrirFeuille: ouvrirFeuille, fermerFeuille: fermerFeuille, echelle: echelle
  };
})(window.SL);
