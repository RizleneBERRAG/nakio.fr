/* KRIS Auto Service · la page qui se lit (Tarifs).
   La page défile normalement. La voiture reste en vue (en bandeau au téléphone, sur la moitié gauche
   à l'ordinateur) et la caméra va sur la pièce dont on lit la rubrique : chaque .rub porte son data-vue. */
(function () {
  'use strict';

  var html = document.documentElement;
  var scene = document.getElementById('scene');
  if (!scene || !scene.classList.contains('scene--fixe')) return;

  function q(sel, racine) { return [].slice.call((racine || document).querySelectorAll(sel)); }
  function nums(s) { return s ? s.split(',').map(Number) : null; }
  function px(v) { return v.toFixed(1) + 'px'; }

  var jauge = document.getElementById('jauge');   /* largeur de l'écran × petite hauteur */
  var auto = document.getElementById('voiture');
  var fg = document.getElementById('fg');
  var fgo = document.getElementById('fg-ombre');
  var FG = { x: 2150, y: 362 };
  var rubs = q('.rub[data-vue]').map(function (el) {
    return { el: el, vue: nums(el.getAttribute('data-vue')), vueTel: nums(el.getAttribute('data-vue-tel')), fg: el.hasAttribute('data-fg') };
  });
  var G = { W: 0, Hs: 0, cote: false, k: -1, z: [0, 0, 1, 1], bande: 0, tete: 68 };

  function mesurer() {
    var j = jauge.getBoundingClientRect();
    G.W = j.width; G.Hs = j.height;
    G.cote = G.W >= 640 && G.W > G.Hs * 1.2;
    html.classList.toggle('cote', G.cote);
    html.classList.toggle('vu-620', G.Hs < 620);
    html.classList.toggle('court', G.cote && G.Hs < 440);
    var tete = parseFloat(getComputedStyle(html).getPropertyValue('--tete')) || 68;
    var l = scene.offsetWidth, h = scene.offsetHeight;
    G.bande = h; G.tete = tete;
    if (G.cote) {
      var b = G.W >= 900 ? 44 : 20;
      G.z = [b, tete + 6, l - b - 16, Math.min(h, G.Hs) - tete - 46];
    } else {
      G.z = [12, tete - 2, l - 24, h - tete - 12];
    }
  }

  function camera(k) {
    var r = rubs[k], v = (!G.cote && r.vueTel) || r.vue, z = G.z;
    var s = Math.max(0.05, Math.min(z[2] / v[2], z[3] / v[3], 1.7));
    return { s: s, tx: z[0] + z[2] / 2 - s * (v[0] + v[2] / 2), ty: z[1] + z[3] / 2 - s * (v[1] + v[3] / 2) };
  }

  function appliquer() {
    var k = Math.max(0, G.k), c = camera(k), ech = ' scale(' + c.s.toFixed(4) + ')';
    auto.style.transform = 'translate(' + px(c.tx) + ',' + px(c.ty) + ')' + ech;
    var f = 'translate(' + px(c.tx + c.s * FG.x) + ',' + px(c.ty + c.s * FG.y) + ')' + ech;
    fg.style.transform = f; fgo.style.transform = f;
    scene.setAttribute('data-fg', rubs[k].fg ? '1' : '0');
    scene.setAttribute('data-illus', rubs[k].fg ? 'b' : 'a');
    scene.setAttribute('data-rub', rubs[k].el.id || '');
  }

  /* La rubrique lue : la dernière dont le haut est arrivé en haut de la colonne de texte.
     La ligne est placée juste sous l'endroit où un lien du sommaire amène une rubrique :
     après un clic sur « Pneumatiques », c'est bien la roue qu'on voit. */
  function lire() {
    var ligne = G.cote ? Math.max(G.tete + 60, G.Hs * 0.28) : G.bande + 60;
    var k = 0;
    for (var i = 0; i < rubs.length; i++) { if (rubs[i].el.getBoundingClientRect().top <= ligne) k = i; }
    /* tout en bas, la dernière rubrique peut ne jamais atteindre la ligne */
    var doc = document.documentElement;
    if (window.scrollY > 40 && window.scrollY + G.Hs >= doc.scrollHeight - 60) k = rubs.length - 1;
    if (k !== G.k) { G.k = k; appliquer(); }
  }
  window.__rubrique = function () { return G.k; };

  var attente = false;
  window.addEventListener('scroll', function () {
    if (attente) return;
    attente = true;
    requestAnimationFrame(function () { attente = false; lire(); });
  }, { passive: true });

  function remesurer() {
    scene.classList.add('sans-anim');
    mesurer(); G.k = -1; lire();
    void scene.offsetWidth;
    scene.classList.remove('sans-anim');
  }
  function surTaille() {
    var j = jauge.getBoundingClientRect();
    if (Math.abs(j.width - G.W) < 1 && Math.abs(j.height - G.Hs) < 1) return;
    remesurer();
  }
  window.addEventListener('resize', surTaille);
  window.addEventListener('orientationchange', function () { setTimeout(surTaille, 250); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remesurer);
  window.addEventListener('load', remesurer);

  remesurer();
  var parti = false;
  function partir() { if (parti) return; parti = true; html.classList.add('pret'); }
  if (auto.complete) setTimeout(partir, 60); else auto.addEventListener('load', function () { setTimeout(partir, 60); });
  setTimeout(partir, 2500);
})();
