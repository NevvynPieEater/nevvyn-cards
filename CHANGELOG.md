# Changelog

## 1.10.0

- `control-panel-card` 2.6.0: optional `footer:` puts one box under the card. Held changes are listed there with
  Undo changes and Apply changes (no bar under each row), `actions` add buttons such as Cancel and Confirm (second
  tap needed, `show_when` to show only when relevant), and `on_apply` presses a button after Apply has written
  everything. Nothing changes for cards without `footer:`.

## 1.9.1

- `control-panel-card` 2.5.0: a side-to-side switch can now sit on a number or drop-down. Give the row
  `type: toggle`, `on_value` (right side) and `off_value` (left side), for example 100 and 80 on a target-% helper.
  If the entity holds any other value (set by a slider elsewhere) neither side is lit, the knob sits in the middle
  and the row shows "Overridden (90%)" with an amber marker. Tapping a side sets that value and ends the override.
  Works with input_number / number and input_select / select. Nothing changes for existing rows.

## 1.8.0

- `control-panel-card` 2.4.0: double-tap buttons. `double_tap: true` (card-wide, or per row, with `double_tap: false`
  to opt a row out) makes every button row need two taps: the first arms it ("Tap again", amber), the second within
  4 s runs it. The button's own label says so ("Run (Double Tap)"); `double_tap_note` adds an optional note.
- `apply.types`: hold only some row types, for example `apply: { types: [slider, select, time] }` holds sliders,
  drop-downs and times behind the Apply bar and leaves switches working at once.

## 1.7.0

- `control-panel-card` 2.3.0: toggle rows can print words beside the switch itself. `left_label` is shown for the
  off side and `right_label` for the on side (`invert` swaps them). The active side is highlighted and tapping the
  other word flips the switch. Without them nothing changes. Example: `left_label: Manual`, `right_label: Automatic`.

## 1.6.0

- Hold-until-Apply fail-safe, so one stray tap cannot change something that costs money (for example the
  overnight charge target dropping to 50 %). Opt in with `apply`; the default is unchanged.
- `victron-ess-card`: `apply: true` queues every change (charge current, extra sliders, ESS mode, MultiPlus
  mode, Automations switch) and shows one footer listing them ("Target 100 % -> 50 %") with Cancel and Apply.
  Apply needs a second tap within 4 s (`confirm: tap` for one), unapplied changes are dropped after 120 s
  (`timeout`), `include:` picks which controls are held and an extra slider can opt out with `apply: false`.
- `control-panel-card` 2.2.0: `apply` per row (or card-wide) puts a "Not applied" bar with Cancel and Apply under
  the row, and in its "?" dialog. Applies to toggles, sliders, selects and time rows.
- LCARS style: the Apply button reads "Make it so." (and "Engage!" while armed). `label` overrides it.

## 1.5.0

- New `lcars-data-field` card: a decorative LCARS number cascade for wall displays. Built once, flicker is pure CSS, optional single-timer refresh. Config: `rows`, `pattern`, `refresh_seconds`, `flicker`, `line_height`.

## 1.4.0

- Packaging: the three cards are now built into one file, `dist/nevvyn-cards.js` (sources in `src/`, built by
  `node scripts/build.mjs`). The Marketplace and HACS only download the file named in `hacs.json`, so the
  separate card files and the loader never reached the install. One file also means one versioned URL, so an
  update refreshes all three cards at once.

- `sun-day-card.js` 1.3.0: the chart now draws the whole day and night as one curve on a fixed, symmetric
  scale (the horizon is the middle line), so a higher sun is always taller and a low winter sun is no longer
  a flat line with a bump.
- New moon track: dashed moon elevation curve with a phase-shaded moon at the current time (`moon: false`
  hides it, `colors.moon` / `--sdc-moon` recolour it). Computed in the browser, no entity needed.
- Weather on the sun and moon: set `weather_entity` (and optionally `cloud_entity`) and the body dims and is
  covered by clouds, with rain, snow, fog or lightning drawn to match. `weather: false` turns it off, or give
  an on/off entity (`weather: input_boolean.xxx`) to switch it live.

## 1.0.0

First bundled release.

- `nevvyn-cards.js` loader: the only dashboard resource. Loads the three cards and keeps browsers
  from running stale copies (uses the Marketplace version parameter, or the files' Last-Modified
  time when copied in by hand).
- `control-panel-card.js` 2.1.0 - settings list with brief + "?" description (toggles, sliders,
  selects, times, buttons, read-only values); dark, light and LCARS styles.
- `victron-ess-card.js` - animated Victron ESS power flow and controls; dark, light and LCARS styles.
- `sun-day-card.js` 1.1.0 - new. Sunrise / sunset / dawn / dusk on a live elevation curve, with a
  simple and an advanced variant (daylight length, golden hour, live position, solar array
  potential vs output). Sizing and styling options: `font_scale`, `chart_height`, `sun_size`,
  `fit`, `show`, `colors`, plus `--sdc-*` CSS variables.
