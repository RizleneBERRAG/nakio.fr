/* Saoudi Limousines · aperçu de l'application
   MODÈLE · Les données du plan : Paris relevé à la main (les points nommés, les voies, la Seine,
   les jardins, les noms écrits sur le plan) et les adresses d'exemple proposées dans l'aperçu.
   Rien ne se calcule ici : le calcul est dans modele/plan.js, le dessin dans vue/carte.js. */
(function (SL) {
  'use strict';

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

  SL.modele.planDonnees = {
    PTS: PTS, VOIES: VOIES, SEINE: SEINE, MARNE: MARNE, ILES: ILES, JARDINS: JARDINS, PISTES: PISTES,
    NOMS: NOMS, LIEUX: LIEUX, GROUPES: GROUPES
  };
})(window.SL);
