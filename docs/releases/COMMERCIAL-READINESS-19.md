# RendimentoBB · decisione di lancio per #19

**Vendite sospese.** Candidato per revisione e sandbox. Nessun via libera agli addebiti. Nessun intervento su account, dati reali, DNS, segreti, fiscalità o formule.

## Base e rischi, in ordine di intervento

Main 6e1afd39, Vercel success, nessun run Actions restituito per quello SHA. PR aperte al controllo #11–13 e #18. Per #18 (54017dda) regressioni e Vercel verdi, due preview Netlify fallite. Vercel è il percorso di rilascio. Nessun file in comune con #18. Verificare insieme dopo integrazione. Stack statico HTML ed ES modules, API Vercel Node 24, Firebase Auth, Admin e Firestore, Stripe 14 e Resend. Cron funnel giornaliero e workflow mensile fonti separati dalla CI di regressione.

|Gravità|Esito e impatto|
|---|---|
|Bloccante|Mancano collaudo Stripe test con catalogo reale di test, ciclo Auth con email e conferma delle quattro esperienze pubblicate. Chiarire con il titolare ammissibilità commerciale del piano Vercel Hobby e capacità prima della vendita. Nessun cambio piano autorizzato.|
|Alta|Rispetto alla base, npm audit --omit=dev scende da 19 (4 critiche, 4 alte) a 6 moderate con il solo lockfile. Restano glob/minimatch nella catena Resend. Provare separatamente un aggiornamento major con rendering e invio di test isolato.|
|Alta|Prima bastava past_due per assegnare il piano indicato dalla subscription e un errore tardivo poteva sovrascrivere il recupero. Ora invoice.paid, invoice.payment_failed e subscription.updated rileggono lo stato Stripe. Un cambio a pagamento richiede stato attivo e ultima fattura pagata con importo positivo e riga del prezzo corrente. Il recupero mantiene il piano esistente. Checkout richiede active e paid.|
|Alta|Il controllo preventivo verifica prodotto attivo, ambiente, prezzo EUR unitario e cadenza prima di prenotare la sessione. Una subscription non terminale impedisce il secondo checkout anche se il profilo risulta Free. Nessuno sblocco automatico in caso ambiguo.|
|Alta residua|La revoca dei piani pagati dipende dai webhook. Le regole non sospendono un piano pagato solo perché è trascorso currentPeriodEnd. Mancano automatismi per rimborsi e dispute. Verificare anche la durata di recupero, la perdita di eventi, i crediti, le prorazioni, gli upgrade senza fattura immediata e la riconciliazione dei contratti. Limitare nel Portal le variazioni non collaudate.|
|Media|Un test PMS restava sospeso quando il primo invio finiva prima del secondo hash. Il client ora accorpa richieste identiche per utente prima del digest e invia lo snapshot iniziale. Il contenuto rimane in memoria durante l'operazione, lo storage conserva hash e identificativi.|
|Media|Canonical .it anche per pagine condivise, home con alternati IT ed EN ?lang=en, sitemap con 39 URL distinti .it senza query lingua, robots esclude /api/. Piani, tool e termini non hanno la stessa copertura hreflang. Possibile consolidamento delle varianti EN. Prima di proporre modifiche confrontare canonical scelti da Google, pagine renderizzate e redirect in entrambe le proprietà GSC.|
|Bassa|Piani ora esplicita il percorso gratuito senza account e il limite di salvataggio, con descrizione EN e contenuti Pro allineati.|

## Evidenze e riproduzione

- npm ci --ignore-scripts, npm test (2.432), node tests/rc213-financial-identities.mjs (638), node scripts/audit-source-registry.mjs (110 asset locali validi). Python unittest discover in tests con pattern *territorial*.py, rc218_omi.py, rc217_tourism.py (25 + 4 + 2). Casi di stress, mutuo a tasso zero, acquisto senza debito, zeri espliciti, valori non validi, identità NOI/DSCR e rendimento sul capitale. Nessuna certificazione di dati territoriali, ROE fiscale o previsioni.
- In security-tests con CLI Firebase locale, eseguire `firebase emulators:exec --only firestore --project demo-rendimentobb-security --config ../firebase.security.json "node --test --test-concurrency=1 *.spec.mjs"`. 62 superati inclusi permessi, import e idempotenza. I rifiuti previsti includono log di limite espressioni da valutare su record complessi. Nessuna prova sulle regole distribuite.
- Chromium con richieste intercettate sui file locali, servizi remoti esclusi. Home, piani, termini, login, tool e demo hospitality PMS su www .it IT, .it EN, .com IT, .com EN a 360/768/1440 px, 72 controlli senza overflow orizzontale. Usare /en/demo/hospitality-pms/ per la demo inglese. Login EN mostra ancora Accesso senza SDK remoto. Verificare con Firebase inizializzato. Collegamenti locali assoluti in sette pagine principali risolti. Restano Safari, tastiera integrata con #18, contrasto, cambio lingua con moduli compilati e verifiche assistive.
- Proxy CONNECT 403 su entrambi i domini, anche robots e sitemap. Non prova errori HTTP del sito. Per ciascuna combinazione aprire in sessione pulita / e /?lang=en, verificare lingua, CTA, FAQ, prezzi, titolo, descrizione, link e persistenza al cambio lingua. Registrare redirect e risposta finale, canonical, hreflang reciproci e indicizzabilità. Controllare anche domini senza www. Nessuna spesa OpenSEO.
- Test Stripe con sostituti locali e firma SDK su payload sintetico alterato e integro. Nessun accesso al pannello, chiavi o Checkout ospitato. Non equiparare test locali e sandbox Stripe.

