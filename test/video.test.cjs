"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const base = path.join(__dirname, "..", "YT_Video_Privacy");
const leggi = nome => fs.readFileSync(path.join(base, nome), "utf8");
const videoJS = leggi("video.js");
const V = vm.runInNewContext(videoJS + "\nVideoYT", { URL, URLSearchParams });
const id = "Kmgo00avvEw";
const youtube = "https://www.youtube.com/";
const originale = youtube + "watch?v=" + id;
const richiesto = "https://www.youtube-nocookie.com/embed/" + id + "?ytvp=1";
const corto = "https://youtu.be/" + id;
const embed = "https://www.youtube-nocookie.com/embed/" + id;
const elenco = JSON.parse(leggi("regole/video.json"));

// I test JS controllano i gruppi di cattura e l'esatta destinazione.
// La compatibilità RE2 è verificabile anche nel pannello della versione locale.
function regola(indirizzo) {
    for (const voce of elenco) {
        const re = new RegExp(voce.condition.regexFilter);
        if (!re.test(indirizzo)) continue;
        const risultato = voce.action.redirect.regexSubstitution.replace(/\\(\d)/g, "$$$1");
        return indirizzo.replace(re, risultato);
    }
    return null;
}

for (const [nome, ingresso, uscita] of [
    ["URL fornito", originale, richiesto],
    ["host senza www", "https://youtube.com/watch?v=" + id, richiesto],
    ["versione mobile", "https://m.youtube.com/watch?v=" + id, richiesto],
    ["abbreviato", corto, richiesto],
    ["abbreviato e tempo", corto + "?t=90", richiesto + "&start=90"],
    ["abbreviato con condivisione", corto + "?si=privato_1&t=93s", richiesto + "&start=93"],
    ["secondi su watch", originale + "&t=90s", richiesto + "&start=90"],
    ["minuti e secondi", originale + "&t=1m30s", richiesto + "&start=90"],
    ["condivisione e frammento", corto + "?si=privato#t=65s", richiesto + "&start=65"],
    ["nessun tracciamento", originale + "&si=abc&feature=shared&pp=123", richiesto],
    ["parametri iniziali", youtube + "watch?x=3&t=2m&v=" + id, richiesto + "&start=120"],
    ["tempo di ripresa", originale + "&time_continue=85&si=segreto", richiesto + "&start=85"],
    ["parametro start", originale + "&start=14", richiesto + "&start=14"],
    ["ore, minuti e secondi", originale + "&t=2h3m4s", richiesto + "&start=7384"],
    ["tempo estraneo eliminato", originale + "&t=-40", richiesto],
    ["tempo fuori scala", originale + "&t=999999999", richiesto],
    ["ID con trattino e underscore", youtube + "watch?v=-_bcdefghij", "https://www.youtube-nocookie.com/embed/-_bcdefghij?ytvp=1"]
]) {
    test(nome, () => {
        const dati = V.leggiVideo(ingresso);
        assert.equal(V.destinazione(dati), uscita);
        const rete = regola(ingresso);
        if (rete || !ingresso.match(/time_continue=|si=|#|1m30s|2h3m4s|t=-|t=999999999|start=|watch\?x/)) {
            assert.equal(rete, uscita);
        }
    });
}

for (const escluso of [
    youtube, youtube + "results?search_query=java", youtube + "@BroCode",
    youtube + "shorts/" + id, youtube + "live/" + id, youtube + "embed/" + id,
    originale + "&playlist=abc", originale + "&playnext=1", originale + "&feature=share&feature=live",
    youtube + "watch", originale + "&list=PLx", originale + "&index=2", originale + "&start_radio=1",
    originale + "&lc=commento", originale + "&feature=live", originale + "&v=" + id,
    originale + "x", originale + "?t=90", originale.slice(0, -1), corto + "?v=" + id,
    corto + "/extra", originale + "%00", youtube + "watch?v=12345678%26xx",
    "https://youtube.com.invalid/watch?v=" + id, "https://music.youtube.com/watch?v=" + id,
    "https://example.net/?url=" + originale, "https://youtube.com@evil.example/watch?v=" + id,
    "https://nome:pwd@www.youtube.com/watch?v=" + id,
    "https://www.youtube.com:8443/watch?v=" + id, "javascript:alert(1)", "non è un URL",
    richiesto, embed, "http://www.youtube.com/watch?v=" + id
]) {
    test("Nessuna conversione di " + escluso, () => {
        assert.equal(V.leggiVideo(escluso), null);
        assert.equal(regola(escluso), null);
    });
}

test("Ritorno al video originale con il tempo iniziale", () => {
    const player = V.leggiLettore(embed + "?loop=1&playlist=" + id + "&start=90");
    const rientro = V.destinazione(player, true);
    assert.equal(rientro, originale + "&t=90&ytvp=originale");
    assert.equal(V.leggiVideo(rientro).originale, true);
    assert.equal(regola(rientro), null);
    assert.equal(V.leggiLettore(richiesto).id, id);
    assert.equal(V.leggiLettore(originale), null);
    assert.equal(V.leggiLettore(embed + "x"), null);
    assert.throws(() => V.destinazione({ id: "nullo&url=abc", secondi: 0 }));
});

test("La copia pulita elimina eccezione e condivisione", () => {
    const v = V.leggiVideo(originale + "&ytvp=originale&si=privato&t=85s");
    assert.equal(V.condividi(v,true),originale + "&t=85");
    assert.equal(V.condividi(v,false),embed + "?start=85");
});

test("Preferenze iniziali e corrotte vengono gestite senza inoltrare video", () => {
    for (const dato of [null, {}, 1, { modo: "automatico" }, { modo: "x", filtro: true }]) {
        assert.equal(V.opzioni(dato).modo, "spento");
        assert.equal(V.regoleAttive(V.opzioni(dato)).length, 0);
    }
});

test("I filtri e la modalità sono indipendenti", () => {
    for (const [modo, filtro, attese] of [
        ["automatico", true, "video,annunci"], ["automatico", false, "video"],
        ["manuale", true, "annunci"], ["manuale", false, ""], ["spento", true, ""],
        ["spento", false, ""]
    ]) assert.equal(V.regoleAttive({ modo, filtro }).join(","), attese);
});

test("Permessi circoscritti e nessuna dipendenza remota nelle interfacce", () => {
    const manifest = JSON.parse(leggi("manifest.json"));
    assert.deepEqual(manifest.permissions.slice().sort(), ["activeTab","declarativeNetRequest","storage"]);
    assert.deepEqual(manifest.host_permissions.slice().sort(), [
        "https://m.youtube.com/*","https://www.youtube-nocookie.com/*","https://www.youtube.com/*","https://youtu.be/*","https://youtube.com/*"
    ]);
    assert(!manifest.externally_connectable && !manifest.web_accessible_resources);
    for (const pagina of [manifest.action.default_popup,manifest.options_page]) {
        assert.doesNotMatch(leggi(pagina), /<(?:script|img|iframe|link)\b[^>]+(?:src|href)=["'](?:https?:)?\/\//i);
    }
});

test("Manifest, icone, script, regole e fogli di stile completi", () => {
    const m = JSON.parse(leggi("manifest.json"));
    assert.equal(m.manifest_version, 3);
    assert(!m.permissions.includes("tabs"));
    assert(!m.host_permissions.includes("<all_urls>"));
    const file = [m.background.service_worker, m.action.default_popup, m.options_page];
    for (const cs of m.content_scripts) {
        assert.equal(cs.all_frames, false);
        file.push(...cs.js, ...(cs.css || []));
    }
    for (const [px, nome] of Object.entries(m.icons)) {
        const png = fs.readFileSync(path.join(base, nome));
        assert.equal(png.readUInt32BE(16), Number(px));
        assert.equal(png.readUInt32BE(20), Number(px));
    }
    for (const pagina of [m.action.default_popup, m.options_page]) {
        file.push(...Array.from(leggi(pagina).matchAll(/(?:src|href)="(?!https:)([^"]+)"/g), v => v[1]));
    }
    for (const nome of new Set(file)) {
        assert(leggi(nome).length > 0);
        if (nome.endsWith(".js")) new vm.Script(leggi(nome), { filename: nome });
    }
    for (const gruppo of m.declarative_net_request.rule_resources) {
        assert.equal(gruppo.enabled, false);
        const regole = JSON.parse(leggi(gruppo.path));
        assert.equal(new Set(regole.map(r => r.id)).size, regole.length);
        for (const r of regole) {
            if (r.action.type === "redirect") {
                assert.deepEqual(r.condition.resourceTypes, ["main_frame"]);
                assert.deepEqual(r.condition.requestMethods, ["get"]);
                assert(r.action.redirect.regexSubstitution.startsWith("https://www.youtube-nocookie.com/embed/"));
            } else {
                assert.equal(r.action.type, "block");
                assert(r.condition.topDomains.length && r.condition.initiatorDomains.length);
                assert(!r.condition.resourceTypes.includes("media"));
                assert(!r.condition.resourceTypes.includes("main_frame"));
            }
        }
    }
});
