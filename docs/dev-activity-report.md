# DoodleLab — Resoconto di Attività di Sviluppo

> Generato il: 2026-12-04  
> Branch attivo: `dev`  
> Ultimo commit: `c8b93a8` — feat(ui): changed CalendarView style

---

## 1. Panoramica del Progetto

**DoodleLab** è un'applicazione di produttività personale con un'estetica artigianale (post-it, scrittura a mano, timer visivo a sabbia). È costruita con **Next.js 15 / React 19 / TypeScript** in un monorepo **pnpm** con workspace separati per frontend e backend.

### Stack tecnologico

| Layer | Tecnologia |
|-------|------------|
| Framework | Next.js 15.5.28 (App Router) |
| UI | React 19.1.0 |
| Stili | TailwindCSS 4 + CSS Modules |
| Auth | NextAuth 4.24.15 (Google OAuth) |
| Crittografia | Argon2-browser 1.18.0 + SubtleCrypto (AES-GCM) |
| Test | Vitest 5.0.5 + Testing Library 16.3.3 |
| Backend | NestJS (compilato in `dist/`) |
| Package manager | pnpm workspaces |

---

## 2. Struttura del Progetto

```
DoodleLab/
├── frontend/                   # Next.js 15 app
│   ├── app/                    # App Router (pagine)
│   ├── components/             # Componenti React per sezione
│   │   ├── today/              # Sezione Oggi
│   │   ├── calendar/           # Sezione Calendario
│   │   ├── board/              # Sezione Lavagna
│   │   └── design-system/      # Componenti UI riusabili
│   ├── lib/                    # Logica di dominio, repository, hook
│   │   ├── today/              # Repository giornaliero, timer, timeline
│   │   ├── vault/              # Crittografia, vault context
│   │   ├── storage/            # Adapter localStorage/vault
│   │   ├── calendar-repository.ts
│   │   ├── palettes.ts
│   │   └── ...
│   └── public/
├── backend/                    # NestJS (sorgenti compilati)
│   └── dist/
├── docs/                       # Documentazione e specifiche
│   ├── infrastructure/
│   ├── privacy/
│   └── superpowers/            # Piani di implementazione Claude
├── package.json                # Root monorepo
└── pnpm-workspace.yaml
```

---

## 3. Pagine e Routing

### Rotte dell'App

| Rotta | Pagina | Stato | Descrizione |
|-------|--------|--------|-------------|
| `/` | Home | ✅ Attiva | Container del menu radiale |
| `/today` | Oggi | ✅ Attiva | Pianificazione giornaliera, task, focus, timer |
| `/calendar` | Calendario | ✅ Attiva | Vista mese, eventi, promemoria, note |
| `/board` | Lavagna | ✅ Attiva | Post-it draggabili (layout libero/griglia) |
| `/board/[id]` | Dettaglio nota | ✅ Attiva | Vista dettaglio singola nota |
| `/inbox` | Inbox | 🟡 Placeholder | Non ancora implementata |
| `/notebook` | Quaderno | 🟡 Placeholder | Non ancora implementata |
| `/exercises` | Esercizi | 🟡 Placeholder | Non ancora implementata |
| `/settings` | Impostazioni | ✅ Attiva | Preferenze, palette, auto-lock |
| `/setup` | Setup vault | ✅ Attiva | Wizard creazione PIN e codice di recupero |
| `/unlock` | Sblocca | ✅ Attiva | Tastiera numerica per sblocco vault |
| `/login` | Login | ✅ Attiva | Google OAuth |
| `/privacy` | Privacy | ✅ Attiva | Informativa sulla privacy |

### Menu Radiale (AppShell)

6 voci a 60° l'una dall'altra (raggio 172px):

```
        Oggi (0°)
   Esercizi   Calendario
  (300°)       (60°)
  Quaderno     Lavagna
   (240°)      (120°)
        Inbox (180°)
```

---

## 4. Struttura Frontend

### Componenti per Sezione

**Design System** (`components/design-system/`)
- `AppHeader` — Header con titolo, pulsante menu, controlli vista
- `Modal` — Base modale con backdrop, blur, animazioni
- `ConfirmModal` / `DeleteConfirmModal` / `FormModal` / `ActionsModal` — Modali specializzate
- `IconButton` — Pulsante icona riusabile
- `SegmentedControl` — Selettore tab-like
- `PeriodStepper` — Widget incremento temporale

