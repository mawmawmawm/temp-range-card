# How the Temperature Range Card works

You don't need any of this to use the card.

## Requests to Home Assistant

- **Min, max, average:** `recorder/statistic_during_period` over the last `hours`, every 5 minutes. In between, the live state and the readings of the last hour widen the range, because the recorder writes statistics with a delay.
- **Any moment of the day:** `recorder/statistics_during_period` for all sensors of the card, when you first point at the chart, then at most every 5 minutes, sooner after a failed request. A reading is the average of the period of the chart on screen (5 minutes, a day or a week, or the `period` you set). The statistics come a few minutes late: for the last 15 minutes without them (75 on charts by hour, day or week) the row shows the current reading, before that `–`.
- **Activity strip:** `history/history_during_period` for the `activity_entity` ids, the whole window once, then only what is new.

## What the card looks up

- **Type:** `sensor_type`, else the first sensor's `device_class`, else temperature.
- **Humidity sensor:** one with `device_class: humidity` on the temperature sensor's device. First choice is the same id with `humidity` instead of `temperature`, then the first that is neither hidden nor diagnostic.
- **Icon:** the row's `icon`, else the area's, else the sensor's, else one for the card's type.
- **`include`:** the sensor's own area, else its device's. Labels count on the sensor, its device and its area; floors through their areas.
- **A new card** from the card picker: one temperature sensor per area, up to 8, else the first three sensors.

## Chart

- It is Home Assistant's own `statistics-graph`; the activity lines are extra series in it.
- A hidden row's curve goes the way it does with a tap on Home Assistant's own legend. Which rows are hidden is not stored.
- The °C / % choice is stored in the browser, per card. `chart_mode` sets only the start.
