/* HAMELEC · aperçu, version 7 « La machine et la lampe », reprise. Écrit à la main, sans bibliothèque.
   Une scène reste en place pendant qu'on défile. Le défilement ne fait que choisir l'étape ; la caméra y va
   toute seule, en une transition : où qu'on s'arrête, l'écran montre une étape complète.
   - la machine (accueil)       : 0 = la machine entière, 1 à 4 = un arrêt par compétence ;
   - la lampe (page Prestations) : 0 = l'atelier dans le noir, 1 à 4 = un arrêt par situation, 5 = la lumière revient ;
   - la lampe sur l'accueil      : un seul écran, la lampe passe d'une situation à l'autre ou suit le doigt.
   Le menu, la fin de chaque page et la page Contact sont dans le noir : une lampe y suit le doigt ou la souris. */
(function () {
    "use strict";
    var doc = document;
    var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var tous = function (s, c) { return [].slice.call((c || doc).querySelectorAll(s)); };
    var borne = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    var BW = 1600, BH = 900;                 /* la taille d'une image dans sa scène, avant zoom */
    var auDefilement = [];                   /* à refaire à chaque défilement */
    var auRedim = [];                        /* à refaire quand la fenêtre change de taille */
    /* Sur un écran tactile, le doigt passe par les événements « touch » : ils continuent pendant que la page défile,
       alors qu'un événement « pointer » est annulé dès que le navigateur prend le geste (c'est le cas dans Safari). */
    var tactile = "ontouchstart" in window;
    /* La mise en page large (texte à côté de l'image) demande un écran large et assez haut : un téléphone tenu à
       l'horizontale garde la mise en page étroite. La même condition est écrite dans la feuille de style. */
    var LARGE = window.matchMedia("(min-width: 900px) and (min-height: 500px)");
    var auDoigt = function (e) { return tactile && e.pointerType === "touch"; };
    /* où commence et où finit un bloc dans sa scène, en pixels depuis le haut de la scène */
    function hautDe(el, scene) { return el.getBoundingClientRect().top - scene.getBoundingClientRect().top; }
    function basDe(el, scene) { return el.getBoundingClientRect().bottom - scene.getBoundingClientRect().top; }

    /* --------------------- une lampe dans un bloc sombre : elle suit le doigt ou la souris, puis rentre à sa place */
    function lanterne(bloc, ajuste, place) {
        var noir = bloc.querySelector(".noir");
        var fixe = { x: parseFloat(bloc.getAttribute("data-lx")) || .5, y: parseFloat(bloc.getAttribute("data-ly")) || .5 };
        var repos = fixe;
        var ici = null, cible = null, tourne = false;
        function dire() {
            noir.style.setProperty("--lx", ici.x.toFixed(1) + "px");
            noir.style.setProperty("--ly", ici.y.toFixed(1) + "px");
        }
        function image() {
            ici.x += (cible.x - ici.x) * .14;
            ici.y += (cible.y - ici.y) * .14;
            dire();
            if (Math.abs(cible.x - ici.x) + Math.abs(cible.y - ici.y) > .6) { window.requestAnimationFrame(image); } else { tourne = false; }
        }
        /* la lampe à sa place de repos, tout de suite */
        function poser() {
            repos = place ? place(bloc.clientWidth, bloc.clientHeight) : fixe;
            ici = { x: repos.x * bloc.clientWidth, y: repos.y * bloc.clientHeight };
            cible = { x: ici.x, y: ici.y };
            dire();
        }
        function vers(x, y) {
            if (!ici) { poser(); }
            cible = { x: x, y: y };
            if (calme) { ici = { x: x, y: y }; dire(); return; }
            if (!tourne) { tourne = true; window.requestAnimationFrame(image); }
        }
        function suivre(e) {
            var r = bloc.getBoundingClientRect();
            var p = { x: e.clientX - r.left, y: e.clientY - r.top };
            if (ajuste) { p = ajuste(p, r); }
            vers(p.x, p.y);
        }
        function rentrer() { vers(repos.x * bloc.clientWidth, repos.y * bloc.clientHeight); }
        bloc.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") { suivre(e); } });
        bloc.addEventListener("pointerdown", function (e) { if (!auDoigt(e)) { suivre(e); } });
        ["pointerleave", "pointercancel"].forEach(function (n) {
            bloc.addEventListener(n, function (e) { if (!auDoigt(e)) { rentrer(); } });
        });
        if (tactile) {
            ["touchstart", "touchmove"].forEach(function (n) {
                bloc.addEventListener(n, function (e) { if (e.touches[0]) { suivre(e.touches[0]); } }, { passive: true });
            });
            ["touchend", "touchcancel"].forEach(function (n) { bloc.addEventListener(n, rentrer, { passive: true }); });
        }
        /* si la fenêtre change de taille, la lampe revient à sa place */
        auRedim.push(function () { if (ici) { poser(); } });
        return { vers: vers, poser: poser };
    }

    /* ------------------------------------------------------------ le menu */
    var burger = doc.querySelector(".burger");
    var menu = doc.getElementById("menu");
    var regler = null;
    function ouvrir(oui) {
        if (oui && regler) { regler(); }
        menu.classList.toggle("is-ouvert", oui);
        menu.inert = !oui;
        burger.setAttribute("aria-expanded", oui ? "true" : "false");
        doc.body.classList.toggle("menu-ouvert", oui);
        var img = oui && menu.querySelector("img[data-src]");      /* l'image de l'atelier n'est chargée qu'à la première ouverture */
        if (img) { img.src = img.getAttribute("data-src"); img.removeAttribute("data-src"); }
    }
    if (burger && menu) {
        menu.inert = true;
        /* Dans le menu, la lampe ne passe pas sur les mots. Écran large : elle reste à leur droite et éclaire l'atelier
           à côté de celui qu'on survole. Écran étroit : elle reste dessous. */
        var sous = 0, rayon = 0;                 /* écran étroit : où finissent les mots, et la taille de la lampe */
        var lampeMenu = lanterne(menu, function (p, r) {
            if (LARGE.matches) { return { x: Math.max(p.x, r.width * .66), y: p.y }; }
            return { x: borne(p.x, r.width * .2, r.width * .8), y: Math.max(p.y, sous + rayon * .5) };
        }, function (W, H) { return LARGE.matches ? { x: .72, y: .5 } : { x: .5, y: (sous + H) / 2 / H }; });
        /* à l'ouverture : sur un écran étroit, l'atelier et la lampe prennent la place qui reste sous les mots */
        regler = function () {
            var r = menu.getBoundingClientRect();
            var dernier = menu.querySelector(".menu__bas");
            if (window.getComputedStyle(dernier).display === "none") { dernier = menu.querySelector(".menu__nav"); }
            sous = dernier.getBoundingClientRect().bottom - r.top + 12;
            rayon = LARGE.matches ? 280 : borne(Math.round((r.height - sous) * .5), 70, 260);
            var haute = Math.max(520, rayon * 2.4);
            menu.style.setProperty("--mh", Math.round(sous) + "px");
            menu.style.setProperty("--mi", Math.round(haute) + "px");
            menu.style.setProperty("--my", Math.round((sous + r.height) / 2 - haute * .48) + "px");
            menu.querySelector(".noir").style.setProperty("--lr", rayon + "px");
            lampeMenu.poser();
        };
        auRedim.push(function () { if (menu.classList.contains("is-ouvert")) { regler(); } });
        burger.addEventListener("click", function () { ouvrir(!menu.classList.contains("is-ouvert")); });
        menu.addEventListener("click", function (e) { if (e.target.closest("a")) { ouvrir(false); } });
        doc.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && menu.classList.contains("is-ouvert")) { ouvrir(false); burger.focus(); }
        });
        tous(".menu__nav a", menu).forEach(function (a) {
            a.addEventListener("focus", function () {
                var r = menu.getBoundingClientRect(), l = a.getBoundingClientRect();
                if (LARGE.matches) { lampeMenu.vers(r.width * .66, l.top - r.top + l.height / 2); }
            });
        });
    }
    tous(".fin[data-lampe], .contact[data-lampe]").forEach(function (b) { lanterne(b); });

    /* ------------------------------------------- ce que les scènes à étapes ont en commun */
    function tour(el, derniere, quand) {
        var scene = el.querySelector(".scene");
        var textes = tous(".txt", scene);
        var rail = tous(".rail button[data-aller]", scene);
        var cran = el.querySelector(".cran");
        var etape = -1;
        function pas() { return cran.offsetHeight || 1; }
        function montrer(i) {
            if (i === etape) { return; }
            etape = i;
            scene.setAttribute("data-etape", String(i));
            textes.forEach(function (t) {
                var on = Number(t.getAttribute("data-pour")) === i;
                t.classList.toggle("is-on", on);
                t.inert = !on;
            });
            rail.forEach(function (b) { b.classList.toggle("is-on", Number(b.getAttribute("data-aller")) === i); });
            quand(i);
        }
        function lire() { montrer(borne(Math.round((window.scrollY - el.offsetTop) / pas()), 0, derniere)); }
        /* après le dernier arrêt, « suite » mène à ce qui vient sous la scène */
        function aller(i) {
            var haut = i > derniere ? el.offsetTop + el.offsetHeight : el.offsetTop + Math.max(0, i) * pas();
            window.scrollTo({ top: haut, behavior: calme ? "auto" : "smooth" });
        }
        scene.addEventListener("click", function (e) {
            var b = e.target.closest("[data-aller], [data-suite]");
            if (b) { aller(b.hasAttribute("data-suite") ? etape + 1 : Number(b.getAttribute("data-aller"))); }
        });
        auDefilement.push(lire);
        return { scene: scene, lire: lire, etape: function () { return etape; } };
    }

    /* ============================================================ la machine */
    tous("[data-tour='machine']").forEach(function (el) {
        var scene = el.querySelector(".scene");
        var cam = scene.querySelector(".cam");
        var reperes = tous(".reperes > *", scene);
        var textes = tous(".txt", scene);
        /* où se place le texte de chaque étape sur un écran large : écrit dans la page (data-pose) */
        var POSES = textes.map(function (t) { return t.getAttribute("data-pose") || "g"; });
        /* Ce que la caméra regarde à chaque étape : un rectangle de l'image (x0, y0, x1, y1, de 0 à 1).
           l = écran large, e = écran étroit (téléphone, tablette debout). */
        var VUES = [
            { l: [0, .03, 1, .97], e: [0, .03, 1, .97] },
            { l: [.0, .07, .31, .68], e: [.005, .1, .29, .64] },
            { l: [.27, .36, .75, .8], e: [.33, .37, .68, .79] },
            { l: [.44, .02, .83, .47], e: [.47, .03, .83, .45] },
            { l: [.77, .06, 1, .7], e: [.775, .08, 1, .66] }
        ];
        /* La partie de l'écran où la caméra pose ce rectangle : la place que le texte laisse, mesurée dans la page,
           pour que cela tienne aussi sur un écran court (un téléphone dont le navigateur montre ses barres). */
        function cadre(i, W, H, large) {
            var haut = large ? 84 : 64;
            var t = textes[i], f;
            if (large) {
                scene.classList.remove("serre");
                if (i === 0) {
                    var sous = basDe(t.querySelector(".titre"), scene) + 64;      /* la machine commence sous le titre, étiquettes comprises */
                    return { x: W * .2, y: sous, w: W * .785, h: Math.max(160, H - 40 - sous) };
                }
                if (POSES[i] === "bas") {
                    f = hautDe(t.querySelector(".fiche"), scene);
                    scene.style.setProperty("--vb", Math.round(H - f + 14) + "px");
                    return { x: W * .1, y: haut, w: W * .8, h: Math.max(120, f - 46 - haut) };
                }
                if (POSES[i] === "d") { return { x: 60, y: haut + 16, w: W * .59 - 60, h: H - haut - 76 }; }
                return { x: W * .41, y: haut + 16, w: W * .59 - 60, h: H - haut - 76 };
            }
            if (i === 0) {
                var y0 = basDe(t.querySelector(".txt__haut"), scene) + 50;     /* la place des étiquettes au-dessus de la machine */
                var reste = hautDe(t.querySelector(".actions"), scene) - 44 - y0;
                var serre = reste < 130;                /* trop peu de place (téléphone couché) : les points restent, sans leur nom */
                scene.classList.toggle("serre", serre);
                if (serre) { return { x: W * .3, y: y0 - 38, w: W * .68, h: Math.max(80, H - 14 - y0 + 38) }; }
                return { x: 8, y: y0, w: W - 16, h: Math.max(80, reste) };
            }
            f = hautDe(t.querySelector(".fiche"), scene);
            scene.style.setProperty("--vb", Math.round(H - f + 10) + "px");
            return { x: 14, y: haut + 22, w: W - 28, h: Math.max(80, f - 64 - haut - 22) };
        }
        function cadrer(i) {
            var W = scene.clientWidth, H = scene.clientHeight;
            var large = LARGE.matches;
            var r = VUES[i][large ? "l" : "e"];
            var c = cadre(i, W, H, large);
            var s = Math.min(c.w / ((r[2] - r[0]) * BW), c.h / ((r[3] - r[1]) * BH));
            var tx = c.x + c.w / 2 - s * BW * (r[0] + r[2]) / 2;
            var ty = c.y + c.h / 2 - s * BH * (r[1] + r[3]) / 2;
            scene.setAttribute("data-pose", POSES[i]);
            cam.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";
            reperes.forEach(function (p) {
                var x = tx + s * BW * parseFloat(p.getAttribute("data-x"));
                var y = ty + s * BH * parseFloat(p.getAttribute("data-y"));
                p.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
            });
        }
        var t = tour(el, 4, cadrer);
        auRedim.push(function () { cadrer(Math.max(0, t.etape())); });
        scene.classList.add("sans-anim");
        t.lire();
    });

    /* ============================================================== la lampe */
    /* vitrine = l'écran de l'accueil (pas d'étapes au défilement) ; sinon la ronde entière de la page Prestations */
    function atelier(el, vitrine) {
        var scene = el.querySelector(".scene");
        var cam = scene.querySelector(".cam");
        var noir = scene.querySelector(".noir");
        var DERNIERE = 5;
        /* data-y : la hauteur du point sur un écran large ; data-ye : sur un écran étroit, où le haut de l'écran est pris par le texte. */
        var PT = tous(".pt", scene).map(function (p) {
            return { el: p, x: parseFloat(p.getAttribute("data-x")), yl: parseFloat(p.getAttribute("data-y")), ye: parseFloat(p.getAttribute("data-ye")), y: 0, vu: false };
        });
        /* Où regarder pour chaque situation (de 0 à 1 dans l'image). */
        var ZONES = [null, { x: .147, y: .42 }, { x: .4, y: .565 }, { x: .68, y: .4 }, { x: .82, y: .38 }];
        var liens = tous("[data-zone]", scene);  /* l'accueil : les quatre situations, sous la lampe */
        var textes = tous(".txt", scene);
        var libre = { y0: 0, y1: 0 };            /* la place que les textes laissent à l'atelier, du haut (y0) au bas (y1) */

        var W = 0, H = 0, large = false;
        var s = 1, tx = 0, ty = 0;               /* la caméra : translate(tx, ty) scale(s) */
        var lampe = { x: 0, y: 0 }, rayon = 150;
        var doigt = { x: 0, y: 0, pose: false };
        var geste = -1e9;                        /* l'heure du dernier geste */
        var sens = -1;                           /* la ronde automatique : vers la droite d'abord */
        var avant = 0, tourne = false, visible = true;
        var t = null;
        var vue = 1, force = 0, depuis = 0, allume = -1;   /* l'accueil : la situation montrée, celle qu'on survole, depuis quand, celle qui est éclairée */
        function ou() { return vitrine ? vue : (t ? t.etape() : 0); }

        function mesurer() {
            W = scene.clientWidth; H = scene.clientHeight; large = LARGE.matches;
            PT.forEach(function (p) { p.y = large ? p.yl : p.ye; });
        }
        /* La place libre d'une étape, mesurée dans la page : les voiles noirs s'arrêtent où les textes finissent
           (--vh depuis le haut, --vb depuis le bas) et la lampe prend la taille qui convient. */
        function place(i) {
            var y0 = large ? 84 : 64, y1 = H, t = textes[i];
            if (vitrine) {
                y0 = basDe(scene.querySelector(".vitrine__haut"), scene);
                y1 = hautDe(scene.querySelector(".vitrine__bas"), scene);
            } else if (!large && i === 0) {
                y0 = basDe(t.querySelector(".txt__haut"), scene);
                y1 = hautDe(t.querySelector(".txt__bas"), scene);
            } else if (!large) {
                y1 = hautDe(t.querySelector(".fiche"), scene);
            }
            libre = { y0: y0, y1: Math.max(y1, y0 + 60) };
            if (!vitrine) { scene.classList.toggle("serre", !large && y1 - y0 < 110); }      /* téléphone couché : pas de nom sur les points */
            scene.style.setProperty("--vh", Math.round(y0 + 8) + "px");
            scene.style.setProperty("--vb", Math.round(H - y1 + 8) + "px");
            rayon = large ? (vitrine ? borne(Math.round((libre.y1 - libre.y0) * .56), 130, 220) : 250) : borne(Math.round((libre.y1 - libre.y0) * .56), 105, Math.max(150, Math.round(W * .26)));
            noir.style.setProperty("--lr", rayon + "px");
        }
        function poser() {
            cam.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";
            PT.forEach(function (p) {
                p.el.style.transform = "translate3d(" + (tx + s * BW * p.x).toFixed(1) + "px," + (ty + s * BH * p.y).toFixed(1) + "px,0)";
            });
        }
        /* La caméra d'une étape. À l'accueil et à la fin, l'image couvre l'écran ; à un arrêt, elle se cale sur sa zone. */
        function viser(i) {
            var base = Math.max(W / BW, H / BH);
            var z = ZONES[i];
            place(i);
            var milieu = (libre.y0 + libre.y1) / 2;
            if (vitrine) {
                if (large) {
                    /* sur un écran large on voit toute la ligne : seule la lampe se déplace */
                    s = base; tx = (W - s * BW) / 2;
                    ty = borne(milieu - s * BH * .47, H - s * BH, 0);
                } else {
                    s = base * 1.25;
                    tx = borne(W / 2 - s * BW * z.x, W - s * BW, 0);
                    ty = borne(milieu - s * BH * z.y, H - s * BH, 0);
                }
            } else if (z) {
                s = base * (large ? 1.12 : 1.45);
                var ax = large ? (z.x < .5 ? .36 : .64) * W : W / 2;
                tx = borne(ax - s * BW * z.x, W - s * BW, 0);
                ty = borne((large ? H * .5 : milieu) - s * BH * z.y, H - s * BH, 0);
                scene.setAttribute("data-pose", z.x < .5 ? "d" : "g");
            } else if (i === DERNIERE && !large) {
                /* la fin sur un écran étroit : la carte prend le bas, on remonte la ligne dans le haut de l'écran */
                s = base * 1.3;
                tx = borne(W / 2 - s * BW * .56, W - s * BW, 0);
                ty = borne(milieu - s * BH * .42, H - s * BH, 0);
                scene.setAttribute("data-pose", "fin");
            } else {
                s = base;
                tx = borne(W / 2 - s * BW * (i === 0 ? .4 : .5), W - s * BW, 0);
                ty = (H - s * BH) / 2;
                scene.setAttribute("data-pose", i === 0 ? "intro" : "fin");
            }
            poser();
        }
        function choisir(i) { vue = i; depuis = performance.now(); viser(i); }

        function image(h) {
            var maintenant = h / 1000;
            var dt = Math.min(.05, (h - avant) / 1000 || 0);
            avant = h;
            var actif = h - geste < 2200;
            var cx, cy, i;

            /* sur l'accueil, sans geste, la lampe passe d'une situation à la suivante */
            if (vitrine && !calme && !actif && !force && h - depuis > 3600) { choisir(vue % 4 + 1); }
            var etape = ou();

            if (!vitrine && etape === 0 && !calme) {
                /* Au début de la ronde, sur un écran étroit, la caméra longe la ligne : seule, ou poussée par le doigt près d'un bord. */
                var min = W - s * BW;
                if (min < -2) {
                    if (actif && doigt.pose) {
                        if (doigt.x < W * .22) { tx += (1 - doigt.x / (W * .22)) * 420 * dt; }
                        else if (doigt.x > W * .78) { tx -= ((doigt.x - W * .78) / (W * .22)) * 420 * dt; }
                    } else if (!actif) {
                        var reste = sens < 0 ? tx - min : -tx;
                        tx += sens * 46 * dt * borne(reste / 90, .12, 1);
                        if (reste < 1.5) { sens = -sens; }
                    }
                    tx = borne(tx, min, 0);
                    poser();
                }
            }

            if (actif) { cx = doigt.x; cy = doigt.y; }
            else if (ZONES[etape]) {
                cx = tx + s * BW * ZONES[etape].x + Math.sin(maintenant * 1.3) * 12;
                cy = ty + s * BH * ZONES[etape].y + Math.cos(maintenant * 1.7) * 10;
            } else if (large) {
                cx = W * (.63 + .27 * Math.sin(maintenant * .33));
                cy = H * (.5 + .13 * Math.sin(maintenant * .71 + 1));
            } else {
                cx = W * (.5 + .17 * Math.sin(maintenant * .6));
                cy = (libre.y0 + libre.y1) / 2 + (libre.y1 - libre.y0) * .1 * Math.sin(maintenant * .9 + 1);
            }
            var k = calme ? 1 : (actif ? .2 : (ZONES[etape] ? .07 : .045));
            lampe.x += (cx - lampe.x) * k;
            lampe.y += (cy - lampe.y) * k;
            noir.style.setProperty("--lx", lampe.x.toFixed(1) + "px");
            noir.style.setProperty("--ly", lampe.y.toFixed(1) + "px");

            if (vitrine) {
                /* le nom de la situation s'allume quand la lampe éclaire son coin de l'atelier */
                var pres = 0;
                for (i = 1; i <= 4; i++) {
                    var ex = tx + s * BW * ZONES[i].x - lampe.x, ey = ty + s * BH * ZONES[i].y - lampe.y;
                    if (ex * ex + ey * ey < rayon * rayon * .36) { pres = i; }
                }
                if (pres !== allume) {
                    allume = pres;
                    liens.forEach(function (l) { l.classList.toggle("is-on", Number(l.getAttribute("data-zone")) === pres); });
                }
            } else if (etape === 0) {
                PT.forEach(function (p) {
                    if (p.vu) { return; }
                    var dx = tx + s * BW * p.x - lampe.x, dy = ty + s * BH * p.y - lampe.y;
                    if (dx * dx + dy * dy < rayon * rayon * .42) { p.vu = true; p.el.classList.add("vu"); }
                });
            }
            if ((vitrine || etape !== DERNIERE) && visible) { window.requestAnimationFrame(image); } else { tourne = false; }
        }
        function lancer() {
            if (!tourne && visible && (vitrine || ou() !== DERNIERE)) { tourne = true; avant = performance.now(); window.requestAnimationFrame(image); }
        }

        /* La lampe ne suit le doigt ou la souris que là où il y a quelque chose à éclairer : pas sous les textes,
           pas sur un bouton. Sinon un simple appui sur « suite » l'emmènerait dans le noir. */
        function eclairable(x, y) {
            if (vitrine || !large) { return y > libre.y0 && y < libre.y1; }
            if (ou() === 0) { return x > W * .27; }
            return scene.getAttribute("data-pose") === "d" ? x < W * .66 : x > W * .34;
        }
        function suivre(e) {
            if (e.target.closest && e.target.closest("button, a")) { return; }
            var r = scene.getBoundingClientRect();
            var x = e.clientX - r.left, y = e.clientY - r.top;
            if (!eclairable(x, y)) { return; }
            doigt.x = x; doigt.y = y;
            geste = performance.now();
        }
        scene.addEventListener("pointermove", function (e) { if (!auDoigt(e) && (e.pointerType !== "touch" || doigt.pose)) { suivre(e); } });
        scene.addEventListener("pointerdown", function (e) { if (!auDoigt(e)) { doigt.pose = true; suivre(e); } });
        ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) {
            scene.addEventListener(n, function (e) {
                if (!auDoigt(e) && (e.pointerType === "touch" || n !== "pointerleave")) { doigt.pose = false; }
            });
        });
        if (tactile) {
            /* le doigt : la lampe le suit même pendant que la page défile sous lui. Dans la ronde, un coup de pouce qui
               change d'étape n'est plus suivi (doigt.passe) : la lampe rejoint tout de suite la zone du nouvel arrêt. */
            scene.addEventListener("touchstart", function (e) { doigt.pose = true; doigt.passe = false; suivre(e.touches[0]); }, { passive: true });
            scene.addEventListener("touchmove", function (e) { if (!doigt.passe && e.touches[0]) { suivre(e.touches[0]); } }, { passive: true });
            ["touchend", "touchcancel"].forEach(function (n) {
                scene.addEventListener(n, function () { doigt.pose = false; }, { passive: true });
            });
        }
        scene.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { doigt.pose = true; } });

        mesurer();
        place(0);
        lampe.x = W * (large ? .63 : .5); lampe.y = (libre.y0 + libre.y1) / 2;
        if (vitrine) {
            /* survoler ou atteindre au clavier une situation y envoie la lampe */
            liens.forEach(function (l) {
                var i = Number(l.getAttribute("data-zone"));
                var prendre = function () { force = i; geste = -1e9; choisir(i); };
                var rendre = function () { force = 0; depuis = performance.now(); };
                l.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" && force !== i) { prendre(); } });
                l.addEventListener("pointerleave", rendre);
                l.addEventListener("focus", prendre);
                l.addEventListener("blur", rendre);
            });
            choisir(1);
            auRedim.push(function () { mesurer(); viser(vue); });
        } else {
            t = tour(el, DERNIERE, function (i) {
                geste = -1e9;                        /* à chaque étape, la lampe repart d'elle-même vers sa zone */
                doigt.passe = true;
                scene.classList.toggle("libre", i === 0);
                if (i === DERNIERE) { PT.forEach(function (p) { p.vu = true; p.el.classList.add("vu"); }); }
                viser(i);
                lancer();
            });
            auRedim.push(function () { mesurer(); viser(Math.max(0, ou())); });
        }
        if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (es) { visible = es[0].isIntersecting; lancer(); }).observe(scene);
        }
        doc.addEventListener("visibilitychange", function () { visible = !doc.hidden; lancer(); });
        scene.classList.add("sans-anim");
        if (t) { t.lire(); }
        lancer();
    }
    tous("[data-tour='lampe']").forEach(function (el) { atelier(el, false); });
    tous("[data-vitrine='lampe']").forEach(function (el) { atelier(el, true); });

    /* ------------------------------------------------ défilement, taille, liens directs */
    var scenes = tous(".scene");
    var prevu = false;
    window.addEventListener("scroll", function () {
        if (prevu) { return; }
        prevu = true;
        window.requestAnimationFrame(function () { prevu = false; auDefilement.forEach(function (f) { f(); }); });
    }, { passive: true });
    var attente = 0;
    function recaler() {
        scenes.forEach(function (sc) { sc.classList.add("sans-anim"); });
        auRedim.forEach(function (f) { f(); });
        window.clearTimeout(attente);
        attente = window.setTimeout(function () { scenes.forEach(function (sc) { sc.classList.remove("sans-anim"); }); }, 120);
    }
    /* Sur un téléphone, la barre du navigateur qui se replie pendant qu'on défile déclenche aussi « resize ». Les scènes
       ont la hauteur du petit écran (100svh), qui ne change pas à ce moment-là : on ne remesure que si cette taille
       change, sinon le premier mouvement de caméra serait coupé net. Le menu, lui, suit la hauteur visible. */
    var sonde = doc.createElement("div");
    sonde.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
    doc.body.appendChild(sonde);
    var taille = function () { return doc.documentElement.clientWidth + "x" + sonde.offsetHeight + (LARGE.matches ? "L" : "E"); };
    var mesuree = taille();
    window.addEventListener("resize", function () {
        if (regler && menu.classList.contains("is-ouvert")) { regler(); }
        var maintenant = taille();
        if (maintenant === mesuree) { return; }
        mesuree = maintenant;
        recaler();
    });
    /* les textes changent de hauteur quand leur police arrive : on remesure */
    if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(recaler); }
    /* premier affichage : sans transition, puis on les rend */
    window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () { scenes.forEach(function (sc) { sc.classList.remove("sans-anim"); }); });
    });

    /* un lien comme index.html#mecanique ou prestations.html#depannage mène droit à l'arrêt de sa scène */
    function ancre() {
        var id = decodeURIComponent(window.location.hash.slice(1));
        var cible = id && doc.getElementById(id);
        if (!cible || !cible.classList.contains("txt")) { return; }
        var el = cible.closest("[data-tour]");
        var haut = el.offsetTop + Number(cible.getAttribute("data-pour")) * el.querySelector(".cran").offsetHeight;
        window.scrollTo({ top: haut, behavior: "auto" });
    }
    window.addEventListener("load", function () { window.setTimeout(ancre, 0); });
    window.addEventListener("hashchange", ancre);

    /* ------------------------------------------------ ce qui se dessine en arrivant à l'écran */
    var aVoir = tous("[data-vu]");
    if (calme || !("IntersectionObserver" in window)) {
        aVoir.forEach(function (e) { e.classList.add("vu"); });
    } else {
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("vu"); io.unobserve(e.target); } });
        }, { threshold: .3 });
        aVoir.forEach(function (e) { io.observe(e); });
    }

    /* ---------------------------------------- carte : la liste et les départements se répondent */
    tous(".bzh").forEach(function (bloc) {
        var lignes = tous(".deps li", bloc);
        var formes = tous(".carte [data-dep]", bloc);
        if (!lignes.length || !formes.length) { return; }
        var num = function (li) { var sp = li.querySelector("span"); return sp ? sp.textContent.trim() : ""; };
        var marquer = function (v) {
            lignes.forEach(function (li) { li.classList.toggle("actif", num(li) === v); });
            formes.forEach(function (f) { f.classList.toggle("actif", f.getAttribute("data-dep") === v); });
        };
        lignes.forEach(function (li) {
            li.addEventListener("pointerenter", function () { marquer(num(li)); });
            li.addEventListener("pointerleave", function () { marquer(""); });
        });
        formes.forEach(function (f) {
            f.addEventListener("pointerenter", function () { marquer(f.getAttribute("data-dep")); });
            f.addEventListener("pointerleave", function () { marquer(""); });
        });
    });

    /* ----------------------------------------------------- le formulaire (rien n'est envoyé) */
    var form = doc.querySelector("[data-form]");
    if (form) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            var ok = form.querySelector("[data-form-ok]");
            if (ok) { ok.classList.add("is-on"); ok.scrollIntoView({ block: "nearest", behavior: calme ? "auto" : "smooth" }); }
        });
    }
})();
