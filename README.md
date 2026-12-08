# Medisend Admin Console

Ξεχωριστή εφαρμογή διαχείρισης (Next.js 14, App Router) για τα στοιχεία της εφαρμογής
που δεν πρέπει να βλέπουν οι χρήστες του Medisend.

- **URL (dev):** http://localhost:3002
- **API:** χρησιμοποιεί το ίδιο backend με το frontend (`NEXT_PUBLIC_API_URL`)
- **Πρόσβαση:** μόνο λογαριασμοί με ρόλο `admin` (server-side έλεγχος στο `/api/auth/admin/login`)

## Εκκίνηση

```powershell
# από τον φάκελο medilab/
npm run install:admin     # μία φορά
npm run dev:admin         # http://localhost:3002
```

> Προτιμότερο: `npm run servers:start` — εκκινεί API + frontend + admin ως ανεξάρτητες
> διεργασίες (PID files/logs στο `medilab/logs/`). Δεν «σβήνουν» όταν κλείνει το IDE
> session. Δείτε `scripts/servers.ps1` (`start|stop|restart|status`).

Απαιτείται το API να τρέχει στο `http://localhost:3001` (ή να οριστεί άλλο
`NEXT_PUBLIC_API_URL` στο `.env.local`).

Τα στοιχεία σύνδεσης ΗΔΥΚΑ (username/password φορέα) **καταχωρούνται πλέον μόνο από
εδώ** (Χρήστες → ΗΔΥΚΑ). Στην εφαρμογή χρηστών η αντίστοιχη φόρμα αφαιρέθηκε και
έμεινε ενημερωτικό μήνυμα με σύνδεσμο προς την κονσόλα (ρυθμίζεται με
`NEXT_PUBLIC_ADMIN_URL` στο frontend).

## Λειτουργίες

### Χρήστες (`/users`)

- Λίστα όλων των χρηστών με αναζήτηση (όνομα/email) και φίλτρα ρόλου
- Δημιουργία χρήστη (email, όνομα, προσωρινός κωδικός, ρόλος)
- Αλλαγή ρόλου (`doctor` / `lab_technician` / `admin`) — άμεσα από τη λίστα
- Διαγραφή με επιβεβαίωση
- **ΗΔΥΚΑ (e-Prescription) ανά χρήστη** — κουμπί «ΗΔΥΚΑ» σε κάθε γραμμή:
  - Κατάσταση σύνδεσης (username, τελευταία σύνδεση, ισχύς 24ώρου, τελευταίο σφάλμα)
  - Στοιχεία που επιστρέφει ο φορέας (ονοματεπώνυμο, ΑΦΜ, μονάδα)
  - Αποθήκευση νέου username/password (κρυπτογραφημένα AES-256-GCM) με άμεσο sync
  - «Ανανέωση σύνδεσης» και «Διαγραφή» στοιχείων
  - Η στήλη χρήστη δείχνει `ΗΔΥΚΑ: <username>` ή «δεν έχει ρυθμιστεί»
- Προστασία: ο συνδεδεμένος admin δεν μπορεί να αλλάξει τον ρόλο του ούτε να
  διαγράψει τον εαυτό του (UI + server-side έλεγχος)
- Το dashboard εμφανίζει το σύνολο χρηστών και την κατανομή ανά ρόλο

Endpoints που χρησιμοποιούνται: `GET/POST /api/admin/users`,
`PUT /api/admin/users/:uid/role`, `DELETE /api/admin/users/:uid`,
`GET|PUT|DELETE /api/admin/users/:uid/efulfillment`,
`POST /api/admin/users/:uid/efulfillment/refresh`.

### Links ραντεβού

Οι σύνδεσμοι **online ραντεβού (ασθενείς)** εμφανίζονται **ανά χρήστη** από τη σελίδα
**Χρήστες → Link** (προβολή, αντιγραφή, άνοιγμα, ανανέωση). Δεν υπάρχει ξεχωριστή
κατηγορία «Links»· το endpoint `GET /api/admin/booking-links` παραμένει διαθέσιμο για
μελλοντική χρήση.

Απαιτείται `NEXT_PUBLIC_BOOKING_URL` στο `.env.local` του admin (ίδιο booking app με το
frontend).

### Μονάδες υγείας (`/units`)

Κάθε αναλυτής ανήκει σε **μονάδα υγείας / ιατρείο**. Η σελίδα δείχνει:

