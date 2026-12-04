# Æra — Analisi di Fattibilità Architetturale: Workspace & Pocket

**Data:** 2026-12-04  
**Versione codebase analizzata:** `c8b93a8` (branch `dev`)  
**Produzione:** `https://aera-roan.vercel.app`

> Questo documento è di sola lettura. Nessun file è stato modificato durante l'analisi.

---

## A. Executive Summary

L'architettura attuale di Æra è **compatibile con l'introduzione di Workspace e Pocket**, ma richiede interventi mirati prima di poter procedere con lo sviluppo.

### Giudizio generale

| Dimensione | Stato |
|---|---|
| Provider tree (auth, vault, preferenze) | Già condivisibile senza modifiche |
| Repository e storage layer | Già condivisibili senza modifiche |
| Design system e palette | Già pronto per entrambe le shell |
| AppShell e RadialMenu | Necessitano aggiornamenti |
| Esperienza Pocket (PocketShell) | Da creare da zero |
| BudgetRepository | Da creare da zero |
| Voice Capture (InboxRepository) | Estensione leggera necessaria |
| PWA (manifest, shortcuts) | Da creare da zero |
| RadialMenu con 7 voci | Modifica alla geometria richiesta |

### Rischi principali

1. **Nessun sistema di selezione dell'esperienza** esiste: va introdotto con attenzione a SSR e hydration.
2. **Il RadialMenu è progettato per 6 voci fisse**: aggiungere Budget richiede di aggiornare `constants.ts` e la geometria CSS.
3. **InboxRepository non ha campi audio**: la voce va trascritta lato client e salvata come testo (compatibile con la scelta progettuale).
4. **Nessun manifest PWA** esiste: i shortcut non sono disponibili finché non viene creato.
5. **Il conflitto tra il breakpoint radiale a 500px e la soglia Pocket a 768px** va risolto in modo coerente.

### Conclusion

Æra è pronta per la separazione. L'effort è stimabile in **tre fasi incrementali** (Experience Resolver → PocketShell → feature Pocket) senza stravolgere l'architettura esistente. I componenti Workspace non richiedono regressioni se si adotta la soluzione raccomandata (Soluzione B con elementi di C).

---

## B. Architettura Attuale Verificata

### B.1 Provider Tree

**File:** `frontend/app/providers.tsx`

```
SessionProvider (next-auth/react)
└── VaultProvider
    └── AppGate
        └── PreferencesProvider
            └── {children}
```

**AppGate** (`frontend/lib/vault/vault-context.tsx`, righe 113–150) esegue i redirect basati esclusivamente su stato di autenticazione e vault, non su viewport.

Regole di redirect:
- `authStatus === 'loading'` → `GateScreen` (gradient loader)
- `!session` → `/login` (escluse `/login` e `/privacy`)
- `vault.status === 'uninitialized'` → `/setup`
- `vault.status === 'locked'` → `/unlock`
- `vault.status === 'unlocked' && session` → app renderizzata

Questa logica è **viewport-agnostica** e compatibile con entrambe le shell.

### B.2 VaultContext

**File:** `frontend/lib/vault/vault-context.tsx`

**Stati della macchina:**
- `{ status: 'uninitialized' }` — primo avvio, nessun PIN impostato
- `{ status: 'locked'; pinLength: number }` — PIN impostato, vault bloccato
- `{ status: 'unlocked'; adapter: VaultStorageAdapter }` — vault aperto, storage cifrato disponibile

**Adapter come singleton globale:** `frontend/lib/store.ts`
- `setStorageAdapter(adapter)` chiamato dopo l'unlock
- `getStorageAdapter()` restituisce `_adapter ?? _fallback` (fallback: `LocalStorageAdapter`)
- Tutti i repository accedono all'adapter tramite `getStorageAdapter()`, non tramite injection diretta
- **Conseguenza:** Workspace e Pocket condivideranno automaticamente lo stesso adapter senza modifiche

### B.3 PreferencesContext

**File:** `frontend/lib/PreferencesContext.tsx`

Interfaccia:
```typescript
interface Preferences {
  paletteId:       number         // 1–8
  visualEffects:   boolean
  autoLockMinutes: 1 | 5 | 30 | null
}
```

- Storage: `localStorage` non cifrato (`doodlelab:preferences:v1`)
- CSS property `data-palette` applicata al `<html>` a ogni modifica
- Condivisa automaticamente tra qualsiasi shell che viva sotto `PreferencesProvider`

### B.4 ChangeNotifier

**File:** `frontend/lib/store.ts`, righe 8–27

```typescript
export class ChangeNotifier {
  private listeners = new Set<() => void>()
  private _version  = 0
  subscribe = (l: () => void) => { this.listeners.add(l); return () => this.listeners.delete(l) }
  protected notify() { this._version++; for (const l of this.listeners) l() }
}
```

- Supporta N subscriber simultanei tramite `Set`
- Ogni `subscribe()` restituisce una funzione di cleanup (compatibile con `useEffect`)
- Tutti i repository (`InboxRepository`, `CalendarRepository`, `DailyRepository`, ecc.) estendono `ChangeNotifier`
- **Pocket e Workspace possono sottoscriversi allo stesso repository indipendentemente**

### B.5 AppShell e RadialMenu

**File:** `frontend/components/AppShell.tsx`

`AppShell` gestisce lo stato `'MENU_OPEN' | 'MENU_CLOSED'`. Non contiene logica responsive, non effettua redirect, non sa nulla della dimensione dello schermo.

**File:** `frontend/lib/constants.ts`

```typescript
export const RING_RADIUS_PX    = 172
export const OPEN_STAGGER_MS   = 40
export const CLOSE_STAGGER_MS  = 25
```

6 voci con angoli fissi (60° di spaziatura):

| Voce | Angolo |
|---|---|
| today | 0° |
| calendar | 60° |
| board | 120° |
| inbox | 180° |
| notebook | 240° |
| exercises | 300° |

**File:** `frontend/components/RadialMenu.module.css`

- **Breakpoint radiale:** `@media (max-width: 499px)` → layout lineare 2 colonne
- **Voci (radiale):** 112×112px
- **Pulsante centrale:** 88×88px
- **Voci (fallback lineare):** 160×52px

La struttura è **hardcoded per 6 voci**. Aggiungere una settima richiede modifiche a `constants.ts` e potenzialmente alla geometria CSS.

### B.6 CSS Breakpoints Esistenti

Da `frontend/app/globals.css`:

