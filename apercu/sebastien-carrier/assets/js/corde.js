/* La corde qui descend
   Trace la corde de la page depuis l'endroit où celle de l'image sort du premier écran, la mène jusqu'aux repères
   des arrêts puis jusqu'au sol. Allume les repères déjà passés, fait arriver les arrêts quand on descend. */
(function () {
    'use strict';
    var sec = document.querySelector('[data-corde]');
    if (!sec) return;
    var svg = sec.querySelector('[data-fil]'), brins = [].slice.call(svg.querySelectorAll('path'));
    var arrets = [].slice.call(sec.querySelectorAll('[data-arret]'));
    var noeuds = [].slice.call(sec.querySelectorAll('[data-noeud]'));
    var sol = sec.querySelector('[data-sol]');
    var hero = document.querySelector('[data-cime]');
    var cfg = hero ? JSON.parse(hero.getAttribute('data-cime')) : null;
    var HAUT = 56, VENT = 0.02;   // la corde commence 56 px au-dessus, dans le fondu du bas de l'image

    // l'endroit (x) où la corde de l'image coupe le bas du premier écran, et sa pente à cet endroit
    function sortie(W) {
        var vue = hero && hero.querySelector('[data-vue]');
        if (!cfg || !vue || !vue.offsetHeight) return { x: W * .64, p: .2 };
        var H = hero.clientHeight, c = cfg[hero.clientWidth >= H ? 'paysage' : 'portrait'];
        var bw = vue.offsetWidth, bh = vue.offsetHeight, ox = vue.offsetLeft, oy = vue.offsetTop;   // la place de la vue : voir cime.css
        var v = ((H - oy) / bh + VENT) / (1 + 2 * VENT);            // la hauteur de l'image visible tout en bas de l'écran
        var u = c.sortie[0] - c.sortie[1] * (1 - v);
        return { x: ox + (-VENT + (1 + 2 * VENT) * u) * bw, p: c.sortie[1] * bw / bh };
    }

    function tracer() {
        if (!noeuds.length || !sol) return;
        var r = sec.getBoundingClientRect(), W = sec.clientWidth;
        var n = noeuds[0].getBoundingClientRect();
        var x = n.left - r.left + n.width / 2, y1 = n.top - r.top + n.height / 2;
        var fin = sol.getBoundingClientRect().top - r.top + 2;
        var s = sortie(W), y0 = -HAUT, yc = Math.max(96, y1 - 30), h = yc - y0;
        var d = 'M' + s.x.toFixed(1) + ',' + y0 +
            ' C' + (s.x + s.p * h * .34).toFixed(1) + ',' + (y0 + h * .34).toFixed(1) +
            ' ' + x.toFixed(1) + ',' + (y0 + h * .38).toFixed(1) +
            ' ' + x.toFixed(1) + ',' + yc.toFixed(1) + ' V' + fin.toFixed(1);
        svg.setAttribute('viewBox', '0 ' + (-HAUT) + ' ' + W + ' ' + (sec.offsetHeight + HAUT));
        brins.forEach(function (b) { b.setAttribute('d', d); });
        sec.style.setProperty('--fil', x.toFixed(1) + 'px');
        sec.setAttribute('data-trace', '');
    }

    // un repère s'allume quand on l'a passé (il est au-dessus des deux tiers de l'écran)
    function passes() {
        var seuil = window.innerHeight * .66;
        for (var i = 0; i < arrets.length; i++) {
            if (noeuds[i].getBoundingClientRect().top < seuil) arrets[i].setAttribute('data-passe', '');
            else arrets[i].removeAttribute('data-passe');
        }
    }

    function tout() { tracer(); passes(); }
    tout();
    if ('ResizeObserver' in window) new ResizeObserver(tout).observe(sec);
    window.addEventListener('resize', tout);
    window.addEventListener('load', tout);
    document.addEventListener('cime:place', tout);   // la vue du premier écran a changé de place : la corde repart du bon point
    window.addEventListener('scroll', passes, { passive: true });

    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting) { e.target.setAttribute('data-vu', ''); io.unobserve(e.target); } });
        }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
        [].forEach.call(sec.querySelectorAll('.arret__txt, .arret__img, .arret__mot'), function (el) { io.observe(el); });
        sec.setAttribute('data-anim', '');
    }
})();
