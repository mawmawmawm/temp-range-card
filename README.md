# Temperature Range Card for Home Assistant

<p align="center"><img src="art/hero.png" alt="Temperature Range Card for Home Assistant: a chart, and per room a bar with minimum, maximum and current temperature; next to it the same card for batteries. Demo data" width="880"></p>

A dashboard (Lovelace) card that shows the minimum, maximum and current temperature of every room on one scale, below Home Assistant's own chart. You see which room ran warm in the last 24 hours, by how much, and when the heating was on or a window open. It reads Home Assistant's statistics, so min and max need no helpers.

The name stopped being accurate in v0.7: humidity, battery, CO2, PM2.5 and most [other sensors](#other-sensors) work too.

[![Marketplace: custom repository](https://img.shields.io/badge/Marketplace-custom_repository-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![Release](https://img.shields.io/github/v/release/mawmawmawm/temp-range-card)](https://github.com/mawmawmawm/temp-range-card/releases/latest)
[![License: MIT](https://img.shields.io/github/license/mawmawmawm/temp-range-card)](LICENSE)

[![Open this repository in the Marketplace of your Home Assistant.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=mawmawmawm&repository=temp-range-card&category=plugin)

**Contents**

- [Parts of the card](#parts-of-the-card) · [Any moment of the day](#any-moment-of-the-day)
- [Installation](#installation) · [Quick start](#quick-start)
- [Examples](#examples), all in [EXAMPLES.md](EXAMPLES.md) · [Styles](#styles), 54 looks in [STYLES.md](STYLES.md)
- [Options](#options): [Sensors](#sensors) · [Include](#include) · [Card](#card) · [Scale](#scale) · [Chart](#chart) · [Humidity](#humidity) · [Activity strip](#activity-strip) · [Other sensors](#other-sensors) · [Theme](#theme)
- [Troubleshooting](#troubleshooting) · [Project](#project) · [How it works](HOW-IT-WORKS.md)

## Parts of the card

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/labelled-dark.png">
  <img alt="The card with every part labelled: °C / % chart switch; the chart, where the rows follow the pointer; under the chart the activity strip, a line per room with marks for heating, cooling, open or on and an own state, dots for times under 30 minutes; per room chart colour, name, 24 h min, temperature range, humidity range, 24 h max, current temperature and humidity; in the kitchen's row also the average" src="images/labelled-light.png" width="580">
</picture>

All pictures show demo data. The average is off by default, and the picture above shows it in the kitchen's row only, to explain it: `show_mean: true` turns it on for all rows ([example](EXAMPLES.md#average-per-row)).

<details>
<summary>The code of the card above</summary>

<!-- picture: labelled-dark.png theme=dark annotate=1 mean=2 -->
<!-- picture: labelled-light.png theme=light annotate=1 mean=2 -->
```yaml
type: custom:temp-range-card
title: Indoor
icon: mdi:home-thermometer
entities:
  - entity: sensor.living_room_temperature
    activity_entity: climate.living_room
  - entity: sensor.dining_temperature
    activity_entity: climate.dining
  - entity: sensor.kitchen_temperature
    activity_entity: climate.kitchen
  - entity: sensor.office_temperature          # no activity, no line
  - entity: sensor.hall_temperature
    activity_entity: sensor.tumble_dryer
    activity_state: running                    # not an on/off entity: the state that counts
    activity_color: '#9085e9'
  - entity: sensor.bedroom_temperature
    activity_entity: binary_sensor.bedroom_window
  - entity: sensor.kids_temperature
    activity_entity: binary_sensor.kids_window
chart:
  min_y_axis: 18
  max_y_axis: 24
  fit_y_data: true
  height: 248
```

</details>

## Any moment of the day

Move the mouse along the chart, or drag a finger, and the rows show that moment instead of now: reading, dot, colours and humidity. The bars keep the range of the whole window. Here it is 15:30, and somebody is baking.

<img align="right" width="372" alt="A finger on the chart at 15:30, where the kitchen's curve peaks; the kitchen's row shows 23.6 degrees with its dot at the upper end of the bar" src="images/touch.png">

<!-- picture: touch.png at=0.225 hand=0.6 -->
```yaml
type: custom:temp-range-card
title: Indoor
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
  - entity: sensor.kids_temperature
chart:
  min_y_axis: 18
  max_y_axis: 24
```

There is nothing to set. On a touchscreen:

- Start on the chart and go sideways. The finger can then leave the chart, or the card, so that it doesn't cover the curves.
- Lift it and the rows are back to now. A tap shows its moment for 5 seconds.
- Up and down scrolls the page.

<br clear="right">

The readings are the ones the chart draws: means of 5 minutes on 24 hours, of a day on 30 days. `–` means that the sensor has no statistics for that moment. Needs Home Assistant 2026.11; older versions show the chart's tooltip.

## Installation

**Marketplace** (Home Assistant 2026.11 or newer): click the button above, or go to *Settings → Marketplace*, select **Add from link** and paste `https://github.com/mawmawmawm/temp-range-card`. The card is not in the catalog, so Home Assistant wants to be connected to GitHub first. Install it, then reload the browser. In the Companion app: Settings → Debugging → Reset frontend cache.

**HACS** (before 2026.11, when it became the Marketplace): the same button, or HACS → ⋮ → **Custom repositories** (type **Dashboard**).

**By hand:** copy `temp-range-card.js` to `/config/www/` and add `/local/temp-range-card.js` as a JavaScript module under *Settings → Dashboards → ⋮ → Resources*.

The card needs Home Assistant 2024.8. The [activity strip](#activity-strip) and the rows that [follow the chart](#any-moment-of-the-day) need 2026.11, the first version that lets a card into its charts.

## Quick start

A list of sensors is a complete config. Humidity is added by itself when the temperature sensor's device also measures it.

<img align="right" width="372" alt="Card with three rooms: chart, and per room a temperature and a humidity bar" src="images/quick-start.png">

<!-- picture: quick-start.png -->
```yaml
type: custom:temp-range-card
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
```

<br clear="right">

The sensors need `state_class: measurement`; without it Home Assistant keeps no statistics and the row shows `–` for min and max. Most temperature sensors have it.

It also works without YAML: the card picker creates a card with one temperature sensor per room, and the visual editor has every [option](#options) that isn't marked *YAML only*.

## Examples

[EXAMPLES.md](EXAMPLES.md) has a picture and the YAML for every option:

<p align="center">
<a href="EXAMPLES.md#heating-and-open-windows"><img src="images/activity.png" width="23.5%" alt="Heating and open windows"></a>
<a href="EXAMPLES.md#on-a-phone-inside-a-section"><img src="images/section.png" width="17.8%" alt="On a phone, inside a section"></a>
<a href="EXAMPLES.md#batteries"><img src="images/batteries.png" width="23.9%" alt="Batteries"></a>
<a href="EXAMPLES.md#humidity"><img src="images/humidity-card.png" width="26.7%" alt="Humidity"></a>
</p>

By topic: [chart and activity](EXAMPLES.md#chart-and-activity) · [rows](EXAMPLES.md#rows) · [layout](EXAMPLES.md#layout) · [sensors](EXAMPLES.md#sensors) · [scale and colours](EXAMPLES.md#scale-and-colours)

## Styles

> [!CAUTION]
> 🚨 **Style police. This README has been pulled over.** 👮
>
> Everything so far was tasteful. The following items were seized in this repository: 🐠 one aquarium, 📻 one radio from 1974, 🕯️ four candles left unattended, and 🟡 a yellow individual eating dots in a residential area.

<p align="center">
<a href="STYLES.md#aquarium"><img src="images/show-aquarium.png" width="10.0%" alt="Aquarium"></a>
<a href="STYLES.md#cockpit"><img src="images/show-dials.png" width="23.6%" alt="Cockpit"></a>
<a href="STYLES.md#synthwave"><img src="images/show-synthwave.png" width="9.5%" alt="Synthwave"></a>
<a href="STYLES.md#mixing-desk"><img src="images/show-mixing-desk.png" width="14.6%" alt="Mixing desk"></a>
<a href="STYLES.md#nixie-tubes"><img src="images/show-nixie.png" width="21.8%" alt="Nixie tubes"></a>
<a href="STYLES.md#comic"><img src="images/show-comic.png" width="9.2%" alt="Comic"></a>
<br>
<a href="STYLES.md#skyline"><img src="images/show-skyline.png" width="15.4%" alt="Skyline"></a>
<a href="STYLES.md#toy-bricks"><img src="images/show-toy-bricks.png" width="13.0%" alt="Toy bricks"></a>
<a href="STYLES.md#tuner"><img src="images/show-tuner.png" width="17.9%" alt="Tuner"></a>
<a href="STYLES.md#arcade"><img src="images/show-arcade.png" width="14.6%" alt="Arcade"></a>
<a href="STYLES.md#candles"><img src="images/show-candles.png" width="15.4%" alt="Candles"></a>
<a href="STYLES.md#receipt"><img src="images/show-receipt.png" width="12.4%" alt="Receipt"></a>
</p>

The same card, restyled with [card-mod](https://github.com/thomasloven/lovelace-card-mod). [STYLES.md](STYLES.md) has the code of all 54, Windows XP included, and calmer ones for people with neighbours. Some need only options or a theme.

## Options

Only `entities` or `include` is required. Options are never renamed or removed; `tests/compat.js` runs configs from every earlier version to keep me honest.

### Sensors

`entities` (required unless `include` is set): a list of sensors. Each is an object, or just an entity id (`- sensor.x`; the visual editor needs the object form).

| key | default | |
|---|---|---|
| `entity` | required | sensor with `state_class: measurement`: temperature, humidity or [another type](#other-sensors) (one type per card, see `sensor_type`) |
| `name` | the sensor's name | row name |
| `icon` | the room's (area's) icon, then the sensor's | shown when `row_label` is `icon` or `both` |
| `color` | built-in palette | chart line, swatch and icon colour: hex, or a colour name from Home Assistant's colour picker, e.g. `teal` |
| `humidity_entity` | humidity sensor on the same device | pick another one, e.g. a better sensor in the room |
| `humidity` | `true` | `false`: no humidity for this row |
| `min_entity`, `max_entity` | – | take min and max from these sensors instead of the statistics; one of the two is enough |
| `activity_entity` | – | thermostat, window, door, switch, …: shows in the chart when it was active, see [Activity strip](#activity-strip) |
| `activity_state` | heating, cooling, open, on | the state that counts as active, for entities with other states, e.g. `running` |
| `activity_color` | text colour | colour of the activity, written like `color`; heating stays red, cooling blue |
| `activity_ignore` | – | minutes: shorter times are neither drawn nor counted, e.g. `2`, or `0.5` for 30 seconds |

### Include

Adds every sensor that one of the keys reaches, like the target of an action.

| key | |
|---|---|
| `floor_id`, `area_id`, `label_id`, `device_id`, `entity_id` | one id or a list each |
| `exclude` | same keys; leaves sensors out again, e.g. a radiator valve's own sensor |

- It takes sensors of the card's type with `state_class: measurement`. Hidden and diagnostic ones are left out unless named by `entity_id`.
- `entities` come first, then what `include` finds, by area. `sort` orders them all by reading.
- Rows get the name and icon of their area; with more than one sensor in an area, the sensor's name. To change a row, list its sensor under `entities` as well.
- The ids are in *Settings → Areas, labels & zones*; the visual editor has a picker.

### Card

| option | default | |
|---|---|---|
| `title`, `icon` | – | card header |
| `sensor_type` | from the first sensor | `temperature`, `humidity`, `battery`, `carbon_dioxide` or `pm25`. Set it for sensors without a device class, or for a card of `include` rows only |
| `row_label` | `name` | `name`, `icon` (the row's icon instead of the name; name on hover) or `both` |
| `name_width` | `100`, with `icon` `24` | name column in px; cards with the same width line up |
| `row_gap` | `8` | space between the rows in px: more for airy rows, up to version 0.9 it was `14`, with humidity `10` |
| `reading_position` | `end` | `start`: the current reading next to the name (name · reading · min · bar · max) |
| `show_min_max` | `true` | `false`: no min and max numbers, longer bars |
| `show_mean` | `false` | `true`: the average over `hours` above the bar, `Ø 20.3`; below the humidity bar while the chart shows % |
| `sort` | as listed | `lowest` or `highest`: rows by their current reading, renewed every 5 minutes; rows without a reading, or in another unit, come last |
| `hours` | `24`, battery cards `720` (30 days) | window for min/max and the chart, up to a year; past 10 days the chart draws daily, past 90 days weekly means |
| `decimals` | the sensor's display precision, else `1`; humidity, battery, CO2 and PM2.5 cards `0` | |
| `dot_ring_color` | black, or the theme's `trc-dot-ring-color` | the ring around the dot of the current reading, written like `color`; `transparent`: no ring |
| `frame` | `true` | `false` drops the card's background, border and padding |

### Scale

| option | default | |
|---|---|---|
| `show_scale` | `true` | scale row under the bars |
| `scale_min`, `scale_max` | from the data | fixed scale; otherwise floor(lowest) … ceil(highest), ticks every 1/2/5/10/20/50/… |
| `scale_reverse` | `false` | `true`: high values on the left, also on the humidity bars; the chart stays as it is |
| `stops` | see below | bar colours `[[value, '#hex'], …]` in the card's unit, lowest value first, interpolated; the same value twice makes a hard edge; hex colours only (*YAML only*) |

Default `stops` (°C): `[[14, '#1c5cab'], [17, '#3987e5'], [19, '#898781'], [21, '#898781'], [23, '#e66767'], [26, '#c62f2f']]`. Sensors in °F get the same stops converted.

### Chart

| option | default | |
|---|---|---|
| `show_chart` | `true` | `false` hides the chart, and with it the colour swatches (they are its legend). Icons keep their colour. `chart: false` does the same in YAML |
| `activity_dot` | 30 on a 24 h window | minutes: shorter times on the [activity strip](#activity-strip) show as a dot, longer ones as a pill |
| `chart` | – | options for Home Assistant's [`statistics-graph`](https://www.home-assistant.io/dashboards/statistics-graph/): `min_y_axis`, `max_y_axis`, `fit_y_data`, `period`, plus `height` (px or CSS length; default: the chart picks its own; [activity lines](#activity-strip) are added to it). Its other options, such as `chart_type`, are *YAML only* |

### Humidity

Many thermometers and thermostats measure humidity as well. A temperature row then gets a second bar for it: automatically when its sensor's device also has a humidity sensor, or with `humidity_entity`.

Humidity sensors alone go into a card of their own. If the card's first sensor measures humidity (`device_class: humidity`, or `sensor_type: humidity` on the card), it is a humidity card: humidity on the main bars, with the comfort band behind them, and no switch. `humidity_scale_min/max` (else `scale_min/max`), `humidity_comfort`, `humidity_chart` and `stops` apply to it.

| option | default | |
|---|---|---|
| `humidity` | `true` | `false` turns humidity off for the whole card |
| `chart_mode` | `temperature` | which chart a device shows first, `temperature` or `humidity`; after that each device remembers the last switch |
| `humidity_scale_min`, `humidity_scale_max` | 30–70 %, widened to the data | humidity scale, also of humidity cards |
| `humidity_chart` | `min_y_axis: 30`, `max_y_axis: 70`, `fit_y_data: true` | `statistics-graph` options for the % chart; anything not set (period, height, …) comes from `chart` |
| `humidity_comfort` | `[40, 60]` | shaded band; below it the reading turns amber, above it blue (*YAML only*) |

### Activity strip

Shows under the chart when the heating or cooling ran, a window was open or a device was on. A row with an `activity_entity` gets a line there. A mark's border is the row's colour, its filling says what happened: red for heating, blue for cooling, otherwise the theme's text colour or the row's `activity_color`. No marks: nothing happened in the card's window.

| mark | meaning |
|---|---|
| pill | active for 30 minutes or more; its length is the time (at least 12 px) |
| dot | active for less than 30 minutes; all dots are the same size |
| several fillings in one border | several times, too close together for a border each. The gaps are pauses; tap it for the real total |

The limit between dot and pill grows with `hours`: 30 minutes on 24 h, 1.5 hours on 3 days, 3.5 hours on a week. `activity_dot` sets it to a fixed number of minutes; `0` draws pills only.

`activity_ignore` on a row leaves short times out, also of the total. Pauses are not bridged: a valve that opens for a minute every other minute disappears completely with `activity_ignore: 2`, although it heats.

With `chart.height` set, the chart grows by its lines (11 px each, plus 6 px). Without it the lines take their room from the curves; set one if you have many.

| entity | counts as active |
|---|---|
| `climate` | heating and cooling, from its `hvac_action`; without one it counts as on while its mode is `heat` or `cool`. Drying and fan do not count |
| `cover`, `valve` | open, opening, closing |
| `binary_sensor`, `switch`, `input_boolean`, `light`, `fan` | on (a window or door sensor: open) |
| anything else | the row's `activity_state` |

A row takes one `activity_entity`. For several windows, use a group helper (Settings → Devices & services → Helpers → Group → Binary sensor group): it is on as long as one of them is open.

`activity_state` takes one state or several (`washing, rinsing` or a YAML list), written as Home Assistant stores them (Settings → Tools → States, in older versions Developer tools → States), e.g. `cleaning` for a vacuum. It replaces the table above for that row: `drying` on a `climate` entity shows only the drying times.

Tap a line or the row's name to see its times behind the curve and the total above the chart, e.g. `Heating 4.3 h (5×)`. Tap again to go back. The rest of the row still opens the sensor.

The word and icon of the total are Home Assistant's own for that entity: a sensor shown as window says `Open`, one without a type says `On`. "Show as" in the entity's settings changes it. Several `activity_state` values say `Active`.

The strip needs the chart and Home Assistant 2026.11. Its times come from the recorder, which keeps 10 days by default, so on longer charts strip and total cover only those. A gap in the line: the entity was unavailable.

Thermostats without `hvac_action`, and Evohome: [what to do](EXAMPLES.md#thermostats-without-hvac_action-and-evohome).

### Other sensors

Any sensor with `state_class: measurement` works. Its `device_class` decides what the colours mean. One type and one unit per card: a row in another unit shows its numbers, but no bar. If its type differs too (% next to °C), it has no curve either.

| `device_class` | bar colours | scale | window |
|---|---|---|---|
| `battery` | red below 15 %, amber to 30 %, grey above | 0–100 % | 30 days |
| `carbon_dioxide` | grey to 1000 ppm, amber at 1500, red from 2000 | from 400 ppm | 24 h |
| `pm25` | grey to 15 µg/m³, amber at 25, red from 35 | from 0 | 24 h |
| anything else (`power`, `illuminance`, `pressure`, `signal_strength`, `distance`, …) | the row colour | from the data | 24 h |

On the first three the reading takes the bar colour once it leaves the grey. `stops`, `scale_min`/`scale_max`, `hours` and `decimals` override all of it.

Two kinds make no sense here. Minimum and maximum of a counter (`energy`, `gas`, `water`, `volume`, `monetary`) are the start and the end of the window; use a `utility_meter` or `derivative` helper instead. And `wind_direction` is an angle: 350° and 10° are neighbours, which a bar cannot know.

### Theme

Colours follow your theme (`primary-color`, `divider-color`, `secondary-background-color`, the text colours). Four more can be set in a theme (without the leading `--`):

| variable | default | |
|---|---|---|
| `trc-dry-color` | `#d08a2e` | humidity reading below the comfort band |
| `trc-wet-color` | `#3987e5` | humidity reading above it |
| `trc-dot-color` | `#fff` | the dot for the current reading |
| `trc-dot-ring-color` | `#000` | the ring around that dot; `dot_ring_color` sets it for one card |

Whole themes are in [STYLES.md](STYLES.md#themes). Bar colours come from `stops`. The [comfort band card](EXAMPLES.md#humidity) again, with all four changed:

<img align="right" width="372" alt="The comfort band card with green and orange humidity readings and dark dots" src="images/theme.png">

<!-- picture: theme.png card=comfort.png -->
```yaml
my-theme:
  trc-dry-color: '#eb6834'
  trc-wet-color: '#1baf7a'
  trc-dot-color: '#1c1c1c'
  trc-dot-ring-color: '#e1e1e1'
```

<br clear="right">

## Troubleshooting

### Setting it up

- **"Custom element doesn't exist: temp-range-card".** The browser still has the old resource list: reload, or reset the frontend cache in the Companion app.
- **The visual editor says the config is not supported.** It needs `- entity: sensor.x` instead of `- sensor.x`, and `show_chart: false` instead of `chart: false`. In YAML all of them work.
- **Config error about `stops`.** Each entry needs a number and a hex colour: `[[14, '#1c5cab'], [26, '#c62f2f']]`. Colour names like `red` don't work there.
- **`include` brings a sensor you don't want** (a thermostat's or valve's own sensor): add it under `include: exclude:`, or hide the entity in Home Assistant.
- **`include` misses a sensor.** It needs the card's sensor type and `state_class: measurement`, and is left out when hidden or diagnostic. Or list it under `entities`.

### Numbers and rows

- **Min and max show `–`.** The sensor has no statistics. If its `state_class` is missing, the card says so under the rows: give it `state_class: measurement`, or set `min_entity`/`max_entity`. New sensors need a few minutes for their first statistics. If the recorder is slow, the numbers follow as soon as it answers.
- **The temperature is only an attribute of a thermostat** (`current_temperature` of a `climate` entity). Home Assistant keeps no statistics for attributes. Make a template sensor of it, with device class temperature and `state_class: measurement`.
- **Values differ by 0.1 from a Statistics helper.** The card reads 5-minute statistics and rounds to `decimals`; helpers round when they store.
- **"not a temperature sensor" or "not in °C" under the rows.** One type and one unit per card; make a second card for the others.
- **No humidity bar.** The humidity sensor is not on the temperature sensor's device: set `humidity_entity`. It also needs `state_class: measurement`.
- **A humidity bar where none belongs** (floor-heating thermostats like to report humidity): `humidity: false` on that row.
- **A humidity sensor shows `°`.** It has no device class: set `sensor_type: humidity`.
- **A row shows a thermometer instead of the room icon.** The sensor (or its device) has no area, or the area has no icon: set `icon` on the row.

### Chart and strip

- **No activity strip.** It needs Home Assistant 2026.11 and the chart. A single missing line: Home Assistant has no history for that entity (wrong id, excluded from the recorder, or unavailable the whole time). A line without marks: the entity was never active in the window, or it has its own states, like `running`, and needs `activity_state`.
- **The chart has no tooltip.** The rows show the values instead, see [any moment of the day](#any-moment-of-the-day). If they stay at now, the recorder did not answer; the card asks again after 5 minutes at the latest.
- **The chart always starts on °C / %.** The last switch is remembered per browser and card; a private window or cleared site data starts on `chart_mode` again.
- **A chart jitters** (e.g. a battery that reports noisy levels): `chart: { period: day }`, `week` or `month` draws daily, weekly or monthly means (long windows do this by themselves). The bars keep the real min and max.
- **Every peak on a long chart:** `chart: { period: hour }` turns the smoothing off (editor: Chart → One point per). Past 10 days, hourly statistics are the finest Home Assistant keeps; within 10 days the chart already shows 5-minute points.

## Project

- Changes: [CHANGELOG.md](CHANGELOG.md). Bugs and ideas: [open an issue](https://github.com/mawmawmawm/temp-range-card/issues/new/choose). Pull requests: [CONTRIBUTING.md](CONTRIBUTING.md).
- Design decisions, and what the card asks Home Assistant for: [HOW-IT-WORKS.md](HOW-IT-WORKS.md).
- One file of about 1,400 lines, English and German. No build step, no dependencies, not minified: what gets installed is what you can read here.
- It talks to Home Assistant through the frontend's own connection and to nobody else. No outside requests, no `eval`, no service calls: [SECURITY.md](SECURITY.md).
- Written with AI assistance (Claude); the commits say so. I decide what goes in, every change runs the tests, and releases run in a real Home Assistant before they go final.

## License

MIT
