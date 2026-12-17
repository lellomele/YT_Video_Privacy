"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

async function prepara(stato = "") {
    let clic = 0, ascolta, cambia;
    const tasto = {
        disabled:stato==="disabilitato",
        closest:()=>stato==="nascosto",
        checkVisibility:()=>stato!=="invisibile",
        getClientRects:()=>stato==="vuoto" ? [] : [1],
        click:()=>clic++
    };
    const player = {
        classList:{contains:()=>stato!=="contenuto"},
        querySelectorAll:()=>stato==="assente" ? [] : [tasto]
    };
    class Video { closest() { return stato==="estraneo" ? null : player; } }
    const window = {};
    window.top=window;
    const contesto = vm.createContext({window,HTMLVideoElement:Video,
        getComputedStyle:()=>({pointerEvents:stato==="inerte"?"none":"auto"}),
        document:{addEventListener:(k,fn)=>{ascolta=fn;},removeEventListener:()=>{ascolta=null;}},
        chrome:{runtime:{id:"test"}, storage:{
            local:{get:async()=>({preferenze:{modo:"manuale",filtro:true}})},
            onChanged:{addListener:fn=>{cambia=fn;}}
        }}
    });
    for (const nome of ["video.js","salta.js"]) {
        vm.runInContext(fs.readFileSync(path.join(__dirname,"..","YT_Video_Privacy",nome),"utf8"),contesto);
    }
    await new Promise(resolve=>setImmediate(resolve));
    return {
        avanza() { ascolta?.({target:new Video(),isTrusted:stato!=="sintetico"}); return clic; },
        configura(modo,filtro){ cambia({preferenze:{newValue:{modo,filtro}}},"local"); }
    };
}
for(const motivo of ["disabilitato","nascosto","invisibile","vuoto","contenuto","assente","estraneo","inerte","sintetico"]){
    test("Nessuna pressione di Salta con stato " + motivo,async()=>{
        assert.equal((await prepara(motivo)).avanza(),0);
    });
}
test("Salta una volta per pulsante e rispetta Off e filtro",async()=>{
    const p=await prepara();
    assert.equal(p.avanza(),1);
    assert.equal(p.avanza(),1);
    p.configura("spento",true);
    assert.equal(p.avanza(),1);
    p.configura("automatico",false);
    assert.equal(p.avanza(),1);
    p.configura("automatico",true);
    assert.equal(p.avanza(),2);
});