**Sezione Oggi** (`components/today/`)
- `TodayView` — Orchestratore principale, transizioni giorno, annunci
- `TodayFocusCard` — Card attività focus con controlli timer
- `TodayNowCard` — Ora attuale + quick capture
- `TodayNextTasksCard` — Preview task successivi
- `TodayDayTimeline` — Timeline visuale dei blocchi orari
- `TodayToolsRow` — Barra strumenti rapidi
- `TaskList` / `TaskDialogs` — CRUD task
- `TimeBlockDialogs` — Creazione e modifica blocchi orari flessibili
- `VisualTimer` — Timer animato con effetto sabbia (refactor recente)
- `TodayItemModal` — Context menu per blocchi/task/eventi
- `CheckIn` / `EnergyActivities` — Tracciamento umore/energia
- `DiaryPanel` / `EntryContent` / `EntryDialog` — Journal giornaliero

**Sezione Calendario** (`components/calendar/`)
- `CalendarView` — Griglia mensile con eventi colorati (refactor recente)
- `DayDetailPanel` — Vista dettaglio singolo giorno
- `TimelinePanel` — Lista cronologica eventi
- `GroupDetailPanel` / `GroupItemCard` — Visualizzazione eventi raggruppati
- `CalendarItemModal` / `CreateTypeModal` — Dialoghi creazione/modifica

**Sezione Lavagna** (`components/board/`)
- `NoteBoard` — Canvas post-it (layout libero + griglia, drag-and-drop)
- `StickyNote` — Singolo post-it draggabile
- `NoteDetail` / `NoteHeader` — Vista dettaglio nota
- `useDrag` — Hook custom per drag-and-drop

**Componenti globali**
- `AppShell` — Layout principale + menu radiale
- `RadialMenu` / `RadialMenuItem` — Menu circolare
- `Settings` — Schermata preferenze
- `SectionPlaceholder` — Placeholder sezioni non implementate
- `ExitModal` — Conferma logout

### State Management

**Provider Tree:**
```tsx
<SessionProvider>          // NextAuth — sessione Google
  <VaultProvider>          // Vault — crittografia, PIN
    <AppGate>              // Guard: uninitialized → locked → unlocked
      <PreferencesProvider> // Preferenze utente
        {children}
      </PreferencesProvider>
    </AppGate>
  </VaultProvider>
</SessionProvider>
```

**Context principali:**
- `VaultContext` — Stato vault (uninitialized / locked / unlocked), master key AES-GCM, Argon2id
- `PreferencesContext` — `paletteId` (1-8), `visualEffects`, `autoLockMinutes`
- `NoteContext` — Reducer post-it (ADD_NOTE, MOVE_NOTE, DELETE_NOTE, SET_VIEW)

---

## 5. Data Layer (Repository)

Tutti i repository usano il pattern `ChangeNotifier` per aggiornamenti reattivi.

### Storage Adapters
- `LocalStorageAdapter` — Dati non cifrati (preferenze)
- `VaultStorageAdapter` — Dati cifrati (tutto il resto)

### Repository Implementati

**DailyRepository** (`lib/today/daily-repository.ts`)
```
Tasks: listTasks, addTask, updateTask, setTaskDone, deleteTask
Focus: getFocus, setFocus
TimeBlocks: listTimeBlocks, createTimeBlock, updateTimeBlock, deleteTimeBlock
CheckIn: setCheckIn
EnergyActivities: listEnergyActivities
```

**CalendarRepository** (`lib/calendar-repository.ts`)
```
Tipi: event | reminder | note
Colori: blue | green | orange | purple
Campi: id, date, endDate, kind, title, time, color, note, groupId, detail
```

**JournalRepository** (`lib/journal/journal-repository.ts`) — Voci diario giornaliero

**InboxRepository** (`lib/inbox/inbox-repository.ts`) — Quick capture (storage)

---

## 6. Design System

### Font (Google Fonts)
- **Sacramento** (`--font-welcome`) — Testo di benvenuto, stile corsivo
- **Kalam** (`--font-postit`) — Contenuto post-it
- **Caveat** (`--font-caveat`) — Scrittura alternativa
- **Figtree** (`--font-figtree`) — Body, label UI (400–700)

### Palette (8 — tutte provvisorie, in attesa di revisione visiva)

| # | Nome | Colori |
|---|------|--------|
| 1 | Prugna / Corallo | `#581c87 → #be123c` |
| 2 | Notte e lavanda *(default)* | `#1E3A8A → #6D28D9` |
| 3 | Verde / Teal | `#22c55e → #0d9488` |
| 4 | Cremisi / Arancione | `#dc2626 → #f97316` |
| 5 | Navy / Blu | `#1e3a5f → #2563eb` |
| 6 | Viola / Rosso | `#7c3aed → #dc2626` |
| 7 | Oliva / Marrone | `#65a30d → #92400e` |
| 8 | Ardesia / Teal | `#475569 → #0d9488` |

