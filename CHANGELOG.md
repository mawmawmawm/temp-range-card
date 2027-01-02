# Changelog

All notable changes to the Temperature Range Card. Versions follow [semantic versioning](https://semver.org): a minor version adds options or features, a patch version fixes things, and no release renames or removes an option. Test builds are tagged `-beta.N`, release candidates `-rc.N`; both are published as pre-releases.

## Unreleased

### New
- **Heating and an open door behind all curves, without a tap.** `background_climate` shades the chart while a thermostat heats or cools, `background_open` while a door or window is open ([example](EXAMPLES.md#one-thermostat-for-the-whole-house)). For one thermostat that heats the whole house, and for wall tablets. Needs Home Assistant 2026.11 ([#10](https://github.com/mawmawmawm/temp-range-card/issues/10)).
- `activity_shading` draws the times behind the curves as diagonal stripes instead of solid areas, also those of a row you tap: `striped`, `striped_wide` or `striped_fine` ([example](EXAMPLES.md#striped-shading)).
- **Build attestation:** GitHub builds the released file from the tag as well and signs the result, so one command checks that a download comes from this source ([how](SECURITY.md#the-released-file)).

### Fixed
- [Activity strip](README.md#activity-strip): short times close together no longer leave darker stripes behind the curve of a picked row.
- Humidity cards with their own `stops`: the reading has the colour of the bar, no longer blue or amber by the comfort band.
- The comfort band shows in every theme, also where `divider-color` is the colour of the page.
- A dot at the end of the bar no longer touches the minimum or maximum next to it.

### Editor
- New section Activity: Heating in the background, Door or window in the background, Shading, and Dot up to (was under Chart).

### Upgrading
- No config change needed.

## [1.0.0](https://github.com/mawmawmawm/temp-range-card/releases/tag/v1.0.0) - 2027-01-01

### New
- **The rows follow the chart.** Move the mouse along it, or drag a finger sideways, and every row shows that moment, with the time above the line ([any moment of the day](README.md#any-moment-of-the-day)). This replaces the tooltip over the curves. Needs Home Assistant 2026.11; older versions keep their tooltip.
- **Hide a row for a while.** Hold it for half a second, or right-click it (two fingers on a trackpad): it fades, its curve goes, and chart and bars scale to the other rows. A tap brings it back ([hide a row](README.md#hide-a-row-for-a-while)). `hidden_opacity` sets how much of the row is left, `hold_to_hide: false` turns it off.
- **Readings off the scale** have a mark of their own at the end of the bar: half a dot with a tip that points to where the reading is. For hidden rows, and for `scale_min` and `scale_max`.
- **Bolder or finer bars:** `bar_height`, from 4 to 16 px. Dots and humidity bars follow ([example](EXAMPLES.md#bolder-or-finer-bars)). Default: 8, as before.
- **Rows stand closer together:** 8 px between them instead of 14, or 10 with humidity. `row_gap` changes it ([example](EXAMPLES.md#more-space-between-the-rows)).
- **Smaller download:** the released file is minified, 66 KB instead of 91. The readable one is [temp-range-card.js](temp-range-card.js).

### Fixed
- The page no longer moves up and down while a finger drags sideways on the chart.
- [Activity strip](README.md#activity-strip): on a wide card, times under 30 minutes are a pill of their real length where there is room for one. A limit you set with `activity_dot` counts as before.
- Activity strip: a tap on a name shows its times and total also when two rows share a humidity sensor, or show the same sensor with different activities.
- An option left empty in YAML (`chart:`, `scale_min:`, `activity_dot:`) counts as not set.
- `min_entity` and `max_entity` in another unit than the row's sensor: the row shows `–` and the card says which sensor it is.
- Min, max and average ignore an answer from the recorder that is older than the card's time window.
- iPhone and iPad: no frame around a name or icon after closing its dialog.

### Editor
- The group Humidity is now called Humidity with temperature, and its text says where sensors go that measure only humidity.

### Docs
- The card is in the catalog of the Marketplace and HACS: search for **Temperature Range Card**. If you added it by link, there is nothing to change.
- A shorter README. The examples are in [EXAMPLES.md](EXAMPLES.md), the requests to Home Assistant in [HOW-IT-WORKS.md](HOW-IT-WORKS.md).
- `SECURITY.md`: the card now also asks for `recorder/statistics_during_period`, once you point at the chart.
- [SECURITY.md](SECURITY.md#the-released-file): how to rebuild the released file and compare every byte.
- [STYLES.md](STYLES.md#card-mod): `.moment`, the time above the chart, `.dot.out`, a reading off the scale, and `.row.off`, a hidden row, can be styled with card-mod.

### Upgrading
No config change needed. For the space between the rows as it was, set `row_gap: 14`, or `row_gap: 10` on a card with humidity.

Copied one of these looks from [STYLES.md](STYLES.md#makeovers)? Aquarium, Arcade, Bauhaus, Blueprint, Candles, Cockpit, LED bars, Mixing desk, Notebook, Patient monitor, Skyline, Windows XP: copy it again, or the mark for readings off the scale covers the look's own dot.

## [0.9.0](https://github.com/mawmawmawm/temp-range-card/releases/tag/v0.9.0) - 2026-12-29

### New
- **`show_min_max: false`** leaves out the min and max numbers. The row is name, bar and current reading, and the bar gets the room: 198 instead of 128 px on a 380 px card ([#7](https://github.com/mawmawmawm/temp-range-card/issues/7)). Default `true`, as before.
- **`activity_ignore`** on a row leaves short times out of the [activity strip](README.md#activity-strip) and its total, e.g. `activity_ignore: 2` for everything under 2 minutes. Meant for radiator thermostats that report heating while they only exercise their valve. Default: every time shows, as before.
- **`scale_reverse: true`** turns the bars around: high values on the left, low ones on the right, e.g. for a list of low batteries. Works for every kind of sensor and also on the humidity bars; the chart stays as it is ([#8](https://github.com/mawmawmawm/temp-range-card/issues/8)). Default `false`, as before.
- **`show_mean: true`** marks the average over the card's time window on every bar, a small triangle with `Ø 20.3` next to it. For values with peaks, such as CO2 or a radiator valve, and for long windows; over a day of room temperatures it is close to the middle of the bar. With humidity it moves with the °C / % switch. It comes with the same request as min and max; only rows with their own `min_entity` and `max_entity` need one more ([#9](https://github.com/mawmawmawm/temp-range-card/issues/9)). Default `false`, as before.
- **`dot_ring_color`** sets the colour of the ring around the reading's dot for one card, e.g. `blue`, `'#2a78d6'` or `transparent` for none. Default: black, or the theme's `trc-dot-ring-color`.
- `color` and `activity_color` take the names of Home Assistant's colour picker, e.g. `teal` or `deep-purple`.
- Home Assistant suggests the card when you add one by entity and pick a temperature sensor: the sensor alone, or with the other rooms. Needs a Home Assistant version that has these suggestions.

### Fixed
- `color: red` was one red in the chart and another in the row: the chart took it from the theme, the row from CSS. Both now use the theme's, so names like `red` or `green` can look slightly different in rows and activity lines. Hex colours stay as they are.
- Bars of sensors without their own colours (power, illuminance, …) take a row colour given as a name.
- A chart that cannot be made is tried again after 30 seconds, then 1, 2, 4 and 5 minutes.
- On cards narrower than about 300 px the readings were cut off at the edge, also in the card picker's preview. The names now give way.
- When Home Assistant's recorder was some minutes behind, a peak could disappear from min and max until it caught up. The card now keeps its own readings for an hour, and for up to a day while there are no statistics at all.
- A sensor whose unit you change in Home Assistant, e.g. from °C to °F, gets its new min and max at once.
- When the recorder fails for longer than the card's time window, min and max come from the readings the card has seen itself, and there is no average.
- An answer from the recorder that took more than 15 minutes could replace a newer one until the next refresh.
- A new language or number format shows at once.
- An empty list of sensors (`entities: []`) is no longer an error, the card says "No sensors." `auto-entities` hands over an empty list when nothing matches, and always at first when it works with a template. The card then stayed on its error, even after sensors arrived, or kept showing the last one.
- `humidity_comfort` with a single number, e.g. `50`, broke the card, and `[60, 40]` drew no band and wrong colours. Anything but two rising numbers from 0 to 100 now gives the default, 40 to 60.
- `stops` that were not listed from low to high gave wrong bar colours. The card now sorts them.
- Small details of the bars that show when you look closely:
  - The ring around the reading's dot is solid black, so the dot is easier to spot on dark cards. It was black at 45 % and got lost there. A theme's `trc-dot-ring-color` still counts.
  - No more scale lines in the round ends of a bar. The right one was even outside of it.
  - Scale lines sit exactly on their value, no longer up to a pixel to the right. The humidity comfort zone now ends where they do; it looked too short on the right.
  - A comfort zone that reaches the end of the scale is round there, like the bar.
- `scale_min` equal to `scale_max` left a scale with a single number. It now comes from the data, as it does when min is above max.

### Editor
- Every option sits in a group with an icon: Add sensors by area, floor or label (right under the list), Card, Rows, Chart, Humidity. Scale is part of Rows.
- The limits say what they are for: Bars from and to, Chart from and to. Related fields sit next to each other.
- Current reading is now called Current reading position, Order is Order of values.
- The dialog of a sensor has headings for activity, humidity, and min and max. They say what each is for and that it is optional.
- A colour you have set shows in the sensor list (Home Assistant 2027.1 or newer).
- Colours have a picker. Hex codes can still be typed.
- With the chart off, its settings are hidden (Home Assistant 2026.10 or newer).
- Every label and help text rewritten, in English and German. Each says what the default is.
- The dialog has a help button that leads to the README.
- New fields: Min and max, Average, Reverse the bars, Ring colour, and Ignore shorter than in the dialog of a sensor.
- Card picker name: Temperature Range Card*. The description says what the * stands for.

### Docs
- 13 new looks in [STYLES.md](STYLES.md), 54 in all. At the top now three for any dashboard: Compact, Tile look and High contrast. Themes in the colours of Catppuccin, Nord, Dracula and Solarized. Makeovers: thermal camera, notebook, handheld, patient monitor, Bauhaus and New Year's Eve.
- All looks work with the average. Copied a card-mod look earlier? Copy it again if you turn the average on.
- Installation from the Marketplace, which HACS became in Home Assistant 2026.11. The steps for older versions are still there.
- `SECURITY.md`: problems can also be reported privately on GitHub, and it says which colour values the card accepts. A test now checks in the code what it promises: no requests of its own, no code loaded at runtime, no service calls.

### Upgrading
- No config change needed.

## [0.8.0](https://github.com/mawmawmawm/temp-range-card/releases/tag/v0.8.0) - 2026-12-25

### New
- **Activity strip:** `activity_entity` on a row (thermostat, window, door, switch, …) adds a line under the chart that shows when it was heating (red), cooling (blue), open or on. Short times are dots, longer ones pills. Tap the line or the row's name to see those times behind its curve, with an icon and the total. A line without marks means nothing happened, a gap means the entity was unavailable ([#5](https://github.com/mawmawmawm/temp-range-card/issues/5)). Needs Home Assistant 2026.11 or newer. Rows without it look and work as before.
- **`activity_state`** says which state counts as active for entities that are not simply on or open, e.g. `running` for a washing machine.
- **`activity_color`** colours an activity that is neither heating nor cooling. Default: the theme's text colour.
- **`activity_dot`** sets how many minutes make a pill instead of a dot. Default 30 on a 24 h window, more on longer ones.
- **`sort`:** `lowest` or `highest` orders the rows by their current reading, e.g. the emptiest battery first. The order is renewed every 5 minutes, so that rows don't jump with every reading. Rows without a reading, or in another unit, come last. Default: as listed.
- Until the first tap, a small line above the chart says that a name can be tapped for its times. It is gone for good afterwards, in every card of that browser.
- A row without min and max says why when the sensor has no `state_class`: `Bedroom: no min and max, the sensor has no state_class.` Until now there was only a `–`.
- A chart with a set `chart.height` grows by its activity lines (11 px each, plus 6 px), so the curves keep their room.

### Fixed
- Rows in another unit than the rest (°F next to °C, % next to °C) show their numbers in their own unit, without a bar, and get a hint under the rows. Until now they were drawn on the shared scale, which squeezed the other bars, and a humidity of 72 % read `72.0°`. A row of another type and unit has no curve in the chart either; °F next to °C keeps its curve, Home Assistant converts it.
- With `sensor_type` set to a type the sensor does not have (or a sensor without a type), readings show the sensor's own unit: `72.0 %` instead of `72.0°` in a temperature card.
- `scale_max` below all readings (e.g. 25 on a day that never got below 26) turned the scale around and left it without labels. The scale now ends at `scale_max` and the bars sit at its edge. `scale_min` above `scale_max` is ignored, like other unusable numbers.
- Bar colours sit exactly at their `stops`. Until now the bar was coloured from five samples, so a colour between two samples was missing and hard edges were washed out.
- [card-mod](https://github.com/thomasloven/lovelace-card-mod) styles no longer disappear when the card gets a new config, e.g. with every change in the visual editor.
- Rows no longer wait for every min and max. A sensor whose statistics take longer than 10 seconds shows `–` until they arrive; until now one missing answer kept all rows hidden and stopped every later refresh. A missing history answer no longer stops the activity lines for good either.
- A short peak stays in min and max. The statistics have it only minutes later, and until then max fell back with the next reading: 25.0, then 24.0.
- `min_entity` without `max_entity` (or the other way round) works; the other value comes from the statistics. Until now a single one was ignored.
- A negative `name_width` broke the rows' layout; it now counts as not set.

### Docs
- README rewritten. Every example has its code and a picture taken from that code (`demo/readme.js`).
- New: [STYLES.md](STYLES.md) with 41 looks, from other colours and themes to card-mod styles that put the chart next to the rows or rebuild the whole card: aquarium, cockpit, skyline, mixing desk, Windows XP and more. It also lists the class names for card-mod. They are not renamed from now on.

### Editor
- New fields: Activity, Active state and Activity colour (per sensor), Activity dot up to (under Chart), Order.

### Upgrading
- No config change needed.

## [0.7.0](https://github.com/mawmawmawm/temp-range-card/releases/tag/v0.7.0) - 2026-12-22

### New
- **Batteries, CO2, PM2.5 and other sensors.** The device class picks the colours:
  - Battery: red below 15 %, amber below 30 %, 30-day window
  - CO2: amber from 1000 ppm, red from 2000
  - PM2.5: amber from 15 µg/m³, red from 35
  - Anything else with statistics (power, lux, …): bars in the row colour
- **Humidity cards:** humidity bars, comfort band and % chart.
- **`sensor_type`:** `temperature`, `humidity`, `battery`, `carbon_dioxide` or `pm25`. Empty: from the first sensor.
- **`include`:** rows from areas, floors, labels or devices, with `exclude`.
- **Theme variables** `trc-dry-color`, `trc-wet-color`, `trc-dot-color`, `trc-dot-ring-color` (README → Theme). Defaults unchanged.
- **`reading_position: start`** puts the current reading next to the name: name · reading · min · bar · max ([#4](https://github.com/mawmawmawm/temp-range-card/issues/4)). Default `end`, as before.
- **`hours` up to a year.** Long charts are smoothed (daily past 10 days, weekly past 90); `chart: { period: hour }` turns that off.

### Fixed
- Numbers follow your number format in the profile, like Home Assistant's own cards: decimal comma, thousands separators (`1.850 ppm`), or none. Without `decimals`, a sensor's display precision (entity settings) sets its decimals.
- Keyboard: Tab reaches each row (and its humidity reading), Enter or Space opens the sensor; screen readers read the row's name, reading, min and max. The °C / % switch shows a focus ring.
- Texts in German when Home Assistant is set to German: the card's notes, the visual editor, config errors and the card picker. Other languages stay English.
- Narrow cards: readings no longer wrap (`2,526` / `ppm`), and scale labels that would overlap are left out.
- A failed min/max request keeps the last values instead of emptying the bars, and is retried after 30 s (then 1, 2, 4 and 5 min) instead of 5 min.
- A sensor listed twice, or a humidity sensor shared by several rows, is requested once per refresh.
- `color` values that are not a colour (hex, name, `rgb()`/`hsl()`, `var(--…)`) are no longer written into the page; the swatch or icon turns grey.
- The card releases its size watcher when it leaves the page (switching dashboards).
- Units and device classes from sensors are no longer written into the page as given (beta.1 showed the unit of non-temperature sensors unescaped).
- A sensor whose device class matches a built-in JavaScript name (`constructor`, …) no longer stops the card from drawing.
- Numbers typed in YAML that the card cannot use fall back to the default instead of breaking it: `decimals` outside 0–20, `hours` of 0 or less, text in `hours`, `decimals` or the scale options. Extreme scale values (`scale_min`/`scale_max`, `humidity_scale_min`/`humidity_scale_max`, numbers like `1e20`) can no longer freeze the dashboard: a scale has at most 50 ticks.

### Editor
- New fields: Also include, Sensor type, Current reading, Chart points.
- Card picker name: Temperature Range Card (and more).

### Docs
- `SECURITY.md`: how to report a problem privately, what the card reads and stores, and what it never does (no outside requests, no `eval`, no service calls).
- README: How it's built, new header image.

### Upgrading
- No config changes needed.
- Numbers may look different: decimal comma and thousands separators per your profile; sensors with a display precision show that many decimals unless `decimals` is set.
- A card whose first sensor is not a temperature sensor now renders as that type.
- Wide scales show fewer tick labels.

## [0.5.1](https://github.com/mawmawmawm/temp-range-card/releases/tag/v0.5.1) - 2026-12-19

### Fixed
- `stops` is checked when the card loads: each entry must be `[temperature, '#hex colour']` (`#rgb`, `#rrggbb` or `#rrggbbaa`). Anything else shows a config error with an example, instead of bars without colour. An empty `stops` list no longer stops the card from drawing.
- Colours from `stops` are no longer written into the page as given; the card only uses the colour values it computes from them.

### Upgrading
Nothing to change for `stops` with hex colours, as the README documents. A `stops` list with colour names (`red`) or other formats, which drew bars without colour before, now shows an error saying what to write.

## [0.5.0](https://github.com/mawmawmawm/temp-range-card/releases/tag/v0.5.0) - 2026-12-18

### New
- **Room icons instead of names.** Set `row_label: icon` (or `both` for icon + name). Each row takes the icon of the sensor's room (the sensor's own area, or its device's), then the sensor's icon, then a thermometer. Override any row with `icon:`. Icons are drawn in the row colour, with or without the chart. With icons only, the label column shrinks to 24 px and the bars get the room; `name_width` still overrides it. The name stays available as the row's tooltip.
- **°C / % choice is remembered.** Each device keeps the last switch position per card. `chart_mode: humidity` makes a card start on humidity until someone switches.
- **New cards start with one sensor per room.** Adding the card picks one temperature sensor from each area (up to 8, named after the area) instead of the first three sensors found ([#2](https://github.com/mawmawmawm/temp-range-card/issues/2)).

### Editor
- Regrouped: sensors and the basics first, then three fold-outs: **Scale**, **Chart** and **Humidity**.
- New fields: **Rows show** (name / icon / both), **Chart starts on**, and a per-sensor **Icon**.

### Docs
- New README header and logo, plus a gallery: phone and wide layouts, humidity on and off, chart hidden, icons and names, light and dark.

### Upgrading
Nothing to change. No option was renamed or removed; configs from v0.2 to v0.4 render exactly as before.

## [0.4.0](https://github.com/mawmawmawm/temp-range-card/releases/tag/v0.4.0) - 2026-12-17

### New
- **Humidity.** Each row picks up the humidity sensor on its temperature sensor's device: a thin humidity range bar under the temperature bar (40–60 % band shaded, `humidity_comfort`) and the current humidity under the temperature. `humidity_entity` picks another sensor, `humidity: false` (row or card) turns it off.
- **°C / % switch.** Flips the chart to a second `statistics-graph` for humidity (`humidity_chart`).
- **`show_chart`.** Hides the chart; `chart: false` keeps working in YAML.

### Fixed
- Colour swatches only show with the chart, since they are its legend ([#1](https://github.com/mawmawmawm/temp-range-card/issues/1)).

### Editor
- **Chart** toggle (`show_chart`). The editor asks for `show_chart: false` instead of `chart: false`.

### Upgrading
Nothing to change. Rows whose sensor's device has a humidity sensor now show humidity; set `humidity: false` to keep the old look.

## [0.3.1](https://github.com/mawmawmawm/temp-range-card/releases/tag/v0.3.1) - 2026-12-17

### Editor
- Per-sensor name, colour and min/max sensors in the visual editor.

### Upgrading
Nothing to change.

## [0.3.0](https://github.com/mawmawmawm/temp-range-card/releases/tag/v0.3.0) - 2026-12-17

### Editor
- Visual editor (HA's form editor): sortable sensor list plus the card options. Sensors must be written as `- entity: sensor.x` for the editor; bare ids keep working in YAML.

### Docs
- README rewritten, annotated screenshot in dark and light.

### Upgrading
Nothing to change.

## [0.2.2](https://github.com/mawmawmawm/temp-range-card/releases/tag/v0.2.2) - 2026-12-17

### New
- `frame: false` drops the card's background, border and padding, for cards inside a section background.

## 0.2.1 - 2026-12-17

### New
- `chart.height` sets the chart's height (px or CSS length) and matches it to a section's grid rows.

## [0.2.0](https://github.com/mawmawmawm/temp-range-card/releases/tag/v0.2.0) - 2026-12-17

First public release: per room a 24 h min–max bar with the current reading on one shared colour scale, min and max from Home Assistant's long-term statistics, and Home Assistant's own `statistics-graph` as the chart.
