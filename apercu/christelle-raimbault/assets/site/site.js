/* Libre de nature · le site « L'arbre »
   Les feuilles de son logo (ses pixels, découpés une à une par outils/images.py) sont vivantes.
   Chaque page est une scène qui reste en place : le défilement choisit l'écran, et à chaque écran
   les quarante-deux feuilles se rassemblent en une figure (data-figure sur l'écran). Le doigt ou la souris les bouscule.
   Au téléphone, le menu est une figure comme les autres : une branche, un rameau par page. */
(function () {
    "use strict";
    var doc = document, racine = doc.documentElement;
    function liste(sel, dans) { return Array.prototype.slice.call((dans || doc).querySelectorAll(sel)); }

    var D = window.LOGO, F = D.f, BX = D.boite, LW = BX[2] - BX[0], LH = BX[3] - BX[1];
    var tour = doc.querySelector("[data-tour]"), scene = tour.querySelector(".scene"), cadre = scene.querySelector(".cadre");
    var crans = liste(".cran", tour), txts = liste(".txt", cadre), reperes = liste("[data-aller]");
    var tete = doc.querySelector(".tete"), sommaire = doc.getElementById("sommaire"), bouton = doc.querySelector(".menu-btn");
    var toile = scene.querySelector("canvas.feuilles"), ctx = toile.getContext("2d");
    var DERNIERE = txts.length - 1;
    var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var large = window.matchMedia("(min-width: 760px) and (min-aspect-ratio: 1/1)");
    var planche = new Image(), pret = false;
    planche.onload = function () { pret = true; };
    planche.src = "assets/site/logo-planche.webp";      // la même planche, sans perte, deux fois plus légère que le PNG

    /* ================================================================== les feuilles */
    var N = D.feuilles.length, LMAX = 0;
    D.feuilles.forEach(function (f) { LMAX = Math.max(LMAX, f.l); });
    function hasard(k, n) { var v = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }

    /* le centre de la ramure, pour ranger les feuilles dans l'ordre où elles tournent autour */
    var mx = 0, my = 0;
    D.feuilles.forEach(function (f) { mx += f.cx / N; my += f.cy / N; });
    var enRond = D.feuilles.map(function (f, k) { return k; }).sort(function (a, b) {
        return Math.atan2(D.feuilles[a].cy - my, D.feuilles[a].cx - mx) - Math.atan2(D.feuilles[b].cy - my, D.feuilles[b].cx - mx);
    });
    var rang = []; enRond.forEach(function (k, i) { rang[k] = i; });
    var parTaille = D.feuilles.map(function (f, k) { return k; }).sort(function (a, b) { return D.feuilles[b].l - D.feuilles[a].l; });
    var rangTaille = []; parTaille.forEach(function (k, i) { rangTaille[k] = i; });

    /* l'arbre sans son nom : la ramure et le tronc */
    var seul = (function () {
        var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, b = D.blocs.tronc;
        D.feuilles.forEach(function (f) {
            x0 = Math.min(x0, f.cx - f.dx); y0 = Math.min(y0, f.cy - f.dy);
            x1 = Math.max(x1, f.cx - f.dx + f.w / F); y1 = Math.max(y1, f.cy - f.dy + f.h / F);
        });
        x0 = Math.min(x0, b.ox); x1 = Math.max(x1, b.ox + b.w); y1 = Math.max(y1, b.oy + b.h);
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }());

    var L = D.feuilles.map(function (f, k) {
        return { f: f, k: k, x: 0, y: 0, r: 0, s: .3, vx: 0, vy: 0, vr: 0, ph: hasard(k, 1) * 6.283, raide: .75 + hasard(k, 2) * .5, et: 0, quand: 0, gel: 0, dep: 0, retour: 0, pli: 1 };
    });
    var E = [], EM = null;                 // une fiche par écran (où va chaque feuille), et celle du menu
    var W = 0, H = 0, ratio = 1, etape = -1, menu = false, depuis = 0;
    var doigt = { x: -999, y: -999, actif: false, fin: 0 };
    var X = { tronc: { a: 0, g: null }, nom: { a: 0, g: null }, fils: { a: 0, g: null }, traits: { a: 0, g: null } };   // ce qui se dessine sous les feuilles

    /* le formulaire : combien de parts sont remplies (public, nom, message), quand chaque feuille rejoint la couronne, l'envoi */
    var QUOTA = [10, 20, 31, 42], tressee = 0, arrive = [], fete = -1e9;
    var saisie = false, parDoigt = false, tactile = window.matchMedia("(pointer: coarse)").matches;

    function boite(el) {
        var b = el.getBoundingClientRect(), s = scene.getBoundingClientRect();
        return { x: b.left - s.left, y: b.top - s.top, w: b.width, h: b.height };
    }
    function tourner(d) { while (d > Math.PI) { d -= 2 * Math.PI; } while (d < -Math.PI) { d += 2 * Math.PI; } return d; }
    function borne(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function lisse(u) { u = borne(u, 0, 1); return u * u * (3 - 2 * u); }
    /* la taille d'une feuille : la plus longue mesure « base » pixels ; p = 0 garde les proportions du logo, p = 1 les met toutes à la même longueur */
    function ech(f, base, p) { return base / LMAX * Math.pow(LMAX / f.l, p == null ? .4 : p); }
    /* du centre vers les côtés : 0, +1, -1, +2, -2… (les grandes feuilles au milieu du rameau) */
    function eventail(j) { return (j % 2 ? 1 : -1) * Math.ceil(j / 2); }
    /* la fenêtre ronde d'une photo : sa taille et sa place dans la zone */
    function fenetre(e, d, x, y) {
        var r = e.txt.querySelector(".ronde");
        if (!r) { return; }
        r.style.setProperty("--d", Math.round(d) + "px");
        r.style.setProperty("--x", Math.round(x - e.z.x) + "px");
        r.style.setProperty("--y", Math.round(y - e.z.y) + "px");
    }

    /* ================================================================== les figures
       Chacune reçoit la fiche de l'écran : e.txt (l'écran), e.z (la zone libre, mesurée dans la page).
       Elle remplit e.C[feuille] = {x, y, r, s}, ou e.cible(feuille, t) quand la figure bouge. */
    var FIG = {};

    /* son logo, tel qu'elle l'a dessiné (ou l'arbre seul, sans son nom) */
    function poseLogo(z, nom) {      // le logo au milieu d'une zone, aussi grand qu'elle le permet
        var b = nom ? { x: BX[0], y: BX[1], w: LW, h: LH } : seul;
        var s = Math.min(z.w / b.w, z.h / b.h, nom ? 1.05 : 1.2);
        return { s: s, ox: z.x + (z.w - b.w * s) / 2 - b.x * s, oy: z.y + (z.h - b.h * s) / 2 - b.y * s };
    }
    FIG.arbre = function (e) {
        var z = e.z, nom = e.txt.getAttribute("data-arbre") !== "seul";
        var pose = poseLogo(z, nom), s = pose.s;
        e.logo = { pose: pose, nom: nom };
        e.C = L.map(function (l) { return { x: pose.ox + l.f.cx * s, y: pose.oy + l.f.cy * s, r: 0, s: s }; });
    };

    /* six bouquets, un par public */
    FIG.bouquets = function (e) {
        var cases = liste(".publics i", e.txt).map(boite);
        var groupes = cases.map(function () { return []; });
        parTaille.forEach(function (k, i) { groupes[i % cases.length].push(k); });
        groupes.forEach(function (g, gi) {
            var c = cases[gi], m = Math.min(c.w, c.h), n = g.length;
            g.forEach(function (k, j) {
                var f = L[k].f, sb = Math.min(m * .47, 170) / LMAX * Math.pow(LMAX / f.l, .5);
                var a = -Math.PI / 2 + ((j * 3) % n) * (2 * Math.PI / n) + gi * .5;
                var d = f.l * sb * .5 + m * .03;
                e.C[k] = { x: c.x + c.w / 2 + Math.cos(a) * d, y: c.y + c.h / 2 + Math.sin(a) * d, r: a - f.a, s: sb };
            });
        });
    };

    /* une couronne autour de sa photo */
    FIG.couronne = function (e) {
        var z = e.z, cote = Math.min(z.w, z.h, 640), rp = cote * .262;
        var cx = z.x + z.w / 2, cy = z.y + z.h / 2;
        fenetre(e, rp * 2, cx, cy);
        L.forEach(function (l) {
            var sr = rp * .7 / LMAX * Math.pow(LMAX / l.f.l, .45);
            var a = rang[l.k] / N * 2 * Math.PI - Math.PI / 2;
            var d = rp * (1.09 + .15 * (rang[l.k] % 3)) + l.f.l * sr * .2;
            var sens = a + 1.02 + (hasard(l.k, 3) - .5) * .5;
            e.C[l.k] = { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, r: sens - l.f.a, s: sr };
        });
    };

    /* le vent : les feuilles traversent l'écran sans jamais passer sur le texte */
    FIG.vent = function (e) {
        var b = boite(e.txt.querySelector(".bloc")), y0 = b.y, y1 = b.y + b.h;
        e.souffle = 0;
        /* un texte haut (la liste des dates d'un mois, téléphone couché) : plus de place dessus ni dessous ;
           les feuilles tombent alors à côté du texte, du côté le plus large */
        var sv0 = Math.min(Math.min(W, H) * .2, 118) / LMAX, gM = LMAX * sv0 * .5 + 30;
        var libre = Math.max(0, y0 - gM - (58 + gM * .4)) + Math.max(0, H - gM * .5 - (y1 + gM));
        var gauche = b.x - 8, droite = W - (b.x + b.w) - 44;    // 44 : le rail des écrans
        var cote = libre < 80 && Math.max(gauche, droite) > Math.max(LMAX * sv0 + 24, W * .3) ? (gauche > droite ? [8, b.x - 8] : [b.x + b.w + 8, W - 44]) : null;
        e.cible = function (l, t) {
            var k = l.k, sv = sv0 * Math.pow(LMAX / l.f.l, .3);
            if (cote) {
                var gx = l.f.l * sv * .5 + 6, x0 = cote[0] + gx, x1 = Math.max(x0, cote[1] - gx), bal = Math.min(12, (x1 - x0) / 2);
                var vy = 14 + hasard(k, 6) * 20, m2 = 90, Hm = H + 2 * m2;
                var yy = ((hasard(k, 7) * Hm + vy * t) % Hm) - m2;
                return { x: x0 + bal + hasard(k, 5) * (x1 - x0 - 2 * bal) + Math.sin(t * .7 + l.ph) * bal, y: yy,
                         r: l.ph + t * (.18 + hasard(k, 8) * .32) * (hasard(k, 9) > .5 ? 1 : -1), s: sv };
            }
            var g = l.f.l * sv * .5 + 30;                       // de quoi ne jamais frôler le texte
            var h0 = 58 + g * .4, h1 = y0 - g, b0 = y1 + g, b1 = H - g * .5;
            var haut = Math.max(0, h1 - h0), bas = Math.max(0, b1 - b0);
            if (haut + bas < 20) { haut = 20; h1 = h0 + 20; }
            var p = hasard(k, 5) * (haut + bas), y = p < haut ? h0 + p : b0 + (p - haut);
            var v = 16 + hasard(k, 6) * 26, marge = 90;
            var x = ((hasard(k, 7) * (W + 2 * marge) + v * t) % (W + 2 * marge)) - marge;
            return { x: x, y: y + Math.sin(t * .6 + l.ph) * 9 + (x / W - .5) * 18, r: l.ph + t * (.18 + hasard(k, 8) * .32) * (hasard(k, 9) > .5 ? 1 : -1), s: sv };
        };
    };

    /* une guirlande : deux ficelles tendues, les feuilles pendues dessous */
    FIG.guirlande = function (e) {
        var z = e.z, sg0 = Math.min(z.h * .25, 90) / LMAX;
        e.souffle = .085;
        e.fils = [
            { x0: -20, y0: z.y + z.h * .08, x1: W + 20, y1: z.y + z.h * .0, creux: z.h * .27 },
            { x0: -20, y0: z.y + z.h * .34, x1: W + 20, y1: z.y + z.h * .46, creux: z.h * .22 }
        ];
        var n0 = Math.ceil(N / 2);
        enRond.forEach(function (k, i) {
            var fil = e.fils[i < n0 ? 0 : 1], nb = i < n0 ? n0 : N - n0, j = i < n0 ? i : i - n0;
            var u = (j + .5) / nb;
            var px = fil.x0 + (fil.x1 - fil.x0) * u, py = fil.y0 + (fil.y1 - fil.y0) * u + fil.creux * 4 * u * (1 - u);
            var f = L[k].f, sg = sg0 * Math.pow(LMAX / f.l, .3);
            var sens = Math.PI / 2 + (hasard(k, 4) - .5) * .7, d = f.l * sg * .5 + 2;
            e.C[k] = { x: px + Math.cos(sens) * d, y: py + Math.sin(sens) * d, r: sens - f.a, s: sg };
        });
    };

    /* le lien : deux anneaux passés l'un dans l'autre, qui tournent très doucement */
    FIG.lien = function (e) {
        var z = e.z, R = Math.min(z.w * .29, z.h * .4, 200), ecart = R * .64;
        var cx = z.x + z.w / 2, cy = z.y + z.h / 2, n = N / 2;
        e.cible = function (l, t) {
            var g = rang[l.k] % 2, j = (rang[l.k] - g) / 2, c = cx + (g ? ecart : -ecart);
            var a = j / n * 2 * Math.PI + (g ? -1 : 1) * t * .06 + g * .15;
            return { x: c + Math.cos(a) * R, y: cy + Math.sin(a) * R, r: a + 1.95 - l.f.a, s: ech(l.f, R * .64, .5) };
        };
    };

    /* explorer : un sentier qui serpente et s'éloigne, les feuilles comme des pas */
    FIG.sentier = function (e) {
        var z = e.z, m = Math.min(z.w, z.h);
        function chemin(v) { return { x: z.x + z.w * (.5 + (.34 - .2 * v) * Math.sin(v * 7.2 + .5)), y: z.y + z.h * (.94 - .86 * v) }; }
        parTaille.forEach(function (k, i) {       // les grandes en bas, tout près ; les petites au loin
            var f = L[k].f, v = Math.pow(i / (N - 1), .86);
            var p = chemin(v), q = chemin(v + .01), sens = Math.atan2(q.y - p.y, q.x - p.x), cote = i % 2 ? 1 : -1;
            var s = ech(f, borne(m * .2, 40, 104), .25) * (1 - .5 * v), pas = f.l * s * .4, d = f.l * s * .5 + 8;
            e.C[k] = { x: borne(p.x + Math.cos(sens + Math.PI / 2) * pas * cote, d, W - d),          // aucune coupée par le bord
                       y: borne(p.y + Math.sin(sens + Math.PI / 2) * pas * cote, d, H - d), r: sens + cote * .5 - f.a, s: s };
        });
    };

    /* s'amuser : trois moulins à vent, qui tournent */
    FIG.moulins = function (e) {
        var z = e.z, m = Math.min(z.w, z.h), couche = z.w > z.h * 1.25;
        var M = couche ? [[.2, .54, 1, 1], [.52, .38, .76, -1], [.82, .58, .9, 1]] : [[.31, .27, 1, 1], [.71, .55, .8, -1], [.31, .82, .86, 1]];
        var R0 = couche ? Math.min(m * .36, 160) : Math.min(z.w * .31, z.h * .27, 160), info = [];
        M.forEach(function (mo) { var R = R0 * mo[2]; mo[4] = z.x + borne(z.w * mo[0], R + 6, z.w - R - 6); mo[5] = z.y + borne(z.h * mo[1], R + 4, z.h - R - 4); });      // chaque moulin reste dans sa zone
        parTaille.forEach(function (k, i) { info[k] = { g: i % 3, j: Math.floor(i / 3), n: Math.ceil((N - i % 3) / 3) }; });
        e.cible = function (l, t) {
            var q = info[l.k], mo = M[q.g], R = R0 * mo[2];
            var a = q.j / q.n * 2 * Math.PI + mo[3] * t * (.42 + .1 * q.g) + q.g;
            var s = ech(l.f, R * .92, .7), d = l.f.l * s * .5 + R * .07;
            return { x: mo[4] + Math.cos(a) * d, y: mo[5] + Math.sin(a) * d, r: a + .75 - l.f.a, s: s };
        };
    };

    /* découvrir : une spirale, des plus petites aux plus grandes */
    FIG.spirale = function (e) {
        var z = e.z, R = Math.min(z.w, z.h) * .44, cx = z.x + z.w / 2, cy = z.y + z.h / 2;
        e.cible = function (l, t) {
            var i = N - 1 - rangTaille[l.k], u = Math.sqrt((i + 1.2) / (N + .2));
            var a = u * 15.4 + t * .07;
            return { x: cx + Math.cos(a) * R * u, y: cy + Math.sin(a) * R * u, r: a + 1.9 - l.f.a, s: ech(l.f, R * .42, .4) * (.66 + .34 * u) };
        };
    };

    /* s'émerveiller : un éclat, trois cercles de feuilles qui rayonnent et respirent */
    FIG.eclat = function (e) {
        var z = e.z, R = Math.min(z.w, z.h) * .5, cx = z.x + z.w / 2, cy = z.y + z.h / 2;
        var parts = [8, 14, 20], debut = [0, 8, 22], pied = [.13, .36, .66], long = [.2, .27, .31];
        e.cible = function (l, t) {
            var i = N - 1 - rangTaille[l.k], c = i < 8 ? 0 : i < 22 ? 1 : 2;
            var a = (i - debut[c]) / parts[c] * 2 * Math.PI + c * .42 - Math.PI / 2;
            var s = R * long[c] / l.f.l;
            var d = R * pied[c] * (1 + .05 * Math.sin(t * .9 - c * 1.1)) + R * long[c] * .5;
            return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, r: a - l.f.a, s: s };
        };
    };

    /* une branche : la tige passe par chaque nœud ([data-noeud], dans la page), un rameau de feuilles par nœud.
       Sert aux publics et au menu (la page où l'on est porte le plus gros rameau). */
    FIG.branche = function (e) {
        var P = liste("[data-noeud]", e.txt).map(function (el) {
            var b = boite(el), s = el.parentNode.querySelector("span"), q = s ? boite(s) : null;
            var c = { x: b.x + b.w / 2, y: b.y + b.h / 2, m: Math.min(b.w, b.h), fort: !!el.closest("[aria-current]"), g: [] };
            c.fuite = q ? Math.atan2(c.y - (q.y + q.h / 2), c.x - (q.x + q.w / 2)) : Math.PI;      // à l'opposé du mot
            return c;
        });
        if (!P.length) { return FIG.vent(e); }
        var suiteN = [];
        P.forEach(function (c, i) { suiteN.push(i); if (c.fort) { suiteN.push(i); } });
        parTaille.forEach(function (k, i) { P[suiteN[i % suiteN.length]].g.push(k); });
        P.forEach(function (c) {
            var n = c.g.length, ouvert = c.fort ? 3.3 : 2.7, milieu = c.fuite + (Math.sin(c.fuite) > .3 ? -.5 : .5);     // le rameau monte un peu
            c.g.forEach(function (k, j) {
                var f = L[k].f, a = milieu + eventail(j) * ouvert / Math.max(1, n - 1);
                var s = ech(f, c.m * (c.fort ? 1.3 : 1.12), .55), d = f.l * s * .5 + c.m * .05;
                e.C[k] = { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, r: a - f.a, s: s };
            });
        });
        /* la tige : elle sort du bas de l'écran, passe par les nœuds et finit en pointe après le premier */
        var pts = P.map(function (c) { return [c.x, c.y]; }), n = pts.length;
        if (n > 1) {
            var a0 = pts[0], a1 = pts[1], z0 = pts[n - 1], z1 = pts[n - 2];
            pts.unshift([a0[0] + (a0[0] - a1[0]) * .45, a0[1] + (a0[1] - a1[1]) * .45]);
            if (e.txt.querySelector("[data-racine]")) { pts.push([z0[0] + (z0[0] - z1[0]) * .6, z0[1] + (z0[1] - z1[1]) * .6], [z0[0] + (z0[0] - z1[0]) * 1.4, H + 40]); }
            else { pts.push([z0[0] + (z0[0] - z1[0]) * .5, z0[1] + (z0[1] - z1[1]) * .5]); }
        }
        e.traits = [{ pts: pts, lisse: true }];
    };

    /* tresser : trois brins qui passent l'un sur l'autre */
    FIG.tresse = function (e) {
        var z = e.z, enLong = z.w >= z.h, haut = Math.max(z.y, large.matches ? 116 : 0), bas = z.y + z.h - (large.matches ? 30 : 0);
        var axe = enLong ? (large.matches ? z.w - 36 : z.w + 60) : bas - haut - 30, court = enLong ? z.h : z.w, milieu = enLong ? z.y + z.h / 2 : (haut + bas) / 2;
        var A = Math.min(court * .3, 150), tours = borne(axe / (A * 3.1), 1.6, 3.2), par = N / 3;
        e.cible = function (l, t) {
            var brin = rang[l.k] % 3, j = (rang[l.k] - brin) / 3, u = (j + .5) / par;
            var ph = u * tours * 2 * Math.PI + brin * 2.0944 + t * .3;
            var le = (u - .5) * axe, tr = A * Math.sin(ph), pente = Math.atan2(A * Math.cos(ph) * tours * 2 * Math.PI / axe, 1);
            var s = ech(l.f, Math.min(A * .78, 84), .6);
            return enLong
                ? { x: z.x + z.w / 2 + le, y: milieu + tr, r: pente - l.f.a, s: s }
                : { x: z.x + z.w / 2 + tr, y: milieu + le, r: Math.PI / 2 - pente - l.f.a, s: s };
        };
    };

    /* glaner : les feuilles ramassées, posées tout autour de sa photo */
    FIG.glane = function (e) {
        var v = boite(e.txt.querySelector(".vitre")), per = 2 * (v.w + v.h), base = borne(Math.min(v.w, v.h) * .2, 38, 78);
        parTaille.forEach(function (k, i) {
            var f = L[k].f, p = ((i * .618034 + .11) % 1) * per, x, y, n;
            if (p < v.w) { x = v.x + p; y = v.y; n = -Math.PI / 2; }
            else if (p < v.w + v.h) { x = v.x + v.w; y = v.y + p - v.w; n = 0; }
            else if (p < 2 * v.w + v.h) { x = v.x + v.w - (p - v.w - v.h); y = v.y + v.h; n = Math.PI / 2; }
            else { x = v.x; y = v.y + v.h - (p - 2 * v.w - v.h); n = Math.PI; }
            var s = ech(f, base, .3), dehors = (hasard(k, 31) - .28) * f.l * s * .5;
            var sens = n + (hasard(k, 32) - .5) * 2.4;
            e.C[k] = { x: x + Math.cos(n) * dehors, y: y + Math.sin(n) * dehors, r: sens - f.a, s: s };
        });
    };

    /* une étoile à cinq branches autour de la photo de la sienne */
    FIG.etoile = function (e) {
        var z = e.z, cx = z.x + z.w / 2, cy = z.y + z.h / 2 + Math.min(z.w, z.h) * .03;
        var R = Math.min(z.w * .5, z.h * .52, 330) * .93, r = R * .56, S = [];
        for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r : R; S.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]); }
        var cote = Math.sqrt(Math.pow(S[1][0] - S[0][0], 2) + Math.pow(S[1][1] - S[0][1], 2));
        fenetre(e, r * 1.52, cx, cy);
        enRond.forEach(function (k, i) {
            var f = L[k].f, u = (i + .5) / N * 10, c = Math.floor(u) % 10, v = u - Math.floor(u);
            var p = S[c], q = S[(c + 1) % 10];
            e.C[k] = { x: p[0] + (q[0] - p[0]) * v, y: p[1] + (q[1] - p[1]) * v, r: Math.atan2(q[1] - p[1], q[0] - p[0]) - f.a, s: ech(f, cote * .5, .75) };
        });
    };

    /* sa boule de brins, et à côté la même en feuilles, qui tourne doucement */
    FIG.boule = function (e) {
        var z = e.z, couche = z.w > z.h * 1.05 || z.w > 620, d, p, q;
        if (couche) { d = Math.min(z.h * .8, z.w * .42, 300); p = [z.x + z.w * .26, z.y + z.h / 2]; q = [z.x + z.w * .75, z.y + z.h / 2]; }
        else { d = Math.min(z.w * .62, z.h * .4, 300); p = [z.x + z.w * .5, z.y + z.h * .26]; q = [z.x + z.w * .5, z.y + z.h * .75]; }
        fenetre(e, d, p[0], p[1]);
        var Rb = d * .5;
        e.cible = function (l, t) {
            var i = rang[l.k], a = i * 2.39996 + t * .12, s = ech(l.f, Rb * .5, .8);
            var dist = Rb * .82 * Math.sqrt((i + .5) / N);
            return { x: q[0] + Math.cos(a) * dist, y: q[1] + Math.sin(a) * dist, r: a - l.f.a, s: s };
        };
    };

    /* fille d'agriculteurs : un champ, des rangs de jeunes pousses qui filent vers l'horizon */
    FIG.sillons = function (e) {
        var z = e.z, rangs = z.w > z.h * 1.3 ? 6 : 5, par = Math.ceil(N / rangs);
        var y0 = z.y + z.h * .2, y1 = z.y + z.h * .98, cx = z.x + z.w / 2, grand = borne(Math.min(z.w * .22, z.h * .26), 44, 120);
        function sillon(r, p) { return { x: cx + (r - (rangs - 1) / 2) / rangs * z.w * 1.04 * (.4 + .6 * p), y: y0 + (y1 - y0) * p }; }
        parTaille.forEach(function (k, i) {       // les grandes devant
            var f = L[k].f, r = i % rangs, j = Math.floor(i / rangs), p = Math.pow(1 - j / par, 1.55);
            var pt = sillon(r, p), s = ech(f, grand, .3) * (.34 + .66 * p);
            var sens = -Math.PI / 2 + (r - (rangs - 1) / 2) * .07 + (hasard(k, 33) - .5) * .5;
            e.C[k] = { x: pt.x, y: pt.y - f.l * s * .42, r: sens - f.a, s: s };
        });
        e.traits = [];
        for (var r = 0; r < rangs; r++) { var a = sillon(r, 0), b = sillon(r, 1.04); e.traits.push({ pts: [[a.x, a.y], [b.x, b.y]], fin: true }); }
    };

    /* ancienne soigneuse de reptiles : un lézard vu de dessus, la queue qui ondule */
    FIG.lezard = function (e) {
        var z = e.z, couche = z.w > z.h * 1.25;
        var A = couche ? { x: z.x + z.w * .88, y: z.y + z.h * .3 } : { x: z.x + z.w * (large.matches ? .62 : .73), y: z.y + z.h * (large.matches ? .2 : .16) };      // le museau
        var B = couche ? { x: z.x + z.w * .08, y: z.y + z.h * .74 } : { x: z.x + z.w * .2, y: z.y + z.h * .9 };      // le bout de la queue
        var long = Math.sqrt(Math.pow(B.x - A.x, 2) + Math.pow(B.y - A.y, 2));
        var ax = (B.x - A.x) / long, ay = (B.y - A.y) / long, nx = -ay, ny = ax;
        var amp = Math.min(long * .08, 40), corps = Math.min(long * (large.matches ? .24 : couche || z.w > 460 ? .2 : .18), large.matches ? 164 : 128);
        function dos(u, t) {
            var o = Math.sin(u * 6.2 - t * 1.1) * amp * (.2 + 1.5 * u * u);
            return { x: A.x + ax * long * u + nx * o, y: A.y + ay * long * u + ny * o };
        }
        function vers(u, t) { var p = dos(u - .012, t), q = dos(u + .012, t); return Math.atan2(q.y - p.y, q.x - p.x); }      // vers la queue
        /* les rôles, des plus grandes feuilles aux plus petites : la tête, six pour le corps, huit pour les pattes, douze doigts, quinze pour la queue */
        var role = [], large3 = [.9, 1, .86];
        parTaille.forEach(function (k, i) {
            var c;
            if (i === 0) { role[k] = { t: 0 }; }
            else if (i < 7) { c = i - 1; role[k] = { t: 1, u: .12 + Math.floor(c / 2) * .095, cote: c % 2 ? 1 : -1, p: large3[Math.floor(c / 2)] }; }
            else if (i < 15) { c = i - 7; role[k] = { t: 2, patte: c % 4, m: Math.floor(c / 4) }; }
            else if (i < 27) { c = i - 15; role[k] = { t: 3, patte: c % 4, m: Math.floor(c / 4) - 1 }; }
            else { c = (i - 27) / 14; role[k] = { t: 4, u: .43 + .57 * Math.pow(c, .95), p: .5 - .36 * c }; }
        });
        e.cible = function (l, t) {
            var ro = role[l.k], f = l.f, p, v, len, sens;
            if (ro.t === 0) {
                p = dos(.03, t); v = vers(.05, t); len = corps * .62;
                return { x: p.x - Math.cos(v) * len * .2, y: p.y - Math.sin(v) * len * .2, r: v - f.a, s: len / f.l };
            }
            if (ro.t === 1) {                     // le corps : trois paires de grandes feuilles couchées le long du dos
                p = dos(ro.u, t); v = vers(ro.u, t); len = corps * .7 * ro.p; sens = v + ro.cote * Math.PI / 2;
                return { x: p.x + Math.cos(sens) * corps * .15, y: p.y + Math.sin(sens) * corps * .15, r: v + ro.cote * .16 - f.a, s: len / f.l };
            }
            if (ro.t === 4) { p = dos(ro.u, t); v = vers(ro.u, t); len = corps * ro.p; return { x: p.x, y: p.y, r: v - f.a, s: len / f.l }; }
            /* une patte : deux feuilles à la file, trois doigts en éventail au bout. Devant, elle part vers l'avant ; derrière, vers l'arrière. */
            var devant = ro.patte < 2, cote = ro.patte % 2 ? 1 : -1, u = devant ? .14 : .33;
            p = dos(u, t); v = vers(u, t);
            var dehors = v + cote * Math.PI / 2, o = v + cote * (devant ? 2.15 : 1.0), l1 = corps * .4, l2 = corps * .3;
            var x0 = p.x + Math.cos(dehors) * corps * .26, y0 = p.y + Math.sin(dehors) * corps * .26;
            if (ro.t === 2) { return { x: x0 + Math.cos(o) * l1 * (ro.m + .45), y: y0 + Math.sin(o) * l1 * (ro.m + .45), r: o - f.a, s: l1 * 1.12 / f.l }; }
            var o2 = o + ro.m * .78;
            return { x: x0 + Math.cos(o) * l1 * 1.9 + Math.cos(o2) * l2 * .5, y: y0 + Math.sin(o) * l1 * 1.9 + Math.sin(o2) * l2 * .5, r: o2 - f.a, s: l2 / f.l };
        };
    };

    /* mon âme d'enfant : un tas de feuilles, dans lequel on a envie de passer la main */
    FIG.tas = function (e) {
        var z = e.z, sol = z.y + z.h * .97, demi = Math.min(z.w * .5 - 34, 330), haut = Math.min(z.h * .6, 300), cx = z.x + z.w / 2;
        var base = borne(Math.min(z.w, z.h) * .22, 46, 112);
        e.raide = .42; e.portee = 1.7; e.force = 2.6;
        parTaille.forEach(function (k, i) {
            var f = L[k].f, u = ((i * .618034) % 1) * 2 - 1, v = Math.pow(hasard(k, 42), 1.25);
            var s = ech(f, base, .3);
            e.C[k] = { x: cx + u * demi, y: sol - f.l * s * .3 - haut * (1 - u * u) * v, r: hasard(k, 43) * 6.283, s: s };
        });
    };

    /* le formulaire : une couronne qui se tresse à mesure qu'on écrit. Les feuilles qui attendent leur tour
       sont posées en deux petits tas, de part et d'autre ; l'envoi lui fait faire un tour. */
    FIG.tressage = function (e) {
        var z = e.z, haute = z.h > z.w * .78;      // zone haute : la couronne en haut, les feuilles qui attendent au sol, dessous
        var cote = haute ? Math.min(z.w * .8, z.h * .7, 520) : Math.min(z.w * .52, z.h * .98, 560);
        var rp = cote * .27, dehors = cote * .52, cx = z.x + z.w / 2;
        var cy = haute ? z.y + dehors + (z.h - 2 * dehors) * .28 : z.y + z.h / 2;
        var sol = haute ? z.y + z.h - 3 : Math.min(z.y + z.h - 3, cy + dehors + 6);
        var mot = e.txt.querySelector(".merci");
        if (mot) {
            mot.style.setProperty("--x", Math.round(cx - z.x) + "px"); mot.style.setProperty("--y", Math.round(cy - z.y) + "px");
            mot.style.setProperty("--t", Math.round(borne(rp * .46, 15, 46)) + "px");
        }
        e.cible = function (l, t) {
            var i = rang[l.k], f = l.f, sr = rp * .7 / LMAX * Math.pow(LMAX / f.l, .45);
            if (t >= arrive[i]) {
                var a = i / N * 2 * Math.PI - Math.PI / 2;
                if (t < fete + 2.6) { var u = borne((t - fete) / 2.6, 0, 1); a += u * u * (3 - 2 * u) * 2 * Math.PI; }
                var d = rp * (1.09 + .15 * (i % 3)) + f.l * sr * .2;
                return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, r: a + 1.02 + (hasard(l.k, 3) - .5) * .5 - f.a, s: sr };
            }
            var demi = f.l * sr * .5, p = hasard(l.k, 51), q = Math.pow(hasard(l.k, 52), 1.3), bord = i % 2 ? 1 : -1, x, tas;
            if (haute) {
                tas = borne(sol - cy - dehors, 22, 110);
                x = cx + bord * (z.w / 2 - 8 - demi - p * z.w * .3);
            } else {
                var large_ = Math.max(18, z.w / 2 - dehors - 12 - demi);
                tas = Math.min(z.h * .34, large_ * .9, 150);
                x = cx + bord * (dehors + 10 + p * large_);
            }
            return { x: x, y: sol - demi - tas * q * (1 - Math.abs(p - .5) * 1.5), r: hasard(l.k, 53) * 6.283, s: sr * .92 };
        };
    };
    function tresser(n, vite) {
        var t = performance.now() / 1000, avant = QUOTA[tressee], apres = QUOTA[n];
        for (var i = 0; i < N; i++) {
            if (i >= apres) { arrive[i] = Infinity; }
            else if (!(arrive[i] < Infinity)) { arrive[i] = calme || vite ? 0 : t + Math.max(0, i - avant) * .045; }      // l'une après l'autre
        }
        tressee = n;
    }
    tresser(0, true);

    /* ================================================================== mesurer, dessiner */
    /* une photo à côté de la figure (Qui suis-je ?) : la fenêtre ronde d'un côté de la zone, la figure des feuilles dans le reste */
    function aCote(e) {
        var z = e.z, g = Math.max(14, Math.min(z.w, z.h) * .05), d, x, y;
        if (z.h > z.w * 1.05) {           // zone haute : la photo en haut, la figure dessous
            d = Math.min(z.w * .72, z.h * .54, 360);
            x = z.x + z.w / 2; y = z.y + d / 2 + 4;
            e.z = { x: z.x, y: z.y + d + g, w: z.w, h: z.h - d - g };
        } else {                           // zone large : côte à côte ; au grand écran, la photo du côté du texte
            d = Math.min(z.h * .92, z.w * .5, 440);
            var gauche = e.txt.classList.contains("txt--d");
            if (large.matches) { gauche = !gauche; }
            x = gauche ? z.x + d / 2 + 4 : z.x + z.w - d / 2 - 4; y = z.y + z.h / 2;
            e.z = { x: gauche ? z.x + d + g : z.x, y: z.y, w: z.w - d - g, h: z.h };
        }
        var reste = e.z; e.z = z;
        fenetre(e, d, x, y);      // mesurée dans la zone entière
        e.z = reste;
        e.photo = { x: x, y: y, r: d / 2 };
    }
    function fiche(txt) {
        var nom = txt.getAttribute("data-figure") || "vent", zone = txt.querySelector(".zone");
        var e = { nom: nom, txt: txt, z: zone ? boite(zone) : { x: 0, y: 0, w: W, h: H }, C: [], cible: null, raide: 1, portee: 1, force: 1, souffle: .032 };
        if (zone && zone.querySelector(".ronde") && ["couronne", "etoile", "boule"].indexOf(nom) < 0) { aCote(e); }
        (FIG[nom] || FIG.vent)(e);
        return e;
    }
    function mesurer() {
        E = txts.map(fiche);
        EM = sommaire && !large.matches ? fiche(sommaire) : null;
    }
    function tailler() {
        W = scene.clientWidth; H = scene.clientHeight;
        ratio = Math.min(window.devicePixelRatio || 1, tactile ? 2 : 3);      // au téléphone, une toile plus légère : le défilement reste fluide
        toile.width = Math.round(W * ratio); toile.height = Math.round(H * ratio);
        mesurer();
    }
    function fichE(id) { return id === "m" ? (EM || E[Math.max(0, etape)]) : E[id]; }
    function place(l, e, t) { return e.cible ? e.cible(l, t) : e.C[l.k]; }
    function but() { return menu && EM ? "m" : Math.max(0, etape); }
    function poser() {          // sans animation : chaque feuille directement à sa place
        var t = calme ? 0 : performance.now() / 1000, b = but(), e = fichE(b);
        L.forEach(function (l) {
            var c = place(l, e, t);
            l.et = b; l.x = c.x; l.y = c.y; l.r = c.r; l.s = c.s; l.vx = l.vy = l.vr = 0; l.pli = 1;
        });
        var avec = { tronc: e.logo, nom: e.logo && e.logo.nom ? e.logo : null, fils: e.fils, traits: e.traits };
        Object.keys(X).forEach(function (n) { X[n].g = avec[n] || null; X[n].a = avec[n] ? 1 : 0; });
    }
    function trace(pts, lisse) {
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        if (!lisse || pts.length < 3) { for (var i = 1; i < pts.length; i++) { ctx.lineTo(pts[i][0], pts[i][1]); } }
        else {
            for (var j = 1; j < pts.length - 1; j++) { ctx.quadraticCurveTo(pts[j][0], pts[j][1], (pts[j][0] + pts[j + 1][0]) / 2, (pts[j][1] + pts[j + 1][1]) / 2); }
            ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
        }
        ctx.stroke();
    }

    var avant = 0;
    function image(maintenant) {
        var t = maintenant / 1000, dt = Math.min(.034, Math.max(.001, t - avant)), tt = calme ? 0 : t;
        avant = t;
        if (OUV) { ouverture(t, dt); }
        var b = but(), eb = fichE(b), portee = (large.matches ? 120 : 84) * eb.portee, i, l, e, c, k, a, dx, dy, d, p;

        for (i = 0; i < N; i++) {
            l = L[i];
            if (t < l.gel) { continue; }
            if (l.et !== b && t >= l.quand) { l.et = b; }
            e = fichE(l.et) || eb; c = place(l, e, tt);
            if (OUV && OUV.t0 && !OUV.coupe && t < l.dep) { continue; }      // l'ouverture : encore accrochée au logo
            if (OUV && t < l.retour) { tourbillon(l, c, t, dt); continue; }      // emportée par la tempête
            if (calme) { l.x = c.x; l.y = c.y; l.r = c.r; l.s = c.s; continue; }
            k = 46 * l.raide * e.raide; a = 2 * .86 * Math.sqrt(k);
            l.vx += ((c.x - l.x) * k - l.vx * a) * dt;
            l.vy += ((c.y - l.y) * k - l.vy * a) * dt;
            l.vr += (tourner(c.r - l.r) * k * .7 - l.vr * a) * dt;
            if (doigt.actif) {
                dx = l.x - doigt.x; dy = l.y - doigt.y; d = Math.sqrt(dx * dx + dy * dy) || 1;
                if (d < portee) {
                    p = (1 - d / portee); p = p * p * 5200 * eb.force;
                    l.vx += dx / d * p * dt; l.vy += dy / d * p * dt;
                    l.vr += (hasard(l.k, 10) - .5) * p * .012 * dt;
                }
            }
            l.x += l.vx * dt; l.y += l.vy * dt; l.r += l.vr * dt;
            l.s += (c.s - l.s) * (1 - Math.exp(-dt * 5));
            if (l.pli < 1) { l.pli = l.pli > .995 ? 1 : l.pli + (1 - l.pli) * (1 - Math.exp(-dt * 7)); }      // elle se remet à plat
        }
        if (doigt.actif && doigt.fin && t > doigt.fin) { doigt.actif = false; }

        /* ce qui accompagne la figure : le tronc et le nom du logo, les ficelles, la tige */
        var pose = t - depuis > (depuis ? .7 : 0);
        [["tronc", eb.logo], ["nom", eb.logo && eb.logo.nom ? eb.logo : null], ["fils", eb.fils], ["traits", eb.traits]].forEach(function (q) {
            var x = X[q[0]], v = q[1] && pose ? 1 : 0;
            if (q[1]) { x.g = q[1]; }
            x.a = calme ? (q[1] ? 1 : 0) : x.a + (v - x.a) * (1 - Math.exp(-dt * (v ? 4 : 12)));
        });

        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, W, H);
        if (!pret) { return; }
        var voile = OUV ? OUV.voile : 1, voileX = OUV ? OUV.voileX : 1;      // les feuilles ; ce qui accompagne la figure
        if (OUV && OUV.nomA > .01 && OUV.p) {      // l'ouverture : l'arc, le tronc et le nom de son logo
            ctx.globalAlpha = OUV.nomA;
            ["arc", "tronc", "mot"].forEach(function (nom) {
                var bl = D.blocs[nom], po = OUV.p;
                ctx.drawImage(planche, bl.x, bl.y, bl.w, bl.h, po.ox + bl.ox * po.s, po.oy + bl.oy * po.s, bl.w * po.s, bl.h * po.s);
            });
        }
        ["tronc", "nom"].forEach(function (n) {
            var x = X[n];
            if (x.a < .01 || !x.g) { return; }
            ctx.globalAlpha = x.a * voileX;
            (n === "tronc" ? ["tronc"] : ["arc", "mot"]).forEach(function (nom) {
                var bl = D.blocs[nom], po = x.g.pose;
                ctx.drawImage(planche, bl.x, bl.y, bl.w, bl.h, po.ox + bl.ox * po.s, po.oy + bl.oy * po.s, bl.w * po.s, bl.h * po.s);
            });
        });
        ctx.strokeStyle = D.encre; ctx.lineCap = "round"; ctx.lineJoin = "round";
        if (X.fils.a > .01 && X.fils.g) {
            ctx.globalAlpha = X.fils.a * .75 * voileX; ctx.lineWidth = 1.2;
            X.fils.g.forEach(function (f) {
                var pts = [];
                for (var u = 0; u <= 1.001; u += .04) { pts.push([f.x0 + (f.x1 - f.x0) * u, f.y0 + (f.y1 - f.y0) * u + f.creux * 4 * u * (1 - u)]); }
                trace(pts, false);
            });
        }
        if (X.traits.a > .01 && X.traits.g) {
            X.traits.g.forEach(function (tr) {
                ctx.globalAlpha = X.traits.a * (tr.fin ? .3 : .8) * voileX; ctx.lineWidth = tr.fin ? 1.1 : 1.7;
                trace(tr.pts, tr.lisse);
            });
        }
        ctx.globalAlpha = voile;
        var souffle = calme ? 0 : eb.souffle;
        for (i = 0; i < N; i++) {
            l = L[i];
            var f = l.f, bal = Math.sin(t * (.7 + hasard(l.k, 11) * .5) + l.ph) * souffle;
            ctx.setTransform(ratio, 0, 0, ratio, l.x * ratio, l.y * ratio);
            ctx.rotate(l.r + bal);
            ctx.scale(l.s * l.pli, l.s);
            ctx.drawImage(planche, f.x, f.y, f.w, f.h, -f.dx, -f.dy, f.w / F, f.h / F);
        }
    }

    var enMarche = true, vu = true;
    function boucle(m) {
        if (enMarche && vu) { try { image(m); } catch (err) { /* jamais bloquant */ } }
        window.requestAnimationFrame(boucle);
    }
    doc.addEventListener("visibilitychange", function () { enMarche = !doc.hidden; });
    if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (v) { vu = v[0].isIntersecting; }).observe(scene);
    }
    function envol(sel) {          // les feuilles partent vers leur nouvelle place, pas toutes en même temps
        var t = performance.now() / 1000;
        depuis = t;
        L.forEach(function (l) { l.quand = t + hasard(l.k, 12 + sel) * .34; });
    }

    /* ================================================================== l'ouverture
       Au chargement, une entrée : son logo en grand au milieu de l'écran, seul ; le vent se lève, les feuilles frémissent,
       une rafale les arrache une à une (de gauche à droite) et la tempête les emporte sur tout l'écran ; elles se
       retournent dans le vent, plus ou moins proches, puis se posent dans la figure du premier écran, et la page apparaît.
       4 s en tout. Un toucher, un défilement, la molette, un clic ou une touche l'arrêtent : la page revient tout de
       suite (le toucher qui l'arrête n'appuie sur rien de caché). « Mouvement réduit » : le logo en fondu, sans tempête.
       <html data-ouverture="…"> : « partout » (à chaque page), « arrivee » (la première page de la visite), « non ».
       Un petit script dans <head> cache la page dès le premier affichage (classe « ouvre ») ; ici on la reprend en main. */
    var OUV = null, rideau = null;
    var T_ENTREE = .6, T_VENT = .75, T_DEPART = 1.1, T_ETALE = .45, T_RETOUR = 2.75, T_POSE = .5, T_PAGE = 3.1, T_FIN = 4;
    var T_CALME = 1.5, T_ATTENTE = 2;
    var GESTES = ["touchstart", "pointerdown", "wheel", "keydown"];
    var VOILES = [tete, cadre, scene.querySelector(".rail"), scene.querySelector(".suivant")].filter(Boolean);
    function voiler(a) {      // la page sous le logo : 0 cachée, 1 comme d'habitude
        VOILES.forEach(function (el) { el.style.opacity = a >= 1 ? "" : String(Math.max(0, a)); });
    }
    function lancerOuverture() {
        var mode = racine.getAttribute("data-ouverture") || "partout";
        racine.classList.remove("ouvre");
        if (mode === "non" || etape !== 0 || doc.hidden || /[?&]sans-ouverture\b/.test(window.location.search)) { return; }
        if (mode === "arrivee") {
            try { if (window.sessionStorage.getItem("ldn-ouverture")) { return; } window.sessionStorage.setItem("ldn-ouverture", "1"); }
            catch (err) { /* navigation privée : on la montre */ }
        }
        voiler(0);
        rideau = doc.createElement("div");      // pendant l'ouverture, un toucher n'appuie sur rien de caché
        rideau.className = "rideau-ouverture"; rideau.setAttribute("aria-hidden", "true");
        rideau.style.cssText = "position:absolute;left:0;top:0;right:0;bottom:0;z-index:60;";
        scene.appendChild(rideau);
        OUV = { lance: performance.now() / 1000, t0: 0, y0: window.scrollY, etat: "attend", voile: 0, voileX: 0, nomA: 0, p: null, coupe: 0 };
        GESTES.forEach(function (n) { window.addEventListener(n, couperOuverture, { passive: true, capture: true }); });
        window.addEventListener("scroll", defileOuverture, { passive: true });
        Object.keys(X).forEach(function (n) { X[n].a = 0; });
        depuis = OUV.lance + 60;
    }
    function defileOuverture() { if (OUV && Math.abs(window.scrollY - OUV.y0) > 3) { couperOuverture(); } }
    function lacherOuverture() {
        GESTES.forEach(function (n) { window.removeEventListener(n, couperOuverture, { passive: true, capture: true }); });
        window.removeEventListener("scroll", defileOuverture, { passive: true });
    }
    function ouvrirRideau(apres) {
        var r = rideau;
        rideau = null;
        if (!r) { return; }
        if (apres) { window.setTimeout(function () { r.remove(); }, apres); } else { r.remove(); }
    }
    function finOuverture() { lacherOuverture(); voiler(1); ouvrirRideau(0); OUV = null; depuis = Math.min(depuis, performance.now() / 1000); }
    function couperOuverture(ev) {
        if (!OUV || OUV.coupe) { return; }
        var t = performance.now() / 1000, doigt_ = !!ev && (ev.type === "touchstart" || ev.type === "pointerdown");
        lacherOuverture(); voiler(1); ouvrirRideau(doigt_ ? 450 : 0);
        depuis = t - .5;      // le tronc et le nom de la figure reviennent presque aussitôt
        if (calme || !OUV.t0) { OUV = null; return; }
        OUV.coupe = t; OUV.voile = OUV.voileX = 1; OUV.etat = "coupee";
        L.forEach(function (l) { l.dep = 0; l.retour = 0; l.gel = 0; l.quand = 0; });
    }
    function zoneEntree() {      // le logo en grand, au milieu de ce qu'on voit de l'écran
        var c = boite(cadre), couche = c.w > c.h * 1.1;
        var mw = c.w * (couche ? .6 : .86), mh = c.h * (couche ? .74 : .7);
        return { x: c.x + (c.w - mw) / 2, y: c.y + (c.h - mh) / 2, w: mw, h: mh };
    }
    function tenir(o, k, t, vent) {      // les feuilles encore accrochées, à leur place dans le logo ; vent (0 à 1) : elles frémissent
        var po = o.pose, p = { s: po.s * k, ox: o.cx - (o.cx - po.ox) * k, oy: o.cy - (o.cy - po.oy) * k }, m = o.m / 400;
        o.p = p;
        L.forEach(function (l) {
            if (t >= l.dep) { return; }
            var fr = vent * (.45 + .55 * hasard(l.k, 70)), w = 8 + 5 * hasard(l.k, 71);
            l.x = p.ox + l.f.cx * p.s + (Math.sin(t * w * .7 + l.ph) * 3 + 4) * fr * m;
            l.y = p.oy + l.f.cy * p.s + Math.cos(t * w * .6 + l.ph) * 2 * fr * m;
            l.r = Math.sin(t * w + l.ph) * fr * .22; l.s = p.s; l.pli = 1; l.vx = l.vy = l.vr = 0;
        });
    }
    function ouverture(t, dt) {
        var o = OUV;
        if (!o.t0) {
            if (!pret) {      // son logo tarde (connexion lente) : la page, tout simplement ; l'ouverture jouera à la page suivante de la visite
                if (t - o.lance > T_ATTENTE) { try { window.sessionStorage.removeItem("ldn-ouverture"); } catch (err) { /* rien */ } finOuverture(); }
                return;
            }
            var c = boite(cadre), x0 = Infinity, x1 = -Infinity;
            o.t0 = t; o.etat = "logo";
            o.pose = poseLogo(zoneEntree(), true);
            o.cx = o.pose.ox + (BX[0] + LW / 2) * o.pose.s; o.cy = o.pose.oy + (BX[1] + LH / 2) * o.pose.s;
            o.ex = c.x + c.w / 2; o.ey = c.y + c.h / 2; o.sx = c.w / 2; o.sy = c.h / 2; o.m = Math.min(c.w, c.h);
            o.omega = 1.9;      // le tourbillon : un tour en 3,3 s, dans le sens des aiguilles d'une montre
            L.forEach(function (l) { x0 = Math.min(x0, l.f.cx); x1 = Math.max(x1, l.f.cx); });
            L.slice().sort(function (p_, q_) { return hasard(p_.k, 75) - hasard(q_.k, 75); }).forEach(function (l, i) {
                l.theta = i / N * 6.283 + (hasard(l.k, 76) - .5) * .3;      // chacune sa place dans l'anneau, tout autour de l'écran
                l.rho = .3 + .56 * Math.sqrt(hasard(l.k, 64));
            });
            L.forEach(function (l) {      // le vent vient de la gauche : il arrache d'abord les feuilles de ce côté-là
                l.gel = 0; l.parti = false; l.pli = 1;
                l.dep = calme ? t + T_CALME + .35 : t + T_DEPART + (l.f.cx - x0) / ((x1 - x0) || 1) * T_ETALE + hasard(l.k, 72) * .12;
                l.retour = calme ? 0 : t + T_RETOUR + hasard(l.k, 60) * T_POSE;
            });
            Object.keys(X).forEach(function (n) { X[n].a = 0; });
            depuis = t + (calme ? T_CALME + .35 : T_RETOUR + .3);      // le tronc et le nom de la figure : quand les feuilles se posent
        }
        var u = t - o.t0;
        if (o.coupe) {      // arrêtée : son logo s'efface vite, les feuilles filent à leur place
            o.nomA = Math.max(0, o.nomA - dt * 8);
            if (!o.nomA) { OUV = null; }
            return;
        }
        if (calme) {      // le logo en fondu, puis la page et sa figure en fondu
            if (u < T_CALME + .35) {
                o.etat = "logo"; tenir(o, 1, t, 0); o.voileX = 0;
                o.voile = o.nomA = u < T_CALME ? lisse(u / .5) : 1 - lisse((u - T_CALME) / .35);
                return;
            }
            o.etat = "pose"; o.nomA = 0; o.voile = o.voileX = lisse((u - T_CALME - .35) / .45);
            voiler(o.voile);
            if (u > T_CALME + .8) { finOuverture(); }
            return;
        }
        var a = borne(u / T_ENTREE, 0, 1);
        tenir(o, .93 + .07 * (1 - Math.pow(1 - a, 3)), t, lisse((u - T_VENT) / (T_DEPART + T_ETALE - T_VENT)));
        o.voile = lisse(a); o.voileX = 1;
        o.nomA = lisse(a) * (1 - lisse((u - T_DEPART - .1) / .55));
        o.etat = u < T_DEPART ? "logo" : u < T_RETOUR + T_POSE ? "tempete" : "pose";
        if (u > T_PAGE) { voiler(lisse((u - T_PAGE) / .6)); }
        if (u > T_FIN) { finOuverture(); }
    }
    /* la tempête : un grand anneau qui tourne sur tout l'écran (une ellipse à sa mesure) ; chaque feuille y a sa place,
       qu'elle rejoint après la rafale, avec du vent qui la bouscule ; z : sa profondeur (les plus proches plus grandes,
       plus rapides). Elle ralentit juste avant de rejoindre sa place dans la figure. */
    function tourbillon(l, c, t, dt) {
        var o = OUV, a = t - l.dep, z = hasard(l.k, 68);
        if (!l.parti) {      // la rafale qui l'arrache : vers la droite, un peu vers le haut
            l.parti = true;
            l.vx = o.m * (.7 + .6 * hasard(l.k, 62)) * (.8 + .5 * z);
            l.vy = -o.m * (.05 + .35 * hasard(l.k, 69));
            l.vr = (hasard(l.k, 63) - .5) * 12;
            l.tour = 0;
        }
        var fin = borne((l.retour - t) / .4, 0, 1);
        var ang = l.theta + o.omega * (t - o.t0 - T_DEPART), rho = l.rho * (1 + .07 * Math.sin(t * 1.9 + l.ph));
        var px = o.ex + (Math.cos(ang) * rho + Math.sin(t * 1.7 + l.ph) * .07) * o.sx;
        var py = o.ey + (Math.sin(ang) * rho + Math.cos(t * 2.1 + l.ph * 1.3) * .07) * o.sy;
        var kp = 4.5 * lisse(a / .6);
        var vx = (-Math.sin(ang) * rho * o.omega * o.sx + (px - l.x) * kp) * fin;
        var vy = (Math.cos(ang) * rho * o.omega * o.sy + (py - l.y) * kp) * fin;
        var q = Math.min(1, (1.2 + 5 * lisse(a / .5)) * dt);      // d'abord la rafale, puis l'anneau
        l.vx += (vx - l.vx) * q; l.vy += (vy - l.vy) * q;
        l.vr += ((hasard(l.k, 66) > .5 ? 1 : -1) * (3 + 5 * hasard(l.k, 67)) * fin - l.vr) * Math.min(1, 3 * dt);
        l.x += l.vx * dt; l.y += l.vy * dt; l.r += l.vr * dt;
        l.tour += (5 + 6 * hasard(l.k, 74)) * dt * Math.max(fin, .3);      // elle se retourne dans le vent
        l.pli = 1 - (1 - Math.cos(l.tour)) * lisse(a / .3) * fin;
        var cible = c.s + (o.m * (.09 + .17 * z) / LMAX - c.s) * fin;      // dans la tempête, à la mesure de l'écran
        l.s += (cible - l.s) * (1 - Math.exp(-dt * 4));
    }

    /* le doigt, la souris */
    function ou(ev, touche) {
        var s = scene.getBoundingClientRect(), p = touche ? ev.touches[0] : ev;
        if (!p) { return; }
        doigt.x = p.clientX - s.left; doigt.y = p.clientY - s.top; doigt.actif = true; doigt.fin = 0;
    }
    scene.addEventListener("touchstart", function (ev) { ou(ev, true); }, { passive: true });
    scene.addEventListener("touchmove", function (ev) { ou(ev, true); }, { passive: true });
    scene.addEventListener("touchend", function () { doigt.fin = performance.now() / 1000 + .25; }, { passive: true });
    scene.addEventListener("touchcancel", function () { doigt.actif = false; }, { passive: true });
    scene.addEventListener("mousemove", function (ev) { ou(ev, false); });
    scene.addEventListener("mouseleave", function () { doigt.actif = false; });

    /* ================================================================== les écrans : le défilement choisit */
    function montrer(i) {
        if (i === etape) { return; }
        var vieux = etape;
        etape = i;
        scene.setAttribute("data-etape", String(i));
        if (i === DERNIERE) { scene.setAttribute("data-fin", ""); } else { scene.removeAttribute("data-fin"); }
        scene.classList.toggle("avec-verbes", txts[i].classList.contains("txt--mot"));
        txts.forEach(function (t, k) { t.classList.toggle("is-on", k === i); t.inert = k !== i; });
        reperes.forEach(function (b) {
            var on = Number(b.getAttribute("data-aller")) === i;
            b.classList.toggle("is-on", on);
            if (b.closest(".rail, .verbes")) { if (on) { b.setAttribute("aria-current", "step"); } else { b.removeAttribute("aria-current"); } }
        });
        tete.classList.toggle("avec-marque", i > 0);
        if (vieux >= 0) { envol(i); }
    }
    function pas() { return crans[0].offsetHeight || 1; }
    function lire() {
        if (saisie && tactile) { return; }      // on écrit : le téléphone peut faire défiler la page pour montrer le champ, l'écran reste
        var y = window.scrollY - tour.offsetTop;
        var bout = racine.scrollHeight - window.innerHeight - window.scrollY < 4;      // tout en bas : toujours le dernier écran
        montrer(bout ? DERNIERE : Math.max(0, Math.min(DERNIERE, Math.round(y / pas()))));
    }
    function mener(y) { window.scrollTo({ top: y, behavior: calme ? "auto" : "smooth" }); }
    function aller(i) { mener(tour.offsetTop + Math.max(0, Math.min(DERNIERE, i)) * pas()); }

    var prevu = false;
    window.addEventListener("scroll", function () {
        if (prevu) { return; }
        prevu = true;
        window.requestAnimationFrame(function () { prevu = false; try { lire(); } catch (err) { /* jamais bloquant */ } });
    }, { passive: true });

    /* La barre de Safari qui se replie déclenche « resize » pendant qu'on défile :
       on ne remesure que si la largeur ou la hauteur utile changent vraiment. */
    var dl = 0, dh = 0, attente = 0;
    /* Écran court : on le sait par la hauteur utile (100svh), qui ne bouge pas quand la barre de Safari se replie.
       Une requête CSS sur la hauteur, elle, changerait la mise en page en plein défilement. */
    function court() { racine.classList.toggle("court", cadre.clientHeight <= 600); }
    function retailler(force) {
        var l = scene.clientWidth, h = cadre.clientHeight;
        if (force !== true && l === dl && Math.abs(h - dh) < 2) { return; }
        dl = l; dh = h;
        if (OUV) { couperOuverture(); }
        court();
        scene.classList.add("sans-anim");
        if (menu && large.matches) { ouvrir(false); }
        try { tailler(); poser(); } catch (err) { /* jamais bloquant */ }
        window.clearTimeout(attente);
        attente = window.setTimeout(function () { scene.classList.remove("sans-anim"); }, 160);
    }
    window.addEventListener("resize", retailler);
    window.addEventListener("orientationchange", function () { window.setTimeout(retailler, 250); });

    doc.addEventListener("click", function (ev) {
        var b = ev.target.closest("[data-aller], [data-suite]");
        if (!b) { return; }
        ev.preventDefault();
        aller(b.hasAttribute("data-suite") ? etape + 1 : Number(b.getAttribute("data-aller")));
    });

    /* À la souris et au clavier, un geste = un écran. Laissé à lui-même, l'aimant du navigateur ramène en arrière
       un cran de molette isolé : on mène donc la page nous-mêmes jusqu'à l'écran voisin, puis jusqu'au bout.
       Le doigt, lui, garde le défilement libre du téléphone, sans aimant. */
    function arrets() {
        var pts = [], haut = tour.offsetTop, p = pas();
        for (var i = 0; i <= DERNIERE; i++) { pts.push(Math.round(haut + i * p)); }
        var fond = Math.round(racine.scrollHeight - window.innerHeight);
        if (fond > pts[pts.length - 1] + 8) { pts.push(fond); }
        return pts;
    }
    function voisin(sens) {
        var y = window.scrollY, pts = arrets(), i;
        if (sens > 0) { for (i = 0; i < pts.length; i++) { if (pts[i] > y + 8) { return pts[i]; } } return null; }
        for (i = pts.length - 1; i >= 0; i--) { if (pts[i] < y - 8) { return pts[i]; } }
        return null;
    }
    var verrou = false, debut = 0, relache = 0;
    function liberer() { verrou = false; }
    window.addEventListener("wheel", function (ev) {
        if (ev.ctrlKey || !ev.deltaY || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) { return; }
        if (menu) { ev.preventDefault(); return; }
        var texte = ev.target.closest ? ev.target.closest("textarea") : null;
        if (texte && texte.scrollHeight > texte.clientHeight + 1) { return; }      // un long message défile dans son champ
        var age = Date.now() - debut;
        var force = Math.abs(ev.deltaY) * (ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? window.innerHeight : 1);
        /* la suite du même geste : l'élan d'un pavé tactile (de petits pas qui s'éteignent) ne compte pas pour un nouveau geste */
        if (verrou && (age < 1100 || force < 40)) {
            ev.preventDefault();
            window.clearTimeout(relache);
            relache = window.setTimeout(liberer, Math.max(120, 520 - age));
            return;
        }
        var cible = voisin(ev.deltaY > 0 ? 1 : -1);
        if (cible === null) { return; }
        ev.preventDefault();
        verrou = true; debut = Date.now();
        if (saisie && doc.activeElement) { doc.activeElement.blur(); }
        mener(cible);
        window.clearTimeout(relache);
        relache = window.setTimeout(liberer, 520);
    }, { passive: false });
    doc.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && menu) { ouvrir(false); return; }
        if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || menu) { return; }
        var el = doc.activeElement, nom = el ? el.tagName : "";
        if (nom === "INPUT" || nom === "TEXTAREA" || nom === "SELECT" || (el && el.isContentEditable)) { return; }
        var espace = ev.key === " " || ev.key === "Spacebar";
        if (espace && (nom === "BUTTON" || nom === "A")) { return; }      // Espace active le bouton qui a le focus
        var sens = (ev.key === "ArrowDown" || ev.key === "PageDown" || (espace && !ev.shiftKey)) ? 1
            : (ev.key === "ArrowUp" || ev.key === "PageUp" || (espace && ev.shiftKey)) ? -1 : 0;
        if (!sens) { return; }
        var cible = voisin(sens);
        if (cible === null) { return; }
        ev.preventDefault();
        mener(cible);
    });

    /* ================================================================== le menu du téléphone : la branche */
    function ouvrir(oui) {
        if (!sommaire || !bouton || oui === menu) { return; }
        if (oui) {
            /* la scène doit être en place : si le pied de page l'a fait remonter, on revient au dernier écran */
            if (scene.getBoundingClientRect().top < -1) { window.scrollTo(0, tour.offsetTop + DERNIERE * pas()); lire(); }
            if (!EM) { mesurer(); }
        }
        menu = oui;
        /* le menu ouvert, la page ne défile pas ; l'écouteur n'est posé que le temps du menu, sinon il freinerait chaque glissé */
        if (oui) { window.addEventListener("touchmove", figer, { passive: false }); } else { window.removeEventListener("touchmove", figer, { passive: false }); }
        scene.classList.toggle("menu", oui);
        racine.classList.toggle("menu-ouvert", oui);
        racine.style.overflow = oui ? "hidden" : "";
        sommaire.classList.toggle("is-ouvert", oui);
        sommaire.inert = !oui; cadre.inert = oui;
        bouton.setAttribute("aria-expanded", oui ? "true" : "false");
        var mot = bouton.querySelector("span");
        if (mot) { mot.textContent = oui ? "Fermer" : "Menu"; }
        envol(oui ? 40 : 41);
        if (oui) { var premier = sommaire.querySelector("a"); if (premier) { premier.focus({ preventScroll: true }); } }
        else { bouton.focus({ preventScroll: true }); }
    }
    if (sommaire && bouton) {
        sommaire.inert = true;
        bouton.addEventListener("click", function () { ouvrir(!menu); });
        sommaire.addEventListener("click", function (ev) { if (ev.target.closest("a[aria-current]")) { ev.preventDefault(); ouvrir(false); } });
    }
    function figer(ev) { ev.preventDefault(); }

    /* ================================================================== le formulaire de la page « Me joindre »
       Il n'envoie rien tout seul : il prépare l'e-mail (objet et message) dans la messagerie de la personne.
       Sur l'écran d'avant, un bouquet choisit le public. Chaque part remplie ajoute des feuilles à la couronne. */
    var fiche_ = doc.querySelector("form.fiche");
    if (fiche_) {
        var ecranFiche = fiche_.closest(".txt"), cF = fiche_.elements, motEnvoi = fiche_.querySelector(".envoi__mot"), choix = liste("[data-public]");
        var dire = function (texte, manque, appel) {
            motEnvoi.textContent = texte;
            if (appel) {      // la messagerie ne s'ouvre pas partout : son numéro reste à portée
                var a = doc.createElement("a"); a.href = fiche_.getAttribute("data-tel"); a.textContent = "Appelez-moi";
                motEnvoi.appendChild(a); motEnvoi.appendChild(doc.createTextNode("."));
            }
            motEnvoi.classList.toggle("est-manque", !!manque); remesurer();
        };
        var compter = function () {
            var n = (cF.public.value ? 1 : 0) + (cF.nom.value.trim() ? 1 : 0) + (cF.message.value.trim() ? 1 : 0);
            if (n !== tressee) { tresser(n); }
            choix.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-public") === cF.public.value ? "true" : "false"); });
        };
        var reprendre = function () {      // on récrit après un envoi ou un oubli : le mot du bas redevient le premier
            if (ecranFiche.classList.contains("est-envoye") || motEnvoi.classList.contains("est-manque")) {
                ecranFiche.classList.remove("est-envoye");
                dire(motEnvoi.getAttribute("data-repos"));
            }
        };
        fiche_.addEventListener("input", function () { reprendre(); compter(); });
        fiche_.addEventListener("change", compter);
        doc.addEventListener("click", function (ev) {
            var b = ev.target.closest("[data-public]");
            if (!b) { return; }
            cF.public.value = b.getAttribute("data-public");
            reprendre(); compter();
            aller(txts.indexOf(ecranFiche));
        });
        fiche_.addEventListener("submit", function (ev) {
            ev.preventDefault();
            var nom = cF.nom.value.trim(), message = cF.message.value.trim(), tel = cF.telephone.value.trim(), pub = cF.public.value;
            if (!nom || !message) {
                dire(nom ? "Il manque votre message." : "Il manque votre nom.", true);
                (nom ? cF.message : cF.nom).focus({ preventScroll: true });
                return;
            }
            var sujet = "Demande pour Libre de nature" + (pub ? " : " + pub.toLowerCase() : "");
            var corps = message + "\n\n" + nom + (tel ? "\n" + tel : "");
            var adresse = "mailto:" + fiche_.getAttribute("data-mail") + "?subject=" + encodeURIComponent(sujet) + "&body=" + encodeURIComponent(corps);
            ecranFiche.classList.add("est-envoye");
            dire("C’est prêt dans votre messagerie : il reste à l’envoyer. Rien ne s’ouvre ? ", false, true);
            fete = performance.now() / 1000;
            if (doc.activeElement && doc.activeElement !== doc.body) { doc.activeElement.blur(); }
            window.LDN.courrier = adresse;
            if (!window.LDN.muet) { window.location.href = adresse; }
        });
        /* venu d'une page de public (« Me joindre » ou « Écrire » sur petite-enfance.html…) : ce public est déjà choisi */
        var pour = (window.location.search.match(/[?&]pour=([a-z-]+)/) || [])[1];
        if (pour && !cF.public.value) {
            var opt = fiche_.querySelector('option[data-cle="' + pour + '"]');
            if (opt) { cF.public.value = opt.value; }
        }
        compter();      // le navigateur a pu garder des champs remplis

        /* pendant qu'on écrit au téléphone, l'écran reste ; un doigt posé ailleurs que sur un champ range le clavier */
        var champ = function (el) { return el && el.matches && el.matches("input, textarea, select"); };
        scene.addEventListener("focusin", function (ev) { if (champ(ev.target)) { saisie = true; } });
        scene.addEventListener("focusout", function (ev) {
            if (!champ(ev.target)) { return; }
            saisie = false;
            var doigt_ = parDoigt; parDoigt = false;
            window.setTimeout(function () {      // le clavier parti, la page revient exactement sur son écran
                if (saisie || menu || doigt_ || !tactile) { return; }
                var y = tour.offsetTop + etape * pas();
                if (Math.abs(window.scrollY - y) > 6) { window.scrollTo(0, y); }
            }, 80);
        });
        var posY = 0;
        scene.addEventListener("touchstart", function (ev) {
            posY = ev.touches[0] ? ev.touches[0].clientY : 0;
            if (saisie && !ev.target.closest(".champ") && doc.activeElement) { parDoigt = true; doc.activeElement.blur(); }
        }, { passive: true });
        scene.addEventListener("touchmove", function (ev) {      // un glissé parti d'un champ : on quitte la saisie, la page reprend
            if (!saisie || !ev.touches[0] || Math.abs(ev.touches[0].clientY - posY) < 18) { return; }
            var texte = ev.target.closest("textarea");
            if (texte && texte.scrollHeight > texte.clientHeight + 1) { return; }
            if (doc.activeElement) { parDoigt = true; doc.activeElement.blur(); }
        }, { passive: true });
    }

    /* ================================================================== démarrer */
    dl = scene.clientWidth; dh = cadre.clientHeight;
    court();
    lire();
    if (etape < 0) { montrer(0); }
    tailler(); poser();
    lancerOuverture();
    if (!calme && !OUV) {      // sans ouverture : les feuilles viennent se poser
        var t0 = performance.now() / 1000;
        L.forEach(function (l) {
            l.x += (hasard(l.k, 20) - .5) * W * .5; l.y -= 40 + hasard(l.k, 21) * H * .3;
            l.r += (hasard(l.k, 22) - .5) * 3; l.s *= .7;
            l.gel = t0 + .15 + hasard(l.k, 23) * .5;
        });
        Object.keys(X).forEach(function (n) { X[n].a = 0; });
        depuis = t0 + .2;
    }
    function remesurer() { try { mesurer(); } catch (err) { /* jamais bloquant */ } }
    if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(remesurer); }
    window.addEventListener("load", remesurer);

    /* ?mesures dans l'adresse : un petit cadre affiche ce que le téléphone mesure vraiment (hauteurs, position, écran).
       Sert à un essai sur un vrai iPhone : une capture d'écran tout en bas suffit pour savoir ce qui se passe. */
    if (/[?&]mesures\b/.test(window.location.search)) {
        var cadreMesures = doc.createElement("pre");
        cadreMesures.setAttribute("aria-hidden", "true");
        cadreMesures.style.cssText = "position:fixed;z-index:99;left:8px;top:calc(76px + env(safe-area-inset-top));margin:0;padding:8px 10px;" +
            "font:11px/1.4 ui-monospace,Menlo,monospace;color:#fff;background:rgba(20,30,24,.86);border-radius:8px;pointer-events:none;white-space:pre";
        doc.body.appendChild(cadreMesures);
        var ecrire = function () {
            var vv = window.visualViewport, ios = (navigator.userAgent.match(/OS (\d+)_(\d+)/) || []);
            var fin = racine.scrollHeight - window.innerHeight, sc = scene.getBoundingClientRect();
            cadreMesures.textContent = [
                "iOS " + (ios[1] ? ios[1] + "." + ios[2] : "?") + (/CriOS/.test(navigator.userAgent) ? " Chrome" : /FxiOS/.test(navigator.userAgent) ? " Firefox" : ""),
                "écran " + etape + " / " + DERNIERE,
                "défilé " + Math.round(window.scrollY) + " / " + Math.round(fin),
                "fenêtre " + window.innerHeight + (vv ? " · visible " + Math.round(vv.height) : ""),
                "svh " + cadre.clientHeight + " · lvh " + scene.offsetHeight,
                "scène " + Math.round(sc.top) + " → " + Math.round(sc.bottom),
                "aimant " + getComputedStyle(racine).scrollSnapType
            ].join("\n");
        };
        var mesuresPrevu = false;
        var plusTard = function () { if (mesuresPrevu) { return; } mesuresPrevu = true; window.requestAnimationFrame(function () { mesuresPrevu = false; ecrire(); }); };
        window.addEventListener("scroll", plusTard, { passive: true });
        window.addEventListener("resize", plusTard);
        if (window.visualViewport) { window.visualViewport.addEventListener("resize", plusTard); }
        ecrire();
    }
    window.requestAnimationFrame(boucle);
    window.LDN = {      // pour outils/verifier.py
        feuilles: function () { return L; }, etape: function () { return etape; }, menu: function () { return menu; },
        figure: function () { var e = fichE(but()); return e ? e.nom : ""; },
        tresse: function () { return tressee; }, courrier: "", muet: false,
        ouverture: function () { return OUV ? OUV.etat : ""; },
        couper: couperOuverture,
        logo: function () { return OUV && OUV.p ? { x: OUV.p.ox + BX[0] * OUV.p.s, y: OUV.p.oy + BX[1] * OUV.p.s, w: LW * OUV.p.s, h: LH * OUV.p.s } : null; },
        cibles: function () { var t = calme ? 0 : performance.now() / 1000, e = fichE(but()); return L.map(function (l) { return place(l, e, t); }); },
        rideau: function () { return !!scene.querySelector(".rideau-ouverture"); }      // muet : le contrôle n'ouvre pas la messagerie
    };
}());
