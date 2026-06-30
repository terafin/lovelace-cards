/*
 * room-card — reusable, UI-editable per-room card for Home Assistant.
 * Frigg-authored 2026-06-30. NO build step (vanilla JS custom element).
 * https://github.com/terafin/lovelace-cards
 *
 * Thin "config compiler": from a small config it builds a
 * vertical-stack-in-card + mushroom-climate + glance + expander stack, reusing
 * cards you already have, with a native ha-form editor (rooms stay UI-editable).
 * Change LAYOUT once here -> every room updates.
 *
 * Two archetypes:
 *   - FULL    (has `climate`): thermostat header + control glance row + optional "More..."
 *   - COMPACT (no `climate`):  name heading + control glance row + optional "More..."
 * Auto-picks COMPACT when there's no `climate`; force with `compact: true`.
 *
 * Requires (HACS): mushroom, vertical-stack-in-card, expander-card, card-mod.
 * Note: `climate` should be a normal thermostat (supports turn_off); the card
 * uses tap=more-info so preset-only water-heater climates won't error either.
 *
 * config:
 *   type: custom:room-card
 *   name: Living Room
 *   climate: climate.living_room              # ONE thermostat (omit => compact)
 *   sensors: [sensor.living_room_temperature] # temp/humidity readout (shown in the row)
 *   occupancy: binary_sensor.living_room_occupancy
 *   controls: [light.x, cover.y, switch.z, fan.w]
 *   more: [vacuum.main_vacuum, media_player.living_room]   # entities OR full card configs
 *   extra: [ ...card configs... ]             # FULL only: bespoke cards inline (media row, now-playing...)
 *   compact: false                            # optional override
 */

// Name heading for COMPACT rooms (no thermostat): just the room name, 16px left.
const NAME_HEADING_STYLE =
  ".container { min-height: 0 !important; align-items: center; padding: 2px 16px !important; margin: 0 !important; }\n" +
  ".title { font-size: 14px !important; font-weight: 500 !important; }\n";
// glance control icons — 24px, tight, LEFT-PACKED at any card width (flex, not width-filling
// grid), no active-state background box. Hides the empty name/state lines that bloat the row.
const GLANCE_ICON_STYLE =
  ":host { --mdc-icon-size: 24px; }\n" +
  "ha-card { padding: 0 !important; }\n" +
  ".card-content, .entities { padding: 2px 16px !important; margin: 0 !important; display: flex !important; flex-flow: row wrap !important; justify-content: flex-start !important; gap: 2px 10px !important; }\n" +
  ".entities .entity { padding: 0 !important; min-height: 0 !important; height: 30px !important; flex: 0 0 auto !important; width: 38px !important; background: none !important; }\n" +
  ".entities .entity .name, .entities .entity .state { display: none !important; }\n" +
  ".entities .entity state-badge { width: 30px !important; height: 30px !important; line-height: 30px !important; --mdc-icon-size: 24px !important; background: none !important; box-shadow: none !important; border-radius: 0 !important; }\n";
// pull the control row up into the tall climate header (FULL rooms only — would clip a compact name heading)
const FULL_GLANCE_PULL = ":host { display: block; margin-top: -8px !important; }\n";
// tighten the mushroom-climate header card's vertical padding
const CLIMATE_STYLE = "ha-card { padding-top: 0 !important; padding-bottom: 0 !important; }\n";
// collapse the gap between stacked sub-cards inside the room card
const STACK_STYLE =
  "#root { gap: 0 !important; }\n#root > * { margin: 0 !important; }\n" +
  "ha-card { padding-top: 4px !important; padding-bottom: 0 !important; }\n";

const moreExpander = (more) => ({
  type: "custom:expander-card",
  title: "More…",
  expanded: false,
  "header-color": "var(--expander-header-color)",
  animation: false,
  clear: true,
  "clear-children": true,
  "title-card-clickable": false,
  gap: "0px",
  padding: "0px",
  "child-padding": "0px",
  style:
    "ha-card { padding: 0 !important; margin: 0 !important; }\n" +
    ".header { padding: 2px 16px !important; min-height: 0 !important; align-items: center !important; }\n" +
    ".header:hover { background: none !important; }\n" +
    "ha-ripple { display: none !important; }\n" +
    "#root, .expander-content, .content { padding: 0 !important; margin: 0 !important; }\n",
  cards: more.map((e) => (typeof e === "string" ? { type: "tile", entity: e } : e)),
});

