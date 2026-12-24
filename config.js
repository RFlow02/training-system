// Configurazione principale: unico file da modificare per aggiornare testi e recensioni.
window.APP_CONFIG = {
  // Username Telegram SENZA la "@"
  telegramUsername: "Doodoo345",

  // Nome o brand mostrato in testa all'app
  brandName: "Training System",

  // Offerta principale
  offer: {
    price: "40 €",
    headline: "Il tuo programma di palestra, scritto su di te.",
    subheadline:
      "Lo preparo io sui dati che mi mandi. Dura 6–12 mesi e lo paghi una volta sola: 40 €."
  },

  // Chi sei: foto in apertura e testo subito sotto
  about: {
    photo: "./foto.jpg",
    photoAlt: "Flavio in palestra, allo specchio",
    title: "Chi ti scrive il programma",
    text:
      "Sono Flavio e mi alleno da 6 anni. Il programma lo costruisco io sui dati che mi mandi, e ti spiego il perché di ogni scelta, così impari a gestirti da solo. Seguo poche persone alla volta, quindi in chat ti rispondo io.",
    note: "Non sono un medico né un fisioterapista: se hai un infortunio o una patologia, senti prima loro."
  },

  // Cosa include l'offerta
  deliverables: [
    {
      title: "Programmazione 6–12 mesi su misura",
      description:
        "Costruita su livello reale, giorni a disposizione, attrezzatura e punti carenti. Progressioni pianificate sul medio-lungo periodo, non una scheda da buttare dopo 4 settimane."
    },
    {
      title: "Linee guida operative",
      description:
        "Indicazioni chiare su gestione dei carichi, intensità, volume, recuperi e quando fare scarico o adattare una seduta se cambia la tua settimana."
    },
    {
      title: "Contenuti educativi inclusi",
      description:
        "I principi dietro ogni scelta del programma: così capisci cosa stai facendo, eviti errori comuni e impari a gestire il tuo allenamento con autonomia."
    }
  ],

  // Sistema recensioni verificate (Cloudflare Workers + D1 · 0 €/mese, nessuna pausa)
  // Le recensioni pubblicate arrivano da questo indirizzo
  reviewsApiUrl: "https://training-system-reviews.rflow02.workers.dev",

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
