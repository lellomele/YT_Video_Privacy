"use strict";

(() => {
    if (window !== window.top) return;
    const video = VideoYT.leggiLettore(location.href);
    if (!video) return;

    // Vista e tempo restano nella scheda. Nessuna lettura dei cookie o del flusso video.
    let automatico = false;
    chrome.storage.local.get("preferenze").then(dati => {
        automatico = VideoYT.opzioni(dati.preferenze).modo === "automatico";
    });
    chrome.storage.onChanged.addListener((cambi, area) => {
        if (area === "local" && cambi.preferenze) {
            automatico = VideoYT.opzioni(cambi.preferenze.newValue).modo === "automatico";
        }
    });

    function apriOriginale(evento) {
        if (!automatico || !evento.isTrusted || !chrome.runtime?.id) return;
        const link = evento.composedPath().find(elemento => elemento instanceof HTMLAnchorElement);
        if (!link) return;
        const destinazione = VideoYT.leggiVideo(link.href);
        if (destinazione?.id !== video.id) return;
        const tempo = document.querySelector("#movie_player:not(.ad-showing):not(.ad-interrupting) video")?.currentTime;
        if (Number.isFinite(tempo) && tempo > 0) destinazione.secondi = Math.floor(tempo);
        link.href = VideoYT.destinazione(destinazione, true);
    }
    window.addEventListener("click", apriOriginale, true);
    window.addEventListener("auxclick", apriOriginale, true);
})();
