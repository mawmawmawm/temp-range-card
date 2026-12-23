<p align="center"><img src="art/hero.png" alt="Temperature Range Card*, a Home Assistant dashboard card. *And humidity, batteries, CO2, PM2.5 and most other sensors. Min, max and now on one scale; no helpers: long-term statistics; rows from areas, floors and labels; windows up to a year, smooth charts. Shown: an indoor temperature card and a battery card with invented demo data" width="880"></p>

Every room's last 24 hours on one scale: a temperature chart, and per room a min–max bar with the current reading. Humidity rides along where the sensor has it.

\*And humidity, batteries, CO2, PM2.5 and most other sensors with statistics: min, max and now over hours or months ([other sensors](#other-sensors)).

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories/)
[![Release](https://img.shields.io/github/v/release/mawmawmawm/temp-range-card)](https://github.com/mawmawmawm/temp-range-card/releases/latest)
[![License: MIT](https://img.shields.io/github/license/mawmawmawm/temp-range-card)](LICENSE)

[![Open your Home Assistant instance and open this repository in HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=mawmawmawm&repository=temp-range-card&category=plugin)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="screenshot-dark.png">
  <img alt="Temperature Range Card with every part labelled: °C / % chart switch; under the chart the activity strip, a line per room with marks for heating, cooling, open or on and an own state, dots for times under 30 minutes; per room swatch, name, 24 h min, temperature range bar, humidity range bar, 24 h max, current temperature and humidity" src="screenshot-light.png" width="580">
</picture>

Demo data, invented. The [activity strip](#activity-strip) under the chart is optional and needs Home Assistant 2026.11 or newer.

## Features

- **No helpers.** Min and max come straight from Home Assistant's long-term statistics, as a rolling window (24 h unless set).
- **Batteries, CO2, PM2.5 and other sensors.** Same rows for any sensor with statistics: battery cards colour low levels and look back 30 days, CO2 and PM2.5 cards colour high readings; anything else (power, lux, …) gets bars in the row colour. One sensor type per card.
- **One scale per card.** Every bar uses the same scale, coloured from cold blue through neutral grey to warm red; the dot is the current reading.
- **Built-in chart.** Home Assistant's own `statistics-graph`, line colours matched to the row swatches, so the rows double as the legend.
- **Humidity, optional.** A thin humidity bar under each temperature bar (24 h range, 40–60 % shaded) and the current humidity under the temperature. A °C / % switch flips the chart. The humidity sensor of the same device is picked up by itself; pick another per room, or turn it off.
- **Activity strip, optional.** Give a row its thermostat, window, door or switch, and a line under the chart shows when it was heating, cooling, open or on. Tap the line or the row's name to see those times behind its curve.
- **Humidity cards.** A card of humidity sensors shows humidity on the bars: 24 h range, comfort band, % chart.
- **Rows from areas, floors and labels.** `include` picks sensors the way an action's target does; a new sensor in the room shows up by itself.
- **Icons instead of names.** `row_label: icon` shows each room's icon in the row colour; on a phone the bars get about two thirds more room.
- **Fits into sections.** `frame: false` drops the card's own box, `chart.height` matches the chart to a section's grid rows.
- **°C and °F.** The colour scale follows the sensor's unit.

## Gallery

Same card, different options. Demo data, invented.

<table>
<tr>
<td width="33%"><img alt="Phone width, rows with names" src="gallery-phone.png"><br>Phone, rows with names (default)</td>
<td width="33%"><img alt="Phone width, room icons instead of names, inside a section" src="screenshot-icons.png"><br><code>row_label: icon</code>, inside a section (<code>frame: false</code>)</td>
<td width="33%"><img alt="Chart switched to humidity" src="screenshot-humidity.png"><br>Chart switched to %</td>
</tr>
<tr>
<td><img alt="Temperature only, no humidity" src="gallery-temperature-only.png"><br><code>humidity: false</code></td>
<td><img alt="Rows only, no chart" src="gallery-rows-only.png"><br><code>show_chart: false</code></td>
<td><img alt="Icon and name, no chart, light theme" src="gallery-icon-name-light.png"><br><code>row_label: both</code>, no chart, light theme</td>
</tr>
<tr>
<td valign="top"><img alt="Battery card over 30 days: low levels in amber and red, a recharged picture frame, a replaced battery" src="gallery-battery.png"><br>Batteries: <code>sensor_type: battery</code>, 30 days</td>
<td valign="top"><img alt="CO2 and PM2.5 cards over 24 hours, high readings in amber and red" src="gallery-air.png"><br>CO2 and PM2.5, <code>row_label: both</code></td>
<td></td>
</tr>
</table>

On a wider screen the bars get the extra room:

<img alt="Wide card on a tablet or desktop: long bars, icons and names" src="gallery-wide.png" width="820">

## Why

A chart shows how temperatures moved. What it doesn't show at a glance is which room ran warm or cold today, and by how much. The rows add exactly that. A thermometer catching the late-afternoon sun turns into a long red bar you can't miss.

It started as a button-card template with two Statistics helpers per room. It worked, but it was no fun to set up.

## Installation

### HACS

1. Click the **Open in HACS** button above, or add this repository under HACS → ⋮ → **Custom repositories** (type **Dashboard**).
2. **Download** the card. HACS registers the resource.
3. Reload the browser (on the Companion app: Settings → Debugging → Reset frontend cache).

### Manual

Copy `temp-range-card.js` to `/config/www/`, then add `/local/temp-range-card.js` as a JavaScript module under *Settings → Dashboards → ⋮ → Resources*.

## Quick start

```yaml
type: custom:temp-range-card
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
```

If a sensor's device also has a humidity sensor, its row shows humidity too. The sensors need `state_class: measurement`; most temperature and humidity sensors have it. Without it Home Assistant keeps no statistics, and the row shows `–` for min and max.

Or add the card from the card picker: it starts with one temperature sensor per room. Then use the visual editor: a sortable sensor list (name, colour, optional min/max and humidity sensors per sensor) plus the card, chart and humidity options. Short YAML with bare ids (`- sensor.x`) works too, but the visual editor needs the `- entity:` form.

## Options

Every option is optional except `entities`, and the visual editor offers the same groups. Options from earlier versions keep working.

### Sensors

`entities` (required unless `include` is set): a list of sensors. Each is an object, or just an entity id (`- sensor.x`; the visual editor needs the object form).

| key | default | |
|---|---|---|
| `entity` | required | sensor with `state_class: measurement`: temperature, humidity or [another type](#other-sensors) (one type per card, see `sensor_type`) |
| `name` | the sensor's name | row name |
| `icon` | the room's (area's) icon, then the sensor's | shown when `row_label` is `icon` or `both` |
| `color` | built-in palette | chart line, swatch and icon colour |
| `humidity_entity` | humidity sensor on the same device | pick another one, e.g. a better sensor in the room |
| `humidity` | `true` | `false`: no humidity for this row |
| `min_entity`, `max_entity` | – | take min and max from these sensors instead of the statistics |
| `activity_entity` | – | thermostat, window, door, switch, …: shows in the chart when it was active, see [Activity strip](#activity-strip) |
| `activity_state` | heating, cooling, open, on | the state that counts as active, for entities with other states, e.g. `running` |
| `activity_color` | text colour | colour of the activity; heating stays red, cooling blue |

### Include

Rows from areas, floors, labels or devices, so a new sensor shows up without editing the card. Works like the target of an action: every sensor any of the keys reaches.

| key | |
|---|---|
| `floor_id`, `area_id`, `label_id`, `device_id`, `entity_id` | one id or a list each |
| `exclude` | same keys; leaves sensors out again, e.g. a radiator valve's own sensor |

`entities` come first, then what `include` finds, sorted by area. It takes sensors of the card's type with `state_class: measurement`; like actions, it leaves hidden and diagnostic sensors out when they are reached through an area, floor, label or device. Rows are named after their area (the sensor's name when an area has more than one), take the area's icon and continue the colour palette. Listing a sensor under `entities` as well gives it its own name, colour, icon or activity. The visual editor's picker fills in the ids; in YAML they are the ids from *Settings → Areas, labels & zones*.

### Card

| option | default | |
|---|---|---|
| `title`, `icon` | – | card header |
| `sensor_type` | from the first sensor | `temperature`, `humidity`, `battery`, `carbon_dioxide` or `pm25`. Set it for sensors without a device class, or for a card of `include` rows only |
| `row_label` | `name` | `name`, `icon` (the row's icon instead of the name; name on hover) or `both` |
| `name_width` | `100`, with `icon` `24` | name column in px; cards with the same width line up |
| `reading_position` | `end` | `start`: the current reading next to the name (name · reading · min · bar · max) |
| `hours` | `24`, battery cards `720` (30 days) | window for min/max and the chart, up to a year; past 10 days the chart draws daily, past 90 days weekly means |
| `decimals` | the sensor's display precision, else `1`; humidity, battery, CO2 and PM2.5 cards `0` | |
| `frame` | `true` | `false` drops the card's background, border and padding |

### Scale

| option | default | |
|---|---|---|
| `show_scale` | `true` | scale row under the bars |
| `scale_min`, `scale_max` | from the data | fixed scale; otherwise floor(lowest) … ceil(highest), ticks every 1/2/5/10/20/50/… |
| `stops` | see below | bar colours `[[value, '#hex'], …]` in the card's unit, interpolated; hex colours only (YAML only) |

Default `stops` (°C): `[[14, '#1c5cab'], [17, '#3987e5'], [19, '#898781'], [21, '#898781'], [23, '#e66767'], [26, '#c62f2f']]`. Sensors in °F get the same stops converted.

### Chart

| option | default | |
|---|---|---|
| `show_chart` | `true` | `false` hides the chart, and with it the colour swatches (they are its legend). Icons keep their colour. `chart: false` does the same in YAML |
| `activity_dot` | 30 on a 24 h window | minutes: shorter times on the [activity strip](#activity-strip) show as a dot, longer ones as a pill |
| `chart` | – | options for Home Assistant's [`statistics-graph`](https://www.home-assistant.io/dashboards/statistics-graph/): `min_y_axis`, `max_y_axis`, `fit_y_data`, `period`, `chart_type`, …, plus `height` (px or CSS length; default: the chart picks its own; [activity lines](#activity-strip) are added to it) |

### Humidity

Rows show humidity when their sensor's device has a humidity sensor, or when `humidity_entity` is set.

A card of humidity sensors (first sensor with `device_class: humidity`, or `sensor_type: humidity`) is a humidity card: the comfort band behind each bar, `%`, the % chart, no second bar and no switch. `humidity_scale_min/max` (else `scale_min/max`), `humidity_comfort`, `humidity_chart` and `stops` apply to it.

| option | default | |
|---|---|---|
| `humidity` | `true` | `false` turns humidity off for the whole card |
| `chart_mode` | `temperature` | which chart a device shows first, `temperature` or `humidity`; after that each device remembers the last switch |
| `humidity_scale_min`, `humidity_scale_max` | 30–70 %, widened to the data | humidity scale, also of humidity cards |
| `humidity_chart` | `min_y_axis: 30`, `max_y_axis: 70`, `fit_y_data: true` | `statistics-graph` options for the % chart; anything not set (period, height, …) comes from `chart` |
| `humidity_comfort` | `[40, 60]` | shaded band; below it the reading turns amber, above it blue (YAML only) |

### Activity strip

A row with an `activity_entity` gets a line in its colour between the chart and the hours, with a mark for every time the entity was active. A line without marks: nothing happened in the card's window. The mark's border is the row's colour, its filling says what happened: red heating, blue cooling, anything else the theme's text colour (light on dark, dark on light) or the row's `activity_color`. Rows without one stay as they are. The labelled picture at the top shows a strip with thermostats (living room, dining room, kitchen), windows (bedroom, kids' room) and a tumble dryer with its own state and colour (hall).

| mark | meaning |
|---|---|
| pill | active for 30 minutes or more; its length is the time (at least 12 px) |
| dot | active for less than 30 minutes. All dots are the same size: at true length, 8 minutes would be only 2 to 4 px wide on 24 h |
| several fillings in one border | several times, too close together for a border each. A gap is a pause, so the border shows the whole period, not how long it was active: tap it for the total |

The limit between dot and pill grows with `hours`: 30 minutes on 24 h, 1.5 hours on 3 days, 3.5 hours on a week. `activity_dot` sets it to a fixed number of minutes; `0` draws pills only.

A chart with a set `chart.height` grows by its lines (11 px each, plus 6 px), so the curves keep their room. Without `chart.height` the chart keeps its own height and the lines take their room from the curves; set one if you have many.

| entity | counts as active |
|---|---|
| `climate` | heating and cooling, from its `hvac_action`; without one, while its mode is `heat` or `cool`. Drying and fan do not count |
| `cover`, `valve` | open, opening, closing |
| `binary_sensor`, `switch`, `input_boolean`, `light`, `fan` | on (a window or door sensor: open) |
| anything else | the row's `activity_state` |

`activity_state` takes one state or several (`washing, rinsing` or a YAML list), written as Home Assistant stores them (Developer tools → States), e.g. `cleaning` for a vacuum. It replaces the table above for that row: `drying` on a `climate` entity shows only the drying times.

Tap a line on the strip or the row's name (or Enter on the name): the other rows step back, the active times show behind the chart in the colour of their filling, and the total for the card's window appears above it with an icon, e.g. `Heating 4.3 h (5×)` (only the icon and the time where the chart is too narrow). Tap again to go back. The rest of the row opens the sensor as before.

The total is how long and how often over the window, not the current state. Its word and icon are the entity's own for the active state: a sensor shown as window says `Open`, one without a type says `On`. To change them, change "Show as" or the icon in the entity's settings. Several `activity_state` values say `Active`.

Needs Home Assistant 2026.11 or newer and the chart; otherwise the option has no effect. The times come from Home Assistant's history, which keeps 10 days by default, so on longer charts the strip covers the last 10 days.

The card loads that history once and then only what is new. Some thermostats write a state every few seconds, because their temperature reading jumps; if the first load is slow, use an entity that only changes when the heating does, e.g. a threshold helper on the heater's power sensor (with `activity_color: '#c62f2f'` it is red like a thermostat's heating).

### Other sensors

Any sensor with `state_class: measurement` works: Home Assistant keeps min/max statistics only for those. Its `device_class` sets what the colours mean; all rows of a card share one type and unit.

| `device_class` | bar colours | scale | window |
|---|---|---|---|
| `battery` | red below 15 %, amber to 30 %, grey above | 0–100 % | 30 days |
| `carbon_dioxide` | grey to 1000 ppm, amber at 1500, red from 2000 | from 400 ppm | 24 h |
| `pm25` | grey to 15 µg/m³, amber at 25, red from 35 | from 0 | 24 h |
| anything else (`power`, `illuminance`, `pressure`, `signal_strength`, `distance`, …) | the row colour | from the data | 24 h |

On the first three the reading takes the bar colour once it leaves the grey. `stops`, `scale_min`/`scale_max`, `hours` and `decimals` override all of it. Not suited: counters (`energy`, `gas`, `water`, `volume`, `monetary`; their min/max is just the start and end of the window, use a `utility_meter` or `derivative` helper instead), `wind_direction` (an angle: 350° and 10° are neighbours), and sensors without a state class.

### Theme

Colours follow your theme (`primary-color`, `divider-color`, `secondary-background-color`, the text colours). Four more can be set in a theme (without the leading `--`):

| variable | default | |
|---|---|---|
| `trc-dry-color` | `#d08a2e` | humidity reading below the comfort band |
| `trc-wet-color` | `#3987e5` | humidity reading above it |
| `trc-dot-color` | `#fff` | the dot for the current reading |
| `trc-dot-ring-color` | `rgba(0, 0, 0, 0.45)` | the ring around that dot |

Bar colours come from `stops`.

## Examples

### Inside a section

A section with its own background, the card without its own box, and a chart as tall as a `statistics-graph` with `grid_options: rows: 4` (rows × 56 px + gaps × 8 px = 248 px):

```yaml
type: grid
cards:
  - type: heading
    heading: Indoor
    icon: mdi:home-thermometer
  - type: custom:temp-range-card
    frame: false
    entities:
      - entity: sensor.living_room_temperature
        name: Living room
        color: '#2a78d6'
      - entity: sensor.kitchen_temperature
        name: Kitchen
        color: '#1baf7a'
    chart:
      min_y_axis: 18
      max_y_axis: 24
      fit_y_data: true
      height: 248
```

Cards with the same `name_width` line up, and each scales to its own range. Without a title the °C / % switch sits on the chart:

<img alt="Two stacked cards with aligned bars" src="screenshot-stacked.png" width="412">

### Humidity

Rows find their humidity sensor on the temperature sensor's device. Set one by hand where the device has none or a better sensor sits in the room, and switch it off where it makes no sense:

```yaml
entities:
  - entity: sensor.living_room_temperature        # humidity from the same device
  - entity: sensor.dining_temperature
    humidity_entity: sensor.air_monitor_humidity  # a better sensor in the room
  - entity: sensor.cellar_temperature
    humidity_entity: sensor.cellar_humidity       # template sensor, no device
  - entity: sensor.floor_heating_temperature
    humidity: false                               # thermostat reports humidity, not useful here
humidity_chart:
  min_y_axis: 30
  max_y_axis: 80
```

The switch at the top right flips the chart to humidity; the rows stay as they are. Each browser remembers the last choice per card; `chart_mode: humidity` makes a card start on % until someone switches.

### Heating and open windows

```yaml
entities:
  - entity: sensor.living_room_temperature
    activity_entity: climate.living_room           # when it was heating or cooling
  - entity: sensor.bedroom_temperature
    activity_entity: binary_sensor.bedroom_window  # when it was open
  - entity: sensor.laundry_temperature
    activity_entity: sensor.washing_machine
    activity_state: running                        # not an on/off entity: which state counts
    activity_color: '#9085e9'                      # instead of the text colour
  - entity: sensor.hall_temperature
```

### Humidity only

```yaml
type: custom:temp-range-card
title: Humidity
entities:
  - entity: sensor.bathroom_humidity
  - entity: sensor.cellar_humidity
  - entity: sensor.bedroom_humidity
```

### A floor, a label, minus one sensor

```yaml
type: custom:temp-range-card
title: Upstairs
include:
  floor_id: upstairs
  label_id: climate            # plus everything labelled "climate"
  exclude:
    entity_id: sensor.bedroom_valve_temperature
```

### Batteries

```yaml
type: custom:temp-range-card
title: Batteries
include:
  label_id: battery
sensor_type: battery     # include alone needs the type
```

### On a phone: icons instead of names

```yaml
type: custom:temp-range-card
frame: false
row_label: icon      # icons come from the rooms (areas); set `icon:` per row to override
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.cellar_temperature
    icon: mdi:stairs-down
```

### Outdoor, fixed scale

```yaml
type: custom:temp-range-card
title: Outside
entities:
  - sensor.balcony_temperature
  - sensor.cellar_temperature
scale_min: -10
scale_max: 30
chart:
  min_y_axis: -10
  max_y_axis: 30
```

### Since midnight instead of rolling 24 h

Point a row at your own min/max sensors, e.g. trigger-based template sensors that reset at 00:00:

```yaml
entities:
  - entity: sensor.floor_heating_temperature
    name: Floor heating
    min_entity: sensor.floor_heating_min_today
    max_entity: sensor.floor_heating_max_today
```

### Fahrenheit, own colours

```yaml
entities:
  - sensor.office_temperature
stops: [[60, '#1c5cab'], [66, '#898781'], [72, '#898781'], [80, '#c62f2f']]
```

## Troubleshooting

- **Min and max show `–`.** The sensor has no statistics: give it `state_class: measurement`, or set `min_entity`/`max_entity`. New sensors need a few minutes for their first 5-minute statistics.
- **"Custom element doesn't exist: temp-range-card".** The browser still has the old resource list: reload, or reset the frontend cache in the Companion app.
- **Values differ by 0.1 from a Statistics helper.** The card reads 5-minute statistics and rounds to `decimals`; helpers round when they store.
- **No humidity bar.** The humidity sensor is not on the temperature sensor's device: set `humidity_entity`. It also needs `state_class: measurement`.
- **No activity strip.** It needs Home Assistant 2026.11 or newer. A single missing line: Home Assistant has no history for that entity (wrong id, excluded from the recorder, or unavailable the whole time). A line without marks: the entity was never active in the window, or it has its own states, like `running`, and needs `activity_state`.
- **A humidity bar where none belongs** (e.g. a floor-heating thermostat that reports humidity): `humidity: false` on that row.
- **A row shows a thermometer instead of the room icon.** The sensor (or its device) has no area, or the area has no icon: set `icon` on the row.
- **The chart always starts on °C / %.** The last switch is remembered per browser and card; a private window or cleared site data starts on `chart_mode` again.
- **Config error about `stops`.** Each entry needs a number and a hex colour: `[[14, '#1c5cab'], [26, '#c62f2f']]`. Colour names like `red` don't work there.
- **`include` brings a sensor you don't want** (a thermostat's or valve's own sensor): add it under `include: exclude:`, or hide the entity in Home Assistant.
- **`include` misses a sensor.** It needs the card's sensor type and `state_class: measurement`, and is left out when hidden or diagnostic. Or list it under `entities`.
- **"not a temperature sensor" under the rows.** The card mixes sensor types (e.g. temperature and humidity); use one card per type.
- **A humidity sensor shows `°`.** It has no device class: set `sensor_type: humidity`.
- **A chart jitters** (e.g. a battery that reports noisy levels): `chart: { period: day }`, `week` or `month` draws daily, weekly or monthly means (long windows do this by themselves). The bars keep the real min and max.
- **Every peak on a long chart:** `chart: { period: hour }` turns the smoothing off (editor: Chart → Chart points). Past 10 days, hourly statistics are the finest Home Assistant keeps; within 10 days the chart already shows 5-minute points.
- **The visual editor says the config is not supported.** The sensors are listed as bare ids (`- sensor.x`); write them as `- entity: sensor.x`. Or the card has `chart: false` (still fine in YAML); the editor needs `show_chart: false`.

## How it works

- Min and max: the websocket command `recorder/statistic_during_period` with a rolling window of `hours`, extended by the live state, refreshed every 5 minutes. Humidity the same way.
- Activity strip: the websocket command `history/history_during_period` for the `activity_entity` ids, every 5 minutes and extended by live changes, drawn into the `statistics-graph` chart as two extra series. If Home Assistant's chart does not take them, the strip is left out and the chart stays.
- Humidity sensor lookup: sensors with `device_class: humidity` on the temperature sensor's device; the one whose id matches with `temperature` → `humidity` wins, then the first that is neither hidden nor diagnostic.
- Row icons: the row's `icon`, else the icon of the sensor's area (or its device's area), else the sensor's icon, else one for the card's type (thermometer, drop, battery, CO2, dots; others a gauge).
- `include`: the sensor's own area, else its device's; labels count on the sensor, its device and its area; floors through their areas. Read from Home Assistant's registries, again whenever they change.
- `sensor_type`: when unset, the first sensor's `device_class` decides; without one, temperature.
- The °C / % choice is stored in the browser's local storage per card (title + sensors); `chart_mode` only sets the start.
- A new card from the card picker gets one temperature sensor per area (up to 8, named after the area), else the first three.
- Rows redraw only when their own sensors change; until the first min/max arrive they stay hidden, so the scale doesn't jump.
- The chart is Home Assistant's `statistics-graph`, created through the card helpers; `chart.height` switches it to fixed-height mode, and activity lines are added to that height. The % chart is a second one, built on the first switch and kept.

## Changes and feedback

What changed in each version: [CHANGELOG.md](CHANGELOG.md). Bugs and ideas: [open an issue](https://github.com/mawmawmawm/temp-range-card/issues/new/choose).

## How it's built

- **Small on purpose.** One file, `temp-range-card.js`, about 800 lines including the German texts: no build step, no dependencies, not minified. What HACS installs is the file you can read here.
- **Talks only to Home Assistant**, through the frontend's own connection: one websocket command for min and max, plus Home Assistant's own chart card. No other requests, no `eval`, no service calls. Details and how to report a problem: [SECURITY.md](SECURITY.md).
- **Configs keep working.** Options are only added, never renamed or removed; `tests/compat.js` runs configs from every earlier version.
- **Written with AI assistance** (Claude); the commits say so. The maintainer decides what goes in; every change runs the tests, and releases are tried on a real Home Assistant before they go final.
- `tests/run.sh`: jsdom checks of the card logic (see `tests/README.md`).
- `demo/index.html` renders the card with invented demo data and a stand-in chart; the screenshots come from it via `demo/shoot.js`.
- Pull requests welcome, see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
