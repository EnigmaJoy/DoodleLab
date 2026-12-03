# Today — Card Glass & Modal Blur

**Date:** 2026-11-08  
**Branch:** dev

---

## Problema

Le card della pagina Oggi usano sfondi "carta" hardcoded (`#FFFDF5`, `#FEF3C7`) che non hanno nessun legame con la palette attiva. Su palette scure risultano disconnesse e il contrasto visivo è stridente. Il backdrop delle modali (`blur(14px)`) non isola abbastanza il contenuto della modale dallo sfondo dinamico.

---

## Soluzione

### 1. Card — Glass dark (palette-aware)

Sostituire il look "carta" con la stessa tecnica glass già in uso in `Modal.module.css`:

```
background:
  linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 100%),
  color-mix(in srgb, var(--gradient-start, #1E3A8A) 78%, transparent);
backdrop-filter: blur(40px) saturate(170%);
color: #ffffff;
```

**Fallback** `@supports not (color-mix(...))`: `rgba(30, 20, 60, 0.85)`.

La classe `--postit` viene rimossa: non ha più senso con il glass dark. La FocusCard usa lo stesso stile base.

**Tutti i colori testo hardcoded** dentro le card vengono convertiti:
- `#2A2320`, `#4A3010` → `#ffffff`
- `rgba(42, 35, 32, 0.x)` → `rgba(255, 255, 255, 0.x)` (mantiene opacità)
- Focus ring: `2px solid #2A2320` → `2px solid #ffffff`

**Bottoni:**
- `todayb-btn-dark` → sfondo bianco, testo scuro (come `primaryBtn` in `Modal.module.css`)
- `todayb-btn-light` → `rgba(255,255,255,0.14)`, testo bianco
- `todayb-btn-ghost` → bordo `rgba(255,255,255,0.3)`, testo bianco

**Input:**
- `todayb-focus-input` → `rgba(255,255,255,0.14)`, testo bianco, placeholder `rgba(255,255,255,0.4)`

**Timeline dentro la day card:**
- `todayb-entry--event` → `rgba(255,255,255,0.14)`, testo bianco
- Ore alternate (`--alt`), righe mattina, ghost, feedback → `rgba(255,255,255,0.x)` equivalenti
- Label ore, `todayb-day-plus` → tints bianchi
- Voci note (`#FDE68A`) e reminder (`#FCE7F3`) mantengono i loro colori distintivi

**File modificato:** `frontend/app/globals.css`

---

### 2. Modal backdrop — blur aumentato

In `Modal.module.css`:
- `backdrop-filter: blur(14px)` → `blur(24px)` su `.dialog` e `.dialog::backdrop`
- `-webkit-backdrop-filter` allineato
- Scrim: `rgba(10, 10, 40, 0.45)` → `rgba(10, 10, 40, 0.55)`

**File modificato:** `frontend/design-system/Modal.module.css`

---

## Scope

Solo CSS. Nessun cambio a TSX, props, o logica.
