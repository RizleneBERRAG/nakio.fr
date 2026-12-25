/* Saoudi Limousines · aperçu de l'application
   VUE · Les trois silhouettes, dessinées en code à la même échelle (1 m = 69,4 unités) :
   une caisse en laque noire, une arête de lumière sur le pavillon, un reflet qui passe.
   Ce sont des catégories d'exemple, pas la flotte de l'entreprise. */
(function (SL) {
  'use strict';

  var FORMES = {
    affaires: {
      caisse: 'M44,127 C41,120 39,112 40,104 C40,96 42,90 44,85 L47,82 C60,79 78,77 92,76 C112,62 140,44 172,41 C196,38.5 220,39 240,43 C258,52 276,64 290,74 C315,76 345,80 362,87 C371,90 377,97 378,106 C379,114 378,121 374,127 L345.3,127 A26.5,26.5 0 1 0 296.7,127 L141.3,127 A26.5,26.5 0 1 0 92.7,127 Z',
      arete: 'M47,82 C60,79 78,77 92,76 C112,62 140,44 172,41 C196,38.5 220,39 240,43 C258,52 276,64 290,74 C315,76 345,80 362,87',
      vitres: 'M106,77.5 C124,64 146,49.5 174,46.5 L235,47.5 C249,54 265,65 277,75 Z',
      montants: ['M197,46 L199,77', 'M151,56 L153.5,77.5'],
      largeurs: [5, 2.4],
      epaule: 'M50,93 C120,88.5 250,86.5 368,95',
      bas: 'M146,123.5 L292,123.5',
      phare: 'M351,87.5 C360,88.5 368,91.5 372.5,96 L361,96 C357,93 354,90.5 351,87.5 Z',
      lueur: [373, 96],
      feu: 'M41.5,90.5 C43.5,88.2 47.5,86.6 53,86 L53,89.6 L41.2,93.4 Z',
      retro: [270.5, 73.5],
      halo: [44, 89], poignees: [[176, 83], [243, 81.6]],
      roues: [117, 321]
    },
    premiere: {
      caisse: 'M31,127 C28,120 27,111 27,103 C27,95 29,88 32,83 L35,80 C52,77 76,75.5 100,75 C114,60 134,42 160,38.5 C190,35.5 228,36 250,40.5 C268,50 286,62 300,72.5 C328,74 362,78 380,85 C388,88 393,95 394,104 C395,113 394,121 390,127 L357.3,127 A26.5,26.5 0 1 0 308.7,127 L134.3,127 A26.5,26.5 0 1 0 85.7,127 Z',
      arete: 'M35,80 C52,77 76,75.5 100,75 C114,60 134,42 160,38.5 C190,35.5 228,36 250,40.5 C268,50 286,62 300,72.5 C328,74 362,78 380,85',
      vitres: 'M113,76.5 C126,62 143,47 163,44 L246,45 C259,52 275,63.5 287,73.5 Z',
      montants: ['M212,44.5 L214,75.5', 'M147,51.5 L150,76.5'],
      largeurs: [5, 2.4],
      jonc: 'M113,77.3 L287,74.3',
      epaule: 'M38,91 C120,86 270,83.5 386,93',
      bas: 'M139,123.5 L304,123.5',
      phare: 'M369,85.5 C378,86.5 386,89.5 390.5,94 L379,94 C375,91 372,88.5 369,85.5 Z',
      lueur: [391, 94],
      feu: 'M28.5,88.5 C30.5,86.2 34.5,84.6 41,84 L41,87.6 L28.2,91.4 Z',
      retro: [281, 72],
      halo: [32, 87], poignees: [[188, 81.6], [258, 80.2]],
      roues: [110, 333]
    },
    van: {
      caisse: 'M28,127 C25,118 24,108 24,98 L25,40 C26,22 34,13 52,11 L236,9 C256,10 270,16 282,26 C300,42 318,60 332,72 C352,76 376,82 388,90 C394,95 397,102 397,110 C397,118 396,123 393,127 L358.3,127 A26.5,26.5 0 1 0 309.7,127 L120.3,127 A26.5,26.5 0 1 0 71.7,127 Z',
      arete: 'M25,40 C26,22 34,13 52,11 L236,9 C256,10 270,16 282,26 C300,42 318,60 332,72 C352,76 376,82 388,90',
      vitres: 'M34,64 L34,31 C35,23 40,19 50,18.5 L237,17 C251,18 261,23 271,31 C285,44 299,58 309,68 Z',
      montants: ['M104,18 L104,66', 'M176,17.5 L176,67', 'M246,17.5 L248,67.5'],
      largeurs: [5, 5, 5],
      epaule: 'M30,86 C120,83 300,83 392,99',
      bas: 'M125,123.5 L305,123.5',
      rail: 'M112,75 L238,75',
      phare: 'M377,84.5 C386,87.5 392,92.5 395.5,99 L384.5,98 C382.5,93 380.5,88.5 377,84.5 Z',
      lueur: [396, 98],
      feu: 'M24.6,44 L28.6,44 L28.6,72 L24.4,72 Z',
      retro: [318, 71],
      halo: [26, 58], poignees: [[222, 80], [286, 80.6]],
      roues: [96, 334]
    }
  };

  function roue(cx) {
    return '<g transform="translate(' + cx + ' 116.5)">' +
      '<circle r="26.4" fill="#040506"/>' +
      '<circle r="23.5" fill="#07080B" stroke="rgba(243,238,228,.07)" stroke-width=".6"/>' +
      '<circle r="16" fill="#11151B" stroke="rgba(243,238,228,.34)" stroke-width=".9"/>' +
      '<circle r="10.5" fill="none" stroke="rgba(243,238,228,.2)" stroke-width="8" stroke-dasharray="1.9 4.7"/>' +
      '<circle r="3.4" fill="#1B2029" stroke="rgba(243,238,228,.42)" stroke-width=".7"/>' +
      '</g>';
  }

  function svg(id, prefixe) {
    var f = FORMES[id], p = prefixe || ('auto-' + id), i, montants = '';
    for (i = 0; i < f.montants.length; i++) {
      montants += '<path d="' + f.montants[i] + '" stroke="#1A1F27" stroke-width="' + f.largeurs[i] + '" fill="none"/>';
    }
    return '<svg class="auto" viewBox="0 0 420 152" role="img" aria-label="Silhouette du véhicule, vue de profil">' +
      '<defs>' +
        '<linearGradient id="' + p + '-laque" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#454D5A"/><stop offset=".32" stop-color="#1D222B"/><stop offset=".7" stop-color="#0B0D11"/><stop offset="1" stop-color="#040506"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + p + '-vitre" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="#34455A"/><stop offset=".5" stop-color="#141C27"/><stop offset="1" stop-color="#0A0E14"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + p + '-arete" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0" stop-color="#F3EEE4" stop-opacity="0"/><stop offset=".16" stop-color="#F3EEE4" stop-opacity=".9"/>' +
          '<stop offset=".62" stop-color="#F3EEE4" stop-opacity=".9"/><stop offset="1" stop-color="#F3EEE4" stop-opacity=".25"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + p + '-reflet" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>' +
        '</linearGradient>' +
        '<radialGradient id="' + p + '-lueur"><stop offset="0" stop-color="#FFF1D0" stop-opacity=".75"/><stop offset="1" stop-color="#FFF1D0" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="' + p + '-rouge"><stop offset="0" stop-color="#E0483A" stop-opacity=".6"/><stop offset="1" stop-color="#E0483A" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="' + p + '-ombre"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
        '<clipPath id="' + p + '-clip"><path d="' + f.caisse + '"/></clipPath>' +
      '</defs>' +
      '<ellipse cx="210" cy="141" rx="196" ry="7" fill="url(#' + p + '-ombre)"/>' +
      '<path d="' + f.caisse + '" fill="url(#' + p + '-laque)"/>' +
      '<path d="' + f.vitres + '" fill="url(#' + p + '-vitre)"/>' +
      montants +
      (f.jonc ? '<path d="' + f.jonc + '" stroke="#D9C39A" stroke-opacity=".7" stroke-width=".9" fill="none"/>' : '') +
      (f.rail ? '<path d="' + f.rail + '" stroke="#F3EEE4" stroke-opacity=".12" stroke-width=".8" fill="none"/>' : '') +
      '<path d="' + f.epaule + '" stroke="#F3EEE4" stroke-opacity=".13" stroke-width=".8" fill="none"/>' +
      '<path d="' + f.bas + '" stroke="#F3EEE4" stroke-opacity=".1" stroke-width=".8" fill="none"/>' +
      '<ellipse cx="' + f.retro[0] + '" cy="' + f.retro[1] + '" rx="6.5" ry="3.4" fill="#232933"/>' +
      f.poignees.map(function (q) { return '<path d="M' + q[0] + ',' + q[1] + ' h10" stroke="#F3EEE4" stroke-opacity=".3" stroke-width="1.1" stroke-linecap="round"/>'; }).join('') +
      '<g clip-path="url(#' + p + '-clip)"><g transform="skewX(-26)"><rect class="auto__reflet" x="-60" y="0" width="74" height="152" fill="url(#' + p + '-reflet)"/></g></g>' +
      '<path d="' + f.arete + '" stroke="url(#' + p + '-arete)" stroke-width="1.15" stroke-linecap="round" fill="none"/>' +
      roue(f.roues[0]) + roue(f.roues[1]) +
      '<ellipse class="auto__lueur" cx="' + f.lueur[0] + '" cy="' + f.lueur[1] + '" rx="26" ry="11" fill="url(#' + p + '-lueur)"/>' +
      '<path d="' + f.phare + '" fill="#FFF3D6"/>' +
      '<ellipse cx="' + f.halo[0] + '" cy="' + f.halo[1] + '" rx="14" ry="' + (id === 'van' ? 18 : 8) + '" fill="url(#' + p + '-rouge)"/>' +
      '<path d="' + f.feu + '" fill="#D8493B"/>' +
      '<line x1="10" x2="410" y1="140.5" y2="140.5" stroke="#F3EEE4" stroke-opacity=".16" stroke-width=".7"/>' +
      '</svg>';
  }

  SL.vue.silhouettes = { svg: svg };
})(window.SL);
