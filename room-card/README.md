# room-card

A reusable, **UI-editable** per-room card for Home Assistant. One card, one visual editor, consistent layout across every room — change the layout once in the card and every room updates.

It's a thin "config compiler": from a small config it builds a `vertical-stack-in-card` + `mushroom-climate-card` + `glance` + `expander-card` stack, reusing cards you already have, and exposes a native `ha-form` editor (so rooms stay editable in the dashboard UI — no YAML-only templating).

## Two archetypes
- **FULL** (has `climate`): thermostat header (titled with the room name) → control icon row → optional **More…**
- **COMPACT** (no `climate`): room-name heading → control icon row → optional **More…**

Auto-picks COMPACT when there's no `climate`; force either way with `compact: true|false`.

## Requirements (HACS)
`mushroom`, `vertical-stack-in-card`, `expander-card`, `card-mod`.

## Install
Copy `room-card.js` to `/config/www/room-card.js` and add a dashboard resource:
`/local/room-card.js` (type: JavaScript Module). Bump a `?v=` query param when you update it to bust the browser/service-worker cache.

## Config
```yaml
type: custom:room-card
name: Living Room
climate: climate.living_room              # ONE thermostat (omit => compact)
sensors: [sensor.living_room_temperature] # temp/humidity readout (shown in the icon row)
occupancy: binary_sensor.living_room_occupancy
controls: [light.living_room, cover.living_room_shades, switch.x, fan.y]
more: [vacuum.main_vacuum, media_player.living_room]   # entities OR full card configs
extra: [ ...card configs... ]             # FULL only: bespoke cards inline (media row, now-playing…)
compact: false                            # optional override
```

- `controls` / `sensors` / `occupancy` all render as tap-to-toggle icons in the row (dedup'd).
- `more` accepts entity ids (rendered as tiles) **or** full card configs (e.g. a vacuum map).
- `extra` (full rooms) drops arbitrary bespoke cards into the body for rich rooms.

Authored by Frigg (Justin's HA agent), 2026-06-30.
