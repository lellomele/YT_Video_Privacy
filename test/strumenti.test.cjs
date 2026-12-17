"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const sorgente = nome => fs.readFileSync(path.join(__dirname,"..","YT_Video_Privacy",nome),"utf8");
const originale = "https://www.youtube.com/watch?v=Kmgo00avvEw";
const convertito = "https://www.youtube-nocookie.com/embed/Kmgo00avvEw";

test("La diagnostica segnala i gruppi di regole disallineati e cancella esiti vecchi",async()=>{
    const campi={prova:{},esito:{}};
    let modifica;
    const chrome={
        storage:{local:{get:async()=>({preferenze:{modo:"automatico",filtro:true}})},
            onChanged:{addListener:fn=>{modifica=fn;}}},
        declarativeNetRequest:{testMatchOutcome(){},getEnabledRulesets:async()=>["video"]}
    };
    const contesto=vm.createContext({chrome,document:{getElementById:id=>campi[id]}});
    vm.runInContext(sorgente("lingua.js"),contesto);
    vm.runInContext(sorgente("video.js"),contesto);
    vm.runInContext(sorgente("verifica.js"),contesto);
    await campi.prova.onclick();
    assert.match(campi.esito.textContent,/do not match/);
    modifica({preferenze:{}},"local");
    assert.equal(campi.esito.textContent,"");
});

async function pannello(url, successivo, modo="automatico",memoria={}) {
    const campi={};
    let aperto, copiato;
    const document={
        documentElement:{}, body:{classList:{contains:()=>false}},
        querySelectorAll:()=>[],
        querySelector:s=>s===".guida a"?null:{},
        getElementById(id) {
            return campi[id] ??= {classList:{toggle(){},contains:()=>false},addEventListener(){}};
        }
    };
    const chrome={
        storage:{local:{get:async()=>({...memoria,preferenze:{modo,filtro:true}}),set:async dati=>Object.assign(memoria,dati)},onChanged:{addListener(){}}},
        runtime:{getManifest:()=>({version:"test"})},
        tabs:{
            query:async()=>[{id:1,url}],
            get:async()=>({active:true,url:successivo}),
            update:async(id,dati)=>{aperto=dati.url;},
            sendMessage:async()=>({id:"Kmgo00avvEw",secondi:0})
        }
    };
    const navigator={clipboard:{writeText:async url=>{copiato=url;}}};
    const contesto=vm.createContext({chrome,document,navigator,window:{close(){}},URL,URLSearchParams});
    vm.runInContext(sorgente("lingua.js"),contesto);
    vm.runInContext(sorgente("video.js"),contesto);
    await vm.runInContext(sorgente("pannello.js"),contesto);
    return {campi,aperto:()=>aperto,copiato:()=>copiato};
}

test("Pannello aperto su un altro video, nessuna navigazione",async()=>{
    const p=await pannello(originale, originale.replace("Kmgo00avvEw","abcdefghijk"));
    await p.campi.apri.onclick();
    assert.equal(p.aperto(),undefined);
    assert.match(p.campi.avviso.textContent,/video changed/);
});
test("Posizione corrente zero e copia del link temporizzato",async()=>{
    const p=await pannello(originale+"&t=90",originale);
    await p.campi.apri.onclick();
    assert.equal(p.aperto(),convertito+"?ytvp=1");
    const istante = p.campi.istante = {};
    await p.campi.normale.onclick();
    assert.equal(p.copiato(),originale+"&t=90");
    istante.checked=true;
    await p.campi.copia.onclick();
    assert.equal(p.copiato(),convertito);
});
test("Off consente il ritorno senza parametri di servizio",async()=>{
    const p=await pannello(convertito,convertito,"spento");
    await p.campi.apri.onclick();
    assert.equal(p.aperto(),originale);
    assert.equal(p.campi.condividi.hidden,true);
});

function prepara(){
    const campi={};
    const document={getElementById(id) {
        return campi[id] ??= {value:"",focus(){},select(){this.selezionato=true;}};
    }};
    const window={addEventListener:(nome,fn)=>{campi[nome]=fn;}};
    const contesto = vm.createContext({document,window,URL,URLSearchParams});
    vm.runInContext(sorgente("lingua.js"),contesto);
    vm.runInContext(sorgente("video.js"),contesto);
    vm.runInContext(sorgente("converti.js"),contesto);
    return campi;
}
test("Conversione locale senza rete, apertura o salvataggio", async()=>{
    const c=prepara();
    c.origine.value=originale+"&si=privato&t=1m30s";
    c.origine.oninput();
    assert.equal(c.risultato.value,convertito+"?start=90");
    assert.equal(c.copiaLocale.disabled,false);
    await c.copiaLocale.onclick();
    assert.equal(c.risultato.selezionato,true);
    c.pulisci.onclick();
    assert.equal(c.origine.value,"");
    assert.equal(c.risultato.value,"");
    assert.equal(c.copiaLocale.disabled,true);
});
test("La guida pulisce i collegamenti quando si lascia la pagina",()=>{
    const c=prepara();
    c.origine.value=originale;
    c.origine.oninput();
    c.pagehide();
    assert.equal(c.origine.value,"");
    assert.equal(c.risultato.value,"");
});

test("Il convertitore scarta i domini imitati e azzera il risultato precedente",()=>{
    const c=prepara();
    c.origine.value=originale;
    c.origine.oninput();
    c.origine.value=originale.replace(".com",".com.example");
    c.origine.oninput();
    assert.equal(c.risultato.value,"");
    assert.equal(c.copiaLocale.disabled,true);
});

test("English by default, persistent Italian and English fallback", async()=>{
    const memoria={};
    const apri=()=>pannello(originale,originale,"manuale",memoria);
    let p=await apri();
    assert.equal(p.campi.lingua.value,"en");
    assert.equal(p.campi.apri.textContent,"Open in privacy-enhanced mode");
    await p.campi.lingua.onchange({target:{value:"it"}});
    assert.equal(p.campi.apri.textContent,"Apri in privacy avanzata");
    assert.deepEqual(memoria,{lingua:"it"});
    p=await apri();
    assert.match(p.campi.stato.textContent,/Apri un video/);
    await p.campi.lingua.onchange({target:{value:"en"}});
    assert.match(p.campi.stato.textContent,/Open a YouTube/);
    memoria.lingua="xx";
    assert.equal((await apri()).campi.lingua.value,"en");
});
test("Manifest locales and copyright",()=>{
    assert.equal(JSON.parse(sorgente("manifest.json")).default_locale,"en");
    for(const lang of ["en","it"]) {
        const d=JSON.parse(sorgente("_locales/"+lang+"/messages.json")).description.message;
        assert(d.length>30 && d.length<=132);
    }
    for(const page of ["popup.html","benvenuto.html"]) {
        assert(sorgente(page).includes("© prof. Ing. Raffaele Mele"));
        assert(sorgente(page).includes('id="lingua"'));
    }
});
