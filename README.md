# YT Video Privacy · 1.2.0

**ITA** · Estensione per Chrome che apre i video compatibili nel lettore di YouTube in modalità di privacy avanzata. Puoi filtrare i banner, saltare automaticamente gli annunci quando YouTube lo consente e copiare un link al punto esatto del video.

**ENG** · A Chrome extension that opens supported videos in YouTube’s privacy-enhanced player. You can filter banners, automatically skip ads when YouTube allows it, and copy a link to the current playback position.

[Italiano](#italiano) · [English](#english)

## English

YouTube still receives your IP address and the video ID. Some videos require the standard player.

1. Extract the source archive. Open `chrome://extensions` in Chrome 145 or later and enable Developer mode.
2. Click **Load unpacked** and select the inner `YT_Video_Privacy` folder containing `manifest.json`. For the standalone extension ZIP, select the extracted folder itself.
3. Press **Alt+Shift+Y** to review the active mode and language. Reload open YouTube tabs after changes.

Run `node --test test/*.test.cjs` from the repository root with Node.js 24.

## Italiano

YouTube riceve comunque il tuo indirizzo IP e l’ID del video. Alcuni video richiedono il lettore standard.

**Carica la cartella YT_Video_Privacy.** Per aggiornare la stessa cartella, apri chrome://extensions, verifica il nuovo accesso a www.youtube-nocookie.com, premi Ricarica e aggiorna le schede aperte.

**ENG / ITA** — English is the default. Choose ITA in the popup or setup page to switch both interfaces to Italian. Chrome saves your selection locally.

La lingua predefinita è inglese. Scegli ITA in alto nel pannello o nella guida. © prof. Ing. Raffaele Mele

Estensione bilingue per Google Chrome 145 o successivo. Sviluppata in JavaScript con HTML, CSS e Manifest V3. Si carica da cartella senza compilazione, librerie aggiuntive o programmi in background esterni a Chrome.

## Prova immediata

Se il profilo **YT Privacy Test** è già configurato, apri quel profilo e seleziona il [video di esempio](https://www.youtube.com/watch?v=Kmgo00avvEw). Premi **Alt + Maiusc + Y** per vedere la modalità attiva. In alternativa usa l’icona dell’estensione nella barra di Chrome.

| Passaggio in modalità Auto | Risultato previsto |
| --- | --- |
| Apri il video | [www.youtube.com/watch?v=Kmgo00avvEw](https://www.youtube.com/watch?v=Kmgo00avvEw) |
| Apertura diretta | https://www.youtube-nocookie.com/embed/Kmgo00avvEw?ytvp=1 |
| Partenza a 90 secondi | https://www.youtube-nocookie.com/embed/Kmgo00avvEw?ytvp=1&start=90 |

Il browser contatta direttamente il lettore di YouTube. YouTube riceve IP, ID del video ed eventuale posizione iniziale. Per le aperture del lettore contrassegnate da ytvp=1, in Auto e Manuale una regola invia come Referer https://ID-ESTENSIONE.chromiumapp.org/ con l’identificativo effettivo del plugin. Questo indirizzo identifica il client senza richiedere una connessione a quel dominio. La regola riguarda solo le navigazioni GET principali nel formato indicato. Off la rimuove.

**Copia embed** produce un URL senza marcatore. Se aperto isolatamente può dare errore 153 per assenza del Referer. Per condividere con altre persone usa **Copia YouTube**.

## Installazione da zero

1. Estrai lo ZIP in una cartella stabile. Chrome continuerà a leggere i file da quella posizione.
2. Nel profilo Chrome desiderato digita `chrome://extensions` nella barra degli indirizzi.
3. Attiva **Modalità sviluppatore** e seleziona **Carica estensione non pacchettizzata**.
4. Seleziona la sottocartella **YT_Video_Privacy** che contiene direttamente `manifest.json`.
5. Alla prima installazione la modalità iniziale è **Disattivato**. Leggi la nota sui dati inviati e scegli una modalità. Le preferenze si salvano automaticamente. Premi **Fine**.
6. Ricarica le schede di YouTube già aperte. Se manca l’icona, apri il menu Estensioni e fissala sulla barra. La scorciatoia si può assegnare in `chrome://extensions/shortcuts`.

## Comandi

| Comando | Comportamento |
| --- | --- |
| **Auto** | Converte i prossimi collegamenti a video singoli. La ricerca e i canali restano su YouTube. |
| **Manuale** | Mantiene il lettore normale finché non scegli **Apri in privacy avanzata** dal pannello. |
| **Off** | Sospende conversione automatica e filtro. Ricarica le pagine aperte per ripetere tutte le richieste. |
| **Filtra gli annunci** | In Auto e Manuale nasconde riquadri sponsorizzati, blocca alcune richieste pubblicitarie e prova a premere **Salta** quando il lettore rende disponibile il pulsante. |
| **Apri su YouTube per questa volta** | Riapre il video nella scheda corrente, utile per commenti, accesso o errori del lettore. La conversione automatica riprende passando a un altro video. |
| **Copia embed** e **Copia YouTube** | Copiano il link nel formato scelto. Per impostazione iniziale viene conservato il tempo nell’indirizzo. Seleziona **Usa la posizione attuale per la copia** per condividere il punto raggiunto nel video. |
| **Guida e privacy** | Nella sezione **Converti un link senza aprirlo** incolla un indirizzo YouTube. Puoi copiare il risultato o cancellare i campi. La conversione avviene in locale anche in modalità Off. |

Quando passi da un lettore all’altro con il pulsante di apertura, l’estensione prova a conservare la posizione corrente del filmato. Se il lettore è assente o sta mostrando uno spot riconoscibile usa il tempo iniziale del link. La scelta di Auto durante la visione si applica al prossimo video.

## Quali link vengono convertiti

| Collegamento | Esito |
| --- | --- |
| `https://www.youtube.com/watch?v=Kmgo00avvEw` | Conversione dello stesso ID. Sono accettati anche il dominio senza www e la versione mobile. |
| `https://youtu.be/Kmgo00avvEw?t=90` | Conversione con `start=90`. |
| `https://www.youtube.com/watch?feature=shared&v=Kmgo00avvEw&t=1m30s` | Conversione con `start=90` e rimozione dei parametri di condivisione. |
| Home, ricerche, canali, `/shorts/`, `/live/`, `/embed/`, link con playlist o con commento `lc` | Nessuna conversione di questi indirizzi. |
| ID mancante, doppio o di lunghezza errata, host imitato, protocollo diverso da HTTPS | Nessuna conversione diretta. |

Le dirette esposte come normali link `/watch?v=…` possono essere indistinguibili dai video registrati. Anche i link a video privati possono avere lo stesso formato. In caso di dubbi passa a Manuale prima di aprirli. Chrome e YouTube possono effettuare autonomamente altri reindirizzamenti.

## Pubblicità e limiti

Il comando Salta cerca alcuni pulsanti noti, visibili e abilitati durante la riproduzione pubblicitaria. Gli spot privi di pulsante possono proseguire. YouTube può cambiare i controlli in qualsiasi momento. La funzione è stata provata in simulazione. Per disattivarla insieme al filtro, spegni **Filtra gli annunci**.

Il filtro opera su banner e specifiche richieste di rete. Lascia passare i flussi multimediali. Gli annunci intermedi restano possibili e le sponsorizzazioni registrate nel filmato fanno parte del contenuto.

YouTube segnala che l’uso di blocchi pubblicitari viola i propri termini e può impedire la riproduzione. Anche il lettore con privacy avanzata può mostrare annunci non personalizzati. Alcuni contenuti richiedono l’accesso o vietano la riproduzione incorporata.

Se un filmato non parte, apri **Alt + Maiusc + Y** e scegli **Apri su YouTube per questa volta**. Se il comando non è disponibile, seleziona **Off** e riapri il collegamento originale.

## Funzionamento e permessi

- **Regole di rete**. Chrome applica quattro regole di reindirizzamento alle navigazioni principali GET con formati semplici. Uno script controlla i clic e i cambi interni di YouTube, anche per parametri in ordine diverso. In questi ultimi casi il browser può già aver contattato YouTube.
- **Filtro**. Due regole limitano il blocco sia in base al dominio della pagina principale sia all’origine della richiesta. Il campo `topDomains` motiva il requisito di Chrome 145. Il foglio di stile agisce nella pagina principale di YouTube.
- **Accesso ai siti**. Gli script sono circoscritti alle pagine YouTube indicate nel manifest e al lettore `www.youtube-nocookie.com/embed/` quando aperto come pagina principale. I lettori incorporati nelle pagine di altri siti restano fuori ambito.
- **Preferenze**. `storage` conserva localmente lingua, modalità e scelta del filtro. `activeTab` consente di lavorare sulla scheda selezionata quando apri il pannello. `declarativeNetRequest` applica le regole locali. Il codice non crea una cronologia dei video e non legge i cookie. La normale cronologia di Chrome e i dati trattati dai siti restano indipendenti.

## Struttura del progetto

| Percorso relativo allo ZIP | Contenuto |
| --- | --- |
| `YT_Video_Privacy/manifest.json` | Versione, permessi, scorciatoia e punti di ingresso |
| `YT_Video_Privacy/video.js` | Riconoscimento degli URL, gestione dei tempi, opzioni e destinazioni |
| `YT_Video_Privacy/background.js` | Gestione delle preferenze e delle regole tramite il service worker |
| `YT_Video_Privacy/content.js`, `lettore.js`, `posizione.js` | Navigazione, ritorno al video originale e posizione di riproduzione |
| `YT_Video_Privacy/regole/` e `YT_Video_Privacy/annunci.css` | Regole JSON e selettori per i riquadri pubblicitari |
| `YT_Video_Privacy/popup.html`, `benvenuto.html`, `pannello.js`, `stile.css`, `icons/` | Pannello, guida e icone |
| `YT_Video_Privacy/verifica.js` | Verifiche locali delle regole mediante l’API di Chrome |
| `YT_Video_Privacy/salta.js` e `converti.js` | Gestione del pulsante Salta e conversione locale nella guida |
| `test/` | Test Node.js, pagina di prova e anteprima simulata del pannello |

## Ripetere i test

1. Apri `test/prova-locale.html` in Chrome. I 40 controlli su URL, opzioni e stili funzionano senza rete. Solo un clic sui link di esempio apre i siti esterni. L’anteprima è una simulazione e non cambia le impostazioni installate.
2. Per l’estensione caricata da cartella, apri **Guida e privacy** dal pannello. Espandi **Diagnostica, ritorno a YouTube e limiti** e scegli **Verifica le regole in Chrome**. Il test esegue 30 simulazioni nella modalità attiva. Ripeti dopo ogni cambio di modalità.
3. Per i test del codice usa Node.js dalla cartella in cui si trova questo documento. La versione usata nel collaudo è 24.24.0. Non servono pacchetti npm.

```powershell
node --test test/video.test.cjs test/navigazione.test.cjs test/salta.test.cjs test/strumenti.test.cjs test/diretto.test.cjs
```

Dopo aver modificato il pannello puoi rigenerare l’anteprima con `node test/crea-anteprima.cjs`. Dopo modifiche a manifest, script o regole, premi **Ricarica** sulla scheda dell’estensione in `chrome://extensions` e aggiorna le schede YouTube. Per disinstallare scegli **Rimuovi**. La cartella `_metadata` viene generata da Chrome e resta esclusa dallo ZIP.

## Documentazione di riferimento

- [Chrome · Installare e aggiornare un’estensione locale](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)
- [Chrome · Regole di rete e simulazione delle richieste](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
- [YouTube · Lettore incorporato e privacy avanzata](https://support.google.com/youtube/answer/171780?hl=it)
- [YouTube · Blocco degli annunci e riproduzione](https://support.google.com/youtube/answer/14129599?hl=it)
