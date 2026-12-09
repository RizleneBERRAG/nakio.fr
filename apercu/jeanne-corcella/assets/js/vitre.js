/* Jeanne Corcella · « La buée » : tout le site se regarde à travers une vitre embuée, qu'on essuie du doigt ou de la souris.

   Dessous, une scène nette (une image déplacée en CSS). Dessus, un canvas : la même scène floutée et blanchie
   (la buée, préparée par vitre.py) avec de fines gouttelettes, moins un masque, ce qu'on a essuyé. Le masque
   s'efface lentement : la buée revient. Au bord de ce qu'on essuie, des gouttes se forment ; les plus grosses
   coulent et laissent une trace claire.

   Chaque partie d'une page regarde une scène, ou un coin de scène. Dans la même scène, le regard glisse d'un
   coin à l'autre ; quand la scène change, la vitre se rembue, la scène change derrière, puis une main invisible
   essuie. Sur ordinateur, le texte est à gauche, à droite, ou en bandeau en bas (la main essuie alors en large
   au-dessus). À la fin de chaque page, un doigt écrit un mot dans la buée. Le menu est une fenêtre à petits
   carreaux, et on change de page vitre embuée. Mouvement réduit : pas de main ni de gouttes, le mot est déjà
   écrit, et on peut toujours essuyer. */
