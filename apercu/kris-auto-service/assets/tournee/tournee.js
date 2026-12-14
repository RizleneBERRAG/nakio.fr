/* KRIS Auto Service · « La tournée ». Écrit à la main, sans bibliothèque.
   La page ne défile jamais : ses écrans (un moment de la journée chacun) sont posés les uns sur les autres et un
   seul est montré. Un geste du doigt, un cran de molette, une flèche du clavier, un arrêt de la journée ou le bouton
   « suite » passe au moment voulu ; l'horloge tourne jusqu'à sa nouvelle heure, le soleil glisse sur la ligne.
   Pourquoi la page ne défile pas, au doigt : sur iPhone (Safari d'iOS 26), une scène collée ou fixe n'est pas
   dessinée dans la bande que libère la barre du navigateur quand elle se replie ; sans défilement, elle ne se replie
   pas (même recette que l'aperçu de Stéphanie Beauvisage, vérifiée sur l'iPhone de Rizlene le 14/12/2026). */
(function () {
    "use strict";
    var doc = document, racine = doc.documentElement;
    var ecrans = [].slice.call(doc.querySelectorAll(".ecran"));
    if (!ecrans.length) { return; }
    racine.classList.add("paquet");

    /* la hauteur qu'on voit toujours (100svh, celle de .cadre) : en dessous de 700 px, les textes se resserrent */
    var cadre = doc.querySelector(".cadre");
    function mesurer() { racine.classList.toggle("vu-court", ((cadre && cadre.offsetHeight) || window.innerHeight) <= 700); }
    mesurer();
    window.addEventListener("resize", mesurer);

    var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var meta = doc.querySelector('meta[name="theme-color"]');
    var hH = doc.querySelector(".horloge__h"), hM = doc.querySelector(".horloge__m");
    var piste = doc.querySelector(".jour__piste");
    var arrets = [].slice.call(doc.querySelectorAll(".jour [data-aller], .sommaire__jour [data-aller]"));
    var annonce = doc.getElementById("annonce");
    var sommaire = doc.getElementById("sommaire"), bouton = doc.querySelector(".menu-btn");
    var ici = -1, minutes = 480, tour = 0, sortie = 0;

    function liste(sel, dans) { return [].slice.call((dans || doc).querySelectorAll(sel)); }
    function menuOuvert() { return racine.classList.contains("menu-ouvert"); }

    /* ------------------------------------------------------------ l'horloge */
    function heureDe(el) {
        var p = (el.getAttribute("data-heure") || "08:00").split(":");
        return Number(p[0]) * 60 + Number(p[1]);
    }
    function ecrire(m) {
        var h = Math.floor(m / 60), mm = m % 60;
        if (hH) { hH.textContent = (h < 10 ? "0" : "") + h; }
        if (hM) { hM.textContent = (mm < 10 ? "0" : "") + mm; }
    }
    /* les minutes défilent, de cinq en cinq, jusqu'à la nouvelle heure */
    function tourner(vers) {
        window.cancelAnimationFrame(tour);
        var de = minutes, ecart = Math.abs(vers - de);
        var duree = calme ? 0 : Math.min(1500, 600 + ecart * 2.6), t0 = 0;
        if (!duree || !ecart) { minutes = vers; ecrire(vers); return; }
        function pas(t) {
            if (!t0) { t0 = t; }
            var k = Math.min(1, (t - t0) / duree), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            if (k < 1) {
                ecrire(Math.round((de + (vers - de) * e) / 5) * 5);
                tour = window.requestAnimationFrame(pas);
            } else { minutes = vers; ecrire(vers); }
        }
        tour = window.requestAnimationFrame(pas);
    }

    /* ------------------------------------------------------------ passer d'un moment à l'autre */
    function montrer(k, direct) {
        k = Math.max(0, Math.min(ecrans.length - 1, k));
        if (k === ici) { return false; }
        var avant = ecrans[ici], el = ecrans[k];
        if (direct) { el.classList.add("sans-anim"); }
        ecrans.forEach(function (e, n) { e.classList.toggle("est-ici", n === k); });
        if (avant && !direct && !calme) {
            avant.classList.add("est-sortant");                 /* reste en place sous le nouveau, le temps du fondu */
            window.clearTimeout(sortie);
            sortie = window.setTimeout(function () {
                ecrans.forEach(function (e) { if (e !== ecrans[ici]) { e.classList.remove("est-sortant"); } });
            }, 1050);
        }
        ici = k;
        racine.setAttribute("data-ici", String(k));
        if (piste) { piste.style.setProperty("--avance", el.getAttribute("data-avance") || "0"); }
        arrets.forEach(function (a) {
            if (Number(a.getAttribute("data-aller")) === k) { a.setAttribute("aria-current", "step"); } else { a.removeAttribute("aria-current"); }
        });
        if (direct) { minutes = heureDe(el); ecrire(minutes); } else { tourner(heureDe(el)); }
        teinte();
        if (annonce && !direct) { annonce.textContent = el.getAttribute("aria-label") || ""; }
        if (window.history && window.history.replaceState) {
            try { window.history.replaceState(null, "", k ? "#" + el.id : window.location.pathname + window.location.search); } catch (e) { /* adresse locale */ }
        }
        if (direct) {
            window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { el.classList.remove("sans-anim"); }); });
        }
        return true;
    }
    function pas(vers) { return montrer(ici + vers); }

    /* la couleur des barres du navigateur : le ciel de la scène en haut ; le fond de la page (la bande du bas) : son sol */
    function teinte() {
        var el = ecrans[ici];
        if (!el) { return; }
        var haut = menuOuvert() ? "#0c1016" : (el.getAttribute("data-haut") || "#5b6f8c");
        if (meta && meta.getAttribute("content") !== haut) { meta.setAttribute("content", haut); }
        doc.body.style.backgroundColor = menuOuvert() ? "#0c1016" : (el.getAttribute("data-bas") || "");
    }

    /* ------------------------------------------------------------ les arrêts, la suite, les liens #… */
    doc.addEventListener("click", function (e) {
        var a = e.target.closest("[data-aller]");
        if (a) {
            e.preventDefault();
            if (menuOuvert()) { ouvrirMenu(false); }
            montrer(Number(a.getAttribute("data-aller")));
            return;
        }
        if (e.target.closest(".jour__suite")) { pas(1); }
    });

    /* ------------------------------------------------------------ la molette et le clavier : un geste, un moment */
    /* Un geste = un moment. Les évènements d'un même geste se suivent de près (moins de 220 ms) : l'élan d'un pavé
       tactile, de petits pas qui s'éteignent, ne compte pas pour un nouveau geste. Un nouveau geste : après une pause,
       ou un pas nettement plus fort que le précédent (on relance), ou une molette qu'on continue de tourner (une
       seconde plus tard). */
    var depuis = 0, dernier = 0, derniereForce = 0;
    window.addEventListener("wheel", function (e) {
        if (e.ctrlKey || menuOuvert() || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { return; }
        e.preventDefault();
        var t = Date.now(), pause = t - dernier, age = t - depuis;
        var force = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1);
        var relance = force > derniereForce * 1.6 + 10 && age > 450;
        dernier = t; derniereForce = force;
        if (pause < 220 && !relance && !(age > 1000 && force >= 100)) { return; }   /* 100 : un cran de molette, pas un élan qui s'éteint */
        pas(e.deltaY > 0 ? 1 : -1);
        depuis = t;
    }, { passive: false });

    doc.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && menuOuvert()) { ouvrirMenu(false); return; }
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || menuOuvert()) { return; }
        var el = doc.activeElement, nom = el ? el.tagName : "";
        if (nom === "INPUT" || nom === "TEXTAREA" || nom === "SELECT" || (el && el.isContentEditable)) { return; }
        var espace = e.key === " " || e.key === "Spacebar";
        if (espace && (nom === "BUTTON" || nom === "A")) { return; }
        var k = e.key === "Home" ? 0 : e.key === "End" ? ecrans.length - 1 : null;
        var vers = (e.key === "ArrowDown" || e.key === "PageDown" || (espace && !e.shiftKey)) ? 1
            : (e.key === "ArrowUp" || e.key === "PageUp" || (espace && e.shiftKey)) ? -1 : 0;
        if (k === null && !vers) { return; }
        e.preventDefault();
        if (k !== null) { montrer(k); } else { pas(vers); }
    });

    /* ------------------------------------------------------------ au doigt : dès 30 px vers le haut ou le bas, on passe, une fois par geste */
    var depart = null;
    window.addEventListener("touchstart", function (e) {
        depart = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, fait: false, libre: false } : null;
    }, { passive: true });
    window.addEventListener("touchmove", function (e) {
        var d = depart;
        if (!d || d.libre || e.touches.length !== 1) { return; }                 /* deux doigts : le zoom reste libre */
        var dx = e.touches[0].clientX - d.x, dy = e.touches[0].clientY - d.y;
        if (Math.abs(dx) + Math.abs(dy) < 6) { return; }                         /* un doigt qui tremble sur un bouton reste un toucher */
        if (menuOuvert()) {
            /* menu ouvert : on ne change pas de moment ; le menu défile seulement s'il dépasse l'écran */
            if (sommaire && sommaire.scrollHeight > sommaire.clientHeight + 2) { d.libre = true; } else if (e.cancelable) { e.preventDefault(); }
            return;
        }
        if (e.cancelable) { e.preventDefault(); }
        if (!d.fait && Math.abs(dy) >= 30 && Math.abs(dy) > 1.3 * Math.abs(dx)) { d.fait = true; pas(dy < 0 ? 1 : -1); }
    }, { passive: false });
    ["touchend", "touchcancel"].forEach(function (nom) {
        window.addEventListener(nom, function (e) { if (!e.touches.length) { depart = null; } }, { passive: true });
    });

    /* au clavier ou avec un lecteur d'écran, un lien d'un autre moment qui reçoit le focus : on montre ce moment */
    doc.addEventListener("focusin", function (e) {
        if (menuOuvert()) { return; }
        for (var k = 0; k < ecrans.length; k++) {
            if (ecrans[k].contains(e.target) && k !== ici) { montrer(k, true); return; }
        }
    });
    /* si le navigateur fait quand même défiler la page (focus, ancre), on la remet en place */
    function recaler() {
        if (window.scrollY || racine.scrollTop || doc.body.scrollTop) { window.scrollTo(0, 0); racine.scrollTop = 0; doc.body.scrollTop = 0; }
    }
    window.addEventListener("scroll", recaler, { passive: true });
    doc.body.addEventListener("scroll", recaler, { passive: true });

    /* les images des moments suivants sont en chargement différé ; la page ne défilant pas, on les demande dès la première chargée */
    function charger() { liste('img[loading="lazy"]').forEach(function (i) { i.loading = "eager"; }); }
    if (doc.readyState === "complete") { charger(); } else { window.addEventListener("load", charger); }

    /* ------------------------------------------------------------ le menu (téléphone) */
    function ouvrirMenu(oui) {
        if (!sommaire || !bouton) { return; }
        sommaire.classList.toggle("is-ouvert", oui);
        sommaire.inert = !oui;
        bouton.setAttribute("aria-expanded", String(oui));
        racine.classList.toggle("menu-ouvert", oui);
        liste(".cadre, .ecrans").forEach(function (el) { el.inert = oui; });
        teinte();
        if (oui) { var f = sommaire.querySelector(".sommaire__fermer"); if (f) { f.focus({ preventScroll: true }); } sommaire.scrollTop = 0; }
        else { bouton.focus({ preventScroll: true }); }
    }
    if (sommaire && bouton) {
        sommaire.hidden = false; sommaire.inert = true;
        bouton.addEventListener("click", function () { ouvrirMenu(true); });
        sommaire.addEventListener("click", function (e) { if (e.target.closest(".sommaire__fermer")) { ouvrirMenu(false); } });
        window.addEventListener("resize", function () {
            if (menuOuvert() && window.matchMedia("(min-aspect-ratio: 9/10)").matches) { ouvrirMenu(false); }
        });
    }

    /* ------------------------------------------------------------ au départ : l'écran que l'adresse demande (#diagnostic…), sinon 8 h */
    var debut = 0, cible = window.location.hash.slice(1);
    ecrans.forEach(function (e, n) { if (cible && e.id === cible) { debut = n; } });
    ecrans.forEach(function (e) { e.classList.remove("est-ici"); });
    montrer(debut, true);
    recaler();
}());
