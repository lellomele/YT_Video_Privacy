"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const path = require("node:path");
const fs = require("node:fs");
const codice = nome => fs.readFileSync(path.join(__dirname, "..", "YT_Video_Privacy", nome), "utf8");

const id = "Kmgo00avvEw";
const sito = "https://www.youtube.com/";
const originale = sito + "watch?v=" + id;
const modificato = "https://www.youtube-nocookie.com/embed/" + id + "?ytvp=1";
const risultati = sito + "results?search_query=java";
const auto = { modo: "automatico", filtro: true };
const attendi = () => new Promise(resolve => setImmediate(resolve));

// Una finestra per ciascun contesto V8. Nessun accesso alla rete o alle schede reali.
async function pagina(url, opzioni = auto, provenienza = "", sottoframe = false) {
    class Link {
        constructor(href) { this.href = href; }
        hasAttribute() { return false; }
    }
    const azioni = [];
    let filtro = false;
    let cambiato;
    const eventi = {};
    const registra = (nome, callback) => { eventi[nome] = callback; };
    const posizione = {
        href: url,
        replace(valore) { azioni.push(["sostituisci", valore]); },
        assign(valore) { azioni.push(["apri", valore]); }
    };
    const finestra = { addEventListener: registra, navigation: { addEventListener: registra } };
    finestra.top = sottoframe ? {} : finestra;
    const contesto = vm.createContext({
        URL, URLSearchParams, HTMLAnchorElement: Link, location: posizione, window: finestra,
        document: {
            referrer: provenienza,
            documentElement: { toggleAttribute(nome, acceso) { filtro = acceso; } },
            addEventListener: registra
        },
        history: { replaceState(stato, titolo, nuovo) {
            posizione.href = nuovo;
            eventi.currententrychange();
        } },
        chrome: {
            runtime: { id: "test" },
            storage: {
                local: { get: async () => ({ preferenze: opzioni }) },
                onChanged: { addListener(callback) { cambiato = callback; } }
            }
        }
    });
    vm.runInContext(codice("video.js"), contesto);
    vm.runInContext(codice("content.js"), contesto);
    await attendi();
    return {
        azioni, eventi, posizione, filtro: () => filtro,
        imposta(nuove) {
            opzioni = nuove;
            cambiato({ preferenze: { newValue: nuove } }, "local");
        },
        vai(indirizzo) {
            posizione.href = indirizzo;
            eventi.currententrychange();
            eventi["yt-navigate-finish"]();
        },
        clic(href, dettagli = {}) {
            const link = new Link(href);
            link.target = dettagli.target || "";
            eventi.click({
                composedPath: () => [{}, link], button: 0, isTrusted: true,
                preventDefault() {}, stopImmediatePropagation() {}, ...dettagli
            });
        }
    };
}

test("Clic sul titolo e ritorno alla ricerca", async () => {
    const p = await pagina(risultati);
    p.clic(originale + "&pp=segnaposto");
    assert.deepEqual(p.azioni, [["apri", modificato]]);
    assert.equal(p.filtro(), true);
});

test("Ctrl, Maiusc, tasto centrale, nuova scheda e click sintetici restano nativi", async () => {
    const p = await pagina(risultati);
    for (const dettagli of [{ctrlKey:true}, {shiftKey:true}, {altKey:true}, {button:1},
        {target:"_blank"}, {isTrusted:false}, {defaultPrevented:true}]) p.clic(originale, dettagli);
    assert.deepEqual(p.azioni, []);
});

test("Cambio interno con due eventi, una sola sostituzione", async () => {
    const p = await pagina(risultati);
    p.vai(originale + "&si=abc&t=2m");
    assert.deepEqual(p.azioni, [["sostituisci", modificato + "&start=120"]]);
});

test("Ritorno alla pagina originale una sola volta e indipendenza fra schede", async () => {
    const p = await pagina(originale + "&ytvp=originale");
    assert.equal(p.posizione.href, originale);
    p.vai(originale + "&t=20");
    assert.deepEqual(p.azioni, []);
    const altra = await pagina(originale);
    assert.deepEqual(altra.azioni, [["sostituisci", modificato]]);
    p.vai(risultati);
    p.vai(originale);
    assert.deepEqual(p.azioni, [["sostituisci", modificato]]);
});

test("Link nativo del player, nessun ciclo", async () => {
    const p = await pagina(originale, auto, "https://www.youtube-nocookie.com/");
    assert.equal(p.azioni.length, 0);
});

test("Attivare il filtro o cambiare modalità non interrompe la riproduzione", async () => {
    const p = await pagina(originale, {modo:"manuale", filtro:true});
    assert(p.filtro());
    p.clic(originale);
    p.imposta({modo:"spento", filtro:true});
    assert.equal(p.filtro(), false);
    p.imposta({modo:"automatico", filtro:false});
    assert.equal(p.filtro(), false);
    assert.deepEqual(p.azioni, []);
    p.clic(originale);
    assert.deepEqual(p.azioni, [["apri", modificato]]);
});

