/* KRIS Auto Service · « La tournée » · demander un passage.
   Le site n'a pas de serveur : le formulaire compose le message et l'ouvre dans WhatsApp (son canal : « Appel ou
   WhatsApp ») ou dans la messagerie du visiteur, qui le relit et l'envoie lui-même. Rien n'est enregistré ici.
   Une adresse en ?pour=freins (depuis la page des tarifs) coche d'avance l'intervention. */
(function () {
    "use strict";
    var f = document.getElementById("demande");
    if (!f) { return; }
    var bilan = document.getElementById("bilan"), pret = document.getElementById("pret"), canal = document.getElementById("pret-canal");
    var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var NOMS = {
        diagnostic: "diagnostic (voyant allumé)", revision: "révision", freins: "freins", batterie: "batterie", bougies: "bougies",
        amortisseurs: "amortisseurs", alternateur: "démarreur ou alternateur", pneus: "pneus", autres: "autre intervention"
    };

    var pour = (window.location.search.match(/[?&]pour=([a-z]+)/) || [])[1];
    if (pour) {
        var c = f.querySelector('input[name="travaux"][value="' + pour + '"]');
        if (c) { c.checked = true; }
    }

    function val(n) { var el = f.elements[n]; return el && el.value !== undefined ? String(el.value).trim() : ""; }
    function coches(n) { return [].slice.call(f.querySelectorAll('input[name="' + n + '"]:checked')).map(function (i) { return i.value; }); }
    function dire(id, msg, el) {
        var p = document.getElementById(id + "-err");
        if (p) { p.textContent = msg || ""; }
        if (el) { if (msg) { el.setAttribute("aria-invalid", "true"); } else { el.removeAttribute("aria-invalid"); } }
    }
    /* ce qui manque : le premier de la liste reçoit le focus */
    function verifier() {
        var fautes = [];
        function test(id, ok, msg, el, cible) { dire(id, ok ? "" : msg, el); if (!ok) { fautes.push(cible || el); } }
        test("vehicule", val("vehicule").length >= 2, "Indiquez la marque et le modèle.", f.elements.vehicule);
        test("travaux", coches("travaux").length > 0 || val("probleme").length >= 3,
            "Choisissez au moins une intervention, ou décrivez ce que vous constatez.", null, f.querySelector('input[name="travaux"]'));
        test("lieu", coches("lieu").length > 0, "Dites où sera la voiture.", null, f.querySelector('input[name="lieu"]'));
        test("commune", val("commune").length >= 2, "Indiquez la commune.", f.elements.commune);
        test("nom", val("nom").length >= 2, "Indiquez votre nom.", f.elements.nom);
        test("tel", val("tel").replace(/\D/g, "").length >= 10, "Indiquez un numéro de téléphone (10 chiffres).", f.elements.tel);
        var m = val("mail");
        test("mail", !m || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m), "Cette adresse e-mail semble incomplète.", f.elements.mail);
        return fautes;
    }

    function message() {
        var l = [], a = val("annee"), carb = coches("carburant")[0];
        l.push("Bonjour Kris, je voudrais votre passage.");
        l.push("");
        l.push("Véhicule : " + val("vehicule") + (a ? " (" + a + ")" : "") + (carb ? ", " + carb : ""));
        var t = coches("travaux").map(function (k) { return NOMS[k] || k; });
        if (t.length) { l.push("À faire : " + t.join(", ")); }
        if (val("probleme")) { l.push("Ce que je constate : " + val("probleme")); }
        l.push("Lieu : " + coches("lieu")[0] + ", à " + val("commune"));
        var j = coches("jours"), mo = coches("moment");
        if (j.length || mo.length) { l.push("Disponibilités : " + [j.join(", "), mo.join(" ou ")].filter(Boolean).join(", ")); }
        l.push("");
        l.push(val("nom") + " · " + val("tel") + (val("mail") ? " · " + val("mail") : ""));
        return l.join("\n");
    }

    /* après un premier essai, les erreurs se mettent à jour à mesure qu'on corrige */
    function revoir() { if (f.classList.contains("essaye")) { verifier(); } }
    f.addEventListener("input", revoir);
    f.addEventListener("change", revoir);

    var par = "whatsapp";
    f.addEventListener("click", function (e) {
        var b = e.target.closest("[data-par]");
        if (b) { par = b.getAttribute("data-par"); }
    });
    f.addEventListener("submit", function (e) {
        e.preventDefault();
        if (e.submitter && e.submitter.getAttribute("data-par")) { par = e.submitter.getAttribute("data-par"); }
        f.classList.add("essaye");
        var fautes = verifier();
        if (fautes.length) {
            bilan.textContent = fautes.length === 1 ? "Il manque une information." : "Il manque " + fautes.length + " informations.";
            var el = fautes[0];
            if (el) {
                (el.closest(".champ, .choix, .lieux, .partie") || el).scrollIntoView({ block: "center", behavior: calme ? "auto" : "smooth" });
                el.focus({ preventScroll: true });
            }
            return;
        }
        bilan.textContent = "";
        var texte = message();
        canal.textContent = par === "email" ? "votre messagerie" : "WhatsApp";
        pret.hidden = false;
        if (par === "email") {
            window.location.href = "mailto:krisautoservice74@gmail.com?subject=" + encodeURIComponent("Demande de passage : " + val("vehicule"))
                + "&body=" + encodeURIComponent(texte);
        } else {
            var url = "https://wa.me/33664623004?text=" + encodeURIComponent(texte);
            var w = window.open(url, "_blank");
            if (w) { try { w.opener = null; } catch (x) { /* rien */ } } else { window.location.href = url; }
        }
        pret.focus({ preventScroll: true });
    });
}());
