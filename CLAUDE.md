# temp-range-card: notes for changing the code

One file, `temp-range-card.js`, no build step, no dependencies. Setup and pull requests: `CONTRIBUTING.md`. GitHub is a mirror, never commit there.

## Test

- `tests/run.sh`: syntax and jsdom tests, output compared with `tests/expected/`. After an intended change `--update`, then read `git diff tests/expected`. `--minified`: the same on the file a release carries.
- `tests/ha/run.sh`: the card in an empty Home Assistant. Needed for changes to chart, activity strip or editor: the demo page's chart is a stand-in, without animation and without new readings.
- `demo/index.html`: the card with demo data. Its parameters are in the file; `demo/shoot.js` takes single pictures.

## Never rename

- Options: add, alias or deprecate (`tests/compat.js`).
- The class names listed in `STYLES.md` → card-mod (`tests/card-mod.js`).
- The headings `#activity-strip` and `#any-moment-of-the-day` in the README: releases link to them.

## In the same commit

- A new option: README tables, the editor (`formSchema`), its texts in `I18N` (English and German), an example with a picture in `EXAMPLES.md`, a test.
- A visible change: a line under `## Unreleased` in `CHANGELOG.md`, issues as full URLs.
- A new kind of request to Home Assistant, or anything new in the browser's storage: `SECURITY.md` and `tests/promises.js`.

## Code

- `setConfig` checks and corrects the settings, for YAML and editor alike, never the place that draws. The config may be frozen: copy it. The form's defaults must equal the card's (`tests/editor.js`).
- `_resolve` makes the rows, `_fetch` gets min, max and average, `_render` draws, `_makeChart` makes Home Assistant's `statistics-graph`. Every request goes through `_ask`.
- Text from sensors or the config goes through `esc()`, colours through `cssColor`, numbers for display through `formatNum`, never `toFixed`.
- Editor: Home Assistant's own form only, no elements of our own.
- Colours in CSS: theme variables only (`--trc-*` with a fallback, or Home Assistant's).

## Traps in Home Assistant's chart

- New data replaces all series. The strip puts its own back on `rendered`, in a microtask; `finished` waits for the animation, and the lines flicker.
- A chart out of view can be disposed and made anew: reach it through `_liveStrip()`. An error in `set hass` makes Home Assistant replace the whole card with an error card.
- ECharts refuses an update that names a series twice: one curve per sensor, also when two rows share it.
- Not public, so they can disappear: `getModel()` of ECharts, `_hiddenDatasets` and `_handleDatasetToggle` of `ha-chart-base`, the class `touch-scrub`. Without them the chart has to stay usable.
- Strip and pointer need Home Assistant 2026.11 (`chart-setup`); the card has to work without them from 2024.8 on.

## Docs

- They say what the card does and how to set it up, in few words. Headings name what people search for.
- Pictures come from the YAML next to them: `node demo/readme.js <dir with node_modules/{playwright,js-yaml}> [name.png …]`, never by hand. Look at them afterwards.
- Demo data is called "demo data" and never shown as real readings.