| Breakpoint | Effetto |
|---|---|
| `max-width: 499px` | `--app-header-h: 64px`, menu fallback lineare |
| `max-width: 480px` | Aggiustamenti today/calendar |
| `max-width: 700px` | Aggiustamenti today |
| `max-width: 768px` | Aggiustamenti board |
| `max-width: 860px` | Aggiustamenti today |
| `max-width: 960px` | Aggiustamenti calendar (min-width) |
| `pointer: coarse` | Touch device adjustments |

Non esiste un breakpoint esplicito per la separazione Workspace/Pocket.

### B.7 InboxRepository

**File:** `frontend/lib/inbox/inbox-repository.ts`

```typescript
export interface InboxItem {
  id:        string
  text:      string    // testo trascritto
  source:    string    // sezione di origine (es. 'oggi')
  createdAt: number
}
```

- **Nessun campo audio.** La trascrizione vocale deve avvenire lato client prima del salvataggio.
- Storage: `VaultStorageAdapter` (cifrato), chiave `doodlelab:inbox:v1`
- Metodi: `capture`, `list`, `updateItem`, `deleteItem`
- **Compatible con voice capture** purché il testo trascritto arrivi prima del salvataggio.

### B.8 PWA

**Verificato:** Nessun `manifest.ts`, nessuna dipendenza `next-pwa` o equivalente.

La viewport è configurata con `viewportFit: 'cover'` e supporto safe-area (`frontend/app/layout.tsx`).

L'app **non è installabile** come PWA allo stato attuale.

### B.9 Routing

Rotte esistenti (`frontend/app/`):

```
/              Home + AppShell
/today         Oggi
/calendar      Calendario
/board         Lavagna
/board/[id]    Dettaglio nota
/inbox         Placeholder
/notebook      Placeholder
/exercises     Placeholder
/settings      Impostazioni
/setup         Setup vault
/unlock        Sblocco vault
/login         Google OAuth
/privacy       Informativa
```

Nessun middleware (`middleware.ts`) trovato. I redirect auth sono gestiti da `AppGate` lato client.

---

## C. Compatibilità Workspace/Pocket

### Già compatibili (nessuna modifica necessaria)

| Componente | Motivo |
|---|---|
| `SessionProvider` | Viewport-agnostico per definizione |
| `VaultProvider` / `VaultContext` | Gestisce stati indipendentemente dal layout |
| `AppGate` | Redirect basati solo su auth/vault, non su viewport |
| `PreferencesProvider` | Applica CSS globali su `<html>`, condivisi da qualsiasi shell |
| `ChangeNotifier` | Supporta N subscriber; Workspace e Pocket possono coesistere |
| `getStorageAdapter()` | Singleton globale in `store.ts`, condiviso automaticamente |
| `InboxRepository` | Accettabile per voice capture (testo trascritto) |
| `CalendarRepository` | Nessuna dipendenza dalla shell |
| `DailyRepository` | Nessuna dipendenza dalla shell |
| Design system (Modal, IconButton, SegmentedControl) | CSS Modules e token condivisibili |
| Palette (`lib/palettes.ts`) | CSS variables applicati globalmente |
| Token CSS (`globals.css`) | Già applicati al `<html>`, disponibili in entrambe le shell |
| `AppHeader` | Touch target 44px, safe-area, già mobile-ready |

### Richiedono modifiche o creazione

| Componente | Intervento richiesto |
|---|---|
| `AppShell` | Nessuna modifica; diventa `WorkspaceShell` per chiarezza |
| `RadialMenu` / `constants.ts` | Aggiungere la settima voce (Budget) e ricalcolare la geometria |
| Experience Resolver | Da creare: `useExperienceMode` hook |
| `PocketShell` | Da creare da zero |
| Routing Pocket | Nuove rotte: `/capture/expense`, `/capture/voice` |
| `BudgetRepository` | Da creare da zero |
| PWA manifest | Da creare: `frontend/app/manifest.ts` |
| `InboxItem.source` | Aggiungere valore `'pocket-voice'` come stringa costante (non campo nuovo) |
| AppGate | Aggiungere `/capture/*` tra le rotte exempt dall'app navigation |

---

## D. Matrice delle Incompatibilità

| ID | Gravità | Componente | Comportamento attuale | Comportamento desiderato | Problema | Soluzione proposta | Rischio | Test |
|---|---|---|---|---|---|---|---|---|
| **I-01** | **Alta** | `AppShell.tsx` / routing | Nessuna selezione esperienza; tutto vive in una sola shell | Pocket sotto 768px, Workspace sopra | Mancanza di un experience resolver | Introdurre `useExperienceMode` hook con SSR-safe default (`workspace`) e `window.matchMedia` per hydration | Layout shift al caricamento se default SSR sbagliato | Render Pocket a 767px, Workspace a 768px; verificare assenza di layout shift |
| **I-02** | **Alta** | `constants.ts` / `RadialMenu` | 6 voci fisse a 60° (`RING_RADIUS_PX = 172`) | 7 voci (aggiunta Budget) | Angoli e count hardcoded; aggiungere una voce richiede modifica alla costante e al CSS | Aggiornare `MENU_ITEMS` in `constants.ts` a 7 items con 51.43° di spaziatura; verificare che CSS non abbia nth-child hardcoded | Regressione visiva sul menu esistente | Test visivo su tutti i viewport; test delle animazioni stagger con 7 item |
| **I-03** | **Media** | `RadialMenu.module.css` | Fallback lineare a `max-width: 499px` | Pocket a 768px; fallback lineare non necessario nel range 500–768px | Il radial menu è visibile tra 500px e 768px ma Pocket dovrebbe essere attivo | Se Workspace è limitato a 768px+, il fallback lineare a 499px diventa dead code. Rimuovere o allineare la soglia | Nessuno se Pocket è sempre attivo sotto 768px | Verificare che il menu radiale non appaia mai in Pocket mode |
| **I-04** | **Media** | `lib/inbox/inbox-repository.ts` | `InboxItem.source` è una stringa libera | Voice notes di Pocket devono arrivare in Inbox con distinzione di origine | Nessun campo dedicato per la trascrizione vocale o la fonte Pocket | Usare `source: 'pocket-voice'` come convenzione; nessun campo strutturale aggiuntivo richiesto se l'app non filtra per sorgente | Nessuna regressione; aggiunta puramente additiva | Verifica che `capture(text, 'pocket-voice')` funzioni; test che l'item appaia in `/inbox` |
| **I-05** | **Alta** | Nessun `manifest.ts` | App non installabile | PWA installabile con shortcuts a `/capture/expense` e `/capture/voice` | File manifest mancante | Creare `frontend/app/manifest.ts` con Next.js 15 metadata API | Nessuna regressione sull'app esistente | Verifica installabilità su Android Chrome e iOS Safari (con limitazioni note) |
| **I-06** | **Bloccante** | `BudgetRepository` | Non esiste | Pocket deve salvare spese; Workspace deve leggere movimenti | Dominio Budget completamente assente | Creare `lib/budget/budget-repository.ts` con `BudgetEntry` model; storage su `VaultStorageAdapter` | Nessuna regressione (feature nuova) | Test unitari su CRUD movimenti; test di persistenza cifrata |
| **I-07** | **Media** | `AppGate` / routing | Rotte Workspace accessibili da qualsiasi viewport | `/calendar`, `/board` mostrano interfaccia illeggibile su viewprot piccolo | Nessun guard di viewport nelle rotte | Aggiungere un componente `WorkspaceOnly` che mostra un avviso su viewport <768px per le rotte Workspace (non è una restrizione auth) | Nessuna regressione sull'auth | Test che `/calendar` su 767px mostri l'avviso; test che auth non sia influenzata |
| **I-08** | **Bassa** | `lib/store.ts` | `VaultStorageAdapter` è un singleton globale | Due shell montate contemporaneamente potrebbero avere cache separati | In teoria non si monta mai due shell contemporaneamente, ma il cache dell'adapter è in-memory | Garantire che non esistano due shell montate simultaneamente; Experience Resolver deve smontare la shell inattiva | Perdita di dati in-memory se le due shell coesistono (improbabile con il design proposto) | Test che il cambio di modalità non lasci dati non salvati |
| **I-09** | **Bassa** | Test suite esistente | Nessun test che simula viewport <768px o `matchMedia` | Experience Resolver deve essere testato a varie larghezze | Test non coprono responsive switching | Aggiungere mock di `window.matchMedia` e `ResizeObserver` nei setup di test | Nessuna regressione sui test esistenti | Vedi Piano dei Test (Sezione L) |
| **I-10** | **Non verificabile** | Web Speech API / microfono | Non implementato | Voice Capture richiede accesso al microfono con trascrizione | Comportamento variabile tra browser mobili; iOS Safari ha limitazioni sul microfono in PWA | Verificare supporto `SpeechRecognition` / `webkitSpeechRecognition`; prevedere fallback testuale esplicito | App non utilizzabile su browser che non supportano l'API | Test cross-browser su Chrome Android, Safari iOS, Firefox |
| **I-11** | **Non verificabile** | Backend NestJS (`backend/dist/`) | Compilato, sorgenti non presenti nel repo | Nessun backend integration previsto per Pocket/Workspace nella fase attuale | Non è possibile verificare l'API | Nessuna azione in questa fase; tutto è client-side | — | — |

