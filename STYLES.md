# Styles

The card in other colours, for other things than rooms, and in themes that have little to do with Home Assistant's own. All pictures show demo data and are taken from the code next to them.

There are three places to change the look, from simple to fiddly:

1. **[The card's options](#options)**: bar colours (`stops`), row colours, icons, what is shown at all.
2. **[A theme](#themes)**: background, border, shadow, font, for all cards of a view at once. No add-on needed.
3. **[card-mod](#card-mod)**: CSS for this one card, for everything that has neither an option nor a theme variable. The [showcase](SHOWCASE.md) has 20 more of these that rebuild the whole card.

## Options

### Readable with colour blindness

Red and green are the pair that most colour-blind people mix up. Blue to orange works for nearly everyone. The colours come from the [palette by Masataka Okabe and Kei Ito](https://jfly.uni-koeln.de/color/), two Japanese biologists who are red-green colour-blind themselves. They picked eight colours that stay apart with every common type of colour blindness.

<img align="right" width="372" alt="Bars from blue over grey to orange, curves in blue, orange, green and pink" src="images/style-colour-blind.png">

<!-- picture: style-colour-blind.png -->
```yaml
type: custom:temp-range-card
title: Indoor
icon: mdi:home-thermometer
stops:
  - [17, '#0072b2']
  - [19, '#8c8c8c']
  - [21, '#8c8c8c']
  - [24, '#e69f00']
entities:
  - entity: sensor.living_room_temperature
    color: '#56b4e9'
  - entity: sensor.kitchen_temperature
    color: '#e69f00'
  - entity: sensor.bedroom_temperature
    color: '#009e73'
  - entity: sensor.kids_temperature
    color: '#cc79a7'
```

<br clear="right">

### One hue

Colder is darker, warmer is lighter, and nothing on the card shouts. Good next to a floor plan or photos that already bring enough colour.

<img align="right" width="372" alt="Teal bars, curves and icons in shades of the same hue" src="images/style-one-hue.png">

<!-- picture: style-one-hue.png -->
```yaml
type: custom:temp-range-card
row_label: both
humidity: false
stops:
  - [18, '#0f4c4a']
  - [21, '#2a9d8f']
  - [24, '#b8f2e6']
entities:
  - entity: sensor.living_room_temperature
    color: '#b8f2e6'
  - entity: sensor.kitchen_temperature
    color: '#6fd6c5'
  - entity: sensor.bedroom_temperature
    color: '#2a9d8f'
  - entity: sensor.kids_temperature
    color: '#1b6f69'
```

<br clear="right">

### Freezers: a limit instead of a gradient

For food there is a limit, not a comfort zone. The same value twice in `stops` makes a hard edge: up to -18 °C the bar is grey, above it amber, from -15 °C on red. Someone left the lid of the chest freezer ajar, and the strip says when.

<img align="right" width="372" alt="Two freezers on a scale from -24 to -8 °C; the chest freezer's bar turns amber and red after its lid was open" src="images/style-freezer.png">

<!-- picture: style-freezer.png pick=1 -->
```yaml
type: custom:temp-range-card
title: Freezers
icon: mdi:snowflake
row_label: both
name_width: 124
humidity: false
scale_min: -24
scale_max: -8
chart:
  min_y_axis: -24
  max_y_axis: -8
stops:
  - [-18, '#898781']
  - [-18, '#d08a2e']
  - [-15, '#d08a2e']
  - [-15, '#c62f2f']
entities:
  - entity: sensor.freezer_temperature
    icon: mdi:fridge
    color: '#3987e5'
    activity_entity: binary_sensor.freezer_door
  - entity: sensor.chest_freezer_temperature
    icon: mdi:fridge-bottom
    color: '#9085e9'
    activity_entity: binary_sensor.chest_freezer_lid
```

<br clear="right">

### Terrarium

Three zones, one lamp. The chart shows whether the basking spot gets hot enough and whether the cool side stays cool, the strip when the lamp was on.

<img align="right" width="372" alt="Basking spot, warm side and cool side over a day, with an amber mark for the heat lamp" src="images/style-terrarium.png">

<!-- picture: style-terrarium.png -->
```yaml
type: custom:temp-range-card
title: Terrarium
icon: mdi:turtle
row_label: both
name_width: 124
humidity: false
stops:
  - [22, '#3987e5']
  - [26, '#4f9d69']
  - [32, '#d9a441']
  - [40, '#c62f2f']
entities:
  - entity: sensor.basking_spot_temperature
    icon: mdi:lightbulb-on
    color: '#eda100'
    activity_entity: switch.heat_lamp
    activity_color: '#ffc53d'
  - entity: sensor.warm_side_temperature
    icon: mdi:heat-wave
    color: '#eb6834'
  - entity: sensor.cool_side_temperature
    icon: mdi:leaf
    color: '#1baf7a'
```

<br clear="right">

### Hot water tank

Hot water floats on cold, so a tank has layers, and one sensor says little about how much is left. Here there are three, from top to bottom. After a shower the bottom is cold first; when the top turns blue as well, the next one will be short.

<img align="right" width="372" alt="Tank with three layers from 20 to 70 °C, blue where the water is cold, and marks for the pump" src="images/style-tank.png">

<!-- picture: style-tank.png theme=light -->
```yaml
type: custom:temp-range-card
title: Hot water
icon: mdi:water-boiler
humidity: false
decimals: 0
scale_min: 20
scale_max: 70
stops:
  - [30, '#3987e5']
  - [45, '#8f7fb8']
  - [60, '#d8483e']
entities:
  - entity: sensor.tank_top_temperature
    color: '#d8483e'
    activity_entity: switch.boiler_pump
    activity_color: '#eda100'
  - entity: sensor.tank_middle_temperature
    color: '#8f7fb8'
  - entity: sensor.tank_bottom_temperature
    color: '#3987e5'
```

<br clear="right">

## Themes

A theme is a feature of Home Assistant, not of this card: a list of variables that all cards read, this one included. So the examples below change **every card** of the view they are used on, not only this one.

- **For a view or everything:** put the code into a file in your [themes folder](https://www.home-assistant.io/integrations/frontend/#defining-themes) and run the action `frontend.reload_themes`. Then choose the theme for one view (view settings → Theme) or for all of them (your profile).
- **For this card only:** use the same variables with [card-mod](#card-mod), under `ha-card` and with `--` in front: `ha-card-background: '#fff'` becomes `--ha-card-background: #fff;`. `lovelace-background` is the page and does nothing there.

The variables that matter most:

| variable | |
|---|---|
| `ha-card-background` | background of the cards, also half transparent |
| `ha-card-backdrop-filter` | blurs what is behind them |
| `ha-card-border-radius`, `ha-card-border-width`, `ha-card-border-color` | corners and border |
| `ha-card-box-shadow` | shadow |
| `lovelace-background` | the page behind the cards |
| `primary-text-color`, `secondary-text-color` | names and readings, min, max and scale |
| `secondary-background-color`, `divider-color` | the empty part of the bars, scale ticks and chart grid |
| `ha-font-family-body` | font |

The chart sits in a card of its own, so background, border and shadow apply twice.

### Glass

<img align="right" width="372" alt="Half transparent card on a blurred violet and orange background" src="images/style-glass.png">

<!-- picture: style-glass.png card=quick-start.png bg=1 -->
```yaml
glass:
  lovelace-background: 'radial-gradient(circle at 15% 10%, #7b5cff, transparent 45%), radial-gradient(circle at 90% 25%, #ff7a59, transparent 45%), radial-gradient(circle at 60% 95%, #00b3a4, transparent 50%), #1b1f3b'
  ha-card-background: 'rgba(255, 255, 255, 0.10)'
  card-background-color: '#4b4a78'
  ha-card-backdrop-filter: 'blur(18px) saturate(1.4)'
  ha-card-border-color: 'rgba(255, 255, 255, 0.22)'
  ha-card-border-radius: 24px
  ha-card-box-shadow: '0 12px 32px rgba(0, 0, 0, 0.25)'
  primary-text-color: '#ffffff'
  secondary-text-color: 'rgba(255, 255, 255, 0.72)'
  secondary-background-color: 'rgba(255, 255, 255, 0.16)'
  divider-color: 'rgba(255, 255, 255, 0.18)'
```

<br clear="right">

### Paper

Black on white, square corners, nothing half transparent: for e-ink displays and for people who like it plain. The colours of bars and curves belong to the card, so it gets its own greys.

<img align="right" width="372" alt="Black and white card with square corners and grey bars" src="images/style-paper.png">

<!-- picture: style-paper.png theme=light bg=1 -->
```yaml
# theme
paper:
  lovelace-background: '#ffffff'
  ha-card-background: '#ffffff'
  card-background-color: '#ffffff'
  ha-card-border-color: '#000000'
  ha-card-border-width: 2px
  ha-card-border-radius: 0
  primary-color: '#000000'
  primary-text-color: '#000000'
  secondary-text-color: '#333333'
  secondary-background-color: '#e6e6e6'
  divider-color: '#bdbdbd'
  ha-font-family-body: 'Georgia, serif'
  trc-dot-ring-color: '#000000'
  trc-dry-color: '#000000'
  trc-wet-color: '#000000'
---
# card
type: custom:temp-range-card
title: Indoor
stops: [[17, '#000000'], [20, '#a8a8a8'], [21, '#a8a8a8'], [24, '#000000']]
entities:
  - entity: sensor.living_room_temperature
    color: '#000000'
  - entity: sensor.kitchen_temperature
    color: '#8c8c8c'
```

<br clear="right">

### Terminal

<img align="right" width="372" alt="Green monospace text on black, square corners" src="images/style-terminal.png">

<!-- picture: style-terminal.png bg=1 -->
```yaml
# theme
terminal:
  lovelace-background: '#000000'
  ha-card-background: '#050805'
  card-background-color: '#050805'
  ha-card-border-color: '#1f5f2a'
  ha-card-border-radius: 0
  primary-color: '#33ff66'
  text-primary-color: '#000000'
  primary-text-color: '#33ff66'
  secondary-text-color: '#1fae46'
  secondary-background-color: '#0c1f10'
  divider-color: '#164a20'
  ha-font-family-body: 'ui-monospace, Menlo, Consolas, monospace'
  trc-dot-color: '#33ff66'
  trc-dot-ring-color: '#000000'
---
# card
type: custom:temp-range-card
title: $ temp --range 24h
name_width: 124
humidity: false
stops: [[18, '#0f6b2a'], [24, '#33ff66']]
entities:
  - entity: sensor.living_room_temperature
    color: '#33ff66'
  - entity: sensor.kitchen_temperature
    color: '#c8ff3d'
  - entity: sensor.bedroom_temperature
    color: '#12a150'
```

<br clear="right">

### Soft

Two shadows, one light and one dark, and no border. Looks best when the page and the cards have the same colour.

<img align="right" width="372" alt="Light grey card that seems to rise out of the page" src="images/style-soft.png">

<!-- picture: style-soft.png card=icons.png theme=light bg=1 -->
```yaml
soft:
  lovelace-background: '#e6e9ef'
  ha-card-background: '#e6e9ef'
  card-background-color: '#e6e9ef'
  ha-card-border-width: 0
  ha-card-border-radius: 22px
  ha-card-box-shadow: '9px 9px 18px #c3c8d2, -9px -9px 18px #ffffff'
  primary-color: '#6d7bd1'
  primary-text-color: '#3b4256'
  secondary-text-color: '#7a8297'
  secondary-background-color: '#d5dae4'
  divider-color: '#ccd2dd'
```

<br clear="right">

### Pastel

<img align="right" width="372" alt="Cream-coloured card with large round corners and a plum text colour" src="images/style-pastel.png">

<!-- picture: style-pastel.png card=activity.png theme=light bg=1 -->
```yaml
pastel:
  lovelace-background: '#f3e8ee'
  ha-card-background: '#fffaf5'
  card-background-color: '#fffaf5'
  ha-card-border-width: 0
  ha-card-border-radius: 28px
  primary-color: '#b0568f'
  primary-text-color: '#4a2c43'
  secondary-text-color: '#8d6f85'
  secondary-background-color: '#f1e3ea'
  divider-color: '#ead9e2'
```

<br clear="right">

## card-mod

[card-mod](https://github.com/thomasloven/lovelace-card-mod) adds your own CSS to a single card. Install it from HACS, then write the CSS under `card_mod: style:` in the card's YAML. These are the parts you can use:

| selector | part |
|---|---|
| `ha-card` | the whole card; all theme variables above can be set here for this card only |
| `.header`, `.header ha-icon` | title, its icon |
| `.mode` | the °C / % switch: in the header, or in the chart without a title |
| `.chart` | around the chart |
| `.rows` | the grid of rows: `font-size`, `row-gap` |
| `.name`, `.mn`, `.mx`, `.now` | name, minimum, maximum, reading |
| `.bar`, `.hbar` | temperature bar, humidity bar |
| `.seg`, `.dot`, `.tick` | in a bar: the range, the reading's dot, the scale lines |
| `.hnow` | humidity reading |
| `.axis` | scale under the bars |
| `.total` | total above the chart |

- The colours in `.seg` and `.name` are set on the element, so replacing them needs `!important`.
- `.row` has no box of its own (the cells sit directly in the grid), so a background or border on it does nothing. Style the cells.
- The curves are drawn on a canvas, so CSS cannot pick a single one; use `color` per row and the `chart` options. A `filter` on `.chart` works on all of it.
- Card gone after a typo in the YAML? The CSS needs the `|` after `style:` and has to be indented.

### Gel

<img align="right" width="372" alt="Thick, glossy bars and a round glossy knob for the reading" src="images/style-gel.png">

<!-- picture: style-gel.png theme=light -->
```yaml
type: custom:temp-range-card
title: Indoor
show_chart: false
humidity: false
stops: [[18, '#2f8fff'], [20, '#35c46a'], [22, '#ffb020'], [24, '#ff4b3e']]
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
  - entity: sensor.kids_temperature
card_mod:
  style: |
    .bar {
      height: 18px;
      border-radius: 9px;
      box-shadow: inset 0 2px 4px rgba(0, 0, 0, .28), 0 1px 0 #fff;
    }
    .tick { display: none; }
    .seg {
      border-radius: 9px;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .25), inset 0 -5px 7px rgba(255, 255, 255, .45);
    }
    .seg::after {
      content: '';
      position: absolute;
      inset: 2px 5px 9px;
      border-radius: 6px;
      background: linear-gradient(rgba(255, 255, 255, .9), rgba(255, 255, 255, .25));
    }
    .dot {
      width: 18px;
      height: 18px;
      margin: -9px 0 0 -9px;
      background: radial-gradient(circle at 50% 22%, #fff 15%, #dfe5ec 45%, #aab4c0);
      box-shadow: 0 1px 3px rgba(0, 0, 0, .5);
    }
```

<br clear="right">

### LED bars

<img align="right" width="372" alt="Bars made of small segments like a level meter, a white segment for the reading" src="images/style-led.png">

<!-- picture: style-led.png -->
```yaml
type: custom:temp-range-card
show_chart: false
show_scale: false
humidity: false
stops: [[18, '#2a78d6'], [20, '#1baf7a'], [22, '#eda100'], [24, '#e34948']]
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
  - entity: sensor.kids_temperature
card_mod:
  style: |
    .bar {
      height: 16px;
      border-radius: 0;
      -webkit-mask: repeating-linear-gradient(90deg, #000 0 4px, transparent 4px 6px);
      mask: repeating-linear-gradient(90deg, #000 0 4px, transparent 4px 6px);
    }
    .tick { display: none; }
    .seg { border-radius: 0; }
    .dot {
      width: 6px;
      height: 16px;
      margin: -8px 0 0 -3px;
      border-radius: 0;
      box-shadow: none;
    }
```

<br clear="right">

### Glow

<img align="right" width="372" alt="Bars that glow in their own colours on a dark blue card" src="images/style-glow.png">

<!-- picture: style-glow.png -->
```yaml
type: custom:temp-range-card
title: Indoor
icon: mdi:home-thermometer
humidity: false
stops: [[18, '#00b7ff'], [21, '#a05cff'], [24, '#ff3d81']]
entities:
  - entity: sensor.living_room_temperature
    color: '#00e5ff'
  - entity: sensor.kitchen_temperature
    color: '#ff3d81'
  - entity: sensor.kids_temperature
    color: '#a05cff'
card_mod:
  style: |
    ha-card {
      --ha-card-background: #0b0d1a;
      --card-background-color: #0b0d1a;
      --secondary-background-color: #1a1e33;
      --ha-card-border-color: #252b47;
    }
    .seg::before {
      content: '';
      position: absolute;
      inset: -1px;
      border-radius: inherit;
      background: inherit;
      filter: blur(7px);
    }
    .chart {
      --ha-card-background: none;
      --ha-card-border-width: 0;
      filter: drop-shadow(0 0 5px rgba(160, 92, 255, .8));
    }
```

<br clear="right">

### Large numbers for the wall

Readable from across the room. `min` and `max` are gone, the bar still shows both.

<img align="right" width="372" alt="Four rows with large thin readings, icons and thick bars" src="images/style-large.png">

<!-- picture: style-large.png -->
```yaml
type: custom:temp-range-card
row_label: both
show_chart: false
show_scale: false
humidity: false
entities:
  - entity: sensor.living_room_temperature
  - entity: sensor.kitchen_temperature
  - entity: sensor.bedroom_temperature
  - entity: sensor.kids_temperature
card_mod:
  style: |
    .rows {
      grid-template-columns: 120px 1fr auto;
      row-gap: 18px;
      font-size: 16px;
    }
    .mn, .mx, .tick { display: none; }
    .bar { height: 12px; border-radius: 6px; }
    .seg { border-radius: 6px; }
    .dot { width: 14px; height: 14px; margin: -7px 0 0 -7px; }
    .now { font-size: 34px; font-weight: 300; line-height: 1; }
```

<br clear="right">

### Chart without its box

The variables of the inner card, set to nothing. `.dot` becomes a needle.

<img align="right" width="372" alt="Chart directly on the card without a second border, needles instead of dots" src="images/style-open-chart.png">

<!-- picture: style-open-chart.png -->
```yaml
type: custom:temp-range-card
title: Indoor
icon: mdi:home-thermometer
entities:
  - entity: sensor.living_room_temperature
    activity_entity: climate.living_room
  - entity: sensor.kitchen_temperature
    activity_entity: climate.kitchen
  - entity: sensor.bedroom_temperature
    activity_entity: binary_sensor.bedroom_window
card_mod:
  style: |
    .chart {
      --ha-card-background: none;
      --ha-card-border-width: 0;
      --ha-card-box-shadow: none;
      padding: 0;
    }
    .dot, .hbar .dot {
      width: 3px;
      height: 16px;
      margin: -8px 0 0 -1px;
      border-radius: 2px;
      box-shadow: 0 0 0 2px var(--card-background-color);
    }
    .hbar .dot { height: 8px; margin-top: -4px; }
```

<br clear="right">

### A card that raises its hand

card-mod evaluates templates. Here the border and the title turn red while the kids' room is warmer than 20 °C. Below that the card looks like any other.

<img align="right" width="372" alt="Card of two bedrooms with a red border and title" src="images/style-alert.png">

<!-- picture: style-alert.png -->
```yaml
type: custom:temp-range-card
title: Upstairs
icon: mdi:bed
show_chart: false
entities:
  - entity: sensor.bedroom_temperature
  - entity: sensor.kids_temperature
card_mod:
  style: |
    {% if states('sensor.kids_temperature') | float(0) > 20 %}
    ha-card {
      --ha-card-border-color: #e34948;
      --ha-card-box-shadow: 0 0 0 1px #e34948, 0 0 18px rgba(227, 73, 72, .45);
    }
    .header, .header ha-icon { color: #ff6b6a; }
    {% endif %}
```

<br clear="right">

### Windows XP

The blue window with the green progress bars. The bars keep their meaning: blue is cold, green is fine, orange is warm.

<img align="right" width="372" alt="Blue title bar with a red close button, beige window, bars made of coloured blocks" src="images/style-xp.png">

<!-- picture: style-xp.png theme=light bg=1 -->
```yaml
# theme: only the desktop behind the card, leave it out if you like
xp:
  lovelace-background: 'radial-gradient(ellipse 90% 34% at 25% 104%, #7fc241 60%, transparent 61%), radial-gradient(ellipse 110% 30% at 90% 106%, #5da130 60%, transparent 61%), linear-gradient(#2f6fd6, #8fc0f5 75%, #d9ecfd)'
---
# card
type: custom:temp-range-card
title: Indoor
humidity: false
name_width: 94
stops: [[18, '#2f71e3'], [20, '#3fc42a'], [22, '#3fc42a'], [23, '#f58220']]
entities:
  - entity: sensor.living_room_temperature
    color: '#2f71e3'
  - entity: sensor.kitchen_temperature
    color: '#e0531f'
  - entity: sensor.bedroom_temperature
    color: '#2f9e1f'
card_mod:
  style: |
    ha-card {
      --ha-card-background: #ece9d8;
      --card-background-color: #ece9d8;
      --secondary-background-color: #c9c5b2;
      --ha-card-border-color: #0a48dd;
      --ha-card-border-width: 0 3px 3px;
      --ha-card-border-radius: 8px 8px 0 0;
      --ha-card-box-shadow: 3px 4px 12px rgba(0, 0, 0, .45);
      --primary-text-color: #000;
      --secondary-text-color: #4a4a42;
      --divider-color: #d9d6c6;
      padding: 0 0 12px;
      font-family: Tahoma, sans-serif;
    }
    .header {
      position: relative;
      padding: 5px 5px 5px 9px;
      color: #fff;
      font: bold 14px 'Trebuchet MS', sans-serif;
      text-shadow: 1px 1px 1px #0f1089;
      background: linear-gradient(#0997ff, #0053ee 9%, #0050ee 40%, #0066ff 88%, #0066ff 93%, #003dd7);
    }
    .header::after {
      content: '✕';
      margin-left: auto;
      width: 19px;
      font: bold 14px/19px sans-serif;
      text-align: center;
      text-shadow: none;
      border: 1px solid #fff;
      border-radius: 3px;
      background: radial-gradient(circle at 90% 90%, #cc4600, #dc6527 55%, #cd7546 70%, #ffccb2);
    }
    .header .mode {
      position: absolute;
      top: calc(100% + 16px);
      right: 20px;
      border-radius: 3px;
      text-shadow: none;
    }
    .chart {
      --ha-card-background: #fff;
      --ha-card-border-color: #7f9db9;
      --ha-card-border-width: 1px;
      --ha-card-border-radius: 0;
      --ha-card-box-shadow: none;
    }
    .bar {
      height: 14px;
      border-radius: 3px;
      background: #fff;
      box-shadow: 0 0 0 1px #686868, inset 0 2px 2px #bebebe;
    }
    .tick { display: none; }
    .seg {
      border-radius: 0;
      top: 2px;
      bottom: 2px;
      -webkit-mask: repeating-linear-gradient(90deg, #000 0 6px, transparent 6px 8px);
      mask: repeating-linear-gradient(90deg, #000 0 6px, transparent 6px 8px);
    }
    .seg::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(rgba(255, 255, 255, .75), transparent 45%, transparent 65%, rgba(255, 255, 255, .5));
    }
    .dot {
      width: 9px;
      height: 20px;
      margin: -10px 0 0 -5px;
      border: 1px solid #778892;
      border-radius: 2px;
      background: linear-gradient(#21a121 3px, #f3f3ef 3px 15px, #21a121 15px);
      box-shadow: 1px 1px 1px rgba(0, 0, 0, .3);
    }
```

<br clear="right">

### Windows 2000

Flat grey, and every edge is made of four lines.

<img align="right" width="372" alt="Grey window with a dark blue title bar, bevelled edges and dark blue blocks in the bars" src="images/style-2000.png">

<!-- picture: style-2000.png theme=light bg=1 -->
```yaml
# theme: only the desktop behind the card, leave it out if you like
win2000:
  lovelace-background: '#3a6ea5'
---
# card
type: custom:temp-range-card
title: Indoor
humidity: false
name_width: 94
stops: [[18, '#0a246a'], [21, '#0a246a'], [22, '#808000'], [24, '#800000']]
entities:
  - entity: sensor.living_room_temperature
    color: '#0a246a'
  - entity: sensor.kitchen_temperature
    color: '#800000'
  - entity: sensor.bedroom_temperature
    color: '#008080'
card_mod:
  style: |
    ha-card {
      --ha-card-background: #d4d0c8;
      --card-background-color: #d4d0c8;
      --secondary-background-color: #aca899;
      --ha-card-border-width: 0;
      --ha-card-border-radius: 0;
      --ha-card-box-shadow: inset -1px -1px #404040, inset 1px 1px #d4d0c8, inset -2px -2px #808080, inset 2px 2px #fff;
      --primary-text-color: #000;
      --secondary-text-color: #404040;
      --divider-color: #d4d0c8;
      padding: 4px 4px 12px;
      font-family: Tahoma, sans-serif;
    }
    .header {
      position: relative;
      padding: 2px 3px 2px 6px;
      color: #fff;
      font: bold 12px Tahoma, sans-serif;
      background: linear-gradient(90deg, #0a246a, #a6caf0);
    }
    .header::after {
      content: '✕';
      margin-left: auto;
      width: 16px;
      font: bold 10px/14px sans-serif;
      text-align: center;
      color: #000;
      background: #d4d0c8;
      box-shadow: inset -1px -1px #404040, inset 1px 1px #fff, inset -2px -2px #808080;
    }
    .header .mode {
      position: absolute;
      top: calc(100% + 16px);
      right: 20px;
      border-radius: 0;
      text-shadow: none;
    }
    .chart {
      --ha-card-background: #fff;
      --ha-card-box-shadow: inset 1px 1px #808080, inset -1px -1px #fff, inset 2px 2px #404040, inset -2px -2px #d4d0c8;
    }
    .bar {
      height: 16px;
      border-radius: 0;
      background: #d4d0c8;
      box-shadow: inset 1px 1px #808080, inset -1px -1px #fff;
    }
    .tick { display: none; }
    .seg {
      top: 3px;
      bottom: 3px;
      border-radius: 0;
      -webkit-mask: repeating-linear-gradient(90deg, #000 0 7px, transparent 7px 9px);
      mask: repeating-linear-gradient(90deg, #000 0 7px, transparent 7px 9px);
    }
    .dot {
      width: 9px;
      height: 20px;
      margin: -10px 0 0 -5px;
      border-radius: 0;
      background: #d4d0c8;
      box-shadow: inset -1px -1px #404040, inset 1px 1px #fff, inset -2px -2px #808080;
    }
```

<br clear="right">

### Aqua

Mac OS X 10.6: grey title bar, three buttons, and bars that look wet.

<img align="right" width="372" alt="Window with red, yellow and green buttons, centred title and glossy bars" src="images/style-aqua.png">

<!-- picture: style-aqua.png theme=light bg=1 -->
```yaml
# theme: only the desktop behind the card, leave it out if you like
aqua:
  lovelace-background: 'radial-gradient(ellipse at 70% 25%, #d78be0, transparent 45%), radial-gradient(ellipse at 25% 75%, #4b6fe0, transparent 55%), linear-gradient(160deg, #1b1648, #5a2d8c 55%, #1a2a6c)'
---
# card
type: custom:temp-range-card
title: Indoor
humidity: false
name_width: 94
stops: [[18, '#1f7fe8'], [20, '#4aa8f0'], [22, '#f5a623'], [24, '#ee4b3a']]
entities:
  - entity: sensor.living_room_temperature
    color: '#1f7fe8'
  - entity: sensor.kitchen_temperature
    color: '#ee4b3a'
  - entity: sensor.bedroom_temperature
    color: '#3fae3a'
card_mod:
  style: |
    ha-card {
      --ha-card-background: #ededed;
      --card-background-color: #ededed;
      --secondary-background-color: #c8c8c8;
      --ha-card-border-width: 0;
      --ha-card-border-radius: 6px;
      --ha-card-box-shadow: 0 0 0 1px rgba(0, 0, 0, .35), 0 14px 30px rgba(0, 0, 0, .55);
      --primary-text-color: #111;
      --secondary-text-color: #555;
      --divider-color: #dcdcdc;
      padding: 0 0 12px;
      font-family: 'Lucida Grande', sans-serif;
    }
    .header {
      position: relative;
      justify-content: center;
      padding: 3px;
      font: 13px/18px 'Lucida Grande', sans-serif;
      text-shadow: 0 1px 0 rgba(255, 255, 255, .6);
      border-bottom: 1px solid #515151;
      background: linear-gradient(#e4e4e4, #cfcfcf 5%, #a7a7a7);
    }
    .header::before {
      content: '';
      position: absolute;
      left: 8px;
      width: 54px;
      height: 14px;
      background:
        radial-gradient(ellipse 4px 2.5px at 7px 3.5px, rgba(255, 255, 255, .95) 20%, transparent) 0 0 / 20px 14px repeat-x,
        radial-gradient(circle at 7px 7px, #f0564c 3px, #d8382f 5px, #8c1d18 5.5px 6px, transparent 6.5px) 0 0 / 20px 14px no-repeat,
        radial-gradient(circle at 7px 7px, #f7bd3e 3px, #e39d17 5px, #8d5f0c 5.5px 6px, transparent 6.5px) 20px 0 / 20px 14px no-repeat,
        radial-gradient(circle at 7px 7px, #7fcc4c 3px, #56a52c 5px, #2f6a14 5.5px 6px, transparent 6.5px) 40px 0 / 20px 14px no-repeat;
    }
    .header .mode {
      position: absolute;
      top: calc(100% + 16px);
      right: 20px;
      text-shadow: none;
    }
    .chart {
      --ha-card-background: #fff;
      --ha-card-border-radius: 0;
      --ha-card-box-shadow: inset 0 0 0 1px #b4b4b4, inset 0 2px 3px rgba(0, 0, 0, .18);
    }
    .bar {
      height: 14px;
      border-radius: 7px;
      background: linear-gradient(#bdbdbd, #f4f4f4 45%, #e2e2e2 50%, #fff);
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .3), 0 1px 0 #fff;
    }
    .tick { display: none; }
    .seg {
      border-radius: 7px;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .35), inset 0 -4px 5px rgba(255, 255, 255, .55);
    }
    .seg::after {
      content: '';
      position: absolute;
      inset: 1px 3px 7px;
      border-radius: 6px 6px 3px 3px;
      background: linear-gradient(rgba(255, 255, 255, .92), rgba(255, 255, 255, .3));
    }
    .dot {
      width: 15px;
      height: 15px;
      margin: -7px 0 0 -7px;
      background:
        radial-gradient(ellipse 5px 3px at 50% 26%, rgba(255, 255, 255, .95) 30%, transparent),
        radial-gradient(circle at 50% 95%, #a5ecff, #2f9df0 55%, #1467cf);
      box-shadow: 0 0 0 1px #0d4a9c, 0 0 0 2px rgba(255, 255, 255, .7), 0 2px 4px rgba(0, 0, 0, .5);
    }
```

<br clear="right">

### Christmas

A string of lights, candy canes and gold baubles. The snow falls slowly and stands still for people who turned animations off; on an old wall tablet it costs some computing time. It is the last part of the CSS: leave it out from the comment on and the card stays without.

<p align="center">
<img width="372" alt="Dark green card with a string of lights, striped bars and gold baubles" src="images/style-christmas.png">
<img width="372" alt="The same card with snow on its upper edge and falling snow" src="images/style-christmas-snow.png">
</p>

<!-- picture: style-christmas.png until=snow -->
<!-- picture: style-christmas-snow.png -->
```yaml
type: custom:temp-range-card
title: Indoor
icon: mdi:pine-tree
humidity: false
stops: [[18, '#4fa8dc'], [20, '#2fa85a'], [22, '#e0302f'], [24, '#b3121d']]
entities:
  - entity: sensor.living_room_temperature
    color: '#ff6a5c'
  - entity: sensor.kitchen_temperature
    color: '#ffd45e'
  - entity: sensor.bedroom_temperature
    color: '#7be0a0'
card_mod:
  style: |
    ha-card {
      --ha-card-background: radial-gradient(circle at 50% 0, #17614a, #0b3326 70%);
      --card-background-color: #0b3326;
      --ha-card-border-color: #c9a24a;
      --ha-card-border-radius: 16px;
      --primary-text-color: #fdf6e3;
      --secondary-text-color: #b9d3c4;
      --secondary-background-color: rgba(0, 0, 0, .3);
      --divider-color: rgba(255, 255, 255, .12);
      position: relative;
    }
    .header {
      position: relative;
      padding-bottom: 22px;
      font: 20px Georgia, serif;
    }
    .header ha-icon { color: #5fcf86; }
    .header::after {
      content: '';
      position: absolute;
      inset: auto 0 4px;
      height: 12px;
      background:
        radial-gradient(circle at 8px 7px, #ff5a4d 3px, rgba(255, 90, 77, .35) 4px, transparent 7px) 0 0 / 64px 12px,
        radial-gradient(circle at 8px 7px, #ffd45e 3px, rgba(255, 212, 94, .35) 4px, transparent 7px) 16px 0 / 64px 12px,
        radial-gradient(circle at 8px 7px, #5fd0ff 3px, rgba(95, 208, 255, .35) 4px, transparent 7px) 32px 0 / 64px 12px,
        radial-gradient(circle at 8px 7px, #7be07b 3px, rgba(123, 224, 123, .35) 4px, transparent 7px) 48px 0 / 64px 12px,
        linear-gradient(#0a261c, #0a261c) 0 3px / 100% 1px no-repeat;
    }
    .chart {
      --ha-card-background: none;
      --ha-card-border-width: 0;
    }
    .bar { height: 12px; border-radius: 6px; }
    .tick { display: none; }
    .seg {
      border-radius: 6px;
      box-shadow: inset 0 -2px 3px rgba(0, 0, 0, .3), inset 0 1px 1px rgba(255, 255, 255, .6);
    }
    .seg::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 6px;
      background: repeating-linear-gradient(115deg, rgba(255, 255, 255, .8) 0 4px, transparent 4px 11px);
    }
    .dot {
      width: 16px;
      height: 16px;
      margin: -8px 0 0 -8px;
      background: radial-gradient(circle at 35% 28%, #fff6d0 8%, #f0c04a 40%, #a87412);
      box-shadow: 0 1px 4px rgba(0, 0, 0, .6);
    }

    /* snow: leave out from here if you want it without */
    .header::before {
      content: '';
      position: absolute;
      inset: 0 0 auto;
      height: 16px;
      background:
        radial-gradient(ellipse 26px 11px at 50% 0, #fff 96%, transparent) 0 0 / 52px 16px,
        radial-gradient(ellipse 17px 15px at 50% 0, #eef6fb 95%, transparent) 21px 0 / 71px 16px;
    }
    ha-card { padding-top: 0; }
    .header { padding-top: 22px; }
    ha-card::after {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      background:
        radial-gradient(circle at 31px 44px, #fff 2px, transparent 3px) 0 0 / 137px 173px,
        radial-gradient(circle at 98px 120px, #fff 1.5px, transparent 2.5px) 0 0 / 211px 149px,
        radial-gradient(circle at 60px 17px, rgba(255, 255, 255, .8) 1.5px, transparent 2.5px) 0 0 / 97px 131px,
        radial-gradient(circle at 22px 88px, rgba(255, 255, 255, .6) 1px, transparent 2px) 0 0 / 83px 109px;
      animation: snow 20s linear infinite;
    }
    @keyframes snow {
      to { background-position: 137px 519px, -211px 447px, 97px 262px, 0 218px; }
    }
    @media (prefers-reduced-motion: reduce) {
      ha-card::after { animation: none; }
    }
```

These class names are part of the card's public side from v0.8 on: like options, they are not renamed.
