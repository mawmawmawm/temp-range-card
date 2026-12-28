# How it works

Why the card is built the way it is, and what it asks Home Assistant for. You don't need any of this to use it.

- [Design decisions](#design-decisions)
- [Under the hood](#under-the-hood)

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

## Under the hood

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
