"use strict";

const elemento = id => document.getElementById(id);
const guida = document.body.classList.contains("guida");
function statoAttuale() {
    return {
    automatico: tr("Single videos open on youtube-nocookie.com.", "I video singoli si aprono con youtube-nocookie.com."),
    manuale: tr("Open a YouTube video and choose whether to switch players here.", "Apri un video su YouTube e scegli qui se convertirlo."),
    spento: tr("Conversion and filtering are off. Reload open pages.", "Conversione e filtri disattivati. Ricarica le pagine già aperte.")
}[preferenze.modo];
}
let preferenze = VideoYT.opzioni(null);
let scheda;
let video;
let lettore;

function mostra(testo, errore = false) {
    elemento("avviso").textContent = testo;
    elemento("avviso").classList.toggle("errore", errore);
}

function disegna() {
    const spento = preferenze.modo === "spento";
    for (const radio of document.querySelectorAll('input[name="modo"]')) {
        radio.checked = radio.value === preferenze.modo;
    }
    elemento("filtro").checked = !spento && preferenze.filtro;
    elemento("filtro").disabled = spento;
    elemento("stato").textContent = statoAttuale();
    if (guida) return;

    elemento("azioni").hidden = !lettore && (!video || spento);
    elemento("apri").textContent = lettore ? tr("Open on YouTube this time", "Apri su YouTube per questa volta") : tr("Open in privacy-enhanced mode", "Apri in privacy avanzata");
    elemento("condividi").hidden = spento;
    if (!lettore && !video && !spento && !elemento("avviso").classList.contains("errore")) {
        mostra(tr("Select a single video to use these controls.", "Seleziona un singolo video per usare i comandi."));
    }
}

// Il player può essere già avanti rispetto all'istante specificato nel link.
// Se il sito non è raggiungibile resta disponibile il tempo iniziale dell'URL.
async function posizioneCorrente() {
    try {
        const risposta = await chrome.tabs.sendMessage(scheda.id, { tipo: "posizione" }, { frameId: 0 });
        if (risposta?.id === video.id && Number.isInteger(risposta.secondi) && risposta.secondi >= 0) {
            return { ...video, secondi: risposta.secondi };
        }
    } catch {
        // Una pagina già aperta prima dell'installazione può essere priva dello script.
    }
    return video;
}

async function salva(evento) {
    const nuove = { ...preferenze };
    if (evento.target.name === "modo") nuove.modo = evento.target.value;
    else nuove.filtro = evento.target.checked;

    elemento("comandi").disabled = true;
    mostra("");
    try {
        const esito = await chrome.runtime.sendMessage({ tipo: "imposta", preferenze: nuove });
        if (!esito?.preferenze) throw new Error(esito?.errore || tr("No response available.", "Risposta non disponibile."));
        preferenze = esito.preferenze;
        if (guida) mostra(tr("Preferences saved.", "Preferenze salvate."));
    } catch (errore) {
        mostra(tr("Could not save preferences. ", "Salvataggio non riuscito. ") + errore.message, true);
    } finally {
        disegna();
        elemento("comandi").disabled = false;
    }
}

async function inizializza() {
    document.querySelector(".versione").textContent = "v" + chrome.runtime.getManifest().version;
    const dati = await chrome.storage.local.get(["preferenze", "lingua"]);
    applicaLingua(dati.lingua);
    elemento("lingua").onchange = async evento => {
        const scelta = evento.target.value;
        try {
            await chrome.storage.local.set({ lingua: scelta });
            applicaLingua(scelta);
            disegna();
        } catch {
            elemento("lingua").value = lingua;
            mostra(tr("Language not saved.", "Lingua non salvata."), true);
        }
    };
    preferenze = VideoYT.opzioni(dati.preferenze);
    elemento("comandi").addEventListener("change", salva);

    if (guida) {
        elemento("chiudi").onclick = async () => {
            const corrente = await chrome.tabs.getCurrent();
            if (corrente) await chrome.tabs.remove(corrente.id);
        };
    } else {
        [scheda] = await chrome.tabs.query({ active: true, currentWindow: true });
        lettore = VideoYT.leggiLettore(scheda?.url || "");
        video = lettore || VideoYT.leggiVideo(scheda?.url || "");
        elemento("info").onclick = () => chrome.runtime.openOptionsPage();
        elemento("apri").onclick = async () => {
            if (!video) return;
            try {
                const posizione = await posizioneCorrente();
                const attuale = await chrome.tabs.get(scheda.id);
                const sorgente = lettore ? VideoYT.leggiLettore : VideoYT.leggiVideo;
                if (!attuale.active || sorgente(attuale.url)?.id !== posizione.id) {
                    mostra(tr("The video changed. Reopen the popup.", "Il video è cambiato. Riapri il pannello."), true);
                    return;
                }
                const url = lettore && preferenze.modo !== "automatico"
                    ? VideoYT.condividi(posizione, true)
                    : VideoYT.destinazione(posizione, Boolean(lettore));
                await chrome.tabs.update(scheda.id, { url });
                window.close();
            } catch {
                mostra(tr("Cannot open this video in the current tab.", "Impossibile aprire il video in questa scheda."), true);
            }
        };
        elemento("copia").onclick = () => copia(false);
        elemento("normale").onclick = () => copia(true);
        async function copia(youtube) {
            if (!video) return;
            const selezione = elemento("istante").checked ? await posizioneCorrente() : video;
            const link = VideoYT.condividi(selezione, youtube);
            try {
                await navigator.clipboard.writeText(link);
                mostra(youtube ? tr("YouTube link copied.", "Link YouTube copiato.") : tr("youtube-nocookie.com link copied.", "Link youtube-nocookie.com copiato."));
            } catch {
                mostra(tr("Copy this link manually: ", "Copia manualmente il link ") + link, true);
            }
        }
    }
    disegna();
    elemento("comandi").disabled = false;

    chrome.storage.onChanged.addListener((cambi, area) => {
        if (area === "local" && cambi.lingua) {
            applicaLingua(cambi.lingua.newValue);
            disegna();
        }
        if (area === "local" && cambi.preferenze) {
            preferenze = VideoYT.opzioni(cambi.preferenze.newValue);
            mostra("");
            disegna();
        }
    });
}

inizializza().catch(errore => mostra(tr("Settings unavailable. ", "Configurazione non disponibile. ") + errore.message, true));
