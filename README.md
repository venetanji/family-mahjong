# Mahjong Lion

[Gioca nel browser](https://venetanji.github.io/family-mahjong/)

Un solitario illustrato a coppie, senza cronometro. Trova due tessere identiche. Una tessera è libera se non ha nulla sopra e ha almeno un lato libero a destra o a sinistra. Il secondo tocco cambia la selezione se le immagini sono diverse.

- **Piccolo** ha 24 tessere su due piani.
- **Laguna** ha 72 tessere, tre livelli e due disposizioni.
- **Terrazza** ha 96 tessere su quattro livelli.
- **Mosaico** ha 144 tessere, quattro per ognuno dei 36 disegni.

Usa **Aiuto** per vedere una coppia possibile. Con **Annulla** recuperi l'ultima coppia o annulli un rimescolamento. **Mescola** ridistribuisce i pezzi rimasti, compattandoli se sono impilati senza vie di uscita.

## Android e gioco offline

Apri il link con Chrome e scegli *Aggiungi alla schermata Home* o *Installa app*. La prima apertura richiede la rete. Il solitario conserva sul dispositivo il mazzo scelto e le mosse. L'interfaccia è in italiano.

La versione pubblica include Prato in fiore, Orto e frutta e All’aperto. In **Mazzi** puoi scegliere una sola serie da 12 disegni oppure combinarle tutte e tre. Quando passi da 12 a 36 disegni o viceversa, le tessere rimaste si rimescolano. Se hai ricevuto un file di tessere personalizzate, scegli **Mazzi → Importa un mazzo privato**. Il browser legge il file in locale, senza caricarlo su un server. Puoi rimuoverlo con **Ripristina i mazzi di base**. La cancellazione dei dati del sito elimina anche la partita e i mazzi salvati. Il file scaricato rimane nella cartella Download finché non lo rimuovi.

## Tavolo condiviso

La versione Android per TV ospita una stanza temporanea nella rete di casa. Due telefoni sulla stessa rete possono aprire il QR mostrato dall'app, scegliere una tessera ciascuno e giocare insieme. Le mosse arrivano a tutti nello stesso ordine. Il solitario di GitHub Pages funziona indipendentemente da questa modalità.

## Sviluppo

Il motore è scritto in Rust, senza dipendenze esterne, e compilato in WebAssembly. Il rendering usa HTML, CSS e JavaScript. GitHub Pages serve la cartella docs. L'app web non include tracker, account o componenti di terze parti.

Per rigenerare il modulo e avviare i test con Rust e Node.js installati, dalla radice del progetto esegui

~~~sh
rustup target add wasm32-unknown-unknown
node compile.cjs
node rules.cjs lion.wasm
python -m http.server 8000 --directory docs --bind 127.0.0.1
~~~

Apri [localhost](http://127.0.0.1:8000). Il test simula 140 partite, verifica i livelli, gli abbinamenti tra due giocatori, il ripristino delle mosse e il rimescolamento a tavolo bloccato.

Quando modifichi i contenuti precache, incrementa il nome della cache in docs/sw.js prima di pubblicare.
