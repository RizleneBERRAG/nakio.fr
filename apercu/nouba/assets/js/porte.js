/* Nouba · la porte tunisienne dessinée en code (bleu du logo, clous noirs en motifs), placée selon l'écran. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function el(nom, attrs, parent) {
    var e = document.createElementNS(NS, nom);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function clous(g, pts, r) {
    pts.forEach(function (p) {
      el("circle", { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: r, fill: "#141414" }, g);
      el("circle", { cx: (p[0] - r * .32).toFixed(1), cy: (p[1] - r * .34).toFixed(1), r: (r * .34).toFixed(2), fill: "rgba(255,255,255,.55)" }, g);
    });
  }
  function ligne(x1, y1, x2, y2, pas) {
    var L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(L / pas)), o = [];
    for (var i = 0; i <= n; i++) o.push([x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n]);
    return o;
  }
  function arc(cx, cy, R, a0, a1, pas) {
    var L = Math.abs(a1 - a0) * R, n = Math.max(1, Math.round(L / pas)), o = [];
    for (var i = 0; i <= n; i++) { var t = a0 + (a1 - a0) * i / n; o.push([cx + R * Math.cos(t), cy + R * Math.sin(t)]); }
    return o;
  }
  function anneau(cx, cy, R, n, decal) {
    var o = [];
    for (var i = 0; i < n; i++) { var t = (i + (decal || 0)) / n * Math.PI * 2; o.push([cx + R * Math.cos(t), cy + R * Math.sin(t)]); }
    return o;
  }

  /* Un battant gauche ; le droit est le même retourné. */
  function battant(svg, w, h, miroir, id) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute("viewBox", "0 0 " + w.toFixed(1) + " " + h.toFixed(1));
    var defs = el("defs", {}, svg);
    var lg = el("linearGradient", { id: "bois" + id, x1: "0", y1: "0", x2: "1", y2: "0" }, defs);
    el("stop", { offset: "0", "stop-color": "#175d98" }, lg);
    el("stop", { offset: ".45", "stop-color": "#2176bd" }, lg);
    el("stop", { offset: "1", "stop-color": "#1a66a6" }, lg);
    var vg = el("linearGradient", { id: "ombre" + id, x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
    el("stop", { offset: "0", "stop-color": "rgba(255,255,255,.07)" }, vg);
    el("stop", { offset: ".55", "stop-color": "rgba(0,0,0,0)" }, vg);
    el("stop", { offset: "1", "stop-color": "rgba(0,0,0,.22)" }, vg);
    var g = el("g", miroir ? { transform: "translate(" + w.toFixed(1) + ",0) scale(-1,1)" } : {}, svg);
    el("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#bois" + id + ")" }, g);
    // planches
    for (var x = w / 5; x < w - 2; x += w / 5) {
      el("line", { x1: x, y1: 0, x2: x, y2: h, stroke: "rgba(0,0,0,.13)", "stroke-width": 1 }, g);
      el("line", { x1: x + 1.2, y1: 0, x2: x + 1.2, y2: h, stroke: "rgba(255,255,255,.07)", "stroke-width": 1 }, g);
    }
    // battement (bord qui rejoint l'autre battant)
    el("rect", { x: w - Math.max(4, w * .035), y: 0, width: Math.max(4, w * .035), height: h, fill: "rgba(0,0,0,.18)" }, g);
    el("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#ombre" + id + ")" }, g);

    var m = Math.max(7, w * .075), pas = Math.max(8.5, w * .072), r = Math.max(1.6, w * .0145);
    var pts = [];
    pts = pts.concat(arc(w, w, w - m, Math.PI, Math.PI * 1.5 - .04, pas));          // l'arc
    pts = pts.concat(ligne(m, w + pas, m, h - m, pas));                               // bord du gond
    pts = pts.concat(ligne(m + pas, h - m, w - m - pas, h - m, pas));                 // bas
    pts = pts.concat(ligne(w - m, m + pas * 1.4, w - m, h - m, pas));                 // bord du milieu
    // panneau en arc avec rosace
    var cx = w * .5, a = w * .27, y0 = w * 1.08, y1 = h * .6;
    pts = pts.concat(arc(cx, y0, a, Math.PI, Math.PI * 2, pas * .9));
    pts = pts.concat(ligne(cx - a, y0 + pas, cx - a, y1, pas * .9));
    pts = pts.concat(ligne(cx + a, y0 + pas, cx + a, y1, pas * .9));
    pts = pts.concat(ligne(cx - a + pas, y1, cx + a - pas, y1, pas * .9));
    var ry = (y0 + y1) / 2 + a * .15;
    pts = pts.concat(anneau(cx, ry, a * .62, 12, 0), anneau(cx, ry, a * .3, 6, .5), [[cx, ry]]);
    // ceinture et panneau bas en croix
    var yb = h * .655, yh = h - m * 2.4;
    pts = pts.concat(ligne(m + pas, yb, w - m - pas, yb, pas));
    pts = pts.concat(ligne(cx - a, yb + pas * 1.4, cx + a, yh, pas * .95), ligne(cx + a, yb + pas * 1.4, cx - a, yh, pas * .95));
    clous(g, pts, r);
    // heurtoir
    var hx = w - m * 2.7, hy = h * .5, R = w * .07;
    el("circle", { cx: hx, cy: hy - R * 1.1, r: R * .32, fill: "#141414" }, g);
    el("circle", { cx: hx, cy: hy, r: R, fill: "none", stroke: "#141414", "stroke-width": Math.max(1.6, w * .016) }, g);
  }

  /* Disposition selon l'écran : "large" (ordinateur), "paysage" (téléphone couché) ou "portrait" */
  function mode(W, H) { return W >= 980 && H >= 560 ? "large" : W > H ? "paysage" : "portrait"; }

  var Porte = {
    mode: mode,
    placer: function (intro) {
      var W = intro.clientWidth, H = intro.clientHeight, m = mode(W, H);
      var haut, bas, ew, maxw, cadre;
      if (m === "large") { haut = 96; bas = 64; ew = Math.min(230, H * .23); maxw = 400; cadre = 18; }
      else if (m === "paysage") { haut = 56; bas = 18; ew = Math.min(W * .2, H * .26); maxw = W * .3; cadre = 10; }
      else { haut = 66; bas = 112; ew = Math.min(W * .4, Math.max(110, H * .2)); maxw = W * .64; cadre = 12; }
      var eh = ew * 402 / 560;
      var top = haut + eh * 1.0;
      var dispo = H - bas - top - cadre - 12;
      var pw = dispo / 1.55;
      if (pw > maxw) pw = maxw;
      var ph = pw * 1.55;
      var s = intro.style;
      s.setProperty("--pw", pw.toFixed(1) + "px"); s.setProperty("--ph", ph.toFixed(1) + "px");
      s.setProperty("--cadre", cadre + "px"); s.setProperty("--ew", ew.toFixed(1) + "px");
      document.getElementById("enseigne").style.top = haut - 4 + "px";
      document.getElementById("porte").style.top = top.toFixed(1) + "px";
      var sol = document.getElementById("lumiere-sol");
      sol.style.top = (top + cadre + ph + 12 - pw * .45).toFixed(1) + "px";
      var plaque = document.getElementById("plaque");
      var px = W / 2 + pw / 2 + cadre + 18;
      plaque.style.display = px + 40 < W - 8 ? "" : "none";
      plaque.style.left = px.toFixed(1) + "px"; plaque.style.top = (top + cadre + ph * .42).toFixed(1) + "px";
      var rue = document.getElementById("rue");
      rue.style.transformOrigin = "50% " + ((top + cadre + ph * .6) / H * 100).toFixed(1) + "%";
      battant(document.getElementById("bg"), pw / 2, ph, false, "g");
      battant(document.getElementById("bd"), pw / 2, ph, true, "d");
      return m;
    }
  };
  window.Porte = Porte;
})();
