# Temperature Range Card for Home Assistant

<p align="center"><img src="art/hero.png" alt="Temperature Range Card for Home Assistant: a chart, and per room a bar with minimum, maximum and current temperature; next to it a card with the kitchen tapped: its heating and cooling times behind the curve. Demo data" width="880"></p>

Dashboard (Lovelace) card: minimum, maximum and current temperature of every room on one scale, below Home Assistant's own chart, with the times the heating was on or a window open. Point at the chart and every row shows that moment; tap a name for its times, hold a row to hide it. No helpers needed.

Also for humidity, battery, CO2, PM2.5 and most [other sensors](#other-sensors).

[![Marketplace: in the catalog](https://img.shields.io/badge/Marketplace-in_the_catalog-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![Release](https://img.shields.io/github/v/release/mawmawmawm/temp-range-card)](https://github.com/mawmawmawm/temp-range-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[![Open this repository in the Marketplace of your Home Assistant.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=mawmawmawm&repository=temp-range-card&category=plugin)

[Installation](#installation) · [Quick start](#quick-start) · [Examples](EXAMPLES.md) · [Styles](STYLES.md) · [Options](#options) · [Activity strip](#activity-strip) · [Troubleshooting](#troubleshooting) · [How it works](HOW-IT-WORKS.md)

## Parts of the card

<picture><source media="(prefers-color-scheme: dark)" srcset="images/labelled-dark.png"><img alt="The card with every part labelled: °C / % chart switch; the chart, where the rows follow the pointer; under the chart the activity strip, a line per room with marks for heating, cooling, open or on and an own state, dots for times under 30 minutes; per room chart colour, name, 24 h min, temperature range, humidity range, 24 h max, current temperature and humidity; in the kitchen's row also the average" src="images/labelled-light.png" width="481"></picture><picture><source media="(prefers-color-scheme: dark)" srcset="images/tapped-dark.gif"><img alt="A hand on the same card, with the cellar as eighth row: held, the cellar is hidden, and chart and bars scale to the rooms; along the chart, the readings and dots of all rows show that time; a tap on Kitchen shades its heating and cooling times behind the curve, their totals above the chart; a tap on Kids shows when the window was open" src="images/tapped-light.gif" width="339"></picture>

All pictures show demo data. The average (`Ø`) is [off by default](EXAMPLES.md#average-per-row).

<details>
<summary>YAML</summary>

<!-- picture: labelled-dark.png theme=dark annotate=1 mean=2 without=cellar -->
<!-- picture: labelled-light.png theme=light annotate=1 mean=2 without=cellar -->
<!-- picture: tapped-dark.gif theme=dark annotate=tap tall=890 -->
<!-- picture: tapped-light.gif theme=light annotate=tap tall=890 -->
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
  - entity: sensor.cellar_temperature          # only in the picture on the right
    humidity_entity: sensor.cellar_humidity
chart:
  min_y_axis: 18
  max_y_axis: 24
  fit_y_data: true
  height: 248
```

</details>

## Installation

- **Marketplace** (Home Assistant 2026.11 or newer): *Settings → Marketplace*, search for **Temperature Range Card**, or use the button above.
- **HACS** (before 2026.11): search for **Temperature Range Card** in HACS, or use the button above.
- **By hand:** copy [`temp-range-card.js`](https://github.com/mawmawmawm/temp-range-card/releases/latest/download/temp-range-card.js) from the latest release to `/config/www/` and add `/local/temp-range-card.js` as a JavaScript module under *Settings → Dashboards → ⋮ → Resources*.

Then reload the browser. In the Companion app, clear its cache under *Settings → Companion app*: *Troubleshooting → Reset frontend cache* on Android, *Debugging → Clear web view cache* on iPhone and iPad.

Needs Home Assistant 2024.8; [activity strip](#activity-strip) and [any moment of the day](#any-moment-of-the-day) need 2026.11.

## Quick start

A list of sensors is enough. Humidity comes along when the sensor's device measures it.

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

The sensors need `state_class: measurement`; most temperature sensors have it. The visual editor has all [options](#options) except those marked *YAML only*.

## Any moment of the day

<img align="right" width="372" alt="A finger moves along the chart, and the readings and dots of all rows change with it" src="images/touch.gif">

Move the mouse along the chart, or drag a finger sideways: the rows show that moment instead of now. The bars keep the range of the whole window. Nothing to set.

- A tap shows its moment for 5 seconds.
- The readings are averages, like the curves: over 5 minutes, on windows of more than 10 days over a day or a week, or over the `period` you set.
- Statistics come a few minutes late: for up to 15 minutes without them (75 on charts by hour, day or week) the rows show the current reading.
- `–`: no statistics for that moment.
- Needs Home Assistant 2026.11.

<!-- picture: touch.gif at=0.225 hand=0.6 -->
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

<br clear="right">

## Hide a row for a while

Hold a row for half a second, or right-click it: chart and bars scale to the other rows. For the one sensor that is far away from the rest ([example](EXAMPLES.md#hide-a-row-for-a-while)).

- A tap brings the row back, and so does loading the page again.
- `<)`, half a dot with a tip, marks a reading off the scale, also with a [fixed scale](EXAMPLES.md#fixed-scale).
- `hold_to_hide: false` turns it off.

## Examples

Every option with picture and YAML: [EXAMPLES.md](EXAMPLES.md)

<p align="center">
<a href="EXAMPLES.md#heating-and-open-windows"><img src="images/activity.png" width="23.5%" alt="Heating and open windows"></a>
<a href="EXAMPLES.md#on-a-phone-inside-a-section"><img src="images/section.png" width="17.8%" alt="On a phone, inside a section"></a>
<a href="EXAMPLES.md#batteries"><img src="images/batteries.png" width="23.9%" alt="Batteries"></a>
<a href="EXAMPLES.md#humidity"><img src="images/humidity-card.png" width="26.7%" alt="Humidity"></a>
</p>

## Styles

> [!CAUTION]
> 🚨 **Style police. This README has been pulled over.** 👮
>
> Seized in this repository: 🐠 one aquarium, 📻 one radio from 1974, 🕯️ four candles left unattended, and 🟡 a yellow individual eating dots in a residential area.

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

The same card with [card-mod](https://github.com/thomasloven/lovelace-card-mod). All 54 looks, calmer ones included: [STYLES.md](STYLES.md)

## Options

Only `entities` or `include` is required.

### Sensors

`entities`: a list of sensors, each an object or just an entity id (`- sensor.x`; the visual editor needs the object form).

| key | default | |
|---|---|---|
| `entity` | required | sensor with `state_class: measurement`: temperature, humidity or [another type](#other-sensors) (one type per card, see `sensor_type`) |
| `name` | the sensor's name | row name |
| `icon` | the room's (area's) icon, then the sensor's | shown when `row_label` is `icon` or `both` |
| `color` | built-in palette | chart line, swatch and icon colour: hex, or a colour name from Home Assistant's colour picker, e.g. `teal` |
| `humidity_entity` | humidity sensor on the same device | another humidity sensor |
| `humidity` | `true` | `false`: no humidity for this row |
| `min_entity`, `max_entity` | – | min and max from these sensors instead of the statistics, in the same unit; one of the two is enough |
| `activity_entity` | – | thermostat, window, door, switch, …: its times on the [activity strip](#activity-strip) |
| `activity_state` | heating, cooling, open, on | the state or states that count as active, as shown under Settings → Tools → States: `running`, or `washing, rinsing` |
| `activity_color` | text colour | colour of the activity, written like `color`; heating stays red, cooling blue |
| `activity_ignore` | – | minutes: shorter times are neither drawn nor counted |

### Include

| key | |
|---|---|
| `floor_id`, `area_id`, `label_id`, `device_id`, `entity_id` | one id or a list each |
| `exclude` | same keys; leaves sensors out again |

- Adds sensors of the card's type with `state_class: measurement`; hidden and diagnostic ones only by `entity_id`.
- They come after `entities`, with the name and icon of their area (several in one area: the sensor's name). To change a row, list its sensor under `entities` as well.

### Card

| option | default | |
|---|---|---|
| `title`, `icon` | – | card header |
| `sensor_type` | from the first sensor | `temperature`, `humidity`, `battery`, `carbon_dioxide` or `pm25`. Set it for sensors without a device class, or for a card of `include` rows only |
| `row_label` | `name` | `name`, `icon` (name on hover) or `both` |
| `name_width` | `100`, with `icon` `24` | name column in px; cards with the same width line up |
| `bar_height` | `8` | height of the bars in px, `4` (fine) to `16` (bold); dots and humidity bars follow |
| `row_gap` | `8` | space between the rows in px |
| `hold_to_hide` | `true` | hold or right-click a row to [hide it for a while](#hide-a-row-for-a-while); `false`: off |
| `hidden_opacity` | `15` | how much of a hidden row is left, in percent; `0`: an empty line |
| `reading_position` | `end` | `start`: the current reading next to the name |
| `show_min_max` | `true` | `false`: no min and max numbers, longer bars |
| `show_mean` | `false` | `true`: the average over `hours` above the bar, `Ø 20.3`; below the humidity bar while the chart shows % |
| `sort` | as listed | `lowest` or `highest`: rows by their current reading, renewed every 5 minutes |
| `hours` | `24`, battery cards `720` (30 days) | window for min/max and the chart, up to a year; the chart draws daily means past 10 days, weekly past 90 |
| `decimals` | the sensor's display precision, else `1`; humidity, battery, CO2 and PM2.5 cards `0` | digits after the decimal point |
| `dot_ring_color` | black, or the theme's `trc-dot-ring-color` | ring around the dot, written like `color`; `transparent`: no ring |
| `frame` | `true` | `false` drops the card's background, border and padding |

### Scale

| option | default | |
|---|---|---|
| `show_scale` | `true` | scale row under the bars |
| `scale_min`, `scale_max` | from the data | fixed scale |
| `scale_reverse` | `false` | `true`: high values on the left, also on the humidity bars; the chart stays as it is |
| `stops` | see below | bar colours `[[value, '#hex'], …]` in the card's unit, lowest value first, interpolated; the same value twice makes a hard edge; hex colours only (*YAML only*) |

Default `stops` (°C): `[[14, '#1c5cab'], [17, '#3987e5'], [19, '#898781'], [21, '#898781'], [23, '#e66767'], [26, '#c62f2f']]`. Sensors in °F get the same stops converted.

### Chart

| option | default | |
|---|---|---|
| `show_chart` | `true` | `false` hides the chart and the rows' colour swatches |
| `chart` | – | options for Home Assistant's [`statistics-graph`](https://www.home-assistant.io/dashboards/statistics-graph/): `min_y_axis`, `max_y_axis`, `fit_y_data`, `period`, plus `height` (px or CSS length; [activity lines](#activity-strip) are added to it). Its other options, such as `chart_type`, are *YAML only* |

### Humidity

The second bar of a temperature row: from the humidity sensor on the same device, or `humidity_entity`. For humidity sensors alone, make a card of their own.

| option | default | |
|---|---|---|
| `humidity` | `true` | `false` turns humidity off for the whole card |
| `chart_mode` | `temperature` | the chart shown first, `temperature` or `humidity`; after that each device remembers the last switch |
| `humidity_scale_min`, `humidity_scale_max` | 30–70 %, widened to the data | humidity scale |
| `humidity_chart` | `min_y_axis: 30`, `max_y_axis: 70`, `fit_y_data: true` | `statistics-graph` options for the % chart; anything not set (period, height, …) comes from `chart` |
| `humidity_comfort` | `[40, 60]` | shaded band; below it the reading turns amber, above it blue; on a humidity card with `stops` it takes their colour (*YAML only*) |

### Activity strip

A line under the chart for every row with an `activity_entity`. The marks are red for heating, blue for cooling, otherwise in the theme's text colour or `activity_color`. A pill is as long as the time; anything under 30 minutes is a dot, unless the card is wide enough for a pill. On longer windows the limit grows with `hours`; `activity_dot` sets it, whatever the width.

| entity | counts as active |
|---|---|
| `climate` | heating and cooling, from its `hvac_action`; [without one](EXAMPLES.md#thermostats-without-hvac_action-and-evohome) while its mode is `heat` or `cool` |
| `cover`, `valve` | open, opening, closing |
| `binary_sensor`, `switch`, `input_boolean`, `light`, `fan` | on (a window or door sensor: open) |
| anything else | the row's `activity_state` |

For the whole card (a row's own options are under [Sensors](#sensors)):

| option | default | |
|---|---|---|
| `background_climate` | – | thermostat, or the switch of a boiler: the chart is [shaded](EXAMPLES.md#one-thermostat-for-the-whole-house) while it heats (red) or cools (blue) |
| `background_open` | – | door, window or switch, or a group of them: the chart is shaded grey while it is open or on |
| `activity_shading` | `solid` | `striped`, `striped_wide` or `striped_fine`: the times behind the curves as [diagonal stripes](EXAMPLES.md#striped-shading), always visible or after a tap |
| `activity_dot` | 30 on a 24 h window, less on a wide card | minutes: shorter times on the lines show as a dot, longer ones as a pill |

- **Tap** a line or the row's name for its times behind the curve and their total. The rest of the row opens the sensor.
- **Without a tap:** `background_climate` and `background_open` show one thermostat and one door or window behind all curves, all the time ([example](EXAMPLES.md#one-thermostat-for-the-whole-house)). They need no row of their own; while a row is picked, its times take their place.
- **Several windows** in one row or in `background_open`: a binary sensor group (Settings → Devices & services → Helpers).
- **Height:** each line adds 11 px to `chart.height`. Without a set height the curves get smaller.
- **History:** as far back as the recorder goes, 10 days by default. A gap: the entity was unavailable.
- Needs the chart and Home Assistant 2026.11.

### Other sensors

Any sensor with `state_class: measurement` works; its `device_class` decides the colours. One type and one unit per card.

| `device_class` | bar colours | scale | window |
|---|---|---|---|
| `battery` | red below 15 %, amber to 30 %, grey above | 0–100 % | 30 days |
| `carbon_dioxide` | grey to 1000 ppm, amber at 1500, red from 2000 | from 400 ppm | 24 h |
| `pm25` | grey to 15 µg/m³, amber at 25, red from 35 | from 0 | 24 h |
| anything else (`power`, `illuminance`, `pressure`, `signal_strength`, `distance`, …) | the row colour | from the data | 24 h |

`stops`, `scale_min`/`scale_max`, `hours` and `decimals` override it. For counters (`energy`, `gas`, `water`), use a `utility_meter` or `derivative` helper.

### Theme

Colours follow your theme. Four more can be set in it:

| variable | default | |
|---|---|---|
| `trc-dry-color` | `#d08a2e` | humidity reading below the comfort band |
| `trc-wet-color` | `#3987e5` | humidity reading above it |
| `trc-dot-color` | `#fff` | the dot for the current reading |
| `trc-dot-ring-color` | `#000` | the ring around that dot; `dot_ring_color` sets it for one card |

[All four in an example](EXAMPLES.md#theme-colours); whole themes are in [STYLES.md](STYLES.md#themes).

## Troubleshooting

- **"Custom element doesn't exist: temp-range-card".** Reload the browser, or clear the [Companion app's cache](#installation).
- **The visual editor says the config is not supported.** It needs `- entity: sensor.x` instead of `- sensor.x`, and `show_chart: false` instead of `chart: false`.
- **Min and max show `–`.** The sensor needs `state_class: measurement`, or set `min_entity`/`max_entity`. New sensors take a few minutes.
- **The temperature is only an attribute of a thermostat.** Make a template sensor of it, with device class temperature and `state_class: measurement`.
- **"not a temperature sensor" or "not in °C" under the rows.** One type and one unit per card.
- **No humidity bar.** The humidity sensor is on another device: set `humidity_entity`. It needs `state_class: measurement` too.
- **A humidity sensor shows `°`.** It has no device class: set `sensor_type: humidity`.
- **A row is faded and has no curve.** It is hidden: tap it.
- **The rows do not follow the pointer on the chart.** That needs Home Assistant 2026.11.
- **No activity strip.** It needs Home Assistant 2026.11 and the chart. One line missing: the entity has no history. No marks on it: set `activity_state`.
- **The chart jitters:** `chart: { period: day }`. **Every peak on a long chart:** `period: hour`.

## Project

[Changelog](CHANGELOG.md) · [Bugs and ideas](https://github.com/mawmawmawm/temp-range-card/issues/new/choose) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md): the card talks to your Home Assistant only

Written with AI assistance (Claude).

## License

MIT