---

## E. Confronto delle Alternative Architetturali

### Soluzione A — AppShell Adattivo

**Descrizione:** Un'unica shell che cambia navigazione e contenuti in base alla viewport tramite CSS e logica condizionale.

```
AppShell
├── [mobile] PocketNav (CSS: display block below 768px)
├── [desktop] RadialMenu (CSS: display block above 768px)
├── [mobile] PocketHome
└── [desktop] WorkspaceContent
```

| Aspetto | Valutazione |
|---|---|
| Complessità | Alta: la shell gestisce due layout molto diversi |
| Manutenibilità | Bassa: logica di navigazione interleaved |
| Riuso del codice | Alto: tutto in un file |
| Compatibilità routing | Problematica: stessi path, rendering diverso |
| SSR/hydration | Problematica: lo stato CSS non è noto a SSR |
| Prestazioni | Bassa: tutti i componenti Workspace caricati anche su Pocket |
| Gestione stato | Complessa: il context di navigazione Workspace interferisce con Pocket |
| Testabilità | Difficile: test dipendenti da viewport simulation |
| Rischio regressioni | Alto: modifica la shell esistente |

**Raccomandazione:** Sconsigliata. Mescola due esperienze con responsabilità opposte in un unico componente.

---

### Soluzione B — Shell Separate

**Descrizione:** `WorkspaceShell` (attuale `AppShell`) e `PocketShell` (nuovo componente). I provider rimangono condivisi e invariati. Un Experience Resolver seleziona quale shell montare.

```
Providers (invariati)
└── ExperienceResolver
    ├── WorkspaceShell   (viewport ≥ 768px)
    │   └── RadialMenu, Today, Calendar, Board, ...
    └── PocketShell      (viewport < 768px)
        └── PocketHome, ExpenseCapture, VoiceCapture
```

| Aspetto | Valutazione |
|---|---|
| Complessità | Media: due shell indipendenti con interfacce chiare |
| Manutenibilità | Alta: ogni shell ha responsabilità propria |
| Riuso del codice | Alto: provider, repository, design system condivisi |
| Compatibilità routing | Buona: rotte Pocket distinte (`/capture/*`) |
| SSR/hydration | Gestibile con default SSR `workspace` e hydration controllata |
| Prestazioni | Buona: code splitting per shell tramite dynamic import |
| Gestione stato | Pulita: i provider condivisi non dipendono dalla shell attiva |
| Testabilità | Alta: ogni shell testabile indipendentemente |
| Rischio regressioni | Basso: `AppShell` invariato, `PocketShell` è codice nuovo |

**Raccomandazione:** Preferita.

---

### Soluzione C — Route Groups Next.js

**Descrizione:** Due route groups Next.js — `(workspace)` e `(pocket)` — ciascuno con layout separato.

```
app/
├── (workspace)/
│   ├── layout.tsx  → WorkspaceShell
│   └── today/, calendar/, board/, ...
├── (pocket)/
│   ├── layout.tsx  → PocketShell
│   └── capture/expense/, capture/voice/
└── layout.tsx  → Providers condivisi
```

| Aspetto | Valutazione |
|---|---|
| Complessità | Media: Next.js gestisce i layout automaticamente per rotta |
| Manutenibilità | Alta: separazione netta a livello di file system |
| Riuso del codice | Buono: root layout condivide i provider |
| Compatibilità routing | Ottima per rotte Pocket; problematica per rotte condivise (es. `/budget`) |
| SSR/hydration | **Critica:** i route groups non selezionano il layout in base alla viewport. Il server serve sempre il layout del gruppo corrispondente alla rotta, non alla larghezza del client. |
| Prestazioni | Ottima: Next.js code-splits automaticamente per route group |
| Gestione stato | Pulita per le rotte proprie del gruppo; complessa per rotte condivise |
| Testabilità | Alta per rotte proprie del gruppo |
| Rischio regressioni | Medio: richiede di spostare rotte esistenti in un gruppo |

**Limite critico:** Se un utente con tablet apre `/capture/expense` via link diretto, Next.js servirà il layout `(pocket)`. Se lo stesso utente ha un viewport da 1024px, il layout Pocket sarà forzato anche su desktop. Il cambio di layout a viewport avviene comunque lato client. I route groups risolvono la separazione del codice ma **non la selezione dell'esperienza**.

