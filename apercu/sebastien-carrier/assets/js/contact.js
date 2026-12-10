/* Le sol · le formulaire et la carte
   Le formulaire : sur cet aperçu, il vérifie ce qui est saisi mais n'envoie rien (aucune adresse de réception
   n'est encore connue : à brancher à la mise en ligne).
   La carte : une petite carte OpenStreetMap écrite ici, sans bibliothèque. On la déplace à la souris, ou à deux
   doigts (un seul doigt fait défiler la page) ; on zoome avec + et −, un double-clic, ou en écartant les doigts.
   Ses images ne sont demandées qu'à l'approche de la carte. */
(function () {
    'use strict';

    // ---------------------------------------------------------------- le formulaire
    var form = document.querySelector('[data-demande]'), ok = document.querySelector('[data-ok]');
    if (form && ok) {
        var signaler = function (c, texte) {
            var p = c.closest('.champ'), e = p.querySelector('.champ__err');
            if (!texte) {
                p.removeAttribute('data-erreur'); c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby');
                if (e) p.removeChild(e);
                return;
            }
            if (!e) { e = document.createElement('span'); e.className = 'champ__err'; e.id = c.id + '-err'; p.appendChild(e); }
            e.textContent = texte;
            p.setAttribute('data-erreur', ''); c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', e.id);
        };
        var verifier = function (c) {
            var v = c.value.trim();
            if (c.required && !v) { signaler(c, c.getAttribute('data-vide')); return false; }
            if (c.type === 'tel' && v.replace(/\D/g, '').length < 9) { signaler(c, 'Ce numéro semble incomplet.'); return false; }
            signaler(c, '');
            return true;
        };
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var premier = null;
            [].forEach.call(form.querySelectorAll('input, select, textarea'), function (c) { if (!verifier(c) && !premier) premier = c; });
            if (premier) { premier.focus(); return; }
            ok.style.minHeight = form.offsetHeight + 'px';   // la carte, à côté, garde sa hauteur
            form.hidden = true; ok.hidden = false;
            ok.focus({ preventScroll: true });
        });
        form.addEventListener('input', function (e) { if (e.target.closest('.champ[data-erreur]')) verifier(e.target); });
        ok.addEventListener('click', function (e) {
            if (!e.target.closest('[data-retour]')) return;
            ok.hidden = true; form.hidden = false;
            form.querySelector('input').focus({ preventScroll: true });
        });
    }

    // ---------------------------------------------------------------- la carte
    var el = document.querySelector('[data-carte]');
    if (!el) return;
    var cfg = JSON.parse(el.getAttribute('data-carte'));
    var plan = el.querySelector('[data-plan]'), pin = el.querySelector('[data-pin]'), centre = el.querySelector('[data-centre]');
    var plus = el.querySelector('[data-zoom="1"]'), moins = el.querySelector('[data-zoom="-1"]');
    var T = 256, z = cfg.z, cx = 0, cy = 0, tuiles = {}, lance = false, trame = false;

    // longitude, latitude → pixels du monde au zoom z (projection de Mercator, tuiles de 256 px)
    function mx(lon, z) { return (lon + 180) / 360 * T * Math.pow(2, z); }
    function my(lat, z) { var s = Math.sin(lat * Math.PI / 180); return (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * T * Math.pow(2, z); }

    function vider() { plan.textContent = ''; tuiles = {}; }
    function dessiner() {
        trame = false;
        var W = el.clientWidth, H = el.clientHeight, n = Math.pow(2, z);
        if (!W || !H) return;
        cy = Math.max(H / 2, Math.min(n * T - H / 2, cy));
        var x0 = Math.round(cx - W / 2), y0 = Math.round(cy - H / 2), garde = {};
        for (var tx = Math.floor(x0 / T); tx * T < x0 + W; tx++) {
            for (var ty = Math.floor(y0 / T); ty * T < y0 + H; ty++) {
                if (ty < 0 || ty >= n) continue;
                var id = tx + '/' + ty, im = tuiles[id];
                if (!im) {
                    im = tuiles[id] = new Image();
                    im.alt = ''; im.draggable = false; im.decoding = 'async';
                    im.onload = function () { this.setAttribute('data-la', ''); };
                    im.src = cfg.tuiles.replace('{z}', z).replace('{x}', ((tx % n) + n) % n).replace('{y}', ty);
                    plan.appendChild(im);
                }
                im.style.transform = 'translate3d(' + (tx * T - x0) + 'px,' + (ty * T - y0) + 'px,0)';
                garde[id] = 1;
            }
        }
        Object.keys(tuiles).forEach(function (id) { if (!garde[id]) { plan.removeChild(tuiles[id]); delete tuiles[id]; } });
        pin.style.transform = 'translate3d(' + (mx(cfg.lon, z) - x0).toFixed(1) + 'px,' + (my(cfg.lat, z) - y0).toFixed(1) + 'px,0)';
        if (plus) plus.disabled = z >= cfg.max;
        if (moins) moins.disabled = z <= cfg.min;
        el.setAttribute('data-z', z);
    }
    function demander() { if (lance && !trame) { trame = true; requestAnimationFrame(dessiner); } }
    function bouge(oui) { if (centre) centre.hidden = !oui; }
    function deplacer(dx, dy) { if (!dx && !dy) return; cx -= dx; cy -= dy; bouge(true); demander(); }
    function sansVieux() { var v = el.querySelector('.carte__plan--vieux'); if (v) el.removeChild(v); }
    // (ax, ay) : le point de la carte qui ne bouge pas pendant le zoom (son milieu, par défaut)
    function zoomer(dz, ax, ay) {
        var nz = Math.max(cfg.min, Math.min(cfg.max, z + dz));
        if (!lance || nz === z) return;
        var W = el.clientWidth, H = el.clientHeight, f = Math.pow(2, nz - z);
        if (ax == null) { ax = W / 2; ay = H / 2; }
        // l'ancien plan reste dessous, agrandi ou réduit, le temps que les nouvelles images arrivent
        sansVieux();
        var vieux = plan.cloneNode(true);
        vieux.removeAttribute('data-plan'); vieux.classList.add('carte__plan--vieux');
        vieux.style.transformOrigin = ax + 'px ' + ay + 'px'; vieux.style.transform = 'scale(' + f + ')';
        el.insertBefore(vieux, plan);
        setTimeout(function () { if (vieux.parentNode) vieux.parentNode.removeChild(vieux); }, 1100);
        cx = (cx - W / 2 + ax) * f - ax + W / 2; cy = (cy - H / 2 + ay) * f - ay + H / 2; z = nz;
        vider(); bouge(true); dessiner();
    }
    function recentrer() { sansVieux(); z = cfg.z; cx = mx(cfg.lon, z); cy = my(cfg.lat, z); vider(); dessiner(); bouge(false); }

    // à la souris : on tire la carte ; un double-clic rapproche
    var prise = null;
    el.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'touch' || e.button !== 0 || e.target.closest('a, button')) return;
        prise = { id: e.pointerId, x: e.clientX, y: e.clientY };
        el.setPointerCapture(e.pointerId); el.setAttribute('data-glisse', '');
        e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) {
        if (!prise || e.pointerId !== prise.id) return;
        deplacer(e.clientX - prise.x, e.clientY - prise.y);
        prise.x = e.clientX; prise.y = e.clientY;
    });
    function lacher(e) { if (prise && e.pointerId === prise.id) { prise = null; el.removeAttribute('data-glisse'); } }
    el.addEventListener('pointerup', lacher);
    el.addEventListener('pointercancel', lacher);
    el.addEventListener('dblclick', function (e) {
        if (e.target.closest('a, button')) return;
        var r = el.getBoundingClientRect();
        zoomer(1, e.clientX - r.left, e.clientY - r.top);
    });

    // au doigt : deux doigts déplacent et zooment ; un seul fait défiler la page (on le rappelle)
    var deux = null, rappel = 0;
    function milieu(t) {
        var r = el.getBoundingClientRect();
        return { x: (t[0].clientX + t[1].clientX) / 2 - r.left, y: (t[0].clientY + t[1].clientY) / 2 - r.top,
                 d: Math.sqrt(Math.pow(t[0].clientX - t[1].clientX, 2) + Math.pow(t[0].clientY - t[1].clientY, 2)) };
    }
    el.addEventListener('touchstart', function (e) {
        if (e.touches.length === 2) { deux = milieu(e.touches); clearTimeout(rappel); el.removeAttribute('data-mains'); }
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
        if (e.touches.length === 2) {
            if (e.cancelable) e.preventDefault();
            var m = milieu(e.touches);
            if (!deux) deux = m;
            deplacer(m.x - deux.x, m.y - deux.y);
            if (m.d > deux.d * 1.5) { zoomer(1, m.x, m.y); deux.d = m.d; }
            else if (m.d < deux.d / 1.5) { zoomer(-1, m.x, m.y); deux.d = m.d; }
            deux.x = m.x; deux.y = m.y;
        } else if (e.touches.length === 1 && !e.target.closest('a, button')) {
            el.setAttribute('data-mains', '');
            clearTimeout(rappel);
            rappel = setTimeout(function () { el.removeAttribute('data-mains'); }, 1300);
        }
    }, { passive: false });
    el.addEventListener('touchend', function (e) { if (e.touches.length < 2) deux = null; });
    el.addEventListener('gesturestart', function (e) { e.preventDefault(); });   // Safari : pas de zoom de la page sur la carte

    el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-zoom]');
        if (b) zoomer(+b.getAttribute('data-zoom'));
        else if (e.target.closest('[data-centre]')) recentrer();
    });

    function lancer() { if (lance) return; lance = true; cx = mx(cfg.lon, z); cy = my(cfg.lat, z); dessiner(); }
    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) {
            if (es.some(function (x) { return x.isIntersecting; })) { io.disconnect(); lancer(); }
        }, { rootMargin: '500px 0px' });
        io.observe(el);
    } else lancer();
    if ('ResizeObserver' in window) new ResizeObserver(demander).observe(el);
    else window.addEventListener('resize', demander);
})();
