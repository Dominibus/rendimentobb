# RendimentoBB · decisione di rilascio del 18 dicembre 2026

[Aggiornamento 2027 · candidato, prove, limiti Pro e dati per canale](VALIDAZIONE-2027.md)

**Vendite sospese.** Il trial scade correttamente nei test locali. Prima di aprire le vendite servono conferma sullo staging ospitato, infrastruttura commerciale, convalida legale e revisione del titolare. [Misurazione e piano editoriale](CRESCITA.md) · [Controllo ripetibile](monitor.py).

## Stato ricostruito

GitHub Dominibus/rendimentobb. HEAD remoto main 6e1afd39 (#17), status Vercel success, nessun workflow restituito per lo SHA. Nessun merge eseguito. Le PR indicate sono bozze, i commit identificano la versione controllata.

|PR|Base e commit|Evidenza e limite|
|---|---|---|
|#20|main → fix/launch-billing-reconciliation d3d0c068|eea1b331 lockfile, 6150ad5f listino/checkout e rinnovi, 5ec98c87 piani, ab9a0dbc deduplica PMS, d3d0c068 CTA e rapporto. [Manuale #19](https://github.com/Dominibus/rendimentobb/blob/d3d0c068bbdb154d2c01281d5fce3251e09d3ce2/docs/releases/COMMERCIAL-READINESS-19.md) riporta 2432 Node, 638 identità, 31 Python, 62 emulatori e 72 controlli Chromium.|
|#21|#20 → staging/isolated-billing 17a61794|[Procedura](https://github.com/Dominibus/rendimentobb/blob/17a61794d46f75b4dc532ff4f7ce621209d813f2/staging/README.md) riporta 74 test e ciclo emulato. Generatore con alias dedicato, account sintetici, filtro webhook e nessun invio Resend. Tenere separato dal sito pubblico.|
|#22|#21 → qa/trial-expiry 2869c19c|Test del confine e permessi a sessione aperta, job emulatori su PR e manuale.|
|#23|main → security/private-analytics 31a9ee7d|GA4 conserva solo origine referrer e tratta varianti private come escluse.|
|#24|main → ux/mortgage-intent e7537291|Titolo, descrizione, H1, invito al ROI e percorso commerciale IT/EN.|
|#25|main → growth/consented-journey 5a170cf2|Campagna e tre eventi pubblici con consenso, senza campi finanziari.|
|#26|main → security/lockfile-review 610dfdf3|Lockfile identico alla #20 e audit nel job esistente. Rivedere per prima. Evitare di applicare due volte la parte comune.|
|#27|#21 → fix/staging-live-expiry d9a93b95|Aggiornamento locale del piano nella console anche senza nuove scritture.|

GitHub Actions e Vercel verificati per SHA. Le due preview Netlify di #20, #23–26 risultano fallite. Netlify non è il canale di rilascio, verificare se i collegamenti sono ancora necessari prima di disabilitarli. Uno status Vercel positivo non identifica il commit in servizio sull’alias. Dopo la modifica della rete Cloud, produzione e staging rispondono. Confronto dei file pubblici in [Validazione 2027](VALIDAZIONE-2027.md). Log, errori, segreti, fatture e configurazione cloud non osservati. Nessun connettore diretto Vercel, Stripe o Firebase disponibile. GitHub, OpenSEO con GA4/GSC e Buffer letti.

**Evidenza del titolare** sul progetto rendimentobb-staging con rb-stg-rendimentobb e Stripe Sandbox. Investor 19 €/mese, Pro 29 €/mese e Pro 199 €/anno acquistati in test, contratto pagato, permessi, disdetta e revoca confermati. Trial Investor 30 giorni senza carta, nessun contratto, Pro negato. Non ripetuti manualmente. Verificare solo il delta sullo staging dopo ricostruzione esplicita del pacchetto da #21 + #27. Registrare SHA, ora server e scadenza del profilo sintetico, tenere la console aperta, controllare Free, entrambe le sonde negate, logout/login e secondo trial rifiutato. Nessuna modifica di record reali. Il client può avere orologio errato, fanno fede le regole.

## Riproduzione

Node 24.19 e Java 21. Integrare **solo localmente** #21 con #22–27 saltando il lockfile già presente, come sul branch temporaneo review/combined e9e205e4. Nessuna promozione di questo insieme. Da radice, con CLI e cache scrivibili, usare i seguenti comandi.

~~~sh
npm ci
npm audit --omit=dev --audit-level=high
npm test
node tests/rc213-financial-identities.mjs
node scripts/audit-source-registry.mjs
python3 -m unittest discover -s tests -p '*territorial*.py'
python3 -m unittest discover -s tests -p rc218_omi.py
python3 -m unittest discover -s tests -p rc217_tourism.py
cd security-tests
npm ci
./node_modules/.bin/firebase emulators:exec --only firestore --project demo-rendimentobb-security --config ../firebase.security.json "node --test --test-concurrency=1 *.spec.mjs"
./node_modules/.bin/firebase emulators:exec --only firestore,auth --project demo-rendimentobb-security --config ../staging/firebase.json "node --test staging-billing.mjs"
~~~

- Node locale #21 2434/2434, insieme e9e205e4 prima del limite CI 2441/2441. Python 25+4+2 superati. 638 identità finanziarie verificate, 110 asset integri secondo il registro locale. Le prove non certificano accuratezza dei benchmark, attualità normativa o copertura percentuale. Nessuna formula o fonte cambiata.
- Emulatori Firebase su #22, 56/56 regole e 5/5 ciclo staging incluso test padre. Login sintetico, token verificato, richieste firmate e alterate, isolamento, duplicati e insoluti. Stripe remoto simulato. Trial creato dal servizio, durata esatta, Investor a T−1 ms e Free a T. Avvicinata la sola scadenza emulata mantenendo 30 giorni, scrittura consentita prima, negata dopo con la stessa sessione, lettura profilo Free, Pro negato e HTTP 409 alla riattivazione. Test UI #27 con timer simulati, nessuno snapshot aggiuntivo. I test non attendono 30 giorni reali.
- Chromium locale senza richieste esterne su home, mutui, tool, login, piani e demo PMS IT/EN a 360 e 1366 px. Nessun overflow orizzontale, un H1 per pagina, nessuna immagine senza attributo alt. Dopo il link aggiuntivo verificati destinazione commerciale e trasferimento a /tool/ in IT mobile ed EN desktop con 100000, 20 anni, TAN 3 e ricavi 30000. Verificare ancora screen reader, contrasto, focus modali, Safari e sessione Firebase completa.
- monitor.py su main, 39 URL distinti con file, titolo, H1, lingua, canonical atteso e senza meta noindex. 32 senza hreflang statico. Per le traduzioni sulla stessa URL verificare prima una destinazione stabile e reciproca. Evitare duplicazione .com/.it e alternati verso traduzioni non raggiungibili. Nessuna misura Core Web Vitals reale.

## Registro dei rischi

|P|Prova e impatto|Intervento e test di accettazione|Rischio di regressione|
|---|---|---|---|
|P0|main, npm audit runtime indica due critiche cross-spawn e websocket-driver e nove moderate. Esposizione effettiva non dimostrata.|#26 porta a sei moderate, zero alte o critiche. Verificare rendering email e lock pulito, riesaminare Resend separatamente.|Medio, risoluzione transitiva e indisponibilità registry|
|P0|Hobby indicato dal titolare, incompatibile con uso commerciale. Nessuna verifica del piano live.|Confermare contratto e limiti prima del traffico commerciale. Validare dominio, funzioni e cron.|Alto, indisponibilità o fatturazione|
|P0|Su main controlli incompleti su listino, secondo checkout e riconciliazione di eventi tardivi. Possibili addebiti duplicati o permessi errati.|Rivedere #20 con fondatore. Sandbox, importo errato, duplicati, invoice.paid, fallimento tardivo, prorazione e recupero. Nessuna vendita fino a conferma.|Alto, revoca impropria o upgrade anticipato|
|P1|Revoca paganti dipende dal webhook. currentPeriodEnd da solo non revoca. Rimborsi e dispute richiedono gestione.|Confronto giornaliero Stripe/Firebase in lettura previa autorizzazione. Test perdita evento e recupero controllato. Decidere politica past_due prima di automatizzare.|Alto, perdita di accesso per clienti paganti|
|P1|In staging la console ridisegnava solo su snapshot, con possibile etichetta Investor scaduta.|#22 e #27, provare anche cambio account, scheda sospesa, orologio errato. Nessun timer concede permessi.|Basso, display obsoleto|
|P1|Referrer con percorso e varianti private non normalizzate. Rischio di divulgazione a GA4.|#23, 6 test consenso, verificare richieste reali e cancellazione cookie. Nessuna prova di fuga effettiva.|Medio, minore dettaglio attribuzione|
|P1|Zero eventi chiave misurati. Impossibile localizzare abbandoni. Il login resta privato.|#25, 5 test mirati, DebugView e aggregati server. Verificare navigazione veloce e doppi rendering.|Medio, sottoconteggio, ripetizioni|
|P1|Accessi cloud e log assenti, separazione Preview comune e Production non attestata.|Confrontare solo nomi e scope variabili, IAM minimo, regole distribuite, dominio Auth, webhook e destinazioni email. Testare registrazione, verifica, reset, logout e diniego cross-account.|Alto, effetti su account reali|
|P2|app.js e dashboard.js superano insieme 22000 righe. Accoppiamento di stato, UI e calcoli rende fragili i cambi lingua e profilo.|Estrarre un modulo alla volta dopo test di parità su zero, null, capitale nullo, PDF/CSV storici e cambio account. Misurare caricamento prima di ottimizzare.|Alto, risultati incoerenti|
|P2|Intenti diversi nella pagina mutui e copertura lingua da verificare.|#24 e controllo per dispositivo, query, clic, trasferimenti e canonical selezionato.|Medio, variazione CTR o confusione fra i due modelli|

## Prodotto e priorità

|Ordine|Osservazione e intervento|Impatto / costo / difficoltà|
|---|---|---|
|1|Dopo un risultato Free, testare un solo invito “Salva questo scenario” solo se il profilo lo consente. Prima provare recupero esplicito degli input dopo login, scadenza della sessione e cambio proprietario. Se il salvataggio richiede Investor indicarlo prima del clic. Misurare ritorni riusciti e registrazioni verificate senza ridurre il completamento.|Alto / medio / media|
|2|La pagina mutui spiega molti indicatori prima di distinguere gli immobili. #24 esplicita cosa confrontare e dove proseguire.|Medio / basso / bassa|
|3|Conservare il valore gratuito visibile. Mostrare al primo accesso un esempio di prenotazione per Investor e un confronto periodi con PDF per Pro. Verificare stato già usato, data fine e ritorno Free. Allineare #18 e #20 prima di modificare onboarding.|Alto / medio / media|
|4|Controllare la leggibilità dei blocchi lunghi, CTA ripetute e blocchi premium su mobile. Mostrare limiti, condizioni, rinnovo e disdetta vicino al prezzo, distinguere interesse e acquisto sospeso.|Medio / basso / bassa|

Rispetto a Excel, il vantaggio da dimostrare è seguire ipotesi e scenari fino al report senza copiare formule. Rispetto a ChatGPT, rendere ripetibile il calcolo e controllabile la provenienza. Rispetto a un PMS dedicato, provare con gestori reali il passaggio da previsione a consuntivo. Nessuna superiorità misurata o promessa di integrazione OTA. Con 17 sessioni evitare conclusioni A/B premature. Prima cinque prove osservate e confronto qualitativo degli errori, poi misurazione su coorti omogenee.

## Monitoraggio e responsabilità

Prima delle modifiche, due workflow GitHub (regressioni su PR, main e manuale, fonti territoriali il 5 alle 07:23 UTC), cron Vercel /api/cron-funnel alle 07:00 UTC e tre automazioni Codex attive su 24 censite, riferite a RendimentoBB. Europe/Rome, controllo tecnico quotidiano alle 08:00, crescita e SEO il lunedì alle 09:00 e social Buffer la domenica alle 10:00. Configurazione rilevata, continuità di esecuzione non garantita. Nessun nuovo scheduler o modifica alle istruzioni esistenti. Non usare il cron del funnel per testare disponibilità o generare messaggi.

|Quando e responsabile|Verifica|Azione|
|---|---|---|
|PR e manuale, sviluppo|#22 aggiunge job isolato, #26 aggiunge audit di produzione a regressioni. Nessuna credenziale live. Verificare quota minuti inclusa e mantenere spesa extra disabilitata.|Stop su build, test, violazioni regole o audit alto/critico. Se manca il registry ripetere una volta prima di classificare la causa.|
|Ogni giorno, controllo tecnico|Usare da checkout python3 .github/rendimentobb/monitor.py e, con rete, aggiungere --online per 8 richieste pubbliche senza cookie e senza seguire redirect. Salva solo il JSON diagnostico. Exit 1 chiede revisione anche per redirect intenzionali.|Due insuccessi distanziati di 5 minuti da rete valida prima di incidente disponibilità. Verificare certificato, dominio e Vercel Logs per distribuzione, 5xx e durata. Distinguere blocco proxy. Aggregare per rotta ed errore, mai query o token.|
|Ogni giorno, responsabile pagamenti|Con accesso in lettura verificare consegne Stripe fallite, scarti piano, ricevute in attesa, errori Auth e quota Firestore.|Ogni accesso indebito o doppio incasso è P0. Sospendere la promozione, conservare ID tecnici nel sistema riservato. Nessuna scrittura correttiva automatica.|
|Lunedì, crescita|Aggiornare CRESCITA, tre URL prioritari e confronto mobile/desktop. Per prestazioni mediana di tre Lighthouse ripetibili per home, mutui e tool, poi dati reali p75 se sufficienti.|Indagare LCP oltre 2,5 s, INP oltre 200 ms o CLS oltre 0,1 sul campo. Durata HTTP dello script non equivale a LCP.|
|Domenica, editor|Riconciliare calendario, post previsti, inviati, mancanti, falliti e risultati. Controllo manuale aggiuntivo dopo ogni uscita.|Deduplicare, assegnare responsabile, sospendere errori ricorrenti. Nessuna pubblicazione automatica aggiunta.|

Modello settimanale da riutilizzare nell’automazione esistente. Periodo e fonti → valori attuali e confronto precedente con denominatori → incidenti, impatto e prove → stato PR e deployment → un esperimento con metrica, titolare e data di verifica → decisioni richieste. Se mancano collegamenti segnare N/D e data dell’ultima prova. Questo manuale non aggiorna da solo le automazioni esterne.

## Infrastruttura e rilascio

Stime orientative in USD, imposte e consumi esclusi. Prezzi, condizioni, limiti funzioni e regioni da riconfermare sui listini prima di ogni impegno. Nessun acquisto.

|Opzione|Canone indicativo|Lavoro stimato e rischio|
|---|---|---|
|[Vercel Hobby](https://vercel.com/docs/plans/hobby)|0|Riservato a uso personale non commerciale. Non adottarlo per un SaaS commerciale, anche prima degli incassi. Confermare subito col titolare l’uso in corso.|
|[Vercel Pro](https://vercel.com/pricing)|Da circa 20/mese per un posto a pagamento più consumi e altri posti|Prima scelta per minimizzare cambi. 0,5–2 giornate per piano, budget, domini, funzioni, cron e test.|
|[Cloudflare Workers](https://developers.cloudflare.com/workers/platform/pricing/)|Free entro quote se idoneo, Paid da circa 5/mese più consumi|5–15 giornate indicative. Portare funzioni Node, raw body e firme Stripe, Firebase Admin, email, cron e routing. Verificare compatibilità prima di spostare DNS.|
|[Render](https://render.com/pricing)|Servizio web Starter indicativamente da 7/mese più cron, banda e compute|3–8 giornate. Server Node con routing per API e statici, test header, timeout, webhook e job. Evitare servizi soggetti a sospensione per webhook.|

Aggiungere costi di Firebase per letture, scritture e traffico, Stripe per transazioni e Billing, dominio e posta. Senza volumi, Paese contrattuale e piano non stimare margine. Verificare uso commerciale e accordi trattamento dati di ogni fornitore.

1. Fondatore e tecnico rivedono #26 e #20 separatamente, risolvono conflitti con altre PR aperte e verificano CI e rollback. #21, #22 e #27 restano percorso di test isolato. Validare il delta trial ospitato. Verificare account email non confermato, recupero, logout, checkout duplicato e disallineamento webhook.
2. Confermare hosting, quote e budget. Inventariare in sola lettura progetti, domini, Firebase Auth, IAM, regole, indici, backup, segreti distinti per scope, endpoint webhook, firma, URL di ritorno e cron protetto. Nessun valore segreto nel rapporto. Verificare prezzi EUR, IVA e cadenze nel catalogo Production, senza transazioni.
3. Revisione professionale di termini, trattamento fiscale, recesso, rinnovi, disdetta, privacy, cookie, informative IT/EN, supporto e prova di accettazione. Valutare #23–25 separatamente. Nessuna promozione se P0 o P1 di accesso irrisolti.
4. Approvazione esplicita scritta del titolare per deploy e, separatamente, per riattivare pagamenti reali. Con vendite ancora sospese controllare quattro combinazioni dominio/lingua. Solo dopo autorizzazione definire finestra presidiata, responsabile e primo controllo riconciliato.
5. Se importo errato, perdita accesso, doppio addebito o firma non valida su consegne attese, bloccare nuovi checkout tramite procedura approvata. Preservare webhook, assistenza e disdette esistenti. Ripristinare ultima build compatibile, riconciliare in lettura, chiedere approvazione separata per rimborsi o rettifiche. Nessuna cancellazione dello storico.

## Roadmap dal via alla revisione

- **30 giorni** · Tecnico e titolare chiudono dipendenze, trial hosted, hosting e policy insoluti. Prodotto osserva cinque percorsi di simulazione e ritorno. Growth valida #25 e baseline. Uscita con zero P0 aperti o rinvio del lancio.
- **60 giorni** · Prodotto verifica recupero scenario e comprensione Free/Investor/Pro, crescita confronta finestre omogenee di 28 giorni e gestisce coda moderata. Tecnico verifica riconciliazione, report storici e prestazioni. Approvare il lancio solo con tutti i gate superati.
- **90 giorni** · Se autorizzato, esaminare conversioni mature, MRR, motivi di disdetta e tempi di assistenza. In caso di vendite sospese usare trial idonei e ritorni al simulatore. Conservare solo esperimenti con segnale ripetibile e costo sostenibile.

## Annessione delle prove

- Eseguiti anche tutti i file *.spec.mjs su emulatore locale con sorgenti main, 62/62 superati. Sull’archivio esatto di #26, con dipendenze del medesimo lockfile, 2421/2421 Node locali.
- Regressioni GitHub riuscite per #20–25 e #27, incluso isolated-billing [run #22](https://github.com/Dominibus/rendimentobb/actions/runs/50267161445). Status Vercel success per #20–27. Il [primo run #26](https://github.com/Dominibus/rendimentobb/actions/runs/50268342742) su a51ff3df è stato annullato dopo 15 minuti. Ultimo output rc212, causa non dimostrata. 25 ripetizioni locali di rc213 senza blocco. Aggiunto limite di 60 secondi per singolo test Node, nessuna esclusione. [Secondo run #26](https://github.com/Dominibus/rendimentobb/actions/runs/50271021571) su 610dfdf3 riuscito. Il limite aiuta a diagnosticare un blocco, non ne risolve la causa. Nessuna prova del deploy Production.
- #28 ops/readiness-20261218 raccoglie questo manuale, monitor.py, CRESCITA.md e calendario.csv. Verificati 30 percorsi locali e UTM, dieci bozze per rete. Prima revisione e02fb291 con regressioni e Vercel riusciti, entrambe le preview Netlify fallite. Per le revisioni successive controllare lo SHA nella PR.

## Manutenzione e prove automatiche · 20 dicembre 2026

Il controllo tecnico delle 08:00 Europe/Rome confronta i domini pubblici, lo staging in lettura e gli esiti GitHub per commit. Il 20 dicembre ha segnalato il fallimento WebKit su 61b34cfd. È autorizzato a preparare su maintenance/rb-* solo correzioni circoscritte e riproducibili di layout, link interni, refusi e traduzioni non normative, con test e verifica dei duplicati. In assenza di accesso scrivibile isolato deve produrre una proposta. La scrittura autonoma resta da osservare. Nessuna promozione o modifica a pagamenti, permessi, dati, calcoli, dipendenze o workflow.

Il workflow Regressioni prodotto sul candidato si attiva ai push su validation/pro-audit-2027 e sui rami maintenance/rb-* che ne ereditano il file. I nuovi job non sono ancora in main. I rami che partono dal vecchio main non ereditano i controlli aggiuntivi. Per la prova della stessa versione eseguire dalla radice del candidato python3 .github/rendimentobb/collaudo_browser.py --engine chromium oppure --engine webkit con Playwright e il motore installato. Lo script della PR operativa conserva il primo collaudo Chromium.

Una regressione sospende la proposta di rilascio. Registrare SHA, browser e fase, riprodurre con dati sintetici e ricontrollare sul nuovo SHA. Prima del rilascio richiedere prove separate di sessione Pro, Safari reale, persistenza e pagamenti isolati. Dopo un rilascio autorizzato verificare gli alias e i percorsi pubblici. In caso di regressione proporre il ripristino dell’ultimo deployment verificato al titolare. Nessun rollback automatico.

[Regressioni sul candidato cdf2d80e](https://github.com/Dominibus/rendimentobb/actions/runs/50612728784) superate su GitHub Actions. Playwright 1.56 su Ubuntu 24.04. A 390 px WebKit riportava 415 px nel corpo pagina durante il cambio lingua. Il contenimento nel campo e il controllo del focus sono verificati insieme alla larghezza di pagina, senza nascondere l’eccesso a livello globale. Chromium e WebKit eseguono ciascuno i percorsi a 1366, 1280, 390 e 360 px con rete esterna bloccata durante la navigazione. Il controllo separato di otto pagine pubbliche sui due domini non ha segnalato anomalie nei criteri di monitor.py.