**Raccomandazione:** Utile per le rotte Pocket-only (`/capture/*`), non sufficiente come strategia primaria.

---

### Soluzione Raccomandata: B + C (Ibrida)

**Strategia:**
1. **Soluzione B** per la separazione delle shell: `WorkspaceShell` (invariato) + `PocketShell` (nuovo).
2. **Route groups C** per le rotte Pocket-only (`/capture/expense`, `/capture/voice`), che non esistono in Workspace.
3. **Experience Resolver** lato client per il cambio dinamico di shell sulle rotte condivise.
4. **Rotte condivise** (`/budget`, `/settings`, `/unlock`, `/login`) renderizzano contenuto differente in base alla shell attiva.

**Vantaggi dell'approccio ibrido:**
- Nessuna modifica ai provider esistenti.
- `AppShell` non viene toccato durante lo sviluppo di Pocket.
- Code splitting naturale per le rotte Pocket.
- Il resolver ha un'unica responsabilità: scegliere la shell, non gestire il contenuto.

---

## F. Architettura Raccomandata

### F.1 Diagramma dei Componenti

```
frontend/app/layout.tsx
└── Providers
    ├── SessionProvider
    ├── VaultProvider
    │   └── AppGate
    │       └── PreferencesProvider
    │           └── ExperienceResolver          ← nuovo
    │               ├── WorkspaceShell          ← attuale AppShell (rinominato)
    │               │   ├── RadialMenu (7 voci)
    │               │   ├── /today
    │               │   ├── /calendar
    │               │   ├── /board
    │               │   ├── /inbox
    │               │   ├── /notebook
    │               │   ├── /exercises
    │               │   └── /budget (dashboard)
    │               └── PocketShell             ← nuovo
    │                   ├── PocketHome
    │                   ├── /capture/expense
    │                   └── /capture/voice
    │
    └── Rotte condivise (nessuna shell specifica)
        ├── /login
        ├── /setup
        ├── /unlock
        ├── /settings
        └── /privacy
```

### F.2 Experience Resolver

**Proposta:** `frontend/lib/hooks/use-experience-mode.ts`

```typescript
export type ExperienceMode = 'pocket' | 'workspace-compact' | 'workspace-full'

export function useExperienceMode(): ExperienceMode {
  // Default SSR-safe: 'workspace-full' (evita hydration mismatch)
  const [mode, setMode] = useState<ExperienceMode>('workspace-full')

  useEffect(() => {
    const query768 = window.matchMedia('(max-width: 767px)')
    const query1024 = window.matchMedia('(max-width: 1023px)')

    const update = () => {
      if (query768.matches)       setMode('pocket')
      else if (query1024.matches) setMode('workspace-compact')
      else                         setMode('workspace-full')
    }

    update()
    query768.addEventListener('change', update)
    query1024.addEventListener('change', update)
    return () => {
      query768.removeEventListener('change', update)
      query1024.removeEventListener('change', update)
    }
  }, [])

  return mode
}
```

**Note critiche:**
- Il default `'workspace-full'` lato server evita hydration mismatch. L'app mostrerà brevemente il Workspace, poi si aggiornerà in Pocket se necessario. Per minimizzare il flash, la shell Pocket può essere prerendrata con `opacity: 0` e resa visibile solo dopo il primo render client.
- In alternativa, usare `suppressHydrationWarning` sul contenitore della shell se il flash è inaccettabile.
- Non usare Context se il mode viene letto solo da `ExperienceResolver`; un hook locale è sufficiente.
- Se il mode deve essere accessibile da componenti profondi (es. per aggiungere un pulsante "Apri in Workspace"), wrappare in Context con un solo provider sopra `ExperienceResolver`.

### F.3 PocketShell

**File:** `frontend/components/PocketShell.tsx`

Componente indipendente da `AppShell`. Non include `RadialMenu`. Struttura proposta:

```
PocketShell
├── SafeArea wrapper (safe-area-inset-*)
├── PocketHeader (æra logotype + settings icon)
├── PocketHome
│   ├── ActionCard "Registra una spesa" → /capture/expense
│   └── ActionCard "Cattura un pensiero" → /capture/voice
└── PocketNav (bottom nav minimale, opzionale)
```

Nessuna dipendenza da `constants.ts` (geometria radiale). Usa il design system (IconButton, Modal, font variables, palette tokens).

### F.4 Organizzazione delle Rotte

```
app/
├── layout.tsx                    ← root layout (providers + experience resolver)
├── page.tsx                      ← home (WorkspaceShell)
├── today/page.tsx                ← Workspace
├── calendar/page.tsx             ← Workspace
├── board/page.tsx                ← Workspace
├── board/[id]/page.tsx           ← Workspace
├── inbox/page.tsx                ← Workspace
├── notebook/page.tsx             ← Workspace
├── exercises/page.tsx            ← Workspace
├── budget/page.tsx               ← Shared (Workspace: dashboard; Pocket: redirect a /capture/expense)
├── capture/
│   ├── expense/page.tsx          ← Pocket-only
│   └── voice/page.tsx            ← Pocket-only
├── settings/page.tsx             ← Shared
├── setup/page.tsx                ← Shared
├── unlock/page.tsx               ← Shared
├── login/page.tsx                ← Shared
└── privacy/page.tsx              ← Shared
```

---

## G. Breakpoint e Dispositivi

### G.1 Proposta Breakpoint

| Larghezza viewport | Modalità | Motivazione |
|---|---|---|
| < 768px | Æra Pocket | Il calendario 7 colonne ha celle di ~109px a 768px; sotto è inutilizzabile. Il board con `minmax(200px, 1fr)` collassa a colonna singola. Il menu radiale a 172px di raggio necessita ~400px di spazio effettivo ma diventa scomodo. |
| 768–1023px | Workspace Compact | Calendario leggibile, board funzionale, menu radiale presente ma spazio limitato. |
| ≥ 1024px | Workspace Full | Spazio sufficiente per layout completo con sidebar o split view. |

### G.2 Analisi delle Soglie Effettive

**Calendario (7 colonne):**
- A 768px: colonne ≈ 109px (con `16px` padding laterale = `736px / 7 ≈ 105px`). Usabile ma compatto.
- A 600px: colonne ≈ 85px. Difficile leggere i titoli degli eventi.
- **Soglia minima per Workspace:** 768px è corretta per il calendario.

**Board (grid `minmax(200px, 1fr)`):**
- A 768px: due colonne da 200px+ sono possibili.
- A 400px: una sola colonna. Funzionale ma non l'esperienza ideale.
- **Soglia:** Il board funziona anche sotto 768px, ma Pocket è più appropriata.

