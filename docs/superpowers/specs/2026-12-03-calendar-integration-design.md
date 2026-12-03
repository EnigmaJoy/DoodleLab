# Calendar Integration v1.0 — Design

**Data:** 2026-12-03  
**Progetto:** DoodleLab / Æra  
**Approccio architetturale approvato:** A — Aggregator layer  
**Stato:** Approvato, pronto per implementazione

---

## 1. Contesto

Il Calendario di Æra è attualmente una vista consultiva con proprio repository (`CalendarItem`). Questa feature lo trasforma in un sistema di pianificazione interattivo, collegato a Today (Task) e Lavagna (Note), senza duplicare i dati e senza introdurre nuove dipendenze architetturali.

---

## 2. Modello dati

### 2.1 Task — campi aggiunti (`frontend/lib/today/types.ts`)

```typescript
interface Task {
  // campi esistenti invariati
  calendarDate?:  DayKey    // data calendario; separata da `day` (working day)
  startTime?:     string    // HH:MM, orario di inizio
  endTime?:       string    // HH:MM, orario di fine
  allDay?:        boolean   // true = appare in gruppo "Senza orario"
  calendarNotes?: string    // note testuali per il calendario
}
```

**Invariante:** `task.day` (working day di Today) non viene mai modificato dalle operazioni di calendario. I task esistenti senza `calendarDate` non compaiono nel Calendario.

### 2.2 Note — campi aggiunti (`frontend/lib/note-types.ts`)

```typescript
interface Note {
  // campi esistenti invariati, incluso dueDate?: string (ISO-8601)
  startTime?: string   // HH:MM
  endTime?:   string   // HH:MM
  allDay?:    boolean
}
```

`dueDate` già esistente diventa la data calendario per le note. Non viene rinominato.

### 2.3 CalendarItem — campo aggiunto (`frontend/lib/calendar-repository.ts`)

```typescript
interface CalendarItem {
  // campi esistenti invariati
  endDate?: string   // YYYY-MM-DD, per eventi multi-giorno
}
```

### 2.4 Tipo di rendering unificato (solo aggregator, non persistito)

```typescript
interface DisplayCalendarItem {
  id:         string
  title:      string   // CalendarItem.title | Task.title | Note.content
  date:       DayKey
  startTime?: string
  endTime?:   string
  allDay?:    boolean
  notes?:     string
  source:     'calendar' | 'today' | 'board'
  originId:   string     // id nel repository nativo
  color?:     string     // token palette o colore nota
  done?:      boolean    // per task completate
}
```

### 2.5 Vincoli di validazione

- `startTime` / `endTime`: formato `HH:MM` o omesso
- `calendarDate` / `dueDate`: formato `YYYY-MM-DD` o omesso
- `endTime` non può precedere `startTime` nello stesso giorno — validato al salvataggio
- Un elemento senza data non appare nel Calendario
- Un elemento con data ma senza orario appare nel gruppo "Senza orario"

---

## 3. Aggregator layer

### 3.1 Nuovo file: `frontend/lib/calendar-aggregator.ts`

Modulo senza stato, nessuna dipendenza esterna aggiuntiva.

```typescript
// Query items for a specific date
function getDisplayItemsForDate(
  date: DayKey,
  calendarItems: CalendarItem[],
  tasks: Task[],
  notes: Note[]
): DisplayCalendarItem[]

// Query all dates that have at least one item (for calendar cell indicators)
function getAllScheduledDates(
  calendarItems: CalendarItem[],
  tasks: Task[],
  notes: Note[]
): Set<DayKey>
```

**Logica di `getDisplayItemsForDate`:**
1. Filtra `CalendarItem[]` per `item.date <= date <= (item.endDate ?? item.date)`  — include eventi multi-giorno
2. Filtra `Task[]` per `task.calendarDate === date`
3. Filtra `Note[]` per `note.dueDate === date`
4. Mappa ciascun tipo su `DisplayCalendarItem` con `source` appropriato
5. Ordina: elementi con `startTime` per orario crescente, poi `allDay`/senza orario in coda

**Logica di `getAllScheduledDates` per multi-giorno:**
Per ogni `CalendarItem` con `endDate`, tutte le date nell'intervallo `[date, endDate]` vengono incluse nel `Set<DayKey>` restituito, così ogni cella dell'intervallo mostra l'indicatore.

### 3.2 Hook: `useCalendarDisplayItems(date: DayKey)`

Sottoscrive le tre sorgenti:
- `CalendarRepository` via `useSyncExternalStore`
- `DailyRepository` via `useSyncExternalStore`
- `NoteContext` via `useContext`

Restituisce `DisplayCalendarItem[]` ricalcolato ad ogni notifica. Il componente Calendar riceve un unico array e non conosce la provenienza.

