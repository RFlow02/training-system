// Configurazione principale: unico file da modificare per aggiornare testi e recensioni.
window.APP_CONFIG = {
  // Username Telegram SENZA la "@"
  telegramUsername: "Doodoo345",

  // Nome o brand mostrato in testa all'app
  brandName: "Training System",

  // Offerta principale
  offer: {
    price: "35 o 49 €",
    headline: "Smetti di allenarti a caso.",
    subheadline:
      "Ti scrivo un programma per i prossimi 6⁠–⁠12 mesi, sui tuoi giorni e sull'attrezzatura che hai.",
    priceLine: "35 € il programma, 49 € se ti seguo anche in chat. Paghi una volta sola.",
    reassurance: "Scrivermi non ti impegna a niente."
  },

  // Le due versioni: prezzi e contenuti vanno tenuti uguali anche nella bio e nei messaggi
  versions: [
    {
      name: "Base",
      price: "35 €",
      text: "Ricevi il programma e vai avanti da solo.",
      items: ["Programma su misura per 6⁠–⁠12 mesi", "Spazio per segnare i pesi", "Consigli scritti per te", "Correzioni gratis per 30 giorni se qualcosa non va"]
    },
    {
      name: "Completa",
      price: "49 €",
      text: "Per i primi 30 giorni ti seguo in chat.",
      items: ["Tutto quello che c'è nella Base", "30 giorni di domande in chat", "Revisione dei video dei tuoi esercizi"]
    }
  ],

  // Scheda sistemata: per chi si allena già e non vuole ancora un programma nuovo
  check: {
    title: "Hai già una scheda?",
    name: "Scheda sistemata",
    price: "9 €",
    text: "Mandami quella che usi: te la sistemo tutta e ti spiego cosa ho cambiato.",
    items: [
      "La tua scheda corretta, pronta da usare",
      "Il perché di ogni modifica",
      "Consegna entro 48 ore da quando ho pagamento, scheda e risposte"
    ],
    credit: "Vale per la scheda che usi adesso. Se poi vuoi il programma da 6⁠–⁠12 mesi, i 9 € te li scalo.",
    button: "Sistemami la scheda",
    message:
      "Ciao, vorrei farmi sistemare la scheda (9 €).\n\nDa quanto mi alleno: \nObiettivo: \nQuanto recupero tra le serie: \nA fine serie, quante ripetizioni riuscirei ancora a fare: \nEsercizi in cui il peso è fermo: \nDolori o infortuni: \n\nLa scheda te la mando qui sotto."
  },

  // Chi sei: foto in apertura e testo subito sotto
  about: {
    photo: "./foto.jpg",
    photoAlt: "Flavio in palestra, allo specchio",
    title: "Chi ti scrive il programma",
    text:
      "Sono Flavio, mi alleno da 6 anni e ho perso più di 20 kg. So che ci vuole tempo, e che la voglia da sola non basta.\n\nSe sei in sovrappeso o pensi di non farcela, non devi rimetterti in forma prima di cominciare. Il programma parte da dove sei adesso, con quello che riesci a fare oggi.\n\nLo costruisco io sui dati che mi mandi e ti spiego il perché di ogni scelta. Seguo poche persone alla volta, quindi in chat ti rispondo io.",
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
      description: "Con la versione Completa mi mandi i video degli esercizi e ti dico cosa correggere, per 30 giorni dalla consegna."
    },
    {
      title: "Capisci il perché",
      description: "Ti spiego ogni scelta, così finito il programma sai andare avanti da solo."
    }
  ],

  // Promessa ai clienti: va mantenuta
  guarantee: {
    title: "Se qualcosa non va, te lo sistemo",
    text: "Gratis, entro 30 giorni dalla consegna. Mi scrivi in chat e cambio quello che non funziona. Vale per tutte e due le versioni."
  },

  // "Fa per te se..."
  fit: [
    "Sei in sovrappeso e pensi che la palestra non faccia per te.",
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
      q: "Come si paga?",
      a: "Con PayPal o bonifico, una volta sola. Prima ne parliamo in chat, poi ti mando i dati per pagare."
    },
    {
      q: "E se il programma non va bene per me?",
      a: "Mi scrivi in chat e lo sistemo gratis, entro 30 giorni dalla consegna."
    },
    {
      q: "Posso farti domande dopo aver ricevuto il programma?",
      a: "Sì, con la versione Completa: per 30 giorni dalla consegna rispondo in chat e guardo i video dei tuoi esercizi. Con la Base, se qualcosa nel programma non va, lo sistemo gratis nello stesso periodo."
    },
    {
      q: "Come funziona la verifica delle recensioni?",
      a: "Per scrivere serve un codice personale, che mando dopo circa 1 mese solo a chi ha ricevuto un programma da me o a chi ho aiutato io con l'allenamento."
    }
  ]
};
