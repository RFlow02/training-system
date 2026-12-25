// Configurazione principale: unico file da modificare per aggiornare testi e recensioni.
window.APP_CONFIG = {
  // Username Telegram SENZA la "@"
  telegramUsername: "Doodoo345",

  // Nome o brand mostrato in testa all'app
  brandName: "Training System",

  // Offerta principale
  offer: {
    price: "40 €",
    headline: "Smetti di allenarti a caso.",
    subheadline:
      "Ti scrivo un programma per i prossimi 6⁠–⁠12 mesi, sui tuoi giorni e sull'attrezzatura che hai.",
    priceLine: "40 € una volta sola: meno di 7 € al mese.",
    reassurance: "Scrivermi non ti impegna a niente."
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
      title: "Sai sempre cosa fare",
      description: "Esercizi, serie e recuperi scelti sul tuo livello e sui tuoi giorni, con un piano che copre 6–12 mesi."
    },
    {
      title: "Sai quando aumentare i pesi",
      description: "E quando rallentare, o cosa cambiare se salti una settimana."
    },
    {
      title: "Ti correggo l'esecuzione",
      description: "Mi mandi i video degli esercizi e ti dico cosa correggere, per 30 giorni dalla consegna."
    },
    {
      title: "Capisci il perché",
      description: "Ti spiego ogni scelta, così finito il programma sai andare avanti da solo."
    }
  ],

  // Promessa ai clienti: va mantenuta
  guarantee: {
    title: "Se qualcosa non va, te lo sistemo",
    text: "Gratis, entro 30 giorni dalla consegna. Mi scrivi in chat e cambio quello che non funziona."
  },

  // "Fa per te se..."
  fit: [
    "Ti alleni da un po' ma non vedi progressi.",
    "Cambi scheda ogni mese e riparti sempre da capo.",
    "Riprendi dopo uno stop e non sai da dove cominciare.",
    "Vuoi allenarti a casa e non sai come organizzarti."
  ],

  // Sistema recensioni verificate (Cloudflare Workers + D1 · 0 €/mese, nessuna pausa)
  // Le recensioni pubblicate arrivano da questo indirizzo
  reviewsApiUrl: "https://training-system-reviews.rflow02.workers.dev",

  // Domande frequenti
  faqs: [
    {
      q: "Perché un piano da 6–12 mesi invece della classica scheda mensile?",
      a: "I risultati seri richiedono continuità e progressione misurabile. Un orizzonte di 6–12 mesi ti lascia il tempo di migliorare sugli stessi esercizi invece di cambiarli a caso ogni mese."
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
      q: "E se il programma non va bene per me?",
      a: "Mi scrivi in chat e lo sistemo gratis, entro 30 giorni dalla consegna."
    },
    {
      q: "Posso farti domande dopo aver ricevuto il programma?",
      a: "Sì, le domande in chat su Telegram sono incluse per 30 giorni dalla consegna."
    },
    {
      q: "Come funziona la verifica delle recensioni?",
      a: "Per scrivere serve un codice personale, che mando dopo circa 1 mese solo a chi ha ricevuto un programma da me o a chi ho aiutato io con l'allenamento."
    }
  ]
};
