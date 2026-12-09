/* Saoudi Limousines · aperçu de l'application
   Le plan de nuit : Paris dessiné en code (la Seine, les grands axes, le périphérique,
   les routes des aéroports), un calcul d'itinéraire et trois façons de l'animer.
   Aucune carte externe : le plan et les itinéraires sont calculés dans la page.
   Une adresse réelle, trouvée par la recherche, vient s'y raccorder (voir « ajouter »). */
(function () {
  'use strict';

  /* ---------- Projection : des degrés vers des kilomètres autour de Paris ---------- */
  var KX = 73.2, KY = 111.2, LON0 = 2.32, LAT0 = 48.86;
  function xy(lat, lon) { return { x: (lon - LON0) * KX, y: (LAT0 - lat) * KY }; }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- Les points nommés (latitude, longitude) ---------- */
  var PTS = {
    // L'Étoile et le triangle d'or
    etoile: [48.8738, 2.2950], georgev: [48.87205, 2.3008], champsberri: [48.87109, 2.30365],
    rondpoint: [48.86925, 2.30954], champschurchill: [48.8676, 2.3149], concorde: [48.8656, 2.3212],
    ponthieuo: [48.87215, 2.30441], ponthieu: [48.87108, 2.30782], ponthieue: [48.87002, 2.31122],
    fshmatignon: [48.8717, 2.3140], haussmannberri: [48.8744, 2.3062],
    georgevmid: [48.8688, 2.3010], montaigne: [48.8668, 2.3050], alma: [48.8646, 2.3010],
    grandpalais: [48.8662, 2.3142], alexn: [48.8650, 2.3137], invn: [48.8650, 2.3103], concorden: [48.8640, 2.3200],
    macmahon: [48.8786, 2.2935], carnot: [48.8770, 2.2917],
    // Ternes, Monceau, Saint-Lazare
    ternes: [48.8782, 2.2981], monceau: [48.8800, 2.3075], courcellesmal: [48.8807, 2.3125],
    villiers: [48.8813, 2.3155], rome: [48.8821, 2.3207], clichy: [48.8836, 2.3274],
    wagram: [48.8838, 2.3042], pereire: [48.8850, 2.2980], catroux: [48.8826, 2.3093],
    sphilippe: [48.8728, 2.3100], elysee: [48.8710, 2.3168], fshroyale: [48.8687, 2.3232],
    staugustin: [48.8750, 2.3188], madeleine: [48.8700, 2.3245], havre: [48.8738, 2.3270],
    stlazare: [48.8757, 2.3262], chausseedantin: [48.8731, 2.3332],
    // Opéra, Louvre, les Grands Boulevards
    opera: [48.8708, 2.3318], vendome: [48.8675, 2.3294], rivolicastiglione: [48.8652, 2.3275],
    palaisroyal: [48.8627, 2.3365], rivolilouvre: [48.8605, 2.3410], chatelet: [48.8585, 2.3470],
    hoteldeville: [48.8572, 2.3515], stpaul: [48.8553, 2.3613], bastille: [48.8532, 2.3691],
    drouot: [48.8720, 2.3392], bonnenouvelle: [48.8705, 2.3485], strasbourgstdenis: [48.8695, 2.3545],
    republique: [48.8675, 2.3638], reaumur: [48.8665, 2.3525], gareest: [48.8762, 2.3582],
    cadet: [48.8760, 2.3440], lafayettemagenta: [48.8789, 2.3540], garenord: [48.8809, 2.3553],
    // Le nord et l'est
    pigalle: [48.8822, 2.3375], anvers: [48.8829, 2.3442], barbes: [48.8838, 2.3497],
    chapellebd: [48.8843, 2.3597], stalingrad: [48.8842, 2.3690], lafourche: [48.8875, 2.3257],
    ornano: [48.8920, 2.3490], colonelfabien: [48.8777, 2.3705], belleville: [48.8722, 2.3767],
    menilmontant: [48.8665, 2.3833], perelachaise: [48.8630, 2.3873], philippeauguste: [48.8582, 2.3900],
    nation: [48.8484, 2.3959], fillesducalvaire: [48.8630, 2.3668], voltaire: [48.8578, 2.3800],
    gambetta: [48.8650, 2.3985], faidherbe: [48.8505, 2.3840], bellevillehaut: [48.8750, 2.3900],
    jaures: [48.8870, 2.3800],
    // Gare de Lyon, Bercy
    garelyon: [48.8452, 2.3732], reuillydiderot: [48.8472, 2.3860], austn: [48.8453, 2.3668],
    pontbercyn: [48.8392, 2.3748], dugommier: [48.8390, 2.3895], daumesnil: [48.8395, 2.3960],
    picpus: [48.8440, 2.3990], bercyquai: [48.8300, 2.3860],
    // Rive gauche
    assemblee: [48.8617, 2.3188], solferino: [48.8585, 2.3232], bac: [48.8562, 2.3257],
    stgermain: [48.8540, 2.3336], odeon: [48.8520, 2.3390], cluny: [48.8508, 2.3440],
    maubert: [48.8500, 2.3487], sullys: [48.8496, 2.3565], sullyn: [48.8515, 2.3605],
    stmichel: [48.8533, 2.3440], luxembourg: [48.8463, 2.3403], portroyal: [48.8398, 2.3370],
    denfert: [48.8339, 2.3324], montparnasse: [48.8433, 2.3240], sevresbabylone: [48.8512, 2.3265],
    vavin: [48.8421, 2.3290], duroc: [48.8470, 2.3165], gobelins: [48.8358, 2.3525],
    stmarcel: [48.8388, 2.3605], italie: [48.8313, 2.3556], austs: [48.8432, 2.3650],
    glaciere: [48.8310, 2.3435], chevaleret: [48.8350, 2.3682], pontbercys: [48.8372, 2.3718],
    alesia: [48.8281, 2.3270], gaite: [48.8385, 2.3225], invalides: [48.8590, 2.3132],
    invalidesbd: [48.8560, 2.3160], alexs: [48.8628, 2.3135], invs: [48.8628, 2.3103],
    lmp: [48.8562, 2.3105], ecolemil: [48.8549, 2.3062], lamotte: [48.8490, 2.2985],
    almas: [48.8622, 2.3013], eiffel: [48.8592, 2.2937], birhakeims: [48.8545, 2.2890],
    dupleix: [48.8505, 2.2935], cambronne: [48.8475, 2.3025], sevreslecourbe: [48.8455, 2.3095],
    pasteur: [48.8427, 2.3127], vaugirard: [48.8395, 2.3010], convention: [48.8372, 2.2965],
    orsay: [48.8603, 2.3255], royals: [48.8597, 2.3295], royaln: [48.8612, 2.3302],
    conti: [48.8572, 2.3385], pontneufn: [48.8587, 2.3415], chateletquai: [48.8572, 2.3472],
    hdvquai: [48.8558, 2.3525], tournelle: [48.8503, 2.3552], tolbiacquai: [48.8320, 2.3790],
    grenelles: [48.8498, 2.2810], mirabeaus: [48.8462, 2.2770], javel: [48.8440, 2.2850],
    // Le 16e
    maillot: [48.8779, 2.2822], fochmid: [48.8728, 2.2862], dauphine: [48.8716, 2.2755],
    pvh: [48.8697, 2.2853], henrimartin: [48.8650, 2.2790], muette: [48.8583, 2.2743],
    ptmuette: [48.8635, 2.2672], boissiere: [48.8669, 2.2900], trocadero: [48.8629, 2.2873],
    iena: [48.8645, 2.2937], ienan: [48.8607, 2.2917], birhakeimn: [48.8565, 2.2862],
    grenellen: [48.8510, 2.2790], mirabeaun: [48.8470, 2.2752], egliseauteuil: [48.8475, 2.2670],
    auteuil: [48.8478, 2.2548], garign: [48.8402, 2.2662], ptstcloud: [48.8385, 2.2565],
    rolandgarros: [48.8470, 2.2490],
    // Les portes
    champerret: [48.8857, 2.2915], ptasnieres: [48.8900, 2.3005], ptclichy: [48.8948, 2.3135],
    ptstouen: [48.8983, 2.3290], clignancourt: [48.8993, 2.3445], chapelle: [48.8990, 2.3595],
    aubervilliers: [48.8988, 2.3705], villette: [48.8980, 2.3862], pantin: [48.8890, 2.3955],
    lilas: [48.8770, 2.4078], bagnolet: [48.8648, 2.4130], montreuil: [48.8535, 2.4142],
    vincennes: [48.8470, 2.4135], pdoree: [48.8353, 2.4068], charenton: [48.8300, 2.3995],
    bercy: [48.8272, 2.3882], ptitalie: [48.8190, 2.3600], gentilly: [48.8195, 2.3440],
    orleans: [48.8215, 2.3255], chatillon: [48.8245, 2.3140], vanves: [48.8275, 2.3045],
    versailles: [48.8322, 2.2880], sevres: [48.8335, 2.2765],
    // Au-delà du périphérique
    neuillypont: [48.8858, 2.2565], ladefense: [48.8915, 2.2400],
    stadedefrance: [48.9245, 2.3602], a1bourget: [48.9480, 2.4180], lebourget: [48.9540, 2.4320],
    cdg: [49.0045, 2.5600], a3jonction: [48.9760, 2.4780], orly: [48.7300, 2.3620],
    versaillesch: [48.8050, 2.1230]
  };

  /* ---------- Les voies : [classe, [points…]] ----------
     a = autoroute · p = périphérique · q = quais · 1 = grands axes · 2 = avenues · 3 = rues */
  var VOIES = [
    // Les douze avenues de l'Étoile
    ['1', ['etoile', 'georgev', 'champsberri', 'rondpoint', 'champschurchill', 'concorde']],
    ['1', ['maillot', 'etoile']],
    ['2', ['etoile', 'fochmid', 'dauphine']],
    ['2', ['etoile', 'pvh', 'henrimartin', 'muette']],
    ['2', ['etoile', 'boissiere', 'trocadero']],
    ['2', ['etoile', 'iena']],
    ['2', ['etoile', 'alma']],
    ['2', ['etoile', 'haussmannberri']],
    ['2', ['etoile', 'monceau']],
    ['2', ['etoile', 'ternes', 'wagram']],
    ['3', ['etoile', 'macmahon']],
    ['3', ['etoile', 'carnot']],
    // Le triangle d'or
    ['2', ['georgev', 'georgevmid', 'alma']],
    ['2', ['rondpoint', 'montaigne', 'alma']],
    ['2', ['rondpoint', 'invn']],
    ['2', ['rondpoint', 'ponthieue', 'fshmatignon']],
    ['3', ['ponthieue', 'ponthieu', 'ponthieuo']],
    ['3', ['champsberri', 'ponthieuo', 'haussmannberri']],
    ['2', ['champschurchill', 'grandpalais', 'alexn', 'alexs', 'invalides']],
    ['2', ['trocadero', 'iena', 'alma']],
    ['2', ['ternes', 'sphilippe', 'fshmatignon', 'elysee', 'fshroyale']],
    // Madeleine, Opéra, Haussmann
    ['2', ['concorde', 'fshroyale', 'madeleine']],
    ['2', ['madeleine', 'staugustin', 'courcellesmal', 'catroux', 'ptasnieres']],
    ['2', ['haussmannberri', 'staugustin', 'havre', 'chausseedantin', 'drouot']],
    ['2', ['madeleine', 'havre', 'stlazare']],
    ['2', ['stlazare', 'rome']],
    ['2', ['stlazare', 'clichy']],
    ['2', ['opera', 'havre']],
    ['1', ['madeleine', 'opera', 'drouot', 'bonnenouvelle', 'strasbourgstdenis', 'republique']],
    ['2', ['rivolicastiglione', 'vendome', 'opera']],
    ['2', ['opera', 'palaisroyal']],
    ['1', ['concorde', 'rivolicastiglione', 'palaisroyal', 'rivolilouvre', 'chatelet', 'hoteldeville', 'stpaul', 'bastille']],
    // Les boulevards extérieurs du nord
    ['2', ['ternes', 'monceau', 'courcellesmal', 'villiers', 'rome', 'clichy']],
    ['2', ['clichy', 'pigalle', 'anvers', 'barbes', 'chapellebd', 'stalingrad']],
    ['2', ['stalingrad', 'colonelfabien', 'belleville', 'menilmontant', 'perelachaise', 'philippeauguste', 'nation']],
    ['2', ['ternes', 'pereire', 'champerret']],
    ['2', ['clichy', 'lafourche', 'ptclichy']],
    ['2', ['lafourche', 'ptstouen']],
    ['2', ['barbes', 'ornano', 'clignancourt']],
    ['2', ['chapellebd', 'chapelle']],
    ['2', ['stalingrad', 'jaures', 'villette']],
    ['2', ['jaures', 'pantin']],
    ['2', ['belleville', 'bellevillehaut', 'lilas']],
    // Gares du Nord et de l'Est, République, Bastille, Nation
    ['2', ['chausseedantin', 'cadet', 'lafayettemagenta', 'stalingrad']],
    ['2', ['republique', 'gareest', 'lafayettemagenta', 'barbes']],
    ['3', ['lafayettemagenta', 'garenord']],
    ['1', ['chatelet', 'reaumur', 'strasbourgstdenis', 'gareest']],
    ['2', ['republique', 'fillesducalvaire', 'bastille']],
    ['2', ['republique', 'perelachaise', 'gambetta', 'bagnolet']],
    ['2', ['republique', 'voltaire', 'nation']],
    ['2', ['bastille', 'faidherbe', 'nation']],
    ['2', ['bastille', 'garelyon']],
    ['2', ['austn', 'garelyon', 'reuillydiderot', 'nation']],
    ['2', ['garelyon', 'pontbercyn', 'dugommier', 'daumesnil', 'picpus', 'nation']],
    ['2', ['daumesnil', 'pdoree']],
    ['2', ['nation', 'vincennes']],
    ['2', ['nation', 'montreuil']],
    // Rive gauche
    ['2', ['concorde', 'concorden', 'assemblee']],
    ['1', ['assemblee', 'solferino', 'bac', 'stgermain', 'odeon', 'cluny', 'maubert', 'sullys', 'sullyn', 'bastille']],
    ['1', ['chatelet', 'stmichel', 'cluny', 'luxembourg', 'portroyal', 'denfert']],
    ['2', ['stgermain', 'montparnasse']],
    ['2', ['bac', 'sevresbabylone', 'vavin', 'denfert']],
    ['2', ['duroc', 'montparnasse', 'vavin', 'portroyal', 'gobelins', 'stmarcel']],
    ['2', ['italie', 'stmarcel', 'austs', 'austn']],
    ['2', ['gobelins', 'italie']],
    ['2', ['denfert', 'glaciere', 'italie', 'chevaleret', 'pontbercys', 'pontbercyn']],
    ['2', ['italie', 'ptitalie']],
    ['2', ['denfert', 'alesia', 'orleans']],
    ['2', ['montparnasse', 'gaite', 'alesia']],
    ['2', ['invalides', 'invalidesbd', 'duroc']],
    ['2', ['invs', 'lmp', 'ecolemil', 'lamotte']],
    ['2', ['almas', 'ecolemil']],
    ['2', ['birhakeims', 'dupleix', 'lamotte', 'cambronne', 'sevreslecourbe', 'pasteur', 'montparnasse']],
    ['2', ['pasteur', 'vaugirard', 'convention', 'versailles']],
    ['2', ['mirabeaus', 'javel', 'convention']],
    ['2', ['royaln', 'royals', 'bac']],
    // Les ponts
    ['2', ['alma', 'almas']],
    ['2', ['invn', 'invs']],
    ['2', ['ienan', 'eiffel']],
    ['2', ['birhakeimn', 'birhakeims']],
    ['2', ['mirabeaun', 'mirabeaus']],
    ['3', ['chatelet', 'chateletquai']],
    // Le 16e
    ['2', ['trocadero', 'ienan']],
    ['2', ['trocadero', 'birhakeimn']],
    ['2', ['trocadero', 'muette', 'ptmuette']],
    ['2', ['trocadero', 'henrimartin', 'ptmuette']],
    ['2', ['mirabeaun', 'egliseauteuil', 'auteuil']],
    ['2', ['garign', 'ptstcloud']],
    ['3', ['auteuil', 'rolandgarros']],
    // Les quais
    ['q', ['garign', 'mirabeaun', 'grenellen', 'birhakeimn', 'ienan', 'alma', 'invn', 'alexn', 'concorden', 'royaln', 'pontneufn', 'chateletquai', 'hdvquai', 'sullyn', 'austn', 'pontbercyn', 'bercyquai', 'bercy']],
    ['q', ['mirabeaus', 'grenelles', 'birhakeims', 'eiffel', 'almas', 'invs', 'alexs', 'assemblee', 'orsay', 'royals', 'conti', 'stmichel', 'tournelle', 'sullys', 'austs', 'pontbercys', 'tolbiacquai', [48.8262, 2.3860], [48.8235, 2.3800]]],
    // Le périphérique
    ['p', ['dauphine', 'maillot', 'champerret', 'ptasnieres', 'ptclichy', 'ptstouen', 'clignancourt', 'chapelle', 'aubervilliers', 'villette', 'pantin', 'lilas', 'bagnolet', 'montreuil', 'vincennes', 'pdoree', 'charenton', 'bercy', [48.8235, 2.3800], 'ptitalie', 'gentilly', 'orleans', 'chatillon', 'vanves', 'versailles', 'sevres', [48.8355, 2.2655], 'ptstcloud', 'auteuil', 'ptmuette', 'dauphine']],
    // Vers La Défense
    ['1', ['maillot', 'neuillypont', 'ladefense']],
    // A1 : Roissy et Le Bourget
    ['a', ['chapelle', [48.9120, 2.3590], 'stadedefrance', [48.9330, 2.3780], [48.9420, 2.4000], 'a1bourget', [48.9620, 2.4480], 'a3jonction', [48.9900, 2.5050], [49.0000, 2.5300], 'cdg']],
    ['2', ['a1bourget', 'lebourget']],
    // A3
    ['a', ['bagnolet', [48.8780, 2.4480], [48.9050, 2.4750], [48.9400, 2.4930], 'a3jonction']],
    // A6 : Orly
    ['a', ['orleans', [48.8000, 2.3280], [48.7750, 2.3320], [48.7550, 2.3400], 'orly']],
    // A13 : Versailles
    ['a', ['auteuil', [48.8440, 2.2300], [48.8420, 2.1900], [48.8350, 2.1500], [48.8300, 2.1300], 'versaillesch']],
    // A4 : Marne-la-Vallée
    ['a', ['bercy', [48.8210, 2.4200], [48.8250, 2.4800], [48.8330, 2.5500], [48.8400, 2.6200], [48.8360, 2.6900], [48.8440, 2.7850]]]
  ];

  /* ---------- La Seine, la Marne, les îles, les jardins ---------- */
  var SEINE = [
    [48.7000, 2.4350], [48.7200, 2.4300], [48.7500, 2.4150], [48.7800, 2.4100], [48.8000, 2.4150],
    [48.8120, 2.4100], [48.8200, 2.3960], [48.8255, 2.3870], [48.8325, 2.3795], [48.8382, 2.3733],
    [48.8443, 2.3658], [48.8505, 2.3583], [48.8545, 2.3490], [48.8585, 2.3400], [48.8605, 2.3300],
    [48.8630, 2.3195], [48.8639, 2.3135], [48.8636, 2.3013], [48.8600, 2.2926], [48.8553, 2.2877],
    [48.8504, 2.2800], [48.8466, 2.2761], [48.8398, 2.2672], [48.8345, 2.2610], [48.8290, 2.2500],
    [48.8235, 2.2350], [48.8260, 2.2240], [48.8330, 2.2215], [48.8400, 2.2228], [48.8500, 2.2250],
    [48.8600, 2.2262], [48.8675, 2.2290], [48.8760, 2.2380], [48.8850, 2.2560], [48.8940, 2.2690],
    [48.9040, 2.2830], [48.9130, 2.2990], [48.9230, 2.3200], [48.9330, 2.3400], [48.9450, 2.3350],
    [48.9480, 2.3000], [48.9400, 2.2550], [48.9280, 2.2200], [48.9150, 2.1900], [48.8950, 2.1700],
    [48.8750, 2.1550], [48.8780, 2.1250], [48.8950, 2.1050]
  ];
  var MARNE = [[48.8150, 2.4130], [48.8170, 2.4300], [48.8160, 2.4600], [48.8300, 2.4850], [48.8420, 2.5150], [48.8550, 2.5500], [48.8700, 2.6000]];
  var ILES = [
    { a: [48.8570, 2.3418], b: [48.8527, 2.3512], l: 0.15 },
    { a: [48.8522, 2.3538], b: [48.8508, 2.3592], l: 0.12 }
  ];
  var JARDINS = [
    [[48.8790, 2.2780], [48.8760, 2.2520], [48.8700, 2.2350], [48.8600, 2.2280], [48.8520, 2.2300], [48.8470, 2.2400], [48.8480, 2.2560], [48.8580, 2.2640], [48.8640, 2.2680], [48.8716, 2.2755]],
    [[48.8420, 2.4120], [48.8440, 2.4400], [48.8400, 2.4650], [48.8300, 2.4700], [48.8200, 2.4550], [48.8180, 2.4300], [48.8250, 2.4100], [48.8340, 2.4070]],
    [[48.8659, 2.3228], [48.8632, 2.3322], [48.8612, 2.3310], [48.8640, 2.3215]],
    [[48.85876, 2.29547], [48.85376, 2.30447], [48.85224, 2.30253], [48.85724, 2.29353]],
    [[48.8625, 2.3122], [48.8625, 2.3148], [48.8585, 2.3145], [48.8585, 2.3118]],
    [[48.8485, 2.3330], [48.8480, 2.3395], [48.8445, 2.3400], [48.8440, 2.3340]],
    [[48.8805, 2.3065], [48.8808, 2.3108], [48.8785, 2.3110], [48.8782, 2.3075]],
    [[48.8820, 2.3790], [48.8825, 2.3860], [48.8770, 2.3870], [48.8775, 2.3800]],
    [[48.8455, 2.3565], [48.8440, 2.3640], [48.8415, 2.3615], [48.8425, 2.3555]],
    [[48.8640, 2.3880], [48.8635, 2.3990], [48.8585, 2.3985], [48.8590, 2.3900]],
    [[48.8980, 2.3850], [48.8960, 2.3960], [48.8890, 2.3950], [48.8905, 2.3850]],
    [[48.8240, 2.3350], [48.8235, 2.3410], [48.8200, 2.3410], [48.8205, 2.3350]],
    [[48.8690, 2.3125], [48.8672, 2.3185], [48.8660, 2.3178], [48.8678, 2.3118]],
    [[48.8050, 2.1180], [48.8110, 2.1050], [48.8060, 2.0900], [48.7990, 2.1040]]
  ];

  /* Les pistes des aéroports (tracé stylisé) */
  var PISTES = [
    [[49.0247, 2.5250], [49.0267, 2.5620]], [[49.0205, 2.5130], [49.0237, 2.5700]],
    [[48.9955, 2.5530], [48.9987, 2.6100]], [[48.9925, 2.5650], [48.9950, 2.6020]],
    [[48.7205, 2.3110], [48.7245, 2.3560]], [[48.7330, 2.3500], [48.7480, 2.3940]], [[48.7170, 2.3730], [48.7380, 2.3830]],
    [[48.9590, 2.4200], [48.9650, 2.4600]], [[48.9580, 2.4350], [48.9820, 2.4500]]
  ];

  /* ---------- Les noms écrits sur le plan : [texte, lat, lon, échelle mini, échelle maxi, rotation, teinte] ---------- */
  var NOMS = [
    ['Paris', 48.8570, 2.3470, 0, 21, 0],
    ['Roissy-Charles-de-Gaulle', 49.0045, 2.5600, 0, 999, 0, 'lieu'],
    ['Orly', 48.7300, 2.3620, 0, 999, 0, 'lieu'],
    ['Le Bourget', 48.9540, 2.4320, 0, 999, 0, 'lieu'],
    ['Versailles', 48.8050, 2.1230, 0, 999, 0, 'lieu'],
    ['La Défense', 48.8915, 2.2400, 9, 60, 0, 'lieu'],
    ['Saint-Denis', 48.9300, 2.3602, 9, 40, 0],
    ['Bois de Boulogne', 48.8625, 2.2500, 24, 200, 0],
    ['Bois de Vincennes', 48.8310, 2.4380, 24, 200, 0],
    ['Étoile', 48.8738, 2.2950, 34, 999, 0],
    ['Concorde', 48.8656, 2.3212, 34, 999, 0],
    ['Bastille', 48.8532, 2.3691, 34, 999, 0],
    ['République', 48.8675, 2.3638, 40, 999, 0],
    ['Montparnasse', 48.8433, 2.3240, 40, 999, 0],
    ['Montmartre', 48.8867, 2.3431, 34, 999, 0],
    ['Nation', 48.8484, 2.3959, 40, 999, 0],
    ['Opéra', 48.8708, 2.3318, 50, 999, 0],
    ['Trocadéro', 48.8629, 2.2873, 50, 999, 0],
    ['Invalides', 48.8555, 2.3127, 50, 999, 0],
    ['Louvre', 48.8612, 2.3358, 60, 999, 0],
    ['Tour Eiffel', 48.8581, 2.2950, 66, 999, 0],
    ['Notre-Dame', 48.8530, 2.3499, 66, 999, 0],
    ['Gare de Lyon', 48.8452, 2.3732, 60, 999, 0],
    ['Gare du Nord', 48.8809, 2.3553, 60, 999, 0],
    ['Saint-Lazare', 48.8757, 2.3262, 80, 999, 0],
    ['Saint-Germain', 48.8540, 2.3336, 70, 999, 0],
    ['Luxembourg', 48.8463, 2.3365, 80, 999, 0],
    ['La Seine', 48.8642, 2.3070, 58, 999, 0, 'eau'],
    ['Parc Monceau', 48.8795, 2.3090, 100, 999, 0],
    ['Madeleine', 48.8700, 2.3245, 100, 999, 0],
    ['Place Vendôme', 48.8675, 2.3294, 110, 999, 0],
    ['Grand Palais', 48.8662, 2.3128, 120, 999, 0],
    ['Champs-Élysées', 48.87015, 2.3066, 105, 999, 25.4, 'voie'],
    ['Avenue Montaigne', 48.8680, 2.3074, 135, 999, -39.5, 'voie'],
    ['Rue de Ponthieu', 48.87125, 2.3077, 150, 999, 25.4, 'voie'],
    ['Avenue Foch', 48.8723, 2.2862, 120, 999, 13, 'voie'],
    ['Rue de Rivoli', 48.8641, 2.3320, 120, 999, 22, 'voie']
  ];

  /* ---------- Les adresses proposées dans l'aperçu (exemples) ---------- */
  var LIEUX = [
    { id: 'ponthieu', nom: 'Rue de Ponthieu', sous: 'Paris 8<sup>e</sup>', g: 'paris', n: 'ponthieu' },
    { id: 'montaigne', nom: 'Avenue Montaigne', sous: 'Paris 8<sup>e</sup>', g: 'paris', n: 'montaigne', gps: [48.86622, 2.30425] },
    { id: 'georgev', nom: 'Avenue George-V', sous: 'Paris 8<sup>e</sup>', g: 'paris', n: 'georgevmid' },
    { id: 'vendome', nom: 'Place Vendôme', sous: 'Paris 1<sup>er</sup>', g: 'paris', n: 'vendome' },
    { id: 'concorde', nom: 'Place de la Concorde', sous: 'Paris 8<sup>e</sup>', g: 'paris', n: 'concorde' },
    { id: 'foch', nom: 'Avenue Foch', sous: 'Paris 16<sup>e</sup>', g: 'paris', n: 'fochmid' },
    { id: 'trocadero', nom: 'Place du Trocadéro', sous: 'Paris 16<sup>e</sup>', g: 'paris', n: 'trocadero' },
    { id: 'stgermain', nom: 'Saint-Germain-des-Prés', sous: 'Paris 6<sup>e</sup>', g: 'paris', n: 'stgermain' },
    { id: 'louvre', nom: 'Musée du Louvre', sous: 'Paris 1<sup>er</sup>', g: 'paris', n: 'palaisroyal' },
    { id: 'eiffel', nom: 'Tour Eiffel', sous: 'Paris 7<sup>e</sup>', g: 'paris', n: 'eiffel' },
    { id: 'garelyon', nom: 'Gare de Lyon', sous: 'Paris 12<sup>e</sup>', g: 'gares', n: 'garelyon' },
    { id: 'garenord', nom: 'Gare du Nord', sous: 'Paris 10<sup>e</sup>', g: 'gares', n: 'garenord' },
    { id: 'montparnasse', nom: 'Gare Montparnasse', sous: 'Paris 15<sup>e</sup>', g: 'gares', n: 'montparnasse' },
    { id: 'stlazare', nom: 'Gare Saint-Lazare', sous: 'Paris 8<sup>e</sup>', g: 'gares', n: 'stlazare' },
    // gps : la gare du terminal 2 (point non encore contrôlé sur la carte de Waze)
    { id: 'cdg', nom: 'Paris-Charles-de-Gaulle', sous: 'Aéroport, Roissy-en-France', g: 'aeroports', n: 'cdg', gps: [49.0040, 2.5710] },
    { id: 'orly', nom: 'Paris-Orly', sous: 'Aéroport, Orly', g: 'aeroports', n: 'orly' },
    { id: 'bourget', nom: 'Paris-Le Bourget', sous: 'Aéroport d’affaires, Le Bourget', g: 'aeroports', n: 'lebourget' },
    { id: 'opera', nom: 'Opéra Garnier', sous: 'Paris 9<sup>e</sup>', g: 'lieux', n: 'opera' },
    { id: 'grandpalais', nom: 'Grand Palais', sous: 'Paris 8<sup>e</sup>', g: 'lieux', n: 'grandpalais' },
    { id: 'rolandgarros', nom: 'Stade Roland-Garros', sous: 'Paris 16<sup>e</sup>', g: 'lieux', n: 'rolandgarros' },
    { id: 'stadedefrance', nom: 'Stade de France', sous: 'Saint-Denis', g: 'lieux', n: 'stadedefrance' },
    { id: 'versailles', nom: 'Château de Versailles', sous: 'Versailles', g: 'lieux', n: 'versaillesch' },
    { id: 'ladefense', nom: 'La Défense', sous: 'Puteaux', g: 'lieux', n: 'ladefense' }
  ];
  var GROUPES = { paris: 'À Paris', gares: 'Gares', aeroports: 'Aéroports', lieux: 'Lieux et événements' };

  /* ---------- Le graphe ---------- */
  var VITESSE = { a: 82, p: 48, q: 27, '1': 23, '2': 19, '3': 12 };
  var noeuds = {}, anonymes = 0;
  function noeud(ref) {
    if (typeof ref === 'string') {
      if (!noeuds[ref]) {
        if (!PTS[ref]) { throw new Error('Plan : point inconnu « ' + ref + ' »'); }
        var p = xy(PTS[ref][0], PTS[ref][1]);
        noeuds[ref] = { id: ref, x: p.x, y: p.y, e: [] };
      }
      return noeuds[ref];
    }
    var q = xy(ref[0], ref[1]), id = '_' + ref[0] + '_' + ref[1];
    if (!noeuds[id]) { noeuds[id] = { id: id, x: q.x, y: q.y, e: [] }; anonymes++; }
    return noeuds[id];
  }
  var voies = VOIES.map(function (v) {
    var cls = v[0], pts = v[1].map(noeud), i, a, b, d, w;
    var bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
    for (i = 0; i < pts.length; i++) {
      bx0 = Math.min(bx0, pts[i].x); bx1 = Math.max(bx1, pts[i].x);
      by0 = Math.min(by0, pts[i].y); by1 = Math.max(by1, pts[i].y);
      if (i === 0) { continue; }
      a = pts[i - 1]; b = pts[i];
      d = Math.hypot(a.x - b.x, a.y - b.y); w = d / VITESSE[cls] * 60;
      a.e.push({ to: b, d: d, w: w }); b.e.push({ to: a, d: d, w: w });
    }
    return { cls: cls, pts: pts, b: [bx0, by0, bx1, by1] };
  });
  var seine = SEINE.map(function (p) { return xy(p[0], p[1]); });
  var marne = MARNE.map(function (p) { return xy(p[0], p[1]); });
  var iles = ILES.map(function (i) { return { a: xy(i.a[0], i.a[1]), b: xy(i.b[0], i.b[1]), l: i.l }; });
  var pistes = PISTES.map(function (p) { return [xy(p[0][0], p[0][1]), xy(p[1][0], p[1][1])]; });
  var jardins = JARDINS.map(function (poly) { return poly.map(function (p) { return xy(p[0], p[1]); }); });
  var noms = NOMS.map(function (n) { var p = xy(n[1], n[2]); return { t: n[0], x: p.x, y: p.y, min: n[3], max: n[4], rot: n[5] || 0, teinte: n[6] || '' }; });

  /* Le plus court chemin, en minutes (Dijkstra, quelques centaines de points). */
  function distances(depart) {
    var dist = {}, prec = {}, vus = {}, u, du, k, i, e, nd;
    dist[depart] = 0;
    for (;;) {
      u = null; du = Infinity;
      for (k in dist) { if (!vus[k] && dist[k] < du) { du = dist[k]; u = k; } }
      if (u === null) { break; }
      vus[u] = true;
      for (i = 0; i < noeuds[u].e.length; i++) {
        e = noeuds[u].e[i]; nd = du + e.w;
        if (dist[e.to.id] === undefined || nd < dist[e.to.id]) { dist[e.to.id] = nd; prec[e.to.id] = u; }
      }
    }
    return { dist: dist, prec: prec };
  }
  function remonter(prec, arrivee) {
    var ids = [], k = arrivee;
    while (k !== undefined) { ids.unshift(k); k = prec[k]; }
    return ids.map(function (id) { return noeuds[id]; });
  }

  /* Une trace : des points, leurs distances cumulées, et de quoi se placer dessus. */
  function trace(pts) {
    var cum = [0], i;
    for (i = 1; i < pts.length; i++) { cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); }
    return { pts: pts, cum: cum, L: cum[cum.length - 1] };
  }
  function position(tr, d) {
    var n = tr.pts.length, i = 1, a, b, t, seg;
    if (n === 1) { return { x: tr.pts[0].x, y: tr.pts[0].y, ang: 0 }; }
    d = borne(d, 0, tr.L);
    while (i < n - 1 && tr.cum[i] < d) { i++; }
    a = tr.pts[i - 1]; b = tr.pts[i]; seg = tr.cum[i] - tr.cum[i - 1];
    t = seg > 0 ? (d - tr.cum[i - 1]) / seg : 0;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, ang: Math.atan2(b.y - a.y, b.x - a.x) };
  }
  function tracerPortion(ctx, tr, d0, d1) {
    var i, p0 = position(tr, d0), p1 = position(tr, d1);
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y);
    for (i = 1; i < tr.pts.length - 1; i++) { if (tr.cum[i] > d0 && tr.cum[i] < d1) { ctx.lineTo(tr.pts[i].x, tr.pts[i].y); } }
    ctx.lineTo(p1.x, p1.y);
  }

  var AUTRES = {};
  function lieu(id) { for (var i = 0; i < LIEUX.length; i++) { if (LIEUX[i].id === id) { return LIEUX[i]; } } return AUTRES[id] || null; }
  /* Les coordonnées réelles d'une adresse de l'aperçu, pour la confier à un GPS (Waze) :
     le point « gps » quand l'adresse en a un (dépose plus juste que le point du plan), sinon le point du plan.
     Contrôlés sur la carte de Waze le 08/12/2026 : Ponthieu, Montaigne, George-V, Vendôme, Concorde. */
  function gps(id) { var l = lieu(id), p = l ? (l.gps || PTS[l.n]) : null; return p ? { lat: p[0], lon: p[1] } : null; }

  /* ---------- Une adresse réelle, trouvée par la recherche ----------
     Elle devient un point du plan, à ses vraies coordonnées, relié aux voies dessinées les plus
     proches (trois au plus). L'itinéraire, la durée et le prix se calculent ensuite comme pour une
     adresse d'exemple. Loin des voies dessinées, le raccord est une ligne droite : distance et durée
     y sont estimées (un détour moyen, une vitesse qui monte avec la distance et hors de Paris). */
  var TRAFIC = 1.4, DETOUR = 1.22;
  // La vitesse de départ d'un raccord : 15 km/h dans Paris, jusqu'à 37 km/h à quinze kilomètres du centre.
  function allure(p) { return 15 + 22 * borne((Math.hypot(p.x, p.y) - 5) / 10, 0, 1); }
  function minutesRaccord(d, v0) { return d * DETOUR / (v0 + (140 - v0) * (1 - Math.exp(-d / 60))) * 60; }
  function relier(a, b, d, w) { a.e.push({ to: b, d: d, w: w }); b.e.push({ to: a, d: d, w: w }); }
  function ajouter(o) {
    if (AUTRES[o.id]) { return AUTRES[o.id]; }
    var p = xy(o.lat, o.lon), pieds = [], faits = {}, i, k, v, a, b, ux, uy, l2, t, d, m, f, q, da, db;
    // Le point le plus proche sur chaque voie
    for (i = 0; i < voies.length; i++) {
      v = voies[i]; m = null;
      for (k = 1; k < v.pts.length; k++) {
        a = v.pts[k - 1]; b = v.pts[k]; ux = b.x - a.x; uy = b.y - a.y; l2 = ux * ux + uy * uy;
        t = l2 > 0 ? borne(((p.x - a.x) * ux + (p.y - a.y) * uy) / l2, 0, 1) : 0;
        d = Math.hypot(p.x - a.x - ux * t, p.y - a.y - uy * t);
        if (!m || d < m.d) { m = { d: d, x: a.x + ux * t, y: a.y + uy * t, t: t, a: a, b: b, cls: v.cls }; }
      }
      if (m) { pieds.push(m); }
    }
    pieds.sort(function (g, h) { return g.d - h.d; });
    var n = { id: '@' + o.id, x: p.x, y: p.y, e: [] }, seuil = Math.max(pieds[0].d * 2.5, pieds[0].d + 0.6), v0 = allure(p);
    noeuds[n.id] = n;
    for (i = 0; i < pieds.length && i < 4 && pieds[i].d <= seuil; i++) {
      f = pieds[i];
      if (f.t < 0.03) { q = f.a; } else if (f.t > 0.97) { q = f.b; }
      else {
        // Un point d'entrée au milieu de la voie
        q = { id: n.id + '/' + i, x: f.x, y: f.y, e: [] }; noeuds[q.id] = q;
        da = Math.hypot(q.x - f.a.x, q.y - f.a.y); db = Math.hypot(q.x - f.b.x, q.y - f.b.y);
        relier(q, f.a, da, da / VITESSE[f.cls] * 60); relier(q, f.b, db, db / VITESSE[f.cls] * 60);
      }
      if (faits[q.id]) { continue; }
      faits[q.id] = true;
      relier(n, q, f.d, minutesRaccord(f.d, v0));
    }
    AUTRES[o.id] = {
      id: o.id, nom: o.nom, sous: o.sous, ville: o.ville || '', g: 'adresse', n: n.id, gps: [o.lat, o.lon],
      reel: true, accueil: !!o.accueil, loin: pieds[0].d > 4
    };
    return AUTRES[o.id];
  }

  /* Un itinéraire entre deux adresses, d'exemple ou réelles. */
  function itineraire(deId, versId) {
    var a = lieu(deId), b = lieu(versId);
    if (!a || !b) { return null; }
    var r = distances(a.n), na = noeuds[a.n], nb = noeuds[b.n], tr, n, bouts = 0;
    var parPlan = r.dist[b.n] === undefined ? Infinity : r.dist[b.n];
    // Deux adresses réelles : la ligne directe, quand passer par les voies du plan serait un vrai détour
    // (deux numéros d'une même rue, deux adresses d'une ville lointaine).
    var vol = Math.hypot(na.x - nb.x, na.y - nb.y), v0 = (allure(na) + allure(nb)) / 2;
    var droit = a.reel && b.reel ? minutesRaccord(vol, v0) : Infinity;
    if (parPlan === Infinity && droit === Infinity) { return null; }
    if (droit < parPlan * 0.6) { tr = trace([na, nb]); return { trace: tr, km: tr.L * DETOUR, min: droit * TRAFIC + 3 }; }
    tr = trace(remonter(r.prec, b.n)); n = tr.pts.length;
    if (!a.reel && !b.reel) { return { trace: tr, km: tr.L * 1.06, min: parPlan * TRAFIC + 3 }; }
    // Les raccords en ligne droite comptent avec leur détour ; le reste suit les voies du plan.
    if (n > 1 && a.reel) { bouts += tr.cum[1]; }
    if (n > 2 && b.reel) { bouts += tr.L - tr.cum[n - 2]; }
    // Le plan ne dessine que les grands axes : quand il impose un détour, les chiffres annoncés
    // restent ceux d'un trajet vraisemblable entre les deux points.
    return {
      trace: tr, km: Math.min((tr.L - bouts) * 1.06 + bouts * DETOUR, vol * 1.45 + 0.3),
      min: Math.min(parPlan, minutesRaccord(vol, v0) * 1.3) * TRAFIC + 3
    };
  }

  /* L'approche du chauffeur : il part d'un point du plan situé à quelques minutes.
     Autour d'une adresse loin des voies dessinées, aucun point n'est à la bonne distance :
     il part alors du chemin lui-même, à la bonne durée de l'arrivée. */
  function approche(lieuId, minutes) {
    var l = lieu(lieuId); if (!l) { return null; }
    var r = distances(l.n), cible = (minutes || 8) / TRAFIC, meilleur = null, ecart = Infinity, k, e, i, f, t0, t1, arrivee = noeuds[l.n];
    for (k in r.dist) {
      // Ni l'adresse elle-même, ni une autre adresse cherchée : le chauffeur vient d'un point du plan.
      if (k === l.n || k.charAt(0) === '@') { continue; }
      e = Math.abs(r.dist[k] - cible);
      // À écart égal, on préfère le point le plus éloigné à vol d'oiseau : l'arrivée se lit mieux.
      e -= Math.min(0.25, Math.hypot(noeuds[k].x - arrivee.x, noeuds[k].y - arrivee.y) * 0.05);
      if (e < ecart) { ecart = e; meilleur = k; }
    }
    if (meilleur === null) { return null; }
    var pts = remonter(r.prec, meilleur).reverse(), min = r.dist[meilleur];
    if (min > cible * 1.5) {
      for (i = 1; i < pts.length; i++) {
        t0 = r.dist[pts[i - 1].id]; t1 = r.dist[pts[i].id];
        if (t1 <= cible) {
          f = t0 > t1 ? (t0 - cible) / (t0 - t1) : 0;
          pts = [{ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f }].concat(pts.slice(i));
          break;
        }
      }
      min = cible;
    }
    return { trace: trace(pts), min: Math.max(2, Math.round(min * TRAFIC)) };
  }

  /* ---------- Le dessin ---------- */
  var C = { fond: '#0D1117', eau: '#16212F', eau2: '#1B2939', jardin: '#101B18', trait: '243,238,228', or: '217,195,154' };
  var SERIF = '"Newsreader", Georgia, "Times New Roman", serif';
  var SANS = '"Jost", system-ui, -apple-system, "Segoe UI", sans-serif';

  function courbe(ctx, pts) {
    var i, mx, my;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length - 1; i++) {
      mx = (pts[i].x + pts[i + 1].x) / 2; my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }

  var STYLES = {
    '3': { l: 0.8, a: 0.15, r: 0.012 },
    '2': { l: 1.0, a: 0.22, r: 0.026 },
    'q': { l: 1.1, a: 0.26, r: 0.026 },
    '1': { l: 1.3, a: 0.36, r: 0.038 },
    'p': { l: 1.5, a: 0.30, r: 0.034 },
    'a': { l: 1.4, a: 0.32, r: 0.034 }
  };
  var ORDRE = ['3', '2', 'q', '1', 'p', 'a'];

  function dessinerFond(ctx, w, h, dpr, cam) {
    var s = cam.s, px = 1 / s, i, j, v, st, alpha, pts, il;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = C.fond; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2); ctx.scale(s, s); ctx.translate(-cam.x, -cam.y);
    var vx0 = cam.x - w / 2 / s, vx1 = cam.x + w / 2 / s, vy0 = cam.y - h / 2 / s, vy1 = cam.y + h / 2 / s;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // Les jardins
    ctx.fillStyle = C.jardin;
    for (i = 0; i < jardins.length; i++) {
      pts = jardins[i]; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (j = 1; j < pts.length; j++) { ctx.lineTo(pts[j].x, pts[j].y); }
      ctx.closePath(); ctx.fill();
    }

    // Les pistes des aéroports
    ctx.lineCap = 'butt'; ctx.strokeStyle = 'rgba(' + C.trait + ',.13)'; ctx.lineWidth = Math.max(0.06, 1.4 * px);
    ctx.beginPath();
    for (i = 0; i < pistes.length; i++) { ctx.moveTo(pistes[i][0].x, pistes[i][0].y); ctx.lineTo(pistes[i][1].x, pistes[i][1].y); }
    ctx.stroke(); ctx.lineCap = 'round';

    // La Seine et la Marne
    var le = Math.max(0.15, 2.6 * px);
    ctx.strokeStyle = C.eau; ctx.lineWidth = le * 0.7; courbe(ctx, marne); ctx.stroke();
    ctx.lineWidth = le; courbe(ctx, seine); ctx.stroke();
    if (s > 26) {
      // Le bras élargi autour des îles, puis les îles elles-mêmes
      var b0 = xy(48.8583, 2.3405), b1 = xy(48.8504, 2.3598);
      ctx.lineWidth = 0.33; ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
    }
    ctx.strokeStyle = C.eau2; ctx.lineWidth = le * 0.42; courbe(ctx, seine); ctx.stroke();
    if (s > 26) {
      ctx.strokeStyle = C.fond;
      for (i = 0; i < iles.length; i++) {
        il = iles[i]; ctx.lineWidth = il.l; ctx.beginPath(); ctx.moveTo(il.a.x, il.a.y); ctx.lineTo(il.b.x, il.b.y); ctx.stroke();
      }
    }

    // Les voies : d'abord leur emprise (visible de près), puis le trait fin
    var zoom = borne((s - 60) / 200, 0, 1);
    for (j = 0; j < ORDRE.length; j++) {
      st = STYLES[ORDRE[j]];
      alpha = st.a;
      if (ORDRE[j] === '2' || ORDRE[j] === 'q') { alpha *= borne((s - 6) / 16, 0.18, 1); }
      if (ORDRE[j] === '3') { alpha *= borne((s - 44) / 40, 0, 1); }
      if (alpha <= 0.004) { continue; }
      ctx.beginPath();
      for (i = 0; i < voies.length; i++) {
        v = voies[i];
        if (v.cls !== ORDRE[j]) { continue; }
        if (v.b[2] < vx0 || v.b[0] > vx1 || v.b[3] < vy0 || v.b[1] > vy1) { continue; }
        ctx.moveTo(v.pts[0].x, v.pts[0].y);
        for (var k = 1; k < v.pts.length; k++) { ctx.lineTo(v.pts[k].x, v.pts[k].y); }
      }
      if (st.r * s > 2.2) {
        ctx.strokeStyle = 'rgba(' + C.trait + ',' + (0.05 * borne((st.r * s - 2.2) / 3, 0, 1)).toFixed(3) + ')';
        ctx.lineWidth = st.r; ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(' + C.trait + ',' + alpha.toFixed(3) + ')';
      ctx.lineWidth = st.l * (1 + zoom * 0.35) * px; ctx.stroke();
    }
    ctx.restore();
  }

  /* « eviter » : des points à l'écran (repères) que les noms ne doivent pas recouvrir. */
  function dessinerNoms(ctx, w, h, cam, opacite, eviter) {
    var s = cam.s, i, j, n, X, Y, teinte, demi, gene;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (i = 0; i < noms.length; i++) {
      n = noms[i];
      if (s < n.min || s > n.max || (n.teinte === 'lieu' && s < 2.2)) { continue; }
      X = (n.x - cam.x) * s + w / 2; Y = (n.y - cam.y) * s + h / 2;
      if (X < -80 || X > w + 80 || Y < -20 || Y > h + 20) { continue; }
      ctx.font = 'italic 400 ' + (n.teinte === 'voie' ? 11.5 : 12.5) + 'px ' + SERIF;
      demi = ctx.measureText(n.t).width / 2;
      // Un nom de lieu dont le point est à l'image ne se laisse pas couper par le bord.
      if (n.teinte === 'lieu' && X > 0 && X < w && w > 2 * demi + 20) { X = borne(X, demi + 10, w - demi - 10); }
      if (eviter) {
        gene = false;
        for (j = 0; j < eviter.length; j++) {
          // Les noms de lieux ne cèdent la place qu'aux repères marqués « tout ».
          if (n.teinte === 'lieu' && !eviter[j].tout) { continue; }
          if (n.rot ? Math.hypot(X - eviter[j].x, Y - eviter[j].y) < demi * 0.75 + eviter[j].r
            : Math.abs(X - eviter[j].x) < demi + eviter[j].r
              && Math.abs(Y - (n.teinte === 'lieu' ? 13 : 0) - eviter[j].y) < 9 + (eviter[j].ry === undefined ? eviter[j].r : eviter[j].ry)) { gene = true; break; }
        }
        if (gene) { continue; }
      }
      teinte = n.teinte === 'eau' ? 'rgba(140,168,204,' + (0.62 * opacite) + ')'
        : n.teinte === 'voie' ? 'rgba(' + C.trait + ',' + (0.4 * opacite) + ')'
        : n.teinte === 'lieu' ? 'rgba(' + C.trait + ',' + (0.72 * opacite) + ')'
        : 'rgba(' + C.trait + ',' + (0.52 * opacite) + ')';
      ctx.save(); ctx.translate(X, Y);
      if (n.rot) { ctx.rotate(n.rot * Math.PI / 180); }
      ctx.font = 'italic 400 ' + (n.teinte === 'voie' ? 11.5 : 12.5) + 'px ' + SERIF;
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(13,17,23,' + (0.82 * opacite) + ')';
      ctx.strokeText(n.t, 0, n.teinte === 'lieu' ? -13 : 0);
      ctx.fillStyle = teinte; ctx.fillText(n.t, 0, n.teinte === 'lieu' ? -13 : 0);
      ctx.restore();
    }
  }

  function versEcran(p, w, h, cam) { return { x: (p.x - cam.x) * cam.s + w / 2, y: (p.y - cam.y) * cam.s + h / 2 }; }

  function dessinerFil(ctx, w, h, cam, tr, d0, d1, force) {
    var s = cam.s, px = 1 / s;
    if (d1 - d0 <= 0) { return; }
    ctx.save();
    ctx.translate(w / 2, h / 2); ctx.scale(s, s); ctx.translate(-cam.x, -cam.y);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    tracerPortion(ctx, tr, d0, d1);
    ctx.strokeStyle = 'rgba(' + C.or + ',' + (0.13 * force) + ')'; ctx.lineWidth = 9 * px; ctx.stroke();
    ctx.strokeStyle = 'rgba(' + C.or + ',' + (0.2 * force) + ')'; ctx.lineWidth = 5 * px; ctx.stroke();
    ctx.strokeStyle = 'rgba(' + C.or + ',' + force + ')'; ctx.lineWidth = 2 * px; ctx.stroke();
    ctx.restore();
  }

  function etiquette(ctx, texte, x, y, aligne) {
    ctx.font = '500 12px ' + SANS; ctx.textAlign = aligne || 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(13,17,23,.9)'; ctx.strokeText(texte, x, y);
    ctx.fillStyle = 'rgba(' + C.trait + ',.94)'; ctx.fillText(texte, x, y);
  }

  function repereDepart(ctx, e, t, texte, cote) {
    var onde = (t / 2200) % 1;
    ctx.beginPath(); ctx.arc(e.x, e.y, 7 + onde * 16, 0, 6.2832);
    ctx.strokeStyle = 'rgba(' + C.trait + ',' + (0.42 * (1 - onde)).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.arc(e.x, e.y, 7, 0, 6.2832); ctx.fillStyle = C.fond; ctx.fill();
    ctx.strokeStyle = 'rgba(' + C.trait + ',.95)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(e.x, e.y, 2.4, 0, 6.2832); ctx.fillStyle = 'rgba(' + C.trait + ',.95)'; ctx.fill();
    if (texte) { etiquette(ctx, texte, e.x + (cote === 'right' ? -14 : 14), e.y, cote === 'right' ? 'right' : 'left'); }
  }
  function repereArrivee(ctx, e, texte, cote) {
    ctx.beginPath(); ctx.arc(e.x, e.y, 8.5, 0, 6.2832); ctx.fillStyle = 'rgba(' + C.or + ',.18)'; ctx.fill();
    ctx.beginPath(); ctx.arc(e.x, e.y, 4.2, 0, 6.2832); ctx.fillStyle = 'rgb(' + C.or + ')'; ctx.fill();
    if (texte) { etiquette(ctx, texte, e.x + (cote === 'right' ? -14 : 14), e.y, cote === 'right' ? 'right' : 'left'); }
  }

  function rectRond(ctx, x, y, l, hh, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + l - r, y); ctx.quadraticCurveTo(x + l, y, x + l, y + r);
    ctx.lineTo(x + l, y + hh - r); ctx.quadraticCurveTo(x + l, y + hh, x + l - r, y + hh); ctx.lineTo(x + r, y + hh);
    ctx.quadraticCurveTo(x, y + hh, x, y + hh - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  /* La voiture vue du dessus, et ses phares. */
  function dessinerVoiture(ctx, e, ang, phares) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(ang);
    var g = ctx.createLinearGradient(10, 0, 78, 0);
    g.addColorStop(0, 'rgba(255,241,208,' + (0.46 * phares) + ')'); g.addColorStop(0.55, 'rgba(255,241,208,' + (0.12 * phares) + ')'); g.addColorStop(1, 'rgba(255,241,208,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(10, -4.5); ctx.lineTo(78, -22); ctx.lineTo(78, 22); ctx.lineTo(10, 4.5); ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 8;
    rectRond(ctx, -13, -6, 26, 12, 4.2); ctx.fillStyle = '#0A0C10'; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgb(' + C.or + ')'; ctx.lineWidth = 1.2; ctx.stroke();
    rectRond(ctx, 1.5, -4, 4.5, 8, 1.4); ctx.fillStyle = 'rgba(' + C.or + ',.34)'; ctx.fill();
    rectRond(ctx, -9, -3.6, 3, 7.2, 1.2); ctx.fillStyle = 'rgba(' + C.or + ',.2)'; ctx.fill();
    ctx.fillStyle = '#FFF3D6';
    ctx.beginPath(); ctx.arc(11.6, -3.7, 1.35, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(11.6, 3.7, 1.35, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(214,74,58,.95)'; ctx.fillRect(-13.4, -4.8, 1.5, 2.6); ctx.fillRect(-13.4, 2.2, 1.5, 2.6);
    ctx.restore();
  }

  function cadrage(pts, w, h, m, sMax, sMin) {
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, i;
    for (i = 0; i < pts.length; i++) { x0 = Math.min(x0, pts[i].x); x1 = Math.max(x1, pts[i].x); y0 = Math.min(y0, pts[i].y); y1 = Math.max(y1, pts[i].y); }
    var lw = Math.max(40, w - m.g - m.d), lh = Math.max(40, h - m.h - m.b);
    var s = borne(Math.min(lw / Math.max(x1 - x0, 0.02), lh / Math.max(y1 - y0, 0.02)), sMin || 3, sMax || 240);
    return { x: (x0 + x1) / 2 - (m.g - m.d) / (2 * s), y: (y0 + y1) / 2 - (m.h - m.b) / (2 * s), s: s };
  }

  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- La carte : une toile, une caméra, trois scènes ---------- */
  function Carte(toile) {
    this.c = toile; this.ctx = toile.getContext('2d');
    this.cam = { x: 0, y: 0, s: 50 }; this.w = 0; this.h = 0; this.dpr = 1; this.raf = 0; this.scene = null;
  }
  Carte.prototype.mesurer = function () {
    var w = this.c.clientWidth, h = this.c.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (!w || !h) { return false; }
    if (w !== this.w || h !== this.h || dpr !== this.dpr) {
      this.w = w; this.h = h; this.dpr = dpr;
      this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
    }
    return true;
  };
  Carte.prototype.arreter = function () { if (this.raf) { cancelAnimationFrame(this.raf); } this.raf = 0; };
  Carte.prototype.jouer = function (image) {
    var moi = this; this.arreter(); this.scene = image;
    (function tour(t) { moi.raf = requestAnimationFrame(tour); if (moi.mesurer()) { image(t || performance.now()); } })();
  };
  Carte.prototype.redessiner = function () { if (this.scene && this.mesurer()) { this.scene(performance.now()); } };

  /* Scène 1 : l'accueil. Paris la nuit, quelques voitures au loin. */
  Carte.prototype.ambiance = function (marges) {
    var moi = this, ctx = this.ctx, t0 = 0, impair = false;
    var centre = xy(48.8652, 2.3170);
    var rondes = [['etoile', 'bastille', 0], ['austn', 'garign', 0.35], ['clichy', 'nation', 0.6], ['denfert', 'gareest', 0.15], ['maillot', 'ecolemil', 0.8], ['opera', 'montparnasse', 0.45], ['trocadero', 'republique', 0.7]]
      .map(function (r) { var d = distances(r[0]); return { tr: trace(remonter(d.prec, r[1])), dec: r[2] }; });
    this.jouer(function (t) {
      if (!t0) { t0 = t; }
      impair = !impair; if (impair && !calme) { return; }
      var e = (t - t0) / 1000, m = typeof marges === 'function' ? marges() : marges, s = borne(moi.w / 6.4, 46, 72);
      moi.cam.s = s;
      moi.cam.x = centre.x + (calme ? 0 : Math.sin(e / 19) * 0.22);
      moi.cam.y = centre.y + (calme ? 0 : Math.cos(e / 23) * 0.14) - (m.h - m.b) / (2 * s);
      dessinerFond(ctx, moi.w, moi.h, moi.dpr, moi.cam);
      dessinerNoms(ctx, moi.w, moi.h, moi.cam, 0.8);
      if (calme) { moi.arreter(); return; }
      // Les lueurs : des voitures au loin
      var i, r, d, p, q, pe, qe, g;
      for (i = 0; i < rondes.length; i++) {
        r = rondes[i]; d = ((e * 0.16 + r.dec * r.tr.L) % (r.tr.L + 1.2)) - 0.6;
        if (d < 0 || d > r.tr.L) { continue; }
        p = position(r.tr, d); q = position(r.tr, Math.max(0, d - 0.42));
        pe = versEcran(p, moi.w, moi.h, moi.cam); qe = versEcran(q, moi.w, moi.h, moi.cam);
        var bord = borne(Math.min(d, r.tr.L - d) / 0.5, 0, 1);
        g = ctx.createLinearGradient(qe.x, qe.y, pe.x, pe.y);
        g.addColorStop(0, 'rgba(' + C.or + ',0)'); g.addColorStop(1, 'rgba(' + C.or + ',' + (0.55 * bord) + ')');
        ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
        ctx.save(); ctx.translate(moi.w / 2, moi.h / 2); ctx.scale(moi.cam.s, moi.cam.s); ctx.translate(-moi.cam.x, -moi.cam.y);
        tracerPortion(ctx, r.tr, Math.max(0, d - 0.42), d); ctx.restore(); ctx.stroke();
        ctx.beginPath(); ctx.arc(pe.x, pe.y, 5, 0, 6.2832); ctx.fillStyle = 'rgba(255,241,208,' + (0.13 * bord) + ')'; ctx.fill();
        ctx.beginPath(); ctx.arc(pe.x, pe.y, 1.7, 0, 6.2832); ctx.fillStyle = 'rgba(255,244,220,' + (0.95 * bord) + ')'; ctx.fill();
      }
    });
  };

  /* Scène 2 : le trajet avant de confirmer. Le fil se tend du départ à la destination. */
  Carte.prototype.trajet = function (it, o) {
    var moi = this, ctx = this.ctx, t0 = 0, tr = it ? it.trace : null;
    var lDep = lieu(o.depart), lArr = o.arrivee ? lieu(o.arrivee) : null, depart = noeuds[lDep.n];
    this.jouer(function (t) {
      if (!t0) { t0 = t; }
      var m = o.marges || { h: 34, b: 34, g: 44, d: 44 }, av = calme ? 1 : borne((t - t0 - 250) / 1500, 0, 1), k = 1 - Math.pow(1 - av, 3);
      if (tr) {
        moi.cam = cadrage(tr.pts, moi.w, moi.h, m, 150, 0.12);
      } else {
        moi.cam = { x: depart.x, y: depart.y - (m.h - m.b) / (2 * 120), s: 120 };
      }
      dessinerFond(ctx, moi.w, moi.h, moi.dpr, moi.cam);
      var de = versEcran(depart, moi.w, moi.h, moi.cam);
      // Les noms s'écartent du repère de départ et du coin où s'inscrit la distance.
      dessinerNoms(ctx, moi.w, moi.h, moi.cam, 0.7, [{ x: de.x, y: de.y, r: 12 }, { x: 86, y: moi.h - 22, r: 90, ry: 12, tout: true }]);
      if (tr) {
        dessinerFil(ctx, moi.w, moi.h, moi.cam, tr, 0, tr.L * k, 1);
        var fin = tr.pts[tr.pts.length - 1], fe = versEcran(fin, moi.w, moi.h, moi.cam);
        if (k > 0.98) { repereArrivee(ctx, fe, '', ''); }
        else { var pe = versEcran(position(tr, tr.L * k), moi.w, moi.h, moi.cam); ctx.beginPath(); ctx.arc(pe.x, pe.y, 2.6, 0, 6.2832); ctx.fillStyle = '#FFF3D6'; ctx.fill(); }
      } else {
        // Mise à disposition : un cercle discret autour du point de rendez-vous
        ctx.beginPath(); ctx.arc(de.x, de.y, 62, 0, 6.2832); ctx.strokeStyle = 'rgba(' + C.or + ',.5)'; ctx.setLineDash([2, 5]); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
      }
      repereDepart(ctx, de, calme ? 0 : t, '', '');
      // Loin des voies dessinées, le nom de la ville situe le repère.
      if (lDep.loin && lDep.ville) { etiquette(ctx, lDep.ville, de.x + (de.x > moi.w / 2 ? -14 : 14), de.y, de.x > moi.w / 2 ? 'right' : 'left'); }
      if (tr && k > 0.98 && lArr && lArr.loin && lArr.ville && !(lDep.loin && lDep.ville === lArr.ville)) {
        etiquette(ctx, lArr.ville, fe.x + (fe.x > moi.w / 2 ? -14 : 14), fe.y, fe.x > moi.w / 2 ? 'right' : 'left');
      }
      if (calme || t - t0 > 9000) { moi.arreter(); }
    });
  };

  /* Scène 3 : le suivi. La voiture approche, phares allumés ; la caméra l'accompagne.
     La même scène sert ensuite à la course : « arrivee » pose le repère de destination,
     « enchaine » repart de la caméra en place, « sMin » laisse reculer assez pour un long trajet. */
  Carte.prototype.suivi = function (ap, o) {
    var moi = this, ctx = this.ctx, tr = ap.trace, t0 = 0, duree = (o.duree || 40) * 1000, arrive = false, cap = null, premier = !o.enchaine;
    var but = tr.pts[tr.pts.length - 1], dernierMin = null, cote = null;
    this.jouer(function (t) {
      if (!t0) { t0 = t; }
      var av = borne((t - t0 - 900) / duree, 0, 1);
      var k = av < 0.5 ? 2 * av * av : 1 - Math.pow(-2 * av + 2, 2) / 2;     // départ et arrivée en douceur
      var d = tr.L * k, p = position(tr, d), m = typeof o.marges === 'function' ? o.marges() : o.marges;
      // La caméra garde la voiture et le point de rendez-vous à l'image, puis se rapproche
      var vise = cadrage([p, but], moi.w, moi.h, { h: m.h + 46, b: m.b + 46, g: 64, d: 64 }, 210, o.sMin || 14);
      if (premier) { moi.cam = vise; premier = false; }
      else { moi.cam.x += (vise.x - moi.cam.x) * 0.06; moi.cam.y += (vise.y - moi.cam.y) * 0.06; moi.cam.s += (vise.s - moi.cam.s) * 0.045; }
      if (cap === null) { cap = p.ang; }
      var da = Math.atan2(Math.sin(p.ang - cap), Math.cos(p.ang - cap)); cap += da * 0.14;

      dessinerFond(ctx, moi.w, moi.h, moi.dpr, moi.cam);
      var be = versEcran(but, moi.w, moi.h, moi.cam), pe = versEcran(p, moi.w, moi.h, moi.cam);
      // Le libellé du rendez-vous se range sous le repère, ou au-dessus si la voiture arrive par le bas
      // (avec une marge, pour ne pas sauter) ; il ne sort jamais de l'image.
      if (cote === null || Math.abs(pe.y - be.y) > 30) { cote = pe.y > be.y ? 'haut' : 'bas'; }
      var lx = borne(be.x, 48, moi.w - 48), ly = be.y + (cote === 'haut' ? -25 : 25);
      dessinerNoms(ctx, moi.w, moi.h, moi.cam, 0.85, [{ x: be.x, y: be.y, r: 14 }, { x: lx, y: ly, r: 40, ry: 6, tout: true }]);
      dessinerFil(ctx, moi.w, moi.h, moi.cam, tr, 0, d, 0.22);
      dessinerFil(ctx, moi.w, moi.h, moi.cam, tr, d, tr.L, 1);
      if (o.arrivee) { repereArrivee(ctx, be, '', ''); } else { repereDepart(ctx, be, t, '', ''); }
      if (o.texte) { etiquette(ctx, o.texte, lx, ly, 'center'); }
      dessinerVoiture(ctx, pe, cap, 1);
      if (o.surAvance) { o.surAvance(k); }

      var reste = Math.ceil(ap.min * (1 - k) - 0.001);
      if (reste !== dernierMin) { dernierMin = reste; if (o.surMinute) { o.surMinute(Math.max(reste, 0), k); } }
      if (av >= 1 && !arrive) { arrive = true; if (o.surArrivee) { o.surArrivee(); } }
    });
  };

  /* Le tracé de la Seine dans Paris, pour l'écran d'ouverture (un chemin SVG). */
  function seineSvg(l, h) {
    var pts = seine.slice(5, 34), x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, i, d, e, mx, my;
    for (i = 0; i < pts.length; i++) { x0 = Math.min(x0, pts[i].x); x1 = Math.max(x1, pts[i].x); y0 = Math.min(y0, pts[i].y); y1 = Math.max(y1, pts[i].y); }
    e = Math.min(l / (x1 - x0), h / (y1 - y0));
    var ox = (l - (x1 - x0) * e) / 2, oy = (h - (y1 - y0) * e) / 2;
    function P(p) { return [((p.x - x0) * e + ox).toFixed(1), ((p.y - y0) * e + oy).toFixed(1)]; }
    d = 'M' + P(pts[0]).join(' ');
    for (i = 1; i < pts.length - 1; i++) {
      mx = (pts[i].x + pts[i + 1].x) / 2; my = (pts[i].y + pts[i + 1].y) / 2;
      d += ' Q' + P(pts[i]).join(' ') + ' ' + P({ x: mx, y: my }).join(' ');
    }
    return d + ' L' + P(pts[pts.length - 1]).join(' ');
  }

  /* Vérification interne : toutes les adresses sont-elles reliées entre elles ? */
  function verifier() {
    var soucis = [], i, j, it;
    for (i = 0; i < LIEUX.length; i++) {
      if (!noeuds[LIEUX[i].n]) { soucis.push('Adresse hors plan : ' + LIEUX[i].id); continue; }
      for (j = 0; j < LIEUX.length; j++) {
        if (i === j) { continue; }
        it = itineraire(LIEUX[i].id, LIEUX[j].id);
        if (!it) { soucis.push('Pas de chemin : ' + LIEUX[i].id + ' → ' + LIEUX[j].id); }
      }
    }
    return { noeuds: Object.keys(noeuds).length, voies: voies.length, soucis: soucis };
  }

  window.Plan = {
    lieux: LIEUX, groupes: GROUPES, lieu: lieu, gps: gps, ajouter: ajouter,
    itineraire: itineraire, approche: approche,
    Carte: Carte, seineSvg: seineSvg, verifier: verifier
  };
})();