- Λίστα μονάδων με πλήθος **εξετάσεων** και **χρηστών**, ΑΦΜ και `hdyka_unit_id`
- **Συγχρονισμός από ΗΔΥΚΑ**: διαβάζει `organizationName`/`afm`/`healthCareUnitId`
  από τα στοιχεία φορέα κάθε χρήστη και δημιουργεί/ενημερώνει μονάδες + μέλη
  (badge `ΗΔΥΚΑ`)
- **Χρήστες μονάδας**: προβολή μελών, αναζήτηση χρήστη (όνομα/email) και σύνδεση,
  αποσύνδεση με `×` — μία μονάδα έχει πολλούς χρήστες, κάθε χρήστης μία μονάδα
- **Εξετάσεις μονάδας**: προσθήκη/αφαίρεση από τον κατάλογο `exam_mappings`
  (εμφανίζεται `exam_code · LOINC · analyzer_code`)
- Ο κατάλογος περιέχει 26 βασικές εξετάσεις αρχικά· οι υπόλοιπες προστίθενται
  μέσω `POST /api/exam-mappings`

Η ανάθεση μονάδας γίνεται στη φόρμα του αναλυτή (**Μονάδα υγείας**). Ο αναλυτής
εκτελεί μόνο τις εξετάσεις της μονάδας και τα αποτελέσματα επιστρέφουν σε αυτές με
κλειδί **LOINC**.

### Αναλυτές (`/analyzers`)

Ξεχωριστή κατηγορία στο μενού για τη διαχείριση των οργάνων του εργαστηρίου μέσω
του **astra** gateway (ASTM E1394 / HL7 MLLP).

- **Λίστα αναλυτών** με live κατάσταση (`Συνδεδεμένος`, `Σε αναμονή`, `Προβλήματα`,
  `Ανενεργός`), peer σύνδεσης και τελευταίο σφάλμα — auto-refresh κάθε 5s
- **Σύνοψη** συνδεδεμένων / σε αναμονή / προβλημάτων / ανενεργών
- **Αναζήτηση & φίλτρα** ανά πρωτόκολλο και κατάσταση
- **Δημιουργία / επεξεργασία** ανά αναλυτή:
  - Κωδικός, όνομα, μοντέλο, profile (`generic`, `abbott-alinity`)
  - Πρωτόκολλο (ASTM / HL7), mode (server / client), host, TCP port
  - Ρυθμίσεις πρωτοκόλλου: ASTM checksum, frame size, ACK timeout, reconnect,
    HL7 version, HL7 order message type
  - **Endpoint για τους αναλυτές** ανά όργανο (στήλη *Σύνδεση*):
    - Αυτόματη **ανίχνευση ngrok tunnel** (`http://127.0.0.1:4040`) που προωθεί στην
      τοπική port → εμφανίζεται με badge `ngrok`
    - Χειροκίνητο `publicEndpoint` (DDNS/σταθερή IP) → badge `endpoint`
    - Διαφορετικά τοπικό `0.0.0.0:<port>` → badge `τοπικό`
    - Κουμπί αντιγραφής του endpoint
  - Ενεργοποίηση/απενεργοποίηση (toggle στη λίστα) και επανεκκίνηση σύνδεσης
  - Διαγραφή με επιβεβαίωση (τα ιστορικά μηνύματα/αποτελέσματα παραμένουν)
- **Live log ανά αναλυτή** (κουμπί στη γραμμή): εισερχόμενα/εξερχόμενα μηνύματα **και
  σήματα ελέγχου** (`ENQ`, `ACK n`, `NAK n`, `EOT`, `FRAME n` για ASTM — `ACK AA` για HL7)
  με τύπο, control id και πλήρες payload, φίλτρο κατεύθυνσης/αναζήτηση, εμφάνιση/απόκρυψη
  σημάτων και αυτόματη ανανέωση κάθε 2s (με δυνατότητα παύσης)
- **Λήψη CSV** της προβολής (ό,τι φαίνεται μετά τα φίλτρα), με UTF-8 BOM και `;`
  separator για σωστή απεικόνιση ελληνικών στο Excel

**Αρχιτεκτονική:** ο browser δεν καλεί ποτέ απευθείας το astra. Υπάρχει server-side
proxy στο `/api/astra/*` που:

1. επαληθεύει το admin session μέσω `GET /api/auth/admin/me` του medilab API,
2. προσθέτει το `ASTRA_API_KEY` (αν έχει οριστεί) **στον server**,
3. προωθεί το αίτημα στο `ASTRA_API_URL` και επιστρέφει την απάντηση.

Απαιτούμενες μεταβλητές στο `.env.local` του admin:

```env
ASTRA_API_URL=http://localhost:3310/api
ASTRA_API_KEY=            # μόνο αν το astra τρέχει με ASTRA_API_KEY
```

