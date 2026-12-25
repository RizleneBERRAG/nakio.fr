/* Saoudi Limousines · aperçu de l'application
   Le point de départ : l'espace de noms « SL », rangé en trois étages.
     SL.modele      ce que l'application sait : les données, l'état, les règles, les calculs.
                    Le modèle ne touche jamais à la page.
     SL.vue         ce qu'elle montre : le HTML des écrans, la carte, les silhouettes.
                    Une vue affiche ce qu'on lui donne et ne décide de rien.
     SL.controleur  ce qui relie les deux : il écoute les gestes, met le modèle à jour,
                    puis demande aux vues de se redessiner.
   S'y ajoutent quelques petites fonctions partagées, sans état. */
(function () {
  'use strict';

  window.SL = {
    modele: {},
    vue: {},
    controleur: {},
    outils: {
      // L'espace insécable, qui garde un nombre et son unité sur la même ligne.
      INS: '\u00A0',
      borne: (v, a, b) => (v < a ? a : v > b ? b : v),
      deux: (n) => String(n).padStart(2, '0'),
      capitale: (s) => s.charAt(0).toUpperCase() + s.slice(1),
      // Un texte venu d'ailleurs (une saisie, le service d'adresses) est échappé avant d'entrer dans la page.
      echapper: (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
      // Pour comparer deux textes : sans majuscules, sans accents, sans balises.
      sansAccent: (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/<[^>]+>/g, '')
    }
  };
})();