test("Auto rispetta il video già aperto anche al cambio di tempo", async () => {
    const p = await pagina(originale, {modo:"manuale", filtro:true});
    p.imposta(auto);
    p.vai(originale + "&t=65");
    assert.deepEqual(p.azioni, []);
    p.vai(sito + "watch?v=abcdefghijk");
    assert.deepEqual(p.azioni, [["sostituisci", "https://www.youtube-nocookie.com/embed/abcdefghijk?ytvp=1"]]);
});

test("Off lascia invariata anche la cronologia", async () => {
    const url = originale + "&ytvp=originale";
    const p = await pagina(url, {modo:"spento", filtro:true});
    assert.equal(p.posizione.href,url);
    assert.deepEqual(p.azioni,[]);
});

test("Nessuna azione nei frame incorporati", async () => {
    const p = await pagina(originale, auto, "", true);
    assert.equal(p.filtro(), false);
    assert.deepEqual(p.azioni, []);
    assert.deepEqual(p.eventi, {});
});

test("Passaggio tra lettori alla posizione corrente, senza usare il tempo di uno spot", () => {
    let ricevi;
    let risposta;
    let spot = false;
    const radice = "chrome-extension://test/";
    const mittente = {id:"test", url:radice + "popup.html"};
    const contesto = vm.createContext({
        URL, URLSearchParams, location:{href:originale},
        document:{querySelector:()=>({
            classList:{contains:nome => nome === "ad-showing" && spot},
            querySelector:()=>({currentTime:93.7})
        })},
        chrome:{runtime:{ id:"test", getURL:p=>radice+p, onMessage:{addListener:fn=>{ricevi=fn;}} }}
    });
    vm.runInContext(codice("video.js"), contesto);
    vm.runInContext(codice("posizione.js"), contesto);
    const leggi = origine => ricevi({tipo:"posizione"}, origine, valore=>{risposta=valore;});
    leggi({id:"test",url:originale});
    assert.equal(risposta, undefined);
    leggi(mittente);
    assert.equal(risposta.id, id);
    assert.equal(risposta.secondi, 93);
    spot=true;
    leggi(mittente);
    assert.equal(risposta,null);
});

test("Ripristino dalla cache Indietro conserva la navigazione", async () => {
    const p = await pagina(risultati);
    p.vai(originale);
    p.posizione.href = risultati;
    p.eventi.pageshow({persisted:true});
    await attendi();
    p.vai(originale + "&t=90");
    assert.deepEqual(p.azioni, [["sostituisci", modificato], ["sostituisci", modificato + "&start=90"]]);
});

test("Il worker accetta solo controlli interni e ripristina le regole se il salvataggio fallisce", async () => {
    let attive = [];
    let preferenze;
    let messaggio;
    let errore = false;
    const radice = "chrome-extension://test/";
    const runtime = {
        id: "test", getURL: p => radice + p,
        onInstalled: { addListener() {} }, onStartup: { addListener() {} },
        onMessage: { addListener(callback) { messaggio = callback; } }
    };
    const chrome = {
        runtime, action: { setTitle() {} },
        storage: { onChanged: {addListener() {}}, local: {
            get: async () => ({preferenze}),
            set: async dati => {
                if (errore) throw Error("Salvataggio bloccato");
                preferenze = dati.preferenze;
            }
        } },
        declarativeNetRequest: { updateDynamicRules: async () => {}, updateEnabledRulesets: async dati => { attive = Array.from(dati.enableRulesetIds); } }
    };
    const contesto = vm.createContext({chrome, URL, URLSearchParams, console:{error(){}}, importScripts(){}});
    vm.runInContext(codice("video.js"), contesto);
    vm.runInContext(codice("background.js"), contesto);
    const salva = preferenze => new Promise(resolve => {
        messaggio({tipo:"imposta", preferenze}, {id:"test", url:radice+"popup.html"}, resolve);
    });
    assert.equal(messaggio({tipo:"imposta",preferenze:auto},{id:"test",url:originale},()=>{}),false);
    await salva(auto);
    assert.deepEqual(attive, ["video","annunci"]);
    errore = true;
    const risposta = await salva({modo:"spento",filtro:false});
    assert.equal(risposta.errore, "Salvataggio bloccato");
    assert.equal(preferenze.modo, "automatico");
    assert.deepEqual(attive, ["video","annunci"]);
    errore = false;
    await Promise.all([salva({modo:"manuale",filtro:true}),salva({modo:"spento",filtro:true})]);
    assert.deepEqual(attive, []);
    assert.equal(preferenze.modo, "spento");
});
