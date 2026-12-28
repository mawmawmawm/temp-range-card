<p align="center"><img src="art/hero.png" alt="Temperature Range Card*, a Home Assistant dashboard card. *And humidity, batteries, CO2, PM2.5 and most other sensors. Shown: a temperature card with its activity strip and a battery card, both with demo data" width="880"></p>

A chart shows how temperatures moved. It is bad at telling you which room ran warm today, and by how much. This card adds a row per room under Home Assistant's own chart: minimum, maximum and the current reading, all rooms on one scale. It can also show when the heating ran or a window stood open, and what every room had at any moment of the day.

\*The name stopped being accurate in v0.7. Humidity, batteries, CO2, PM2.5 and most other sensors with statistics work too ([other sensors](#other-sensors)).

[![Marketplace: custom repository](https://img.shields.io/badge/Marketplace-custom_repository-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![Release](https://img.shields.io/github/v/release/mawmawmawm/temp-range-card)](https://github.com/mawmawmawm/temp-range-card/releases/latest)
[![License: MIT](https://img.shields.io/github/license/mawmawmawm/temp-range-card)](LICENSE)

[![Open this repository in the Marketplace of your Home Assistant.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=mawmawmawm&repository=temp-range-card&category=plugin)

**Chapters**

- [What is what](#what-is-what)
- [Any moment of the day](#any-moment-of-the-day)
- [Installation](#installation)
- [Quick start](#quick-start)
- [Examples](#examples): all of them in [EXAMPLES.md](EXAMPLES.md)
- [Styles](#styles): 54 looks in [STYLES.md](STYLES.md)
- [Options](#options): [Sensors](#sensors) · [Include](#include) · [Card](#card) · [Scale](#scale) · [Chart](#chart) · [Humidity](#humidity) · [Activity strip](#activity-strip) · [Other sensors](#other-sensors) · [Theme](#theme)
- [Troubleshooting](#troubleshooting): [Setting it up](#setting-it-up) · [Numbers and rows](#numbers-and-rows) · [Chart and strip](#chart-and-strip)
- [Project](#project): changes, issues, [how it works](HOW-IT-WORKS.md)

## What is what

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/labelled-dark.png">
  <img alt="The card with every part labelled: °C / % chart switch; the chart, where the rows follow the pointer; under the chart the activity strip, a line per room with marks for heating, cooling, open or on and an own state, dots for times under 30 minutes; per room chart colour, name, 24 h min, temperature range, humidity range, 24 h max, current temperature and humidity; in the kitchen's row also the average" src="images/labelled-light.png" width="580">
</picture>

All pictures show demo data. The average is off by default, and the picture above shows it in the kitchen's row only, to explain it: `show_mean: true` turns it on for all rows ([example](EXAMPLES.md#the-average)).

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

Drag a finger along the chart, or move the mouse, and the rows show that moment instead of now: reading, dot, colours and humidity. The bars keep the range of the whole window. Here it is 15:30, and somebody is baking.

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

There is nothing to set.

- Start on the chart and go sideways. After that the finger can leave the chart, or the card, so that it doesn't cover the curves: only its sideways position counts, and the page stays where it is.
- Lift the finger and the rows are back to now. A tap shows its moment for 5 seconds.
- Up and down scrolls the page, as everywhere.

<br clear="right">

The readings are the ones the chart draws: means of 5 minutes on 24 hours, of a day on 30 days. `–` means that the sensor has no statistics for that moment. It needs Home Assistant 2026.11; older versions show their tooltip.

## Installation

**Marketplace** (Home Assistant 2026.11 or newer): click the button above, or go to *Settings → Marketplace*, select **Add from link** and paste `https://github.com/mawmawmawm/temp-range-card`. The card is not in the catalog, so Home Assistant wants to be connected to GitHub first. Install it, then reload the browser. The Companion app is more attached to its cache: Settings → Debugging → Reset frontend cache.

**HACS** (before 2026.11, when it became the Marketplace): the same button, or HACS → ⋮ → **Custom repositories** (type **Dashboard**).

**By hand:** copy `temp-range-card.js` to `/config/www/` and add `/local/temp-range-card.js` as a JavaScript module under *Settings → Dashboards → ⋮ → Resources*.

The card needs Home Assistant 2024.8. The [activity strip](#activity-strip) and the rows that [follow your finger](#any-moment-of-the-day) need 2026.11, the first version that lets a card into its charts. On older versions everything else works; the strip is left out and the chart keeps its tooltip.

## Quick start

A list of sensors is a complete config. Humidity comes along by itself when the temperature sensor's device also measures it.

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

You don't have to write YAML. The card picker creates a card with one temperature sensor per room, and the visual editor covers every [option](#options) that isn't marked *YAML only*. It wants sensors as `- entity: sensor.x`; the short form `- sensor.x` works in YAML only.

## Examples

[EXAMPLES.md](EXAMPLES.md) has a picture and the code for every option. Click one of these, or pick a topic:

<p align="center">
<a href="EXAMPLES.md#heating-and-open-windows"><img src="images/activity.png" width="24.2%" alt="Heating and open windows"></a>
<a href="EXAMPLES.md#on-a-phone-inside-a-section"><img src="images/section.png" width="18.1%" alt="On a phone, inside a section"></a>
<a href="EXAMPLES.md#batteries"><img src="images/batteries.png" width="23.3%" alt="Batteries"></a>
<a href="EXAMPLES.md#humidity"><img src="images/humidity-card.png" width="26.5%" alt="Humidity"></a>
</p>

- **[Over time](EXAMPLES.md#over-time):** [Heating and open windows](EXAMPLES.md#heating-and-open-windows) · [Thermostats that say too little, or too much](EXAMPLES.md#thermostats-that-say-too-little-or-too-much) · [Any moment of the day](EXAMPLES.md#any-moment-of-the-day) · [Since midnight instead of the last 24 hours](EXAMPLES.md#since-midnight-instead-of-the-last-24-hours) · [Chart height and axis](EXAMPLES.md#chart-height-and-axis)
- **[Rows](EXAMPLES.md#rows):** [Names, icons and colours](EXAMPLES.md#names-icons-and-colours) · [The current reading on the left](EXAMPLES.md#the-current-reading-on-the-left) · [Without the numbers](EXAMPLES.md#without-the-numbers) · [The average](EXAMPLES.md#the-average) · [High values on the left](EXAMPLES.md#high-values-on-the-left) · [Rows by themselves](EXAMPLES.md#rows-by-themselves)
- **[Layout](EXAMPLES.md#layout):** [On a phone, inside a section](EXAMPLES.md#on-a-phone-inside-a-section) · [On a tablet](EXAMPLES.md#on-a-tablet) · [Less card](EXAMPLES.md#less-card)
- **[Sensors](EXAMPLES.md#sensors):** [Humidity](EXAMPLES.md#humidity) · [Batteries](EXAMPLES.md#batteries) · [Particles, watts and the rest](EXAMPLES.md#particles-watts-and-the-rest)
- **[Scale and colours](EXAMPLES.md#scale-and-colours):** [Fixed scale](EXAMPLES.md#fixed-scale) · [Fahrenheit and your own colours](EXAMPLES.md#fahrenheit-and-your-own-colours) · [Another ring around the dot](EXAMPLES.md#another-ring-around-the-dot)

## Styles

> [!CAUTION]
> 🚨 **Style police. This README has been pulled over.** 👮
>
> So far everything here is tasteful: thin lines, calm colours, fits any dashboard. That is what we would like to talk to you about. The following items were seized in this repository: 🐠 one aquarium, 📻 one radio from 1974, 🕯️ four candles left unattended, and 🟡 a yellow individual eating dots in a residential area.

<p align="center">
<a href="STYLES.md#aquarium"><img src="images/show-aquarium.png" width="10.0%" alt="Aquarium"></a>
<a href="STYLES.md#cockpit"><img src="images/show-dials.png" width="23.6%" alt="Cockpit"></a>
<a href="STYLES.md#synthwave"><img src="images/show-synthwave.png" width="9.3%" alt="Synthwave"></a>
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

All of them are the same card, dressed up with [card-mod](https://github.com/thomasloven/lovelace-card-mod). Click one for its code. [STYLES.md](STYLES.md) has all 54, Windows XP included, and calmer ones for people with neighbours. Some of those need only options or a theme.

🚓 You are free to go. The tasteful part continues below.

## Options

Only `entities` or `include` is required. The visual editor has similar groups. Options are never renamed or removed; `tests/compat.js` runs configs from every earlier version to keep me honest.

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

Every sensor that any of the keys reaches, as in the target of an action.

| key | |
|---|---|
| `floor_id`, `area_id`, `label_id`, `device_id`, `entity_id` | one id or a list each |
| `exclude` | same keys; leaves sensors out again, e.g. a radiator valve's own sensor |

`entities` come first, then what `include` finds, by area (`sort` orders them all by reading). It takes sensors of the card's type with `state_class: measurement`; like actions, it leaves hidden and diagnostic sensors out when they are reached through an area, floor, label or device. Rows are named after their area (the sensor's name when an area has more than one), take the area's icon and continue the colour palette. Listing a sensor under `entities` as well gives it its own name, colour, icon or activity. The visual editor's picker fills in the ids; in YAML they are the ids from *Settings → Areas, labels & zones*.

### Card

| option | default | |
|---|---|---|
| `title`, `icon` | – | card header |
| `sensor_type` | from the first sensor | `temperature`, `humidity`, `battery`, `carbon_dioxide` or `pm25`. Set it for sensors without a device class, or for a card of `include` rows only |
| `row_label` | `name` | `name`, `icon` (the row's icon instead of the name; name on hover) or `both` |
| `name_width` | `100`, with `icon` `24` | name column in px; cards with the same width line up |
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

Rows show humidity when their sensor's device has a humidity sensor, or when `humidity_entity` is set.

A card of humidity sensors (first sensor with `device_class: humidity`, or `sensor_type: humidity`) is a humidity card: the comfort band behind each bar, `%`, the % chart, no second bar and no switch. `humidity_scale_min/max` (else `scale_min/max`), `humidity_comfort`, `humidity_chart` and `stops` apply to it.

| option | default | |
|---|---|---|
| `humidity` | `true` | `false` turns humidity off for the whole card |
| `chart_mode` | `temperature` | which chart a device shows first, `temperature` or `humidity`; after that each device remembers the last switch |
| `humidity_scale_min`, `humidity_scale_max` | 30–70 %, widened to the data | humidity scale, also of humidity cards |
| `humidity_chart` | `min_y_axis: 30`, `max_y_axis: 70`, `fit_y_data: true` | `statistics-graph` options for the % chart; anything not set (period, height, …) comes from `chart` |
| `humidity_comfort` | `[40, 60]` | shaded band; below it the reading turns amber, above it blue (*YAML only*) |

### Activity strip

A row with an `activity_entity` gets a line between the chart and the hours. The mark's border is the row's colour, its filling says what happened: red for heating, blue for cooling, otherwise the theme's text colour or the row's `activity_color`. A line without marks means that nothing happened in the card's window.

| mark | meaning |
|---|---|
| pill | active for 30 minutes or more; its length is the time (at least 12 px) |
| dot | active for less than 30 minutes; all dots are the same size |
| several fillings in one border | several times, too close together for a border each. The gaps are pauses; tap it for the real total |

The limit between dot and pill grows with `hours`: 30 minutes on 24 h, 1.5 hours on 3 days, 3.5 hours on a week. `activity_dot` sets it to a fixed number of minutes; `0` draws pills only.

`activity_ignore` on a row leaves short times out: on the line, behind the curve and in the total with its count. One that is still running appears once it is long enough. Pauses are not bridged, so a valve that opens for a minute every other minute disappears completely with `activity_ignore: 2`, although it heats. Without the option every time shows, a window that was open for five seconds included.

A chart with a set `chart.height` grows by its lines (11 px each, plus 6 px), so the curves keep their room. Without `chart.height` the chart keeps its own height and the lines take their room from the curves; set one if you have many.

| entity | counts as active |
|---|---|
| `climate` | heating and cooling, from its `hvac_action`; without one it counts as on while its mode is `heat` or `cool`. Drying and fan do not count |
| `cover`, `valve` | open, opening, closing |
| `binary_sensor`, `switch`, `input_boolean`, `light`, `fan` | on (a window or door sensor: open) |
| anything else | the row's `activity_state` |

A row takes one `activity_entity`. For a room with several windows, put them in a group helper (Settings → Devices & services → Helpers → Group → Binary sensor group): it is on as long as one of them is open.

`activity_state` takes one state or several (`washing, rinsing` or a YAML list), written as Home Assistant stores them (Settings → Tools → States, in older versions Developer tools → States), e.g. `cleaning` for a vacuum. It replaces the table above for that row: `drying` on a `climate` entity shows only the drying times.

Tap a line or the row's name (or press Enter on the name) to see its times behind the curve and the total above the chart, e.g. `Heating 4.3 h (5×)`; on a narrow chart only the icon and the time. Tap again to go back. The rest of the row still opens the sensor. Until your first tap a line above the chart says that you can; each browser remembers that you did.

The word and icon of the total are Home Assistant's own for that entity: a sensor shown as window says `Open`, one without a type says `On`. Change "Show as" or the icon in the entity's settings if you disagree. Several `activity_state` values say `Active`.

The strip needs the chart and Home Assistant 2026.11. Its times come from the recorder, which keeps 10 days by default, so on longer charts strip and total cover the last 10 days. While the entity was unavailable, the line has a gap. Without any history there is no total, and the name opens the sensor.

Thermostats that report too little or too much: [what to do](EXAMPLES.md#thermostats-that-say-too-little-or-too-much).

### Other sensors

Any sensor with `state_class: measurement` works. Its `device_class` decides what the colours mean. One type and one unit per card: a row in another unit shows its numbers, but no bar. If its type differs too (% next to °C), it has no curve either.

| `device_class` | bar colours | scale | window |
|---|---|---|---|
| `battery` | red below 15 %, amber to 30 %, grey above | 0–100 % | 30 days |
| `carbon_dioxide` | grey to 1000 ppm, amber at 1500, red from 2000 | from 400 ppm | 24 h |
| `pm25` | grey to 15 µg/m³, amber at 25, red from 35 | from 0 | 24 h |
| anything else (`power`, `illuminance`, `pressure`, `signal_strength`, `distance`, …) | the row colour | from the data | 24 h |

On the first three the reading takes the bar colour once it leaves the grey. `stops`, `scale_min`/`scale_max`, `hours` and `decimals` override all of it.

Two kinds of sensors make no sense here. The minimum and maximum of a counter (`energy`, `gas`, `water`, `volume`, `monetary`) are the start and the end of the window; use a `utility_meter` or `derivative` helper instead. And `wind_direction` is an angle: 350° and 10° are neighbours, which a bar cannot know.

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
- **The visual editor says the config is not supported.** The sensors are listed as bare ids (`- sensor.x`); write them as `- entity: sensor.x`. Or the card has `chart: false` (still fine in YAML); the editor needs `show_chart: false`.
- **Config error about `stops`.** Each entry needs a number and a hex colour: `[[14, '#1c5cab'], [26, '#c62f2f']]`. Colour names like `red` don't work there.
- **`include` brings a sensor you don't want** (a thermostat's or valve's own sensor): add it under `include: exclude:`, or hide the entity in Home Assistant.
- **`include` misses a sensor.** It needs the card's sensor type and `state_class: measurement`, and is left out when hidden or diagnostic. Or list it under `entities`.

### Numbers and rows

- **Min and max show `–`.** The sensor has no statistics. If its `state_class` is missing, the card says so under the rows: give it `state_class: measurement`, or set `min_entity`/`max_entity`. New sensors need a few minutes for their first 5-minute statistics. When the recorder takes longer than 10 seconds to answer, the row starts with `–` and fills in as soon as the answer is there.
- **The temperature is only an attribute of a thermostat** (`current_temperature` of a `climate` entity). Home Assistant keeps no statistics for attributes. Make a template sensor of it, with device class temperature and `state_class: measurement`; min and max start from then on.
- **Values differ by 0.1 from a Statistics helper.** The card reads 5-minute statistics and rounds to `decimals`; helpers round when they store.
- **"not a temperature sensor" under the rows.** The card mixes sensor types (e.g. temperature and humidity); use one card per type. The same goes for "not in °C" and units: such a row has no bar, because it is not on the card's scale.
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

- Design decisions, and what the card asks Home Assistant for: [HOW-IT-WORKS.md](HOW-IT-WORKS.md).
- What changed in each version: [CHANGELOG.md](CHANGELOG.md). Bugs and ideas: [open an issue](https://github.com/mawmawmawm/temp-range-card/issues/new/choose). Pull requests: [CONTRIBUTING.md](CONTRIBUTING.md).
- The card is one file of about 1,400 lines, German texts included. No build step, no dependencies, not minified: what gets installed is what you can read here.
- It talks to Home Assistant through the frontend's own connection and to nobody else. No outside requests, no `eval`, no service calls. Details in [SECURITY.md](SECURITY.md).
- Written with AI assistance (Claude); the commits say so. I decide what goes in, every change runs the tests, and releases run in a real Home Assistant before they go final.
- `tests/run.sh` runs the card in jsdom ([tests/README.md](tests/README.md)), `tests/ha/` in an empty Home Assistant with its real chart and editor ([tests/ha/README.md](tests/ha/README.md)). `demo/index.html` renders it with demo data and a stand-in chart; `demo/readme.js` takes the pictures from the YAML next to them.

## License

MIT