---

## 4. Interfaccia Calendario

### 4.1 Selezione del giorno

- Cella giorno: `role="button"`, `aria-label="[data]"`, `aria-pressed` per stato selezionato
- Al clic: evidenziazione con ring (token esistenti), apertura pannello dettagli
- Il pannello rimane aperto finché non si clicca un altro giorno o lo si chiude

### 4.2 Pannello dettagli del giorno

**Struttura:**
1. Header: data formattata + pulsante "Aggiungi"
2. Lista `DisplayCalendarItem` ordinata per `startTime`
3. Divisore + gruppo "Senza orario" per elementi `allDay` o senza `startTime`
4. Stato vuoto con invito ad aggiungere un elemento

**Layout responsive:**
- Mobile: bottom sheet sotto la griglia
- ≥768px: pannello laterale affiancato alla griglia

**Badge sorgente:** etichetta `Oggi` o `Lavagna` per i cross-section items.

### 4.3 Modal di modifica inline (clic su elemento esistente)

Componente: `FormModal` esistente.

**CalendarItem nativo:** tutti i campi (`title`, `date`, `time`, `endTime`, `note`, `kind`, `endDate`)

**Task (source: 'today'):**
- Campi: `title` (readonly), `calendarDate`, `startTime`, `endTime`, `allDay`, `calendarNotes`
- Azioni: Salva, Rimuovi dal Calendario, Elimina, link "Apri in Oggi"
- Salvataggio: `dailyRepository.updateTask(id, patch)`

**Note (source: 'board'):**
- Campi: `content` (readonly), `dueDate`, `startTime`, `endTime`, `allDay`
- Azioni: Salva, Rimuovi dal Calendario, Elimina, link "Apri in Lavagna"
- Salvataggio: dispatch `UPDATE_NOTE` su `noteReducer`

**"Rimuovi dal Calendario":** azzera `calendarDate`/`dueDate`, `startTime`, `endTime`. L'elemento originale rimane intatto nella propria sezione.

**"Elimina":** `DeleteConfirmModal` esistente → cancella dal repository nativo.

### 4.4 Creazione da Calendario

Clic su "Aggiungi" → modal di selezione tipo:

| Scelta | Comportamento |
|---|---|
| Evento / Promemoria / Nota calendario | Form inline nel Calendario; crea `CalendarItem` nativo |
| Task (Oggi) | `router.push('/today?calendarDate=YYYY-MM-DD')`; form nativo di Today pre-compilato |
| Nota (Lavagna) | `router.push('/board?dueDate=YYYY-MM-DD')`; form nativo di Lavagna pre-compilato |

Dopo il salvataggio in Today/Board, l'elemento compare nel Calendario automaticamente se ha `calendarDate`/`dueDate` valorizzato.

### 4.5 Indicatore celle

`getAllScheduledDates` esteso alle tre sorgenti. Le celle con elementi mostrano l'indicatore esistente.

---

## 5. Integrazione Today

### 5.1 Assegnazione data a task esistente

Azione "Pianifica nel Calendario" nel menu azioni della task (`ActionsModal` esistente).

**Campi del modal:**
- `calendarDate` — obbligatorio
- `startTime` — facoltativo
- `endTime` — facoltativo (validato: non < `startTime`)
- `allDay` — toggle
- `calendarNotes` — textarea facoltativa

**Salvataggio:** `dailyRepository.updateTask(id, { calendarDate, startTime, endTime, allDay, calendarNotes })`

**Rimozione:** pulsante "Rimuovi dal Calendario" → `updateTask(id, { calendarDate: undefined, startTime: undefined, endTime: undefined, allDay: undefined, calendarNotes: undefined })`

**`task.day` non viene mai toccato da queste operazioni.**

### 5.2 Pre-compilazione da Calendario

Today legge `searchParams.get('calendarDate')` al mount e pre-compila il campo nel form di creazione nativo.

---

## 6. Integrazione Lavagna

### 6.1 Assegnazione data a nota esistente

Azione "Pianifica nel Calendario" nel menu azioni della nota (`NoteDetail` / long-press).

**Campi del modal:** `dueDate`, `startTime`, `endTime`, `allDay`

**Salvataggio:** dispatch `UPDATE_NOTE` con i nuovi campi. Posizione, colore, sticker e contenuto invariati.

**Rimozione:** azzera `dueDate`, `startTime`, `endTime`. La nota rimane sulla Lavagna.

### 6.2 Pre-compilazione da Calendario

Board legge `searchParams.get('dueDate')` al mount e pre-compila la nota in creazione.

---

## 7. Persistenza e migrazione

### 7.1 Compatibilità

