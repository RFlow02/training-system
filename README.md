# Training System · Telegram Mini App + PWA (GitHub Pages)

App 100% statica, offline-ready, costo zero e zero database da mantenere.

## 1. Pubblica su GitHub Pages (gratis, 3 minuti)

1. Crea un nuovo repository **pubblico** su [github.com/new](https://github.com/new) (es. `training-system`).
2. Carica i file di questa cartella nel repository (oppure fai push via Git dal terminale).
3. Nel repository vai su **Settings → Pages**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` · cartella `/ (root)` → clicca **Save**.
4. Dopo 30–60 secondi l'app è live in HTTPS su:
   `https://<tuo-username-github>.github.io/training-system/`

## 2. Mettila nella Bio di Telegram

* **Come Telegram Mini App (esperienza nativa dentro Telegram):**
  1. Apri `@BotFather` su Telegram → `/newbot` e segui i 2 passaggi.
  2. Invia `/newapp`, scegli il bot, imposta uno short name (es. `programma`) e incolla l'URL di GitHub Pages.
  3. Metti nella tua bio il link che ti restituisce `@BotFather` (es. `t.me/TuoBot/programma`).
* **Oppure link diretto in bio:** incolla direttamente l'URL di GitHub Pages (apre l'app da PC e telefono e permette l'installazione offline come PWA).

## 3. Gestire le Recensioni Verificate (100% controllo tuo)

1. Quando consegni un programma, apri il tuo file privato locale `generatore-codici-recensione.html` (tienilo fuori dal repository GitHub).
2. Genera il codice con sblocco a 30/45/60 giorni e mandalo al cliente.
3. Passato il periodo minimo, il cliente sblocca il modulo su Pagina 04 e ti invia la recensione in DM con il codice verificato.
4. Per pubblicarla per tutti: apri `config.js` direttamente su GitHub (tasto matita **Edit**), aggiungila dentro l'array `reviews` e fai **Commit changes**. GitHub Pages si aggiorna da solo in ~30 secondi.
