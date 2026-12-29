# Temperature Range Card: examples

YAML for Home Assistant dashboards, with a picture for every option. A script takes the pictures from the code next to them, with demo data; if the two disagree, that is a bug. What the options do in detail: [README](README.md#options). Other looks: [STYLES.md](STYLES.md).

- **[Chart and activity](#chart-and-activity):** [Heating and open windows](#heating-and-open-windows) · [CO2 and open windows](#co2-and-open-windows) · [Dryer, washing machine and other states](#dryer-washing-machine-and-other-states) · [Ignore short heating times](#ignore-short-heating-times) · [Thermostats without hvac_action, and Evohome](#thermostats-without-hvac_action-and-evohome) · [Any moment of the day](#any-moment-of-the-day) · [Daily min and max since midnight](#daily-min-and-max-since-midnight) · [Chart height and axis](#chart-height-and-axis)
- **[Rows](#rows):** [Names, icons and colours](#names-icons-and-colours) · [More space between the rows](#more-space-between-the-rows) · [Current reading on the left](#current-reading-on-the-left) · [Hide the min and max numbers](#hide-the-min-and-max-numbers) · [Average per row](#average-per-row) · [High values on the left](#high-values-on-the-left) · [Sensors by area, floor or label](#sensors-by-area-floor-or-label)
- **[Layout](#layout):** [On a phone, inside a section](#on-a-phone-inside-a-section) · [On a tablet](#on-a-tablet) · [Without chart, humidity, scale or frame](#without-chart-humidity-scale-or-frame)
- **[Sensors](#sensors):** [Humidity](#humidity) · [Batteries](#batteries) · [PM2.5, power and other sensors](#pm25-power-and-other-sensors)
- **[Scale and colours](#scale-and-colours):** [Fixed scale](#fixed-scale) · [Fahrenheit and your own colours](#fahrenheit-and-your-own-colours) · [Ring around the dot](#ring-around-the-dot)

## Chart and activity

### Heating and open windows

`activity_entity` gives a row a line under the chart, with a mark for every time the entity was active: red for heating, blue for cooling, the theme's text colour for the rest. Tap a line or the row's name and its times appear behind the curve, with the total above. Here the kitchen is picked: the radiator ran once in the morning, and the air conditioning cleaned up after baking and cooking.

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

### CO2 and open windows

The strip works for any sensor type. For CO2, a window contact explains most of the curve:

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

An entity that is not simply on or off needs `activity_state`: the dryer below reports `running` among other things. `activity_color` tells it apart from windows and doors. With `activity_dot: 0` every mark is a pill, also the 15 minutes of airing.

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

Some radiator thermostats open their valve once a week so that it doesn't seize up, and report half a minute of heating. As a dot that looks like up to half an hour. `activity_ignore: 2` leaves out everything shorter than 2 minutes. Below, both radiators did it at 9:30 and only the living room ignores it. The setting belongs to the row, so the kitchen door keeps its dots of 45 seconds and less.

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

Some thermostats have no `hvac_action`. They only report that they are switched on, so the strip says `On` in the neutral colour. That can be far off: one floor heating was on for 60 minutes and drew power for 34. If the heater has a power sensor, a threshold helper on it is the better `activity_entity`; with `activity_color: '#c62f2f'` it is as red as the others. If your thermostat really heats whenever it is on, `activity_state: heat` takes its word for it.

With Evohome (`ramses_cc`), `hvac_action` is `heating` as soon as a zone's heat demand is above 0 %. Radiator valves that modulate sit at 15 to 40 % most of the day, so the line is one long red pill. A template `binary_sensor` that compares the demand with its own 24 h median (Statistics helper) shows when a zone calls for more heat than usual. It misses steady heating on a cold day, because the median rises with it. A fixed limit does not have that problem, but each zone has its own resting level.

### Any moment of the day

Hover over the chart, or drag a finger along it, and the rows show that moment. Here it is 18:55: the kids' room has just been aired and is at its lowest, and the kitchen still has 62 % humidity from cooking. More: [README](README.md#any-moment-of-the-day).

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

### Daily min and max since midnight

The card shows the last 24 hours. For today's min and max, point the row at your own sensors, e.g. trigger-based template sensors that reset at 00:00. The picture shows the same sensor both ways:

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

## Rows

### Names, icons and colours

All three can be set per row. `name_width` is the width of the name column in px, for names that need more than the usual 100; two cards with the same width line up.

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

### More space between the rows

The rows stand close together, so that many sensors fit on a small card. `row_gap` gives them more room, in px; the default is 8.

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

### Hide the min and max numbers

`show_min_max: false` leaves out the two numbers and gives their room to the bar. On a 380 px card it grows from 128 to 198 px. Tap a row for its exact history.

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

`show_mean: true` marks the average over `hours` on every bar. It says most where a sensor has peaks: the kids' room went up to 2,440 ppm, but averaged 1,211. Home Assistant works it out from its statistics, weighted by time. On a card with humidity it belongs to what the chart shows and moves with the °C / % switch. Without the chart it is the temperature's. With your own `min_entity` and `max_entity` it is still the average over `hours`: use the same time window for them, or it can end up outside of the bar.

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

`scale_reverse: true` turns the bars around, for any kind of sensor. A battery then drains from left to right, the way time runs in the chart. Min and max change sides, too.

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

`include` takes areas, floors, labels and devices, like the target of an action. A new sensor in the room shows up without editing the card. In a real house it also finds the temperature sensor of the radiator valve, the fridge and the 3D printer, hence `exclude`. For rows by their reading, e.g. every battery under 20 %, let [auto-entities](https://github.com/thomasloven/lovelace-auto-entities) fill the card's `entities`.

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

This is the layout I would start with on a phone. Icons instead of names leave the bars about two thirds more room, `frame: false` drops the card's own box, and `reading_position: start` puts the reading next to the icon. The bars of both cards line up, while each keeps its own scale.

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

### On a tablet

The bars take all the extra width. On a landscape display the chart can also go [next to the rows](STYLES.md#side-by-side), with a few lines of card-mod.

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

`humidity: false` removes the second bar and the switch, `show_chart: false` the chart.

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

## Sensors

### Humidity

The second, thinner bar is humidity, with the 40–60 % band shaded. The °C / % switch changes the chart; `chart_mode` decides where it starts.

The humidity sensor is found through the temperature sensor's device. Template sensors have no device: set `humidity_entity`. Floor-heating thermostats measure humidity in a place nobody cares about: `humidity: false`.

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

### Batteries

Battery cards look back 30 days and colour low levels. Here the thermometer went from almost empty to full because someone changed its battery, and the picture frame needs charging every nine days.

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

### PM2.5, power and other sensors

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

## Scale and colours

### Fixed scale

By default the scale runs from the lowest to the highest value on the card. A fixed one is easier to compare from day to day.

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

### Ring around the dot

The dot for the current reading has a black ring. `dot_ring_color` changes it for one card; for all cards at once there is a [theme variable](README.md#theme).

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
