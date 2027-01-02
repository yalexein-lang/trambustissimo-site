# Prenotazioni

Il Worker inoltra le richieste al portale Agenda Lezioni, mantenendo il database esistente. L'interfaccia in prenotazioni/ viene pubblicata su GitHub Pages, come Duello Teca. Le API del Worker autorizzano l'origine https://trambustissimo.com e accettano la sessione nella testata Authorization. La chiave di sessione viene conservata nella scheda del browser e rimossa al logout. Il vecchio indirizzo del portale continua a funzionare.
Ogni cinque minuti il Worker richiama il portale per elaborare la coda delle notifiche e delle sincronizzazioni in attesa.

Configurare lo stesso segreto PROXY_SHARED_SECRET nel Worker e nel portale. Non inserire il valore nel repository.

La configurazione wrangler.toml pubblica il Worker su workers.dev. Il sito GitHub Pages mantiene l'indirizzo https://trambustissimo.com/prenotazioni/ senza cambiare i DNS. La configurazione wrangler.domain.toml rimane disponibile per un'eventuale migrazione futura verso un dominio gestito da Cloudflare.

Comandi dalla directory prenotazioni-cloudflare

```
wrangler deploy
wrangler secret put PROXY_SHARED_SECRET
```

Per la route del dominio

```
wrangler deploy --config wrangler.domain.toml
```

BASE_URL del portale deve indicare l'indirizzo pubblico del Worker, che serve i feed iCal. Per Google Calendar, registrare il callback https://agenda-lezioni-trambustissimo.yalexein.workers.dev/prenotazioni/oauth/google/callback nel client OAuth.
