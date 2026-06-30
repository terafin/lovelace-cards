# lovelace-cards

Justin's custom Home Assistant Lovelace cards. Monorepo — **one folder per card**, each with its own `README.md` and `.js`. Authored by Frigg (HA agent).

## Cards
| Card | Folder | What it does |
|------|--------|--------------|
| **Room Card** | [`room-card/`](room-card/) | Reusable, UI-editable per-room card (thermostat + controls + "More…"), compact & full archetypes. |

## How these are used
Each card is a no-build vanilla-JS custom element. To use one:
1. Copy its `.js` into `/config/www/<card>.js`.
2. Add a dashboard resource pointing at `/local/<card>.js` (type: JavaScript Module).
3. Bump a `?v=` query param on the resource whenever you update the file (HA's service worker caches aggressively).

See each card's folder README for its config and HACS dependencies.
