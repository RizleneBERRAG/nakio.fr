/* Libre de nature · la page Événements : une date passée disparaît toute seule.
   Chargé avant site.js. Chaque date d'une liste, chaque mois et chaque fiche portent data-jusqu="AAAAMMJJ" (leur dernier jour). Ceux d'hier et avant sont retirés,
   avec leur cran et leur repère ; s'il reste au moins une date, l'écran « pas encore de date » part aussi.
   (Le site est aussi trié à la construction : ceci ne sert qu'entre deux constructions.) */
(function () {
    "use strict";
    var cadre = document.querySelector(".cadre");
    if (!cadre) { return; }
    var j = new Date(), aujourdhui = j.getFullYear() * 10000 + (j.getMonth() + 1) * 100 + j.getDate();
    /* dans la liste d'un mois, chaque date passée part aussi */
    Array.prototype.slice.call(cadre.querySelectorAll("li[data-jusqu]")).forEach(function (li) {
        if (Number(li.getAttribute("data-jusqu")) < aujourdhui) { li.parentNode.removeChild(li); }
    });
    var txts = Array.prototype.slice.call(cadre.querySelectorAll(".txt"));
    var dates = txts.filter(function (t) { return t.hasAttribute("data-jusqu"); });
    var passees = dates.filter(function (t) { return Number(t.getAttribute("data-jusqu")) < aujourdhui; });
    var partir = passees.slice(), vide = cadre.querySelector("[data-sans-dates]");
    if (vide && dates.length > passees.length) { partir.push(vide); }
    if (!partir.length) { return; }
    var rail = Array.prototype.slice.call(document.querySelectorAll(".rail [data-aller]"));
    var crans = Array.prototype.slice.call(document.querySelectorAll(".crans .cran"));
    partir.forEach(function (t) {
        var i = txts.indexOf(t);
        t.parentNode.removeChild(t);
        if (rail[i]) { rail[i].parentNode.removeChild(rail[i]); }
        if (crans[i]) { crans[i].parentNode.removeChild(crans[i]); }
    });
    Array.prototype.slice.call(document.querySelectorAll(".rail [data-aller]")).forEach(function (b, i) { b.setAttribute("data-aller", String(i)); });
}());