Endpoints που χρησιμοποιούνται (μέσω proxy): `GET/POST /instruments`,
`GET/PATCH/DELETE /instruments/:id`, `POST /instruments/:id/restart`,
`GET /profiles`, `GET /messages?instrumentId=…`.

### Εξετάσεις (`/exams`)

**Διαχείριση Βάσης Δεδομένων** — συγχρονισμός Master Data από το ΗΔΙΚΑ:

- Κάρτες κατάστασης: `exam_catalog` (πλήθος, φόρτωση) και `exam_loinc` (103.480)
- **Συγχρονισμός exam_catalog** — κατέβασμα όλων των εξετάσεων
- **Συγχρονισμός exam_loinc** — κατέβασμα όλων των LOINC κωδικών
- **Παράμετροι εξετάσεων (Master Data)** — σύγχρονος συγχρονισμός `exam_parameters` /
  `exam_catalog`, με στατιστικά (εξετάσεις, γραμμές, τελευταία ενημέρωση, τελευταίο
  αποτέλεσμα/σφάλμα)
- Auto-refresh κάθε 5s, πρόοδος ανά σελίδα/φάση, μηνύματα ολοκλήρωσης

Endpoints (admin only): `GET /api/admin/sync/status`,
`POST /api/admin/sync/exam-catalog`, `POST /api/admin/sync/exam-loinc`,
`POST /api/admin/sync/exam-parameters`.

> Η ενότητα αφαιρέθηκε πλήρως από τις Ρυθμίσεις της εφαρμογής χρηστών — δεν
> εμφανίζεται ούτε σε admins εκεί.

### Ρυθμίσεις φορέα (`/settings`)

Εδώ ρυθμίζονται **μόνο οι κοινές ρυθμίσεις της εφαρμογής** (ΗΔΥΚΑ):

- **e-Fulfillment — Παραπεμπτικά**: Api-Key εφαρμογής (masked + πηγή), Base URL,
  ανανέωση/όριο 24ώρου, «Δοκιμή Api-Key» με επιλογή χρήστη για τον έλεγχο
- **Lab Data Repository — Αποτελέσματα**: Api-Key εφαρμογής (masked + πηγή)

Οι ρυθμίσεις **ανά χρήστη** γίνονται από τη σελίδα **Χρήστες** (κουμπιά σε κάθε γραμμή):

| Κουμπί | Τι ρυθμίζει | Endpoints |
|---|---|---|
| **ΗΔΥΚΑ** | username/password φορέα, κατάσταση σύνδεσης, refresh, διαγραφή | `GET/PUT/DELETE /api/admin/users/:uid/efulfillment`, `POST .../refresh` |
| **Εργαστήριο** | επωνυμία, ΑΦΜ, κωδικός ΕΟΠΥΥ, εφεδρική ειδικότητα (διαφορετικά για κάθε χρήστη) | `GET/PUT/DELETE /api/admin/users/:uid/lab-profile` |
| **Κέντρα** | SENDERCODE, PASSWORD (SLIS), **κωδικός κέντρου (οφειλών)**, barcode — ανά κέντρο και χρήστη· **κατάργηση ρύθμισης** (ο χρήστης μένει χωρίς κέντρο) | `GET /api/admin/users/:uid/reference-centers`, `PUT/DELETE .../:centerId` |
| **Link** | Σύνδεσμος online ραντεβού (ασθενείς) του χρήστη — προβολή, αντιγραφή, άνοιγμα, **ανανέωση** (ακυρώνει το παλιό) | `GET /api/admin/users/:uid/booking-link`, `POST .../booking-link/rotate` |

> **Ρυθμίσεις ανά χρήστη = υποχρεωτικές.** Αν ένας χρήστης δεν έχει ρύθμιση για κέντρο
> (`user_reference_centers` χωρίς row), το κέντρο **δεν** είναι διαθέσιμο γι' αυτόν:
> το `GET /api/reference-centers` επιστρέφει μόνο τα ορισμένα κέντρα, η αποστολή/προεπισκόπηση
> επιστρέφει `CENTER_NOT_CONFIGURED` και ο συγχρονισμός οφειλών `CENTER_NOT_CONFIGURED`.
> Το `DELETE` του per-user endpoint **καταργεί τη ρύθμιση** (δεν διαγράφει το κέντρο).

### Κέντρα Αναφοράς — κοινές ρυθμίσεις (`/settings`)

Στη σελίδα Ρυθμίσεων υπάρχει η ενότητα **Κέντρα Αναφοράς — κοινές ρυθμίσεις**:

