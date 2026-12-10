/* Premier écran · « Vu d'en haut »
   On touche un point de l'image : la vue descend vers lui (zoom calculé pour qu'il reste visible à côté de la fiche)
   et sa fiche se lève. « Descendre » fait défiler la page le long de la corde ; dès qu'on fait défiler, la fiche se referme.
   Ce script mesure aussi le bas du bloc de texte (--txt : la vue se place dessous, voir cime.css), lance l'arrivée
   quand l'image est chargée (data-pret) et dit de combien on est descendu (--d, de 0 à 1). */
(function () {
    'use strict';
    var root = document.querySelector('[data-cime]');
    if (!root) return;
    var cfg = JSON.parse(root.getAttribute('data-cime'));
    var vue = root.querySelector('[data-vue]');
    var reps = [].slice.call(root.querySelectorAll('[data-rep]'));
    var fiches = {};
    [].forEach.call(root.querySelectorAll('[data-fiche]'), function (f) { fiches[f.getAttribute('data-fiche')] = f; });
    var ouvert = null, retour = null, dernierY = 0;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var VENT = 0.02;   // la couche « vent » déborde de 2 % autour de la vue (voir cime.css)
    var intro = root.querySelector('[data-intro]'), pose = root.querySelector('[data-pose]');
    var txt = 0;

    // le bas du bloc de texte, plus une marge : la vue se place pour que le premier repère reste dessous.
    // Puis le point où la corde de l'image sort de l'écran : la vue grossit autour de lui quand on descend.
    function mesurer() {
        if (intro && pose) {
            var bas = Math.round(intro.offsetTop + pose.offsetTop + pose.offsetHeight + 22);
            if (bas !== txt) { txt = bas; root.style.setProperty('--txt', bas + 'px'); }
        }
        var H = root.clientHeight, c = cfg[mode()];
        if (vue.offsetHeight && c.sortie) {
            var v = ((H - vue.offsetTop) / vue.offsetHeight + VENT) / (1 + 2 * VENT);
            var u = c.sortie[0] - c.sortie[1] * (1 - v);
            root.style.setProperty('--sx', (vue.offsetLeft + (-VENT + (1 + 2 * VENT) * u) * vue.offsetWidth).toFixed(1) + 'px');
        }
    }

    function mode() { return root.clientWidth >= root.clientHeight ? 'paysage' : 'portrait'; }

    // le nom d'un repère proche du bord droit s'affiche à gauche du point ; sur grand écran, la fiche
    // d'un repère situé à droite se range à gauche, pour ne pas le cacher
    function cotes() {
        var mo = mode(), m = cfg[mo], large = root.clientWidth >= 900;
        reps.forEach(function (r) { r.classList.toggle('rep--g', m[r.getAttribute('data-rep')][0] > .6); });
        Object.keys(fiches).forEach(function (id) {
            var pt = m[id];
            fiches[id].setAttribute('data-cote', large && pt && pt[0] > .6 ? 'g' : 'd');
        });
    }

    function placer(id) {
        if (!id) { vue.style.transform = ''; vue.style.setProperty('--z', '1'); return; }
        var m = mode(), c = cfg[m], W = root.clientWidth, H = root.clientHeight;
        var bw = vue.offsetWidth, bh = vue.offsetHeight, ox = vue.offsetLeft, oy = vue.offsetTop;   // la place de la vue : voir cime.css
        var pt = c[id], s = pt[2];
        var px = (-VENT + (1 + 2 * VENT) * pt[0]) * bw, py = (-VENT + (1 + 2 * VENT) * pt[1]) * bh;
        var large = W >= 900, f = fiches[id];
        var cx = !large ? W / 2 : f.getAttribute('data-cote') === 'g' ? (W + 448) / 2 : (W - 448) / 2;
        var cy = large ? H / 2 : Math.max(104, (H - Math.min(f.offsetHeight, H * .78)) / 2 + 24);   // au milieu de ce qui reste visible au-dessus de la fiche
        // sur téléphone, un repère situé bas dans l'image ne peut remonter au-dessus de la fiche qu'en zoomant davantage
        if (!large && bh - py > 0) s = Math.min(3, Math.max(s, (H - cy) / (bh - py)));
        var tx = cx - ox - s * px, ty = cy - oy - s * py;
        tx = Math.min(-ox, Math.max(W - ox - s * bw, tx));
        ty = Math.min(-oy, Math.max(H - oy - s * bh, ty));
        vue.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) scale(' + s + ')';
        vue.style.setProperty('--z', String(s));
    }

    function ouvrir(id, source) {
        if (!fiches[id]) return;
        if (!ouvert) retour = source || document.activeElement;
        ouvert = id;
        if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });   // la fiche tient dans le premier écran
        Object.keys(fiches).forEach(function (k) { if (k === id) fiches[k].setAttribute('data-on', ''); else fiches[k].removeAttribute('data-on'); });
        reps.forEach(function (r) { if (r.getAttribute('data-rep') === id) r.setAttribute('aria-current', 'true'); else r.removeAttribute('aria-current'); });
        root.setAttribute('data-ouvert', id);
        fiches[id].scrollTop = 0;
        placer(id);
        var h = fiches[id].querySelector('h2');
        if (h) setTimeout(function () { h.focus({ preventScroll: true }); }, 350);
    }

    function fermer(sansFocus) {
        if (!ouvert) return;
        ouvert = null;
        Object.keys(fiches).forEach(function (k) { fiches[k].removeAttribute('data-on'); });
        reps.forEach(function (r) { r.removeAttribute('aria-current'); });
        root.removeAttribute('data-ouvert');
        placer(null);
        if (!sansFocus && retour && retour.focus) retour.focus({ preventScroll: true });
        retour = null;
    }

    reps.forEach(function (r) { r.addEventListener('click', function (e) { e.stopPropagation(); ouvrir(r.getAttribute('data-rep'), r); }); });
    document.addEventListener('click', function (e) {
        var va = e.target.closest('[data-va]');
        if (va) { e.preventDefault(); ouvrir(va.getAttribute('data-va'), va); return; }
        if (e.target.closest('[data-descendre]')) {
            fermer(true);
            var sol = document.getElementById('descente');
            if (sol) sol.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
            return;
        }
        if (e.target.closest('[data-fermer]')) { fermer(); return; }
        if (ouvert && e.target.closest('.cime__cadre')) fermer();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
    // on fait défiler vers le bas : la fiche se referme, la vue reprend sa place
    window.addEventListener('scroll', function () {
        var y = window.scrollY;
        if (ouvert && y > 48 && y > dernierY) fermer(true);
        dernierY = y;
    }, { passive: true });
    // de combien on est descendu : la vue se rapproche un peu du sol, le bloc de texte s'efface
    var attente = false;
    function descente() {
        attente = false;
        var d = Math.min(1, Math.max(0, window.scrollY / (root.clientHeight || 1)));
        root.style.setProperty('--d', d.toFixed(3));
        if (d > .28) root.setAttribute('data-bas', ''); else root.removeAttribute('data-bas');   // les repères sont effacés : on ne les touche plus
    }
    if (!reduce) window.addEventListener('scroll', function () { if (!attente) { attente = true; requestAnimationFrame(descente); } }, { passive: true });

    // un repère se retrouverait-il sous le bloc de texte ? (calculé sur la place de la vue, sans les animations)
    function gene() {
        if (!intro || !pose) return false;
        var c = cfg[mode()], bw = vue.offsetWidth, bh = vue.offsetHeight;
        var g = intro.offsetLeft + pose.offsetLeft, d = g + pose.offsetWidth, bas = intro.offsetTop + pose.offsetTop + pose.offsetHeight;
        return cfg.ordre.some(function (id) {
            var x = vue.offsetLeft + (-VENT + (1 + 2 * VENT) * c[id][0]) * bw, y = vue.offsetTop + (-VENT + (1 + 2 * VENT) * c[id][1]) * bh;
            return y - 12 < bas + 6 && x - 14 < d && x + 14 > g;
        });
    }
    // si la place manque, la phrase s'efface
    function ajuster() {
        var html = document.documentElement;
        html.removeAttribute('data-serre');
        mesurer();
        if (gene()) { html.setAttribute('data-serre', '1'); mesurer(); }
    }
    function replacer() { ajuster(); cotes(); placer(ouvert); document.dispatchEvent(new Event('cime:place')); }
    window.addEventListener('resize', replacer);
    if ('ResizeObserver' in window && pose) new ResizeObserver(replacer).observe(pose);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(replacer);
    ajuster();
    cotes();
    descente();

    // l'arrivée : la vue se pose quand l'image est là (au plus tard au bout d'une seconde)
    var img = vue.querySelector('img'), pret = false;
    function arriver() { if (!pret) { pret = true; root.setAttribute('data-pret', ''); } }
    if (img && img.complete && img.naturalWidth) arriver();
    else if (img) { img.addEventListener('load', arriver); img.addEventListener('error', arriver); setTimeout(arriver, 1000); }
    else arriver();
    window.__cime = { ouvrir: ouvrir, fermer: fermer };
})();
