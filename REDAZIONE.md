# Maglie Racconta — regole di redazione per gli assistenti

Questo file è il punto di incontro tra Angelo e i suoi assistenti (Claude e
Yeti). Chi lavora su Maglie Racconta legge queste regole prima di pubblicare.

## Regole editoriali

- Si pubblica **solo su Maglie**, incluse Morigino e le squadre magliesi in
  trasferta. Niente notizie di Lecce o di altri comuni per riempire la giornata.
- Niente fatti, citazioni o date inventati. Ogni articolo ha una fonte verificata.
- Il logo di Maglie Racconta non si ricrea e non si modifica mai.
- Maglie Racconta resta separata da @angelo_nostop: niente rimandi incrociati.
- Niente esce senza l'approvazione di Angelo: articolo, grafica e post social.

## Dove stanno le cose

- Codice del sito: cartella `maglie-racconta-blog` (Next.js su Vercel).
- Articoli: tabella `articles` su Supabase (titolo, slug, testo HTML,
  copertina, stato bozza/pubblicato). Non stanno nel repository.
- Copertine: bucket pubblico Supabase `article-covers`. Non usare URL di rami
  GitHub temporanei: se il ramo viene cancellato, la copertina sparisce.
- Social: Instagram @maglie_racconta e Pagina Facebook Maglie Racconta.
  Prima di pubblicare sui social, verificare che il link dell'articolo si apra.
  La bio Instagram non si cambia senza richiesta esplicita di Angelo.

## Porta sicura di redazione

`POST /api/redazione/articoli` inserisce un articolo nuovo. Richiede l'header
`Authorization: Bearer <REDAZIONE_API_TOKEN>`. Il token vive solo nelle
variabili d'ambiente di Vercel e nella cassaforte dell'assistente: mai nel
repository, mai in chat.

Campi JSON: `title`, `body_html`, `category`, `excerpt`, `slug` (facoltativo,
generato dal titolo), `author_name`, `cover_url` (https) oppure
`cover_base64` + `cover_content_type` (jpeg/png/webp, max 5 MB), `cover_alt`,
`seo_title`, `seo_description`, `publish` (boolean).

- Senza `publish: true` l'articolo nasce come **bozza**.
- Slug già esistente: errore 409, nessun articolo viene sovrascritto.
- La porta sa solo inserire: niente lettura, modifica o cancellazione.
- Categorie ammesse: Cronaca, Politica, Cultura, Eventi, Sport, Comunità,
  Scuola, Territorio, Opinioni.

### Configurazione su Vercel (una volta sola, la fa Angelo)

Variabili d'ambiente del progetto, ambiente Production:

- `SUPABASE_SERVICE_ROLE_KEY` — chiave principale di Supabase (Project
  Settings → API). Resta su Vercel, non va data a nessun assistente.
- `REDAZIONE_API_TOKEN` — stringa segreta lunga almeno 32 caratteri, inventata
  da Angelo e salvata nella cassaforte dell'assistente che deve usarla.

Dopo averle impostate serve un nuovo deploy perché abbiano effetto.