- Όνομα, URL κλήσεων (SLIS), URL αποτελεσμάτων, URL οφειλών (παραστατικά),
  username/password οφειλών, `requiresUser`, ενεργό
- Endpoints: `GET /api/admin/reference-centers`, `PUT /api/reference-centers/:id`
  (δέχεται μόνο τα κοινά πεδία — τα per-user αγνοούνται)

Ο κωδικός κέντρου (οφειλών) **δεν** είναι κοινός: ορίζεται ανά χρήστη και
χρησιμοποιείται στον συγχρονισμό παραστατικών (`resolveDocumentsConfig(center, override)`
→ user override › κοινό › env).

Οι αποστολές/αποτελέσματα χρησιμοποιούν **merged** ρυθμίσεις: κοινές + override χρήστη
(`user_reference_centers`), με το `getCenterForUser` να κάνει το merge (και να επιστρέφει
`null` όταν δεν υπάρχει override για τον χρήστη).

> Οι φόρμες κέντρων αφαιρέθηκαν από την εφαρμογή χρηστών (read-only κάρτα). Το API
> επιστρέφει μόνο `hasPassword`/`hasDocumentsPassword` — ποτέ τα passwords.

> Τα στοιχεία εργαστηρίου αποθηκεύονται **ανά χρήστη** (`LAB_PROFILE:<userId>`) και
> χρησιμοποιούνται στην αποστολή αποτελεσμάτων. Η κάρτα «Στοιχεία Εργαστηρίου» στην
> εφαρμογή χρηστών είναι read-only και δείχνει τα δικά του στοιχεία.

Endpoints εφαρμογής: `GET/PUT /api/admin/efulfillment/config`,
`POST /api/admin/efulfillment/test`, `GET/PUT /api/admin/lab-repo/config`,
`DELETE /api/lab-profile/lock`.

> Οι αντίστοιχες φόρμες αφαιρέθηκαν από την εφαρμογή χρηστών. Το API επιβάλλει
> `role=admin` σε όλες τις εγγραφές (lab-profile ανά χρήστη, efulfillment credentials,
> admin config) — ένας γιατρός λαμβάνει 403 ακόμη και χειροκίνητα.

### Ενοποιήσεις (`/integrations`)

Health checks + υπόλοιπα χρήσης για όλες τις εξωτερικές υπηρεσίες και metrics για τις
εφαρμογές μας. Οι έλεγχοι εκτελούνται server-side (`GET /api/admin/integrations?refresh=1`,
admin only) και επιστρέφουν μόνο masked ενδείξεις — ποτέ μυστικά.

| Ενοποίηση | Έλεγχος | Υπόλοιπο/χρήση |
|-----------|---------|----------------|
| Vercel — Frontend | `GET /v9/projects/{VERCEL_FRONTEND_PROJECT}` + deployments 7 ημερών | Τελευταίο deployment, πλήθος/επιτυχίες, production URL |
| Vercel — Booking | ίδιο με `VERCEL_BOOKING_PROJECT` | ↑ |
| Vercel — Admin | ίδιο με `VERCEL_ADMIN_PROJECT` | ↑ |
| Render — Backend | `GET /v1/services/{id}` + `/deploys` (`RENDER_API_KEY`) | Πλάνο, region, instances, τελευταίο deploy + runtime (uptime, RSS/heap, Node) |
| ΗΔΥΚΑ — Αποτελέσματα | `labdatarepository` `/api/masterdata/...` με Api-Key + διαπιστευτήρια φορέα | Δεν παρέχεται |
| ΗΔΥΚΑ — Παραπεμπτικά | `efulfillment` `/api/me` (Api-Key + credentials) | Τελευταία ανανέωση / ισχύς 24ώρου |
| Microanalysi — Invoice | `GET {EMPORIKO_DOCUMENTS_URL}/health` (Basic auth, χωρίς κωδικό κέντρου) | `status`/`application` από την απάντηση health |
| Microanalysi — Εντολές | Ping στο `MICROANALYSI_ORDERS_URL` (χωρίς auth, TCP fallback) | — |
| Microanalysi — Αποτελέσματα | Ping στο `MICROANALYSI_RESULTS_URL` | Ημ/νία & status τελευταίου XML μηνύματος |
| Google News | `GET https://gnews.io/api/v4/top-headlines` | Όρια μόνο αν επιστραφούν headers (`X-RateLimit-*`), αλλιώς σχετική ένδειξη |
| Hapio | `GET /v1/project` + locations/services/resources | Project + πλήθη |
| Brevo | `GET https://api.brevo.com/v3/account` | Credits πλάνου (email/SMS) |
| Stripe | `balance.retrieve()` | Διαθέσιμο + σε εκκρεμότητα ανά νόμισμα |

