// @ts-check
"use strict";

// Funzioni pure condivise fra le pagine dell'estensione, gli script di Chrome e i test.
const VideoYT = (() => {
    const siti = ["www.youtube.com", "youtube.com", "m.youtube.com"];
    const formatoId = /^[a-zA-Z0-9_-]{11}$/;
    const modalita = ["automatico", "manuale", "spento"];
    const iniziali = Object.freeze({ modo: "spento", filtro: true });

    /** @typedef {{id:string, secondi:number, originale:boolean}} Video */

    /** @param {string} testo @returns {URL|null} */
    function indirizzo(testo) {
        try {
            const url = new URL(testo);
            if (url.protocol !== "https:" || url.port || url.username || url.password) return null;
            return url;
        } catch {
            return null;
        }
    }

    /** @param {string|null} valore @returns {number} */
    function tempo(valore) {
        if (!valore) return 0;
        if (/^\d{1,7}$/.test(valore)) return Number(valore);
        const parti = /^(?:(\d{1,3})h)?(?:(\d{1,5})m)?(?:(\d{1,7})s)?$/i.exec(valore);
        if (!parti) return 0;
        const totale = Number(parti[1] || 0) * 3600 +
                       Number(parti[2] || 0) * 60 + Number(parti[3] || 0);
        return totale <= 9999999 ? totale : 0;
    }

    /** @param {URL} url @param {string} id @returns {Video|null} */
    function dati(url, id) {
        if (!formatoId.test(id)) return null;
        const parametri = url.searchParams;
        const frammento = new URLSearchParams(url.hash.slice(1));
        const inizio = parametri.get("t") || parametri.get("start") ||
            parametri.get("time_continue") || frammento.get("t");
        return { id, secondi: tempo(inizio), originale: parametri.get("ytvp") === "originale" };
    }

    /** Riconosce solo video singoli, senza dedurre il tipo di video dal titolo.
     * @param {string} testo @returns {Video|null} */
    function leggiVideo(testo) {
        const url = indirizzo(testo);
        if (!url) return null;
        const p = url.searchParams;
        const esclusi = ["list", "index", "start_radio", "lc", "live", "live_chat", "playlist", "playnext"];
        if (esclusi.some(nome => p.has(nome)) || p.getAll("feature").includes("live")) return null;
        if (url.hostname === "youtu.be" && !p.has("v")) {
            return dati(url, url.pathname.slice(1));
        }
        if (!siti.includes(url.hostname) || url.pathname !== "/watch") return null;
        const valori = p.getAll("v");
        return valori.length === 1 ? dati(url, valori[0]) : null;
    }

    /** @param {string} testo @returns {Video|null} */
    function leggiLettore(testo) {
        const url = indirizzo(testo);
        if (!url) return null;
        if (url.hostname === "www.youtube-nocookie.com" && url.pathname.startsWith("/embed/")) {
            return dati(url, url.pathname.slice(7));
        }

        return null;
    }

    // Non si inoltrano l'URL integrale o eventuali parametri di condivisione.
    /** @param {Video} video @param {boolean} [originale] */
    function destinazione(video, originale = false) {
        if (!formatoId.test(video.id)) throw new Error("ID video non valido.");
        const url = originale ? new URL("https://www.youtube.com/watch") :
            new URL("https://www.youtube-nocookie.com/embed/" + video.id);
        if (originale) url.searchParams.set("v", video.id);
        else url.searchParams.set("ytvp", "1");
        if (Number.isInteger(video.secondi) && video.secondi > 0 && video.secondi <= 9999999) {
            url.searchParams.set(originale ? "t" : "start", String(video.secondi));
        }
        if (originale) url.searchParams.set("ytvp", "originale");
        return url.href;
    }

    /** @param {unknown} oggetto @returns {{modo:string, filtro:boolean}} */
    function opzioni(oggetto) {
        if (!oggetto || typeof oggetto !== "object" ||
            !("modo" in oggetto) || typeof oggetto.modo !== "string" ||
            !modalita.includes(oggetto.modo) ||
            !("filtro" in oggetto) || typeof oggetto.filtro !== "boolean") {
            return { ...iniziali };
        }
        return { modo: oggetto.modo, filtro: oggetto.filtro };
    }

    /** @param {{modo:string,filtro:boolean}} preferenze */
    function regoleAttive(preferenze) {
        const attive = [];
        if (preferenze.modo === "automatico") attive.push("video");
        if (preferenze.modo !== "spento" && preferenze.filtro) attive.push("annunci");
        return attive;
    }

    /** @param {Video} video @param {boolean} youtube */
    function condividi(video, youtube) {
        const url = new URL(destinazione(video, youtube));
        url.searchParams.delete("ytvp");
        return url.href;
    }

    return { condividi, leggiVideo, leggiLettore, tempo, destinazione, opzioni, regoleAttive, modalita };
})();
