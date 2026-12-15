# Diario di progetto — ClutchStats

Storico delle decisioni prese insieme a Claude. Serve come base per riprendere il lavoro: cosa è stato scelto e perché.

## 6 ottobre 2026 — nascita

- Richiesta: app di statistiche basket live, stile iStatVball/Easy Stats, per gli ex compagni di squadra; da usare su un Samsung vecchio;
  rilascio come webapp su Cloudflare Workers con l'account klide10@gmail.com; in futuro API di export per l'allenatore e import roster.
- Scelte di design: avversari a livello di squadra con punti e falli per numero di maglia; login con password unica condivisa;
  cronometro opzionale per partita; ruoli italiani; valutazione Lega; minuti giocati dai cambi (minuto chiesto se il cronometro è spento).
- Architettura "offline-first": PWA con IndexedDB, Worker + D1 per sync e API. Spec e piano in `docs/superpowers/`.
- Implementazione in 21 task con TDD. Revisione finale indipendente: corretti cursore di sync, race sui record dirty,
  ripristino cronometro al reload, compatibilità Chrome vecchi, bootstrap squadra, doppio tap, tiri liberi.

## 7 ottobre — primo rilascio e dati

- Deploy su https://bkstats.klide10.workers.dev con profilo Cloudflare separato (`scripts/cf-profile.sh personal`) per non toccare il login aziendale.
- Il telefono è Chrome 65: target abbassato da 70 a 65 (esbuild/CSS, polyfill nel service worker, niente `gap` flex, `aspect-ratio`, `inset`).
- Squadra **Fiore Outlanders** (viola e giallo); calendario 2026-27 (22 partite, 11 avversarie) importato dal calendario Google;
  roster di 18 giocatori letto dal sito del club (4 senza numero inseriti inattivi con numeri 90–93); logo squadra.
- Correzioni d'uso: convocati prima del quintetto; statistiche live solo dei convocati; campo con proporzioni FIBA e arco da tre corretto;
  tiro da 2/3 deciso dalla posizione senza chiedere; colore squadra come colore primario.

## 7–8 ottobre — redesign e funzioni di partita

- Tema chiaro/scuro in Impostazioni, font Barlow Condensed (numeri/titoli) e Montserrat (testi), icone SVG inline ovunque.
- Mappa tiri: cerchio verde canestro, X rossa errore, liberi sulla lunetta.
- Numeri di maglia avversari con inserimento multiplo e salvataggio dal vivo; timeout nella barra; barra di navigazione sopra le tabelle.
- Passaggio della partita tra telefoni: `ownerDevice` sulla partita; chi riceve una gara in corso sceglie "Prendi in carico" o "Riparti da zero";
  "Invia partita (sync)" nel menu e sync automatica a fine periodo.
