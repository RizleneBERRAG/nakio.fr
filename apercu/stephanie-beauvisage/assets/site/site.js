/* L'Atelier du Contact · le site. Écrit à la main, sans bibliothèque.
   Une scène reste en place pendant qu'on défile ; le défilement ne fait que choisir l'étape
   (un texte .txt par étape, un cran de défilement par étape). Où qu'on s'arrête, l'écran montre
   une étape complète. Deux sortes de scènes :
   - le bureau (data-tour="bureau") : la lumière change à chaque étape, l'agenda se remplit ;
   - le mur (data-tour="mur") : la caméra va d'un outil à l'autre.
   Chaque scène a deux images : e = en hauteur (téléphone), l = en largeur (ordinateur, téléphone couché).
   Toutes les mesures sont en fractions de l'image (planches captures/_grille-*.jpg). */
(function () {
    "use strict";
    var doc = document, racine = doc.documentElement;
    var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function large(W, H) { return W >= 900 && H >= 500; }
    function couche(W, H) { return H < 500 && W > H; }          /* téléphone couché : comme à l'ordinateur, en petit */
    function tete() { return parseFloat(window.getComputedStyle(racine).getPropertyValue("--tete")) || 66; }
    function liste(sel, dans) { return [].slice.call((dans || doc).querySelectorAll(sel)); }

    /* ------------------------------------------------------------ ce que les deux scènes ont en commun */
    function monter(tour, role) {
        var scene = tour.querySelector(".scene");
        var textes = liste(".txt", scene);
        var rail = liste(".rail button[data-aller]", scene);
        var boite = tour.querySelector(".crans");
        var t = { tour: tour, scene: scene, cam: scene.querySelector(".cam"), textes: textes, etape: -1, derniere: textes.length - 1, dedans: true };
        var dernierL = 0, dernierH = 0, attente = 0, prevu = false;

        while (boite.children.length < textes.length) { boite.appendChild(doc.createElement("div")).className = "cran"; }
        while (boite.children.length > textes.length) { boite.removeChild(boite.lastChild); }
        function pas() { return boite.firstElementChild.offsetHeight || 1; }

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
            var y = window.scrollY - tour.offsetTop, p = pas(), H = scene.clientHeight;
            t.dedans = y > -.5 * H && y < t.derniere * p + .5 * H;      /* cette scène est-elle celle qu'on regarde ? */
            montrer(Math.max(0, Math.min(t.derniere, Math.round(y / p))));
            if (role.vue) { role.vue(t); }
        }
        function aller(i) {
            i = Math.max(0, Math.min(t.derniere, i));
            window.scrollTo({ top: tour.offsetTop + i * pas(), behavior: calme ? "auto" : "smooth" });
        }

        window.addEventListener("scroll", function () {
            if (prevu) { return; }
            prevu = true;
            window.requestAnimationFrame(function () { prevu = false; try { lire(); } catch (e) { /* jamais bloquant */ } });
        }, { passive: true });

        /* La barre de Safari qui se replie déclenche « resize » pendant qu'on défile : on ne recadre
           sans transition que si la taille change vraiment. */
        window.addEventListener("resize", function () {
            var W = scene.clientWidth, H = scene.clientHeight;
            if (W === dernierL && Math.abs(H - dernierH) < 2) { return; }
            var seulementBarre = W === dernierL && Math.abs(H - dernierH) < 130;
            dernierL = W; dernierH = H;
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
        dernierL = scene.clientWidth; dernierH = scene.clientHeight;
        lire();
        if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(function () { role.cadrer(t, Math.max(0, t.etape)); }); }
        window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () { scene.classList.remove("sans-anim"); });
        });
        return t;
    }

    /* ------------------------------------------------------------ le bureau */
    var BUREAU = {
        images: { e: [1520, 3267], l: [2688, 1596] },
        centre: { e: [.5, 1], l: [.6, .5] },                  /* en hauteur : on garde le bas, là où est l'agenda */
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

        monter(tour, {
            montrer: function (t, i) {
                scene.setAttribute("data-lumiere", t.textes[i].getAttribute("data-lumiere") || "aube");
                lignes.forEach(function (l) { l.classList.toggle("est-ecrit", Number(l.getAttribute("data-des")) <= i); });
            },
            vue: function (t) {
                var nuit = t.dedans && scene.getAttribute("data-lumiere") === "nuit";
                if (nuit) { doc.body.setAttribute("data-nuit", ""); } else { doc.body.removeAttribute("data-nuit"); }
            },
            cadrer: function (t, i) {
                var W = scene.clientWidth, H = scene.clientHeight, lg = large(W, H) || couche(W, H), m = lg ? "l" : "e";
                var dim = D.images[m], BW = 1000, BH = 1000 * dim[1] / dim[0];
                t.cam.style.width = BW + "px"; t.cam.style.height = BH + "px";
                var s = Math.max(W / BW, H / BH) * (1 + .012 * i);       /* la caméra s'approche à peine, au fil des étapes */
                var tx = W / 2 - s * BW * D.centre[m][0], ty = H / 2 - s * BH * D.centre[m][1];
                tx = Math.min(0, Math.max(W - s * BW, tx));
                ty = Math.min(0, Math.max(H - s * BH, ty));
                t.cam.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";

                feuilles.forEach(function (f) {
                    var p = D.pages[m][f.getAttribute("data-page")];
                    f.style.left = (p[0] * BW) + "px"; f.style.top = (p[1] * BH) + "px"; f.style.width = (p[2] * BW) + "px";
                    f.style.transform = "rotate(" + p[3] + "deg)";
                    f.style.setProperty("--corps", p[4] + "px"); f.style.setProperty("--inter", p[5] + "px");
                });
                jour.style.setProperty("--lx", (tx + s * BW * D.lampe[m][0]).toFixed(0) + "px");
                jour.style.setProperty("--ly", (ty + s * BH * D.lampe[m][1]).toFixed(0) + "px");
                jour.style.setProperty("--lr", (s * BW * D.rayon[m] * 1.08).toFixed(0) + "px");
                jour.style.setProperty("--hx", (tx + s * BW * D.halo[m][0]).toFixed(0) + "px");
                jour.style.setProperty("--hy", (ty + s * BH * D.halo[m][1]).toFixed(0) + "px");

                var f = t.fiche();
                /* le voile du texte descend au moins jusqu'à 27 % de l'écran : le haut de l'image en hauteur est une rallonge */
                if (f) { scene.style.setProperty("--txt-bas", Math.max(f.offsetTop + f.offsetHeight, lg ? 0 : H * .27).toFixed(0) + "px"); }
            }
        });
    }

    /* ------------------------------------------------------------ le mur d'outils */
    var MUR = {
        images: { e: [2160, 3840], l: [3840, 2160] },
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

        monter(tour, {
            montrer: function (t, i) {
                notes.forEach(function (n) { n.classList.toggle("is-on", Number(n.getAttribute("data-pour")) === i); });
            },
            cadrer: function (t, i) {
                var W = scene.clientWidth, H = scene.clientHeight, lg = large(W, H), cc = !lg && couche(W, H), m = (lg || cc) ? "l" : "e";
                var actif = t.textes[i], vue = D.vues[actif.getAttribute("data-vue")];
                scene.setAttribute("data-cote", (lg || cc) ? (actif.getAttribute("data-cote") || "g") : "g");   /* avant de mesurer le texte */
                var dim = D.images[m], BW = 1000, BH = 1000 * dim[1] / dim[0];
                t.cam.style.width = BW + "px"; t.cam.style.height = BH + "px";
                var couvre = Math.max(W / BW, H / BH), s, tx, ty, f = t.fiche();

                scene.style.setProperty("--txt-h", (f ? f.offsetHeight + 20 : 190) + "px");
                if (!vue) {
                    var haut = actif.querySelector(".txt__haut");
                    scene.style.setProperty("--haut-h", ((haut ? haut.offsetHeight : 120) + tete() + 12) + "px");
                    s = couvre;
                    tx = W / 2 - s * BW * D.centre[m][0];
                    ty = H / 2 - s * BH * D.centre[m][1];
                } else {
                    var r = vue[m], c = cadre(t, W, H, lg, cc);
                    s = Math.max(couvre, Math.min(c.w / ((r[2] - r[0]) * BW), c.h / ((r[3] - r[1]) * BH)));
                    tx = c.x + c.w / 2 - s * BW * (r[0] + r[2]) / 2;
                    ty = c.y + c.h / 2 - s * BH * (r[1] + r[3]) / 2;
                }
                /* Le mur couvre toujours tout l'écran visible. Aux arrêts, son bord peut s'arrêter sous la partie
                   opaque du voile du texte : c'est ce qui permet d'amener à l'écran un outil accroché au bord du mur. */
                var dessous = 0, aGauche = 0, aDroite = 0;
                if (vue) {
                    if (lg || cc) {
                        var part = W * (lg ? .30 : .40) - 4;
                        if (scene.getAttribute("data-cote") === "d") { aDroite = part; } else { aGauche = part; }
                    } else { dessous = f ? f.offsetHeight + 20 : 0; }
                }
                tx = Math.min(aGauche, Math.max(W - s * BW - aDroite, tx));
                ty = Math.min(0, Math.max(H - s * BH - dessous, ty));
                t.cam.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";

                function poser(el, p) {
                    el.style.transform = "translate3d(" + (tx + s * BW * p[0]).toFixed(1) + "px," + (ty + s * BH * p[1]).toFixed(1) + "px,0)";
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

    liste("[data-tour]").forEach(function (tour) {
        try { (tour.getAttribute("data-tour") === "mur" ? mur : bureau)(tour); } catch (e) { /* la page reste lisible */ }
    });

    /* D'une scène à la suivante, il y a un écran entier à parcourir, plus qu'entre deux étapes : l'aimant du
       navigateur ne suffit pas toujours. Si le défilement s'arrête en chemin, on finit le passage dans le sens du geste. */
    var tours = liste("[data-tour]");
    var dernierY = window.scrollY, sens = 1, attente = 0, doigt = false, molette = 0;
    function mener(y) { window.scrollTo({ top: y, behavior: calme ? "auto" : "smooth" }); }
    function finir() {
        if (doigt || Date.now() - molette < 900) { return; }
        var y = window.scrollY, H = window.innerHeight;
        for (var i = 1; i < tours.length; i++) {
            var arrivee = tours[i].getBoundingClientRect().top + y, depart = arrivee - H;
            if (y > depart + 12 && y < arrivee - 12) { mener(sens > 0 ? arrivee : depart); return; }
        }
    }
    function prevoir() { window.clearTimeout(attente); attente = window.setTimeout(finir, 140); }
    if (tours.length > 1) {
        window.addEventListener("scroll", function () {
            var y = window.scrollY;
            if (y !== dernierY) { sens = y > dernierY ? 1 : -1; dernierY = y; }
            prevoir();
        }, { passive: true });
        window.addEventListener("touchstart", function () { doigt = true; window.clearTimeout(attente); }, { passive: true });
        ["touchend", "touchcancel"].forEach(function (nom) {
            window.addEventListener(nom, function (e) { doigt = e.touches.length > 0; if (!doigt) { prevoir(); } }, { passive: true });
        });
    }

    /* À la souris et au clavier, un geste = une étape. Laissé à lui-même, l'aimant du navigateur ramène en arrière
       un cran de molette isolé : on mène donc la page nous-mêmes jusqu'à l'étape voisine, puis jusqu'au pied de page.
       Le doigt, lui, garde le défilement du téléphone. */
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
            var cible = voisin(e.deltaY > 0 ? 1 : -1);
            if (cible === null) { return; }
            e.preventDefault();
            verrou = true; depuis = Date.now();
            mener(cible);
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
            var cible = voisin(vers);
            if (cible === null) { return; }
            e.preventDefault();
            molette = Date.now();
            mener(cible);
        });
    }

    /* Arrivé au pied de page, l'en-tête se retire : le pied a son logo, son menu et son numéro. */
    var pied = doc.querySelector(".bas"), piedPrevu = false;
    function voirPied() {
        piedPrevu = false;
        if (pied) { racine.classList.toggle("au-pied", pied.getBoundingClientRect().top < window.innerHeight - 40); }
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
}());