class RoomCard extends HTMLElement {
  static getConfigElement() { return document.createElement("room-card-editor"); }
  static getStubConfig() { return { name: "Room", controls: [] }; }

  setConfig(config) {
    if (!config) throw new Error("room-card: invalid config");
    this._config = config;
    this._build();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._card) this._card.hass = hass;
  }

  _isCompact() {
    const c = this._config;
    return c.compact === true || (c.compact === undefined && !c.climate);
  }

  _compile() {
    const c = this._config;
    const cards = [];
    const compact = this._isCompact();

    // header: thermostat (full) titled with the room name, OR a name heading (compact)
    if (compact) {
      cards.push({
        type: "heading",
        heading: c.name || "",
        heading_style: "title",
        card_mod: { style: NAME_HEADING_STYLE },
      });
    } else {
      cards.push({
        type: "custom:mushroom-climate-card",
        entity: c.climate,
        name: c.name || undefined,
        collapsible_controls: false,
        show_temperature_control: true,
        hvac_modes: [],
        layout: "horizontal",
        tap_action: { action: "more-info" }, // avoid climate.turn_off on preset-only climates
        card_mod: { style: CLIMATE_STYLE },
      });
    }

    // control glance row (both archetypes)
    const ctl = [
      ...(c.controls || []),
      ...(c.sensors || []),
      ...(c.occupancy ? [c.occupancy] : []),
    ].filter((e, i, a) => a.indexOf(e) === i); // dedup
    if (ctl.length)
      cards.push({
        type: "glance",
        show_name: false,
        show_state: false,
        columns: Math.min(ctl.length, 6),
        card_mod: { style: GLANCE_ICON_STYLE + (compact ? "" : FULL_GLANCE_PULL) },
        entities: ctl.map((e) => ({
          entity: e,
          tap_action: { action: "toggle" },
          hold_action: { action: "more-info" },
        })),
      });

    // bespoke cards (media row, now-playing...) — full rooms only
    if (!compact) (c.extra || []).forEach((card) => cards.push(card));
    if ((c.more || []).length) cards.push(moreExpander(c.more));

    return { type: "custom:vertical-stack-in-card", card_mod: { style: STACK_STYLE }, cards };
  }

  async _build() {
    try {
      const helpers = await window.loadCardHelpers();
      const el = await helpers.createCardElement(this._compile());
      if (this._hass) el.hass = this._hass;
      this._card = el;
      this.replaceChildren(el);
    } catch (err) {
      const e = document.createElement("hui-error-card");
      e.setConfig({ type: "error", error: String(err), origConfig: this._config });
      this.replaceChildren(e);
    }
  }

  getCardSize() { return this._isCompact() ? 1 : 4; }
}

class RoomCardEditor extends HTMLElement {
  setConfig(config) { this._config = { ...config }; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }

  _render() {
    if (!this._hass) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        this.dispatchEvent(
          new CustomEvent("config-changed", { detail: { config: ev.detail.value } })
        );
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.data = this._config;
    this._form.schema = [
      { name: "name", selector: { text: {} } },
      { name: "compact", selector: { boolean: {} } },
      { name: "climate", selector: { entity: { filter: { domain: "climate" } } } },
      { name: "occupancy", selector: { entity: { filter: { domain: "binary_sensor" } } } },
      { name: "sensors", selector: { entity: { multiple: true, filter: { domain: "sensor" } } } },
      { name: "controls", selector: { entity: { multiple: true } } },
      { name: "more", selector: { entity: { multiple: true } } },
    ];
    this._form.computeLabel = (s) =>
      ({
        name: "Room name",
        compact: "Compact one-liner (no thermostat)",
        climate: "Thermostat (one per room)",
        occupancy: "Occupancy sensor",
        sensors: "Temp / humidity readout",
        controls: "Controls (lights, covers, switches, fans…)",
        more: '"More…" extras (vacuum, media…)',
      }[s.name] || s.name);
  }
}

customElements.define("room-card", RoomCard);
customElements.define("room-card-editor", RoomCardEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "room-card",
  name: "Room Card",
  description: "Reusable, editable per-room card (compact or full).",
  preview: true,
  documentationURL: "https://github.com/terafin/lovelace-cards",
});
console.info("%c ROOM-CARD %c v0.6.2 ", "color:white;background:#44739e;font-weight:700", "color:#44739e");
