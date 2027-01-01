# Temperature Range Card: examples

Every option with YAML and picture (demo data). Tables of all options: [README](README.md#options). Other looks: [STYLES.md](STYLES.md).

- **[Chart and activity](#chart-and-activity):** [Heating and open windows](#heating-and-open-windows) · [One thermostat for the whole house](#one-thermostat-for-the-whole-house) · [Striped shading](#striped-shading) · [CO2 and open windows](#co2-and-open-windows) · [Dryer, washing machine and other states](#dryer-washing-machine-and-other-states) · [Ignore short heating times](#ignore-short-heating-times) · [Thermostats without hvac_action, and Evohome](#thermostats-without-hvac_action-and-evohome) · [Daily min and max since midnight](#daily-min-and-max-since-midnight) · [Chart height and axis](#chart-height-and-axis)
- **[Rows](#rows):** [Names, icons and colours](#names-icons-and-colours) · [Bolder or finer bars](#bolder-or-finer-bars) · [More space between the rows](#more-space-between-the-rows) · [Current reading on the left](#current-reading-on-the-left) · [Hide the min and max numbers](#hide-the-min-and-max-numbers) · [Average per row](#average-per-row) · [Hide a row for a while](#hide-a-row-for-a-while) · [High values on the left](#high-values-on-the-left) · [Sensors by area, floor or label](#sensors-by-area-floor-or-label)
- **[Layout](#layout):** [On a phone, inside a section](#on-a-phone-inside-a-section) · [On a tablet](#on-a-tablet) · [Without chart, humidity, scale or frame](#without-chart-humidity-scale-or-frame)
- **[Sensors](#sensors):** [Humidity](#humidity) · [Batteries](#batteries) · [PM2.5, power and other sensors](#pm25-power-and-other-sensors)
- **[Scale and colours](#scale-and-colours):** [Fixed scale](#fixed-scale) · [Fahrenheit and your own colours](#fahrenheit-and-your-own-colours) · [Ring around the dot](#ring-around-the-dot) · [Theme colours](#theme-colours)

## Chart and activity

### Heating and open windows

`activity_entity` gives a row its line under the chart. Here the kitchen is tapped.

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

### One thermostat for the whole house

`background_climate` shades the chart while the thermostat heats (red) or cools (blue), `background_open` while a door or window is open (grey). Both are always visible and take one entity each.

<img align="right" width="372" alt="Entrance, study and guest room: red areas behind the curves while the house is heated, grey ones while the front door is open" src="images/background.png">

<!-- picture: background.png -->
```yaml
type: custom:temp-range-card
title: Ground floor
background_climate: climate.house
background_open: binary_sensor.front_door
entities:
  - entity: sensor.entrance_temperature
  - entity: sensor.study_temperature
  - entity: sensor.guest_room_temperature
chart:
  min_y_axis: 17
  max_y_axis: 23
  height: 248
```

- A boiler without a thermostat entity: its switch or binary sensor as `background_climate`, on counts as heating.
- [Stripes](#striped-shading) instead of solid areas: `activity_shading`.
- Several windows: a binary sensor group (Settings → Devices & services → Helpers) as `background_open`, open while one of them is.
- A thermostat [without `hvac_action`](#thermostats-without-hvac_action-and-evohome) shades in the neutral colour while it is switched on.
- Short times are drawn at least 3 px wide, about 15 minutes on a phone at 24 h.
- With the same entity as a row's `activity_entity`, that row's `activity_state`, `activity_color` and `activity_ignore` count here as well; with several such rows, what they have in common.

<br clear="right">

### Striped shading

`activity_shading` draws the times behind the curves as diagonal stripes, also those of a row you tap. While the door is open and the heating on, both colours alternate.

<!-- picture: striped.png -->
<!-- picture: striped-wide.png activity_shading=striped_wide -->
<!-- picture: striped-fine.png activity_shading=striped_fine -->
```yaml
type: custom:temp-range-card
background_climate: climate.house
background_open: binary_sensor.front_door
activity_shading: striped
entities:
  - entity: sensor.entrance_temperature
chart:
  min_y_axis: 18
  max_y_axis: 22
  height: 248
```

| `striped` | `striped_wide` | `striped_fine` |
|---|---|---|
| <img alt="Red stripes while the house is heated, grey ones while the front door is open" src="images/striped.png"> | <img alt="The same with wide stripes" src="images/striped-wide.png"> | <img alt="The same with fine stripes" src="images/striped-fine.png"> |

- `striped_wide` is for wide cards and wall tablets; on a phone, short times break up into dashes.
- `solid` is the default.

### CO2 and open windows

The strip works for any sensor type.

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

### Dryer, washing machine and other states

`activity_state` for entities that are not simply on or off, `activity_color` for a colour of its own. `activity_dot: 0`: pills only.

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

### Ignore short heating times

`activity_ignore: 2` leaves out times under 2 minutes, such as a radiator thermostat's weekly valve exercise. Here both radiators did it at 9:30, and only the living room ignores it.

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

### Thermostats without hvac_action, and Evohome

Without `hvac_action` the strip shows when the thermostat is switched on (`On`, neutral colour). If it heats whenever it is on, set `activity_state: heat`; that counts for `background_climate`, too. If the heater has a power sensor, use a threshold helper on it as `activity_entity`, with `activity_color: '#c62f2f'`.

Evohome (`ramses_cc`) reports `heating` at any heat demand above 0 %. Use a template `binary_sensor` that is on above a demand you choose.

### Daily min and max since midnight

`min_entity` and `max_entity` take the numbers from your own sensors, e.g. trigger-based template sensors that reset at 00:00. The same sensor both ways:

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

### Chart height and axis

`height` is in px. `fit_y_data: true` lets the axis grow beyond `min_y_axis` and `max_y_axis` instead of cutting the curves off.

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

## Rows

### Names, icons and colours

All three can be set per row. `name_width` is in px.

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

`row_label: icon` shows the area's icon, or the row's own.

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

### Bolder or finer bars

`bar_height` is in px, from 4 to 16; the default is 8. Dots and humidity bars follow.

<img align="right" width="372" alt="Rows with bold bars, 14 px high, and larger dots" src="images/bar-height.png">

<!-- picture: bar-height.png -->
```yaml
type: custom:temp-range-card
title: Indoor
bar_height: 14
show_chart: false
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
```

<br clear="right">

### More space between the rows

`row_gap` is in px; the default is 8.

<img align="right" width="372" alt="Rows with 20 px between them" src="images/row-gap.png">

<!-- picture: row-gap.png -->
```yaml
type: custom:temp-range-card
title: Indoor
row_gap: 20
humidity: false
show_chart: false
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
```

<br clear="right">

### Current reading on the left

`reading_position: start`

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

### Hide the min and max numbers

`show_min_max: false` makes room for longer bars.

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

### Average per row

`show_mean: true` marks the average over `hours`. With humidity it follows the °C / % switch. Your own `min_entity` and `max_entity` should cover the same time.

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

### Hide a row for a while

Hold a row or right-click it; a tap brings it back. `hidden_opacity` sets how much of it is left in percent, 15 without it. `hold_to_hide: false` turns hiding off.

<img align="right" width="372" alt="The outside row is hidden and faded to 40 percent, the scale fits the rooms" src="images/hidden-opacity.png">

<!-- picture: hidden-opacity.png hide=3 -->
```yaml
type: custom:temp-range-card
title: Indoor and outside
humidity: false
show_chart: false
hold_to_hide: true       # the default; false: off
hidden_opacity: 40
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
  - entity: sensor.outside_temperature
```

<br clear="right">

### High values on the left

`scale_reverse: true`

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

### Sensors by area, floor or label

`include` takes areas, floors, labels and devices, `exclude` leaves sensors out again. For rows by their reading, e.g. every battery under 20 %, fill `entities` with [auto-entities](https://github.com/thomasloven/lovelace-auto-entities).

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

## Layout

### On a phone, inside a section

Two cards whose bars line up, without a box of their own. A height of 248 px equals four rows of a section.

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

### On a tablet

The bars take the extra width. Chart next to the rows: [Side by side](STYLES.md#side-by-side).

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

### Without chart, humidity, scale or frame

`humidity: false` and `show_chart: false`:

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

`show_scale: false`, and `decimals: 0` for whole degrees:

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

`frame: false`, for sections that already have a background:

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

## Sensors

### Humidity

The second bar is humidity, with the 40–60 % band shaded. The °C / % switch changes the chart.

It comes from the temperature sensor's device. Template sensors have none: set `humidity_entity`.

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

A card of humidity sensors:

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

Your own band and scale. Below the band the reading turns amber, above it blue:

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

### Batteries

Battery cards show 30 days.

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

With `include` alone, set `sensor_type`. `sort: lowest` puts the emptiest on top:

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

`hours` goes up to a year. Past 10 days the chart draws daily means, past 90 days weekly ones.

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

`period: hour` shows every peak:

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

### PM2.5, power and other sensors

PM2.5 and CO2 have their own colours; for other types the bars take the row's colour.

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

## Scale and colours

### Fixed scale

`scale_min` and `scale_max`; without them the scale follows the data. A reading off the scale is half a dot with a tip that points to it.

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

### Fahrenheit and your own colours

`stops` are `[value, colour]` pairs in the card's unit, blended in between. The default ones are converted for °F.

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

### Ring around the dot

`dot_ring_color`; for all cards there is a [theme variable](README.md#theme).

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

### Theme colours

Four [variables](README.md#theme) in a theme, for all cards. Here on the comfort band card from [Humidity](#humidity).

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