- Nuovo nome e logo: prima HoopMetrics, poi **ClutchStats** (scelto l'8 ottobre). Tre proposte grafiche su una tela; scelta **Analytics Mono**:
  fondi neutri, navy e arancione del logo solo sui dati, campo stile lavagna tecnica.
- Colore squadra gestito dinamicamente (`deriveTeamPalette`): se contrasta poco con il tema viene scurito/schiarito, testo bianco o navy scelto da solo.

## 9 ottobre — rifiniture e regole

- Testata comune con marchio e pulsante impostazioni; barra in basso a 4 voci; titoli pagina con icona coerenti; pulsanti con icona e testo spaziati.
- Contatore falli a quadratini (verde 1–2, giallo 3, arancione 4, rosso 5).
- Quinto fallo: avviso con "Sostituisci" (pannello cambi con il giocatore già in uscita) o "Annulla il fallo"; nessuna azione accettata
  per un giocatore con 5 falli, che non può rientrare.
- Convocati e quintetto come schede giocatore con spunta; inattivi nascosti dietro un interruttore; pulsanti icona quadrati e "ghost"
  per cestino, X e freccia indietro.

## 12 ottobre — repository

- Codice pubblicato su GitHub privato `klide1010/clutchstats`, storico riscritto con l'identità personale. Cloudflare già personale.
- Creati `CLAUDE.md` e questo diario come base per le sessioni future.
- Si lavora in cloud (Claude Code sul web), senza repo locale sul Mac: commit e push diretti su `main`; deploy con il token Cloudflare
  dell'ambiente (solo account personale). Il repo locale, se usato, va prima aggiornato con `git pull`.
- Convocati/quintetto: con cognomi lunghi le schede sbordavano su telefono. Colonne `minmax(0, 1fr)` e, sotto i 420px, una colonna sola
  per leggere cognome, nome e ruolo per intero.

## 22 ottobre — convocati inattivi in panchina (partita con Vall Alta)

- Bug trovato in partita: un convocato **inattivo** partito in quintetto, una volta uscito per un cambio, spariva dalla panchina e non
  poteva più rientrare, nemmeno dopo averlo riattivato nel roster. La panchina filtrava ancora `active`, che serve solo a proporre i
  convocati di default: ora la panchina è "convocati non in campo". Inoltre `reload()` (dopo ogni sync) rilegge anche il roster, così una
  modifica fatta da un altro telefono si vede a partita aperta.
- Nessun dato da sistemare: il cambio era registrato correttamente, mancava solo il giocatore nell'elenco. Dopo il deploy è ricomparso in
  panchina e la partita è proseguita. Due test nuovi in `app/test/liveGame.test.ts`.

- **Quintetto a inizio periodo**: "Inizia periodo" (menu partita) chiede chi parte, con già selezionati i 5 che hanno chiuso il periodo
  precedente e chi ha 5 falli non selezionabile. Le differenze diventano cambi registrati a periodo chiuso (`setPeriodLineup`), che non
  spostano i minuti: si conta da chi è in campo al `PERIOD_START`. Prima bisognava fare i cambi uno per uno.
- **Referto PDF** dalla pagina statistiche (bottone PDF accanto a CSV e JSON): intestazione, punteggio e parziali, box score con legenda,
  punti/falli avversari per numero, mappa tiri noi/loro. Generato da `app/src/model/pdf.ts` senza librerie (Helvetica WinAnsi, solo
  operatori PDF di base), per restare leggeri e compatibili con Chrome 65.
- Nel PDF anche i **falli antisportivi, tecnici e in attacco**, per giocatore (noi) e numero di maglia (loro), con il periodo
  (`specialFouls`). La colonna FF del box score resta il totale di tutti i falli.

- **Minuti sbagliati con Vall'Alta**: senza cronometro il selettore del cambio chiedeva i minuti *giocati* (0 = inizio periodo), ma a
  bordo campo si leggono quelli del tabellone, che conta alla rovescia. Tutti i cambi della partita sono stati inseriti così: tempi
  ribaltati, 248 minuti totali su 200 possibili (Chiesa 43' su 40). Ora il selettore chiede "Minuti sul tabellone" e sotto dice a quanti
  minuti giocati corrispondono. I dati della partita si correggono specchiando `clock_sec` dei cambi (600 − valore): il totale torna a 200.
  La partita con i 46ers (7 ottobre) ha tempi dei cambi non in ordine in nessuna delle due letture: lasciata com'è.

- **Box score nella pagina statistiche**: niente più spunta "Mostra percentuali", ogni tiro mostra sempre segnati/tentati con la
  percentuale sotto (nessuna percentuale a 0 tentativi). Falli speciali come colonne dopo FF: FA antisportivi, FT tecnici, FO in attacco
  (`app/src/model/fouls.ts`), mostrate solo se nella partita c'è almeno un fallo di quel tipo, con legenda sotto; FF resta il totale.
  Il tecnico senza giocatore (panchina) conta nella riga Squadra. CSV invariato.
- Percentuali anche nel **PDF**: sotto T2/T3/TL la percentuale in piccolo, come nell'app (righe un po' più alte; con 12 convocati il
  referto sta ancora in una pagina).

## 25 ottobre — visualizzazione delle partite

- Dopo percentuali e colonne dei falli speciali il box score su telefono era irregolare: righe alte e basse (percentuale solo con
  tentativi) e la colonna giocatore larga quanto il cognome più lungo. Ora ogni tiro tiene la riga della percentuale (vuota a 0 tentativi)
  e il cognome si tronca con "…" oltre 8,5rem; bordo a destra della colonna fissa.
- "Falli avversari" / "Punti avversari" (due righe di testo) diventano una tabellina **Avversari per numero** (# · PT · FF).
- **Cronologia** divisa per periodo, dal più recente, con il punteggio a fine periodo nell'intestazione e il punteggio progressivo accanto
  a ogni canestro (in arancione la squadra che ha segnato). Righe più basse.
- **Calendario** in tre sezioni: In corso, Prossime (dalla più vicina), Giocate (dalla più recente) con risultato e V/P/N. La palestra
  perde il prefisso "Campo: N -" ovunque (`venueLabel`, `app/src/model/gameView.ts`).

## 25 ottobre — partita live su tablet (anteprima)

- Schermata di registrazione con due layout tablet, solo CSS su `.game` (il telefono resta identico):
  **verticale** (≥700px di larghezza): campo in alto, sotto i 5 in campo in colonna (numero grande, cognome intero, falli) a sinistra e
  azioni su 3 colonne a destra; **orizzontale** (≥900×560): barra con punteggio, cronometro e Undo/Cambi/menu su una riga, poi
  "Ultime azioni" (`LiveFeed`, con punteggio progressivo) | campo | pannello Noi/Loro, giocatori, azioni.
- Manifest `orientation: 'any'` per lasciar ruotare i tablet; sui telefoni (lato corto < 600px) l'app installata si blocca in verticale
  con `screen.orientation.lock` (`app/src/state/orientation.ts`). I telefoni con l'app già installata prendono il nuovo manifest quando
  Chrome aggiorna la WebAPK.
- Prova di Andrea sul browser del Mac (finestra larga ma bassa): pannello destro tagliato in fondo. Ora in orizzontale giocatori e azioni
  si dividono l'altezza (righe tra 40 e 64/72px). Inoltre "Ultime azioni" e la cronologia ordinano per periodo e poi per inserimento:
  un evento aggiunto dopo per un periodo passato (cambi col tempo del tabellone) non finisce più in mezzo al periodo corrente.
- Pubblicata prima come **versione di anteprima** del Worker (`wrangler versions upload --preview-alias tablet`), senza toccare la
  produzione; provata da Andrea, poi unita a `main` e pubblicata in produzione lo stesso giorno.

## 25 ottobre — rifiniture delle statistiche

- Box score: i convocati **non entrati** (zero minuti e nessuna statistica) vanno in fondo, in grigio, con "N.E." al posto dei minuti.
- Punteggio finale con la sigla della squadra al posto di "NOI" e l'etichetta Vittoria/Sconfitta/Pareggio a partita chiusa.
- Tiri: filtri "Tutti i giocatori" (riga intera), "Tutti i periodi", "Tutti i tiri" (prima tre "Tutti" ambigui e uno troncato).
- Cronologia filtrabile per tipo (Tutto, Tiri, Falli, Cambi) e per giocatore (conta anche assist e chi entra/esce dal cambio).
- Esportazioni: in vista "Referto PDF"; CSV e JSON sotto "Dati".
- Stagione: tiri con la percentuale sotto (nei totali, come nel box score) e colonne FA/FT/FO quando ci sono; nelle medie divise per le
  partite giocate. Tabella estratta in `SeasonTable` per i test.

## 29 ottobre — layout tablet che non partiva

- Andrea: "sul tablet non va". In produzione c'era, ma le soglie erano sulla **finestra** (900×560 orizzontale, 700×900 verticale) e su
  molti tablet Android, tolte barra di stato e barra di Chrome, la pagina è più piccola (Galaxy Tab A: ~1000×520 e ~600×880): restava il
  layout del telefono. Ora il tablet si riconosce dallo **schermo** (lato corto ≥ 600px, classe `tablet` sulla radice, stessa soglia del
  blocco in verticale dei telefoni) e le soglie sulla finestra sono basse (≥ 800 in orizzontale, ≥ 560 in verticale); sotto i 620px di
  altezza la barra in alto e i pulsanti si compattano. Il telefono non cambia (niente classe `tablet`).
- Prova in partita (Galaxy Tab 8", orizzontale): giocatori troppo alti, azioni schiacciate. Ora giocatori e azioni si dividono l'altezza
  4:5 (prima 5:4) e sotto i 620px di altezza le righe giocatore stanno tra 30 e 46px, con numero e cognome un po' più piccoli.

## 29 ottobre — Colleoni a 0 minuti (partita del 29/10)

- Statistiche di Andrea Colleoni (#23) registrate, ma minuti 0. I primi tre cambi del Q1 (Colleoni per Magro, Storto per Chiesa, Gorla
  per Lazzaroni, subito dopo l'inizio) erano stati inseriti a **1'** sul tabellone invece di 10': Colleoni risultava uscito (a 5') prima
  di entrare. Con 1' i minuti di squadra sommano 211 su 200; con 10' esattamente 200.
- Selettore del minuto del cambio: propone il tempo dell'ultimo cambio del periodo (10' al primo) invece di metà periodo, e avvisa in rosso
  se si sceglie un tempo più alto del cambio precedente.
- Richieste di Andrea dopo la partita:
  - **Inizio periodo**: la scelta dei 5 parte vuota (prima erano già selezionati quelli che avevano chiuso), con il pulsante
    "Rimetti i 5 di prima" e il contatore N/5.
  - **Correzione del quintetto**: finché nel periodo aperto non c'è nessuna azione (solo cambi, `lineupPhase`), un cambio non chiede il
    minuto e vale dall'inizio periodo (tabellone pieno): chi entra prende tutto il periodo, chi esce zero. È il caso dei tre cambi di
    Colleoni, Storto e Gorla.
- Correzione dei dati della partita del 29/10: confermata da Andrea, fatta su D1 (tre cambi `clock_sec` 60 → 600, `updated_at` e
  `server_updated_at` aggiornati perché i dispositivi la ricevano alla sync). Colleoni 5:00, minuti di squadra 200.

## 13 novembre — tablet Duoduogo in orizzontale

- Sul tablet Duoduogo (10", 1280×800 a densità 1,5 → schermo 853×533) in orizzontale restava il layout del telefono: il tablet si
  riconosceva solo con lato corto ≥ 600px, e da app installata scattava pure il blocco in verticale dei telefoni. Ora è tablet se il lato
  corto è ≥ 500px oppure se lo schermo è "largo" (rapporto ≤ 1,7, cioè 16:10 o 4:3) con almeno 360px; i telefoni sono 16:9 o più lunghi
  (360×640, 412×915 restano telefoni).
- Orizzontale sotto i 1000px di larghezza: niente colonna "Ultime azioni", campo | pannello. Sotto i 500px di altezza (browser sul
  Duoduogo, ~853×450) tutto più compatto. In verticale sotto i 560px di larghezza resta il layout del telefono.

## 13 novembre — soprannomi

- **Soprannome** per giocatore (`Player.nickname`, colonna `players.nickname`, migrazione 0006), modificabile dal Roster e mostrato
  in lista tra «». Prima della partita, in Convocati e Quintetto iniziale, la scelta **"In partita mostra: Cognomi / Soprannomi"**:
  vale per il dispositivo (meta `nameMode`). Con i soprannomi la partita live (barra giocatori, cambi, tiri e liberi, quintetto,
  "Ultime azioni" e cronologia) usa il soprannome, e il cognome per chi non ce l'ha; nel quintetto il cognome resta sotto in piccolo.
  Box score, stagione, PDF e CSV restano con i cognomi.
- Soprannomi impostati su D1 (con `updated_at`/`server_updated_at` aggiornati per la sync): #1 Magro **Inti**, #6 Piccoli **Psycho**,
  #8 Gorla **Viola**, #23 Colleoni Andrea **Colle**, #25 Storto **Rico**, #33 Locatelli **Ivan**, #35 Lazzaroni **Reggi**,
  #69 Colleoni Massimo **Max**, #88 Catalano **Fede**. I cognomi restano: il soprannome è un campo in più.
- Il salvataggio dal Roster ora parte dal giocatore esistente: non perde più i campi non presenti nel modulo (es. foto).

## 13 novembre — partita con Potascè registrata su Vertova

- La partita di stasera con Potascè' Basket (13/11, Cologne) era stata registrata aprendo per sbaglio quella con Fervens Vertova del 5/11,
  mai giocata. Spostati su D1 i 323 eventi sulla partita Potascè, copiati stato (chiusa), periodo, quintetto, convocati e dispositivo;
  la partita con Vertova del 5/11 torna "programmata" e vuota. `updated_at`/`server_updated_at` aggiornati per la sync. Risultato 57–62.
  Copia di sicurezza fatta prima della modifica (partite ed eventi originali).

## 14 novembre — falli secondo le regole FIBA 2026

- Dal 1° ottobre 2026 valgono le nuove regole FIBA (recepite da FIP; il CSI le adotta con eventuali adattamenti dei comitati):
  l'**antisportivo non esiste più**, sostituito da **disruptive (DI)** e **flagrante (FL)**; i tecnici sono di **categoria 1** (contano
  per l'espulsione) o **2** (no). Fonti: documenti FIBA/FIP/CSI 2026 trovati in ricerca (i PDF non erano raggiungibili dalla sessione).
- Tenendo premuto "Fallo": Personale, In attacco, Disruptive, Flagrante, Tecnico cat. 1, Tecnico cat. 2, Da espulsione, con sigla e
  conseguenze; poi si sceglie il giocatore come col tocco breve. In fondo **Tecnico allenatore (C)** e **Tecnico panchina (B)**: si
  registrano subito, senza giocatore, anche per gli avversari (`app/src/ui/FoulChooser.tsx`).
- Regole applicate (`shared/src/fouls.ts`): tutti i falli da giocatore contano per i 5 falli e per i falli di squadra; **espulsione**
  con 2 tra tecnici cat. 1 e flagranti o con un fallo da espulsione (popup "Espulso", non può rientrare); l'antisportivo delle partite
  vecchie conta come flagrante. **Allenatore espulso** con 2 C o 3 tra B e C (avviso). C e B non sono falli di squadra né FF.
- Falli di squadra: **bonus dal 4°** (prima il rosso scattava al 5°); nei **supplementari** si sommano a quelli del 4° quarto.
- Box score e stagione: colonne FO, DI, FL, FA (solo partite vecchie), FT (tecnici), FE (espulsione), TA (tecnici allenatore e
  panchina, solo nelle righe di squadra e fuori da FF). Referto PDF con i nuovi tipi.
- Non fatto: avvisi per i giocatori avversari espulsi o a 5 falli; numero di tiri liberi automatico (si registrano a mano come prima).
  Le penalità per i tecnici all'allenatore possono variare tra comitati CSI: nell'app non sono indicate.

## 14 novembre — calendario a tab, amichevoli, solo risultato

- **Calendario a tab**: "Da giocare (n)" (in corso + prossime) e "Giocate (n)" al posto dell'elenco unico da scorrere. La tab resta
  quella scelta tornando dalle statistiche, finché l'app è aperta.
- **Matita** su ogni partita non in corso: per quelle da giocare (o già "solo risultato") si scrivono i punteggi Noi/Loro e la partita
  diventa chiusa **senza statistiche** (`Game.scoreUs/scoreThem`); svuotando i punteggi torna da giocare. Si può eliminare (cestino) anche
  una partita "solo risultato". Per le partite registrate la matita cambia solo "Amichevole".
- **Amichevole** (`Game.friendly`): si segna nella nuova partita o con la matita; etichetta "Amichevole" in calendario e in Home.
- **Stagioni**: derivate dalla data, da agosto a luglio ("2026/27"). La pagina Stagione ha la scelta della stagione (se ce n'è più di una)
  e le tab **Campionato / Amichevoli**: le amichevoli non entrano nel campionato ma hanno il loro riepilogo. Le partite "solo risultato"
  contano in record e punti fatti/subiti, non nelle statistiche dei giocatori né nelle medie della tabella.
- Home: riquadri (punti, da 3, rimbalzi) sulla stagione in corso, solo campionato; "V/P nelle ultime" senza le amichevoli.
- Migrazione **0007** (`games.friendly`, `score_us`, `score_them`); API allenatore: `score` è quello scritto a mano se c'è.

## 9 dicembre — numeri di maglia avversari e swipe sul campo

- **Tastierino numerico** per il numero avversario ("+ N."): solo cifre, al massimo 2, con cancella e OK (prima era una finestra di testo
  del browser). Il pulsante "+ N." sta subito dopo "Squadra", sempre a portata.
- **Numeri che sparivano**: il numero scritto nel popup del tiro o dei tiri liberi non veniva salvato sull'avversario, quindi alla
  azione dopo non c'era più. Ora ogni evento avversario con un numero nuovo lo aggiunge all'avversario, e l'elenco mostrato in partita
  è l'unione dei numeri dell'avversario e di quelli già usati negli eventi della partita (`LiveGame.jerseyNumbers`): restano visibili
  anche se un altro dispositivo sovrascrive l'avversario con la sync.
- **Elenco numeri**: sul telefono due righe che scorrono in orizzontale, "Squadra" e "+ N." fermi a sinistra; sul tablet griglia a più
  righe con tutti i numeri visibili (prima l'ultima riga era tagliata).
- **Swipe sul campo**: trascinando in orizzontale sul campo (almeno 50px, più orizzontale che verticale) si passa da Noi a Loro e
  viceversa, in qualunque verso; lo swipe non registra un tiro.

## 10 dicembre — undo che dice cosa annulla, tiri liberi come le altre azioni

- **Undo**: messaggio arancione (colore diverso dal verde delle conferme) con "↶ Annullato: …" e l'azione annullata, per 2 secondi.
  Conferme e undo non bloccano più i tocchi sui pulsanti sotto.
- **Tiro libero** come le altre azioni: con il giocatore già selezionato si apre subito il popup; senza, il tasto si accende e chiede
  "Scegli il giocatore", poi si apre. Per gli avversari vale il numero selezionato (o la squadra). Nel popup non c'è più l'elenco dei
  giocatori: solo chi tira, 1/2/3, Segnato/Sbagliato e **"Annulla ultimo"**, che toglie l'ultimo libero registrato dal popup (l'Undo
  in alto è coperto dallo sfondo del popup).

## 14 dicembre — Redo, barra della sfida su tablet, parquet

- **Redo** accanto a Undo: ripristina in ordine inverso le azioni annullate con Undo (stesso evento, non cancellato e con `updatedAt`
  nuovo, quindi la sync lo propaga). La pila è solo in memoria e si svuota appena si registra un'azione nuova (o con "Riparti da zero").
  Messaggio verde "Ripristinato: …".
- **Tablet orizzontale**: la barra della sfida (punteggio, quarto, cronometro) è larga quanto il campo invece che tutto lo schermo;
  Undo/Redo/Cambi/menu stanno in cima al pannello di destra, sopra Noi/Loro, più grandi (icona sopra la scritta). Sul telefono e sul
  tablet verticale restano sotto il punteggio (più alti sul tablet). I pulsanti ora sono fuori dall'`header` per poterli mettere nella griglia.
- **Grafica del campo** (Impostazioni → Aspetto, salvata sul dispositivo): Semplice (come prima), Parquet (legno con area dei 3 secondi nel
  colore squadra), Colore squadra (parquet tinto col colore squadra, linee bianche o blu notte secondo il contrasto). Con il parquet il logo
  della squadra (o `public/logo-team.png` se la squadra non ne ha uno) sta nel cerchio del tiro libero, tondo e al 24% di opacità,
  sotto linee e tiri; si può togliere. I tiri sul parquet hanno un contorno bianco per restare leggibili. Vale anche per la mappa tiri
  nelle statistiche.
- **Timeout accanto ai punteggi**: pulsante con l'icona e il numero di timeout già chiamati, accanto al punteggio di ciascuna squadra;
  tolti dalle azioni e dal menu partita. Sono eventi come gli altri (Undo/Redo valgono). Col cronometro prendono il tempo in automatico;
  senza cronometro, a periodo aperto, chiedono i minuti sul tabellone (proposto l'ultimo tempo noto del periodo); tra i periodi niente
  minuto. Il messaggio di conferma indica il minuto ("Timeout loro · 4:00").
- "Blocco" nelle statistiche (colonna BL) è il blocco portato (screen/pick) da un nostro giocatore: si conta e basta, non entra nella valutazione.

## 14 dicembre (sera) — riapri/modifica dal calendario, soprannomi e aggiornamento dal menu

- **Calendario, partite giocate**: Riapri (▶), Modifica (matita) e cestino come prima (solo partite da giocare o col solo risultato).
  - Riapri: con statistiche la partita torna in corso e si apre; col solo risultato il risultato viene tolto e torna da giocare.
  - Modifica cambia solo il punteggio (l'amichevole si sceglie solo sulle partite da giocare). Regole decise con Andrea: partita mai
    iniziata (nessuna azione, inizio/fine periodo esclusi) → scrive il risultato; in corso con azioni → chiede se cancellare tutto e
    tenere solo il risultato; finita con statistiche → chiede conferma di perdere tutte le statistiche. Le azioni sono cancellate
    (soft delete, si propaga con la sync) e la partita diventa "solo risultato". La matita ora c'è anche sulle partite in corso.
- **Menu partita**: Cognomi/Soprannomi (prima solo prima della partita) e versione dell'app con "Forza aggiornamento app".
- **Versione app** = data e ora della build (Roma), anche in `/version.json` (non in precache, letto senza cache). Menu e Impostazioni
  mostrano versione installata e ultima pubblicata; "Forza aggiornamento" toglie service worker e cache e ricarica dalla rete.
  I dati in IndexedDB (anche quelli da sincronizzare) restano.

## 14 dicembre — chi rilascia

- I rilasci li fa Claude dalla sessione cloud con il token Cloudflare personale dell'ambiente, dopo aver verificato con `wrangler whoami`
  che l'account sia klide10@gmail.com. Sul Mac il progetto ora usa il profilo `personal` (`scripts/cf-profile.sh personal`); il
  wrangler globale era stato collegato per sbaglio all'account personale durante un deploy dal Mac col profilo `work`.

## 15 dicembre — risultati allineati

- **Home, ultime partite** e **calendario**: risultato con la lettera (V verde, P rossa, N grigia) in una colonna fissa a destra,
  così punteggi e lettere sono incolonnati (`ui/GameScore.tsx`). Nel calendario ogni partita è una griglia: pallino | partita | risultato,
  e sotto, allineate a destra, le azioni con icona e scritta (Riapri, Modifica, Elimina) al posto delle sole icone.

## 15 dicembre — versione 1.0.0

- Numero di versione vero (`app/package.json`, ora **1.0.0**) oltre alla build (data e ora). In Impostazioni c'è il riquadro **App**
  con "ClutchStats 1.0.0", versione e build, ultima pubblicata e "Forza aggiornamento app"; lo stesso testo nel menu partita.
  `/version.json` contiene versione e build. Si alza a ogni rilascio (patch correzioni, minor novità). Chiusi qui gli sviluppi del giro.

## Cose aperte

- Roster: numeri di maglia di Gabriele Giuliano, Ripamonti, Silvi e Storto (ora 90–93, inattivi).
- Import roster dall'API esterna dell'allenatore quando sarà disponibile (route `POST /api/v1/roster/import` già pronta).
- Minori rimandati dalla revisione: undo senza toast, partita chiusa che accetta ancora undo, minuto di default dei cambi nei supplementari
  con periodi non multipli di 5, avviso dati non sincronizzati prima di "Cancella dati locali", CORS per un'app allenatore su altro dominio.
