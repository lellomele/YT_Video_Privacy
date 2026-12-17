"use strict";

// Chrome espone testMatchOutcome alle estensioni non pacchettizzate.
// Simulazioni interne, senza richieste agli indirizzi usati come esempio.
(() => {
    const rete = chrome.declarativeNetRequest;
    const pulsante = document.getElementById("prova");
    if (typeof rete.testMatchOutcome !== "function") return;
    const pagina = "https://www.youtube.com/";
    const video = pagina + "watch?v=Kmgo00avvEw";
    const lettore = "https://www.youtube-nocookie.com/embed/Kmgo00avvEw";
    const banner = "https://googleads.g.doubleclick.net/pagead/test";
    const altro = "https://example.org/";
    const prove = [
        [video, "main_frame", altro, altro, "video", 1],
        [video + "&t=90", "main_frame", altro, altro, "video", 2],
        ["https://youtu.be/Kmgo00avvEw?t=90", "main_frame", altro, altro, "video", 3],
        ["https://youtu.be/Kmgo00avvEw", "main_frame", altro, altro, "video", 4],
        ["https://m.youtube.com/watch?v=Kmgo00avvEw", "main_frame", altro, altro, "video", 1],
        ["https://youtube.com/watch?v=Kmgo00avvEw", "main_frame", altro, altro, "video", 1],
        [video + "&list=PLabc", "main_frame", altro, altro],
        [video + "&ytvp=originale", "main_frame", altro, altro],
        [pagina + "results?search_query=Java", "main_frame", pagina, pagina],
        [pagina + "shorts/Kmgo00avvEw", "main_frame", pagina, pagina],
        [video, "sub_frame", altro, altro],
        [video, "main_frame", lettore, lettore],
        [banner, "image", pagina, pagina, "annunci", 10],
        [banner, "script", lettore, lettore, "annunci", 10],
        [pagina + "pagead/test", "ping", pagina, pagina, "annunci", 11],
        [banner, "image", altro, altro],
        [banner, "image", lettore, altro],
        ["https://r1.googlevideo.com/videoplayback", "media", lettore, lettore],
        [video + "&t=8656s", "main_frame", altro, altro, "video", 2],
        [video + "&v=abcdefghijk", "main_frame", altro, altro],
        [video + "&lc=commento", "main_frame", altro, altro],
        [pagina + "live/Kmgo00avvEw", "main_frame", altro, altro],
        [banner, "media", pagina, pagina],
        [banner, "script", altro, pagina],
        [banner, "main_frame", pagina, pagina],
        [lettore, "main_frame", pagina, pagina],
        [lettore + "?ytvp=1", "sub_frame", pagina, pagina],
        [lettore + "?ytvp=1", "main_frame", altro, altro, "_dynamic", 153],
        [lettore + "?ytvp=1&start=90", "main_frame", altro, altro, "_dynamic", 153],
        [pagina + "pagead/test", "image", altro, altro]
    ];

    const esito = document.getElementById("esito");
    let revisione = 0;
    chrome.storage.onChanged.addListener((cambi, area) => {
        if (area !== "local" || !cambi.preferenze) return;
        ++revisione;
        esito.textContent = "";
    });
    pulsante.hidden = false;
    pulsante.onclick = async () => {
        pulsante.disabled = true;
        const corrente = revisione;
        esito.textContent = tr("Checking…", "Verifica in corso…");
        try {
            const dati = await chrome.storage.local.get("preferenze");
            const attive = VideoYT.regoleAttive(VideoYT.opzioni(dati.preferenze));
            const reali = await rete.getEnabledRulesets();
            if (reali.length !== attive.length || !attive.every(id => reali.includes(id))) {
                throw new Error(tr("Active rules do not match your preferences. Reload the extension.", "Le regole attive non corrispondono alle preferenze. Ricarica l’estensione."));
            }
            if (VideoYT.opzioni(dati.preferenze).modo !== "spento") attive.push("_dynamic");
            const errati = [];
            for (const [indice, prova] of prove.entries()) {
                const [url, type, initiator, topUrl, gruppo, numero] = prova;
                const risultato = await rete.testMatchOutcome({ url, type, initiator, topUrl });
                const regole = risultato.matchedRules;
                const ok = attive.includes(gruppo)
                    ? regole.length === 1 && regole[0].rulesetId === gruppo && regole[0].ruleId === numero
                    : regole.length === 0;
                if (!ok) errati.push(indice + 1);
            }
            if (corrente !== revisione) return;
            esito.textContent = (prove.length - errati.length) + tr(" of ", " su ") + prove.length +
                tr(" checks passed. ", " verifiche superate. ") + (errati.length ? tr("Check tests ", "Controllare le prove ") + errati.join(", ") :
                tr("Local simulation. No connections to test sites.", "Simulazione locale, senza connessioni ai siti di prova."));
        } catch (errore) {
            if (corrente === revisione) esito.textContent = tr("Check unavailable. ", "Verifica non disponibile. ") + errore.message;
        } finally {
            pulsante.disabled = false;
        }
    };
})();
