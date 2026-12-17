"use strict";

let lingua = "en";
function tr(en, it) {
    return lingua === "it" ? it : en;
}

function applicaLingua(valore) {
    lingua = valore === "it" ? "it" : "en";
    document.documentElement.lang = lingua;
    document.getElementById("lingua").value = lingua;
    for (const nodo of document.querySelectorAll("[data-it]")) {
        if (!nodo.dataset.en) nodo.dataset.en = nodo.textContent;
        nodo.textContent = tr(nodo.dataset.en, nodo.dataset.it);
    }
    const aiuto = document.querySelector(".guida a");
    if (aiuto) {
        document.title = tr("Set up YT Video Privacy", "Configura YT Video Privacy");
        aiuto.href = "https://support.google.com/youtube/answer/14129599?hl=" + lingua;
        document.querySelector(".percorso").setAttribute("aria-label", tr("Video destination", "Percorso del video"));
    }
    for (const id of ["notaLocale", "esito", "avviso"]) {
        const nodo = document.getElementById(id);
        if (nodo) nodo.textContent = "";
    }
}