Προαιρετικές μεταβλητές (backend `.env.local`): `GNEWS_API_KEY`,
`MICROANALYSI_ORDERS_URL`, `MICROANALYSI_RESULTS_URL`, `BREVO_API_KEY`,
`SENDER_EMAIL`, `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `VERCEL_FRONTEND_PROJECT`,
`VERCEL_BOOKING_PROJECT`, `VERCEL_ADMIN_PROJECT`, `RENDER_API_KEY`,
`RENDER_BACKEND_SERVICE_ID`. Τα Microanalysi listeners είναι ping-only: χωρίς
`MICROANALYSI_*_HEALTH_PATH` γίνεται απευθείας κλήση στο URL και, αν δεν
επιστρέφει σώμα HTTP, έλεγχος TCP στη θύρα. Χωρίς URL/token, η κάρτα εμφανίζεται
ως «Δεν έχει ρυθμιστεί» (όχι ως σφάλμα) — το Render δείχνει πάντα τοπικά runtime
metrics (uptime, μνήμη, έκδοση Node).

> Για τον ΗΔΥΚΑ, απάντηση **401/403** από τον φορέα θεωρείται **επιτυχία**: η υπηρεσία
> είναι ενεργή (το gateway ζητά αυθεντικοποίηση). Η κάρτα εμφανίζεται πράσινη και όταν
> λείπουν τα διαπιστευτήρια φορέα του χρήστη.

## Δημιουργία διαχειριστή

Ο πρώτος λογαριασμός δημιουργείται από script του backend (δεν εκτίθεται δημόσιο
endpoint εγγραφής admin):

```powershell
cd backend/packages/api
npm run admin:create -- --email you@example.com --password "******" --name "Your Name"
```

- Idempotent: αν ο χρήστης υπάρχει, απλώς εξασφαλίζει `role = admin`.
- `--reset-password` αλλάζει τον κωδικό υπάρχοντος λογαριασμού.

## Δομή

```
src/
  app/
    layout.tsx            # root layout + AdminAuthProvider
    globals.css
    login/page.tsx        # admin-only login
    (console)/layout.tsx  # guard + shell (sidebar/topbar)
    (console)/page.tsx    # dashboard
    (console)/users/page.tsx          # χρήστες + ΗΔΥΚΑ ανά χρήστη
    (console)/integrations/page.tsx   # health checks & metrics
    (console)/exams/page.tsx          # Διαχείριση Βάσης Δεδομένων (Master Data sync)
    (console)/settings/page.tsx       # ρυθμίσεις φορέα (ΗΔΥΚΑ)
  components/
    admin-shell.tsx       # sidebar + topbar + logout
    admin-guard.tsx       # redirect σε /login χωρίς session
    dashboard-cards.tsx   # KPI / module cards
    system-status.tsx     # health check του API
    create-user-dialog.tsx
    delete-user-dialog.tsx
    efulfillment-dialog.tsx
    lab-profile-dialog.tsx
    reference-centers-dialog.tsx
    integration-card.tsx
  lib/
    auth.ts               # admin login/logout + storage (medisend.admin.*)
    auth-context.tsx      # React provider
    api.ts                # adminFetch + health
    users.ts              # τύποι/κλήσεις διαχείρισης χρηστών
    efulfillment.ts       # στοιχεία ΗΔΥΚΑ ανά χρήστη
    integrations.ts       # τύποι/κλήσεις ελέγχου ενοποιήσεων
    provider-settings.ts  # ρυθμίσεις φορέα (Api-Key, lab profile)
    reference-centers.ts  # κοινές & ανά-χρήστη ρυθμίσεις κέντρων
    exams.ts              # Master Data sync (exam_catalog / exam_loinc / παράμετροι)
    booking-links.ts      # links online ραντεβού (build + admin endpoints)
```

## Σημειώσεις ασφαλείας

- Το admin token αποθηκεύεται σε δικό του namespace (`medisend.admin.*`) και δεν
  μοιράζεται με το frontend των χρηστών.
- Το `/api/auth/admin/login` απορρίπτει (403) μη-admin λογαριασμούς και ακυρώνει
  το session που μόλις δημιουργήθηκε.
- Η δημόσια φόρμα εγγραφής (`/api/auth/register`) δεν μπορεί πλέον να δημιουργήσει
  χρήστη με ρόλο `admin`.
