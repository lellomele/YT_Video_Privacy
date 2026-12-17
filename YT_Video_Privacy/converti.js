"use strict";
(() => {
    const origine = document.getElementById("origine");
    const risultato = document.getElementById("risultato");
    const copia = document.getElementById("copiaLocale");
    const nota = document.getElementById("notaLocale");
    function aggiorna() {
        const testo = origine.value.trim();
        const video = VideoYT.leggiVideo(testo);
        risultato.value = video ? VideoYT.condividi(video, false) : "";
        copia.disabled = !video;
        nota.textContent = testo && !video ? tr("Enter an HTTPS link to a single YouTube video.", "Inserisci il link HTTPS di un singolo video YouTube.") : "";
    }
    origine.oninput = aggiorna;
    document.getElementById("pulisci").onclick = () => {
        origine.value = "";
        aggiorna();
        origine.focus();
    };
    copia.onclick = async () => {
        if (!risultato.value) return;
        try {
            await navigator.clipboard.writeText(risultato.value);
            nota.textContent = tr("Link copied.", "Link copiato.");
        } catch {
            risultato.select();
            nota.textContent = tr("Press Ctrl + C to copy the selected link.", "Premi Ctrl + C per copiare il link selezionato.");
        }
    };
    window.addEventListener("pagehide", () => {
        origine.value = "";
        aggiorna();
    });
    aggiorna();
})();