### Token CSS principali

```css
--text-primary: #ffffff
--btn-surface: rgba(255, 255, 255, 0.90)
--btn-label: #1a1a1a
--focus-ring: #ffffff
--focus-ring-bg: rgba(0, 0, 0, 0.40)
--gradient-start / --gradient-end    /* per palette */
--glow-1 / --glow-2 / --glow-3       /* ambient lights */
--app-header-h: 76px (mobile: 64px)
--anim-screen-fade: 350ms
```

### Regole di conformità (da `85a92dc`)
- Pulsanti: 48px altezza, border-radius 24px, 15px padding orizzontale
- Componenti modal: bordi e overlay standardizzati
- Font: solo variabili CSS, nessun valore hardcoded
- Switch: stile da design system

---

## 7. Vault e Crittografia

**Flusso:**
```
PIN utente → Argon2id key derivation → Encrypted master key (AES-GCM, localStorage)
Master key → encrypt/decrypt → Vault storage (tutti i dati utente)
```

**Setup Wizard** (`/setup`)
1. Inserimento PIN (6–9 cifre), conferma, email opzionale
2. Generazione codice di recupero (crypto.getRandomValues)
3. Visualizzazione codice, copia clipboard, verifica salvataggio

**Schermata Sblocco** (`/unlock`)
- Tastiera numerica (1-9, 0, cancella)
- Indicatori celle PIN
- Animazione shake su PIN errato
- Re-entry con codice di recupero (FormModal)

---

## 8. Backend (NestJS)

**Stato**: Solo sorgenti compilati in `dist/`. Il codice sorgente non è nel repo.

**Moduli rilevabili:**
- **Auth Module** — Guard sessioni (CSRF, session), OIDC client, Keycloak token verifier
- **Config Module** — Configurazione da environment
- **Database Module** — Integrazione PostgreSQL
- **Health Module** — Endpoint health check

**Variabili di ambiente attese (`.env.local.example`):**
```
NEXT_PUBLIC_AUTH_CONFIGURED=true
NEXT_PUBLIC_AUTH_LOGIN_URL=/api/auth/login
API_BASE_URL=http://localhost:3001
NEXT_PUBLIC_SHOW_PALETTE_SWITCHER=true
```

---

## 9. Testing

### Infrastruttura
- **Vitest 5.0.5** — Test runner principale
- **@testing-library/react 16.3.3** — Test componenti
- **JSDOM 30.1.3** — Simulazione DOM
- 45+ file di test totali

### Copertura per area

| Area | File di test |
|------|-------------|
| Vault / Crittografia | vault-service, vault-context, vault-crypto, vault-storage-adapter |
| Repository giornaliero | daily-repository, daily-repository-persistence, task-repository |
| Calendario | calendar-repository, calendar-aggregator, calendar-aggregator-dates |
| Blocchi orari | time-blocks, time-block-repository |
| Timer | timer, timer-store |
| Lavagna | note-reducer, note-utils, drag-hook, drag-math |
| Design system | Modal, ConfirmModal, DeleteConfirmModal, FormModal, ActionsModal, IconButton, SegmentedControl, PeriodStepper, AppHeader, VisualTimer |
| Auth/Setup | setup/page, unlock/page |
| Altro | timeline, day-change, shared-repositories, palettes, ExitModal, RadialMenu, Settings |

### Comandi
```bash
npm run test          # Esegui tutti i test
npm run test:watch    # Watch mode
npm run typecheck     # TypeScript type check
npm run test:e2e      # E2E (feature Oggi)
```

---

## 10. Features Implementate

### Oggi (Today) — ✅ Completa
- Focus card: attività principale con timer start/pause
- Now card: ora corrente + quick capture
- Next tasks: preview attività successive
- Day timeline: timeline visuale con blocchi orari, eventi calendario integrati
- Task CRUD: creazione, modifica, completamento, eliminazione, archivio
- Blocchi orari flessibili: validazione vs appuntamenti fissi, gestione sovrapposizioni
- Visual timer: animazione sabbia, preset 10/25/45 min, pause/resume/reset
- Check-in: livello umore/energia giornaliero (1-5)
- Energy activities: attività suggerite in base al check-in
- Day transition: cambio giorno automatico o manuale con preservazione bozze
- Quick capture: input testo rapido
- Integrazione calendario: eventi/promemoria visibili nella timeline

