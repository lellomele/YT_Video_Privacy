"use strict";

(() => {
    if (window !== window.top) return;
    let ultimo = null;
    let aggiornato = false;
    // L'evento della riproduzione evita di osservare tutta la pagina o usare un timer.
    function controlla(evento) {
        if (!evento.isTrusted || !chrome.runtime?.id || !(evento.target instanceof HTMLVideoElement)) return;
        const lettore = evento.target.closest("#movie_player");
        if (!lettore) return;
        if (!lettore.classList.contains("ad-showing")) {
            ultimo = null;
            return;
        }
        const candidati = lettore.querySelectorAll(
            "button.ytp-skip-ad-button, button.ytp-ad-skip-button-modern, button.ytp-ad-skip-button"
        );
        for (const tasto of candidati) {
            if (tasto.disabled || tasto.closest('a, [hidden], [inert], [aria-disabled="true"], [aria-hidden="true"]')) continue;
            if (!tasto.checkVisibility({opacityProperty:true,visibilityProperty:true}) ||
                !tasto.getClientRects().length || getComputedStyle(tasto).pointerEvents === "none") continue;
            if (ultimo === tasto) return;
            ultimo = tasto;
            tasto.click();
            return;
        }
        ultimo = null;
    }

    function applica(dati) {
        const p = VideoYT.opzioni(dati);
        document.removeEventListener("timeupdate", controlla, true);
        ultimo = null;
        if (p.modo !== "spento" && p.filtro) document.addEventListener("timeupdate", controlla, true);
    }
    chrome.storage.onChanged.addListener((cambi, area) => {
        if (area !== "local" || !cambi.preferenze) return;
        aggiornato = true;
        applica(cambi.preferenze.newValue);
    });
    chrome.storage.local.get("preferenze").then(dati => {
        if (!aggiornato) applica(dati.preferenze);
    });
})();