**RadialMenu (172px ring, 112px item):**
- Spazio necessario: `2 × (172 + 56) = 456px` di diametro minimo.
- A 500px la radiale è visibile; sotto va in fallback lineare.
- **Con Pocket a 768px**, il fallback lineare del radiale a 499px diventa un artefatto irraggiungibile (Pocket è già attivo). Il breakpoint radiale a 499px diventa dead code e può essere rimosso o ignorato.

**Modal (`max-width: calc(100vw - 32px)`):**
- Responsiva fino a qualsiasi larghezza. Nessun problema.

**AppHeader:**
- Già mobile-ready a 64px sotto 500px, 76px sopra.
- Compatibile con Pocket senza modifiche.

### G.3 Dispositivi Pieghevoli

**Comportamento proposto:**

| Scenario | Comportamento |
|---|---|
| Dispositivo chiuso (es. 390px) | Pocket |
| Dispositivo aperto (es. 884px) | Workspace Compact |
| Rotazione landscape (es. 844×390) | Verifica lato lungo: se ≥ 768px, Workspace; altrimenti Pocket |
| Split-screen tablet (es. 50% di 1024px = 512px) | Workspace Compact se ≥ 768px; Pocket altrimenti |

**Implementazione:**

`useExperienceMode` usa `window.matchMedia` con listener su `change`. Questo cattura automaticamente:
- Apertura/chiusura del pieghevole (resize dell'area utile)
- Rotazione del dispositivo
- Ridimensionamento finestra browser
- Split-screen (la viewport cambia)

**Viewport Segments API:** Non necessaria per questa funzionalità. Utile solo se si vuole rilevare la cerniera e usarla come separatore visivo. Non la si introduce come dipendenza obbligatoria.

**Safe-area insets:** Già gestiti in `globals.css` e `AppHeader.module.css` tramite `env(safe-area-inset-*)`. PocketShell deve fare lo stesso.

**Comportamento durante una compilazione:**

Se il viewport cambia mentre l'utente sta compilando un form (es. importo di una spesa):
1. Il form è nel DOM di `PocketShell`.
2. `useExperienceMode` aggiorna il mode.
3. Se la nuova shell smonta `PocketShell`, il form viene distrutto.
4. **Rischio: perdita silenziosa del dato in compilazione.**

**Comportamento di sicurezza proposto:** Quando il mode cambia durante una sessione di input attiva, ritardare il remount della shell fino a che il form non sia concluso o annullato esplicitamente. Implementare con un ref `isDirty` passato verso ExperienceResolver. I dettagli di implementazione sono da definire in sede di progettazione.

---

## H. Routing e Navigazione

### H.1 Rotte Budget: una o due?

**Opzione 1 — Rotta unificata `/budget`:**
- Workspace: dashboard completa.
- Pocket: redirect automatico a `/capture/expense`.
- Pro: un solo URL, deep linking semplice.
- Contro: logica di redirect condizionale lato client nella rotta `/budget`.

**Opzione 2 — Rotte separate `/budget` + `/capture/expense`:**
- `/budget` → Workspace-only (mostra "schermo troppo piccolo" se viewport < 768px).
- `/capture/expense` → Pocket-only (accessibile anche da Workspace come shortcut).
- Pro: separazione netta, testabilità migliore.
- Contro: due URL per la funzione di registrazione.

**Raccomandazione:** **Opzione 2.** La dashboard Budget è concettualmente diversa dalla cattura rapida. Mantenere URL distinti li rende testabili indipendentemente e chiari nel browser history. I PWA shortcut puntano a `/capture/expense` direttamente.

### H.2 Rotte Capture

```
/capture/expense   → ExpenseCapture (Pocket)
/capture/voice     → VoiceCapture (Pocket)
```

Accessibili anche da Workspace (es. tramite link condiviso, PWA shortcut). Se aperte da un viewport Workspace, renderizzano nel contesto di `PocketShell` (ExperienceResolver non dipende dalla rotta, dipende dalla viewport). Questo è il comportamento corretto: un utente con tablet può usare la cattura rapida.

### H.3 Accesso a Rotte Workspace da Pocket

Se un utente in modalità Pocket naviga direttamente a `/calendar`:

**Componente proposto: `WorkspaceOnly`**

```tsx
export function WorkspaceOnly({ children }: { children: React.ReactNode }) {
  const mode = useExperienceMode()
  if (mode === 'pocket') {
    return <SmallScreenNotice targetPath="/calendar" />
  }
  return <>{children}</>
}
```

- `SmallScreenNotice` mostra un messaggio chiaro e un link alla Pocket home.
- Non è una restrizione auth. Non modifica le regole di autenticazione.
- La rotta rimane accessibile se il viewport cambia (resize → Workspace → contenuto visibile).

### H.4 Rotte di Servizio da Pocket

Le seguenti rotte devono funzionare senza limitazioni su qualsiasi viewport:

```
/login    /setup    /unlock    /settings    /privacy
```

**Verificato:** `AppGate` gestisce questi path in modo viewport-agnostico.  
**`/settings`** in Pocket dovrebbe mostrare opzioni rilevanti (palette, effetti visivi, auto-lock). Può condividere il componente `Settings.tsx` esistente con layout adattivo, oppure avere un subset semplificato. Da decidere (vedi Sezione N).

### H.5 Browser History e Deep Linking

- I path `/capture/expense` e `/capture/voice` sono navigabili via URL diretto.
- Il pulsante back in Pocket porta alla home Pocket (`/`) o alla schermata precedente.
- Se un utente arriva a `/capture/voice` da un PWA shortcut con vault bloccato, AppGate redirige a `/unlock` e poi torna a `/capture/voice` (se il redirect loop è implementato correttamente).

**Da verificare durante l'implementazione:** Il comportamento del redirect con `callbackUrl` su vault lock/unlock.

---

## I. Vault, Sicurezza e Persistenza

### I.1 Condivisione del Vault

Non esiste un rischio di duplicazione del vault. L'architettura con `getStorageAdapter()` in `store.ts` garantisce un punto di accesso singolo per tutti i repository, indipendentemente dalla shell attiva.

**Flusso confermato:**
1. `VaultProvider` sblocca il vault e chiama `setStorageAdapter(adapter)`.
2. Tutti i repository (`InboxRepository`, `BudgetRepository`, ecc.) chiamano `getStorageAdapter()`.
3. Pocket e Workspace leggono e scrivono tramite lo stesso adapter cifrato.

### I.2 Quick Capture con Vault Bloccato

**Scenario:** Un utente apre l'app da uno shortcut PWA `/capture/expense` con il vault bloccato.

**Comportamento attuale:** AppGate redirige a `/unlock` → utente inserisce PIN → vault aperto → redirect a `/capture/expense`.

**Compatibilità:** Il flusso è già corretto. Non serve modificare il vault o AppGate. L'unica verifica richiesta è che AppGate non consideri `/capture/*` tra le rotte exempt dall'auth (non deve permettere scrittura non autenticata).

**Non è desiderabile** permettere la cattura con vault bloccato: i dati non potrebbero essere cifrati. Se la velocità di accesso è una priorità futura, è una decisione separata che richiede un'analisi di sicurezza dedicata.

### I.3 Voice Capture e Persistenza Audio

**Requisito progettuale:** Non conservare permanentemente l'audio.

**Implementazione proposta:**

1. `SpeechRecognition` / `webkitSpeechRecognition` (Web Speech API, browser-side) trascrive in real-time.
2. Solo il testo trascritto viene passato a `InboxRepository.capture(text, 'pocket-voice')`.
3. L'audio non viene mai salvato su localStorage, vault, o server.

**Verifica:** `InboxItem` non ha campi audio. Questa scelta è già strutturalmente implementata (nessun campo da rimuovere).

**Rischio Web Speech API:** L'API non è disponibile su Firefox (desktop o mobile) e ha comportamento variabile su iOS Safari. Il componente `VoiceCapture` deve prevedere:
- Rilevamento del supporto (`'SpeechRecognition' in window || 'webkitSpeechRecognition' in window`).
- Fallback: input testuale diretto se l'API non è disponibile.
- Messaggio chiaro all'utente se il microfono non è accessibile.

### I.4 Expense Capture e BudgetRepository

La spesa viene salvata dal `BudgetRepository` nella `VaultStorageAdapter` (cifrata, namespace utente).

Il `BudgetEntry` model (da definire in design) deve includere almeno:
- `id: string`
- `amount: number`
- `currency: string` (default dal locale)
- `date: string` (YYYY-MM-DD, precompilato con oggi)
- `category?: string`
- `note?: string`
- `source: 'pocket-manual' | 'pocket-scan' | 'workspace'`
- `createdAt: number`

La scansione dello scontrino (fotocamera) è una feature separata che richiede OCR o integrazione esterna. Non fa parte della prima versione.

### I.5 Cambio Modalità con Dati Non Salvati

**Scenario critico:** L'utente sta compilando l'importo di una spesa e il dispositivo viene aperto (resize → Workspace).

**Rischio:** Il remount della shell distrugge il form e il dato parzialmente inserito.

**Comportamento di sicurezza minimo:**
- L'ExperienceResolver deve mantenere la shell corrente montata finché il form è in stato `dirty`.
- In alternativa, prima di un remount forzato, salvare i dati in-memory in uno stato condiviso (non in vault, temporaneamente) e ripristinarli alla prima apertura del form successivo.

**Scenario microfono:** Se `VoiceCapture` è attivo durante il resize, la registrazione `SpeechRecognition` deve essere fermata e il testo trascritto finora salvato o mostrato. Non deve perdersi silenziosamente. Implementare `onend` / `onerror` del `SpeechRecognition` con gestione esplicita dello stato.

---

## J. PWA e Compatibilità Mobile

### J.1 Stato Attuale

**Verificato:** Nessun manifest PWA. L'app usa solo `viewportFit: 'cover'` e safe-area. Non è installabile.

### J.2 Creazione del Manifest

**File da creare:** `frontend/app/manifest.ts`

Con Next.js 15 App Router, il manifest si genera via Metadata API:

```typescript
// frontend/app/manifest.ts
import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Æra',
    short_name: 'æra',
    description: 'Il tuo spazio personale.',
    start_url: '/',
    display: 'standalone',
    background_color: '#1E3A8A',
    theme_color: '#1E3A8A',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      {
        name: 'Registra una spesa',
        short_name: 'Spesa',
        url: '/capture/expense',
        icons: [{ src: '/shortcut-expense.png', sizes: '96x96' }],
      },
      {
        name: 'Cattura un pensiero',
        short_name: 'Pensiero',
        url: '/capture/voice',
        icons: [{ src: '/shortcut-voice.png', sizes: '96x96' }],
      },
    ],
  }
}
```

### J.3 Supporto Shortcuts

| Piattaforma | Supporto shortcuts |
|---|---|
| Android Chrome (PWA installata) | ✅ Sì (long-press sull'icona) |
| iOS Safari (PWA installata) | ❌ No (shortcuts non supportati) |
| Desktop Chrome/Edge (PWA installata) | ✅ Sì (tasto destro sull'icona) |
| Browser normale (non installato) | ❌ Non applicabile |

**Conseguenza:** I shortcuts sono un enhancement opzionale. L'accesso primario alle rotte di cattura rimane tramite `PocketShell`.

### J.4 Limitazioni iOS

| Feature | iOS Safari | Note |
|---|---|---|
| PWA installabile | ✅ (Add to Home Screen) | Senza shortcuts e push notification |
| `SpeechRecognition` | ⚠️ Parziale | Disponibile da iOS 14.5; richiede gesto utente |
| `getUserMedia` microfono | ✅ | Solo in HTTPS; richiede permesso esplicito |
| Camera access | ✅ | Via `<input type="file" accept="image/*" capture>` per scan scontrino |
| `SpeechRecognition` in standalone | ⚠️ Da verificare | Comportamento variabile tra versioni |
| `ResizeObserver` | ✅ | Supportato da iOS 13.4+ |

**Non fare affidamento su `SpeechRecognition` come funzione primaria su iOS.** Il fallback testuale è obbligatorio.

### J.5 Accesso a Camera/Microfono con Vault

Se l'utente arriva a `/capture/voice` via PWA shortcut con vault locked:
1. AppGate redirige a `/unlock`.
2. Dopo l'unlock, ritorna a `/capture/voice`.
3. `VoiceCapture` può richiedere il permesso microfono.

Il permesso microfono non deve essere richiesto su `/unlock` o in background. Richiedere sempre in risposta a un gesto esplicito dell'utente.

---

## K. Piano di Implementazione

### Fase 1 — Experience Resolver (Prerequisito)

Nessuna feature utente, nessuna modifica visibile. Prerequisito per tutto il resto.

| Step | Azione | File |
|---|---|---|
| 1.1 | Creare `useExperienceMode` hook con SSR-safe default | `lib/hooks/use-experience-mode.ts` |
| 1.2 | Creare `ExperienceResolver` component | `components/ExperienceResolver.tsx` |
| 1.3 | Integrare in `app/layout.tsx` sopra `{children}` | `app/layout.tsx` |
| 1.4 | Verificare che nessun componente esistente si rompa | Test esistenti |
| 1.5 | Creare `WorkspaceOnly` guard per rotte Workspace | `components/WorkspaceOnly.tsx` |

**Dipendenze:** Nessuna.

---

### Fase 2 — PocketShell e Routing

| Step | Azione | File |
|---|---|---|
| 2.1 | Creare `PocketShell.tsx` con `PocketHome` | `components/PocketShell.tsx` |
| 2.2 | Creare route `/capture/expense` (placeholder) | `app/capture/expense/page.tsx` |
| 2.3 | Creare route `/capture/voice` (placeholder) | `app/capture/voice/page.tsx` |
| 2.4 | Aggiungere `WorkspaceOnly` sulle rotte Workspace-only | `app/calendar/page.tsx`, `app/board/page.tsx` |
| 2.5 | Verificare che rotte condivise funzionino in Pocket | `/settings`, `/unlock`, `/login` |

**Dipendenze:** Fase 1 completata.

---

### Fase 3 — RadialMenu con 7 Voci

| Step | Azione | File |
|---|---|---|
| 3.1 | Aggiungere `budget` a `MENU_ITEMS` in `constants.ts` con angolo `308.57°` (o 7 × 51.43°) | `lib/constants.ts` |
| 3.2 | Verificare che `RadialMenu` legga dinamicamente il numero di item (non hardcoded a 6) | `components/RadialMenu.tsx` |
| 3.3 | Aggiornare stagger index in animazioni | `RadialMenu.module.css` |
| 3.4 | Test visivo a varie dimensioni | Manuale / screenshot |

**Dipendenze:** Fase 2.

---

### Fase 4 — BudgetRepository e Expense Capture

| Step | Azione | File |
|---|---|---|
| 4.1 | Definire `BudgetEntry` model | `lib/budget/budget-repository.ts` |
| 4.2 | Implementare `BudgetRepository` con `ChangeNotifier` | `lib/budget/budget-repository.ts` |
| 4.3 | Registrare repository in `store.ts` | `lib/store.ts` |
| 4.4 | Implementare `ExpenseCapture` component | `components/pocket/ExpenseCapture.tsx` |
| 4.5 | Collegare `app/capture/expense/page.tsx` | `app/capture/expense/page.tsx` |
| 4.6 | Creare route `/budget` (Workspace placeholder + Pocket redirect) | `app/budget/page.tsx` |

**Dipendenze:** Fase 2.

---

### Fase 5 — Voice Capture

| Step | Azione | File |
|---|---|---|
| 5.1 | Implementare `VoiceCapture` con `SpeechRecognition` + fallback testuale | `components/pocket/VoiceCapture.tsx` |
| 5.2 | Collegare a `InboxRepository.capture(text, 'pocket-voice')` | — |
| 5.3 | Gestione permessi microfono | — |
| 5.4 | Verificare che il testo trascritto arrivi in `/inbox` | Test integrazione |

**Dipendenze:** Fase 2.

---

### Fase 6 — PWA Manifest e Shortcuts

| Step | Azione | File |
|---|---|---|
| 6.1 | Creare `manifest.ts` con shortcuts | `app/manifest.ts` |
| 6.2 | Aggiungere icone PWA | `public/icon-*.png` |
| 6.3 | Verificare installabilità su Android/iOS | Dispositivi fisici |
| 6.4 | Verificare shortcuts su Android Chrome | — |

**Dipendenze:** Fase 2 (rotte devono esistere).

---

## L. Piano dei Test

### L.1 Test Unitari

| Test | File suggerito |
|---|---|
| `useExperienceMode` restituisce `pocket` a 767px | `use-experience-mode.test.ts` |
| `useExperienceMode` restituisce `workspace-compact` a 768–1023px | `use-experience-mode.test.ts` |
| `useExperienceMode` restituisce `workspace-full` a ≥1024px | `use-experience-mode.test.ts` |
| `useExperienceMode` aggiorna il mode al resize (via `matchMedia` mock) | `use-experience-mode.test.ts` |
| `useExperienceMode` default SSR-safe è `workspace-full` (senza window) | `use-experience-mode.test.ts` |
| `BudgetRepository.add(entry)` salva correttamente | `budget-repository.test.ts` |
| `BudgetRepository.list()` restituisce in ordine cronologico | `budget-repository.test.ts` |
| `InboxRepository.capture(text, 'pocket-voice')` crea item corretto | `inbox-repository.test.ts` |
| `WorkspaceOnly` renderizza children sopra 768px | `WorkspaceOnly.test.tsx` |
| `WorkspaceOnly` renderizza `SmallScreenNotice` sotto 768px | `WorkspaceOnly.test.tsx` |

### L.2 Test di Integrazione

| Test | Descrizione |
|---|---|
| Vault unlock → accesso a BudgetRepository | Verifica che l'adapter venga impostato prima dell'accesso |
| Expense salvata in Pocket → disponibile in /budget Workspace | Verifica condivisione repository |
| Voice note trascritta → appare in /inbox Workspace | Verifica pipeline InboxRepository |
| Preferenze palette → applicate in Pocket e Workspace | Verifica PreferencesContext condiviso |
| Cambio palette in /settings → riflessa in PocketShell | CSS variable applicata a html |
| Ricarica pagina in Pocket → modalità corretta ripristinata | Nessun flash permanente del Workspace |

### L.3 Test End-to-End

| Test | Descrizione |
|---|---|
| Navigazione `/capture/expense` su 390px viewport | Mostra PocketShell, non WorkspaceShell |
| Navigazione `/calendar` su 390px viewport | Mostra `SmallScreenNotice`, non il calendario |
| Navigazione `/capture/expense` con vault locked | Redirect a `/unlock`, poi ritorno a `/capture/expense` |
| Resize da 390px a 1024px durante l'uso | Cambio di shell senza perdita di dati visibili |
| Registrazione vocale → salvataggio → apparizione in `/inbox` | Pipeline completa |
| Shortcut PWA `/capture/expense` su Android | Apre la rotta corretta |
| Auth Google → setup vault → PocketShell visibile | Flusso completo first-run su mobile |
| Browser back/forward tra `/capture/expense` e `/` | History corretta |

### L.4 Test di Accessibilità e Dispositivo

| Test | Descrizione |
|---|---|
| Touch target ≥ 44px in PocketShell | WCAG 2.5.5 |
| Navigazione da tastiera in Pocket home | Tab order corretto, focus visible |
| Screen reader (VoiceOver/TalkBack) in Pocket home | Label corrette sulle azioni principali |
| Safe-area in PocketShell su iPhone con notch | Nessun contenuto tagliato |
| Orientamento landscape su 390px (es. 844×390) | Verifica breakpoint con lato lungo |
| Dispositivo pieghevole: chiuso (390px) → aperto (884px) | Cambio shell, stato preservato |

---

## M. File Coinvolti

### File da Creare

| File | Motivo |
|---|---|
| `frontend/lib/hooks/use-experience-mode.ts` | Experience Resolver: logica di selezione viewport |
| `frontend/components/ExperienceResolver.tsx` | Monta WorkspaceShell o PocketShell in base al mode |
| `frontend/components/PocketShell.tsx` | Shell Pocket: layout, navigazione, stile mobile-first |
| `frontend/components/pocket/PocketHome.tsx` | Schermata principale Pocket con due azioni |
| `frontend/components/pocket/ExpenseCapture.tsx` | Interfaccia cattura rapida spesa |
| `frontend/components/pocket/VoiceCapture.tsx` | Interfaccia registrazione e trascrizione vocale |
| `frontend/components/WorkspaceOnly.tsx` | Guard per rotte Workspace: mostra avviso su viewport piccolo |
| `frontend/lib/budget/budget-repository.ts` | Dominio Budget: model, CRUD, storage cifrato |
| `frontend/app/capture/expense/page.tsx` | Rotta `/capture/expense` |
| `frontend/app/capture/voice/page.tsx` | Rotta `/capture/voice` |
| `frontend/app/budget/page.tsx` | Rotta `/budget` (Workspace dashboard + redirect Pocket) |
| `frontend/app/manifest.ts` | PWA manifest con shortcuts |
| `public/icon-192.png`, `icon-512.png`, `icon-maskable.png` | Icone PWA |
| `public/shortcut-expense.png`, `shortcut-voice.png` | Icone per shortcuts manifest |

### File da Modificare

| File | Motivo |
|---|---|
| `frontend/app/layout.tsx` | Integrare `ExperienceResolver` nel provider tree |
| `frontend/lib/constants.ts` | Aggiungere la settima voce Budget al menu (angolo, label, path) |
| `frontend/components/RadialMenu.tsx` | Verificare che legga dinamicamente il numero di items da constants |
| `frontend/components/RadialMenu.module.css` | Aggiornare nth-child / stagger se hardcoded per 6 items |
| `frontend/app/calendar/page.tsx` | Wrappare il contenuto in `WorkspaceOnly` |
| `frontend/app/board/page.tsx` | Wrappare il contenuto in `WorkspaceOnly` |
| `frontend/lib/store.ts` | Registrare `BudgetRepository` nel factory (se necessario) |

### File da Verificare (Nessuna Modifica Prevista)

| File | Motivo della Verifica |
|---|---|
| `frontend/lib/vault/vault-context.tsx` | Verificare che AppGate non blocchi `/capture/*` |
| `frontend/lib/inbox/inbox-repository.ts` | Verificare che `source` accetti `'pocket-voice'` senza breaking change |
| `frontend/lib/PreferencesContext.tsx` | Verificare che le CSS variables siano applicate su `html` (non su un wrapper shell-specifico) |
| `frontend/app/globals.css` | Verificare conflitti tra breakpoint esistenti e soglia 768px |
| `frontend/components/design-system/Modal.module.css` | Verificare comportamento modali in Pocket sotto 400px |
| `frontend/app/settings/page.tsx` | Verificare usabilità in Pocket senza modifiche |
| `frontend/app/unlock/page.tsx` | Verificare usabilità in Pocket senza modifiche |

---

## N. Decisioni Aperte

Le seguenti decisioni richiedono approvazione prima di procedere con l'implementazione.

| # | Decisione | Opzioni | Note |
|---|---|---|---|
| **N-01** | **Soglia Pocket/Workspace** | 768px (raccomandato) oppure valore diverso | Questa analisi raccomanda 768px. Se il viewport a 768px per il calendario appare troppo compatto dopo un test visivo, valutare 820px o 900px. |
| **N-02** | **Geometria 7 voci nel RadialMenu** | A) 7 voci a 51.43° equidistanti; B) 6 voci + Budget come voce secondary (satellite o overflow) | L'opzione A è più pulita ma richiede verifica visiva. L'opzione B è più conservativa. |
| **N-03** | **Route `/budget`** | Unica rotta con layout condizionale, oppure `/budget` (Workspace) + `/capture/expense` (Pocket) | Questa analisi raccomanda rotte separate (Opzione 2 in Sezione H.1). |
| **N-04** | **Voice API** | Web Speech API (browser-side, nessun costo) oppure servizio di trascrizione server-side (maggiore affidabilità su iOS) | La scelta ha impatto su privacy, costi e dipendenze. Web Speech API è coerente con il requisito di non conservare l'audio. |
| **N-05** | **Fallback Voice Capture su iOS Safari** | Input testuale diretto, oppure input audio con trascrizione differita | Da decidere in base all'importanza del supporto iOS per la funzione voce. |
| **N-06** | **Quick Capture con vault locked** | Non consentito (raccomandato per sicurezza) oppure buffer temporaneo non cifrato | Questa analisi raccomanda di non consentire cattura con vault locked. |
| **N-07** | **Comportamento ExperienceResolver durante form dirty** | Ritardare remount della shell, oppure salvare bozza in-memory, oppure mostrare un avviso | Decisione UX prima di definire l'implementazione tecnica. |
| **N-08** | **Impostazioni in Pocket** | Pagina `/settings` condivisa con layout adattivo, oppure subset semplificato in PocketShell | Se `/settings` è usabile su mobile senza modifiche (da verificare visivamente), nessuna azione richiesta. |
| **N-09** | **Icone PWA** | Disegnare icona `Æ` oppure usare logotype `æra` come icona | Decisione di design; necessaria prima di creare il manifest. |
| **N-10** | **Offline support** | Solo manifest (installabilità) oppure anche Service Worker (offline cache) | Service worker è una fase separata; non necessaria per la prima versione Pocket. |
| **N-11** | **Nomi definitivi dei componenti** | `PocketShell` / `WorkspaceShell`, oppure `AppShell` invariato + `PocketShell` nuovo | Questa analisi raccomanda rinominare `AppShell` in `WorkspaceShell` per chiarezza, ma è opzionale. |
| **N-12** | **Deprecazione breakpoint 499px** | Rimuovere il fallback lineare da RadialMenu (dead code con Pocket a 768px) oppure tenerlo come difesa | Se Pocket è sempre attivo sotto 768px, il fallback lineare non è mai visibile. Rimozione raccomandata per pulizia. |

---

*Fine del report — DoodleLab / Æra, 2026-12-04*
