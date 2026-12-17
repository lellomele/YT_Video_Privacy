"use strict";

// Legge la posizione solo su richiesta del pulsante di apertura. Non salva dati.
chrome.runtime.onMessage.addListener((messaggio, mittente, rispondi) => {
    if (mittente.id !== chrome.runtime.id || mittente.url !== chrome.runtime.getURL("popup.html") ||
        messaggio?.tipo !== "posizione") return false;
    const video = VideoYT.leggiVideo(location.href) || VideoYT.leggiLettore(location.href);
    const lettore = document.querySelector("#movie_player");
    const elemento = lettore?.querySelector("video.html5-main-video") || lettore?.querySelector("video");
    if (!video || !elemento || elemento.readyState === 0 || lettore.classList.contains("ad-showing") ||
        lettore.classList.contains("ad-interrupting") || !Number.isFinite(elemento.currentTime)) {
        rispondi(null);
    } else {
        rispondi({ id: video.id, secondi: Math.floor(elemento.currentTime) });
    }
    return false;
});