(function () {
  'use strict';

  var root = document.querySelector('[data-buee]');
  if (!root) return;
  var cfg = JSON.parse(root.getAttribute('data-buee'));
  var photo = root.querySelector('[data-photo]');
  var cv = root.querySelector('[data-fog]');
  var ctx = cv.getContext('2d');
  var cap = root.querySelector('[data-cap]');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;

  // ------------------------------------------------------------ les scènes, chargées à la demande
  var S = {};
  Object.keys(cfg.scenes).forEach(function (id) {
    var s = cfg.scenes[id];
    S[id] = { src: s[0], fog: s[1], W: s[2], H: s[3], cap: s[4], ok: false, wait: [] };
  });
  function need(id, cb) {
    var s = S[id];
    if (!s) return;
    if (s.ok) { if (cb) cb(); return; }
    if (cb) s.wait.push(cb);
    if (s.img) return;
    var n = 0;
    function one() {
      if (++n < 2) return;
      s.ok = true;
      var w = s.wait; s.wait = [];
      w.forEach(function (f) { f(); });
    }
    s.img = new Image(); s.fimg = new Image();
    s.img.onload = s.img.onerror = one; s.fimg.onload = s.fimg.onerror = one;
    s.img.src = s.src; s.fimg.src = s.fog;
  }

  var Vw = 0, Vh = 0, dpr = 1, cur = null;
  var fogBase = document.createElement('canvas'), fctx = fogBase.getContext('2d');
  var fogPrev = document.createElement('canvas'), pctx = fogPrev.getContext('2d');
  var mask = document.createElement('canvas'), mctx = mask.getContext('2d'), MS = .5;
  var dropTex = new Image(), pattern = null;

  // ------------------------------------------------------------ le cadrage
  // side : 0 quand le texte est à gauche (on regarde à droite), 1 quand il est à droite ;
  // b : 1 quand le texte est en bandeau en bas (on regarde en haut, au milieu)
  var view = { u: 0, v: 0, z: 1, side: 0, b: 0 }, tw = null, tw_done = null, T = { tx: 0, ty: 0, s: 1 };
  function wide() { return Vw >= 900; }
  function col() { return Math.min(620, Vw * .46); }
  function focus(vw) {   // où poser ce qu'on regarde : à côté du texte, ou au-dessus du bandeau, sur ordinateur ; en haut sur téléphone
    vw = vw || view;
    if (!wide()) return [Vw / 2, Vh * .3];
    var c = col(), r = c + (Vw - c) / 2, l = (Vw - c) / 2, x = r + (l - r) * vw.side, y = Vh * .5, k = vw.b || 0;
    return [x + (Vw / 2 - x) * k, y + (Vh * .3 - y) * k];
  }
  function aim(v) {   // sur téléphone, l'écran étroit ne montre qu'une bande de l'image : son propre point (pu, pv) et son zoom (zp)
    var w = wide();
    return { s: v.s, u: w ? v.u : (v.pu || v.u), v: w ? v.v : (v.pv || v.v), z: w ? v.z : (v.zp || v.z), side: v.side === 'r' ? 1 : 0, b: v.lay === 'b' ? 1 : 0, wz: v.wz || 1 };
  }
  function frameOf(vw) {
    var sc = S[cur], cover = Math.max(Vw / sc.W, Vh / sc.H), s = cover * vw.z, f = focus(vw);
    var tx = f[0] - vw.u * s, ty = f[1] - vw.v * s;
    tx = Math.min(0, Math.max(Vw - sc.W * s, tx)); ty = Math.min(0, Math.max(Vh - sc.H * s, ty));
    return { tx: tx, ty: ty, s: s };
  }
  function place() {
    if (!cur || !Vw) return;
    var sc = S[cur];
    T = frameOf(view);
    photo.style.transform = 'translate3d(' + T.tx.toFixed(2) + 'px,' + T.ty.toFixed(2) + 'px,0) scale(' + T.s.toFixed(5) + ')';
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, fogBase.width, fogBase.height);
    fctx.setTransform(dpr * T.s, 0, 0, dpr * T.s, dpr * T.tx, dpr * T.ty);
    try { fctx.drawImage(sc.fimg, 0, 0, sc.W, sc.H); } catch (e) { /* image manquante : la buée reste unie */ }
    // les gouttelettes sont sur la vitre : elles ne bougent pas avec la scène
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (pattern) { fctx.fillStyle = pattern; fctx.fillRect(0, 0, Vw, Vh); }
  }
  function setScene(id) {   // seulement vitre embuée : la scène change derrière
    var sc = S[id];
    if (cur && !reduce) { pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, fogPrev.width, fogPrev.height); pctx.drawImage(fogBase, 0, 0); xf = { t0: performance.now(), d: 650 }; }
    cur = id;
    if (photo.getAttribute('src') !== sc.src) photo.src = sc.src;
    photo.width = sc.W; photo.height = sc.H;
    photo.style.width = sc.W + 'px'; photo.style.height = sc.H + 'px';
    if (cap) cap.textContent = sc.cap;
    drops = [];
  }

  // ------------------------------------------------------------ essuyer
  var brush = null, R = 46, lastWipe = -1e9, brushes = {};
  function makeBrush(r) {
    var c = document.createElement('canvas'), n = Math.ceil(r * 2 * MS) + 2;
    c.width = c.height = n;
    var g = c.getContext('2d'), m = n / 2;
    var gr = g.createRadialGradient(m, m, 0, m, m, r * MS);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.7, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
    return { c: c, r: r };
  }
  function wipe(x0, y0, x1, y1, r) {
    var b = r ? (brushes[r] || (brushes[r] = makeBrush(r))) : brush, rad = b.r;
    var dist = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(dist / (rad * .3)));
    mctx.globalCompositeOperation = 'source-over';
    for (var i = 1; i <= n; i++) {
      var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, d = b.c.width / MS;
      mctx.drawImage(b.c, (x - d / 2) * MS, (y - d / 2) * MS);
      if (!reduce && Math.random() < .06 && !onText(x, y)) spawn(x, y, rad, x1 - x0, y1 - y0);
    }
    lastWipe = performance.now();
    wake();
  }

  // ------------------------------------------------------------ les gouttes
  var drops = [];
  function onText(x, y) {   // pas de goutte qui coulerait à travers le texte
    if (menuOpen) return wide() ? x < Vw * .5 : true;
    if (!wide()) return y > Vh * .5;
    if (view.b > .5) return y > Vh * .55;
    return view.side > .5 ? x > Vw - col() - 30 : x < col() + 30;
  }
  function spawn(x, y, rad, mx, my) {
    if (drops.length > 70) return;
    var l = Math.hypot(mx, my) || 1, side = Math.random() < .5 ? 1 : -1;
    var nx = -my / l * side, ny = mx / l * side;   // au bord du passage, perpendiculaire au mouvement
    var r = 1.4 + Math.random() * Math.random() * 3.4;
    drops.push({ x: x + nx * rad * .92, y: y + ny * rad * .92, r: r, vy: 0, wait: 300 + Math.random() * 1600, run: r > 3.1, life: 0 });
  }
  function stepDrops(dt) {
    for (var i = drops.length - 1; i >= 0; i--) {
      var d = drops[i];
      d.life += dt * 1000;
      if (d.run && d.life > d.wait) {
        // elle coule par à-coups, et laisse une trace claire derrière elle
        var g = Math.random() < .04 ? -d.vy * .9 : 0;
        d.vy = Math.min(150 + d.r * 20, d.vy + (260 * dt) + g);
        var y0 = d.y; d.y += d.vy * dt; d.x += (Math.random() - .5) * .6;
        mctx.globalCompositeOperation = 'source-over';
        mctx.strokeStyle = 'rgba(0,0,0,.8)'; mctx.lineCap = 'round'; mctx.lineWidth = d.r * 1.05 * MS;
        mctx.beginPath(); mctx.moveTo(d.x * MS, y0 * MS); mctx.lineTo(d.x * MS, d.y * MS); mctx.stroke();
        d.r -= dt * .25;
        if (d.y > Vh + 10 || d.r < 1 || onText(d.x, d.y + 30)) drops.splice(i, 1);
      } else if (d.life > 16000) drops.splice(i, 1);
    }
  }
  function drawDrops() {
    var img = cur && S[cur].img;
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i], r = d.r, sr = r * 3.2;
      // une goutte est une petite lentille : elle montre la scène à l'envers
      ctx.save();
      ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, TAU); ctx.clip();
      ctx.translate(d.x, d.y); ctx.scale(1, -1);
      try { ctx.drawImage(img, (d.x - sr - T.tx) / T.s, (d.y - sr - T.ty) / T.s, 2 * sr / T.s, 2 * sr / T.s, -r, -r, 2 * r, 2 * r); } catch (e) { /* rien */ }
      ctx.restore();
      ctx.beginPath(); ctx.arc(d.x, d.y + r * .08, r, .15 * Math.PI, .85 * Math.PI);
      ctx.lineWidth = Math.max(.6, r * .3); ctx.strokeStyle = 'rgba(30,34,30,.35)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(d.x - r * .32, d.y - r * .38, r * .26, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
    }
  }

  // ------------------------------------------------------------ un mot écrit du doigt dans la buée
  // Il est sur la vitre (il ne défile pas avec la page) : en haut au milieu, là où la fin de page laisse la place.
  // Les lettres viennent une à une, chacune tracée de gauche à droite ; sous certaines, une goutte se forme et coule.
  var writing = null, serif = 'Georgia, serif';
  function layWrite(W) {
    var fs = wide() ? Math.max(96, Math.min(190, Vw * .125)) : Math.min(96, Vw * .22);
    W.font = 'italic 400 ' + fs + 'px ' + serif; W.fs = fs;
    ctx.save(); ctx.font = W.font;
    var full = ctx.measureText(W.text).width;
    W.xs = []; W.ws = [];
    for (var i = 0; i < W.text.length; i++) { W.xs.push(ctx.measureText(W.text.slice(0, i)).width); W.ws.push(ctx.measureText(W.text[i]).width); }
    ctx.restore();
    W.x = Vw / 2 - full / 2; W.y = (wide() ? Vh * .27 : Vh * .21) + fs * .32;
  }
  function startWrite(text, delay) {
    writing = { text: text, t0: performance.now() + delay, per: 150, dropped: -1 };
    layWrite(writing);
    if (reduce) writing.t0 = -1e9;
  }
  function drawWrite(now) {
    var W = writing; if (!W || now < W.t0) return false;
    var k = (now - W.t0) / W.per, n = W.text.length;
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.font = W.font; ctx.lineJoin = 'round'; ctx.lineWidth = W.fs * .03;
    ctx.fillStyle = ctx.strokeStyle = '#000'; ctx.shadowColor = '#000'; ctx.shadowBlur = W.fs * .045 * dpr;
    for (var i = 0; i < n; i++) {
      var a = Math.min(1, k - i);
      if (a <= 0) break;
      var x = W.x + W.xs[i];
      ctx.save();
      if (a < 1) { ctx.beginPath(); ctx.rect(x - W.fs * .2, W.y - W.fs * 1.2, (W.ws[i] + W.fs * .4) * a, W.fs * 1.6); ctx.clip(); }
      ctx.fillText(W.text[i], x, W.y); ctx.strokeText(W.text[i], x, W.y);
      ctx.restore();
      if (a >= 1 && i > W.dropped) {   // sous certaines lettres, l'eau qu'on a poussée se rassemble et coule
        W.dropped = i;
        if (!reduce && W.text[i] !== ' ' && Math.random() < .55)
          drops.push({ x: x + W.ws[i] * (.3 + Math.random() * .4), y: W.y + W.fs * .06, r: 3.2 + Math.random() * 1.2, vy: 0, wait: 300 + Math.random() * 1400, run: true, life: 0 });
      }
    }
    ctx.restore();
    return k < n + 1;
  }

  // ------------------------------------------------------------ boucle
  var running = false, last = 0, fade = 0, fogA = 1, fogGoal = 1, auto = null, refog = 0, hold = null, xf = null;
  function wake() { if (!running && Vw) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function frame(now) {   // une erreur ne doit pas figer la vitre : on s'arrête proprement, et ce qui attendait se fait
    try { step(now); }
    catch (err) {
      running = false; tw = null; auto = null;
      if (hold) { var fn = hold.fn; hold = null; fn(); }
      if (window.console) console.error(err);
    }
  }
  function step(now) {
    var dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    // le regard glisse d'un coin à l'autre
    if (tw) {
      var k = Math.min(1, (now - tw.t0) / tw.d), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      view = { u: tw.a.u + (tw.b.u - tw.a.u) * e, v: tw.a.v + (tw.b.v - tw.a.v) * e, z: tw.a.z + (tw.b.z - tw.a.z) * e, side: tw.a.side + (tw.b.side - tw.a.side) * e,
               b: tw.a.b + (tw.b.b - tw.a.b) * e, wz: tw.b.wz };
      place();
      if (k >= 1) { tw = null; if (tw_done) { var f = tw_done; tw_done = null; f(); } }
    }
    // la main invisible
    if (auto) {
      var p = Math.min(1, (now - auto.t0) / auto.d), idx = p * (auto.pts.length - 1);
      while (auto.i < idx) {
        var a = auto.pts[Math.floor(auto.i)], b2 = auto.pts[Math.min(auto.pts.length - 1, Math.floor(auto.i) + 1)];
        var nx = Math.min(idx, Math.floor(auto.i) + 1), tt = nx - Math.floor(auto.i);
        var q = [a[0] + (b2[0] - a[0]) * tt, a[1] + (b2[1] - a[1]) * tt];
        wipe(auto.p[0], auto.p[1], q[0], q[1], auto.r);
        auto.p = q; auto.i = nx;
        if (nx === idx) break;
      }
      if (p >= 1) auto = null;
    }
    // la buée revient : lentement d'habitude, vite quand on change de coin, de scène ou de page
    var fast = refog || hold;
    fade += dt;
    if (fade > (fast ? 0 : .25)) {
      fade = 0;
      mctx.globalCompositeOperation = 'destination-out';
      mctx.fillStyle = 'rgba(0,0,0,' + (fast ? .16 : .02) + ')';
      mctx.fillRect(0, 0, mask.width, mask.height);
      if (refog && now > refog) refog = 0;
    }
    if (hold && now >= hold.t) { mctx.clearRect(0, 0, mask.width, mask.height); var fn = hold.fn; hold = null; fn(); }
    stepDrops(dt);
    fogA += (fogGoal - fogA) * Math.min(1, dt * (fast ? 7 : 1.6));
    // dessin : la buée (en fondu si la scène vient de changer), moins ce qu'on a essuyé, puis les gouttes
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = 'source-over';
    if (xf) {
      var kx = Math.min(1, (now - xf.t0) / xf.d);
      ctx.globalAlpha = fogA; ctx.drawImage(fogPrev, 0, 0);
      ctx.globalAlpha = fogA * kx; ctx.drawImage(fogBase, 0, 0);
      if (kx >= 1) xf = null;
    } else { ctx.globalAlpha = fogA; ctx.drawImage(fogBase, 0, 0); }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(mask, 0, 0, cv.width, cv.height);
    var writ = drawWrite(now) || (writing && now < writing.t0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawDrops();
    var busy = writ || tw || auto || hold || xf || refog || drops.some(function (d) { return d.run; }) || now - lastWipe < 16000 || Math.abs(fogGoal - fogA) > .01;
    if (busy) requestAnimationFrame(frame); else running = false;
  }
  function draw1() {   // une image fixe (mouvement réduit)
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = fogGoal; ctx.drawImage(fogBase, 0, 0); ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out'; ctx.drawImage(mask, 0, 0, cv.width, cv.height);
    drawWrite(performance.now());
    ctx.globalCompositeOperation = 'source-over';
  }
  // rembuer toute la vitre, puis faire quelque chose derrière (changer de scène, de page)
  function fogOver(fn, ms) {
    fogGoal = 1; auto = null; tw = null; tw_done = null;
    if (reduce) { mctx.clearRect(0, 0, mask.width, mask.height); hold = null; fn(); draw1(); return; }
    hold = { t: performance.now() + ms, fn: fn };
    wake();
  }

  // ------------------------------------------------------------ la main invisible
  function wipePath(r) {   // elle essuie en rond, du centre vers le bord : une tache claire aux bords irréguliers
    var f = focus();
    var w = wide() ? Math.min(600, (Vw - col()) * .8) : Vw * .86, h = wide() ? Math.min(460, Vh * .56) : Vh * .36, g = view.wz || 1;
    w = Math.min(w * g, wide() ? Vw - col() - 40 : Vw); h *= g;
    if (wide() && view.b > .5) { w = Math.min(1080, Vw * .72); h = Math.min(420, Vh * .46); }   // au-dessus du bandeau : en large
    var rx = w / 2 - r * .7, ry = h / 2 - r * .7, ph = Math.random() * TAU, pts = [];
    // d'un tour à l'autre, la spirale s'écarte de moins que la largeur du chiffon : pas de bande de buée oubliée
    var turns = Math.max(3, Math.ceil(.94 * Math.max(rx, ry) / (r * 1.25))), n = turns * 60;
    for (var i = 0; i <= n; i++) {
      var p = i / n, th = ph + p * turns * TAU, k = .06 + .94 * p;
      k *= 1 + .07 * Math.sin(th * 3 + 1.3) + .05 * Math.sin(th * 5 + .4);
      pts.push([f[0] + Math.cos(th) * rx * k, f[1] + Math.sin(th) * ry * k]);
    }
    return pts;
  }
  function autoWipe() {
    var r = wide() ? 58 : 44, pts = wipePath(r);
    if (reduce) { for (var i = 1; i < pts.length; i++) wipe(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], r); lastWipe = -1e9; draw1(); return; }
    auto = { pts: pts, p: pts[0], i: 0, t0: performance.now(), d: 1500 + pts.length * 2, r: r };
    wake();
  }

  // ------------------------------------------------------------ regarder : une partie de page, ou une page du menu
  var active = null, menuOpen = false, leaving = false;
  function look(vd, still, ok) {   // ok() : est-ce encore ce qu'on veut voir ?
    var v = aim(vd), clear = !!vd.clear;
    if (cur == null) {   // l'arrivée : la vitre est embuée, la main essuie
      need(v.s, function () {
        setScene(v.s); view = v; place(); fogA = fogGoal = clear ? 0 : 1;
        root.classList.add('is-ready');
        if (reduce) { if (!still) autoWipe(); else draw1(); return; }
        if (!still) setTimeout(function () { if (ok()) autoWipe(); }, 700);
        wake();
      });
      return;
    }
    if (v.s !== cur) {
      need(v.s);
      fogOver(function () {
        need(v.s, function () {
          if (!ok()) return;
          setScene(v.s); view = v; place();
          fogGoal = clear ? 0 : 1;
          if (still) { if (reduce) draw1(); return; }
          if (reduce) autoWipe(); else setTimeout(function () { if (ok()) autoWipe(); }, 260);
          wake();
        });
      }, 420);
      return;
    }
    // même scène : la buée se reforme pendant que le regard glisse, puis la main essuie le nouveau coin
    fogGoal = clear ? 0 : 1;
    if (reduce) { view = v; place(); mctx.clearRect(0, 0, mask.width, mask.height); drops = []; if (!still) autoWipe(); else draw1(); return; }
    refog = performance.now() + 700; drops = drops.filter(function (d) { return d.run; });
    tw = { a: { u: view.u, v: view.v, z: view.z, side: view.side, b: view.b || 0 }, b: v, t0: performance.now(), d: 1100 };
    tw_done = function () { if (ok() && !still) autoWipe(); };
    wake();
  }
  var secs = root.querySelectorAll('[data-view]');
  function go(i, force) {
    if (cfg.views[i] == null || (i === active && !force) || menuOpen || leaving) return;
    active = i;
    var vw = cfg.views[i];
    writing = null;
    if (vw.w) startWrite(vw.w, vw.s === cur ? 900 : 1500);
    Array.prototype.forEach.call(secs, function (s) { s.classList.toggle('is-active', +s.getAttribute('data-view') === i); });
    look(cfg.views[i], !!cfg.views[i].still, function () { return active === i && !menuOpen && !leaving; });
  }

  // ------------------------------------------------------------ le menu : une fenêtre à petits carreaux
  var menu = document.querySelector('[data-menu]'), mbtn = document.querySelector('[data-menu-btn]');
  var flow = root.querySelector('.bue__flow');
  function openMenu(kbd) {
    menuOpen = true;
    menu.hidden = false; mbtn.setAttribute('aria-expanded', 'true'); mbtn.querySelector('span').textContent = 'Fermer';
    root.classList.add('menu-open'); document.documentElement.classList.add('no-scroll');
    writing = null;
    if (flow) flow.inert = true;
    fogOver(function () {}, 320);
    var first = menu.querySelector('a[aria-current]') || menu.querySelector('a');
    if (first && kbd) first.focus({ preventScroll: true });
  }
  function closeMenu(refocus) {
    if (!menuOpen) return;
    menuOpen = false;
    menu.hidden = true; mbtn.setAttribute('aria-expanded', 'false'); mbtn.querySelector('span').textContent = 'Menu';
    root.classList.remove('menu-open'); document.documentElement.classList.remove('no-scroll');
    if (flow) flow.inert = false;
    if (refocus) mbtn.focus({ preventScroll: true });
    if (active != null) { var i = active; active = null; go(i, true); }
  }
  if (menu && mbtn) {
    // e.detail vaut 0 quand le bouton est actionné au clavier
    mbtn.addEventListener('click', function (e) { if (menuOpen) closeMenu(e.detail === 0); else openMenu(e.detail === 0); });
    // le carreau qu'on choisit reste essuyé pendant que la page change
    menu.addEventListener('click', function (e) { var a = e.target.closest('.pane > a'); if (a) a.classList.add('is-on'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) closeMenu(true); });
  }

  // ------------------------------------------------------------ changer de page, vitre embuée
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download') || reduce) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/(\.html|\/)$/.test(url.pathname) || url.pathname === location.pathname) return;
    e.preventDefault();
    leaving = true;
    var done = false;
    function away() { if (!done) { done = true; location.href = url.href; } }
    fogOver(away, 420);
    setTimeout(away, 1500);   // au cas où le navigateur retiendrait l'animation : on part quand même
  });
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    leaving = false;
    if (menu) Array.prototype.forEach.call(menu.querySelectorAll('.is-on'), function (a) { a.classList.remove('is-on'); });
    if (menuOpen) closeMenu(false);
    if (active != null) { var i = active; active = null; go(i, true); }
  });

  // ------------------------------------------------------------ le doigt, la souris
  var prev = null;
  function free(e) { return !e.target.closest('a, button, summary, h1, h2, h3, p, li, dt, dd, input'); }
  function stroke(a, b, r) { wipe(a[0], a[1], b[0], b[1], r); root.classList.add('has-wiped'); if (reduce) draw1(); }
  // la souris essuie en passant ; le stylet, appuyé
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch' || !Vw || !cur || menuOpen) return;   // essuyer reste possible en mouvement réduit (c'est un geste, pas une animation)
    var p = [e.clientX, e.clientY];
    if (e.pointerType === 'mouse') { if (prev && free(e)) stroke(prev, p); prev = p; return; }
    if (prev) stroke(prev, p, 40);
    prev = p;
  }, { passive: true });
  document.addEventListener('pointerdown', function (e) { if (e.pointerType === 'pen') prev = free(e) ? [e.clientX, e.clientY] : null; }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(function (t) { document.addEventListener(t, function (e) { if (e.pointerType === 'pen') prev = null; }, { passive: true }); });
  document.addEventListener('pointerleave', function () { prev = null; });
  window.addEventListener('blur', function () { prev = null; tprev = null; });
  // le doigt : posé sur la vitre (pas sur un texte ni un bouton), il essuie là où il passe, même pendant que la page
  // défile sous lui. Les événements « touch » continuent pendant le défilement ; les « pointer », eux, s'arrêtent.
  var tprev = null;
  document.addEventListener('touchstart', function (e) {
    tprev = null;
    if (e.touches.length !== 1 || !Vw || !cur || menuOpen || !free(e)) return;
    var t = e.touches[0];
    tprev = [t.clientX, t.clientY];
    stroke(tprev, tprev, 40);
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!tprev || e.touches.length !== 1 || menuOpen) { tprev = null; return; }
    var t = e.touches[0], p = [t.clientX, t.clientY];
    stroke(tprev, p, 40);
    tprev = p;
  }, { passive: true });
  ['touchend', 'touchcancel'].forEach(function (t) { document.addEventListener(t, function () { tprev = null; }, { passive: true }); });

  // ------------------------------------------------------------ taille
  var stage = root.querySelector('.bue__scene');
  function resize() {
    // la scène fait 100lvh : sur téléphone, la barre du navigateur qui se replie ne change pas sa taille,
    // et la vitre n'est pas refaite (ni la scène recadrée) à chaque défilement
    var w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight, d = Math.min(1.5, window.devicePixelRatio || 1);
    if (w === Vw && h === Vh && d === dpr && cv.width) return;
    Vw = w; Vh = h; dpr = d;
    cv.width = fogBase.width = fogPrev.width = Math.round(Vw * dpr);
    cv.height = fogBase.height = fogPrev.height = Math.round(Vh * dpr);
    var keep = null;
    if (mask.width) { keep = document.createElement('canvas'); keep.width = mask.width; keep.height = mask.height; keep.getContext('2d').drawImage(mask, 0, 0); }
    mask.width = Math.round(Vw * MS); mask.height = Math.round(Vh * MS);
    if (keep) mctx.drawImage(keep, 0, 0, mask.width, mask.height);
    brush = makeBrush(R = wide() ? 46 : 38);
    if (writing) layWrite(writing);
    pattern = ctx.createPattern(dropTex, 'repeat');
    if (cur) {
      var vd = active != null ? cfg.views[active] : null;
      if (vd && vd.s === cur) view = aim(vd);
      place();
    }
    if (reduce) draw1(); else wake();
  }

  function start() {
    resize();
    window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (x) { if (x.isIntersecting) go(+x.target.getAttribute('data-view')); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      Array.prototype.forEach.call(secs, function (s) { io.observe(s); });
    }
    go(0);
    // les scènes suivantes se chargent quand la page est calme
    var later = window.requestIdleCallback || function (f) { return setTimeout(f, 1200); };
    later(function () {
      cfg.views.forEach(function (v) { need(v.s); });
      if (menu) {   // les carreaux du menu, pour qu'ils soient là dès qu'on l'ouvre
        Array.prototype.forEach.call(menu.querySelectorAll('img[loading]'), function (im) { im.loading = 'eager'; });
        Array.prototype.forEach.call(menu.querySelectorAll('[data-fog]'), function (f) { new Image().src = f.getAttribute('data-fog'); });
      }
    });
  }
  serif = getComputedStyle(document.documentElement).getPropertyValue('--serif').trim() || serif;
  var ready = 0;
  function one() { if (++ready === 2) start(); }
  dropTex.onload = dropTex.onerror = one;
  dropTex.src = cfg.drops;
  // le mot de la fin s'écrit dans la police du site : on attend qu'elle soit là
  if (document.fonts && document.fonts.load) document.fonts.load('italic 400 100px ' + serif).then(one, one); else one();
})();
