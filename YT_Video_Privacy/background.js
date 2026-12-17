"use strict";
importScripts("video.js");

// La lingua del pannello è indipendente dalle preferenze di rete.
async function leggiPreferenze() {
    const dati = await chrome.storage.local.get("preferenze");
    return VideoYT.opzioni(dati.preferenze);
}

// Identità dell'estensione per il lettore aperto senza una pagina incorporante.
// L'URL è solo un valore dell'intestazione. Non viene visitato dal browser.
async function identificaLettore(attivo) {
    const regola = {
        id: 153,
        action: {
            type: "modifyHeaders",
            requestHeaders: [{
                header: "Referer", operation: "set",
                value: "https://" + chrome.runtime.id + ".chromiumapp.org/"
            }]
        },
        condition: {
            regexFilter: "^https://www\\.youtube-nocookie\\.com/embed/[A-Za-z0-9_-]{11}\\?ytvp=1(&start=[0-9]{1,7})?$",
            isUrlFilterCaseSensitive: true,
            resourceTypes: ["main_frame"],
            requestMethods: ["get"]
        }
    };
    await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [regola.id], addRules: attivo ? [regola] : []
    });
}

async function applicaRegole(preferenze) {
    const abilitate = VideoYT.regoleAttive(preferenze);
    await chrome.declarativeNetRequest.updateEnabledRulesets({
        enableRulesetIds: abilitate,
        disableRulesetIds: ["annunci", "video"].filter(id => !abilitate.includes(id))
    });
}

async function configura(nuove) {
    const precedenti = await leggiPreferenze();
    const preferenze = nuove ? VideoYT.opzioni(nuove) : precedenti;
    try {
        await identificaLettore(preferenze.modo !== "spento");
        await applicaRegole(preferenze);
        if (nuove) await chrome.storage.local.set({ preferenze });
    } catch (errore) {
        await identificaLettore(precedenti.modo !== "spento");
        await applicaRegole(precedenti);
        throw errore;
    }
    await titolo(preferenze);
    return preferenze;
}

async function titolo(preferenze) {
    const { lingua } = await chrome.storage.local.get("lingua");
    const stato = lingua === "it" ? { automatico: "Automatico", manuale: "Manuale", spento: "Disattivato" } :
        { automatico: "Automatic", manuale: "Manual", spento: "Off" };
    await chrome.action.setTitle({ title: "YT Video Privacy · " + stato[preferenze.modo] });
}

chrome.storage.onChanged.addListener((cambi, area) => {
    if (area === "local" && cambi.lingua) leggiPreferenze().then(titolo);
});

// Serializza cambi di modalità ravvicinati, anche da due finestre.
let coda = Promise.resolve();
function aggiorna(nuove) {
    const esito = coda.then(() => configura(nuove));
    coda = esito.catch(errore => console.error("Regole non aggiornate", errore.message));
    return esito;
}

chrome.runtime.onInstalled.addListener(evento => {
    aggiorna();
    if (evento.reason === "install") chrome.runtime.openOptionsPage();
});
chrome.runtime.onStartup.addListener(() => aggiorna());

chrome.runtime.onMessage.addListener((messaggio, mittente, rispondi) => {
    const interne = ["popup.html", "benvenuto.html"].map(p => chrome.runtime.getURL(p));
    if (mittente.id !== chrome.runtime.id || !interne.includes(mittente.url)) return false;
    if (messaggio?.tipo !== "imposta") return false;
    aggiorna(messaggio.preferenze).then(
        preferenze => rispondi({ preferenze }),
        errore => rispondi({ errore: errore.message })
    );
    return true;
});
