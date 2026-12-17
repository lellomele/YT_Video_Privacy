"use strict";

(() => {
    if (window !== window.top) return;
    let preferenze = VideoYT.opzioni(null);
    let eccezione = "";
    let inVisione = "";
    let inPartenza = false;
    let revisione = 0;

    function aggiornaFiltro() {
        const attivo = preferenze.modo !== "spento" && preferenze.filtro;
        document.documentElement?.toggleAttribute("data-ytvp-filtro", attivo);
    }

    // È un'eccezione della pagina corrente, senza stato condiviso fra schede.
    function verificaPagina() {
        if (!chrome.runtime?.id || inPartenza || document.prerendering) return;
        if (preferenze.modo === "spento") return;
        const video = VideoYT.leggiVideo(location.href);
        if (!video) {
            inVisione = "";
            eccezione = "";
            return;
        }
        if (video.originale) {
            eccezione = video.id;
            const pulito = new URL(location.href);
            pulito.searchParams.delete("ytvp");
            history.replaceState(history.state, "", pulito.href);
            return;
        }
        if (video.id === eccezione || video.id === inVisione) return;
        inVisione = "";
        eccezione = "";
        if (preferenze.modo === "automatico") {
            inPartenza = true;
            // Evita una voce aggiuntiva nella cronologia per i cambi pagina interni.
            location.replace(VideoYT.destinazione(video));
        }
    }

    function leggi() {
        if (!chrome.runtime?.id) return;
        const richiesta = ++revisione;
        chrome.storage.local.get("preferenze").then(dati => {
            if (richiesta !== revisione) return;
            preferenze = VideoYT.opzioni(dati.preferenze);
            aggiornaFiltro();
            verificaPagina();
        });
    }

    chrome.storage.onChanged.addListener((cambi, area) => {
        if (area !== "local" || !cambi.preferenze) return;
        ++revisione;
        const prima = preferenze.modo;
        preferenze = VideoYT.opzioni(cambi.preferenze.newValue);
        if (prima !== "automatico" && preferenze.modo === "automatico") {
            inVisione = VideoYT.leggiVideo(location.href)?.id || "";
        }
        aggiornaFiltro();
        // L'attivazione si applica al prossimo video, senza interrompere quello attuale.
    });

    function clic(evento) {
        if (preferenze.modo !== "automatico" || !chrome.runtime?.id || document.prerendering) return;
        if (!evento.isTrusted || evento.defaultPrevented || evento.button !== 0 ||
            evento.ctrlKey || evento.shiftKey || evento.altKey || evento.metaKey) return;
        const link = evento.composedPath().find(elemento => elemento instanceof HTMLAnchorElement);
        if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
        const video = VideoYT.leggiVideo(link.href);
        if (!video || video.originale || video.id === eccezione) return;

        evento.preventDefault();
        evento.stopImmediatePropagation();
        // L'utente deve poter tornare ai risultati con il tasto Indietro.
        location.assign(VideoYT.destinazione(video));
    }

    window.addEventListener("click", clic, true);
    window.navigation?.addEventListener("currententrychange", verificaPagina);
    window.addEventListener("yt-navigate-finish", verificaPagina);
    window.addEventListener("popstate", verificaPagina);
    window.addEventListener("pageshow", evento => {
        if (evento.persisted) {
            inPartenza = false;
            leggi();
        }
    });
    document.addEventListener("prerenderingchange", verificaPagina, { once: true });
    document.addEventListener("DOMContentLoaded", aggiornaFiltro, { once: true });

    // Il collegamento nativo del player deve poter riportare alla pagina normale.
    if (document.referrer.startsWith("https://www.youtube-nocookie.com/")) {
        eccezione = VideoYT.leggiVideo(location.href)?.id || "";
    }
    leggi();
})();
