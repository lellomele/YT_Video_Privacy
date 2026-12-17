"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const base = path.join(__dirname, "..", "YT_Video_Privacy");
const sorgente = nome => fs.readFileSync(path.join(base, nome), "utf8");

test("Identificazione solo nelle aperture dirette marcate del lettore", async () => {
    let modifica;
    const evento = {addListener() {}};
    const chrome = {
        storage: {onChanged:evento}, runtime: {id:"test", onInstalled:evento, onStartup:evento, onMessage:evento},
        declarativeNetRequest: {updateDynamicRules: async dati => {modifica = dati;}}
    };
    const ambiente = vm.createContext({chrome, importScripts(){}, URL, URLSearchParams});
    vm.runInContext(sorgente("video.js") + "\n" + sorgente("background.js"), ambiente);
    await ambiente.identificaLettore(true);
    const regola = modifica.addRules[0];
    const filtro = new RegExp(regola.condition.regexFilter);
    const url = "https://www.youtube-nocookie.com/embed/Kmgo00avvEw";
    assert(filtro.test(url + "?ytvp=1"));
    assert(filtro.test(url + "?ytvp=1&start=90"));
    for (const extra of ["", "?start=90", "?ytvp=1&si=abc", "?ytvp=1&start=-1"]) {
        assert(!filtro.test(url + extra));
    }
    assert(!filtro.test(url.replace(".com/", ".com.example/") + "?ytvp=1"));
    assert.equal(regola.condition.resourceTypes.join(), "main_frame");
    assert.equal(regola.condition.requestMethods.join(), "get");
    assert.equal(regola.action.requestHeaders[0].value, "https://test.chromiumapp.org/");
    await ambiente.identificaLettore(false);
    assert.equal(modifica.addRules.length, 0);
    assert.equal(modifica.removeRuleIds.join(), String(regola.id));
});

test("Nessuna dipendenza dal precedente intermediario", () => {
    for (const nome of fs.readdirSync(base, {recursive:true})) {
        if (/\.(js|html|json|css|svg)$/.test(nome)) {
            assert(!sorgente(nome).includes("yout" + "-ube.com"), nome);
        }
    }
});
