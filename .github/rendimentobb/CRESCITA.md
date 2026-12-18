# Cruscotto commerciale e calendario · 18 dicembre 2026

[Aggiornamento 2027 · candidato, prove, limiti Pro e dati per canale](VALIDAZIONE-2027.md)

[Report privato OpenSEO](https://app.openseo.so/p/acb38ed2-6d12-4ef0-ac61-3a460a89ae9c/reports/49a0f30f-4a3a-4162-a4d7-3e7bd638a517) · [30 bozze](calendario.csv)

## Settimana operativa

Baseline GA4 rendimento-bb, 17 novembre – 14 dicembre 2026 inclusi, fuso della proprietà Etc/GMT-2. Dati aggregati via OpenSEO, da aggiornare il lunedì per settimana chiusa e ultimi 28 giorni. Annotare finestra, dominio, fuso, stato consenso e cambi versione. Nessuna deduzione sui ricavi dal solo GA4.

|Indicatore|Baseline|Misura da aggiornare|
|---|---:|---|
|Sessioni|17|11 dirette, 4 social organiche, 2 ricerca organica|
|Sessioni con coinvolgimento|7|4 dirette, 1 social, 2 ricerca|
|Eventi chiave rilevati|0|Verificare definizioni e ricezione, transazioni GA4 0|
|Trasferimenti dal mutuo|N/D|Sessioni con mortgage_transfer dopo scrittura locale, verificare arrivo a /tool/|
|Simulazioni|N/D|Sessioni con simulation_rendered, incluse eventuali ripetizioni nella stessa sessione una volta sola|
|Accessi richiesti|N/D|Sessioni con login_entry_click o trial_entry_click dopo risultato, distinguere interesse plan_interest_submitted|
|Registrazioni|N/D|Nuovi account con profilo creato, conteggio server deduplicato, separare verifica email|
|Trial|N/D|Prime attivazioni confermate, denominatore nuovi idonei verificati, escludere sandbox|
|Conversioni|N/D|Prime fatture saldate entro 37 giorni dall’avvio / trial con 37 giorni osservabili, escludere acquisti diretti|
|Paganti e MRR|N/D|Clienti live distinti attivi a fine periodo, somma ricorrente contrattuale netta di sconti e IVA, annuali / 12. Insoluti separati|
|Disdette|N/D|Richieste e cessazioni effettive separate, churn = cessati tra attivi iniziali / attivi iniziali|

Con denominatore zero usare N/D. In GA4 usare esplorazione per sessione e campagna, con ordine degli eventi. Un risultato visualizzato può derivare da un ricalcolo. Nessun identificativo, dato finanziario o evento su login/dashboard. Per registrazione → trial → pagamento servono aggregati server Firebase e Stripe riconciliati in ambiente autorizzato. Escludere staff e demo. Vietato ricostruire identità con timestamp o dividere conteggi di popolazioni diverse per stimare abbandoni. Oggi non è possibile attribuire una vendita a un post. Prima di marcare eventi chiave controllare con DebugView consenso negato, concesso e revocato, nuovi caricamenti e ritorno indietro.

## Acquisizione

GSC https://www.rendimentobb.it/ dal 18 novembre al 15 dicembre 2026. 28 righe pagina e 17 query visibili. Su /mutui/ 676 impressioni, 0 clic, posizione media 4,5. Filtro esatto pagina, “mutuo online locale commerciale” 648 impressioni, 0 clic e posizione 3,1. “b&b mortgage” 9 impressioni, posizione 62,2. Il 95,9% delle impressioni della pagina è associato a una sola query commerciale. La pagina confronta preventivi inseriti dall’utente. Non offre credito. Provare il collegamento al modello commerciale #24 e monitorare separatamente i due intenti. Non stimare il potenziale B&B dalle 676 impressioni.

|Ordine|Pubblico e ricerca|Pagina e prova|
|---|---|---|
|1|Investitore, “roi bb”, “calcolo rendimento immobile”|/roi-bnb/ 27 impressioni e zero clic. Esempio con prezzo, costi e netto, ingresso a /tool/ e invito a conservare lo scenario dopo il risultato|
|2|Gestore, “demo pms”|/demo/hospitality-pms/ 53 impressioni e un clic. Mostrare una prenotazione sintetica e chiarire il passaggio a Investor|
|3|Compratore locale|/immobili-commerciali/ con canone e mesi sfitti. Validare query e clic prima di ampliare il contenuto|
|4|Prima visita|Home 28 impressioni e un clic. Verificare che “simula” e “gestisci” conducano ciascuno a un solo compito|

Le query sono segnali di sito salvo il filtro mutui. Nessun volume esterno acquistato. Nessuna evidenza separata per .com. Ispezionare in GSC URL canonico scelto, scansione, sitemap ed esclusioni per ogni dominio verificato. Non equiparare le 28 righe alle pagine indicizzate.

## Buffer

Account Rendimento BB, unica organizzazione restituita “My organization”, Europe/Rome. Tre canali collegati, LinkedIn RendimentoBB e Instagram/TikTok rendimentobb.it. Limite restituito 10 programmati. Alla lettura zero scheduled/sending/error/draft/needs_approval, campione di 100 sent anche via network. Nessuna inferenza sulle performance.

Usare il CSV come archivio di alternative per l’automazione domenicale esistente. Giorni relativi dalla prima finestra autorizzata. La cadenza esistente di tre contenuti settimanali prevale sul calendario giornaliero finché il titolare non la cambia. Selezionare una terna per settimana, un contenuto per rete, confrontare storico, coda e URL prima di ogni inserimento. Nessun caricamento in questa sessione. Anche con cadenza giornaliera approvata caricare al massimo sette giorni per volta e rispettare in modo conservativo dieci elementi totali inclusa coda altrui. Fermarsi senza spazio.

- LinkedIn usa il testo come apertura e chiude con il link completo. Instagram usa il quesito in copertina, il passaggio numerico al centro e l’invito finale. TikTok usa il testo come parlato, gancio entro tre secondi, sottotitoli e risultato visivo. Preparare visual originali, contrasto e testo alternativo, solo schermate demo. Aggiungere “Esempio ipotetico, risultati variabili” ai casi numerici.
- Dopo #25 verificare URL, source, medium organic_social, campaign rb30 e content d01–d30. Per bio verificare che il link sia disponibile e corrisponda al post, altrimenti sospendere quella CTA. Se più post condividono la bio non attribuire al singolo contenuto. Verificare clic nativi quando disponibili e sessioni per campagna a 48 ore e 7 giorni. I clic possono divergere dalle sessioni con consenso.
- Prima della programmazione controllare ogni cifra, permessi, link, diritti media, lingua, vendite sospese e condizioni attuali. Dopo la scadenza verificare status e permalink. Per error controllare prima il canale nativo, poi autorizzazione, formato e duplicati. Un solo nuovo tentativo dopo verifica umana. Annotare giorno, canale, stato, esito e motivazione.
- Moderazione giornaliera proposta al referente. FAQ con link verificato in bozza. Per richieste commerciali, prezzi, rimborsi, reclami, fiscalità e dati personali attendere approvazione umana. Mai chiedere documenti nei commenti. Per incidenti avvisare il responsabile in privato con minima evidenza, senza risposte automatiche o messaggi massivi.
