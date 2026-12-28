<p align="center"><img src="art/hero.png" alt="Temperature Range Card*, a Home Assistant dashboard card. *And humidity, batteries, CO2, PM2.5 and most other sensors. Shown: a temperature card with its activity strip and a battery card, both with demo data" width="880"></p>

A chart shows how temperatures moved. It is bad at telling you which room ran warm today, and by how much. This card adds a row per room under Home Assistant's own chart: minimum, maximum and the current reading, all rooms on one scale. Since v0.8 it can also show when the heating ran or a window stood open.

\*The name stopped being accurate in v0.7. Humidity, batteries, CO2, PM2.5 and most other sensors with statistics work too ([other sensors](#other-sensors)).

[![Marketplace: custom repository](https://img.shields.io/badge/Marketplace-custom_repository-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![Release](https://img.shields.io/github/v/release/mawmawmawm/temp-range-card)](https://github.com/mawmawmawm/temp-range-card/releases/latest)
[![License: MIT](https://img.shields.io/github/license/mawmawmawm/temp-range-card)](LICENSE)

[![Open this repository in the Marketplace of your Home Assistant.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=mawmawmawm&repository=temp-range-card&category=plugin)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/labelled-dark.png">
  <img alt="The card with every part labelled: °C / % chart switch; under the chart the activity strip, a line per room with marks for heating, cooling, open or on and an own state, dots for times under 30 minutes; per room chart colour, name, 24 h min, temperature range, humidity range, 24 h max, current temperature and humidity; in the kitchen's row also the average" src="images/labelled-light.png" width="580">
</picture>

All pictures show demo data. They are taken from the YAML next to them by a script, so if a picture and its code disagree, that is a bug. One exception: [the average](#the-average) is off by default, and the picture above shows it in the kitchen's row only, to explain it. `show_mean: true` turns it on for all rows.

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

## Installation

**Marketplace** (Home Assistant 2026.11 or newer): click the button above, or go to *Settings → Marketplace*, select **Add from link** and paste `https://github.com/mawmawmawm/temp-range-card`. The card is not in the catalog, so Home Assistant wants to be connected to GitHub first. Install it, then reload the browser. The Companion app is more attached to its cache: Settings → Debugging → Reset frontend cache.

**HACS** (before 2026.11, when it became the Marketplace): the same button, or HACS → ⋮ → **Custom repositories** (type **Dashboard**).

**By hand:** copy `temp-range-card.js` to `/config/www/` and add `/local/temp-range-card.js` as a JavaScript module under *Settings → Dashboards → ⋮ → Resources*.

The card needs Home Assistant 2024.8. The [activity strip](#activity-strip) needs 2026.11, because that is the first version that lets a card draw into its charts. On older versions everything else works and the strip is left out.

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

You don't have to write YAML. The card picker creates a card with one temperature sensor per room, and the visual editor covers everything below that isn't marked *YAML only*. It wants sensors as `- entity: sensor.x`; the short form `- sensor.x` works in YAML only.

---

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

---

## Examples

### Heating and open windows

`activity_entity` gives a row a line under the chart, in the row's colour, with a mark for every time the entity was active. Red is heating, blue is cooling, everything else takes the theme's text colour. Tap a line or the row's name and its times appear behind the curve, with the total above. Here the kitchen is picked: the radiator ran once in the morning, and the air conditioning cleaned up after baking and cooking.

<img align="right" width="372" alt="Kitchen picked: its curve stands out, heating and cooling times are shaded behind it, the total is above the chart" src="images/activity.png">

<!-- picture: activity.png pick=1 -->
```yaml
type: custom:temp-range-card
title: Indoor
entities:
  - entity: sensor.living_room_temperature
    activity_entity: climate.living_room
  - entity: sensor.kitchen_temperature
    activity_entity: climate.kitchen
  - entity: sensor.bedroom_temperature
    activity_entity: binary_sensor.bedroom_window
chart:
  min_y_axis: 18
  max_y_axis: 24
  height: 248
```

<br clear="right">

It works for any sensor type. For CO2, a window contact explains most of the curve:

<img align="right" width="372" alt="CO2 card: readings climb at night and drop when the window marks begin" src="images/co2.png">

<!-- picture: co2.png -->
```yaml
type: custom:temp-range-card
title: CO2
icon: mdi:molecule-co2
row_label: both
entities:
  - entity: sensor.bedroom_co2
    activity_entity: binary_sensor.bedroom_window
  - entity: sensor.kids_co2
    activity_entity: binary_sensor.kids_window
  - entity: sensor.living_room_co2
  - entity: sensor.office_co2
    activity_entity: binary_sensor.office_window
chart:
  height: 248
```

<br clear="right">

An entity that is not simply on or off needs `activity_state`: the dryer below reports `running` among other things. `activity_color` tells it apart from windows and doors. Airing for 15 minutes would be a dot; with `activity_dot: 0` every mark is a pill.

<img align="right" width="372" alt="Hall, bedroom and kids: violet marks for the tumble dryer, short pills for open windows" src="images/activity-own.png">

<!-- picture: activity-own.png -->
```yaml
type: custom:temp-range-card
title: Dryer & windows
activity_dot: 0                  # pills only, no dots
entities:
  - entity: sensor.hall_temperature
    activity_entity: sensor.tumble_dryer
    activity_state: running
    activity_color: '#9085e9'
  - entity: sensor.bedroom_temperature
    activity_entity: binary_sensor.bedroom_window
  - entity: sensor.kids_temperature
    activity_entity: binary_sensor.kids_window
chart:
  min_y_axis: 18
  max_y_axis: 24
  height: 248
```

<br clear="right">

Some radiator thermostats open their valve once a week so that it doesn't seize up, and report half a minute of heating. A dot is a dot, so it looks like up to half an hour. `activity_ignore: 2` leaves out everything shorter than 2 minutes. Below, both radiators did it at 9:30 and only the living room ignores it. The kitchen door was never open for longer than 45 seconds and keeps its dots, because the setting belongs to the row.

<img align="right" width="372" alt="Living room, dining room and kitchen: the dining room's line has a red dot in the morning, the living room's has none" src="images/activity-ignore.png">

<!-- picture: activity-ignore.png -->
```yaml
type: custom:temp-range-card
title: Radiators & door
entities:
  - entity: sensor.living_room_temperature
    activity_entity: climate.living_room_radiator
    activity_ignore: 2           # minutes
  - entity: sensor.dining_temperature
    activity_entity: climate.dining_radiator
  - entity: sensor.kitchen_temperature
    activity_entity: binary_sensor.kitchen_door
chart:
  min_y_axis: 18
  max_y_axis: 24
  height: 248
```

<br clear="right">

### Any moment of the day

Move the mouse along the chart, or drag a finger sideways, and the rows show that moment instead of now: reading, dot, colours and humidity. The bars keep the range of the whole window. Here it is 18:55: the kids' room has just been aired and is at its lowest, and the kitchen still has 62 % humidity from cooking.

<img align="right" width="372" alt="A line at 18:55 on the chart with the time above it; the rows show the readings of that moment, the kids' room at the lower end of its bar" src="images/moment.png">

<!-- picture: moment.png at=0.368 -->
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

There is nothing to set. On a phone:

- Start on the chart and go sideways. After that the finger can leave the chart, or the card, so that it doesn't cover the curves: only its sideways position counts, and the page stays where it is.
- Lift the finger and the rows are back to now. A tap shows its moment for 5 seconds.
- Up and down scrolls the page, as everywhere.

The readings are the ones the chart draws: means of 5 minutes on 24 hours, of a day on 30 days. `–` means that the sensor has no statistics for that moment. It needs Home Assistant 2026.11; older versions show their tooltip.

### Names, icons and colours

Without further settings a row has the sensor's name and a colour from the built-in palette. All three can be set per row. `name_width` is the width of the name column in px, for names that need more than the usual 100; two cards with the same width line up.

<img align="right" width="372" alt="Rows with their own names, icons and colours in a wider name column" src="images/names.png">

<!-- picture: names.png -->
```yaml
type: custom:temp-range-card
title: Upstairs
row_label: both
name_width: 150
entities:
  - entity: sensor.office_temperature
    name: Desk by the window
    icon: mdi:desk
    color: '#1baf7a'
  - entity: sensor.bedroom_temperature
    name: Main bedroom
    color: '#4a3aa7'
  - entity: sensor.kids_temperature
    name: Kids, bunk bed
    color: '#eb6834'
chart:
  min_y_axis: 18
  max_y_axis: 24
```

<br clear="right">

With `row_label: icon` the icon replaces the name, and the bars get the space. The icon is the one of the room (area) in Home Assistant unless the row has its own. The name shows on hover.

<img align="right" width="372" alt="Rows with icons only, the bars start right next to them" src="images/icons.png">

<!-- picture: icons.png -->
```yaml
type: custom:temp-range-card
title: Indoor
row_label: icon
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.dining_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
  - entity: sensor.kids_temperature
chart:
  min_y_axis: 18
  max_y_axis: 24
```

<br clear="right">

### The current reading on the left

`reading_position: start` moves the reading next to the name. The row then reads name, now, min, bar, max.

<img align="right" width="372" alt="Rows with the current reading right after the name, then min, bar and max" src="images/reading-left.png">

<!-- picture: reading-left.png -->
```yaml
type: custom:temp-range-card
title: Indoor
reading_position: start
show_chart: false
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.dining_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
  - entity: sensor.kids_temperature
```

<br clear="right">

### Without the numbers

`show_min_max: false` leaves out the two numbers and gives their room to the bar. On a 380 px card it grows from 128 to 198 px. The bar still covers the range, and the scale below says roughly what it was. Tap a row for the exact history.

<img align="right" width="372" alt="Rows with name, a longer bar and the current reading, without the min and max numbers" src="images/no-numbers.png">

<!-- picture: no-numbers.png -->
```yaml
type: custom:temp-range-card
title: Indoor
show_min_max: false
show_chart: false
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.dining_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
  - entity: sensor.kids_temperature
```

<br clear="right">

### On a phone, inside a section

This is the layout I would start with on a phone. Icons instead of names leave the bars about two thirds more room, `frame: false` drops the card's own box so the section's background does the work, and `reading_position: start` puts the reading next to the icon. Both cards use the same name width, so their bars line up, while each keeps its own scale.

A height of 248 px equals four rows of a section (4 × 56 px plus three gaps of 8 px). The icons come from the areas in Home Assistant.

<img align="right" width="372" alt="Two cards in one section with icons instead of names, readings next to the icons" src="images/section.png">

<!-- picture: section.png -->
```yaml
type: grid
cards:
  - type: heading
    heading: Climate
    icon: mdi:home-thermometer
  - type: custom:temp-range-card
    frame: false
    row_label: icon
    reading_position: start
    entities:
      - entity: sensor.living_room_temperature
        activity_entity: climate.living_room
      - entity: sensor.dining_temperature
        activity_entity: climate.dining
      - entity: sensor.bedroom_temperature
        activity_entity: binary_sensor.bedroom_window
      - entity: sensor.kids_temperature
        activity_entity: binary_sensor.kids_window
    chart:
      min_y_axis: 18
      max_y_axis: 24
      height: 248
  - type: custom:temp-range-card
    frame: false
    row_label: icon
    reading_position: start
    entities:
      - entity: sensor.outside_temperature
        color: '#2a78d6'
      - entity: sensor.cellar_temperature
        color: '#eb6834'
        icon: mdi:stairs-down
        humidity_entity: sensor.cellar_humidity
    show_chart: false
```

<br clear="right">

### Humidity

The second, thinner bar is humidity, with the 40–60 % band shaded. The °C / % switch flips the chart; the rows stay. Every browser remembers its last choice per card, `chart_mode` only decides where it starts.

The humidity sensor is found through the temperature sensor's device. That fails for template sensors, which have no device, and it is unhelpful for floor-heating thermostats, which measure humidity in a place nobody cares about.

<img align="right" width="372" alt="Chart switched to humidity; the hall has no humidity bar" src="images/humidity.png">

<!-- picture: humidity.png -->
```yaml
type: custom:temp-range-card
title: Indoor & cellar
chart_mode: humidity
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.hall_temperature
    humidity: false          # not useful here
  - entity: sensor.cellar_temperature
    humidity_entity: sensor.cellar_humidity
humidity_chart:
  min_y_axis: 30
  max_y_axis: 80
```

<br clear="right">

A card whose first sensor measures humidity becomes a humidity card, with the comfort band behind the main bar:

<img align="right" width="372" alt="Humidity card in a light theme: humidity on the main bars, shaded comfort band" src="images/humidity-card.png">

<!-- picture: humidity-card.png theme=light -->
```yaml
type: custom:temp-range-card
title: Humidity
entities:
  - entity: sensor.kitchen_humidity
  - entity: sensor.bedroom_humidity
  - entity: sensor.kids_humidity
  - entity: sensor.cellar_humidity
```

<br clear="right">

The band and the scale can be moved. Readings below the band turn amber, above it blue:

<img align="right" width="372" alt="Three rooms: the office's humidity in amber, the cellar's in blue, the band between them" src="images/comfort.png">

<!-- picture: comfort.png -->
```yaml
type: custom:temp-range-card
title: Comfort band
show_chart: false
humidity_scale_min: 20
humidity_scale_max: 80
humidity_comfort: [45, 55]
entities:
  - entity: sensor.office_temperature
  - entity: sensor.living_room_temperature
  - entity: sensor.cellar_temperature
    humidity_entity: sensor.cellar_humidity
```

<br clear="right">

### Less card

Both halves are optional. `humidity: false` removes the second bar and the switch, `show_chart: false` the chart.

<img align="right" width="372" alt="Rows only: icon, name, min, bar, max and reading" src="images/rows-only.png">

<!-- picture: rows-only.png -->
```yaml
type: custom:temp-range-card
title: Indoor
row_label: both
humidity: false
show_chart: false
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.dining_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.office_temperature
  - entity: sensor.bedroom_temperature
```

<br clear="right">

The scale under the bars can go too, and `decimals: 0` rounds the numbers. The bars keep the exact values.

<img align="right" width="372" alt="Rows with whole degrees and no scale under the bars" src="images/no-scale.png">

<!-- picture: no-scale.png -->
```yaml
type: custom:temp-range-card
title: Indoor
humidity: false
show_chart: false
show_scale: false
decimals: 0
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.office_temperature
  - entity: sensor.bedroom_temperature
```

<br clear="right">

`frame: false` removes border, background and padding, for sections that already have a background:

<img align="right" width="372" alt="A section with two cards: one with border and background, one directly on the section" src="images/frame.png">

<!-- picture: frame.png -->
```yaml
type: grid
cards:
  - type: custom:temp-range-card
    title: With a frame
    humidity: false
    show_chart: false
    entities:
      - entity: sensor.living_room_temperature
      - entity: sensor.kitchen_temperature
  - type: custom:temp-range-card
    title: Without
    frame: false
    humidity: false
    show_chart: false
    entities:
      - entity: sensor.living_room_temperature
      - entity: sensor.kitchen_temperature
```

<br clear="right">

### Rows by themselves

`include` works like the target of an action: areas, floors, labels, devices. A new sensor in the room shows up without editing the card. In a real house it also finds the temperature sensor of the radiator valve, the fridge and the 3D printer, hence `exclude`. For rows by their reading, e.g. every battery under 20 %, let [auto-entities](https://github.com/thomasloven/lovelace-auto-entities) fill the card's `entities`.

<img align="right" width="372" alt="Card filled from a floor: office, bedroom and kids" src="images/include.png">

<!-- picture: include.png -->
```yaml
type: custom:temp-range-card
title: Upstairs
include:
  floor_id: upstairs
  exclude:
    entity_id: sensor.bedroom_valve_temperature
chart:
  min_y_axis: 18
  max_y_axis: 24
```

<br clear="right">

### Batteries

Battery cards look back 30 days and colour low levels. The bars tell you more than the reading alone: the thermometer went from almost empty to full because someone changed its battery, and the picture frame needs charging every nine days.

<img align="right" width="372" alt="Battery card over 30 days, low levels in amber and red" src="images/batteries.png">

<!-- picture: batteries.png -->
```yaml
type: custom:temp-range-card
title: Batteries
icon: mdi:battery
entities:
  - entity: sensor.front_door_battery
  - entity: sensor.hall_motion_battery
  - entity: sensor.bedroom_window_battery
  - entity: sensor.smoke_alarm_battery
  - entity: sensor.picture_frame_battery
  - entity: sensor.kids_thermometer_battery
```

<br clear="right">

With `include` alone there is no first sensor to take the type from, so it has to be set. This one collects everything labelled `battery` and puts the emptiest on top:

<img align="right" width="372" alt="Battery card filled from a label, lowest level first" src="images/battery-label.png">

<!-- picture: battery-label.png -->
```yaml
type: custom:temp-range-card
title: Batteries
sensor_type: battery
sort: lowest
include:
  label_id: battery
```

<br clear="right">

`hours` goes up to a year. Battery levels are noisy, so past 10 days the chart draws daily means and past 90 days weekly ones; the bars keep the real extremes.

<img align="right" width="372" alt="Three picture frames over 180 days, smooth weekly means" src="images/half-a-year.png">

<!-- picture: half-a-year.png -->
```yaml
type: custom:temp-range-card
title: Picture frames
icon: mdi:battery
hours: 4320            # 180 days
entities:
  - entity: sensor.hallway_frame_battery
  - entity: sensor.kitchen_frame_battery
  - entity: sensor.studio_frame_battery
```

<br clear="right">

`period: hour` brings the noise back:

<img align="right" width="372" alt="The same picture frames with every spike in the chart" src="images/half-a-year-raw.png">

<!-- picture: half-a-year-raw.png -->
```yaml
type: custom:temp-range-card
title: Picture frames, unsmoothed
icon: mdi:battery
hours: 4320
entities:
  - entity: sensor.hallway_frame_battery
  - entity: sensor.kitchen_frame_battery
  - entity: sensor.studio_frame_battery
chart:
  period: hour
```

<br clear="right">

### Particles, watts and the rest

PM2.5 has its own colours, like CO2. For a type the card has no opinion about, such as power, the bars take the row's colour.

<img align="right" width="372" alt="PM2.5 card: cooking shows up in amber and red" src="images/pm25.png">

<!-- picture: pm25.png -->
```yaml
type: custom:temp-range-card
title: PM2.5
row_label: both
entities:
  - entity: sensor.kitchen_pm25
  - entity: sensor.living_room_pm25
  - entity: sensor.bedroom_pm25
  - entity: sensor.outside_pm25
    icon: mdi:tree
```

<br clear="right">

<img align="right" width="372" alt="Power card in watts, bars in the row colours" src="images/power.png">

<!-- picture: power.png -->
```yaml
type: custom:temp-range-card
title: Power
icon: mdi:flash
row_label: both
decimals: 0
entities:
  - entity: sensor.fridge_power
    icon: mdi:fridge
  - entity: sensor.desk_power
    icon: mdi:desk
  - entity: sensor.television_power
    icon: mdi:television
```

<br clear="right">

### Fixed scale

By default the scale runs from the lowest to the highest value on the card. Outside, a fixed one is easier to compare from day to day.

<img align="right" width="372" alt="Outside and cellar on a fixed scale from -10 to 30 °C" src="images/fixed-scale.png">

<!-- picture: fixed-scale.png -->
```yaml
type: custom:temp-range-card
title: Outside & cellar
icon: mdi:tree-outline
humidity: false
scale_min: -10
scale_max: 30
entities:
  - entity: sensor.outside_temperature
  - entity: sensor.cellar_temperature
chart:
  min_y_axis: -10
  max_y_axis: 30
```

<br clear="right">

### The average

`show_mean: true` marks the average over `hours` on every bar, `Ø` and the number. It says most where a sensor has peaks: the kids' room went up to 2,440 ppm, but averaged 1,211. Home Assistant works it out from its statistics, weighted by time. On a card with humidity it belongs to what the chart shows and moves with the °C / % switch. Without the chart it is the temperature's. With `min_entity` and `max_entity` it is still the sensor's own average over `hours`. Give them the same time window, or the average can end up outside of the bar.

<img align="right" width="372" alt="CO2 card with a small triangle and the average above each bar" src="images/average.png">

<!-- picture: average.png -->
```yaml
type: custom:temp-range-card
title: CO2
icon: mdi:molecule-co2
show_mean: true
show_chart: false
entities:
  - entity: sensor.bedroom_co2
  - entity: sensor.kids_co2
  - entity: sensor.living_room_co2
  - entity: sensor.office_co2
```

<br clear="right">

### High values on the left

`scale_reverse: true` turns the bars around: high values left, low ones right, for any kind of sensor. A battery then drains from left to right, the way time runs in the chart. The two numbers change sides with the bars, so the highest value is the left one.

<img align="right" width="372" alt="Battery card with 100 % on the left and 0 on the right, lowest level first" src="images/reversed.png">

<!-- picture: reversed.png -->
```yaml
type: custom:temp-range-card
title: Batteries
icon: mdi:battery
show_chart: false
sort: lowest
scale_reverse: true
entities:
  - entity: sensor.front_door_battery
  - entity: sensor.hall_motion_battery
  - entity: sensor.bedroom_window_battery
  - entity: sensor.picture_frame_battery
  - entity: sensor.kids_thermometer_battery
```

<br clear="right">

### Chart height and axis

`height` is in px. `min_y_axis` and `max_y_axis` are hard limits, a curve that goes beyond them is cut off. With `fit_y_data: true` the axis grows instead. Here it should run from 20 to 21 °C, but someone was baking.

<img align="right" width="372" alt="Low chart whose axis grew beyond 20 to 21 °C to fit the curves" src="images/chart-axis.png">

<!-- picture: chart-axis.png -->
```yaml
type: custom:temp-range-card
title: Indoor
humidity: false
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.office_temperature
chart:
  height: 160
  min_y_axis: 20
  max_y_axis: 21
  fit_y_data: true
```

<br clear="right">

### Fahrenheit and your own colours

The default colours are converted for °F sensors. If 72 °F is cold where you live, set your own: `[value, colour]` pairs in the card's unit, blended in between.

<img align="right" width="372" alt="Card in °F with bars from violet over green to red" src="images/fahrenheit.png">

<!-- picture: fahrenheit.png unit=F -->
```yaml
type: custom:temp-range-card
title: Indoor
humidity: false
show_chart: false
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.office_temperature
stops:
  - [66, '#7a5cd6']
  - [69, '#1baf7a']
  - [72, '#eda100']
  - [75, '#c62f2f']
```

<br clear="right">

### Another ring around the dot

The dot for the current reading has a black ring. `dot_ring_color` changes it for one card; for all cards at once there is a [theme variable](#theme).

<img align="right" width="372" alt="Card with a blue ring around the white dots" src="images/ring.png">

<!-- picture: ring.png -->
```yaml
type: custom:temp-range-card
title: Indoor
humidity: false
show_chart: false
dot_ring_color: blue
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
```

<br clear="right">

### Since midnight instead of the last 24 hours

The window rolls. For a calendar day, point the row at your own min and max sensors, e.g. trigger-based template sensors that reset at 00:00. The picture shows the same sensor both ways:

<img align="right" width="372" alt="Two rows of the same sensor: the range since midnight is shorter than that of the last 24 hours" src="images/since-midnight.png">

<!-- picture: since-midnight.png -->
```yaml
type: custom:temp-range-card
title: Living room
humidity: false
show_chart: false
name_width: 110
entities:
  - entity: sensor.living_room_temperature
    name: Last 24 hours
  - entity: sensor.living_room_temperature
    name: Since midnight
    min_entity: sensor.living_room_min_today
    max_entity: sensor.living_room_max_today
```

<br clear="right">

### On a tablet

Same options, more pixels. The bars take all of them. On a landscape display the chart can also go [next to the rows](STYLES.md#side-by-side), with a few lines of card-mod.

<img alt="Wide card with long bars, icons and names" src="images/wide.png" width="820">

<!-- picture: wide.png width=820 -->
```yaml
type: custom:temp-range-card
title: Indoor
icon: mdi:home-thermometer
row_label: both
entities:
  - entity: sensor.living_room_temperature
    activity_entity: climate.living_room
  - entity: sensor.dining_temperature
    activity_entity: climate.dining
  - entity: sensor.kitchen_temperature
    activity_entity: climate.kitchen
  - entity: sensor.office_temperature
  - entity: sensor.bedroom_temperature
    activity_entity: binary_sensor.bedroom_window
chart:
  min_y_axis: 18
  max_y_axis: 24
  height: 248
```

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

Some thermostats have no `hvac_action`. They only report that they are switched on, so the strip says `On` in the neutral colour. Up to v0.8.0-beta.3 it said `Heating`, and one floor heating got credit for 60 minutes when it had drawn power for 34. If the heater has a power sensor, a threshold helper on it is the better `activity_entity`; with `activity_color: '#c62f2f'` it is as red as the others. If your thermostat really heats whenever it is on, `activity_state: heat` takes its word for it.

Others report too much. With Evohome (`ramses_cc`), `hvac_action` is `heating` as soon as a zone's heat demand is above 0 %, and radiator valves that modulate sit at 15 to 40 % most of the day, so the line is one long red pill. A template `binary_sensor` that compares the demand with its own 24 h median (Statistics helper) shows when a zone calls for more heat than usual, and works as `activity_entity` like the power helper above. It misses steady heating on a cold day, because the median rises with it. A fixed limit does not have that problem, but each zone has its own resting level.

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

Whole themes are in [STYLES.md](STYLES.md#themes). Bar colours come from `stops`. The [comfort band card](#humidity) again, with all four changed:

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

## Design decisions

**Statistics instead of helpers.** The first version was a button-card template with two Statistics helpers per room. It worked, but it was no fun to set up. The card asks Home Assistant's recorder for minimum and maximum instead (`recorder/statistic_during_period`), which had the numbers all along.

**One scale for all rows.** A bar that is scaled to its own room always looks the same. On a shared scale the thermometer that catches the late-afternoon sun turns into a long red bar.

**Grey means fine.** Between 19 and 21 °C the bars are grey, a full battery is grey, so is 800 ppm of CO2. If everything is coloured, colour says nothing.

**Home Assistant's chart, not our own.** The chart is the stock `statistics-graph`. We get its zoom, its updates and its theme for free and pay with having to live in someone else's chart. For the activity strip that was the hard part: Home Assistant replaces all series whenever new data arrives, ours included. In v0.8.0-beta.1 we put them back once the chart had finished its 500 ms animation. New readings restart that animation, so the lines flickered, and with enough sensors they stayed away. Home Assistant also discards charts that are out of view, which the first two betas noticed by replacing the whole card with an error message.

**A strip below the curves.** We first built variants that show heating in the curves themselves: a thicker line, a glow, a filled area, a red background. The background survived, for one room at a time and only after a tap. A separate lane with its own scale was the other candidate, and I didn't want a second scale to read. The strip shares the chart's time axis and needs no scale of its own.

**The rows are the tooltip.** Home Assistant's tooltip puts a box with every sensor over the curves you are looking at, and this card already has a row for each of them. Since v1.0 the box is off and the rows show the moment. Two things did not survive the prototype: dots where the curves meet the line (with seven rooms they covered each other exactly where the curves are close) and a faint dot that stayed at the current reading (lifting the finger shows the same). It has one weakness: on a phone, a high chart with many rows does not fit on the screen, so some rows change out of sight. A lower `chart.height` helps.

**Dots for short times.** Drawn to scale, eight minutes are 2 to 4 px on a 24-hour chart. Below 30 minutes every mark is therefore the same dot, and the exact time is in the total. We also tried writing the durations on the marks; on 24 hours they don't fit.

**History once.** Home Assistant returns every attribute change of a `climate` entity, and some thermostats rewrite their temperature every few seconds: one of them produced 11,000 states a day. Up to v0.8.0-beta.3 the card fetched all of that every five minutes, 2.4 MB of JSON for two such thermostats. Now it loads the window once and then only what is new, about 14 kB for the same two.

**What stays out.** Tabs or collapsible groups inside the card: I don't want display logic here that Home Assistant already has, so make one card per group. Mixed units in one card: a shared scale needs a shared unit.

## Troubleshooting

- **Min and max show `–`.** The sensor has no statistics. If its `state_class` is missing, the card says so under the rows: give it `state_class: measurement`, or set `min_entity`/`max_entity`. New sensors need a few minutes for their first 5-minute statistics. When the recorder takes longer than 10 seconds to answer, the row starts with `–` and fills in as soon as the answer is there.
- **"Custom element doesn't exist: temp-range-card".** The browser still has the old resource list: reload, or reset the frontend cache in the Companion app.
- **Values differ by 0.1 from a Statistics helper.** The card reads 5-minute statistics and rounds to `decimals`; helpers round when they store.
- **The temperature is only an attribute of a thermostat** (`current_temperature` of a `climate` entity). Home Assistant keeps no statistics for attributes. Make a template sensor of it, with device class temperature and `state_class: measurement`; min and max start from then on.
- **No humidity bar.** The humidity sensor is not on the temperature sensor's device: set `humidity_entity`. It also needs `state_class: measurement`.
- **The chart has no tooltip.** The rows show the values instead, see [any moment of the day](#any-moment-of-the-day). If they stay at now, the recorder did not answer; the card asks again after 5 minutes at the latest.
- **No activity strip.** It needs Home Assistant 2026.11 and the chart. A single missing line: Home Assistant has no history for that entity (wrong id, excluded from the recorder, or unavailable the whole time). A line without marks: the entity was never active in the window, or it has its own states, like `running`, and needs `activity_state`.
- **A humidity bar where none belongs** (floor-heating thermostats like to report humidity): `humidity: false` on that row.
- **A row shows a thermometer instead of the room icon.** The sensor (or its device) has no area, or the area has no icon: set `icon` on the row.
- **The chart always starts on °C / %.** The last switch is remembered per browser and card; a private window or cleared site data starts on `chart_mode` again.
- **Config error about `stops`.** Each entry needs a number and a hex colour: `[[14, '#1c5cab'], [26, '#c62f2f']]`. Colour names like `red` don't work there.
- **`include` brings a sensor you don't want** (a thermostat's or valve's own sensor): add it under `include: exclude:`, or hide the entity in Home Assistant.
- **`include` misses a sensor.** It needs the card's sensor type and `state_class: measurement`, and is left out when hidden or diagnostic. Or list it under `entities`.
- **"not a temperature sensor" under the rows.** The card mixes sensor types (e.g. temperature and humidity); use one card per type. The same goes for "not in °C" and units: such a row has no bar, because it is not on the card's scale.
- **A humidity sensor shows `°`.** It has no device class: set `sensor_type: humidity`.
- **A chart jitters** (e.g. a battery that reports noisy levels): `chart: { period: day }`, `week` or `month` draws daily, weekly or monthly means (long windows do this by themselves). The bars keep the real min and max.
- **Every peak on a long chart:** `chart: { period: hour }` turns the smoothing off (editor: Chart → One point per). Past 10 days, hourly statistics are the finest Home Assistant keeps; within 10 days the chart already shows 5-minute points.
- **The visual editor says the config is not supported.** The sensors are listed as bare ids (`- sensor.x`); write them as `- entity: sensor.x`. Or the card has `chart: false` (still fine in YAML); the editor needs `show_chart: false`.

## How it works

- Min and max: the websocket command `recorder/statistic_during_period` with a rolling window of `hours`, refreshed every 5 minutes. The live state and the readings of the last hour widen it, because the recorder writes its statistics with a delay. Humidity the same way.
- Activity strip: the websocket command `history/history_during_period` for the `activity_entity` ids, the whole window once, then every 5 minutes what is new, extended by live changes. Drawn into the `statistics-graph` chart as two extra series; if the chart does not take them, the strip is left out and the chart stays.
- Rows that follow the pointer: `recorder/statistics_during_period` for all sensors of the card, asked for when you first point at the chart, and again at most once per refresh of min and max. The line is the chart's own. The time follows your profile: language, 12 or 24 hours, time zone.
- Humidity sensor lookup: sensors with `device_class: humidity` on the temperature sensor's device; the one whose id matches with `temperature` → `humidity` wins, then the first that is neither hidden nor diagnostic.
- Row icons: the row's `icon`, else the icon of the sensor's area (or its device's area), else the sensor's icon, else one for the card's type (thermometer, drop, battery, CO2, dots; others a gauge).
- `include`: the sensor's own area, else its device's; labels count on the sensor, its device and its area; floors through their areas. Read from Home Assistant's registries, again whenever they change.
- `sensor_type`: when unset, the first sensor's `device_class` decides; without one, temperature.
- The °C / % choice is stored in the browser's local storage per card (title + sensors); `chart_mode` only sets the start.
- A new card from the card picker gets one temperature sensor per area (up to 8, named after the area), else the first three. When you add a card by entity and pick a temperature sensor, Home Assistant suggests this one, if your version has such suggestions.
- Rows redraw only when their own sensors change; until the first min/max arrive they stay hidden, so the scale doesn't jump.
- The chart is Home Assistant's `statistics-graph`, created through the card helpers; `chart.height` switches it to fixed-height mode, and activity lines are added to that height. The % chart is a second one, built on the first switch and kept.

## Project

- What changed in each version: [CHANGELOG.md](CHANGELOG.md). Bugs and ideas: [open an issue](https://github.com/mawmawmawm/temp-range-card/issues/new/choose). Pull requests: [CONTRIBUTING.md](CONTRIBUTING.md).
- The card is one file of about 1,350 lines, German texts included. No build step, no dependencies, not minified: what gets installed is what you can read here.
- It talks to Home Assistant through the frontend's own connection and to nobody else. No outside requests, no `eval`, no service calls. Details in [SECURITY.md](SECURITY.md).
- Written with AI assistance (Claude); the commits say so. I decide what goes in, every change runs the tests, and releases run in a real Home Assistant before they go final.
- `tests/run.sh` runs the card in jsdom ([tests/README.md](tests/README.md)), `tests/ha/` in an empty Home Assistant with its real chart and editor ([tests/ha/README.md](tests/ha/README.md)). `demo/index.html` renders it with demo data and a stand-in chart; `demo/readme.js` takes the pictures on this page from the YAML on this page.

## License

MIT
