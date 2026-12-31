/**
 * control-panel-card.js  v2.5.0  (formerly toggle-info-card.js)
 *
 * A Lovelace card that lists settings (toggles, sliders, selects, times, buttons, read-only values) with
 * a one-line brief for each and a round "?" button. Tapping the "?" opens a
 * dialog with the longer explanation (and the switch, so you can flip it while
 * reading about it).
 *
 * Install: copy to /config/www/community/nevvyn-cards/control-panel-card.js (next to victron-ess-card.js).
 * It is loaded by the inline "ess-cards loader" dashboard resource, which re-checks the file on every
 * page load, so a replaced file is picked up without any version number. Without the loader, add the
 * dashboard resource (type: module)
 *   /local/community/nevvyn-cards/control-panel-card.js?v=3
 *
 * Example:
 *   type: custom:control-panel-card   (the old name custom:toggle-info-card still works as an alias)
 *   title: ID-10T Settings
 *   style: light              # light (default, follows your HA theme) | dark (Victron blue) | lcars
 *                             #   (the old value "normal" still works and means light)
 *   line_style: angular       # angular (default, cut corners) | curved (rounded) - dark and light styles
 *   header_icon: mdi:tune-variant   # icon in the header badge (dark style only)
 *   toggles:                  # "entities:" works too
 *     - entity: input_boolean.iog_dynamic_charging
 *       brief: One line shown under the name.
 *       description: |
 *         Longer text shown when "?" is tapped. Blank line = new paragraph,
 *         "- " starts a bullet, **bold**, *italic* and `code` work.
 *     - entity: input_boolean.iog_disable_charging
 *       invert: true            # shows ON when the entity is off (the switch still flips the real entity)
 *       on_label: Charging allowed     # optional words for the "?" dialog (shown for the displayed state)
 *       off_label: Charging blocked
 *     - entity: input_boolean.ev_charge_automatic
 *       left_label: Manual      # optional words printed beside the switch itself: left_label is shown for the
 *       right_label: Automatic  #   OFF side, right_label for the ON side; the side that is active is highlighted
 *                               #   and tapping the other word flips the switch. (invert swaps the sides.)
 *     - entity: input_number.target_soc                    # a side-to-side switch on a NUMBER or DROP-DOWN
 *       type: toggle            #   (type: toggle is required for these). The switch picks one of two values:
 *       on_value: 100           #   right side = on_value, left side = off_value. If the entity holds anything
 *       off_value: 80           #   else (set from a slider somewhere else) neither side is lit, the knob sits
 *       left_label: 80%         #   in the middle and "Overridden (90%)" is shown. Tapping a side sets that value
 *       right_label: 100%       #   again, which ends the override. Works with input_number / number (set_value)
 *                               #   and input_select / select (select_option).
 *     - entity: input_number.ess_overnight_target_soc      # slider (input_number / number)
 *       min: 50                 # optional - defaults to the entity's own min / max / step
 *       max: 100
 *       step: 1
 *       unit: "%"
 *     - entity: input_select.something                     # drop-down (input_select / select)
 *       option_labels: { opt_a: Nice name }                # optional
 *     - entity: input_datetime.ev_ready_by                 # time picker (input_datetime)
 *       time_picker: native     # native (default) = the phone's own time picker (Android clock dial / iOS
 *                               #   wheels, desktop browsers get a typed time field), list = drop-down
 *       time_step: 30           # list only: minutes between the choices, 1-720 (default 30). A time that
 *                               #   is not on the grid (23:45 with a 30 minute step) is kept and shown too.
 *                               #   Helpers that also hold a date get a native date or date+time picker.
 *                               #   12h/24h display follows the device's own clock setting.
 *     - entity: input_button.free_electricity_calculate    # button (input_button / button / script / scene)
 *       button_label: Calculate
 *     - entity: sensor.gx_device_dc_battery_charge         # read-only value (sensor / binary_sensor / anything else)
 *
 * Hold-until-Apply (fail-safe for settings that cost money if fat-fingered, e.g. the overnight charge target):
 *     - entity: input_number.ess_overnight_target_soc
 *       apply: true             # changes are only queued; an Apply bar appears under the row with
 *                               #   "Not applied: 100 % -> 50 %", Cancel and Apply. Nothing is sent to Home
 *                               #   Assistant until Apply is pressed (twice by default, see confirm).
 *       # or options:
 *       apply: { confirm: double_tap, timeout: 120, label: Apply }
 *                               #   confirm: double_tap (default, 2nd press within 4 s) | tap
 *                               #   timeout: seconds before an unapplied change is dropped (default 120, 0 = never)
 *   Put `apply:` at the top level of the card (true or the options map) to hold every toggle, slider, select
 *   and time row; a row can then opt out with `apply: false`. Buttons and read-only values are never held.
 *   The same Apply bar shows in the "?" dialog.
 *
 *   apply: { types: [slider, select, time] }   # card-wide, but only hold these row types (default: toggle, slider,
 *                               #   select and time). Use it to hold sliders and drop-downs and leave switches alone.
 *
 * One Apply box for the whole card (footer):
 *   footer:
 *     title: Not applied yet      # heading of the box when changes are waiting
 *     note: Buttons need a second tap.          # optional small print under the buttons
 *     on_apply: input_button.ev_smart_confirm   # optional: pressed after Apply changes has written everything
 *     actions:                    # buttons that sit in the box; each needs a second tap (confirm: tap for one)
 *       - entity: input_button.ev_smart_cancel
 *         label: Cancel charge
 *       - entity: input_button.ev_smart_confirm
 *         label: Confirm
 *         show_when: { entity: input_boolean.ev_awaiting_confirm, state: "on" }
 *         hide_when_pending: true # hidden while changes are waiting (Apply changes covers it)
 *   With footer: and apply:, held rows get no bar of their own; every change is listed in the one box.
 *
 * Double-tap buttons (fail-safe against fat fingers on a phone):
 *   double_tap: true            # card-wide: every button row needs two taps. The first tap arms it ("Tap again"),
 *                               #   the second within 4 s runs it. A row can opt out with `double_tap: false`.
 *                               #   The button reads e.g. "Run (Double Tap)", so no separate note is needed.
 *   double_tap_note: "Buttons need a double tap."   # optional extra note printed under the title (default: none)
 *
 * Type is picked from the entity domain; force it with  type: toggle | slider | select | time | button | sensor
 * `invert` also works on a binary_sensor shown as a read-only indicator.
 */
