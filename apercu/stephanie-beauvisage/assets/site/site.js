/* L'Atelier du Contact · le site. Écrit à la main, sans bibliothèque.
   Une scène reste en place pendant qu'on défile ; le défilement ne fait que choisir l'étape
   (un texte .txt par étape, un cran de défilement par étape). Où qu'on s'arrête, l'écran montre
   une étape complète. Deux sortes de scènes :
   - le bureau (data-tour="bureau") : la lumière change à chaque étape, l'agenda se remplit ;
   - le mur (data-tour="mur") : la caméra va d'un outil à l'autre.
   Chaque scène a deux images : e = en hauteur (téléphone), l = en largeur (ordinateur, téléphone couché).
   Toutes les mesures sont en fractions de l'image (planches captures/_grille-*.jpg).
   Au doigt (téléphone, tablette), la page ne défile pas du tout : voir « le paquet d'écrans », plus bas. */
(function () {
    "use strict";
    var doc = document, racine = doc.documentElement;
    var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function large(W, H) { return W >= 900 && H >= 500; }
    function couche(W, H) { return H < 500 && W > H; }          /* téléphone couché : comme à l'ordinateur, en petit */
    function tete() { return parseFloat(window.getComputedStyle(racine).getPropertyValue("--tete")) || 66; }
    function liste(sel, dans) { return [].slice.call((dans || doc).querySelectorAll(sel)); }

    /* Au doigt, la page ne défile pas : ses écrans (chaque scène, puis le pied de page) sont empilés, et un geste
       passe à l'étape ou à l'écran suivant. Deux raisons, vues sur iPhone (Safari d'iOS 26) : quand sa barre se replie
       pendant le défilement, Safari ne dessine pas une scène « collée » (sticky) dans la bande qu'elle libère, et
       100lvh y vaut tout l'écran, plus haut que ce qu'on voit. Sans défilement, la barre ne bouge plus ; et une scène
       posée normalement dans la page est dessinée partout, jusque sous la barre.
       La classe .doigt le dit à la feuille de style : sans script, la page garde son défilement ordinaire. */
    var doigt = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    racine.classList.toggle("doigt", doigt);

    /* la couleur que le navigateur donne à ses barres suit ce qu'on regarde : le papier, la nuit, le pied de page */
    var meta = doc.querySelector('meta[name="theme-color"]');
    function teinte() {
        if (!meta) { return; }
        var c = racine.classList.contains("menu-ouvert") ? "#F5EFE4" : racine.classList.contains("au-pied") ? "#10291E"
            : doc.body.hasAttribute("data-nuit") ? "#0E1326" : "#F5EFE4";
        if (meta.getAttribute("content") !== c) { meta.setAttribute("content", c); }
    }

    /* Les écrans courts : on mesure la hauteur où tient le texte (elle ne bouge pas quand la barre du téléphone se
       replie) et on le dit à la feuille de style. Posé avant les scènes : elles mesurent leur texte ensuite. */
    function ecran() {
        var x = doc.querySelector(".txt"), L = racine.clientWidth, V = (x && x.offsetHeight) || window.innerHeight;
        racine.classList.toggle("vu-700", L < 900 && V <= 700 && V > L);
        racine.classList.toggle("vu-600", V <= 600);
    }
    ecran();
    window.addEventListener("resize", ecran);

    /* ------------------------------------------------------------ ce que les deux scènes ont en commun */
    function monter(tour, role) {
        var scene = tour.querySelector(".scene");
        var textes = liste(".txt", scene);
        var rail = liste(".rail button[data-aller]", scene);
        var boite = tour.querySelector(".crans");
        var t = { tour: tour, scene: scene, img: scene.querySelector(".cam img"), textes: textes, etape: -1, derniere: textes.length - 1, dedans: true };
        var dernierL = 0, dernierH = 0, dernierV = 0, attente = 0, prevu = false;

        while (boite.children.length < textes.length) { boite.appendChild(doc.createElement("div")).className = "cran"; }
        while (boite.children.length > textes.length) { boite.removeChild(boite.lastChild); }
        function pas() { return boite.firstElementChild.offsetHeight || 1; }

        /* La scène couvre tout l'écran, barre du navigateur repliée ; le texte, lui, tient dans la hauteur qu'on voit
           toujours (barre dépliée). C'est cette hauteur-là qui sert à cadrer. */
        t.vu = function () { return (textes[0] && textes[0].offsetHeight) || scene.clientHeight; };
        /* l'image est un calque à elle seule : on la déplace, elle, et rien d'autre */
        t.poser = function (BW, BH, tx, ty, s) {
            if (!t.img) { return; }
            t.img.style.width = BW + "px"; t.img.style.height = BH + "px";
            t.img.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";
        };
        t.fiche = function () {
            var x = textes[Math.max(0, t.etape)];
            return x ? (x.querySelector(".fiche") || x.querySelector(".txt__haut")) : null;
        };
        function montrer(i) {
            if (i === t.etape) { return; }
            t.etape = i;
            var actif = textes[i];
            scene.setAttribute("data-etape", String(i));
            scene.setAttribute("data-plan", actif.classList.contains("txt--intro") ? "intro" : "arret");
            if (actif.classList.contains("txt--fin")) { scene.setAttribute("data-fin", ""); } else { scene.removeAttribute("data-fin"); }
            textes.forEach(function (x, n) { x.classList.toggle("is-on", n === i); x.inert = n !== i; });
            rail.forEach(function (b) { b.classList.toggle("is-on", Number(b.getAttribute("data-aller")) === i); });
            if (role.montrer) { role.montrer(t, i); }
            role.cadrer(t, i);
        }
        function lire() {
            if (doigt) { return; }                                       /* au doigt, c'est le paquet d'écrans qui décide */
            var y = window.scrollY - tour.offsetTop, p = pas(), H = scene.clientHeight;
            t.dedans = y > -.5 * H && y < t.derniere * p + .5 * H;      /* cette scène est-elle celle qu'on regarde ? */
            montrer(Math.max(0, Math.min(t.derniere, Math.round(y / p))));
            if (role.vue) { role.vue(t); }
        }
        function aller(i) {
            i = Math.max(0, Math.min(t.derniere, i));
            if (doigt) { montrer(i); t.vue(); return; }
            window.scrollTo({ top: tour.offsetTop + i * pas(), behavior: calme ? "auto" : "smooth" });
        }
        t.aller = aller;
        t.vue = function () { if (role.vue) { role.vue(t); } };
        /* arriver sur une étape d'un coup, sans mouvement de caméra : la scène n'est pas encore à l'écran */
        t.arriver = function (i) {
            scene.classList.add("sans-anim");
            montrer(Math.max(0, Math.min(t.derniere, i)));
            window.requestAnimationFrame(function () {
                window.requestAnimationFrame(function () { scene.classList.remove("sans-anim"); });
            });
        };

        window.addEventListener("scroll", function () {
            if (prevu) { return; }
            prevu = true;
            window.requestAnimationFrame(function () { prevu = false; try { lire(); } catch (e) { /* jamais bloquant */ } });
        }, { passive: true });

        /* La barre de Safari qui se replie déclenche « resize » pendant qu'on défile : on ne recadre
           sans transition que si la taille change vraiment. */
        window.addEventListener("resize", function () {
            var W = scene.clientWidth, H = scene.clientHeight, V = t.vu();
            if (W === dernierL && Math.abs(H - dernierH) < 2 && Math.abs(V - dernierV) < 2) { return; }
            var seulementBarre = W === dernierL && Math.abs(H - dernierH) < 130;
            dernierL = W; dernierH = H; dernierV = V;
            if (!seulementBarre) { scene.classList.add("sans-anim"); }
            role.cadrer(t, Math.max(0, t.etape));
            window.clearTimeout(attente);
            attente = window.setTimeout(function () { scene.classList.remove("sans-anim"); }, 140);
        });

        scene.addEventListener("click", function (e) {
            var b = e.target.closest("[data-aller], [data-suite]");
            if (!b) { return; }
            aller(b.hasAttribute("data-suite") ? t.etape + 1 : Number(b.getAttribute("data-aller")));
        });

        scene.classList.add("sans-anim");
        dernierL = scene.clientWidth; dernierH = scene.clientHeight; dernierV = t.vu();
        if (doigt) { montrer(0); } else { lire(); }
        if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(function () { role.cadrer(t, Math.max(0, t.etape)); }); }
        window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () { scene.classList.remove("sans-anim"); });
        });
        return t;
    }

    /* ------------------------------------------------------------ le bureau */
    var BUREAU = {
        images: { e: [1520, 4108], l: [2688, 1596] },
        /* L'image en hauteur est rallongée vers le bas (du bois, sous l'agenda) : c'est ce qui remplit l'écran sous la
           barre du navigateur. Toutes les mesures ci-dessous restent celles de l'image sans cette rallonge : « utile »
           est la part de la hauteur qu'elle occupe (voir outils/images.py). */
        utile: { e: 3267 / 4108, l: 1 },
        centre: { e: [.5, 1], l: [.6, .5] },                  /* en hauteur : on garde le bas, là où est l'agenda */
        objets: .456,                                         /* en hauteur : le haut du casque, de la tasse et de la lampe */
        lignes: .835,                                         /* en hauteur : le bas de la dernière ligne écrite dans l'agenda */
        lampe:  { e: [.825, .540], l: [.835, .215] },         /* la lampe, qui s'allume le soir */
        rayon:  { e: .150, l: .0685 },                        /* le rayon de son abat-jour (fraction de la largeur) */
        halo:   { e: [.740, .690], l: [.800, .440] },         /* le centre de la lumière qu'elle pose sur la page de droite */
        /* les deux pages de l'agenda : x, y du coin haut gauche du texte, largeur, angle (degrés), corps, interligne */
        pages: {
            e: { g: [.100, .733, .36, 0, 48, 34], d: [.548, .733, .36, 0, 48, 34] },
            l: { g: [.478, .490, .17, 0, 23, 19], d: [.695, .490, .17, 0, 23, 19] }
        }
    };

    function bureau(tour) {
        var D = BUREAU;
        var scene = tour.querySelector(".scene"), jour = scene.querySelector(".jour");
        var feuilles = liste(".feuille", scene), lignes = liste(".feuille li", scene);

        return monter(tour, {
            montrer: function (t, i) {
                scene.setAttribute("data-lumiere", t.textes[i].getAttribute("data-lumiere") || "aube");
                lignes.forEach(function (l) { l.classList.toggle("est-ecrit", Number(l.getAttribute("data-des")) <= i); });
            },
            vue: function (t) {
                var nuit = t.dedans && scene.getAttribute("data-lumiere") === "nuit";
                if (nuit) { doc.body.setAttribute("data-nuit", ""); } else { doc.body.removeAttribute("data-nuit"); }
                teinte();
            },
            cadrer: function (t, i) {
                var W = scene.clientWidth, H = scene.clientHeight, Hv = t.vu(), lg = large(W, Hv) || couche(W, Hv), m = lg ? "l" : "e";
                var dim = D.images[m], BW = 1000, BH = 1000 * dim[1] / dim[0], UH = BH * D.utile[m];       /* UH : la hauteur sans la rallonge */
                /* On cadre dans la hauteur qu'on voit toujours (Hv), pas dans celle de la scène (H) : sur téléphone la
                   scène descend plus bas que l'écran, jusque sous la barre du navigateur, et rien d'utile ne doit s'y
                   trouver. En hauteur, la ligne utile de l'image se cale en bas de ce qu'on voit ; le bois de la
                   rallonge remplit le reste. */
                var s = Math.max(W / BW, (lg ? H : Hv) / UH) * (1 + .012 * i);       /* la caméra s'approche à peine, au fil des étapes */
                var tx = W / 2 - s * BW * D.centre[m][0], ty = Hv / 2 - s * UH * D.centre[m][1];
                tx = Math.min(0, Math.max(W - s * BW, tx));
                ty = Math.min(0, Math.max((lg ? H : Hv) - s * UH, ty));
                /* Téléphone debout : l'image calée en bas glisserait le casque et la tasse sous le texte quand l'écran
                   est court. On la descend juste assez pour qu'ils restent sous le plus long des textes, tant que les
                   lignes de l'agenda tiennent au-dessus de la flèche. Si les deux ne tiennent pas (petit écran), on
                   garde l'image calée en bas : le texte, puis l'agenda.
                   La dernière étape ne compte pas : son texte, plus long, passe exprès sur les objets. */
                if (!lg) {
                    var plusBas = 0, sFin = s / (1 + .012 * i) * (1 + .012 * (t.textes.length - 1));
                    t.textes.forEach(function (x) {
                        var fi = x.querySelector(".fiche") || x.querySelector(".txt__haut");
                        if (fi && !x.classList.contains("txt--fin")) { plusBas = Math.max(plusBas, fi.offsetTop + fi.offsetHeight); }
                    });
                    /* on décide une fois pour toutes les étapes, avec la caméra la plus proche : sinon l'image sauterait d'une étape à l'autre */
                    if (plusBas + 4 - sFin * UH * D.objets <= Hv - 44 - sFin * UH * D.lignes) { ty = Math.min(0, Math.max(ty, plusBas + 4 - s * UH * D.objets)); }
                }
                t.poser(BW, BH, tx, ty, s);

                /* ce qui s'écrit dans l'agenda suit l'image, page par page */
                feuilles.forEach(function (f) {
                    var p = D.pages[m][f.getAttribute("data-page")];
                    f.style.width = (p[2] * BW) + "px";
                    f.style.transform = "translate3d(" + (tx + s * BW * p[0]).toFixed(1) + "px," + (ty + s * UH * p[1]).toFixed(1) + "px,0) scale(" + s.toFixed(4) + ") rotate(" + p[3] + "deg)";
                    f.style.setProperty("--corps", p[4] + "px"); f.style.setProperty("--inter", p[5] + "px");
                });
                jour.style.setProperty("--lx", (tx + s * BW * D.lampe[m][0]).toFixed(0) + "px");
                jour.style.setProperty("--ly", (ty + s * UH * D.lampe[m][1]).toFixed(0) + "px");
                jour.style.setProperty("--lr", (s * BW * D.rayon[m] * 1.08).toFixed(0) + "px");
                jour.style.setProperty("--hx", (tx + s * BW * D.halo[m][0]).toFixed(0) + "px");
                jour.style.setProperty("--hy", (ty + s * UH * D.halo[m][1]).toFixed(0) + "px");
                /* en hauteur, le halo de la lampe garde sa taille quelle que soit la hauteur de la scène */
                if (lg) { jour.style.removeProperty("--hry"); } else { jour.style.setProperty("--hry", (.31 * Math.max(Hv, 600)).toFixed(0) + "px"); }

                var f = t.fiche();
                /* quand les objets du bureau passent sous le texte (petit écran debout), le voile devient plein */
                scene.classList.toggle("objets-caches", !lg && !!f && ty + s * UH * D.objets < f.offsetTop + f.offsetHeight - 12);
                /* le voile du texte couvre au moins les 27 % du haut de l'image en hauteur : c'est une rallonge */
                if (f) { scene.style.setProperty("--txt-bas", Math.max(f.offsetTop + f.offsetHeight, lg ? 0 : ty + s * UH * .27).toFixed(0) + "px"); }
            }
        });
    }

    /* ------------------------------------------------------------ le mur d'outils */
    var MUR = {
        images: { e: [2160, 4848], l: [3840, 2160] },
        /* L'image en hauteur est rallongée vers le bas (du panneau perforé, pour l'écran qui grandit quand la barre du
           téléphone se replie). Toutes les mesures ci-dessous restent celles de l'image d'origine : « utile » est la part
           de la hauteur qu'elle occupe. */
        utile: { e: 3840 / 4848, l: 1 },
        centre: { e: [.5, .5], l: [.5, .5] },
        /* où est chaque outil (son point), et de quel côté va son nom */
        outils: {
            casque:   { e: [.265, .435, "bas"],  l: [.463, .375, "bas"] },
            agenda:   { e: [.678, .600, "bas"],  l: [.522, .690, "bas"] },
            dossiers: { e: [.242, .735, "bas"],  l: [.842, .330, "bas"] },
            carnets:  { e: [.630, .776, "haut"], l: [.768, .700, "bas"] },
            combine:  { e: [.725, .370, "bas"],  l: [.641, .300, "bas"] }
        },
        /* ce que la caméra regarde quand elle s'arrête sur un outil (x0, y0, x1, y1) */
        vues: {
            casque:   { e: [.090, .285, .440, .550], l: [.370, .160, .560, .600] },
            agenda:   { e: [.420, .525, .940, .735], l: [.385, .560, .655, .900] },
            dossiers: { e: [.030, .630, .460, .850], l: [.725, .160, .960, .540] },
            carnets:  { e: [.410, .705, .960, .915], l: [.655, .575, .940, .900] },
            combine:  { e: [.555, .225, .895, .550], l: [.555, .070, .725, .600] }
        },
        /* les étiquettes de chaque outil : x, y, côté du texte (d, g, h, b) ; c = téléphone couché, s'il lui faut un autre placement */
        notes: {
            casque:   { e: [[.215, .515, "d"], [.268, .328, "h"]],
                        l: [[.442, .525, "g"], [.497, .410, "d"]] },
            agenda:   { e: [[.590, .552, "h"], [.800, .700, "b"]],
                        l: [[.477, .613, "h"], [.566, .832, "b"]] },
            dossiers: { e: [[.240, .664, "h"], [.300, .812, "b"]],
                        l: [[.810, .222, "h"], [.760, .420, "g"]] },
            carnets:  { e: [[.560, .783, "h"], [.600, .874, "b"], [.850, .740, "h"]],
                        l: [[.700, .705, "g"], [.700, .746, "g"], [.700, .782, "g"]],
                        c: [[.767, .683, "h"], [.740, .832, "b"], [.885, .622, "h"]] }
        }
    };

    function mur(tour) {
        var D = MUR;
        var scene = tour.querySelector(".scene");
        var points = liste(".pt", scene), notes = liste(".note", scene);

        /* la partie de l'écran où la caméra pose l'outil : ce qui reste une fois le texte mesuré */
        function cadre(t, W, H, lg, cc) {
            var h = tete(), f = t.fiche(), hTxt = f ? f.offsetHeight : 180;
            var gauche = scene.getAttribute("data-cote") !== "d";          /* texte à gauche : l'outil à droite */
            if (lg) { return { x: gauche ? W * .4 : W * .06, y: h + 20, w: W * .54, h: H - h - 110 }; }
            if (cc) { return { x: gauche ? W * .45 : W * .04, y: h + 4, w: W * .51, h: H - h - 62 }; }
            var bas = hTxt + 20 + 76;                                        /* le texte, sa marge, le fondu */
            return { x: 20, y: h + 22, w: W - 40, h: Math.max(150, H - bas - h - 22) };
        }

        return monter(tour, {
            montrer: function (t, i) {
                notes.forEach(function (n) { n.classList.toggle("is-on", Number(n.getAttribute("data-pour")) === i); });
            },
            cadrer: function (t, i) {
                var W = scene.clientWidth, H = scene.clientHeight, Hv = t.vu(), lg = large(W, Hv), cc = !lg && couche(W, Hv), m = (lg || cc) ? "l" : "e";
                var actif = t.textes[i], vue = D.vues[actif.getAttribute("data-vue")];
                scene.setAttribute("data-cote", (lg || cc) ? (actif.getAttribute("data-cote") || "g") : "g");   /* avant de mesurer le texte */
                var dim = D.images[m], BW = 1000, BH = 1000 * dim[1] / dim[0], UH = BH * D.utile[m];      /* UH : la hauteur de l'image d'origine */
                var couvre = Math.max(W / BW, H / BH, Hv / UH), s, tx, ty, f = t.fiche();

                scene.style.setProperty("--txt-h", (f ? f.offsetHeight + 20 : 190) + "px");
                if (!vue) {
                    var haut = actif.querySelector(".txt__haut");
                    scene.style.setProperty("--haut-h", ((haut ? haut.offsetHeight : 120) + tete() + 12) + "px");
                    s = couvre;
                    tx = W / 2 - s * BW * D.centre[m][0];
                    ty = Hv / 2 - s * UH * D.centre[m][1];
                } else {
                    var r = vue[m], c = cadre(t, W, Hv, lg, cc);
                    s = Math.max(couvre, Math.min(c.w / ((r[2] - r[0]) * BW), c.h / ((r[3] - r[1]) * UH)));
                    tx = c.x + c.w / 2 - s * BW * (r[0] + r[2]) / 2;
                    ty = c.y + c.h / 2 - s * UH * (r[1] + r[3]) / 2;
                }
                /* Le mur couvre toujours tout l'écran visible. Aux arrêts, son bord peut s'arrêter sous la partie
                   opaque du voile du texte : c'est ce qui permet d'amener à l'écran un outil accroché au bord du mur. */
                var dessous = 0, aGauche = 0, aDroite = 0;
                if (vue) {
                    if (lg || cc) {
                        var part = W * (lg ? .30 : .40) - 4;
                        if (scene.getAttribute("data-cote") === "d") { aDroite = part; } else { aGauche = part; }
                    } else { dessous = (H - Hv) + (f ? f.offsetHeight + 20 : 0); }
                }
                tx = Math.min(aGauche, Math.max(W - s * BW - aDroite, tx));
                ty = Math.min(0, Math.max(H - s * BH - dessous, ty));
                t.poser(BW, BH, tx, ty, s);

                function poser(el, p) {
                    el.style.transform = "translate3d(" + (tx + s * BW * p[0]).toFixed(1) + "px," + (ty + s * UH * p[1]).toFixed(1) + "px,0)";
                }
                points.forEach(function (el) {
                    var o = D.outils[el.getAttribute("data-de")];
                    if (!o) { return; }
                    poser(el, o[m]); el.setAttribute("data-cote", o[m][2] || "bas");
                });
                notes.forEach(function (el) {
                    var jeu = D.notes[el.getAttribute("data-de")] || {}, choix = (cc && jeu.c) || jeu[m], n = choix && choix[Number(el.getAttribute("data-n"))];
                    if (!n) { el.style.display = "none"; return; }
                    el.style.display = ""; poser(el, n); el.setAttribute("data-cote", n[2] || "d");
                });
            }
        });
    }

    var scenes = [];
    liste("[data-tour]").forEach(function (tour) {
        try { scenes.push((tour.getAttribute("data-tour") === "mur" ? mur : bureau)(tour)); } catch (e) { /* la page reste lisible */ }
    });

    /* D'une scène à la suivante, il y a un écran entier à parcourir, plus qu'entre deux étapes : l'aimant du
       navigateur ne suffit pas toujours. Si le défilement s'arrête en chemin, on finit le passage dans le sens du geste. */
    var tours = liste("[data-tour]"), pied = doc.querySelector(".bas");
    var dernierY = window.scrollY, sens = 1, attente = 0, pose = false, molette = 0;
    function mener(y) { window.scrollTo({ top: y, behavior: calme ? "auto" : "smooth" }); }
    function finir() {
        if (pose || Date.now() - molette < 900) { return; }
        var y = window.scrollY;
        for (var i = 1; i < tours.length; i++) {
            var avant = tours[i - 1].querySelector(".cran:last-child");
            var arrivee = tours[i].getBoundingClientRect().top + y, depart = arrivee - (avant ? avant.offsetHeight : window.innerHeight);
            if (y > depart + 12 && y < arrivee - 12) { mener(sens > 0 ? arrivee : depart); return; }
        }
    }
    function prevoir() { window.clearTimeout(attente); attente = window.setTimeout(finir, 260); }
    if (tours.length > 1 && !doigt) {
        window.addEventListener("scroll", function () {
            var y = window.scrollY;
            if (y !== dernierY) { sens = y > dernierY ? 1 : -1; dernierY = y; }
            prevoir();
        }, { passive: true });
        window.addEventListener("touchstart", function () { pose = true; window.clearTimeout(attente); }, { passive: true });
        ["touchend", "touchcancel"].forEach(function (nom) {
            window.addEventListener(nom, function (e) { pose = e.touches.length > 0; if (!pose) { prevoir(); } }, { passive: true });
        });
    }

    /* ------------------------------------------------------------ au doigt : le paquet d'écrans
       Les écrans (chaque scène, puis le pied de page) sont posés les uns sur les autres ; un seul est à sa place, les
       autres attendent au-dessus ou en dessous (classes est-passe, est-a-venir). Un geste vers le haut avance d'une
       étape dans la scène, puis passe à l'écran suivant ; vers le bas, il revient. La page elle-même ne défile jamais. */
    var paquet = null;
    if (doigt) {
        paquet = (function () {
            var ecrans = liste("[data-tour], .bas"), ici = 0;
            function sceneDe(el) {
                for (var k = 0; k < scenes.length; k++) { if (scenes[k] && scenes[k].tour === el) { return scenes[k]; } }
                return null;
            }
            function placer() {
                ecrans.forEach(function (el, k) { el.classList.toggle("est-passe", k < ici); el.classList.toggle("est-a-venir", k > ici); });
                racine.classList.toggle("au-pied", ecrans[ici] === pied);
                scenes.forEach(function (t) { if (t) { t.dedans = t.tour === ecrans[ici]; t.vue(); } });
                teinte();
            }
            /* passer à l'écran k ; etape : celle où l'on y arrive (rien = on le retrouve comme on l'a laissé) */
            function ouvrir(k, etape) {
                if (k < 0 || k >= ecrans.length) { return false; }
                var t = sceneDe(ecrans[k]);
                if (t && etape !== undefined) { if (k === ici) { t.aller(etape); } else { t.arriver(etape); } }
                if (pied && ecrans[k] === pied) { pied.scrollTop = 0; }
                ici = k;
                placer();
                return true;
            }
            function pas(vers) {
                var t = sceneDe(ecrans[ici]);
                if (t) {
                    var i = t.etape + vers;
                    if (i >= 0 && i <= t.derniere) { t.aller(i); return true; }
                }
                var suivante = sceneDe(ecrans[ici + vers]);
                return ouvrir(ici + vers, suivante ? (vers > 0 ? 0 : suivante.derniere) : undefined);
            }
            function ecranDe(el) {
                for (var k = 0; k < ecrans.length; k++) { if (el && (ecrans[k] === el || ecrans[k].contains(el))) { return k; } }
                return -1;
            }

            /* le doigt : dès qu'il a glissé de 30 px vers le haut ou le bas, on passe, une fois par geste */
            var depart = null;
            window.addEventListener("touchstart", function (e) {
                depart = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, fait: false, libre: false, vu: false } : null;
            }, { passive: true });
            window.addEventListener("touchmove", function (e) {
                var d = depart;
                if (!d || d.libre || e.touches.length !== 1) { return; }                 /* deux doigts : le zoom reste libre */
                var dx = e.touches[0].clientX - d.x, dy = e.touches[0].clientY - d.y;
                if (Math.abs(dx) + Math.abs(dy) < 6) { return; }                         /* un doigt qui tremble sur un bouton reste un toucher */
                if (racine.classList.contains("menu-ouvert")) {
                    /* menu ouvert : on ne change pas d'étape et la page ne bouge pas ; le menu défile seulement s'il dépasse l'écran */
                    var som = doc.getElementById("sommaire");
                    if (som && som.scrollHeight > som.clientHeight + 2) { d.libre = true; } else if (e.cancelable) { e.preventDefault(); }
                    return;
                }
                if (!d.vu) {
                    d.vu = true;
                    /* un pied de page plus long que l'écran défile sous le doigt ; revenu en haut, tirer vers le bas ramène à la scène */
                    var p = e.target && e.target.closest ? e.target.closest(".bas") : null;
                    if (p && p.scrollHeight > p.clientHeight + 2 && !(dy > 0 && p.scrollTop <= 0)) { d.libre = true; return; }
                }
                if (e.cancelable) { e.preventDefault(); }
                if (!d.fait && Math.abs(dy) >= 30 && Math.abs(dy) > 1.3 * Math.abs(dx)) { d.fait = true; pas(dy < 0 ? 1 : -1); }
            }, { passive: false });
            ["touchend", "touchcancel"].forEach(function (nom) {
                window.addEventListener(nom, function (e) { if (!e.touches.length) { depart = null; } }, { passive: true });
            });

            /* Au clavier ou avec un lecteur d'écran, on peut atteindre un lien d'un écran qui n'est pas affiché : on l'affiche.
               Et si le navigateur a fait défiler la page pour le montrer, on la remet en place. */
            doc.addEventListener("focusin", function (e) {
                var k = ecranDe(e.target);
                if (k >= 0 && k !== ici && !racine.classList.contains("menu-ouvert")) { ouvrir(k); }
            });
            function recaler() {
                if (window.scrollY || racine.scrollTop || doc.body.scrollTop) { window.scrollTo(0, 0); racine.scrollTop = 0; doc.body.scrollTop = 0; }
            }
            window.addEventListener("scroll", recaler, { passive: true });
            doc.body.addEventListener("scroll", recaler, { passive: true });

            /* Les images des écrans suivants sont en chargement différé, et le navigateur ne les « voit » pas approcher
               puisque la page ne défile pas : on les demande dès que la première scène est chargée. */
            var charger = function () { liste('img[loading="lazy"]').forEach(function (i) { i.loading = "eager"; }); };
            if (doc.readyState === "complete") { charger(); } else { window.addEventListener("load", charger); }

            /* une adresse qui finit par #atelier ouvre directement cet écran */
            var vise = window.location.hash.length > 1 ? ecranDe(doc.getElementById(window.location.hash.slice(1))) : -1;
            if (vise > 0) { ici = vise; }
            placer();
            recaler();
            window.requestAnimationFrame(function () {
                window.requestAnimationFrame(function () { racine.classList.add("doigt-pret"); });        /* les glissements d'écran ne s'animent qu'ensuite */
            });
            return { pas: pas, ouvrir: ouvrir, ecranDe: ecranDe };
        }());
    }

    /* un pas d'une étape, quel que soit le moyen : vrai s'il y avait où aller */
    function geste(vers) {
        if (paquet) { return paquet.pas(vers); }
        var cible = voisin(vers);
        if (cible === null) { return false; }
        mener(cible);
        return true;
    }

    /* À la souris et au clavier, un geste = une étape. Laissé à lui-même, l'aimant du navigateur ramène en arrière
       un cran de molette isolé : on mène donc la page nous-mêmes jusqu'à l'étape voisine, puis jusqu'au pied de page.
       Au doigt, la page ne défile pas : le même geste (molette, clavier) passe par le paquet d'écrans. */
    function arrets() {
        var pts = [];
        tours.forEach(function (tour) {
            var haut = tour.getBoundingClientRect().top + window.scrollY, cran = tour.querySelector(".cran");
            var p = cran ? cran.offsetHeight : window.innerHeight, n = liste(".txt", tour).length;
            for (var i = 0; i < n; i++) { pts.push(Math.round(haut + i * p)); }
        });
        var fond = Math.round(racine.scrollHeight - window.innerHeight);
        if (!pts.length || fond > pts[pts.length - 1] + 8) { pts.push(fond); }
        return pts;
    }
    function voisin(vers) {
        var y = window.scrollY, pts = arrets(), i;
        if (vers > 0) { for (i = 0; i < pts.length; i++) { if (pts[i] > y + 8) { return pts[i]; } } return null; }
        for (i = pts.length - 1; i >= 0; i--) { if (pts[i] < y - 8) { return pts[i]; } }
        return null;
    }
    if (tours.length) {
        var verrou = false, depuis = 0, relache = 0;
        var liberer = function () { verrou = false; };
        window.addEventListener("wheel", function (e) {
            if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || racine.classList.contains("menu-ouvert")) { return; }
            var age = Date.now() - depuis;
            var force = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1);
            molette = Date.now();
            /* la suite du même geste : l'élan d'un pavé tactile (de petits pas qui s'éteignent) ne compte pas pour un nouveau geste ;
               une molette qu'on continue de tourner repart au bout d'une seconde */
            if (verrou && (age < 1100 || force < 40)) {
                e.preventDefault();
                window.clearTimeout(relache);
                relache = window.setTimeout(liberer, Math.max(120, 520 - age));
                return;
            }
            if (!geste(e.deltaY > 0 ? 1 : -1)) { return; }
            e.preventDefault();
            verrou = true; depuis = Date.now();
            window.clearTimeout(relache);
            relache = window.setTimeout(liberer, 520);
        }, { passive: false });

        doc.addEventListener("keydown", function (e) {
            if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || racine.classList.contains("menu-ouvert")) { return; }
            var el = doc.activeElement, nom = el ? el.tagName : "";
            if (nom === "INPUT" || nom === "TEXTAREA" || nom === "SELECT" || (el && el.isContentEditable)) { return; }
            var espace = e.key === " " || e.key === "Spacebar";
            if (espace && (nom === "BUTTON" || nom === "A")) { return; }      /* Espace active le bouton qui a le focus */
            var vers = (e.key === "ArrowDown" || e.key === "PageDown" || (espace && !e.shiftKey)) ? 1
                : (e.key === "ArrowUp" || e.key === "PageUp" || (espace && e.shiftKey)) ? -1 : 0;
            if (!vers) { return; }
            if (!geste(vers)) { return; }
            e.preventDefault();
            molette = Date.now();
        });
    }

    /* Arrivé au pied de page, l'en-tête se retire : le pied a son logo, son menu et son numéro. */
    var piedPrevu = false;
    function voirPied() {
        piedPrevu = false;
        if (paquet) { return; }                                          /* au doigt, le paquet d'écrans le sait déjà */
        if (pied) { racine.classList.toggle("au-pied", pied.getBoundingClientRect().top < window.innerHeight - 40); }
        teinte();
    }
    window.addEventListener("scroll", function () {
        if (!piedPrevu) { piedPrevu = true; window.requestAnimationFrame(voirPied); }
    }, { passive: true });
    voirPied();

    /* « La suite » : descendre jusqu'à la scène suivante */
    doc.addEventListener("click", function (e) {
        var b = e.target.closest("[data-vers]");
        var cible = b && doc.querySelector(b.getAttribute("data-vers"));
        if (!cible) { return; }
        e.preventDefault();
        if (paquet) { paquet.ouvrir(paquet.ecranDe(cible), 0); return; }
        window.scrollTo({ top: cible.getBoundingClientRect().top + window.scrollY, behavior: calme ? "auto" : "smooth" });
    });

    /* ------------------------------------------------------------ le menu du téléphone */
    var bouton = doc.querySelector(".menu-btn"), sommaire = doc.getElementById("sommaire");
    if (bouton && sommaire) {
        var fond = liste("main, .tete, .bas");
        var ouvrir = function (oui) {
            sommaire.classList.toggle("is-ouvert", oui);
            sommaire.inert = !oui;
            bouton.setAttribute("aria-expanded", String(oui));
            racine.classList.toggle("menu-ouvert", oui);
            teinte();
            fond.forEach(function (el) { el.inert = oui; });
            if (oui) { var premier = sommaire.querySelector(".sommaire__fermer"); if (premier) { premier.focus({ preventScroll: true }); } }
            else { bouton.focus({ preventScroll: true }); }
        };
        sommaire.hidden = false; sommaire.inert = true;
        bouton.addEventListener("click", function () { ouvrir(true); });
        sommaire.addEventListener("click", function (e) {
            if (e.target.closest(".sommaire__fermer") || e.target.closest("a[aria-current]")) { e.preventDefault(); ouvrir(false); }
        });
        doc.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && sommaire.classList.contains("is-ouvert")) { ouvrir(false); }
        });
        window.addEventListener("resize", function () {
            if (sommaire.classList.contains("is-ouvert") && large(window.innerWidth, window.innerHeight)) { ouvrir(false); }
        });
    }

    /* ------------------------------------------------------------ ?mesures : ce que le téléphone mesure vraiment
       Rien ne s'affiche sans « ?mesures » à la fin de l'adresse. Avec, un petit cadre donne les hauteurs que le
       navigateur annonce : une capture d'écran suffit alors à comprendre un défaut qu'on ne voit que sur un téléphone. */
    if (/[?&]mesures\b/.test(window.location.search)) {
        var cadre = doc.createElement("pre");
        cadre.setAttribute("aria-hidden", "true");
        cadre.style.cssText = "position:" + (doigt ? "absolute" : "fixed") + ";left:8px;top:calc(var(--vu) * .44);z-index:99;margin:0;padding:6px 8px;"
            + "font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#fff;background:rgba(0,0,0,.8);border-radius:6px;pointer-events:none;white-space:pre";
        doc.body.appendChild(cadre);
        var sonde = function (h) {
            var d = doc.createElement("div");
            d.style.cssText = "position:absolute;visibility:hidden;width:1px;height:" + h;
            doc.body.appendChild(d);
            var n = d.offsetHeight;
            doc.body.removeChild(d);
            return n;
        };
        var dire = function () {
            var vv = window.visualViewport, sc = doc.querySelector(".scene"), r = sc ? sc.getBoundingClientRect() : null;
            var ios = (navigator.userAgent.match(/Version\/[\d.]+/) || [""])[0];
            cadre.textContent = [
                ios + " · doigt " + doigt,
                "fenetre " + window.innerWidth + " x " + window.innerHeight,
                "vue " + (vv ? Math.round(vv.width) + " x " + Math.round(vv.height) + " a " + Math.round(vv.offsetTop) : "?"),
                "svh " + sonde("100svh") + " · lvh " + sonde("100lvh") + " · dvh " + sonde("100dvh"),
                "page " + racine.clientHeight + " · corps " + doc.body.offsetHeight,
                "scene " + (r ? Math.round(r.top) + " > " + Math.round(r.bottom) : "?"),
                "defile " + Math.round(window.scrollY) + " / " + Math.round(racine.scrollHeight - window.innerHeight),
                "ecran " + window.screen.width + " x " + window.screen.height
            ].join("\n");
        };
        dire();
        window.setInterval(dire, 500);
    }
}());
