"use strict";
const fs = require("node:fs");
const path = require("node:path");
const cartella = path.join(__dirname, "..", "YT_Video_Privacy");
const popup = fs.readFileSync(path.join(cartella, "popup.html"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(cartella, "manifest.json"), "utf8"));

// Per la sola anteprima HTML, le API usate dal pannello hanno dati di esempio.
// Non viene registrata alcuna estensione. Non si modificano le schede.
const simulazione = [
    '<base href="../YT_Video_Privacy/">',
    '<script>',
    'const preferenzeProva = {modo:"automatico",filtro:true};',
    'const chrome = {',
    '  storage:{local:{set:async()=>{},get:async()=>({preferenze:preferenzeProva,lingua:location.hash==="#it"?"it":"en"})},onChanged:{addListener(){}}},',
    '  runtime:{getManifest:()=>({version:"' + manifest.version + '"}),',
    '    sendMessage:async msg=>({preferenze:msg.preferenze}),',
    '    openOptionsPage:()=>mostra("Anteprima. Usa la guida dell’estensione installata.")},',
    '  tabs:{query:async()=>[{id:1, url:"https://www.youtube-nocookie.com/embed/Kmgo00avvEw"}],',
    '    update:async()=>{throw new Error("Anteprima locale");}}',
    '};',
    '</script>'
].join("\n");
const copia = popup.replace("<head>", "<head>\n" + simulazione)
    .replace('id="copia"', 'id="copia" disabled')
    .replace('id="normale"', 'id="normale" disabled')
    .replace('id="apri"', 'id="apri" disabled');
fs.writeFileSync(path.join(__dirname,"anteprima.html"), copia);