Tutti i nuovi campi sono opzionali. Nessun incremento di versione delle chiavi storage necessario:
- `doodlelab:daily:v1` — invariato
- `doodlelab:board:v2` — invariato
- `doodlelab:calendar:v1` — invariato

I dati preesistenti vengono letti normalmente; i nuovi campi sono semplicemente assenti.

### 7.2 Validazione al caricamento

Validazione leggera aggiunta nei `parse`/`deserialize` dei repository:
- `startTime` / `endTime`: `/^\d{2}:\d{2}$/` o `undefined`
- `calendarDate` / `dueDate`: `/^\d{4}-\d{2}-\d{2}$/` o `undefined`
- Campi non conformi vengono silenziosamente ignorati (non causano crash)

### 7.3 Atomicità

Ogni modifica tocca un solo repository (read-modify-write su JSON singolo in localStorage). Nessuna transazione distribuita.

### 7.4 Vault

Nessuna modifica. I nuovi campi vengono cifrati/decifrati insieme al resto dei dati della sezione.

---

## 8. Test

### Nuovi file

| File | Contenuto |
|---|---|
| `frontend/lib/calendar-aggregator.test.ts` | merge, ordinamento, deduplicazione |
| `frontend/lib/calendar-aggregator-dates.test.ts` | `getAllScheduledDates` con tre sorgenti |
| `frontend/lib/today/task-calendar-fields.test.ts` | validazione campi calendario su Task |

### File estesi

| File | Aggiunte |
|---|---|
| `frontend/lib/calendar-repository.test.ts` | `endDate` multi-giorno |
| `frontend/lib/today/daily-repository.test.ts` | CRUD su `calendarDate`, `startTime`, `endTime`, `calendarNotes` |
| `frontend/__tests__/note-reducer.test.ts` | `UPDATE_NOTE` con `dueDate`, `startTime`, `endTime` |

---

## 9. Accessibilità

- Day cells: `role="button"`, `aria-label`, `aria-pressed`
- Pannello dettagli: `aria-live="polite"`
- Modal: focus trap, `aria-labelledby`, Escape per chiudere
- "Rimuovi dal Calendario" vs "Elimina": label esplicita, distinzione visiva
- Campi form: `<label>` associato, errori con `role="alert"`
- Navigazione tastiera griglia: arrow keys esistenti verificate con selezione

---

## 10. File da creare o modificare

| File | Operazione |
|---|---|
| `frontend/lib/calendar-aggregator.ts` | Nuovo |
| `frontend/lib/today/types.ts` | Esteso (campi Task) |
| `frontend/lib/note-types.ts` | Esteso (campi Note) |
| `frontend/lib/calendar-repository.ts` | Esteso (`endDate` su CalendarItem) |
| `frontend/components/CalendarView.tsx` | Esteso (selezione giorno, pannello, hook aggregator) |
| `frontend/components/calendar/DayDetailPanel.tsx` | Nuovo |
| `frontend/components/calendar/CalendarItemModal.tsx` | Nuovo |
| `frontend/components/calendar/CreateTypeModal.tsx` | Nuovo |
| `frontend/components/today/TaskList.tsx` o card task | Esteso (azione "Pianifica") |
| `frontend/components/board/NoteDetail.tsx` | Esteso (azione "Pianifica") |
| `frontend/app/today/page.tsx` | Esteso (legge `calendarDate` da searchParams) |
| `frontend/app/board/page.tsx` | Esteso (legge `dueDate` da searchParams) |
| `frontend/lib/calendar-aggregator.test.ts` | Nuovo |
| `frontend/lib/calendar-aggregator-dates.test.ts` | Nuovo |
| `frontend/lib/today/task-calendar-fields.test.ts` | Nuovo |

---

## 11. Criteri di accettazione (dal §10 della specifica originale)

- [ ] Creazione elemento con data e orario dal Calendario
- [ ] Creazione elemento con data ma senza orario (gruppo "Senza orario")
- [ ] Inserimento e modifica delle note
- [ ] Visualizzazione task datata creata in Oggi
- [ ] Visualizzazione nota datata creata in Lavagna
- [ ] Assenza dal Calendario di elementi senza data
- [ ] Modifica della data con aggiornamento posizione nel Calendario
- [ ] Rimozione data senza perdita dell'elemento
- [ ] Eliminazione elemento senza riferimenti residui
- [ ] Nessuna duplicazione dello stesso elemento
- [ ] Coerenza stato completamento task
- [ ] Persistenza dopo ricarica e riavvio
- [ ] Funzionamento offline
- [ ] Conservazione dati precedenti alla migrazione
- [ ] Gestione cambi di mese e anno
- [ ] Nessuno slittamento di data per fuso orario
- [ ] Compatibilità con tutte le otto palette
- [ ] Nessuna regressione nelle tre sezioni