## Percorso cliente e manuale operativo

Per chi valuta un primo B&B, mostrare come tariffa, occupazione, mutuo e costi cambiano il risultato. Il vantaggio rispetto a Excel o a una risposta AI è riaprire lo scenario e confrontarlo con prenotazioni registrate senza ricostruire il modello. Free consente l'analisi iniziale. Investor aggiunge salvataggi, dashboard e PMS. Pro aggiunge report integrati e PDF IT/EN. Non promettere sincronizzazione OTA, consulenza fiscale, rendimento garantito o dati AI verificati. Dashboard, report e assistente richiedono ancora verifica con un account reale di prova.

Con Firebase separato e account sintetici, provare registrazione, accesso, reset, logout e verifica email. Verificare il ritorno alla sezione Abbonamento e la conferma esplicita. Prima della verifica negare il trial. Dopo la conferma verificare una sola attivazione per account/email, 30 giorni senza carta né conversione automatica. I 7 giorni riguardano termini precedenti. Salvare, riaprire, verificare isolamento fra utenti, negare PDF Investor. Simulare scadenza, controllare ritorno Free senza cancellazione e prevalenza del piano acquistato. Sandbox Stripe scrive campi sandbox, che non abilitano scritture pagate nelle regole condivise. Usare emulatori per verificare separatamente i permessi. Non allentare le regole per far passare il test.

## Checklist Stripe e rollback

1. Titolare e professionista confermano attività abituale, partita IVA, imposte e totale esposto, fatture, privacy, cookie e consenso analytics, assistenza, rinnovo, disdetta, recesso e fornitura digitale. Esistono terms.html, privacy.html, withdrawal.html e plans.html. IVA inclusa o esclusa non esplicita nel listino esaminato. Rivedere testi della fase tester e versionare termini, accettazione e conferma prima della riapertura.
2. In ambiente isolato solo test verificare chiave, secret di firma dedicato, BASE_URL, progetto Firebase, host sandbox riconosciuto e recapito di test controllato. Confrontare TEST_PRICES in lib/stripe-plan-config.js con Dashboard test e OFFERS. Investor EUR 1900 centesimi mensili, Pro 2900 mensili e 19900 annuali. Annotare ID, prodotto, importo finale, IVA, intervallo, stato attivo e versione API. Controllare eventuale conversione valuta. Bloccare ogni difformità.
3. Configurare in test /api/stripe-webhook per checkout.session.completed, customer.subscription.updated/deleted, invoice.paid e invoice.payment_failed. Per ogni piano provare consenso mancante, doppio clic, annullamento, scadenza sessione, successo, rifiuto e autenticazione aggiuntiva con strumenti Stripe di prova. Registrare ID sintetici di sessione, evento, fattura e subscription, stato prima/dopo, contratto e conferma singola. Un redirect di successo non deve concedere privilegi.
4. Con Test Clock ove supportato provare rinnovo, insoluto, recupero, mancato recupero, eventi fuori ordine, duplicati e firma errata. Nel Portal verificare proprietario, lingua, aggiornamento metodo, cambio piano, disdetta a fine periodo e revoca. Confrontare profilo, regole, salvataggi e PDF. Provare rimborso parziale/totale e disputa in sandbox, definire decisione manuale sui permessi. Un rimborso non implica automaticamente disdetta.
5. Solo dopo esiti documentati e approvazione del fondatore verificare separatamente mappa live e webhook, hosting, termini e comunicazioni. Preparare modifica coordinata di js/sales-policy.js, UI e backend con revisione separata. Il titolare decide pubblicazione e monitoraggio. Nessun cambio eseguito qui.
6. In caso di doppio pagamento, concessione errata o divergenza bloccare nuovi checkout tramite pausa e ripristinare la release approvata con pausa attiva. Il titolare verifica e scade eventuali sessioni aperte. Lasciare disponibili Portal e webhook, riconciliare eventi e abbonamenti per ID prima di riprovare, preservare contratti e dati. La pausa non interrompe rinnovi esistenti. Rimborsi e correzioni reali richiedono autorizzazione.

## Prossimi 30 giorni

|Giorni|Beneficio e misura|Dipendenza o rischio|
|---|---|---|
|1–5|Ridurre rischio operativo con 0 avvisi alti/critici e CI verde anche dopo #18|Revisione separata autorizzazioni e PMS, regressioni Resend|
|6–10|Ridurre abbandoni completando 4/4 percorsi email → trial → riapertura → scadenza|Firebase isolato, recapito test, host autorizzati|
|11–17|Confermare 3/3 prezzi e zero doppi addebiti o privilegi indebiti nella matrice test|Stripe sandbox, regole e Portal|
|18–23|Verificare 4/4 percorsi pubblici e misurare conversioni con consenso|Accesso GSC/GA4, proxy e duplicati|
|24–30|Decisione documentata con zero blocchi aperti e prova rollback|Parere fiscale/legale, hosting e approvazione titolare|

Misurare per coorte consenziente i passaggi home → simulazione completata → registrazione verificata → trial → interesse → checkout → primo pagamento confermato. Usare utenti unici dello stadio successivo divisi per quelli dello stadio precedente, distinguere lingua, dominio e provenienza organica o UTM Buffer. Escludere test, email, indirizzi e valori finanziari. Finché le vendite sono sospese fermarsi all’interesse. Nessuna metrica di traffico stimata.
