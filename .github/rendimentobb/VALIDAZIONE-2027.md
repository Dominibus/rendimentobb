# Validazione 2027 · punto di controllo del 18 dicembre 2026

**Rilascio sospeso.** Work ha osservato Pro annuale in produzione. Codex ha verificato il codice e i test locali. Manca una prova autenticata della revisione proposta.

## Confronto con l’audit Pro di Work

Fonte fornita dal titolare, RENDIMENTOBB_PRO_AUDIT_2027.md del 18 dicembre 2026. Valutazione 70/100, 46 voci con copertura parziale. Nessun P0/P1 osservato nel campione. Restano separati i blocchi commerciali e di rilascio.

- V01–V14 · Piano, navigazione, dashboard, editor, lavori, filtro PMS, soggiorno, calendario, CSV, checklist e analisi contestuale. Ispezione dei controlli distinta dalla persistenza.
- V15–V33 · Archivio, Insights, report IT/EN e operativo, scenari finanziari, mutui inclusi TAN zero e confronto, trasferimento, fonti e ROI non disponibile. Campioni coerenti, senza certificazione generale delle formule.
- V34–V46 · Autopilot, candidato sintetico, cambio lingua, dati territoriali, Academy, area commerciale e demo, IVA ignota, scenario temporaneo e piani. Le sei viste demo non dimostrano l’operatività commerciale di un account pagante.

### Revisione proposta [3aa7da24](https://github.com/Dominibus/rendimentobb/compare/validation/rc-2027...validation/pro-audit-2027)

Base a256ce78 invariata. Suite locale su 3aa7da24 con 2.440 test superati, zero falliti o saltati. Integrare solo dopo il collaudo seguente. Per tornare alla base basta escludere questa revisione. Nessuna migrazione.

| Rilievo | Modifica locale | Verifica ancora necessaria |
|---|---|---|
| P2-01, V38 | Analizza nella stessa scheda, conferma per la lista volatile e alternativa in nuova scheda. Nessun cambiamento alla persistenza di login. | Pro senza accesso permanente, controllare piano e candidato trasferito, annullamento, ritorno, logout e cambio utente. Nella scheda separata può servire un altro accesso. Causa della perdita di sessione aperta. |
| P2-02 | Data se presente, nome se disponibile, indice e suffisso, riepilogo della scelta. Valore ID invariato. | Verificare su fixture l’associazione salvata e riaperta. Il riepilogo mostra città, prezzo e ROI, non tutti gli input. |
| P2-03 | Riferimento interno e classifica personale per ROI stimato IT/EN. Allineato il contenitore al grafico per città, con totale degli scenari. | Confrontare archivio, grafico e documenti in entrambe le lingue con filtri attivi. |
| Dashboard | Evidenziata la prima voce secondo l’ordinamento esistente del centro avvisi. | Misurare il tempo per individuare la prima azione su desktop e mobile. |

### Seconda revisione · rilievi P3 di Work

Modifiche sul ramo validation/pro-audit-2027 al commit c2ba8c7a. Suite locale completa con 2.443 test superati e zero esclusi. Registro fonti verificato offline. Le prove locali usano fixture. Il riscontro sul prodotto ospitato rimane aperto.

| ID | Intervento | Limite o controllo residuo |
|---|---|---|
| 01–02 | Il dialogo lavori mostra quante righe hanno importi, distingue vuoto e zero durante la compilazione e traduce il nome accessibile della chiusura. | Lo schema storico non distingue sempre zero da assenza. Nessuna riscrittura. Verificare riapertura con dati sintetici. |
| 03 | Il cambio lingua in demo commerciale trasferisce vista e mese validati. | Provare IT → EN → IT sul browser. Nessun trasferimento di bozze, contatti o filtro stanza. |
| 04 | Il pannello scenari rimanda agli input prima del calcolo. | Verificare visibilità su mobile e dopo invalidazione. |
| 05 | Tariffa equivalente a due decimali, precisione originaria conservata nel calcolo fino alla modifica manuale o allo scollegamento. | Nel campione da 30.000 € annui al 70% il campo mostra 117,42 €. Verificare anche la resa PDF. |
| 06 | I pulsanti Autopilot PMS attendono la disponibilità dell’assistente e indicano il caricamento. | Provare connessione lenta e modulo indisponibile. Il caricamento permanente richiede ancora una gestione dell’errore. |
| 07 | Nota espandibile sulla base dello score, sugli input e sulla natura simulata del suggerimento ADR. | Verificare la comprensione della regola con host reali. |
| 08 | Permanenza media e ospiti distinguono il mese demo dalle confermate su tutti i periodi nel filtro reale. | Verificare più immobili e date a cavallo del mese. |
| 09 | Traduzione della copertura OMI in risposta inglese. | Registro invariato. Verificare la risposta completa con il chatbot ospitato. |

