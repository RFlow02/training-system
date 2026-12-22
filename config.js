// Configurazione principale: unico file da modificare per aggiornare testi e recensioni.
window.APP_CONFIG = {
  // Username Telegram SENZA la "@"
  telegramUsername: "Doodoo345",

  // Nome o brand mostrato in testa all'app
  brandName: "TRAINING SYSTEM",
  brandSub: "Programmazione Individuale",

  // Offerta principale
  offer: {
    price: "40 €",
    priceNote: "Una tantum · Nessun abbonamento",
    horizon: "6–12 mesi",
    headline: "Un programma costruito su di te, pensato per durare un anno.",
    subheadline:
      "Niente schede riciclate né abbonamenti mensili gonfiati. Una programmazione strutturata su misura per 6–12 mesi, con linee guida pratiche e contenuti educativi per farti progredire con metodo."
  },

  // Chi sei: mostrato in cima alla pagina 02 (per nasconderlo: about: null)
  about: {
    photo: "./foto.jpg",
    photoAlt: "Flavio in palestra, allo specchio",
    title: "Chi ti scrive il programma",
    facts: ["6 anni di allenamento", "3 persone seguite", "Chat inclusa per 30 giorni"],
    text:
      "Sono Flavio, mi alleno da 6 anni e finora ho seguito 3 persone. Il programma lo costruisco io sui dati che mi mandi, e ti spiego il perché di ogni scelta, così impari a gestirti da solo.",
    note: "Non sono un medico né un fisioterapista: se hai un infortunio o una patologia, senti prima loro."
  },

  // Cosa include l'offerta
  deliverables: [
    {
      tag: "01",
      title: "Programmazione 6–12 mesi su misura",
      description:
        "Costruita su livello reale, giorni a disposizione, attrezzatura e punti carenti. Progressioni pianificate sul medio-lungo periodo, non una scheda da buttare dopo 4 settimane."
    },
    {
      tag: "02",
      title: "Linee guida operative",
      description:
        "Indicazioni chiare su gestione dei carichi, intensità, volume, recuperi e quando fare scarico o adattare una seduta se cambia la tua settimana."
    },
    {
      tag: "03",
      title: "Contenuti educativi inclusi",
      description:
        "I principi dietro ogni scelta del programma: così capisci cosa stai facendo, eviti errori comuni e impari a gestire il tuo allenamento con autonomia."
    }
  ],

  // Sistema recensioni verificate (Cloudflare Workers + D1 · 0 €/mese, nessuna pausa)
  // Appena deployato il Worker, incolla qui l'URL (es. "https://training-system-reviews.tuo.workers.dev")
  reviewsApiUrl: "https://training-system-reviews.rflow02.workers.dev",

  // Fallback locale usato solo finché reviewsApiUrl è vuoto
  reviewsConfig: {
    secretSalt: "TS345-VERIFY",
    minDaysLabel: "30+ giorni di applicazione"
  },

  // Quando un cliente ti manda una recensione verificata in DM, incollala qui come oggetto:
  // { author: "Marco R.", goal: "Ipertrofia · 4 gg/sett", duration: "Dopo 10 settimane", rating: 5, text: "..." }
  reviews: [],

  // Domande frequenti
  faqs: [
    {
      q: "Perché un piano da 6–12 mesi invece della classica scheda mensile?",
      a: "I risultati seri richiedono continuità e progressione misurabile. Un orizzonte di 6–12 mesi permette di strutturare fasi coerenti invece di cambiare esercizi a caso ogni mese."
    },
    {
      q: "È davvero personalizzato o è un PDF uguale per tutti?",
      a: "Viene impostato sui dati che mi mandi in chat (obiettivo, esperienza, frequenza, attrezzatura, eventuali limiti articolari). Nessun copia-incolla."
    },
    {
      q: "Va bene anche se mi alleno a casa o parto da zero?",
      a: "Sì. Il programma si adatta esattamente a ciò che hai a disposizione (palestra completa, home gym o corpo libero) e al tuo punto di partenza."
    },
    {
      q: "Posso farti domande dopo aver ricevuto il programma?",
      a: "Sì, le domande in chat su Telegram sono incluse per 30 giorni dalla consegna."
    },
    {
      q: "Come funziona la verifica delle recensioni?",
      a: "Solo chi riceve un programma ottiene un codice personale, che si sblocca dopo almeno 30 giorni. Chi era già mio cliente prima dell'app riceve il codice in seguito."
    }
  ]
};
