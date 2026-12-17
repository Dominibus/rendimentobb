# Primo pagamento di prova e revoca · RendimentoBB

Base [PR #20](https://github.com/Dominibus/rendimentobb/pull/20) a d3d0c068, [rapporto](../docs/releases/COMMERCIAL-READINESS-19.md). Usare solo il pacchetto prodotto da build.mjs, in un **secondo progetto Vercel** senza integrazione Git e con Firebase dedicato. La Preview Ready della PR e l'URL Stripe che risponde 410 sono esclusi. Non usare il dominio commerciale. Nessuna migrazione di utenti, documenti o segreti.

## Confine verificato nel codice

- Nel sito js/firebase-config.js contiene apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId e measurementId. La configurazione è statica su rendimento-bb. js/firebase-init.js inizializza Firebase Web 12.1.0, Auth e Firestore, gestisce sessione, verifica email e profilo. js/auth-page.js usa anche password e reset. js/account-action.js crea una seconda app e rimanda alcune azioni a un URL Firebase di produzione esplicito. Nei moduli del portale risultano importati App, Auth e Firestore. Bucket, sender e measurementId non implicano uso degli SDK Storage, Messaging o Analytics. Il pacchetto non carica il frontend commerciale, GA4 o i relativi link di azione.
- Firebase Admin usa FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL e FIREBASE_PRIVATE_KEY. Gli entrypoint sono api/create-checkout-session.js, stripe-webhook.js, guest-report.js, work-email.js, send-lead.js, send-followup.js, delete-lead.js e cron-funnel.js. Le operazioni privilegiate del server possono superare le regole client. Una chiave Stripe test separata non impedisce letture, creazione di profili, scritture, invio di email o modifiche ai dati condivisi. Le regole del sito ignorano i campi sandbox per le scritture pagate, e js/account-plan.js riconosce solo alcuni host di prova. Non alterare quelle regole.
- Qui vengono generati soltanto stage-login, create-checkout-session e stripe-webhook. Checkout è copiato dalla PR. Il generatore rimuove la consegna Resend dal webhook e filtra gli eventi dopo verifica di firma e modalità. Accetta la sessione registrata nel lock di questo staging e poi il cliente e la subscription associati. Il contratto può restare receiptPending con zero tentativi. Nessuna coda di invio viene eseguita. Il pacchetto conserva il lockfile npm della PR, incluso Resend come dipendenza inattiva.
- Le regole dedicate consentono esclusivamente lettura del proprio profilo sintetico e scritture di timestamp nelle due sonde autorizzate. Nessun ruolo admin client. Testano la concessione e revoca lato server e regole, non il salvataggio di analisi reali o la generazione del PDF. Gli account hanno email sintetica già verificata. Non si collaudano consegna email, registrazione pubblica o reset.

## 1 · Firebase, una volta

1. Creare un progetto vuoto con ID che inizi per `rb-stg-` (massimo 30 caratteri), senza Analytics o upgrade a pagamento. Creare il database Firestore **(default)** in modalità nativa, inizialmente bloccato, scegliendo la regione prima della creazione. Aprire Authentication e inizializzare il servizio. Il login usa custom token Admin, non serve abilitare password, anonimo o provider esterni. Non importare utenti. Registrare un'app Web del nuovo progetto e annotare projectId, appId e apiKey Web. Non usare la chiave privata in questa fase.
2. Scegliere un alias Vercel libero `rb-stg-<nome>.vercel.app`. Aggiungere solo l'host scelto ai domini autorizzati di Auth se richiesto. Limitare la chiave Web al referrer HTTPS dell'alias e alle API necessarie per Auth, Token Service e Firestore. Non riusare chiavi del sito.
3. In IAM del nuovo progetto creare il service account con ID **rb-billing**. Dare solo sul nuovo progetto i ruoli Datastore User e un ruolo personalizzato per firebaseauth.users.get e firebaseauth.users.create. Se manca un permesso controllare l'errore IAM prima di ampliare il ruolo. La firma dei custom token avviene localmente con la chiave del service account. Nessun ruolo sul progetto principale. Generare una chiave JSON solo per questo account, conservarla in un gestore sicuro fuori dal repository. Non caricare il JSON nell'app.
4. Dalla radice del branch, impostare le quattro variabili shell usate sotto con i soli identificativi pubblici del nuovo progetto. Verificare che il progetto scelto in console coincida. In alternativa alla CLI per le regole si può pubblicare il contenuto di staging/firestore.rules dal pannello Rules del **nuovo database**. Non usare il firebase.json della radice.

```sh
node staging/build.mjs "$STAGE_PROJECT" "$STAGE_HOST" "$STAGE_APP_ID" "$STAGE_WEB_KEY" ../rb-stage-upload
```

Il generatore richiede una cartella nuova e rifiuta il progetto o la chiave Web del sito. Controllare il projectId nel file generato public/config.js. Solo dopo tale controllo, se si sceglie la CLI Firebase, usare un'identità autorizzata esclusivamente per staging.

```sh
firebase deploy --only firestore:rules --config staging/firebase.json --project "$STAGE_PROJECT"
```

## 2 · Stripe sandbox

Selezionare la stessa sandbox in cui sono stati verificati questi ID. Lasciare intatti gli oggetti live. Non clonare prodotti o modificare prezzi.

|Piano|Price test da lib/stripe-plan-config.js|Importo EUR|Cadenza|
|---|---|---:|---|
|Investor|price_1UKvZKCSiGxuH6mMqyRJdpNI|19|mese|
|Pro|price_1UKvgACSiGxuH6mMfGsJTnZd|29|mese|
|Pro Annuale|price_1UKvgXCSiGxuH6mMGWWO0uvf|199|anno|

Verificare prodotto e prezzo attivi, unità singola, intervallo 1, uso licensed. Configurare il Customer Portal **test** con disdetta a fine periodo. Evitare sconti, prova Stripe, cambi piano e notifiche a indirizzi reali. Creare una nuova destinazione webhook per gli eventi dell'account, payload completo snapshot, URL HTTPS dell'alias stabile seguito da **/api/stripe-webhook**. Non usare l'URL univoco di un build, la vecchia destinazione 410 o il secret della CLI. Se l'alias non è ancora assegnato, completare prima la creazione del progetto Vercel. Il primo deploy può avvenire senza secret, con API chiuse a 503. Dopo averlo aggiunto rifare deploy e alias.

Selezionare solo `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`. Annotare in modo sicuro il signing secret di **questa** destinazione. Gli eventi di fattura precedenti al binding possono risultare ignorati. L'attivazione iniziale dipende da Checkout completato e pagato.

## 3 · Vercel, solo progetto dedicato

Creare un nuovo progetto vuoto, framework Other, Node 24, senza repository collegato, variabili di team ereditate, cron, integrazioni o funzioni aggiuntive. Collegare la CLI **dalla cartella generata** con `vercel link` scegliendo il nuovo progetto. Se si crea il progetto tramite link selezionare la creazione di un nuovo progetto. Non importare impostazioni del portale. Non usare il nome dell'alias come dominio Production automatico del progetto. Lasciare visibili le variabili di sistema Vercel.

|Variabile|Ambiente del progetto dedicato|Tipo e provenienza|
|---|---|---|
|FIREBASE_PROJECT_ID|Preview|ID pubblico identico a STAGE_PROJECT|
|FIREBASE_CLIENT_EMAIL|Preview|client_email del nuovo account rb-billing nel progetto staging|
|FIREBASE_PRIVATE_KEY|Preview, Sensitive|solo private_key PEM del nuovo account, senza virgolette JSON, con newline reali o escape letterali|
|STRIPE_SECRET_KEY|Preview, Sensitive|chiave privata test della sandbox dei tre prezzi, prefisso sk_test_|
|STRIPE_WEBHOOK_SECRET|Preview, Sensitive|signing secret whsec_ della nuova destinazione|
|BASE_URL|Preview|https:// seguito da STAGE_HOST senza slash finale, percorso o query|
|RB_STAGE_ACCESS|Preview, Sensitive|segreto casuale nuovo, almeno 32 byte generati con password manager, formato esadecimale a 64 caratteri|
|VERCEL_ENV|sistema|deve risultare preview, non impostarla manualmente|

I valori STAGE_* passati al generatore sono pubblici e locali. Non servono variabili Vercel aggiuntive. Lasciare vuoti Production e Development del progetto dedicato. **Non definire** ADMIN_KEY, RESEND_API_KEY, CRON_SECRET, ADMIN_OPS_ALERTS_ENABLED, RB_INVESTOR_TRIAL_PAUSED, GOOGLE_APPLICATION_CREDENTIALS, GOOGLE_CLOUD_PROJECT, GCLOUD_PROJECT, FIREBASE_CONFIG o gli host emulatori. La presenza di queste variabili blocca le API anche se hanno valore vuoto. ADMIN_KEY è segnalata nella configurazione Vercel, non risulta consumata dal codice applicativo della PR #20.

**Progetto originale.** Non cambiare credenziali o impostazioni per questa prova. Il rischio delle Preview esistenti rimane finché si condividono configurazione Web, Firebase Admin e Resend. In un intervento separato autorizzato restringere FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY e RESEND_API_KEY da All Environments a Production, rimuovere ADMIN_KEY dall'ambito Preview dopo verifica dei consumatori, tenere CRON_SECRET e alert solo in Production. Non aggiungere segreti di staging al progetto principale. La separazione di Stripe già esistente non protegge Firebase. Le vecchie Preview già costruite richiederanno una verifica specifica degli accessi e delle variabili incorporate.

Dalla cartella generata, dopo il link e la configurazione, verificare il nome del progetto, quindi creare soltanto un deployment Preview.

```sh
cd ../rb-stage-upload
vercel deploy
vercel alias set "$PREVIEW_URL" "$STAGE_HOST"
```

Usare come PREVIEW_URL l'URL appena restituito. Ripetere alias set dopo ogni aggiornamento prima di rimuovere la vecchia Preview. Se Vercel Authentication intercetta Stripe, rendere accessibile solo il percorso webhook mediante eccezione se disponibile. In alternativa rendere pubblica la Preview esclusivamente nel progetto dedicato e soltanto se approvato dal titolare. L'app mantiene segreto di accesso, token Firebase e firma webhook. Nessuna chiave in query string. Nessuna modifica alla protezione del sito principale. Se non è possibile assegnare l'alias o consentire il POST senza costi, fermarsi prima del pagamento.

## 4 · Verifica operativa fino alla revoca

1. Aprire l'alias in una finestra privata. Un GET al webhook deve dare 405. Un POST senza firma deve dare 400. La destinazione non deve rispondere con login HTML, redirect, 410 o 503. Verificare che /api/cron-funnel, /api/send-lead e /api/delete-lead non esistano. 503 ISOLATION indica host, progetto, variabili o ambiente sbagliati. Non disattivare il controllo.
2. Scegliere **rb-stage-pro**, immettere RB_STAGE_ACCESS nel modulo HTTPS. Auth e profilo vengono creati automaticamente al primo login. Le identità sono fisse, con email sintetica su example.com. Verificare piano Free e pulsante «Verifica scritture» con entrambi i permessi negati. Se il profilo è già pagato, riconciliare il test precedente prima di proseguire.
3. Accettare le condizioni simulate e premere Pro 29 €/mese. Controllare che Checkout mostri modalità di prova, piano, importo e cadenza. Se manca un indicatore fermarsi. Usare esclusivamente il metodo Visa di prova nella [documentazione ufficiale Stripe](https://docs.stripe.com/testing#cards), una scadenza futura e dati sintetici. Nessun dato di clienti.
4. Al ritorno attendere l'aggiornamento Firestore. Nel pannello Stripe test controllare pagamento riuscito e consegna checkout.session.completed con HTTP 200 senza ignored. In users/rb-stage-pro verificare sandboxStripeLiveMode false, sandboxPlan pro, sandboxSubscriptionStatus active, sandboxSubscriptionId, sandboxStripeCustomerId e sandboxLastStripeEventId coerenti. Il campo plan rimane free. Verificare il contratto con liveMode false, paid, 2900 eur in centesimi. Entrambe le scritture devono riuscire. Un redirect o un 200 isolato non bastano. Ripetere la consegna dello stesso evento e verificare una sola subscription e un solo contratto.
5. Aprire il Portale Stripe test. Disdire a fine periodo, verificare customer.subscription.updated e sandboxCancelAtPeriodEnd true con accesso ancora valido. Per provare subito la revoca, nel Dashboard della stessa sandbox annullare **solo la subscription sintetica appena identificata**, immediatamente, senza rimborso o prorata. In alternativa aspettare la fine del periodo. Verificare customer.subscription.deleted, stato canceled, sandboxPlan free e due scritture negate anche dopo logout e nuovo accesso. L'ID cancellato rimane per respingere eventi tardivi.
6. Ripetere per rb-stage-investor (1900 centesimi, solo Investor) e rb-stage-annual (19900, entrambi). Usare rb-stage-trial separatamente per il trial di 30 giorni. Gli altri account non possono attivarlo. Una prova valida può mantenere Investor dopo la revoca di un acquisto. L'indicatore di disdetta e la revoca effettiva sono verifiche diverse.
7. Conservare solo esito, data, piano e ID test necessari. Se la consegna è ignorata verificare ambiente, lock _stripe_checkouts, UID, sessione e associazione cliente. Se fallisce correggere configurazione e rinviare la stessa consegna. Non acquistare nuovamente né cambiare manualmente i permessi. Per interrompere il collaudo restringere l'accesso al progetto dedicato, disabilitare solo la nuova destinazione test e revocare sessioni e credenziali create per staging. Nessun intervento sulle chiavi originali.

## Verifiche ripetibili

Con Node 24 e dipendenze installate nelle due directory, eseguire dalla radice con Java disponibile per Firestore.

```sh
node --test tests/staging-isolation.test.js tests/stripe-*.test.js tests/rc85-subscription.test.js
cd security-tests
./node_modules/.bin/firebase emulators:exec --only firestore,auth --project demo-rendimentobb-security --config ../staging/firebase.json "node --test staging-billing.mjs"
```

74 test mirati superati. Test integrato superato con quattro sottocasi. Firebase Auth e Firestore usano emulatori locali e SDK client/Admin. La prova passa dal login e dai due handler del pacchetto, con firma SDK, sessione estranea, payload alterato, duplicati, recupero insoluti, disdetta, revoca e scadenza trial. Le risposte remote Stripe e Portal sono simulate. Il controllo ambiente è verificato a parte perché rifiuta gli host degli emulatori. Restano da verificare sul servizio ospitato IAM, alias, routing Vercel, Checkout, Portal, consegna HTTP del webhook e app nel browser con la nuova configurazione. Il vecchio endpoint 410 non è stato modificato.