Restano separati i collaudi Mobile/Safari, scritture isolate, pagamenti sandbox e sicurezza backend. Nessun test con dati di clienti.


### Collaudo integrato locale · 9506932f

Su c2ba8c7a il comando EN reale da Autopilot apriva Today. La demo usa commercial-portal-shell e non i pulsanti intercettati dal primo intervento. Il comando ora trasferisce solo vista e mese ammessi, oltre al flag demo e a eventuali ancore esistenti. Con risorse esterne bloccate, la scheda Scenari rimaneva nascosta al clic perché dipendeva dal modulo principale. La navigazione ora ha un modulo indipendente. I calcoli continuano a richiedere il motore applicativo.

Eseguire dalla radice del candidato con Playwright Python e Chromium, passando allo script il percorso tramite il checkout operativo a fianco del candidato, ad esempio `python3 ../rendimentobb/.github/rendimentobb/collaudo_browser.py`. Il test serve solo file locali, rifiuta analytics e blocca richieste esterne e invii. Chromium 154, larghezze 1366, 1280, 390 e 360 px, altezza 844. Superati su tutte le larghezze:

- IT → EN → IT sul mese 9, Autopilot e mese conservati anche con menu mobile, parametro estraneo scartato.
- Annullamento e conferma della navigazione Candidati → Analizza nella stessa scheda, prezzo 150000, frammento rimosso.
- Apertura di Scenari e visibilità del collegamento iniziale. Nessun errore JavaScript non gestito nei percorsi eseguiti.

Suite Node con 2443 test superati e zero saltati. Queste prove coprono navigazione e dati sintetici. Restano da verificare la sessione Pro, Safari su dispositivo reale, backend, persistenza e pagamenti isolati. Nessun deploy.

## Verifiche pubbliche dopo l’aggiornamento della rete Cloud

- HTTP 200 su www.rendimentobb.it, www.rendimentobb.com e rb-stg-rendimentobb.vercel.app. Sui due domini pubblici i contenuti di index.html, js/app.js, js/analytics-consent.js, js/public-measurement.js, mutui/index.html, plans.html e js/pms-api-client.js coincidono con main 6e1afd39. Gli ultimi sei differiscono da a256ce78. Il confronto riguarda solo i file indicati. Lo staging serve ancora client.js con getPlanForScope(u,true) senza displayPlan di #27.
- Chrome su .it, sessione anonima. Il cambio EN → IT porta ai link italiani per immobili e gestione commerciale. Mutui → Analizza conserva 100.000 € finanziati, 20 anni, TAN 3% e ricavi annui 30.000 €. Con prezzo 150.000 €, costi mensili 500 €, commissioni 15% e aliquota simulata 21%, il netto di 8.749,83 € annui e 729,15 € mensili coincide con il calcolo indipendente. L’interfaccia Free indica risultati solo in sessione.
- P2 · Con occupazione al 70% il campo prezzo per notte mostra 117.41682974559687. Visualizzare 117,42 € mantenendo la precisione interna e verificare che il totale resti invariato.
- Demo commerciale attiva sullo spazio dimostrativo 2027, revisione 5. La demo PMS mostra Residenza Esempio, ottobre 2026, calendario, prenotazioni, occupazione, ADR e RevPAR. Questi riscontri non certificano la persistenza Pro.

## Matrice verificata su GitHub

Tutte aperte in bozza, integrabili sulla rispettiva base al controllo. Nessuna successiva tra i riferimenti pull remoti. main 6e1afd39. Per stabilire il deploy servono in Vercel progetto, deployment corrente, alias per ciascun dominio e SHA sorgente. Verificare anche la provenienza del pacchetto manuale staging. Status verde su GitHub insufficiente.

