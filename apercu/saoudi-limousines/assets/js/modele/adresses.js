/* Saoudi Limousines · aperçu de l'application
   MODÈLE · La recherche d'adresse.
   Elle interroge le service public de l'adresse (l'autocomplétion de la Géoplateforme de l'IGN, sans clé
   ni compte) : seul le texte tapé lui est envoyé, sans l'adresse de la page. C'est la seule chose qui
   sort de la page. Tant qu'on n'a rien tapé, ou si le service ne répond pas, l'aperçu propose ses lieux
   d'exemple. L'aéroport d'un transfert, lui, se choisit dans une courte liste.
   Ce fichier cherche, traduit et classe ; l'affichage de la liste est dans vue/choix.js. */
(function (SL) {
  'use strict';

  const capitale = SL.outils.capitale, echapper = SL.outils.echapper, sansAccent = SL.outils.sansAccent;
  const Plan = SL.modele.plan;

  const ADRESSES = 'https://data.geopf.fr/geocodage/completion', IDF = '75,77,78,91,92,93,94,95';
  // Les adresses de la dernière réponse, celles déjà choisies pendant la visite, la demande en cours.
  let trouvees = {}, recentes = [], attente = 0, demande = null;

  // Le service attend au moins trois caractères, commençant par une lettre ou un chiffre.
  const normaliser = (texte) => sansAccent(texte).replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/^[^0-9a-z]+/, '').replace(/\s+/g, ' ').trim();

  /* ---------- Sans recherche : les lieux d'exemple et les dernières adresses ---------- */
  // Les lieux d'exemple, groupe par groupe, filtrés par le texte tapé ; « sauf » est l'adresse de l'autre champ.
  function exemples(groupes, filtre, sauf) {
    const f = sansAccent(filtre || '').trim();
    return groupes.map((g) => ({
      titre: Plan.groupes[g],
      lieux: Plan.lieux.filter((l) => l.g === g && l.id !== sauf && (!f || sansAccent(l.nom + ' ' + l.sous).indexOf(f) !== -1))
    })).filter((g) => g.lieux.length);
  }
  const dernieres = (sauf) => recentes.filter((id) => id !== sauf).map((id) => Plan.lieu(id)).filter(Boolean);

  /* ---------- Une réponse du service devient une adresse de l'aperçu ---------- */
  // Tout ce qui vient du service est échappé.
  const arrondissement = (cp) => { const n = cp === '75116' ? 16 : +cp.slice(3); return /^75(0\d\d|116)$/.test(cp) && n >= 1 && n <= 20 ? n : 0; };
  function versLieu(x) {
    const cp = String(x.zipcode || ''), lieuDit = x.country === 'PositionOfInterest', n = arrondissement(cp);
    const genre = lieuDit ? String(x.kind || '') : '';
    const nom = String((lieuDit ? (x.names && x.names[0]) || x.street : '') || String(x.fulltext || x.street || '').replace(/,\s*\d{5}\s[^,]*$/, ''));
    const commune = n ? 'Paris' : String(x.city || '').replace(/\s+\d+er?\s+Arrondissement$/i, '');
    // Une ville entière : le service la donne sous plusieurs formes, on n'en garde qu'une.
    const estVille = /administratif|municipality/i.test(genre || x.kind || '') || (!!commune && sansAccent(nom) === sansAccent(commune));
    const villeNue = commune || (estVille ? nom : '');
    const ville = estVille ? echapper(cp) : n ? 'Paris ' + n + '<sup>' + (n === 1 ? 'er' : 'e') + '</sup>' : echapper((cp ? cp + ' ' : '') + villeNue);
    // Ce qui sert peu à un passager : la station de métro ou le parking qui portent le nom de la gare.
    const mineur = /m[ée]tro|tram|parking|^poste|ch[âa]teau d.eau|r[ée]servoir/i.test(genre);
    const accueil = !estVille && !mineur && (/gare|a[ée]ro(port|drome|gare)/i.test(genre) || /^(gare|a[ée]roport|a[ée]rogare|terminal)\b/i.test(nom));
    const type = estVille ? 'Ville' : /gare/i.test(genre) ? 'Gare' : /a[ée]ro(port|drome|gare)/i.test(genre) ? 'Aéroport' : genre ? capitale(genre) : '';
    return {
      id: 'a' + (+x.y).toFixed(5) + '_' + (+x.x).toFixed(5), nom: echapper(nom), sous: (type ? echapper(type) + (ville ? ' · ' : '') : '') + ville,
      ville: villeNue, lat: +x.y, lon: +x.x, accueil: accueil,
      cle: estVille ? 'ville|' + sansAccent(nom) + '|' + cp : '',
      mots: sansAccent(nom + ' ' + villeNue + ' ' + cp).split(/[^0-9a-z]+/), plat: sansAccent(nom).replace(/[^0-9a-z]+/g, ' ').trim(),
      // Paris d'abord, puis la petite couronne, la grande, le reste de la France.
      zone: /^75/.test(cp) ? 0 : /^9[234]/.test(cp) ? 1 : /^(77|78|91|95)/.test(cp) ? 2 : 3,
      // Une gare ou un aéroport passent devant ; ce qui sert peu à un passager passe derrière.
      poids: accueil ? 0 : mineur ? 2 : 1
    };
  }

  /* ---------- Les hôtels ---------- */
  const MOTS_VIDES = { de: 1, du: 1, des: 1, la: 1, le: 1, les: 1, et: 1, en: 1, sur: 1, sous: 1, aux: 1, au: 1 };
  // Quelques grands hôtels parisiens, que le service public de l'adresse ne connaît pas par leur nom.
  // De simples destinations, à leur adresse publique (vérifiée le 09/12/2026) : ni partenaires, ni
  // recommandations. La liste est un exemple, à revoir avec M. Amghar.
  const HOTELS = [
    ['Ritz Paris', '15 place Vendôme', 1, 48.86796, 2.32889],
    ['Hôtel Plaza Athénée', '25 avenue Montaigne', 8, 48.86623, 2.30436],
    ['Four Seasons George V', '31 avenue George-V', 8, 48.86879, 2.30083],
    ['Le Meurice', '228 rue de Rivoli', 1, 48.86519, 2.32810],
    ['Hôtel de Crillon', '10 place de la Concorde', 8, 48.86729, 2.32114],
    ['Le Bristol Paris', '112 rue du Faubourg-Saint-Honoré', 8, 48.87168, 2.31477],
    ['Shangri-La Paris', '10 avenue d’Iéna', 16, 48.86378, 2.29322],
    ['The Peninsula Paris', '19 avenue Kléber', 16, 48.87102, 2.29332],
    ['Hôtel Lutetia', '45 boulevard Raspail', 6, 48.85117, 2.32716],
    ['Mandarin Oriental Paris', '251 rue Saint-Honoré', 1, 48.86708, 2.32714],
    ['Le Royal Monceau', '37 avenue Hoche', 8, 48.87577, 2.30029]
  ].map((h, i) => ({
    id: 'h' + i, nom: h[0], sous: 'Hôtel · ' + h[1] + ', Paris ' + h[2] + '<sup>' + (h[2] === 1 ? 'er' : 'e') + '</sup>',
    ville: 'Paris', lat: h[3], lon: h[4], accueil: false, mots: sansAccent(h[0]).split(/[^0-9a-z]+/).filter(Boolean)
  }));
  const MOTS_HOTEL = { hotel: 1, hotels: 1, palace: 1, palaces: 1, paris: 1, the: 1 };
  // « hôtel » seul donne toute la liste ; sinon chaque mot tapé (quatre lettres au moins) doit
  // commencer un mot du nom : « ritz », « plaza », « george », « royal monceau ».
  function hotelsPour(q, sauf) {
    const tous = q.split(/[^0-9a-z]+/).filter(Boolean);
    const mots = tous.filter((m) => !MOTS_VIDES[m] && !MOTS_HOTEL[m]);
    if (!mots.length && !tous.some((m) => /^(hotel|palace)s?$/.test(m))) { return []; }
    return HOTELS.filter((h) => h.id !== sauf && mots.every((m) => m.length > 3 && h.mots.some((w) => !MOTS_HOTEL[w] && w.indexOf(m) === 0)));
  }

  /* ---------- Le classement ---------- */
  // Les adresses proposées à l'instant : on les retient pour raccorder au plan celle qui sera choisie.
  function retenir(lieux) { trouvees = {}; lieux.forEach((l) => { trouvees[l.id] = l; }); }
  // Le service ne classe ni par proximité ni par usage : on le fait ici. D'abord les adresses qui
  // contiennent tous les mots tapés, celles dont le nom commence par le texte tapé, puis les plus
  // proches de Paris, puis les gares et les aéroports. Sept lignes au plus, hôtels compris.
  function classer(q, resultats, sauf) {
    const vus = {}, hotels = hotelsPour(q, sauf);
    const mots = q.split(/[^0-9a-z]+/).filter((m) => m && !MOTS_VIDES[m] && (m.length > 1 || /\d/.test(m)));
    const manque = (l) => mots.filter((m) => !l.mots.some((w) => w.indexOf(m) === 0)).length;
    // « de », « du », « la » ne comptent pas : « avenue du Mont… » commence bien par « avenue mont ».
    const sansVides = (s) => s.split(' ').filter((m) => !MOTS_VIDES[m]).join(' ');
    const plat = sansVides(q.replace(/[^0-9a-z]+/g, ' ').trim()), ailleurs = (l) => (sansVides(l.plat).indexOf(plat) === 0 ? 0 : 1);
    const neuf = (l) => { const t = l.cle || l.nom + '|' + l.sous; if (vus[l.id] || vus[t]) { return false; } vus[l.id] = vus[t] = true; return true; };
    const lieux = resultats.filter((x) => x && isFinite(+x.x) && isFinite(+x.y) && (x.fulltext || x.street)).map(versLieu)
      .filter((l) => l.nom && l.id !== sauf && neuf(l))
      .map((l, i) => ({ l: l, i: i, m: manque(l), d: ailleurs(l) }))
      .sort((a, b) => (a.m - b.m) || (a.d - b.d) || (a.l.zone - b.l.zone) || (a.l.poids - b.l.poids) || (a.i - b.i))
      .slice(0, Math.max(0, 7 - hotels.length)).map((x) => x.l);
    // Les hôtels reconnus par leur nom passent devant les adresses.
    const tous = hotels.concat(lieux);
    retenir(tous);
    return { lieux: tous, avecHotels: hotels.length > 0 };
  }

  /* ---------- L'appel au service ---------- */
  function arreter() {
    clearTimeout(attente);
    if (demande) { const d = demande; demande = null; d.abort(); }
  }
  // Trois demandes ensemble : Paris (le service ne sait pas le privilégier, on ajoute « paris » au
  // texte), l'Île-de-France, puis la France entière pour un aéroport de province ou une ville de
  // bord de mer. Si l'une échoue, les autres suffisent.
  // « suite » reçoit les réponses réunies, ou « null » quand le service est en panne.
  function interroger(q, suite) {
    const ctl = new AbortController(), delai = setTimeout(() => ctl.abort(), 6000);
    const demander = (texte, territoire) => fetch(
      ADRESSES + '?text=' + encodeURIComponent(texte) + '&terr=' + territoire + '&type=StreetAddress,PositionOfInterest&maximumResponses=10',
      { signal: ctl.signal, referrerPolicy: 'no-referrer', credentials: 'omit' })
      .then((rep) => { if (!rep.ok) { throw new Error('HTTP ' + rep.status); } return rep.json(); })
      .then((d) => (d && d.results) || [], () => null);
    demande = ctl;
    Promise.all([/\bparis\b/.test(q) ? [] : demander(q + ' paris', IDF), demander(q, IDF), demander(q, 'METROPOLE')]).then((r) => {
      clearTimeout(delai);
      // Une demande remplacée par la suivante se tait ; une vraie panne rend la main aux lieux d'exemple.
      if (demande !== ctl) { return; }
      demande = null;
      suite(!r[1] && !r[2] ? null : (r[0] || []).concat(r[1] || [], r[2] || []));
    });
  }
  // On attend un court instant que la frappe s'arrête avant d'interroger le service.
  function chercher(q, suite) { attente = setTimeout(() => interroger(q, suite), 300); }

  /* ---------- Le choix ---------- */
  // Une adresse trouvée par la recherche se raccorde au plan au moment où on la choisit.
  function choisir(id) {
    if (trouvees[id]) { Plan.ajouter(trouvees[id]); }
    const l = Plan.lieu(id); if (!l) { return null; }
    if (l.reel) { recentes = [id].concat(recentes.filter((x) => x !== id)).slice(0, 3); }
    return l;
  }
  function oublier() { recentes = []; }

  SL.modele.adresses = {
    normaliser: normaliser, exemples: exemples, dernieres: dernieres, hotelsPour: hotelsPour,
    retenir: retenir, classer: classer, arreter: arreter, chercher: chercher, choisir: choisir, oublier: oublier
  };
})(window.SL);