(() => {
  const VERSION = '2.6.0';
  if (customElements.get('control-panel-card')) return;

  /* ---------- tiny helpers ---------- */

  const esc = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  // Escape first, then apply a few safe inline patterns.
  const inline = (s) =>
    esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');

  // Minimal markdown: paragraphs, "- " bullets, **bold**, *italic*, `code`.
  const md = (text) => {
    const blocks = String(text || '').trim().split(/\n\s*\n/).filter(Boolean);
    return blocks
      .map((block) => {
        const lines = block.split('\n');
        if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
          return (
            '<ul>' +
            lines.map((l) => '<li>' + inline(l.replace(/^\s*[-*]\s+/, '')) + '</li>').join('') +
            '</ul>'
          );
        }
        return '<p>' + lines.map((l) => inline(l.trim())).join(' ') + '</p>';
      })
      .join('');
  };

  const ENTITY_RE = /^[a-z_]+\.[a-z0-9_]+$/;

  /* ---------- controls for the non-toggle types (shared by rows and dialog) ---------- */

  const CONTROL_CSS = `
    .row[data-state="info"] { border-left-color: var(--tic-accent); }
    .row[data-state="info"] ha-icon { color: var(--tic-accent); }
    .dialog[data-state="info"] { border-top-color: var(--tic-accent); }
    .dialog[data-state="info"] ha-icon { color: var(--tic-accent); }
    .ctl { display: flex; align-items: center; gap: 10px; flex: none; }
    .ctl.toggle { display: contents; }
    .ctl.toggle.lr { display: flex; align-items: center; gap: 2px; flex: none; }
    .ctl.lr .sl, .ctl.lr .sr {
      font: inherit; font-size: 0.8rem; line-height: 1.1; padding: 6px 4px; cursor: pointer; background: none; border: 0;
      color: var(--secondary-text-color); opacity: .6; white-space: nowrap; max-width: 90px; overflow: hidden; text-overflow: ellipsis;
    }
    .ctl.lr .sl.active, .ctl.lr .sr.active { opacity: 1; font-weight: 700; color: var(--tic-accent); }
    .ctl.lr .sl:disabled, .ctl.lr .sr:disabled { cursor: default; }
    .ctl.toggle.lr { flex-wrap: wrap; justify-content: flex-end; }
    .ctl .ovr { display: none; flex-basis: 100%; text-align: right; font-size: 0.72rem; font-weight: 700; color: var(--warning-color, #ffa600); }
    .ctl.over .ovr { display: block; }
    .ctl.over .sw .knob { left: 11px; }
    .lcars .ctl.over .track::after { content: "SET"; color: #000; }
    .lcars .ctl.over .track { background: var(--lc-o); }
    .row[data-state="over"] { border-left-color: var(--warning-color, #ffa600); }
    .row[data-state="over"] ha-icon { color: var(--warning-color, #ffa600); }
    .dialog[data-state="over"] { border-top-color: var(--warning-color, #ffa600); }
    .rng {
      flex: 1 1 auto; min-width: 80px; margin: 0; height: 6px; border-radius: 999px; outline: none;
      -webkit-appearance: none; appearance: none;
      background: linear-gradient(90deg, var(--tic-accent) var(--fill, 50%), var(--tic-off) var(--fill, 50%));
    }
    .rng:disabled { opacity: .4; }
    .rng::-webkit-slider-thumb {
      -webkit-appearance: none; width: 18px; height: 18px; border-radius: 50%; border: 0; cursor: pointer;
      background: var(--tic-accent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--tic-accent) 30%, transparent);
    }
    .rng::-moz-range-thumb {
      width: 18px; height: 18px; border-radius: 50%; border: 0; cursor: pointer;
      background: var(--tic-accent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--tic-accent) 30%, transparent);
    }
    .val { min-width: 56px; text-align: right; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; }
    .ctl.sensor .val { white-space: normal; overflow-wrap: anywhere; text-align: right; padding-right: 6px; }
    .sel {
      font: inherit; max-width: 200px; padding: 6px 8px; cursor: pointer;
      color: var(--primary-text-color); background: var(--card-background-color, #fff); border: 1px solid var(--tic-off);
    }
    .sel.dt { max-width: 240px; }
    .rounded .sel { border-radius: 8px; }
    .act {
      font: inherit; font-size: 0.85rem; padding: 8px 14px; cursor: pointer;
      background: none; border: 1px solid var(--tic-accent); color: var(--tic-accent);
    }
    .rounded .act { border-radius: 18px; }
    .act:disabled, .sel:disabled { opacity: .4; cursor: default; }
    .act.armed { background: var(--warning-color, #ffa000); border-color: var(--warning-color, #ffa000); color: #000; }
    .dtnote { padding: 0 6px 8px; font-size: 0.8rem; color: var(--secondary-text-color); }
    .dark .dtnote { color: #9db8dd; padding: 0 18px 8px; }
    .lcars .dtnote { color: var(--lc-v); padding: 0 14px 8px 92px; letter-spacing: .08em; }

    .row[data-apply="1"] { flex-wrap: wrap; }
    .row[data-pending="1"] { border-left-color: var(--warning-color, #ffa000); }
    .apbar {
      display: none; flex: 1 1 100%; order: 10; box-sizing: border-box; align-items: center; flex-wrap: wrap;
      gap: 8px 10px; padding: 0 14px 10px 20px;
    }
    .apbar.show { display: flex; }
    .apbar .aptxt { flex: 1 1 150px; font-size: 0.85rem; color: var(--secondary-text-color); overflow-wrap: anywhere; }
    .apbar .aptxt b { color: var(--primary-text-color); font-weight: 600; }
    .apb {
      font: inherit; font-size: 0.85rem; padding: 8px 14px; cursor: pointer;
      background: none; border: 1px solid var(--tic-off); color: var(--primary-text-color);
    }
    .apb.go { background: var(--tic-accent); border-color: var(--tic-accent); color: #fff; }
    .apb.go.armed { background: var(--warning-color, #ffa000); border-color: var(--warning-color, #ffa000); color: #000; }
    .rounded .apb { border-radius: 18px; }
    .foot { display: none; }
    ha-card .foot:not(:empty) { display: block; margin: 10px 12px 12px; padding: 10px 12px; border: 1px solid var(--divider-color); border-radius: 12px; }
    ha-card .foot.pending { border-color: var(--warning-color, #ffa000); }
    .foot .ftitle { font-size: 0.8rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--warning-color, #ffa000); margin-bottom: 6px; }
    .foot .fline { font-size: 0.9rem; color: var(--primary-text-color); margin: 2px 0; }
    .foot .fline span { color: var(--secondary-text-color); }
    .foot .fbtns { display: flex; gap: 8px; margin-top: 8px; }
    .foot .fbtns:first-child { margin-top: 0; }
    .foot .apb { flex: 1 1 0; min-height: 40px; }
    .foot .fnote { font-size: 0.75rem; color: var(--secondary-text-color); margin-top: 6px; text-align: center; }
  `;

  const DARK_CTL = `
    .dark .row[data-state="info"] { border-left-color: #0d8bff; }
    .dark .row[data-state="info"] ha-icon, .dark .dialog[data-state="info"] ha-icon { color: #7cc4ff; }
    .dark .rng { background: linear-gradient(90deg, #0d8bff var(--fill, 50%), rgba(255,255,255,.14) var(--fill, 50%)); }
    .dark .rng::-webkit-slider-thumb { background: #4fd1ff; box-shadow: 0 0 0 4px rgba(79,209,255,.28); }
    .dark .rng::-moz-range-thumb { background: #4fd1ff; box-shadow: 0 0 0 4px rgba(79,209,255,.28); }
    .dark .val { color: #fff; }
    .dark .sel { background: #0b1526; color: #eaf2ff; border-color: rgba(255,255,255,.25); color-scheme: dark; }
    .dark .act { border-color: #0d8bff; color: #7cc4ff; background: rgba(13,139,255,.12); }
    .dark .dctl { padding-top: 12px; }
    .dark .apbar .aptxt { color: #9db8dd; }
    .dark .apbar .aptxt b { color: #fff; }
    .dark .apb { color: #cfe1f7; border-color: rgba(255,255,255,.25); }
    .dark .apb.go { background: linear-gradient(135deg, #0d8bff, #0055b3); border-color: transparent; color: #fff; }
    .dark .apb.go.armed { background: #ffb020; color: #1b1200; }
    .dark .apb.armed { background: #ffb020; border-color: #ffb020; color: #1b1200; }
    .dark .foot .fline { color: #fff; }
    .dark .foot .fline span { color: #9db8dd; }
    ha-card.dark .foot { border-color: rgba(255,255,255,.12); }
    ha-card.dark .foot.pending { border-color: #8a6a2a; }
    .dark .row[data-pending="1"] { border-left-color: #ffb020; }
  `;

  const LCARS_CTL = `
    .lcars .row[data-state="info"] ha-icon { color: #000; }
    .lcars .dialog[data-state="info"]::before { background: var(--lc-o); }
    .lcars .ctl { gap: 12px; }
    .lcars .rng { height: 10px; border-radius: 0; background: linear-gradient(90deg, var(--lc-o) var(--fill, 50%), var(--lc-dim) var(--fill, 50%)); }
    .lcars .rng::-webkit-slider-thumb { width: 16px; height: 28px; border-radius: 8px; background: var(--lc-p); box-shadow: none; }
    .lcars .rng::-moz-range-thumb { width: 16px; height: 28px; border-radius: 8px; background: var(--lc-p); box-shadow: none; }
    .lcars .val { color: var(--lc-p); font-size: 1.1rem; font-weight: 400; letter-spacing: .08em; }
    .lcars .sel {
      background: #000; color: var(--lc-p); border: 2px solid var(--lc-b); border-radius: 999px;
      letter-spacing: .08em; text-transform: uppercase; padding: 4px 14px; color-scheme: dark;
    }
    .lcars .act {
      border: 0; background: var(--lc-b); color: #000; border-radius: 999px;
      letter-spacing: .1em; text-transform: uppercase; padding: 8px 18px;
    }
    .lcars .row .ctl.slider { padding: 2px 14px 12px 94px; }
    .lcars .dctl { padding: 6px 14px 10px 22px; }
    .lcars .row .apbar { padding: 2px 14px 12px 94px; }
    .lcars .apbar .aptxt { color: var(--lc-p); letter-spacing: .08em; }
    .lcars .apbar .aptxt b { color: var(--lc-t); font-weight: 400; }
    .lcars .apb { border: 0; background: var(--lc-v); color: #000; border-radius: 999px; letter-spacing: .1em; text-transform: uppercase; padding: 8px 18px; }
    .lcars .apb.go { background: var(--lc-o); }
    .lcars .apb.go.armed { background: var(--lc-t); }
    .lcars .apb.armed { background: var(--lc-t); }
    .lcars .foot .fline { color: var(--lc-t); }
    .lcars .row[data-pending="1"] { --blk: var(--lc-t); }
  `;

  /* ---------- styles ---------- */

  const COMMON_VARS = `
    --tic-accent: var(--tic-accent-color, var(--primary-color, #03a9f4));
    --tic-off: var(--tic-off-color, var(--disabled-text-color, #9e9e9e));
    --tic-font: var(--tic-font-family, inherit);
  `;

  const CARD_CSS = `
    :host { display: block; }
    ha-card { ${COMMON_VARS} font-family: var(--tic-font); padding: 12px; overflow: hidden; }
    .head { display: flex; align-items: baseline; gap: 12px; padding: 4px 4px 10px; }
    .titles { flex: 1; min-width: 0; }
    .title { font-size: 1.15rem; font-weight: 600; color: var(--primary-text-color); }
    .subtitle { font-size: 0.85rem; color: var(--secondary-text-color); }
    .count { font-size: 0.8rem; color: var(--secondary-text-color); white-space: nowrap; }
    .head .hicon { display: none; }
    .group {
      margin: 12px 4px 4px; font-size: 0.75rem; letter-spacing: 0.08em;
      text-transform: uppercase; color: var(--secondary-text-color);
    }
    .group:first-child { margin-top: 0; }
    .list { display: flex; flex-direction: column; gap: 6px; }

    .row {
      display: flex; align-items: center; gap: 4px; min-height: 56px;
      padding: 0 4px 0 0;
      background: var(--secondary-background-color, rgba(127,127,127,.12));
      border-left: 6px solid var(--tic-off);
      transition: background .2s, border-color .2s;
    }
    .angular .row {
      clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px));
    }
    .rounded .row { border-radius: 12px; }
    .row[data-state="on"] {
      border-left-color: var(--tic-accent);
      background: color-mix(in srgb, var(--tic-accent) 14%, var(--secondary-background-color, transparent));
    }
    .row[data-state="unavailable"] { opacity: 0.55; }

    .main {
      flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px;
      padding: 8px 4px 8px 10px; background: none; border: 0; cursor: pointer;
      text-align: left; font: inherit; color: inherit;
    }
    ha-icon { --mdc-icon-size: 24px; color: var(--tic-off); flex: none; }
    .row[data-state="on"] ha-icon { color: var(--tic-accent); }
    .text { display: flex; flex-direction: column; min-width: 0; }
    .name { font-weight: 500; color: var(--primary-text-color); overflow-wrap: anywhere; }
    .brief { font-size: 0.82rem; color: var(--secondary-text-color); overflow-wrap: anywhere; }

    .help, .sw { background: none; border: 0; cursor: pointer; padding: 0; flex: none; }
    .help { width: 44px; height: 44px; display: grid; place-items: center; }
    .help span {
      width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center;
      border: 2px solid var(--secondary-text-color); color: var(--secondary-text-color);
      font-size: 0.8rem; font-weight: 700; line-height: 1; transition: .15s;
    }
    .help:hover span, .help:focus-visible span {
      border-color: var(--tic-accent); color: var(--tic-accent);
    }
    .sw { width: 54px; height: 44px; display: grid; place-items: center; }
    .track {
      width: 38px; height: 20px; border-radius: 10px; position: relative;
      background: var(--tic-off); opacity: .6; transition: .2s;
    }
    .knob {
      position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
      background: #fff; transition: .2s; box-shadow: 0 1px 3px rgba(0,0,0,.4);
    }
    .sw[aria-checked="true"] .track { background: var(--tic-accent); opacity: 1; }
    .sw[aria-checked="true"] .knob { left: 20px; }
    .sw:disabled { cursor: default; }
    button:focus-visible { outline: 2px solid var(--tic-accent); outline-offset: 2px; }
    .empty { padding: 16px; color: var(--secondary-text-color); }
    .row[data-type="slider"] { flex-wrap: wrap; }
    .row .ctl.slider { flex: 1 1 100%; order: 9; padding: 0 14px 10px 20px; box-sizing: border-box; }
    ${CONTROL_CSS}
  `;

  const DIALOG_CSS = `
    :host { ${COMMON_VARS} }
    .overlay {
      position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center;
      justify-content: center; padding: 16px; box-sizing: border-box;
      background: rgba(0,0,0,.55); font-family: var(--tic-font);
    }
    .dialog {
      width: min(520px, 100%); max-height: 85vh; display: flex; flex-direction: column;
      background: var(--card-background-color, #fff); color: var(--primary-text-color);
      border-top: 6px solid var(--tic-off); box-shadow: 0 8px 32px rgba(0,0,0,.5);
    }
    .dialog[data-state="on"] { border-top-color: var(--tic-accent); }
    .angular .dialog {
      clip-path: polygon(0 0, calc(100% - 22px) 0, 100% 22px, 100% 100%, 22px 100%, 0 calc(100% - 22px));
    }
    .rounded .dialog { border-radius: 16px; }
    .dhead { display: flex; align-items: center; gap: 12px; padding: 16px 8px 8px 20px; }
    ha-icon { --mdc-icon-size: 26px; color: var(--tic-off); flex: none; }
    .dialog[data-state="on"] ha-icon { color: var(--tic-accent); }
    .dtitle { flex: 1; font-size: 1.2rem; font-weight: 600; overflow-wrap: anywhere; }
    .close {
      width: 44px; height: 44px; background: none; border: 0; cursor: pointer;
      color: var(--secondary-text-color); font-size: 1.6rem; line-height: 1;
    }
    .dstate {
      display: flex; align-items: center; gap: 12px; padding: 0 8px 4px 20px;
      color: var(--secondary-text-color); font-size: 0.9rem;
    }
    .dstate .label { flex: 1; }
    .sw { width: 54px; height: 44px; display: grid; place-items: center; background: none; border: 0; cursor: pointer; padding: 0; }
    .track { width: 38px; height: 20px; border-radius: 10px; position: relative; background: var(--tic-off); opacity: .6; transition: .2s; }
    .knob { position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: .2s; box-shadow: 0 1px 3px rgba(0,0,0,.4); }
    .sw[aria-checked="true"] .track { background: var(--tic-accent); opacity: 1; }
    .sw[aria-checked="true"] .knob { left: 20px; }
    .sw:disabled { cursor: default; }
    .dbody { padding: 8px 20px 12px; overflow-y: auto; line-height: 1.5; }
    .dbody p { margin: 0 0 12px; }
    .dbody ul { margin: 0 0 12px; padding-left: 22px; }
    .dbody code { background: var(--secondary-background-color, rgba(127,127,127,.2)); padding: 1px 5px; border-radius: 4px; }
    .dfoot { display: flex; align-items: center; gap: 12px; padding: 8px 12px 16px 20px; }
    .eid { flex: 1; min-width: 0; font-size: 0.75rem; color: var(--secondary-text-color); overflow-wrap: anywhere; }
    .more {
      background: none; border: 1px solid var(--tic-accent); color: var(--tic-accent);
      padding: 8px 14px; cursor: pointer; font: inherit; font-size: 0.85rem;
    }
    .rounded .more { border-radius: 18px; }
    button:focus-visible { outline: 2px solid var(--tic-accent); outline-offset: 2px; }
    .dctl { display: flex; padding: 4px 20px 8px; }
    .dialog .apbar { padding: 0 20px 8px; }
    .dctl .ctl { flex: 1 1 auto; }
    ${CONTROL_CSS}
  `;

  /* ---------- LCARS look (layered on top of the normal CSS when style: lcars) ---------- */

  const LCARS_VARS = `
    --lc-o:#ff9900; --lc-p:#ffcc99; --lc-v:#cc99cc; --lc-b:#9999ff; --lc-t:#ffcc66; --lc-dim:#4a3d5c;
    --tic-accent: var(--lc-o); --tic-off: var(--lc-dim);
  `;
  const LCARS_FONT = 'Antonio, Okuda, "Helvetica Neue", Arial, sans-serif';

  const LCARS_CARD_CSS = `
    ha-card.lcars {
      ${LCARS_VARS}
      background:#000; padding:0 0 16px; border-radius:36px 8px 8px 8px;
      font-family:${LCARS_FONT}; letter-spacing:.06em; text-transform:uppercase;
    }
    .lcars .head { position:relative; padding:0; gap:0; min-height:56px; align-items:stretch; margin-bottom:18px; }
    .lcars .head::before { content:""; flex:0 0 86px; background:var(--lc-o); border-radius:36px 0 0 0; margin-right:6px; }
    .lcars .head::after {
      content:""; position:absolute; left:0; right:0; bottom:-7px; height:6px;
      background:linear-gradient(90deg, var(--lc-o) 0 86px, #000 86px 92px, var(--lc-v) 92px 55%, #000 55% calc(55% + 6px), var(--lc-b) calc(55% + 6px) 100%);
    }
    .lcars .titles { display:flex; flex-direction:column; justify-content:center; padding:10px 0; }
    .lcars .title { color:var(--lc-o); font-size:1.5rem; font-weight:400; letter-spacing:.12em; line-height:1.1; }
    .lcars .subtitle { color:var(--lc-v); font-size:.85rem; letter-spacing:.14em; }
    .lcars .count {
      align-self:center; margin-right:14px; background:var(--lc-v); color:#000;
      padding:5px 16px 5px 12px; border-radius:0 18px 18px 0; font-size:.9rem; letter-spacing:.1em;
    }
    .lcars .list { gap:6px; padding-right:14px; }
    .lcars .group { margin:14px 14px 4px 92px; color:var(--lc-v); font-size:.85rem; letter-spacing:.16em; }
    .lcars .group:first-child { margin-top:0; }

    .lcars .row {
      --blk: var(--lc-o);
      background:#000; border-left:0; border-radius:0; clip-path:none;
      min-height:54px; padding:0; gap:6px; align-items:stretch;
    }
    .lcars .row[data-c="1"] { --blk: var(--lc-v); }
    .lcars .row[data-c="2"] { --blk: var(--lc-b); }
    .lcars .row[data-c="3"] { --blk: var(--lc-t); }
    .lcars .row[data-state="off"] { --blk: var(--lc-dim); }
    .lcars .row[data-state="on"] { background:#000; }
    .lcars .main { padding:0 8px 0 0; gap:14px; align-items:stretch; }
    .lcars ha-icon {
      --mdc-icon-size:28px; display:flex; align-items:center; justify-content:center;
      flex:none; align-self:stretch; width:80px; background:var(--blk); color:#000;
      border-radius:27px 0 0 27px;
    }
    .lcars .row[data-state="on"] ha-icon, .lcars .row[data-state="off"] ha-icon { color:#000; }
    .lcars .row[data-state="off"] ha-icon { color:var(--lc-p); }
    .lcars .text { justify-content:center; }
    .lcars .name { color:var(--lc-p); font-size:1.1rem; font-weight:400; letter-spacing:.1em; }
    .lcars .brief { color:var(--lc-v); font-size:.85rem; letter-spacing:.03em; text-transform:none; }

    .lcars .help { width:48px; }
    .lcars .help span {
      width:28px; height:28px; border:0; background:var(--lc-b); color:#000;
      font-size:1.05rem; font-weight:400; font-family:inherit;
    }
    .lcars .help:hover span, .lcars .help:focus-visible span { background:var(--lc-p); color:#000; border:0; }
    .lcars .sw { width:76px; }
    .lcars .track {
      width:62px; height:28px; border-radius:14px; background:var(--lc-dim); opacity:1;
      display:grid; place-items:center;
    }
    .lcars .track::after { content:"OFF"; color:var(--lc-p); font-size:.85rem; letter-spacing:.1em; }
    .lcars .sw[aria-checked="true"] .track { background:var(--lc-o); }
    .lcars .sw[aria-checked="true"] .track::after { content:"ON"; color:#000; }
    .lcars .knob { display:none; }
    .lcars .empty { color:var(--lc-v); }
    ${LCARS_CTL}
  `;

  const LCARS_DIALOG_CSS = `
    .overlay.lcars { ${LCARS_VARS} font-family:${LCARS_FONT}; }
    .lcars .dialog {
      background:#000; border:0; border-radius:36px 8px 8px 8px; clip-path:none; box-shadow:none;
      letter-spacing:.06em; text-transform:uppercase; overflow:hidden;
    }
    .lcars .dialog::before { content:""; flex:none; height:18px; background:var(--lc-dim); border-radius:36px 8px 0 0; margin-bottom:6px; }
    .lcars .dialog[data-state="on"]::before { background:var(--lc-o); }
    .lcars .dhead { padding:10px 14px 6px 22px; }
    .lcars ha-icon { color:var(--lc-v); }
    .lcars .dialog[data-state="on"] ha-icon { color:var(--lc-o); }
    .lcars .dtitle { color:var(--lc-o); font-size:1.5rem; font-weight:400; letter-spacing:.12em; }
    .lcars .close {
      width:auto; height:34px; padding:0 18px; border-radius:17px; background:var(--lc-v); color:#000;
      font:inherit; font-size:1rem; letter-spacing:.12em;
    }
    .lcars .dstate { padding:0 14px 6px 22px; color:var(--lc-v); font-size:1rem; letter-spacing:.14em; }
    .lcars .track { width:62px; height:28px; border-radius:14px; background:var(--lc-dim); opacity:1; display:grid; place-items:center; }
    .lcars .track::after { content:"OFF"; color:var(--lc-p); font-size:.85rem; letter-spacing:.1em; }
    .lcars .sw[aria-checked="true"] .track { background:var(--lc-o); }
    .lcars .sw[aria-checked="true"] .track::after { content:"ON"; color:#000; }
    .lcars .sw { width:76px; }
    .lcars .knob { display:none; }
    .lcars .dbody { color:var(--lc-p); font-size:1.1rem; letter-spacing:.02em; text-transform:none; padding:8px 22px 14px; }
    .lcars .dbody code { background:#1c1626; color:var(--lc-t); }
    .lcars .dfoot { padding:8px 14px 18px 22px; }
    .lcars .eid { text-transform:none; letter-spacing:.02em; color:var(--lc-v); }
    .lcars .more { border:0; background:var(--lc-b); color:#000; border-radius:17px; padding:8px 18px; font:inherit; font-size:.95rem; letter-spacing:.1em; }
    ${LCARS_CTL}
  `;

  /* ---------- dark look: the Victron ESS card's blue (layered on top of the light CSS) ---------- */

  const DARK_GRADIENT = 'linear-gradient(120deg, #062a4d 0%, #0c4a86 45%, #0b3a6b 100%)';
  const DARK_FONT = 'var(--paper-font-body1_-_font-family, "Segoe UI", Roboto, sans-serif)';

  const DARK_CARD_CSS = `
    @keyframes ticGradient { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
    ha-card.dark {
      --tic-accent: #0d8bff; --tic-off: rgba(255,255,255,.22);
      background: #0b1526; color: #eaf2ff; padding: 0 0 16px; border-radius: 18px; font-family: ${DARK_FONT};
    }
    .dark .head {
      position: relative; align-items: center; gap: 12px; padding: 16px 18px 14px; margin-bottom: 12px;
      background: ${DARK_GRADIENT}; background-size: 220% 220%; animation: ticGradient 10s ease infinite;
    }
    .dark .head::after {
      content: ""; position: absolute; inset: 0; pointer-events: none;
      background: radial-gradient(circle at 85% -10%, rgba(0,180,255,.35), transparent 55%);
    }
    .dark .head .hicon {
      display: flex; align-items: center; justify-content: center; flex: none; z-index: 1;
      width: 42px; height: 42px; border-radius: 12px; color: #fff; --mdc-icon-size: 24px;
      background: radial-gradient(circle at 30% 30%, #35b6ff, #0071c5 60%, #023e73 100%);
      box-shadow: 0 0 0 1px rgba(255,255,255,.15) inset, 0 4px 14px rgba(0,120,220,.55);
    }
    .dark .titles { z-index: 1; }
    .dark .title { color: #fff; font-size: 16px; font-weight: 700; letter-spacing: .2px; }
    .dark .subtitle { color: #a9d4ff; opacity: .85; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; }
    .dark .count {
      z-index: 1; font-size: 11px; font-weight: 600; padding: 5px 10px; border-radius: 999px;
      background: rgba(255,255,255,.12); color: #dff0ff; border: 1px solid rgba(255,255,255,.18);
    }
    .dark .list { padding: 0 14px; }
    .dark .group { margin: 14px 4px 4px; color: #87a6cc; font-size: 11px; font-weight: 700; letter-spacing: .06em; }
    .dark .group:first-child { margin-top: 0; }

    .dark .row {
      background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.06);
      border-left: 6px solid var(--tic-off);
    }
    .dark .row[data-state="on"] { background: rgba(13,139,255,.16); border-left-color: #0d8bff; }
    .dark .name { color: #fff; }
    .dark .brief { color: #9db8dd; }
    .dark ha-icon { color: #6f89ad; }
    .dark .row[data-state="on"] ha-icon { color: #4fd1ff; }
    .dark .help span { border-color: #87a6cc; color: #87a6cc; }
    .dark .help:hover span, .dark .help:focus-visible span { border-color: #4fd1ff; color: #4fd1ff; }
    .dark .track { background: rgba(255,255,255,.14); opacity: 1; }
    .dark .sw[aria-checked="true"] .track { background: linear-gradient(135deg, #0d8bff, #0055b3); }
    .dark .empty { color: #9db8dd; }
    ${DARK_CTL}
  `;

  const DARK_DIALOG_CSS = `
    .overlay.dark { --tic-accent: #0d8bff; --tic-off: rgba(255,255,255,.22); font-family: ${DARK_FONT}; }
    .dark .dialog { background: #0b1526; color: #eaf2ff; border-top: 0; box-shadow: 0 8px 32px rgba(0,0,0,.6); overflow: hidden; }
    .dark.rounded .dialog { border-radius: 18px; }
    .dark .dhead { background: ${DARK_GRADIENT}; padding: 14px 8px 12px 20px; }
    .dark ha-icon { color: #a9d4ff; }
    .dark .dialog[data-state="on"] ha-icon { color: #4fd1ff; }
    .dark .dtitle { color: #fff; font-size: 1.1rem; font-weight: 700; }
    .dark .close { color: #a9d4ff; }
    .dark .dstate { padding-top: 12px; color: #9db8dd; }
    .dark .track { background: rgba(255,255,255,.14); opacity: 1; }
    .dark .sw[aria-checked="true"] .track { background: linear-gradient(135deg, #0d8bff, #0055b3); }
    .dark .dbody { color: #cfe1f7; }
    .dark .dbody code { background: rgba(255,255,255,.1); }
    .dark .eid { color: #87a6cc; }
    .dark .more { border-color: #0d8bff; color: #7cc4ff; }
    ${DARK_CTL}
  `;

  /* ---------- the card ---------- */

  const TOGGLE_DOMAINS = ['input_boolean', 'switch', 'light', 'fan', 'automation', 'humidifier', 'siren', 'remote', 'group'];
  const SLIDER_DOMAINS = ['input_number', 'number'];
  const SELECT_DOMAINS = ['input_select', 'select'];
  const TIME_DOMAINS = ['input_datetime'];
  const BUTTON_DOMAINS = ['input_button', 'button', 'script', 'scene'];
  const TYPES = ['toggle', 'slider', 'select', 'time', 'button', 'sensor'];
  const sameValue = (a, b) => {
    if (a === undefined || b === undefined || a === '' || b === '') return false;
    const x = Number(a), y = Number(b);
    return isFinite(x) && isFinite(y) ? x === y : String(a) === String(b);
  };
  const domainOf = (id) => String(id).split('.')[0];
  const prettify = (o) => {
    const s = String(o).replace(/_/g, ' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  const resolveType = (entity) => {
    const d = domainOf(entity);
    if (TOGGLE_DOMAINS.includes(d)) return 'toggle';
    if (SLIDER_DOMAINS.includes(d)) return 'slider';
    if (SELECT_DOMAINS.includes(d)) return 'select';
    if (TIME_DOMAINS.includes(d)) return 'time';
    if (BUTTON_DOMAINS.includes(d)) return 'button';
    return 'sensor'; // sensor, binary_sensor, anything else: read-only display
  };
  const DEFAULT_ICONS = {
    slider: 'mdi:tune-variant',
    select: 'mdi:format-list-bulleted',
    time: 'mdi:clock-outline',
    button: 'mdi:gesture-tap-button',
    sensor: 'mdi:eye-outline',
  };

  class ControlPanelCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._config = null;
      this._hass = null;
      this._rows = [];
      this._dlg = null;
      this._onKey = this._onKey.bind(this);
    }

    static getStubConfig(hass) {
      const first = hass && Object.keys(hass.states).find((e) => e.startsWith('input_boolean.'));
      return {
        title: 'Settings',
        toggles: [
          {
            entity: first || 'input_boolean.example',
            brief: 'One line shown under the name',
            description: 'The longer explanation shown when the ? is tapped.',
          },
        ],
      };
    }

    setConfig(config) {
      const list = config && (config.toggles || config.entities || config.items);
      if (!Array.isArray(list) || list.length === 0) {
        throw new Error('control-panel-card: "toggles" (or "entities") must be a non-empty list');
      }
      const toggles = list.map((t, i) => {
        const item = typeof t === 'string' ? { entity: t } : { ...t };
        if (!item.entity || !ENTITY_RE.test(item.entity)) {
          throw new Error(`control-panel-card: toggles[${i}] needs a valid "entity" (e.g. input_boolean.foo)`);
        }
        if (item.type !== undefined && !TYPES.includes(item.type)) {
          throw new Error(`control-panel-card: toggles[${i}].type must be one of ${TYPES.join(', ')} (got "${item.type}")`);
        }
        item._type = item.type || resolveType(item.entity);
        item.invert = item.invert === true || item.invert === 'true';
        item._dt = item._type === 'button' && (item.double_tap !== undefined ? !!item.double_tap : !!config.double_tap);
        item._apply = null;
        const wanted = item.apply !== undefined ? item.apply : config.apply;
        const obj0 = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
        const heldTypes = item.apply !== undefined && item.apply !== false
          ? ['toggle', 'slider', 'select', 'time']
          : Array.isArray(obj0(config.apply).types) ? obj0(config.apply).types : ['toggle', 'slider', 'select', 'time'];
        if (wanted && ['toggle', 'slider', 'select', 'time'].includes(item._type) && heldTypes.includes(item._type)) {
          const obj = obj0;
          const a = { ...obj(config.apply), ...obj(item.apply) };
          const confirm = a.confirm === undefined ? 'double_tap' : a.confirm;
          if (!['double_tap', 'tap'].includes(confirm)) {
            throw new Error(`control-panel-card: toggles[${i}] apply.confirm must be double_tap or tap`);
          }
          const timeout = a.timeout === undefined ? 120 : Number(a.timeout);
          if (!Number.isFinite(timeout) || timeout < 0) {
            throw new Error(`control-panel-card: toggles[${i}] apply.timeout must be a number >= 0`);
          }
          item._apply = { confirm, timeout, label: a.label || null };
        }
        return item;
      });
      // Older values still accepted: style "normal" = light; style "angular"/"rounded" = light + corners.
      const rawStyle = config.style === undefined ? 'light' : config.style;
      const legacyCorners = rawStyle === 'angular' || rawStyle === 'rounded' ? rawStyle : null;
      let style = legacyCorners || rawStyle === 'normal' ? 'light' : rawStyle;
      if (!['dark', 'light', 'lcars'].includes(style)) {
        throw new Error(`control-panel-card: style must be dark, light or lcars (got "${rawStyle}")`);
      }
      if (config.line_style !== undefined && !['curved', 'angular'].includes(config.line_style)) {
        throw new Error(`control-panel-card: line_style must be curved or angular (got "${config.line_style}")`);
      }
      const corners = config.line_style
        ? (config.line_style === 'curved' ? 'rounded' : 'angular')
        : ((config.corners || legacyCorners || 'angular') === 'rounded' ? 'rounded' : 'angular');
      let footer = null;
      if (config.footer) {
        const f = config.footer;
        const actions = Array.isArray(f.actions) ? f.actions : [];
        actions.forEach((a, i) => {
          if (!a || !ENTITY_RE.test(a.entity || '') || !BUTTON_DOMAINS.includes(domainOf(a.entity))) {
            throw new Error(`control-panel-card: footer.actions[${i}] needs a button, input_button, script or scene entity`);
          }
          if (a.show_when && !ENTITY_RE.test(a.show_when.entity || '')) {
            throw new Error(`control-panel-card: footer.actions[${i}].show_when needs a valid "entity"`);
          }
        });
        if (f.on_apply && (!ENTITY_RE.test(f.on_apply) || !BUTTON_DOMAINS.includes(domainOf(f.on_apply)))) {
          throw new Error('control-panel-card: footer.on_apply must be a button, input_button, script or scene entity');
        }
        footer = { ...f, actions };
      }
      this._config = { ...config, style, corners, toggles, footer };
      Object.values(this._pendTimers || {}).forEach(clearTimeout);
      Object.values(this._armTimers || {}).forEach(clearTimeout);
      this._pend = {};
      this._armed = {};
      this._pendTimers = {};
      this._armTimers = {};
      this._build();
      if (this._hass) this._update();
    }

    set hass(hass) {
      this._hass = hass;
      this._update();
    }

    getCardSize() {
      return 1 + (this._config ? this._config.toggles.length : 1);
    }

    getGridOptions() {
      return { columns: 12, min_columns: 6, rows: 'auto' };
    }

    disconnectedCallback() {
      this._closeDialog(false);
    }

    _themeClass() {
      const c = this._config;
      return c.style === 'lcars' ? 'lcars' : `${c.style} ${c.corners}`;
    }

    _themeCss(kind) {
      const s = this._config.style;
      if (s === 'lcars') return kind === 'card' ? LCARS_CARD_CSS : LCARS_DIALOG_CSS;
      if (s === 'dark') return kind === 'card' ? DARK_CARD_CSS : DARK_DIALOG_CSS;
      return '';
    }

    /* --- structure (built once per config, then only updated) --- */

    _build() {
      this._closeDialog(false);
      const c = this._config;
      const root = this.shadowRoot;
      // Header badge icon: only the dark style shows it (hidden by CSS everywhere else).
      const headIcon = `<ha-icon class="hicon" icon="${esc(c.header_icon || 'mdi:tune-variant')}"></ha-icon>`;
      root.innerHTML = `
        <style>${CARD_CSS}${this._themeCss('card')}</style>
        <ha-card class="${this._themeClass()}">
          ${
            c.title || c.subtitle
              ? `<div class="head">${headIcon}<div class="titles">
                   ${c.title ? `<div class="title">${esc(c.title)}</div>` : ''}
                   ${c.subtitle ? `<div class="subtitle">${esc(c.subtitle)}</div>` : ''}
                 </div><div class="count"></div></div>`
              : `<div class="head">${headIcon}<div class="titles"></div><div class="count"></div></div>`
          }
          ${
            c.toggles.some((t) => t._dt) && c.double_tap_note
              ? `<div class="dtnote">${esc(c.double_tap_note)}</div>`
              : ''
          }
          <div class="list"></div>
          <div class="foot"></div>
        </ha-card>`;
      this._countEl = root.querySelector('.count');
      const list = root.querySelector('.list');
      this._rows = [];
      let lastGroup = null;
      this._foot = c.footer ? this._makeFooter(root.querySelector('.foot')) : null;

      c.toggles.forEach((t, i) => {
        if (t.group && t.group !== lastGroup) {
          const g = document.createElement('div');
          g.className = 'group';
          g.textContent = t.group;
          list.appendChild(g);
        }
        lastGroup = t.group || lastGroup;

        const row = document.createElement('div');
        row.className = 'row';
        row.dataset.c = String(i % 4); // lcars colour block cycles through four colours
        row.dataset.type = t._type;
        row.innerHTML = `
          <button class="main" type="button">
            <ha-icon></ha-icon>
            <span class="text"><span class="name"></span><span class="brief"></span></span>
          </button>
          <button class="help" type="button" title="What does this do?"><span>?</span></button>`;
        const ctl = this._control(t);
        row.appendChild(ctl.el);
        const bar = t._apply && !c.footer ? this._makeBar(t) : null;
        if (bar) {
          row.dataset.apply = '1';
          row.appendChild(bar.el);
        }
        const refs = {
          t,
          i,
          ctl,
          bar,
          el: row,
          icon: row.querySelector('ha-icon'),
          name: row.querySelector('.name'),
          brief: row.querySelector('.brief'),
          help: row.querySelector('.help'),
        };
        refs.brief.style.display = t.brief ? '' : 'none';
        refs.brief.textContent = t.brief || '';

        row.querySelector('.main').addEventListener('click', () => this._moreInfo(t.entity));
        refs.help.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this._openDialog(i, refs.help);
        });
        list.appendChild(row);
        this._rows.push(refs);
      });
    }

    /* --- controls: one per entity type, used both in the row and in the "?" dialog --- */

    _control(t) {
      const entity = t.entity;
      const dom = domainOf(entity);
      const call = (service, data, d = dom) => {
        if (!this._hass) return;
        const done = this._hass.callService(d, service, { entity_id: entity, ...data });
        this._haptic();
        return done;
      };
      const wrap = document.createElement('div');
      wrap.className = `ctl ${t._type}`;

      if (t._type === 'toggle') {
        const lr = !!(t.left_label || t.right_label);
        const sideBtn = (cls, txt) => (txt ? `<button class="${cls}" type="button">${esc(txt)}</button>` : `<span class="${cls}"></span>`);
        wrap.innerHTML =
          (lr ? sideBtn('sl', t.left_label) : '') +
          '<button class="sw" type="button" role="switch" aria-checked="false"><span class="track"><span class="knob"></span></span></button>' +
          (lr ? sideBtn('sr', t.right_label) : '') +
          '<span class="ovr"></span>';
        if (lr) wrap.classList.add('lr');
        const ovr = wrap.querySelector('.ovr');
        const sw = wrap.querySelector('.sw');
        const sl = wrap.querySelector('.sl');
        const sr = wrap.querySelector('.sr');
        sw.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this._toggleAction(t);
        });
        // Tapping the word of the side that is NOT active flips the switch.
        if (sl) sl.addEventListener('click', (ev) => { ev.stopPropagation(); if (!sl.classList.contains('active')) this._toggleAction(t, 'off'); });
        if (sr) sr.addEventListener('click', (ev) => { ev.stopPropagation(); if (!sr.classList.contains('active')) this._toggleAction(t, 'on'); });
        return {
          el: wrap,
          update: (s) => {
            wrap.classList.toggle('over', s.state === 'over');
            if (ovr) ovr.textContent = s.state === 'over' ? s.text : '';
            sw.setAttribute('aria-checked', s.state === 'over' ? 'mixed' : String(s.state === 'on'));
            sw.setAttribute('aria-label', `${s.name}: ${s.text}`);
            sw.disabled = s.state === 'unavailable';
            if (sl) { sl.classList.toggle('active', s.state === 'off'); sl.disabled = s.state === 'unavailable'; }
            if (sr) { sr.classList.toggle('active', s.state === 'on'); sr.disabled = s.state === 'unavailable'; }
          },
        };
      }

      if (t._type === 'slider') {
        wrap.innerHTML = '<input type="range" class="rng"><span class="val">—</span>';
        const rng = wrap.querySelector('.rng');
        const val = wrap.querySelector('.val');
        let dragging = false;
        let unit = '';
        const paint = (v) => {
          const min = parseFloat(rng.min), max = parseFloat(rng.max);
          const pct = ((v - min) / (max - min || 1)) * 100;
          rng.style.setProperty('--fill', `${Math.min(100, Math.max(0, pct))}%`);
          val.textContent = `${v}${unit ? ' ' + unit : ''}`;
        };
        rng.addEventListener('input', () => {
          dragging = true;
          paint(parseFloat(rng.value));
        });
        rng.addEventListener('change', () => {
          const v = parseFloat(rng.value);
          const real = this._hass && this._hass.states[entity];
          dragging = false;
          this._stage(t, String(v), real ? String(parseFloat(real.state)) : '', (n) => `${n}${unit ? ' ' + unit : ''}`, () => call('set_value', { value: v }));
        });
        return {
          el: wrap,
          update: (s) => {
            if (dragging) return;
            const a = (s.st && s.st.attributes) || {};
            const pick = (...v) => v.map(Number).find((n, i) => v[i] !== undefined && v[i] !== null && v[i] !== '' && Number.isFinite(n));
            const min = pick(t.min, a.min, 0);
            const max = pick(t.max, a.max, 100);
            rng.min = min;
            rng.max = max;
            rng.step = pick(t.step, a.step, 1);
            unit = t.unit !== undefined ? t.unit : (a.unit_of_measurement || '');
            const v = parseFloat(s.raw);
            const ok = s.state !== 'unavailable' && Number.isFinite(v);
            rng.disabled = !ok;
            if (!ok) { val.textContent = '—'; return; }
            rng.value = v;
            paint(v);
          },
        };
      }

      if (t._type === 'select') {
        wrap.innerHTML = '<select class="sel"></select>';
        const sel = wrap.firstChild;
        let sig = null;
        sel.addEventListener('click', (ev) => ev.stopPropagation());
        sel.addEventListener('change', () => {
          const o = sel.value;
          const real = this._hass && this._hass.states[entity];
          const labels = t.option_labels || {};
          this._stage(t, o, real ? real.state : '', (n) => labels[n] || prettify(n), () => call('select_option', { option: o }));
        });
        return {
          el: wrap,
          update: (s) => {
            const a = (s.st && s.st.attributes) || {};
            const opts = Array.isArray(t.options) ? t.options : Array.isArray(a.options) ? a.options : [];
            const labels = t.option_labels || {};
            const nsig = opts.join('|') + '#' + JSON.stringify(labels);
            if (nsig !== sig) {
              sig = nsig;
              sel.innerHTML = '';
              opts.forEach((o) => {
                const op = document.createElement('option');
                op.value = o;
                op.textContent = labels[o] || prettify(o);
                sel.appendChild(op);
              });
            }
            sel.disabled = s.state === 'unavailable';
            if (sel.value !== s.raw && opts.includes(s.raw)) sel.value = s.raw;
          },
        };
      }

      if (t._type === 'time') {
        // input_datetime. Time only: a drop-down of times every `time_step` minutes (default 30).
        // Date only / date+time: the browser's own date or date+time picker.
        const stepMin = Math.max(1, Math.min(720, parseInt(t.time_step, 10) || 30));
        const pad = (n) => String(n).padStart(2, '0');
        const useList = String(t.time_picker || 'native').toLowerCase() === 'list';
        let mode = null; // 'time' | 'date' | 'datetime'
        let ctrl = null;
        let sig = null;
        const make = (m) => {
          wrap.innerHTML = '';
          if (m === 'time' && useList) {
            ctrl = document.createElement('select');
            ctrl.className = 'sel';
          } else if (m === 'time') {
            ctrl = document.createElement('input');
            ctrl.type = 'time';
            ctrl.className = 'sel dt';
          } else {
            ctrl = document.createElement('input');
            ctrl.type = m === 'date' ? 'date' : 'datetime-local';
            ctrl.className = 'sel dt';
          }
          ctrl.addEventListener('click', (ev) => ev.stopPropagation());
          ctrl.addEventListener('change', () => {
            const v = ctrl.value;
            if (!v) return;
            const real = this._hass && this._hass.states[entity];
            const rawNow = real ? real.state : '';
            const shown = (n) => String(n).replace(/^(\d{2}:\d{2}):00$/, '$1').replace(/^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}):00$/, '$1');
            if (m === 'time') this._stage(t, v + ':00', rawNow, shown, () => call('set_datetime', { time: v + ':00' }));
            else if (m === 'date') this._stage(t, v, rawNow, shown, () => call('set_datetime', { date: v }));
            else {
              const dt = v.replace('T', ' ') + ':00';
              this._stage(t, dt, rawNow, shown, () => call('set_datetime', { datetime: dt }));
            }
          });
          wrap.appendChild(ctrl);
          mode = m;
          sig = null;
        };
        return {
          el: wrap,
          update: (s) => {
            const a = (s.st && s.st.attributes) || {};
            const hasDate = a.has_date === true;
            const hasTime = a.has_time !== false;
            const m = hasDate ? (hasTime ? 'datetime' : 'date') : 'time';
            if (m !== mode) make(m);
            ctrl.disabled = s.state === 'unavailable';
            const raw = String(s.raw || '');
            if (m === 'time' && !useList) {
              const cur = /^\d{2}:\d{2}/.test(raw) ? raw.slice(0, 5) : '';
              if (ctrl.value !== cur) ctrl.value = cur;
            } else if (m === 'time') {
              const cur = /^\d{2}:\d{2}/.test(raw) ? raw.slice(0, 5) : '';
              const opts = [];
              for (let mins = 0; mins < 1440; mins += stepMin) opts.push(`${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`);
              if (cur && !opts.includes(cur)) { opts.push(cur); opts.sort(); }
              const nsig = (cur ? '' : '!') + opts.join('|');
              if (nsig !== sig) {
                sig = nsig;
                ctrl.innerHTML = '';
                if (!cur) {
                  const ph = document.createElement('option');
                  ph.value = '';
                  ph.textContent = '--:--';
                  ph.disabled = true;
                  ph.selected = true;
                  ctrl.appendChild(ph);
                }
                opts.forEach((o) => {
                  const op = document.createElement('option');
                  op.value = o;
                  op.textContent = o;
                  ctrl.appendChild(op);
                });
              }
              if (cur && ctrl.value !== cur) ctrl.value = cur;
            } else if (m === 'date') {
              const d = /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : '';
              if (ctrl.value !== d) ctrl.value = d;
            } else {
              const mm = raw.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
              const dt = mm ? `${mm[1]}T${mm[2]}` : '';
              if (ctrl.value !== dt) ctrl.value = dt;
            }
          },
        };
      }

      if (t._type === 'button') {
        wrap.innerHTML = '<button class="act" type="button"></button>';
        const b = wrap.firstChild;
        b.textContent = t.button_label || (dom === 'script' ? 'Run' : dom === 'scene' ? 'Apply' : 'Press');
        if (t._dt) b.textContent += ' (Double Tap)';
        const label = b.textContent;
        let armTimer = null;
        const disarm = () => { clearTimeout(armTimer); armTimer = null; b.classList.remove('armed'); b.textContent = label; };
        b.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (t._dt && !armTimer) {
            b.classList.add('armed');
            b.textContent = 'Tap again';
            armTimer = setTimeout(disarm, 4000);
            return;
          }
          if (t._dt) disarm();
          if (dom === 'input_button' || dom === 'button') call('press');
          else if (dom === 'script' || dom === 'scene') call('turn_on');
          else call('turn_on', {}, 'homeassistant');
        });
        return { el: wrap, update: (s) => { b.disabled = s.state === 'unavailable'; } };
      }

      // sensor: read-only value
      wrap.innerHTML = '<span class="val"></span>';
      const val = wrap.firstChild;
      return {
        el: wrap,
        update: (s) => {
          if (val.textContent !== s.text) val.textContent = s.text;
        },
      };
    }

    /* --- state --- */

    // `state` is what the card DISPLAYS: on / off / info (a value, not an on/off thing) / unavailable.
    // With invert: true an entity that is on is shown as off (and the other way round); the switch
    // still flips the real entity, only the picture and the words are reversed.
    _stateOf(t) {
      const st = this._hass && this._hass.states[t.entity];
      const pend = t._apply && this._pend ? this._pend[t.entity] : null;
      const raw = pend ? pend.value : st ? st.state : 'unavailable'; // a change waiting for Apply is shown as if done
      const binary = t._type === 'toggle' || domainOf(t.entity) === 'binary_sensor';
      let state;
      let text;
      if (raw === 'unavailable' || !st || (raw === 'unknown' && t._type === 'toggle')) {
        state = 'unavailable';
        text = 'Unavailable';
      } else if (t._type === 'toggle' && (t.on_value !== undefined || t.off_value !== undefined)) {
        // a switch on a number / drop-down: on_value = right side, off_value = left side, anything else = overridden
        if (sameValue(raw, t.on_value)) { state = 'on'; text = t.on_label || String(t.on_value); }
        else if (sameValue(raw, t.off_value)) { state = 'off'; text = t.off_label || String(t.off_value); }
        else {
          const n = Number(raw);
          const u = st.attributes.unit_of_measurement;
          state = 'over';
          text = `Overridden (${raw !== '' && isFinite(n) ? n : raw}${u ? (u === '%' ? '%' : ' ' + u) : ''})`;
        }
      } else if (binary && (raw === 'on' || raw === 'off')) {
        state = (raw === 'on') !== !!t.invert ? 'on' : 'off';
        text = state === 'on' ? t.on_label || 'On' : t.off_label || 'Off';
      } else if (binary) {
        state = 'unavailable';
        text = raw;
      } else {
        state = 'info';
        text = raw;
        if (pend) {
          text = pend.fmt(raw);
        } else if (typeof this._hass.formatEntityState === 'function') {
          try { text = this._hass.formatEntityState(st); } catch (e) { /* keep raw */ }
        } else if (st.attributes.unit_of_measurement) {
          text = `${raw} ${st.attributes.unit_of_measurement}`;
        }
      }
      return {
        st,
        raw,
        state,
        text,
        name: t.name || (st && st.attributes.friendly_name) || t.entity,
        icon:
          t.icon ||
          (st && st.attributes.icon) ||
          (state === 'over'
            ? 'mdi:alert-circle-outline'
            : t._type === 'toggle' || binary
              ? state === 'on' ? 'mdi:toggle-switch' : 'mdi:toggle-switch-off-outline'
              : DEFAULT_ICONS[t._type]),
      };
    }

    _update() {
      if (!this._hass || !this._rows.length) return;
      let on = 0;
      let n = 0;
      this._rows.forEach((r) => {
        const s = this._stateOf(r.t);
        if (r.t._type === 'toggle') {
          n += 1;
          if (s.state === 'on') on += 1;
        }
        r.el.dataset.state = s.state;
        if (r.name.textContent !== s.name) r.name.textContent = s.name;
        if (r.icon.getAttribute('icon') !== s.icon) r.icon.setAttribute('icon', s.icon);
        r.ctl.update(s);
        if (r.bar) {
          r.bar.update();
          r.el.dataset.pending = this._pend[r.t.entity] ? '1' : '';
        }
        r.help.setAttribute('aria-label', `About ${s.name}`);
      });
      if (this._foot) this._foot.update();
      if (this._countEl) {
        this._countEl.textContent = n ? `${on} of ${n} on` : '';
        this._countEl.style.display = n ? '' : 'none';
      }
      this._updateDialog();
    }

    /* --- hold-until-Apply --- */

    // Every change to a held row comes through here. Without `apply` it runs at once.
    _stage(t, value, current, fmt, run) {
      if (!t._apply) { run(); return; }
      const key = t.entity;
      clearTimeout(this._pendTimers[key]);
      clearTimeout(this._armTimers[key]);
      this._armed[key] = false;
      if (String(value) === String(current)) delete this._pend[key];
      else {
        this._pend[key] = { value, from: current, fmt, run };
        if (t._apply.timeout > 0) {
          this._pendTimers[key] = setTimeout(() => this._cancelPending(key), t._apply.timeout * 1000);
        }
      }
      this._update();
    }

    _cancelPending(key) {
      clearTimeout(this._pendTimers[key]);
      clearTimeout(this._armTimers[key]);
      delete this._pend[key];
      this._armed[key] = false;
      this._update();
    }

    _applyPending(t, batch) {
      const key = t.entity;
      const p = this._pend[key];
      if (!p) return;
      clearTimeout(this._pendTimers[key]);
      clearTimeout(this._armTimers[key]);
      delete this._pend[key];
      this._armed[key] = false;
      const done = p.run();
      this._haptic();
      this._update();
      // Applied from the "?" dialog of a card with a footer: press on_apply once nothing else is waiting.
      const f = this._config.footer;
      if (f && f.on_apply && !batch && !Object.keys(this._pend).length) {
        Promise.resolve(done).then(() => this._press(f.on_apply));
      }
      return done;
    }

    _press(entity) {
      if (!this._hass) return;
      const dom = domainOf(entity);
      const service = dom === 'input_button' || dom === 'button' ? 'press' : 'turn_on';
      return this._hass.callService(dom, service, { entity_id: entity });
    }

    /* --- the one box under the card (footer:) --- */

    async _applyAll() {
      const held = this._config.toggles.filter((t) => this._pend[t.entity]);
      if (!held.length) return;
      // Write every change first, so whatever on_apply starts sees the new values.
      await Promise.all(held.map((t) => this._applyPending(t, true)));
      if (this._config.footer.on_apply) await this._press(this._config.footer.on_apply);
    }

    _footAct(act) {
      const f = this._config.footer;
      if (act === 'undo') { Object.keys(this._pend).forEach((k) => this._cancelPending(k)); return; }
      const key = `foot:${act}`;
      const a = act === 'apply' ? null : f.actions[Number(act)];
      if ((a ? a.confirm : f.confirm) !== 'tap' && !this._armed[key]) {
        this._armed[key] = true;
        clearTimeout(this._armTimers[key]);
        this._armTimers[key] = setTimeout(() => { this._armed[key] = false; this._update(); }, 4000);
        this._update();
        return;
      }
      clearTimeout(this._armTimers[key]);
      this._armed[key] = false;
      if (a) {
        // Cancelling or confirming drops anything not applied, so nothing is written afterwards.
        Object.keys(this._pend).forEach((k) => this._cancelPending(k));
        this._press(a.entity);
        this._haptic();
        this._update();
      } else this._applyAll();
    }

    _makeFooter(el) {
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const b = ev.target.closest('[data-act]');
        if (b) this._footAct(b.dataset.act);
      });
      return {
        update: () => {
          const f = this._config.footer;
          const held = this._config.toggles.filter((t) => this._pend[t.entity]);
          const btn = (act, label, go) => {
            const armed = !!this._armed[`foot:${act}`];
            return `<button class="apb${go ? ' go' : ''}${armed ? ' armed' : ''}" type="button" data-act="${act}">${esc(armed ? 'Tap again' : label)}</button>`;
          };
          const actions = f.actions.map((a, i) => {
            if (held.length && a.hide_when_pending) return '';
            const w = a.show_when;
            if (w) {
              const st = this._hass.states[w.entity];
              if (!st || st.state !== String(w.state === undefined ? 'on' : w.state)) return '';
            }
            return btn(String(i), a.label || a.entity, !!a.primary);
          }).join('');
          let html = '';
          if (held.length) {
            const lines = held.map((t) => {
              const p = this._pend[t.entity];
              const st = this._hass.states[t.entity];
              const name = t.name || (st && st.attributes.friendly_name) || t.entity;
              return `<div class="fline">${esc(name)} <span>${esc(p.fmt(p.from))} &rarr;</span> <b>${esc(p.fmt(p.value))}</b></div>`;
            }).join('');
            html = `<div class="ftitle">${esc(f.title || 'Not applied yet')}</div>${lines}
              <div class="fbtns">${btn('undo', f.undo_label || 'Undo changes', false)}${btn('apply', f.apply_label || 'Apply changes', true)}</div>`;
          }
          if (actions) html += `<div class="fbtns">${actions}</div>`;
          if (html && f.note) html += `<div class="fnote">${esc(f.note)}</div>`;
          el.classList.toggle('pending', held.length > 0);
          el.classList.toggle('empty', !html);
          if (el._h !== html) { el._h = html; el.innerHTML = html; }
        },
      };
    }

    _barAct(t, act) {
      const key = t.entity;
      if (act === 'cancel') { this._cancelPending(key); return; }
      if (act !== 'apply') return;
      if (t._apply.confirm === 'double_tap' && !this._armed[key]) {
        this._armed[key] = true;
        clearTimeout(this._armTimers[key]);
        this._armTimers[key] = setTimeout(() => { this._armed[key] = false; this._update(); }, 4000);
        this._update();
        return;
      }
      this._applyPending(t);
    }

    // The "Not applied: 100 % -> 50 %  [Cancel] [Apply]" strip under a row (and in its "?" dialog).
    _makeBar(t) {
      const el = document.createElement('div');
      el.className = 'apbar';
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const b = ev.target.closest('[data-act]');
        if (b) this._barAct(t, b.dataset.act);
      });
      return {
        el,
        update: () => {
          const p = this._pend[t.entity];
          el.classList.toggle('show', !!p);
          if (!p) { el._h = ''; if (el.innerHTML) el.innerHTML = ''; return; }
          const armed = !!this._armed[t.entity];
          const lc = this._config.style === 'lcars';
          const html = `<span class="aptxt"><b>Not applied:</b> ${esc(p.fmt(p.from))} &rarr; <b>${esc(p.fmt(p.value))}</b></span>
            <button class="apb" type="button" data-act="cancel">Cancel</button>
            <button class="apb go${armed ? ' armed' : ''}" type="button" data-act="apply">${esc(armed ? (lc ? 'Engage!' : 'Tap again to apply') : t._apply.label || (lc ? 'Make it so.' : 'Apply'))}</button>`;
          if (el._h !== html) { el._h = html; el.innerHTML = html; }
        },
      };
    }

    // Toggle switch: flips at once, or queues the flip when the row is held.
    // A switch on a number / drop-down (on_value / off_value). side = 'on' | 'off' when a word was tapped.
    _valueToggle(t, side) {
      const entity = t.entity;
      const st = this._hass && this._hass.states[entity];
      if (!st || st.state === 'unavailable' || st.state === 'unknown') return;
      const pend = this._pend[entity];
      const cur = pend ? pend.value : st.state;
      let want;
      if (side === 'on') want = t.on_value;
      else if (side === 'off') want = t.off_value;
      else if (sameValue(cur, t.on_value)) want = t.off_value;
      else if (sameValue(cur, t.off_value)) want = t.on_value;
      else {
        const c = Number(cur), a = Number(t.on_value), b = Number(t.off_value);
        want = isFinite(c) && isFinite(a) && isFinite(b) ? (Math.abs(c - a) < Math.abs(c - b) ? t.on_value : t.off_value) : t.off_value;
      }
      if (want === undefined) return;
      const dom = domainOf(entity);
      const isNum = SLIDER_DOMAINS.includes(dom);
      const run = () => {
        return this._hass.callService(dom, isNum ? 'set_value' : 'select_option', isNum
          ? { entity_id: entity, value: Number(want) } : { entity_id: entity, option: String(want) });
      };
      if (!t._apply) { run(); this._haptic(); return; }
      this._stage(t, want, st.state, (v) => String(v), run);
    }

    _toggleAction(t, side) {
      if (t._type === 'toggle' && (t.on_value !== undefined || t.off_value !== undefined)) { this._valueToggle(t, side); return; }
      const entity = t.entity;
      const st = this._hass && this._hass.states[entity];
      if (!st || (st.state !== 'on' && st.state !== 'off')) return;
      if (!t._apply) { this._toggle(entity); return; }
      const pend = this._pend[entity];
      const want = (pend ? pend.value : st.state) === 'on' ? 'off' : 'on';
      const fmt = (v) => ((v === 'on') !== !!t.invert ? t.on_label || 'On' : t.off_label || 'Off');
      this._stage(t, want, st.state, fmt, () => {
        return this._hass.callService('homeassistant', want === 'on' ? 'turn_on' : 'turn_off', { entity_id: entity });
      });
    }

    _haptic() {
      this.dispatchEvent(new CustomEvent('haptic', { detail: 'light', bubbles: true, composed: true }));
    }

    _toggle(entity) {
      if (!this._hass) return;
      const st = this._hass.states[entity];
      if (!st || (st.state !== 'on' && st.state !== 'off')) return;
      this._hass.callService('homeassistant', st.state === 'on' ? 'turn_off' : 'turn_on', {
        entity_id: entity,
      });
      this._haptic();
    }

    _moreInfo(entity) {
      this.dispatchEvent(
        new CustomEvent('hass-more-info', { detail: { entityId: entity }, bubbles: true, composed: true })
      );
    }

    /* --- the "?" dialog (attached to <body> so no card/ancestor can clip it) --- */

    _openDialog(i, trigger) {
      this._closeDialog(false);
      const t = this._config.toggles[i];
      const host = document.createElement('div');
      const sh = host.attachShadow({ mode: 'open' });
      const body = t.description ? md(t.description) : t.brief ? md(t.brief) : '';
      const showState = t._type === 'toggle' || t._type === 'sensor';
      sh.innerHTML = `
        <style>${DIALOG_CSS}${this._themeCss('dialog')}</style>
        <div class="overlay ${this._themeClass()}">
          <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dt" data-state="off">
            <div class="dhead">
              <ha-icon></ha-icon>
              <div class="dtitle" id="dt"></div>
              <button class="close" type="button" aria-label="Close">${this._config.style === 'lcars' ? 'Close' : '&times;'}</button>
            </div>
            ${showState ? '<div class="dstate"><span class="label"></span></div>' : '<div class="dctl"></div>'}
            <div class="dbody">${body || '<p><em>No description has been added for this setting yet.</em></p>'}</div>
            <div class="dfoot">
              <span class="eid">${esc(t.entity)}</span>
              <button class="more" type="button">Entity details</button>
            </div>
          </div>
        </div>`;
      const q = (s) => sh.querySelector(s);
      q('.overlay').addEventListener('click', (ev) => {
        if (ev.target === ev.currentTarget) this._closeDialog(true);
      });
      q('.close').addEventListener('click', () => this._closeDialog(true));
      let ctl = null;
      let bar = null;
      if (t._type !== 'sensor') {
        ctl = this._control(t);
        q(showState ? '.dstate' : '.dctl').appendChild(ctl.el);
        if (t._apply) {
          bar = this._makeBar(t);
          q('.dbody').before(bar.el);
        }
      }
      q('.more').addEventListener('click', () => {
        this._closeDialog(false);
        this._moreInfo(t.entity);
      });
      document.body.appendChild(host);
      document.addEventListener('keydown', this._onKey, true);
      this._dlg = { host, sh, t, trigger, ctl, bar };
      this._updateDialog();
      q('.close').focus();
    }

    _updateDialog() {
      if (!this._dlg || !this._hass) return;
      const { sh, t, ctl, bar } = this._dlg;
      const s = this._stateOf(t);
      sh.querySelector('.dialog').dataset.state = s.state;
      sh.querySelector('ha-icon').setAttribute('icon', s.icon);
      sh.querySelector('.dtitle').textContent = s.name;
      const label = sh.querySelector('.label');
      if (label) label.textContent = s.text;
      if (ctl) ctl.update(s);
      if (bar) bar.update();
    }

    _onKey(ev) {
      if (ev.key === 'Escape' && this._dlg) {
        ev.stopPropagation();
        this._closeDialog(true);
      }
    }

    _closeDialog(restoreFocus) {
      if (!this._dlg) return;
      const { host, trigger } = this._dlg;
      document.removeEventListener('keydown', this._onKey, true);
      host.remove();
      this._dlg = null;
      if (restoreFocus && trigger && trigger.focus) trigger.focus();
    }
  }

  customElements.define('control-panel-card', ControlPanelCard);
  // Backwards-compatible alias so dashboards still using custom:toggle-info-card keep working.
  if (!customElements.get('toggle-info-card')) {
    customElements.define('toggle-info-card', class extends ControlPanelCard {});
  }
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: 'control-panel-card',
    name: 'Control Panel Card',
    description: 'List of settings (toggles, sliders, selects, times, buttons, values), each with a brief and a ? button that opens a longer description.',
    preview: false,
  });
  console.info(`%c CONTROL-PANEL-CARD %c v${VERSION} `, 'background:#03a9f4;color:#000', 'background:#222;color:#fff');
})();