|Ordine|PR e SHA|Destinazione, controllo e rischio|
|---|---|---|
|1|#26 610dfdf3|Produzione candidata. Lockfile e CI con timeout per test. Medio, registry e regressioni intermittenti.|
|2|#23 31a9ee7d|Produzione candidata. Privacy prima degli eventi. Medio, referrer ridotto.|
|3|#24 e7537291|Produzione candidata. IT/EN mutui. Basso, verificare lingua dopo navigazione.|
|4|#25 5a170cf2|Produzione candidata. Stesso file mutui della #24, unione automatica senza conflitti. Medio, possibile perdita eventi su navigazione.|
|5|#20 d3d0c068|Produzione candidata. Alto, riesame titolare Stripe/PMS. Escluso eea1b331 perché identico al lock #26. Conservati 6150ad5f, 5ec98c87, ab9a0dbc, d3d0c068.|
|S1|#21 17a61794|Solo staging dalla #20. Alto, mai puntare chiavi o webhook alla Preview comune.|
|S2|#22 2869c19c|Solo staging dalla #21. Medio, workflow condiviso con #26 richiede i file staging.|
|S3|#27 d9a93b95|Solo staging dalla #21, provare con #22. Basso, timer e sospensione scheda.|
|D|#28 2d69c593 prima di questo aggiornamento|Manuale operativo separato. Conservare senza incorporare materiale interno nel sito.|

### Candidato riproducibile, non approvato