### Calendario — ✅ Funzionale
- Vista mese: griglia con eventi colorati
- Day detail panel: vista espansa singolo giorno
- Timeline panel: lista cronologica con orari
- Creazione eventi: dialog per nuovo evento/promemoria/nota
- Tipi: event, reminder, note con colori (blue, green, orange, purple)
- Multi-day events: supporto tramite campo `endDate`
- Dati demo pre-caricati (fixtures)

### Lavagna (Board) — ✅ Completa
- Post-it draggabili con 5 colori (yellow, pink, mint, blue, peach)
- Layout libero e griglia
- Creazione, modifica, eliminazione note
- Associazione data calendario
- Persistenza in vault cifrato

### Impostazioni — ✅ Completa
- Selezione palette (8 temi)
- Toggle visual effects
- Timer auto-lock (1, 5, 30 min o mai)
- Info utente e logout

### Vault / Auth — ✅ Completo
- Google OAuth (NextAuth)
- Setup wizard con PIN Argon2id + recovery code
- Sblocco con tastiera numerica
- Cifratura AES-GCM di tutti i dati

---

## 11. Features in Corso / Da Implementare

### TODO nel codice

| File | Riga | Descrizione |
|------|------|-------------|
| `TodayItemModal.tsx` | ~195 | Implementare "Sposta in Lavagna" (da blocco orario a post-it) |
| `TodayItemModal.tsx` | ~195 | Implementare "Ripianifica" per i promemoria |
| `TodayView.tsx` | ~180 | Decisione sulla persistenza dati (attualmente solo in-memory per alcune entità) |

### Sezioni non ancora implementate
- **Inbox** — Rotta attiva, mostra `SectionPlaceholder`
- **Quaderno (Notebook)** — Rotta attiva, mostra `SectionPlaceholder`
- **Esercizi** — Rotta attiva, mostra `SectionPlaceholder`

### Decisioni aperte
- **Palette finali**: tutte e 8 marcate `provisional: true` in `lib/palettes.ts`, in attesa di revisione visiva
- **Verifica contrasto**: palette 1 (Prugna/Corallo), 4 (Cremisi/Arancione), 7 (Oliva/Marrone) necessitano revisione accessibilità
- **Sync cloud**: tutti i dati sono locali (localStorage cifrato), nessun backup/sync server
- **Backend attivo**: il backend NestJS non è attualmente integrato con il frontend Next.js

---

## 12. Git History — Attività Recente

| Commit | Messaggio | Area |
|--------|-----------|------|
| `c8b93a8` | feat(ui): changed CalendarView style | Calendario |
| `c8c5a70` | feat(ui): refactor calendar integration | Calendario ↔ Oggi |
| `85a92dc` | fix(ui): design system compliance | Design system globale |
| `66f453c` | feat(ui): refactor header in today page | AppHeader |
| `bc8dfd7` | feat(ui): dynamic task card in today page | Task card |
| `353760a` | feat(ui): timer style refactor | VisualTimer |
| `75c72dc` | (timer refactor) | VisualTimer |
| `b295806` | (timer refactor) | VisualTimer |
| `54c4a59` | (timer refactor + test) | VisualTimer |
| `5e92dfa` | fix(ui): refactor modal's style in today's page | Modali |
| `326993f` | refactor(ui): today's page refactor | TodayView estratto |
| `559db99` | Merge `refactor/codebase-quality` | Qualità codebase |

**Focus recente (ultimi ~20 commit):** refactoring UI, conformità design system, integrazione calendario con Today, animazione timer.

---

## 13. Metriche e Qualità

- **~53 componenti React** (design system + sezioni)
- **45+ file di test**
- **TypeScript strict mode** attivo, copertura completa
- **~6.200 righe CSS** totali
  - `globals.css`: 3.909 righe
  - `Modal.module.css`: 524 righe
  - `Settings.module.css`: 332 righe
  - `AppHeader.module.css`: 214 righe

### Convenzioni di codice
- Componenti: PascalCase
- Utilities: camelCase
- Hooks: prefisso `use*`
- Tipi: PascalCase
- Costanti: UPPER_SNAKE_CASE
- Nomi file/classi/branch: **inglese** (stringhe UI: italiano)
- Error handling: Result types (`{ ok: true; ... } | { ok: false; error: ... }`)

---

*Fine del resoconto — aggiornato al 2026-12-04*