[validation/rc-2027](https://github.com/Dominibus/rendimentobb/tree/a256ce78bc46f20bdbbb39ebe964da9feba35607) parte da #26 e integra in ordine i commit 31a9ee7d, 6fff090f, e7537291, 5a170cf2 e i quattro indicati per #20. Differenza da main di 21 file. Rispetto al precedente insieme locale con staging differiscono esclusivamente il workflow e i file staging/test correlati. Nessun nuovo sviluppo applicativo. Usare il candidato come unica base di prova. Dopo verifica Pro decidere se proporre quel delta o integrare le PR individuali, mai entrambi. Conservare gli originali per revisione. La #20 contiene ancora un commit ridondante, non è obsoleta nel complesso.

- git diff --check origin/main HEAD pulito. Node 24, npm test -- --test-timeout=60000 sullo SHA a256ce78, **2438 superati, 0 falliti, 0 saltati**. Le tre prove esclusivamente staging spiegano la differenza dai 2441. Le prove del [manuale precedente](README.md) per Firestore, Python e identità restano storiche. Nessun nuovo pagamento simulato manualmente.
- Smoke locale importando i moduli JS del candidato, 100000 € a 20 anni TAN 3% danno 554,597598 €/mese. Con ricavi annui 30000 lo scenario ipotecario anonimo è leggibile nello stesso contesto, poi rifiutato e rimosso quando cambia UID. Demo commerciale mixed trasferita una sola volta con lordo contrattuale 23180, seconda lettura null. Il payload contiene expires e model, nessun proprietario.
- Prima della promozione confrontare lo SHA con l’alias, usare una sessione pulita per lingua e larghezze 360 e 1366, testare mutuo → ROI, planner → PMS, login → ritorno, consenso negato/concesso/revocato e prezzi sospesi. In staging isolato verificare la scadenza con la stessa sessione e dopo nuovo login, sonde negate, storico leggibile e nessuna nuova attivazione. Provare recupero email solo su casella test controllata previa autorizzazione. Controllare webhook mancanti e riconciliazione in lettura. Su errore fermare la promozione. Dopo eventuale rilascio autorizzato ripristinare il precedente deployment verificato conservando webhook, disdette e storico. Nessuna migrazione prevista.

## Inventario di evidenze tecniche e piano Pro

Per ciascuna riga il risultato descritto è locale o da ispezione sorgente. Il piano indica il minimo atteso, da confermare in produzione. Per la prova live registrare ora, dominio, lingua, larghezza, piano, azione, valore atteso e osservato, tempi, errore ed evidenza redatta. Non inserire dati personali o sanitari. Effettuare scritture solo nell’account dedicato, reversibili e con prefisso QA. Non cancellare record.

|Percorso e profilo|Prova eseguita e risultato|Beneficio, prossima verifica e KPI|
|---|---|---|
|/ e /login/ pubblico|auth-page e auth-safety gestiscono destinazione consentita e intento trial. Nessuna registrazione reale.|Ritrovare il proprio compito. Controllare conferma email e redirect. Ritorni riusciti.|
|/tool/ Free, Investor e Pro|Test identità NOI, cap rate, DSCR, debito nullo, perdita e pareggio. Distinguere rendimento capitale da rendimento immobile. ROE dedicato non confermato.|Valutare acquisto e ipotesi. Confrontare netto, flussi, costi e rischio con input noti. Sessioni con risultato.|
|/mutui/ pubblico|Rata sintetica e TTL verificati. #24 indica il percorso commerciale. #25 osserva la scrittura locale.|Evitare reinserimento. Verificare preventivi A/B e arrivo effettivo con valori. Trasferimenti completati.|
|/immobili/, /market/, /academy/ pubblico|Test territoriali e coerenza percorsi. Registro integro in prova storica, freschezza non attestata.|Confrontare località e fonti. Controllare periodo e dati mancanti. Arrivi al simulatore.|
|/dashboard/ Investor e Pro|Test salvataggio, lettura proprietario, cambio account, calendario, collisioni, import e attività PMS. Nessun soggiorno reale creato.|Passare dalla stima alla gestione. Simulare due soggiorni consecutivi e uno sovrapposto. Primo immobile e prenotazione confermata.|
|/dashboard/ e /dashboard-report/ Pro|Suite report, confronto periodi, CSV, PDF, filtri, revoca e chatbot. Demo PMS separata. Non assumere RevPAR disponibile in ogni schermata.|Verificare 10 notti disponibili, 5 vendute per 500 € lordi, ADR 100 €, occupazione 50%, RevPAR 50 € a parità di perimetro. Riconciliare nel PDF e nel grafico. Report coerenti.|
|/demo/investment-analytics/ e /demo/hospitality-pms/ pubblico|Dati sintetici e test date demo. Nessun riscontro di persistenza live.|Capire il risultato prima di registrarsi. Verificare che demo, assistente e dati personali restino separati. Passaggi demo → intento trial.|
|/immobili-commerciali/ e /en/immobili-commerciali/ pubblico|RC193, 305 €/mese per una mezza giornata settimanale dà 3660 €/anno. A 305 €/uso per 52 lunedì dà 15860 €. Chiusure, collisioni, investimenti e IVA ignota testati.|Prevenire errori di unità in uffici, locali e studi. Verificare stress costi, ricavo e sovrapposizioni. Scenari validi.|
|/gestione-commerciale/ e /en/gestione-commerciale/ Investor o Pro per scrivere|RC196, contratti, vincoli anno e stanza, movimenti, rettifiche, calendario, attività, Autopilot in lettura, versioni e isolamento. Demo ?demo=1 separata.|Confrontare previsione e consuntivo. Confermare bozza, verificare canone e incasso nello stesso periodo. Spazi confermati con primo movimento.|
|/plans.html, /plan-interest.html, /contact.html, account|Test prezzo, accesso, sospensione vendite, contratto e revoca. Acquisti sandbox già attestati dal titolare.|Verificare limiti, CTA e supporto senza inviare, disdire o attivare. Interesse espresso e trial effettivi separati.|

## Registro aggiuntivo e decisioni

- **P0 rilascio** · Manca prova di produzione e staging aggiornato. Vercel Hobby dichiarato incompatibile con uso commerciale. Richiedere evidenza dei due alias, piano compatibile, convalida privacy, IVA e rinnovi, parità permessi e gestione dispute. Beneficio misurabile con zero addebiti o accessi impropri. Restano validi i blocchi e i costi del [manuale](README.md), incluse sei moderate sul lock candidato. Nessuna approvazione implicita.
- **P1 isolamento commerciale** · commercial-transfer.js mantiene il modello per 15 minuti in sessionStorage senza UID. Il bootstrap chiede conferma prima di importare. Rischio da verificare su dispositivo condiviso, nessuna prova di esposizione live. Prima di ampliare il funnel, vincolare alla sessione e al proprietario quando noto, annullare al cambio account, definire un riscatto esplicito per le bozze anonime. Test A → B, logout, scadenza, rifiuto e seconda lettura. KPI zero importazioni estranee.
- **P1 continuità** · app.js limita saveAnalysis a isPaid e Firestore a canWritePaidData. La lettura resta del proprietario. investment-journey.js conserva input mutuo per 30 minuti con confronto UID, non garantisce il recupero anonimo dopo login. Evitare “salva gratis”. Verificare prima un ritorno esplicito alla simulazione senza scrivere né sostituire analisi storiche. Accesso Free e trial consumato devono restare distinti. KPI ritorni con stessi input e nessuna scrittura inattesa. Nessuna modifica di persistenza effettuata.
- **P1 pagamenti** · #20 migliora controllo prezzi, deduplica e rilettura stato. Valutare evento assente, rimborso, disputa e durata insoluto su contratto test. Non revocare automaticamente sulla sola data di periodo. Confronto autorizzato Stripe e Firebase prima di vendita. KPI differenze irrisolte e tempo di correzione.
- **P2 UX** · #24 e #25 nel candidato richiedono riscontro visivo e DebugView. Verificare titoli, lingua, focus, contrasto, tastiera, overflow, tempi e JS sulle due origini. Effetto da misurare con arrivi al modello corretto e completamenti, non soltanto CTR. Per prestazioni usare il protocollo del manuale. Nessuna misura CWV disponibile.

## Acquisizione verificata

[18 coppie query e pagina](query-pagine.csv) dal 18 novembre al 15 dicembre 2026 via OpenSEO, proprietà GSC https://www.rendimentobb.it/. Tutte le coppie visibili hanno zero clic. I totali pagina possono includere query omesse. Nessuna proprietà .com tra i siti GSC restituiti né progetto .com separato. Non cambiare proprietà del progetto. Collegare in lettura la seconda origine e verificare indicizzazione per lingua. Lingua dell’URL e lingua del visitatore non sono equivalenti.

|Bisogno|Segnale e destinazione|Intervento prioritario e conversione|
|---|---|---|
|Investimento e rendimento|“calcolo rendimento investimento immobiliare” home, 1 impressione, posizione 10. “roi bb” /roi-bnb/ 2, posizione 3,5.|Rilevanza alta, domanda incerta. Passare dall’esempio di capitale al calcolo personale. Misurare risultato e successivo intento.|
|Mutuo commerciale|“mutuo online locale commerciale” /mutui/ 648, posizione 3,1 su 676 impressioni totali della pagina, CTR 0%. Stessa query /en/immobili-commerciali/ 23, posizione 8,6.|Rilevanza parziale. Nessuna intermediazione. Mantenere confronto di preventivi e collegamento al planner. Controllare perché compare la versione EN, verificare reciprocità IT/EN. Misurare arrivi e scenario commerciale valido. Non sommare impressioni come persone.|
|Mutuo ricettivo|“b&b mortgage” /mutui/ 9, posizione 62,2.|Verificare accesso al confronto in inglese e arrivo con importi corretti nel tool.|
|B&B e affitti brevi|“b&b calculator” home 1, posizione 6. Nessuna query esplicita per affitti brevi nel campione.|Valorizzare tariffe e notti modificabili. Verificare che un host arrivi al risultato senza registrazione.|
|Property management|“demo pms” /demo/hospitality-pms/ 49, posizione 19,5. Pagina complessiva 53 impressioni e 1 clic.|Rilevanza alta. Provare una prenotazione demo fino al riepilogo. Misurare demo_click e trial_entry_click in sequenza.|
|Studi, uffici e fasce condivise|Nessuna query distinta visibile. Interesse non stimabile.|Testare nell’attuale planner canone mensile contro singolo utilizzo. Misurare intenzione di importazione e primo movimento dopo conferma. Nessuna nuova landing senza segnale.|

GA4 rendimento-bb, 17 novembre – 14 dicembre 2026. 17 sessioni, 7 coinvolte, zero eventi chiave e nessuna riga nel report eventi chiave su tutti i canali. 31 visualizzazioni sulle 9 righe, tutte www.rendimentobb.it, 17 home e 7 /tool/. Nessuna riga .com o /en/ nel report. Non significa traffico nullo, la lingua dinamica non è deducibile dal path. Non calcolare 7/17 come tasso di conversione.

### Due percorsi da misurare

1. Investimenti · URL qualificato → eventuale mortgage_transfer → arrivo /tool/ → simulation_rendered → richiesta di conservazione da definire → login_entry_click oppure trial_entry_click → profilo verificato → trial → prima fattura saldata. Il risultato renderizzato può ripetersi. Nessun evento attuale dimostra che la bozza sia stata recuperata.
2. Commerciale · Contenuto dedicato → planner → scenario coerente → scelta di trasferimento → conferma esplicita bozza → workspace confermato → primo movimento. Testare su dati sintetici dopo la verifica di proprietà. Differenziare l’uso delle fasce dai pernottamenti, senza creare un nuovo piano.

Nei due casi GA4 solo sulle superfici pubbliche dopo consenso, etichette chiuse e nessun importo, UID, nome, email, dettaglio immobile o codice conduttore. Confrontare DebugView negato, concesso e revocato. Per le fasi private servono conteggi autorizzati lato server. La registrazione verificata, il salvataggio riuscito, il trial e il pagamento sono eventi distinti. Usare [cruscotto e denominatori](CRESCITA.md) aggiungendo retention al giorno 30 = paganti della coorte ancora attivi al giorno 30 / primi paganti con finestra completa. Tutti questi dati restano N/D. Non ricostruire identità incrociando timestamp.

### Buffer e piano operativo

122 post sent distinti restituiti con paginazione fino all’ultima pagina. Le metriche native hanno definizioni e finestre differenti. Nessun clic attribuibile disponibile nei risultati.

|Rete e intervallo 2026|Post|Esposizione|Commenti|Condivisioni|Salvataggi|
|---|---:|---|---:|---:|---|
|Instagram 10 maggio – 15 dicembre|47|3709 visualizzazioni|31|6|0|
|TikTok 8 giugno – 15 dicembre|25|9548 visualizzazioni|24|13|N/D|
|LinkedIn 6 giugno – 15 dicembre|50|972 impressioni|46|0|N/D|

Il TikTok con 781 visualizzazioni collega analisi prima dell’acquisto e gestione successiva. Instagram arriva a 273 visualizzazioni sul problema di valorizzare un immobile. LinkedIn raggiunge 51 impressioni con una presentazione in 90 secondi. Sono spunti per esperimenti, non graduatorie di conversione. Tre automazioni RendimentoBB attive confermate. Coda senza elementi scheduled, sending, error, draft o needs_approval al controllo. Nessun nuovo scheduler. Nessuna programmazione esterna prima di verificare funzioni e destinazioni ospitate.

[Calendario aggiornato](calendario.csv) con gli stessi 30 ID. Priorità a d01 investimento, d02 proprietario struttura, d03 gestore B&B, d05 property manager, d10 proprietario locale e d25 studi. Primo ciclo proposto LinkedIn d01, Instagram d05 e TikTok d03. Alternare d10 e d25 nelle successive finestre LinkedIn. Mantenere i contenuti educativi distinti dalle funzioni disponibili. Verificare link in bio, CTA e coda prima di programmare. Confrontare a 48 ore e 7 giorni esposizioni, commenti, condivisioni e salvataggi disponibili per rete, sessioni UTM e risultato. Se #25 non è distribuita non assumere attribuzione rb30. Moderazione e approvazioni come in CRESCITA.md.

### Ordine delle decisioni

Entro 30 giorni · sessione Pro isolata, prova diritti e bozze, verifica monitor, consenso e SHA live. Costo incrementale di questa analisi non impegnato. Beneficio atteso, ridurre perdita del lavoro e false attribuzioni. Entro 60 giorni · prove osservate su entrambi i percorsi e verifica contrattuale hosting. Preferenza preliminare Vercel Pro da circa 20 USD/mese per un posto più consumi e imposte, 0,5–2 giornate stimate. Confermare prezzi e limiti prima di acquistare. Alternative e costi variabili nel manuale. Entro 90 giorni · solo previo via libera valutare coorti, MRR, retention, supporto e disdette. Senza vendite valutare ritorni e trial. Nessuna stima di ricavi dal campione.

Al titolare spettano login dedicato, conferma alias e configurazioni, scelta hosting, revisione condizioni e privacy, politiche insoluti e rimborsi, autorizzazioni distinte per merge, rilascio, pubblicazioni e riapertura pagamenti. Nessun passaggio automatico alla produzione.
