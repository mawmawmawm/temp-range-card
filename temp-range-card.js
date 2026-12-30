const VERSION = '1.0.0-beta.3';

const REPO = 'https://github.com/mawmawmawm/temp-range-card';

const PALETTE = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#c2255c', '#e87ba4', '#6250d6',
  '#70adfb', '#b45004', '#0f8b8d', '#9b59b6', '#898781'];
const STOPS_C = [[14, '#1c5cab'], [17, '#3987e5'], [19, '#898781'], [21, '#898781'], [23, '#e66767'], [26, '#c62f2f']];
const HUM_COMFORT = [40, 60];
const humStops = ([a, b]) => [[a - 10, '#d08a2e'], [a, '#898781'], [b, '#898781'], [b + 10, '#3987e5'], [b + 25, '#1c5cab']];
// Other device classes: bar colours, fixed scale ends, default window, icon. Any device class without a profile
// (power, lux, …) gets a plain bar in the row colour; temperature and humidity keep their own paths below.
const PROFILES = {
  battery: { stops: [[15, '#c62f2f'], [22, '#d08a2e'], [30, '#898781']], min: 0, max: 100, hours: 720, icon: 'mdi:battery' },
  carbon_dioxide: { stops: [[1000, '#898781'], [1500, '#d08a2e'], [2000, '#c62f2f']], min: 400, icon: 'mdi:molecule-co2' },
  pm25: { stops: [[15, '#898781'], [25, '#d08a2e'], [35, '#c62f2f']], min: 0, icon: 'mdi:blur' },
};
const REFRESH_MS = 300000;
const RETRY_MS = 30000;
const pause = (fails) => Math.min(REFRESH_MS, RETRY_MS * 2 ** (fails - 1)); // after so many failed statistics requests or charts
const ANSWER_MS = 10000; // the card goes on without an answer that takes longer; it is still used when it comes
const LOST_MS = 900000; // … and until then the same question is not asked again
const PERIOD_MS = 300000; // Home Assistant's short-term statistics: a reading is in them once its five minutes are over …
const HOUR_MS = 3600000; // … or later: readings are kept this long, in case the recorder is behind
const LATE_MS = 900000; // a moment on the chart: this long its statistics can still be missing (5 min for the period, 5 until the card asks again, the rest for a slow recorder)
const CHART_DEFAULTS = { chart_type: 'line', period: '5minute', stat_types: ['mean'], hide_legend: true };

// Activity strip: an optional on/off entity per row (activity_entity), drawn as a line between the chart and its hours.
const ACTIVITY_COLORS = { heat: '#c62f2f', cool: '#1a8cff', on: 'var(--primary-text-color)' }; // heat = the scale's warm end; on = the row's activity_color, else the theme's text colour: readable on dark and light
// icons of the total; anything else: the entity's own icon in that state
const ACTIVITY_ICONS = { heat: 'mdi:fire', cool: 'mdi:snowflake', drying: 'mdi:water-percent', fan: 'mdi:fan', defrosting: 'mdi:snowflake-melt' };
const ACTIVE = { heating: 'heat', preheating: 'heat', cooling: 'cool', on: 'on', open: 'on', opening: 'on', closing: 'on', 'mode heat': 'on', 'mode cool': 'on' };
const ACTIVITY_HOURS = 240; // the recorder keeps states for 10 days by default
const ACTIVITY_OVERLAP = 60000; // later history requests start this long before the last one: the recorder writes with a delay
const NO_STATE = [null, 'unavailable', 'unknown'];
// Home Assistant 2026.11+ lets the card draw into its chart (chart-setup)
const drawsStrip = (hass) => { const [y, m] = String(hass?.config?.version || '').split('.').map(Number); return y > 2026 || (y === 2026 && m >= 11); };
const STRIP = { top: 6, line: 8, gap: 3, rest: 2, pill: 12, inset: 2 }; // px; line = height of a pill and size of a dot, rest = the line between them, inset = border + air around the filling
const stripRoom = (lines) => (lines ? STRIP.top + lines * (STRIP.line + STRIP.gap) : 0);
// climate: what it does (hvac_action); a thermostat without one only says that it is switched on ('mode heat'); anything else: its state
const MODES = { heat: 'heating', cool: 'cooling' };
const isClimate = (id) => !!id?.startsWith('climate.');
const activityState = (id, state, attrs) => (isClimate(id) ? attrs?.hvac_action ?? (own(MODES, state) ? `mode ${state}` : state) : state);
// heat | cool | on, or null while not active; states = the row's activity_state, else the usual ones
const activityKind = (state, states) => {
  const v = states && String(state).startsWith('mode ') ? MODES[state.slice(5)] : state; // activity_state: heat takes the mode's word for it
  return states && !states.includes(String(v).toLowerCase()) ? null : own(ACTIVE, v) ?? (states ? 'on' : null);
};
// a number typed in YAML, also as text; undefined when it is none
const toNumber = (v) => {
  const n = typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
};
// activity_state: one state, "a, b" or a list; unquoted on/off arrive as booleans in YAML dashboards
const activityStates = (r) => {
  const list = [r.activity_state ?? []].flat().flatMap((x) => (x === true ? 'on' : x === false ? 'off' : String(x ?? '').split(',')))
    .map((x) => x.trim().toLowerCase()).filter(Boolean).map((x) => (isClimate(r.activity_entity) && MODES[x]) || x);
  return list.length ? list : null;
};

// the browser's storage: with a value it is written, else read; it can be switched off
const stored = (key, value) => { try { return value ? window.localStorage.setItem(key, value) : window.localStorage.getItem(key); } catch (e) { return null; } };
// a row was picked once in this browser: no more hint that it can be
const TAPPED = 'temp-range-card:tapped';
let picked = false;

const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined);
const num = (s) => { const x = s ? parseFloat(s.state) : NaN; return Number.isFinite(x) ? x : null; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// attributes of anything that works like a button; focus finds it again after a redraw
const button = (focus, say) => `role="button" tabindex="0" data-focus="${esc(focus)}" aria-label="${esc(say)}"`;
const hexRgb = (h) => String(h).slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3').match(/../g).slice(0, 3).map((x) => parseInt(x, 16));
const rgb = (h) => `rgb(${hexRgb(h).join(',')})`;
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
// colours written into inline CSS: hex, names, rgb()/hsl() with numbers, var(--x); anything else (url(), ;, …) is dropped
// Home Assistant's own colour names, as its colour picker writes them; the chart knows them too. It always has a colour for each of them,
// which can be another shade than CSS's colour of that name.
const THEME_COLORS = ['primary', 'accent', 'red', 'pink', 'purple', 'deep-purple', 'indigo', 'blue', 'light-blue', 'cyan', 'teal', 'green', 'light-green', 'lime',
  'yellow', 'amber', 'orange', 'deep-orange', 'brown', 'light-grey', 'grey', 'dark-grey', 'blue-grey', 'black', 'white'];
const cssColor = (c) => (THEME_COLORS.includes(c) ? `var(--${c}-color)` : typeof c === 'string' && (HEX.test(c) || /^[a-z]{3,30}$/i.test(c) || /^(rgb|hsl)a?\([\d\s.,%/]+\)$/i.test(c)
  || /^var\(--[\w-]+\)$/.test(c)) ? c : 'var(--secondary-text-color)');
const validStops = (s) => Array.isArray(s) && s.length > 0 && s.every((p) => Array.isArray(p)
  && ['number', 'string'].includes(typeof p[0]) && String(p[0]).trim() !== '' && Number.isFinite(Number(p[0])) && HEX.test(p[1]));
const colorAt = (stops, v) => {
  const i = stops.findIndex(([at]) => v <= at);
  if (i < 1) return rgb(stops.at(i)[1]); // below the first stop (0) or above the last (-1)
  const [a, from] = stops[i - 1], [b, to] = stops[i], end = hexRgb(to);
  return `rgb(${hexRgb(from).map((c, j) => Math.round(c + ((end[j] - c) * (v - a)) / (b - a))).join(',')})`;
};
// at most n ticks; 3- and 4-digit labels (battery, CO2) get 3 so they fit a narrow column
const MAX_TICKS = 50; // per scale, whatever the config says
const turn = (xs, on) => (on ? xs.reverse() : xs); // what stands left and right on a reversed scale
const tickStep = (span, n = 6) => [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].find((s) => span / s <= n)
  || (span / 5000 <= n ? 5000 : 10 ** Math.ceil(Math.log10(span / n))); // huge scale_max: still at most n ticks
// 5-minute statistics are kept for 10 days by default; longer windows draw daily, past 90 days weekly means (smooth lines)
const chartPeriod = (hours) => (hours <= 240 ? '5minute' : hours <= 2160 ? 'day' : 'week');
const SENSOR_TYPES = ['temperature', 'humidity', ...Object.keys(PROFILES)];
const profile = (kind) => own(PROFILES, kind);
// Numbers as Home Assistant's own cards show them: the user's number format (profile), fixed decimals when given.
const NUMBER_LOCALES = { comma_decimal: ['en-US', 'en'], decimal_comma: ['de', 'es', 'it'], space_comma: ['fr', 'sv', 'cs'], quote_decimal: ['de-CH'], system: undefined };
const numberFormats = new Map();
const formatNum = (v, locale, digits) => {
  const style = locale?.number_format, none = style === 'none';
  const lang = none ? 'en-US' : Object.hasOwn(NUMBER_LOCALES, style) ? NUMBER_LOCALES[style] : locale?.language;
  const opts = { minimumFractionDigits: digits ?? 0, maximumFractionDigits: digits ?? 2, useGrouping: none ? false : undefined };
  const key = JSON.stringify([lang, opts]);
  if (!numberFormats.has(key)) {
    let f;
    try { f = new Intl.NumberFormat(lang, opts); } catch (e) { f = new Intl.NumberFormat('en-US', opts); }
    numberFormats.set(key, f);
  }
  return numberFormats.get(key).format(v);
};
const list = (v) => (v == null ? [] : (Array.isArray(v) ? v : [v]).map(String));
// the entity's own area, else its device's
const areaOf = (hass, id) => {
  const e = hass.entities?.[id];
  return hass.areas?.[e?.area_id || hass.devices?.[e?.device_id]?.area_id];
};
// What an action target reaches: entity_id directly; floor_id, area_id, device_id, label_id indirectly (labels on
// entities, devices and areas; an entity's own area wins over its device's). Like HA, indirect matches skip hidden
// and diagnostic/config entities.
const targetEntities = (hass, t) => {
  const ents = hass.entities || {}, devs = hass.devices || {}, areas = hass.areas || {};
  const labels = new Set(list(t.label_id)), floors = new Set(list(t.floor_id));
  const areaIds = new Set(list(t.area_id)), devIds = new Set(list(t.device_id));
  const tagged = (o) => (o.labels || []).some((l) => labels.has(l));
  for (const [id, a] of Object.entries(areas)) if (floors.has(a.floor_id) || tagged(a)) areaIds.add(id);
  for (const [id, d] of Object.entries(devs)) if (tagged(d)) devIds.add(id);
  const indirect = Object.values(ents).filter((e) => !e.hidden && !e.entity_category
    && (tagged(e) || devIds.has(e.device_id) || areaIds.has(e.area_id || devs[e.device_id]?.area_id))).map((e) => e.entity_id);
  return { direct: list(t.entity_id), indirect };
};

// Texts in Home Assistant's language (the card: hass.language; editor and config errors: <html lang>, which HA sets).
// English is the source, other languages overlay it: missing keys fall back.
const I18N = {
  en: {
    labels: {
      entities: 'Sensors', include: 'Areas, floors, labels or devices', title: 'Title', icon: 'Title icon', hours: 'Time window', sensor_type: 'Sensor type', frame: 'Card background',
      row_label: 'Label', name_width: 'Label width', reading_position: 'Current reading position', sort: 'Order of values', show_min_max: 'Min and max', show_mean: 'Average', decimals: 'Decimals', dot_ring_color: 'Ring colour', bar_height: 'Bar height', row_gap: 'Space between rows', hold_to_hide: 'Hold a row to hide it', hidden_opacity: 'Opacity of hidden rows',
      show_scale: 'Scale under the bars', scale_min: 'Bars from', scale_max: 'Bars to', scale_reverse: 'Reverse the bars',
      show_chart: 'Show chart', min_y_axis: 'Chart from', max_y_axis: 'Chart to', fit_y_data: 'Extend chart to fit data', height: 'Height', period: 'One point per', activity_dot: 'Activity: dot up to',
      humidity: 'Add humidity to temperature rows', chart_mode: 'Chart starts on', humidity_scale_min: 'Bars from', humidity_scale_max: 'Bars to',
    },
    helpers: {
      include: 'All their sensors of one type, added after the list above, also ones you get later. Hidden and diagnostic sensors are left out.',
      sensor_type: 'Default: the first sensor\'s. One type per card.',
      hours: 'Default: 24 h, batteries 30 days (720 h).',
      frame: 'Turn off in a section that has its own background.',
      row_label: 'Default: name. Icons leave the bars more room.',
      name_width: 'Default: 100 px, 24 px with icons only.',
      bar_height: 'Default: 8 px. From 4 (fine) to 16 (bold); dots and humidity bars follow.',
      row_gap: 'Default: 8 px. More gives the rows more room.',
      hold_to_hide: 'Or right-click it. Chart and bars scale to the other rows; a tap brings it back.',
      hidden_opacity: 'Default: 15 %.',
      reading_position: 'Default: at the end.',
      sort: 'Default: as listed. Sorted again every 5 minutes.',
      show_min_max: 'Off: more room for the bar.',
      show_mean: 'Over the time window, marked with Ø on the bar.',
      dot_ring_color: 'Around the dot of the current reading. Default: black, or what the theme sets.',
      decimals: 'Default: as set for the sensor.',
      show_scale: 'The values below the last row.',
      scale_min: 'The lowest value of the bars. Default: from the data.',
      scale_max: 'The highest value of the bars. Default: from the data.',
      scale_reverse: 'High values on the left.',
      show_chart: 'Off: rows only, without the colour marks.',
      min_y_axis: 'The lowest value in the chart. Default: from the data.',
      max_y_axis: 'The highest value in the chart. Default: from the data.',
      fit_y_data: 'Off: curves beyond these values are cut off.',
      height: 'Default: the chart decides. 4 section rows = 248 px.',
      period: 'Default: 5 minutes, past 10 days a day, past 90 days a week.',
      activity_dot: 'Longer times are a pill. Default: 30 min at 24 h, more on longer windows, less on wide cards.',
      humidity: 'Many thermometers and thermostats measure humidity as well: this adds it as a second bar per row, with a °C / % switch on the chart. Not needed for a card of humidity sensors only: add those under Sensors, the ranges below apply there too.',
      chart_mode: 'Default: temperature. Each device remembers the last switch.',
      humidity_scale_min: 'The lowest value of the bars. Default: 30, less if the data is.',
      humidity_scale_max: 'The highest value of the bars. Default: 70, more if the data is.',
      humidity_min: 'The lowest value in the chart. Default: 30.',
      humidity_max: 'The highest value in the chart. Default: 70.',
    },
    fields: {
      entity: ['Sensor'], name: ['Name', 'Default: the sensor name.'], icon: ['Icon', "Shown when the label is an icon. Default: the room's icon."],
      color: ['Colour', 'The colour of the chart line and of the mark or icon in the row. Pick one or type a hex code, e.g. #2a78d6. Default: the next colour of the palette.'],
      activity_note: ['ACTIVITY (optional): a line under the chart shows when something was on. 🔴\u00a0heating, 🔵\u00a0cooling, ⚪\u00a0open or on.'],
      activity_entity: ['Activity', 'A thermostat, window, door or switch, e.g. the radiator in this room.'],
      activity_state: ['Active state', 'Only for entities with other states, e.g. running. Several: separated by commas.'],
      activity_color: ['Activity colour', 'For open or on, instead of the text colour. Heating stays red, cooling blue.'],
      activity_ignore: ['Ignore shorter than', 'Shorter times are neither drawn nor counted. Default: every time shows.'],
      humidity_note: ['HUMIDITY WITH TEMPERATURE: a second bar in the row.'],
      humidity_entity: ['Humidity sensor', 'Default: the one of the same device.'], humidity: ['Add humidity'],
      min_max_note: ["MIN AND MAX (optional): the card takes both from Home Assistant's statistics. Fill these in only if you have your own sensors for them."],
      min_entity: ['Min sensor'], max_entity: ['Max sensor'],
    },
    options: {
      temperature: 'Temperature', humidity: 'Humidity', battery: 'Battery', carbon_dioxide: 'CO2', pm25: 'PM2.5', name: 'Name', icon: 'Icon', both: 'Icon and name',
      end: 'At the end', start: 'Next to the name', lowest: 'Lowest first', highest: 'Highest first', '5minute': '5 minutes', hour: 'Hour', day: 'Day', week: 'Week', month: 'Month',
    },
    titles: { auto: 'Add sensors by area, floor or label', card: 'Card', rows: 'Rows', chart: 'Chart', humidity: 'Humidity with temperature' },
    types: { temperature: 'temperature', humidity: 'humidity', battery: 'battery', carbon_dioxide: 'CO2', pm25: 'PM2.5' },
    text: {
      warn: '{names}: not a {type} sensor. One sensor type per card (sensor_type).',
      units: '{names}: not in {unit}. One unit per card.',
      none: 'No sensors match include.',
      empty: 'No sensors.',
      no_stats: '{names}: no min and max, the sensor has no state_class.',
      tap_name: 'Tap a name for its times',
      tap_icon: 'Tap an icon for its times',
      humidity: 'Humidity',
      row: '{name}: {now}, min {min}, max {max}',
      mean: 'average {mean}',
      hidden: 'hidden',
      chart: 'Chart',
      all_rooms: 'All rooms',
      heat: 'Heating',
      cool: 'Cooling',
      on: 'On',
      active: 'Active',
      err_include: 'include: areas, floors, labels, devices or entities, e.g. include: { floor_id: upstairs }',
      err_entities: 'entities: list at least one sensor, or set include',
      err_sensor_type: 'sensor_type: one of {list}',
      err_stops: "stops: a list of [value, '#hex colour'] pairs, e.g. [[14, '#1c5cab'], [26, '#c62f2f']]",
      err_entity: 'entities[{i}]: entity is required',
      err_bare: 'The visual editor needs each sensor as "- entity: sensor.x" instead of "- sensor.x"',
      err_chart: 'The visual editor needs "show_chart: false" instead of "chart: false"',
      picker_name: 'Temperature Range Card*',
      picker_description: 'All rooms on one scale: a chart, and per room a bar from min to max with the current reading. *Also for humidity, battery, CO2, PM2.5 and other sensors.',
    },
  },
  de: {
    labels: {
      entities: 'Sensoren', include: 'Bereiche, Etagen, Labels oder Geräte', title: 'Titel', icon: 'Titelsymbol', hours: 'Zeitraum', sensor_type: 'Sensortyp', frame: 'Kartenhintergrund',
      row_label: 'Beschriftung', name_width: 'Breite der Beschriftung', reading_position: 'Position aktueller Wert', sort: 'Reihenfolge der Werte', show_min_max: 'Min und Max', show_mean: 'Durchschnitt', decimals: 'Nachkommastellen', dot_ring_color: 'Ringfarbe', bar_height: 'Balkenhöhe', row_gap: 'Abstand der Zeilen', hold_to_hide: 'Zeile halten blendet sie aus', hidden_opacity: 'Deckkraft ausgeblendeter Zeilen',
      show_scale: 'Skala unter den Balken', scale_min: 'Balken von', scale_max: 'Balken bis', scale_reverse: 'Balken umkehren',
      show_chart: 'Diagramm zeigen', min_y_axis: 'Diagramm von', max_y_axis: 'Diagramm bis', fit_y_data: 'An Daten anpassen', height: 'Höhe', period: 'Ein Punkt pro', activity_dot: 'Aktivität: Punkt bis',
      humidity: 'Luftfeuchtigkeit in Temperatur-Zeilen', chart_mode: 'Diagramm startet mit', humidity_scale_min: 'Balken von', humidity_scale_max: 'Balken bis',
    },
    helpers: {
      include: 'Alle ihre Sensoren eines Typs, nach der Liste oben, auch später hinzugefügte. Ausgeblendete und Diagnosesensoren bleiben draußen.',
      sensor_type: 'Standard: der des ersten Sensors. Ein Typ pro Karte.',
      hours: 'Standard: 24 h, Batterien 30 Tage (720 h).',
      frame: 'Ausschalten in einem Abschnitt mit eigenem Hintergrund.',
      row_label: 'Standard: Name. Symbole lassen den Balken mehr Platz.',
      name_width: 'Standard: 100 px, 24 px nur mit Symbolen.',
      bar_height: 'Standard: 8 px. Von 4 (fein) bis 16 (kräftig); Punkte und Feuchtebalken richten sich danach.',
      row_gap: 'Standard: 8 px. Mehr gibt den Zeilen mehr Luft.',
      hold_to_hide: 'Oder Rechtsklick. Diagramm und Balken passen sich den anderen Zeilen an; Antippen holt sie zurück.',
      hidden_opacity: 'Standard: 15 %.',
      reading_position: 'Standard: am Ende.',
      sort: 'Standard: wie in der Liste. Alle 5 Minuten neu sortiert.',
      show_min_max: 'Aus: mehr Platz für den Balken.',
      show_mean: 'Über den Zeitraum, mit Ø am Balken markiert.',
      dot_ring_color: 'Um den Punkt des aktuellen Werts. Standard: Schwarz oder was das Theme vorgibt.',
      decimals: 'Standard: wie beim Sensor eingestellt.',
      show_scale: 'Werte unter der letzten Zeile.',
      scale_min: 'Kleinster Wert der Balken. Standard: aus den Daten.',
      scale_max: 'Größter Wert der Balken. Standard: aus den Daten.',
      scale_reverse: 'Hohe Werte links.',
      show_chart: 'Aus: nur Zeilen, ohne Farbmarken.',
      min_y_axis: 'Kleinster Wert im Diagramm. Standard: aus den Daten.',
      max_y_axis: 'Größter Wert im Diagramm. Standard: aus den Daten.',
      fit_y_data: 'Aus: Kurven jenseits dieser Werte werden abgeschnitten.',
      height: 'Standard: das Diagramm entscheidet. 4 Abschnittszeilen = 248 px.',
      period: 'Standard: 5 Minuten, ab 10 Tagen ein Tag, ab 90 Tagen eine Woche.',
      activity_dot: 'Längere Zeiten sind eine Pille. Standard: 30 min bei 24 h, bei längeren Zeiträumen mehr, auf breiten Karten weniger.',
      humidity: 'Viele Thermometer und Thermostate messen auch Luftfeuchtigkeit: hier kommt sie als zweiter Balken pro Zeile dazu, mit einem °C / %-Schalter am Diagramm. Nicht nötig für eine Karte nur mit Feuchtesensoren: die gehören unter Sensoren, die Bereiche unten gelten auch dort.',
      chart_mode: 'Standard: Temperatur. Jedes Gerät merkt sich die letzte Wahl.',
      humidity_scale_min: 'Kleinster Wert der Balken. Standard: 30, bei niedrigeren Daten weniger.',
      humidity_scale_max: 'Größter Wert der Balken. Standard: 70, bei höheren Daten mehr.',
      humidity_min: 'Kleinster Wert im Diagramm. Standard: 30.',
      humidity_max: 'Größter Wert im Diagramm. Standard: 70.',
    },
    fields: {
      entity: ['Sensor'], name: ['Name', 'Standard: der Sensorname.'], icon: ['Symbol', 'Wenn die Beschriftung ein Symbol ist. Standard: das Symbol des Raums.'],
      color: ['Farbe', 'Die Farbe der Diagrammlinie und der Marke oder des Symbols in der Zeile. Auswählen oder Hex-Code eingeben, z. B. #2a78d6. Standard: die nächste Farbe der Palette.'],
      activity_note: ['AKTIVITÄT (optional): Eine Linie unter dem Diagramm zeigt, wann etwas an war. 🔴\u00a0heizt, 🔵\u00a0kühlt, ⚪\u00a0offen oder an.'],
      activity_entity: ['Aktivität', 'Thermostat, Fenster, Tür oder Schalter, z. B. der Heizkörper in diesem Raum.'],
      activity_state: ['Aktiver Zustand', 'Nur für Entitäten mit anderen Zuständen, z. B. running. Mehrere mit Komma trennen.'],
      activity_color: ['Aktivitätsfarbe', 'Für offen oder an, statt der Textfarbe. Heizen bleibt rot, Kühlen blau.'],
      activity_ignore: ['Ignorieren unter', 'Kürzere Zeiten werden weder gezeichnet noch gezählt. Standard: Jede Zeit erscheint.'],
      humidity_note: ['LUFTFEUCHTIGKEIT ZUR TEMPERATUR: ein zweiter Balken in der Zeile.'],
      humidity_entity: ['Feuchtesensor', 'Standard: der desselben Geräts.'], humidity: ['Luftfeuchtigkeit dazu'],
      min_max_note: ['MIN UND MAX (optional): Die Karte nimmt beide aus der Statistik von Home Assistant. Nur ausfüllen, wenn du eigene Sensoren dafür hast.'],
      min_entity: ['Min-Sensor'], max_entity: ['Max-Sensor'],
    },
    options: {
      temperature: 'Temperatur', humidity: 'Luftfeuchtigkeit', battery: 'Batterie', name: 'Name', icon: 'Symbol', both: 'Symbol und Name', end: 'Am Ende', start: 'Neben dem Namen',
      lowest: 'Niedrigster zuerst', highest: 'Höchster zuerst', '5minute': '5 Minuten', hour: 'Stunde', day: 'Tag', week: 'Woche', month: 'Monat',
    },
    titles: { auto: 'Sensoren nach Bereich, Etage oder Label', card: 'Karte', rows: 'Zeilen', chart: 'Diagramm', humidity: 'Luftfeuchtigkeit zur Temperatur' },
    types: { temperature: 'Temperatur', humidity: 'Luftfeuchtigkeit', battery: 'Batterie' },
    text: {
      warn: '{names}: kein Sensor vom Typ {type}. Ein Sensortyp pro Karte (sensor_type).',
      units: '{names}: nicht in {unit}. Eine Einheit pro Karte.',
      none: 'Keine Sensoren passen zu include.',
      empty: 'Keine Sensoren.',
      no_stats: '{names}: kein Min. und Max., dem Sensor fehlt state_class.',
      tap_name: 'Namen antippen für die Zeiten',
      tap_icon: 'Symbol antippen für die Zeiten',
      humidity: 'Luftfeuchtigkeit',
      row: '{name}: {now}, Min. {min}, Max. {max}',
      mean: 'Durchschnitt {mean}',
      hidden: 'ausgeblendet',
      chart: 'Diagramm',
      all_rooms: 'Alle Räume',
      heat: 'Heizen',
      cool: 'Kühlen',
      on: 'An',
      active: 'Aktiv',
      err_include: 'include: Bereiche, Etagen, Labels, Geräte oder Entitäten, z. B. include: { floor_id: upstairs }',
      err_entities: 'entities: mindestens einen Sensor angeben oder include setzen',
      err_sensor_type: 'sensor_type: einer von {list}',
      err_stops: "stops: eine Liste von [Wert, '#Hex-Farbe']-Paaren, z. B. [[14, '#1c5cab'], [26, '#c62f2f']]",
      err_entity: 'entities[{i}]: entity fehlt',
      err_bare: 'Der visuelle Editor braucht jeden Sensor als "- entity: sensor.x" statt "- sensor.x"',
      err_chart: 'Der visuelle Editor braucht "show_chart: false" statt "chart: false"',
      picker_description: 'Alle Räume auf einer Skala: ein Diagramm und pro Raum ein Balken von Min bis Max mit dem aktuellen Wert. *Auch für Luftfeuchtigkeit, Batterie, CO2, PM2.5 und andere Sensoren.',
    },
  },
};
const langOf = (l) => {
  const x = String(l || globalThis.document?.documentElement?.lang || 'en').split('-')[0].toLowerCase();
  return Object.hasOwn(I18N, x) ? x : 'en';
};
const tx = (l, sec, k, vars) => {
  const v = own(I18N[langOf(l)][sec], k) ?? own(I18N.en[sec], k);
  return typeof v === 'string' && vars ? v.replace(/\{(\w+)\}/g, (_, n) => vars[n]) : v;
};
// The editor in language l, only Home Assistant's own form elements: the sensors, then groups that fold out (Card is open).
// The sensor dialog is a flat list of fields in Home Assistant: *_note are lines of text between them (constant selector, not saved),
// color_field shows a set colour in the list (Home Assistant 2027.1+, ignored before).
// visible (Home Assistant 2026.10+, ignored before) goes by the field's name, so never on a nameless grid: it would hide them all.
// No `flatten` for names: older versions would write the group into the config.
const formSchema = (l) => {
  const field = (name, selector, dflt) => ({ name, selector, ...(dflt === undefined ? {} : { default: dflt }) });
  const text = { text: {} }, bool = { boolean: {} }, sensor = { entity: { filter: { domain: 'sensor' } } };
  const box = (extra) => ({ number: { mode: 'box', ...extra } });
  const px = (min, max) => box({ min, max, unit_of_measurement: 'px' }), percent = box({ min: 0, max: 100, unit_of_measurement: '%' });
  const choice = (...values) => ({ select: { mode: 'dropdown', options: values.map((value) => ({ value, label: tx(l, 'options', value) })) } });
  const grid = (name, ...schema) => ({ type: 'grid', name, schema });
  const fold = (title, icon, ...schema) => ({ type: 'expandable', name: '', title: tx(l, 'titles', title), icon, schema });
  const ifChart = (item) => ({ ...item, visible: { field: 'show_chart', operator: 'not_eq', value: false } }), colour = { ui_color: {} }, axis = box({ step: 'any', unit_of_measurement: '%' });
  const note = { constant: {} };
  const rowFields = {
    entity: { required: true, selector: sensor }, name: text, icon: { icon: {} }, color: colour,
    activity_note: note, activity_entity: { entity: {} }, activity_state: text, activity_color: colour,
    activity_ignore: box({ min: 0, max: 1440, step: 'any', unit_of_measurement: 'min' }),
    humidity_note: note, humidity: { default: true, selector: bool }, humidity_entity: { entity: { filter: { domain: 'sensor', device_class: 'humidity' } } },
    min_max_note: note, min_entity: sensor, max_entity: sensor,
  };
  const fields = Object.fromEntries(Object.entries(rowFields).map(([k, f]) => {
    const [label, description] = tx(l, 'fields', k);
    if (f === note) return [k, { selector: { constant: { value: '', label } } }];
    return [k, { label, ...(description ? { description } : {}), ...(f.selector ? f : { selector: f }) }];
  }));
  return [
    field('entities', { object: { multiple: true, reorder: true, label_field: 'entity', description_field: 'name', color_field: 'color', fields } }),
    fold('auto', 'mdi:home-plus', field('include', { target: { entity: { domain: 'sensor' } } }), field('sensor_type', choice(...SENSOR_TYPES))),
    { ...fold('card', 'mdi:card-text-outline', grid('', field('title', text), field('icon', { icon: {} }),
      field('hours', box({ min: 1, max: 8760, unit_of_measurement: 'h' })), field('frame', bool, true))), expanded: true },
    fold('rows', 'mdi:view-list', grid('', field('row_label', choice('name', 'icon', 'both'), 'name'), field('name_width', px(16, 300)),
      field('reading_position', choice('end', 'start'), 'end'), field('sort', choice('lowest', 'highest')),
      field('show_min_max', bool, true), field('show_mean', bool, false),
      field('show_scale', bool, true), field('scale_reverse', bool, false),
      field('scale_min', box({ step: 1 })), field('scale_max', box({ step: 1 })), field('decimals', box({ min: 0, max: 2 })), field('dot_ring_color', colour), field('bar_height', px(4, 16)), field('row_gap', px(0, 30)),
      field('hold_to_hide', bool, true), field('hidden_opacity', percent))),
    // several grids for the one chart object: activity_dot, which is not in it, sits next to fit_y_data
    fold('chart', 'mdi:chart-line', field('show_chart', bool, true),
      ifChart(grid('chart', field('min_y_axis', box({ step: 'any' })), field('max_y_axis', box({ step: 'any' })))),
      grid('', ifChart(grid('chart', field('fit_y_data', bool, false))), ifChart(field('activity_dot', box({ min: 0, max: 1440, unit_of_measurement: 'min' })))),
      ifChart(grid('chart', field('height', px(80, 1000)), field('period', choice('5minute', 'hour', 'day', 'week', 'month'))))),
    fold('humidity', 'mdi:water-percent', field('humidity', bool, true), grid('', field('humidity_scale_min', percent), field('humidity_scale_max', percent)),
      grid('humidity_chart', { ...field('min_y_axis', axis, 30), help: 'humidity_min' }, { ...field('max_y_axis', axis, 70), help: 'humidity_max' }),
      grid('', grid('humidity_chart', field('fit_y_data', bool, true)), field('chart_mode', choice('temperature', 'humidity'), 'temperature'))),
  ];
};

// Theme variables (README → Theme): --trc-dry-color, --trc-wet-color, --trc-dot-color, --trc-dot-ring-color; everything else
// uses Home Assistant's own (--primary-color, --divider-color, …). Bar colours are computed from stops, so `stops` sets those.
// the rows' columns: name, bar, min or max, current reading
const [NAME, BAR, END, NOW] = ['minmax(0, var(--trc-name-width, 100px))', 'minmax(48px, 1fr)', 'minmax(4ch, auto)', 'minmax(6ch, auto)'];
const STYLE = `
  ha-card { padding: 8px 0 12px; overflow: hidden; }
  .header { padding: 8px 12px 4px; font-size: 16px; font-weight: 500; display: flex; align-items: center; gap: 8px; color: var(--primary-text-color); }
  .header ha-icon { --mdc-icon-size: 20px; color: var(--secondary-text-color); }
  .chartbox { position: relative; }
  .chart:empty { display: none; }
  .chart { padding: 8px 12px 4px; }
  .mode { display: none; border: 1px solid var(--divider-color); border-radius: 12px; overflow: hidden; background: var(--card-background-color, var(--ha-card-background)); z-index: 1; }
  .mode.on { display: flex; }
  .chartbox > .mode { position: absolute; top: 16px; right: 20px; }
  .header .mode { margin-left: auto; }
  .hit { position: absolute; display: none; cursor: pointer; touch-action: pan-y; -webkit-tap-highlight-color: transparent; }
  .total { position: absolute; width: max-content; display: flex; gap: 12px; pointer-events: none; white-space: nowrap; font-size: 12px; font-weight: 500; line-height: 16px; color: var(--primary-text-color); }
  .total:empty, .past .total { display: none; }
  .moment { position: absolute; z-index: 2; transform: translateX(-50%); padding: 1px 8px; border-radius: 9px; font-size: 12px; font-weight: 600; line-height: 16px; white-space: nowrap; pointer-events: none; background: var(--primary-text-color); color: var(--card-background-color, #fff); }
  .chartbox:not(.past) .moment { display: none; }
  .total > span { display: flex; align-items: center; gap: 4px; }
  .total.short .word { display: none; }
  .total .hint { font-weight: 400; color: var(--secondary-text-color); }
  .total ha-icon, .total ha-state-icon { --mdc-icon-size: 16px; width: 16px; height: 16px; display: block; }
  .mode button { all: unset; cursor: pointer; padding: 2px 10px; font-size: 12px; font-weight: 500; line-height: 18px; color: var(--secondary-text-color); }
  .mode button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; border-radius: 12px; }
  .name[tabindex]:focus-visible, .hnow[tabindex]:focus-visible, .val[tabindex]:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; border-radius: 4px; }
  .mode button[aria-pressed="true"] { background: var(--primary-color); color: var(--text-primary-color, #fff); }
  .rows { display: grid; grid-template-columns: ${NAME} ${END} ${BAR} ${END} ${NOW};
    column-gap: max(6px, var(--_dot) * 0.75); row-gap: var(--trc-row-gap, var(--_gap, 8px)); align-items: center; padding: 12px 12px 0; font-size: 13px;
    /* everything in a bar follows its height: the humidity bar is half of it, a dot half of its bar and 4 px, the ring a quarter of the dot */
    --_bar: var(--trc-bar-height, 8px); --_hbar: calc(var(--_bar) / 2); --_dot: calc(var(--_bar) / 2 + 4px); --_hdot: calc(var(--_hbar) / 2 + 4px); }
  .rows.loading { visibility: hidden; }
  .row { display: contents; cursor: pointer; }
  .name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; color: var(--primary-text-color); }
  .name.ic { display: flex; align-items: center; gap: 6px; }
  .name.ic ha-icon { --mdc-icon-size: 18px; flex: none; }
  .name.ic span { overflow: hidden; text-overflow: ellipsis; }
  .sw { display: inline-block; width: 10px; height: 3px; border-radius: 2px; margin-right: 6px; vertical-align: middle; }
  .mn, .mx, .now { white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--secondary-text-color); }
  .mn, .now, .flip .mx { text-align: right; }
  .flip .mn { text-align: left; }
  .now { font-size: 15px; font-weight: 600; color: var(--primary-text-color); }
  .bar { position: relative; height: var(--_bar); border-radius: calc(var(--_bar) / 2); background: var(--secondary-background-color); }
  .tick { position: absolute; top: 0; bottom: 0; width: 1px; margin-left: -0.5px; }
  :where(.tick:not(.end)) { background: var(--divider-color); } /* none in the bar's round ends; a look that colours .tick has them all */
  .seg { position: absolute; top: 0; bottom: 0; border-radius: calc(var(--_bar) / 2); }
  .dot { position: absolute; top: 50%; width: var(--_dot); height: var(--_dot); margin: calc(var(--_dot) / -2) 0 0 calc(var(--_dot) / -2); border-radius: 50%;
    background: var(--trc-dot-color, #fff); box-shadow: 0 0 0 calc(var(--_dot) / 4) var(--trc-dot-ring-color, #000); }
  /* off the scale: half a dot and a triangle to where the reading would be, whatever size a look gives the dot */
  .dot.out { background: none; box-shadow: none; }
  .dot svg { position: absolute; left: 50%; top: 50%; width: calc(var(--_dot) * 2); height: calc(var(--_dot) * 2); margin: calc(var(--_dot) * -1) 0 0 calc(var(--_dot) * -1); overflow: visible; fill: var(--trc-dot-color, #fff); stroke: var(--trc-dot-ring-color, #000); stroke-width: 4; stroke-linejoin: round; paint-order: stroke; }
  .hbar .dot svg { width: calc(var(--_hdot) * 2); height: calc(var(--_hdot) * 2); margin: calc(var(--_hdot) * -1) 0 0 calc(var(--_hdot) * -1); }
  .dot.right svg { transform: scaleX(-1); }
  .mean { position: absolute; bottom: 100%; width: 0; font-size: 10px; line-height: 10px; white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--secondary-text-color); }
  .mean::before { content: ''; position: absolute; bottom: 0; left: -4.5px; width: 9px; height: 6px; background: currentColor; clip-path: polygon(0 0, 100% 0, 50% 100%); }
  .mean span { position: absolute; bottom: 2px; left: 7px; }
  .mean.left span { left: auto; right: 7px; }
  .hbar .mean { bottom: auto; top: 100%; }
  .hbar .mean::before { bottom: auto; top: 0; transform: scaleY(-1); }
  .hbar .mean span { bottom: auto; top: 2px; }
  .rows.hum.means .axis:not(.haxis) { margin-top: -2px; }
  .rows.hum.means { --_gap: max(8px, var(--_bar) * 1.5 - 10px); } /* from 13 px on the averages would run into the bars of the row above */
  .axis { grid-column: 3; position: relative; height: 14px; font-size: 11px; color: var(--secondary-text-color); margin-top: -6px; }
  .axis span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
  .bars { display: flex; flex-direction: column; gap: 5px; }
  .hbar { position: relative; height: var(--_hbar); border-radius: calc(var(--_hbar) / 2); background: var(--secondary-background-color); }
  .bar.none, .hbar.none { visibility: hidden; }
  .hbar .band, .bar .band { position: absolute; top: -1px; bottom: -1px; margin-left: -0.5px; padding-right: 1px; background: var(--divider-color); } /* as far as the ticks at its ends */
  .band.first { margin-left: 0; border-radius: calc(var(--_bar) / 2) 0 0 calc(var(--_bar) / 2); }
  .band.last { padding-right: 0; border-radius: 0 calc(var(--_bar) / 2) calc(var(--_bar) / 2) 0; }
  .band.first.last { border-radius: calc(var(--_bar) / 2); }
  .hbar .seg { border-radius: calc(var(--_hbar) / 2); }
  .hbar .dot { width: var(--_hdot); height: var(--_hdot); margin: calc(var(--_hdot) / -2) 0 0 calc(var(--_hdot) / -2); box-shadow: 0 0 0 calc(var(--_hdot) / 4) var(--trc-dot-ring-color, #000); }
  .rows.hum .now { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.15; }
  .hnow { font-size: 11px; font-weight: 400; color: var(--secondary-text-color); }
  .hnow.dry, .now.dry { color: var(--trc-dry-color, #d08a2e); }
  .hnow.wet, .now.wet { color: var(--trc-wet-color, #3987e5); }
  .rows.picked .row:not(.me) > * { opacity: 0.55; }
  .rows .row.off.off.off > * { opacity: var(--trc-hidden-opacity, 0.15); }
  .hold .rows { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
  .warn { grid-column: 1 / -1; font-size: 12px; color: var(--secondary-text-color); }
  .axis.haxis { margin-top: -10px; }
  .rows.start { grid-template-columns: ${NAME} ${NOW} ${END} ${BAR} ${END}; }
  .rows.start .axis { grid-column: 4; }
  .rows.start .now { padding-right: 4px; }
  .rows.bare { grid-template-columns: ${NAME} ${BAR} ${NOW}; }
  .rows.bare .axis { grid-column: 2; }
  .rows.bare.start { grid-template-columns: ${NAME} ${NOW} ${BAR}; padding-right: 20px; } /* the scale's last label is wider than the bar's end */
  .rows.bare.start .axis { grid-column: 3; }
  ha-card.frameless { background: none; border: none; box-shadow: none; border-radius: 0; padding: 0 0 4px; }
  .frameless .header, .frameless .chart { padding-left: 0; padding-right: 0; }
  .frameless .chart { padding-top: 0; }
  .frameless .chartbox > .mode { top: 8px; right: 8px; }
`;

// The temperature sensors, and up to eight rooms with one of them each, named after the room (as the Overview does). first = the
// sensor its room gets, and that room is among the eight
const perRoom = (h, first) => {
  const states = h.states || {}, byArea = new Map();
  const ids = Object.keys(states).filter((id) => {
    const a = states[id].attributes, e = h.entities?.[id];
    return id.startsWith('sensor.') && a.device_class === 'temperature' && a.state_class === 'measurement' && !e?.hidden && !e?.entity_category;
  });
  for (const id of ids) {
    const area = areaOf(h, id);
    if (area && (id === first || !byArea.has(area))) byArea.set(area, id);
  }
  const rooms = [...byArea].sort(([a], [b]) => String(a.name).localeCompare(String(b.name))).map(([{ name }, entity]) => ({ entity, name }));
  const at = rooms.findIndex((x) => x.entity === first);
  if (at > 7) rooms.splice(7, at - 7);
  return { ids, rooms: rooms.slice(0, 8) };
};

const TAP_MS = 5000; // how long a tap on the chart shows its moment
const HOLD_MS = 500, HOLD_PX = 10; // hold a row to hide it; a finger that moves further scrolls
const OUT = '<svg viewBox="-8 -8 16 16"><path d="M-4 0L1-4A4 4 0 0 1 1 4Z"/></svg>'; // pointing left; no wider to the outside than the dot
const plotOf = (ec) => ec.getModel?.().getComponent?.('grid')?.coordinateSystem?.getRect?.(); // not a public part of ECharts: without it the chart stays as it is

class TempRangeCard extends HTMLElement {
  _token = 0; // changes with the rows: answers to older requests are dropped
  _hidden = new Set(); // sensors of the rows that are hidden for a while

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  // a card text in Home Assistant's language
  _text(key, vars) {
    return tx(this._hass?.language || this._hass?.locale?.language, 'text', key, vars);
  }

  static getConfigForm() {
    const l = langOf();
    return {
      schema: formSchema(l),
      assertConfig: (config) => {
        if ((config.entities || []).some((e) => typeof e === 'string')) throw new Error(tx(l, 'text', 'err_bare'));
        if (config.chart === false) throw new Error(tx(l, 'text', 'err_chart'));
      },
      computeLabel: (schema) => tx(l, 'labels', schema.name),
      computeHelper: (schema) => tx(l, 'helpers', schema.help || schema.name),
    };
  }

  static getStubConfig(hass) {
    const { ids, rooms } = perRoom(hass || {}), entities = rooms.length ? rooms : ids.slice(0, 3).map((entity) => ({ entity }));
    return { entities: entities.length ? entities : [{ entity: 'sensor.temperature' }] };
  }

  setConfig(config) {
    const fail = (key, vars) => { throw new Error(this._text(key, vars)); };
    const inc = config?.include;
    if (inc != null && (typeof inc !== 'object' || Array.isArray(inc))) fail('err_include');
    if (!config || !Array.isArray(config.entities ?? (inc == null ? null : []))) fail('err_entities'); // an empty list is fine: auto-entities starts with one
    if (config.sensor_type != null && !SENSOR_TYPES.includes(config.sensor_type)) fail('err_sensor_type', { list: SENSOR_TYPES.join(', ') });
    if (config.stops != null && !validStops(config.stops)) fail('err_stops');
    this._explicit = (config.entities || []).map((e, i) => {
      const o = typeof e === 'string' ? { entity: e } : { ...e };
      if (!o.entity) fail('err_entity', { i });
      o.color ||= PALETTE[i % PALETTE.length];
      o.hum = null;
      o.activity_entity = String(o.activity_entity ?? '').includes('.') ? String(o.activity_entity) : undefined;
      o.activeStates = activityStates(o);
      o.activity_ignore = toNumber(o.activity_ignore) ?? 0;
      return o;
    });
    this._rows = this._explicit;
    this._kind = config.sensor_type || 'temperature';
    this._config = { chart: true, show_scale: true, humidity: true, row_label: 'name', ...config };
    const width = Number(config.name_width);
    this._config.name_width = width > 0 && width < Infinity ? width : this._config.row_label === 'icon' ? 24 : 100;
    const faded = toNumber(config.hidden_opacity);
    this._config.hidden_opacity = faded >= 0 && faded <= 100 ? faded : undefined;
    this._hidden.clear();
    const gap = toNumber(config.row_gap);
    this._config.row_gap = gap >= 0 ? Math.min(gap, 200) : undefined;
    const bar = toNumber(config.bar_height);
    this._config.bar_height = bar > 0 ? Math.min(Math.max(bar, 4), 16) : undefined;
    // numbers typed in YAML (the editor limits them): unusable values fall back to the default instead of breaking the card
    for (const k of ['scale_min', 'scale_max', 'humidity_scale_min', 'humidity_scale_max', 'hours', 'decimals', 'activity_dot']) {
      const v = config[k];
      if (v == null) continue;
      const n = toNumber(v);
      this._config[k] = k !== 'hours' || n > 0 ? n : undefined;
    }
    for (const k of ['', 'humidity_']) { // equal or the wrong way round: from the data
      const lo = `${k}scale_min`, hi = `${k}scale_max`;
      if (this._config[lo] >= this._config[hi]) this._config[lo] = this._config[hi] = undefined;
    }
    const [dry, wet, ...more] = [].concat(config.humidity_comfort).map(toNumber);
    this._config.humidity_comfort = dry >= 0 && dry < wet && wet <= 100 && !more.length ? [dry, wet] : HUM_COMFORT;
    if (config.stops) this._config.stops = [...config.stops].sort(([a], [b]) => a - b); // the same value twice stays as listed: a hard edge
    if (this._config.decimals != null) this._config.decimals = Math.min(20, Math.max(0, Math.trunc(this._config.decimals)));
    this._config.chartOn = config.chart !== false && config.show_chart !== false;
    this._stats = {};
    this._live = {}; // per sensor: lowest and highest reading of the last few periods
    this._units = {}; // per sensor: the unit these two are in
    this._fails = 0; // statistics requests in a row
    this._resolvedFor = null;
    this._modeKey = `temp-range-card:mode:${config.title || ''}:${this._explicit.map((r) => r.entity).join(',')}${inc != null ? `:${JSON.stringify(inc)}` : ''}`;
    const saved = stored(this._modeKey);
    this._wantMode = ['hum', 'temp'].includes(saved) ? saved : config.chart_mode === 'humidity' ? 'hum' : 'temp';
    this._html = null;
    this._build();
    this._resetData();
    if (this._hass) this.hass = this._hass;
  }

  set hass(hass) {
    const { language, locale } = this._hass || {}, speaks = this._hass && (language !== hass.language || locale !== hass.locale);
    this._hass = hass;
    if (!this._config) return;
    this._resolve(hass);
    const chart = this._charts[this._mode];
    if (chart) chart.hass = hass;
    else if (this._config.chartOn && !this._chartPending[this._mode] && !(Date.now() < this._chartFails[this._mode]?.next)) this._makeChart(this._mode);
    this._update();
    if (this._liveActivity() || speaks) this._showActivity(); // another language or number format: do not wait for a reading
  }

  connectedCallback() {
    this._timer = setInterval(() => this._update(), 60000);
    this._resize?.observe(this._rowsEl);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    this._resize?.disconnect();
  }

  getCardSize() {
    const per = this._rows?.some((r) => r.hum) ? 0.9 : 0.7;
    return (this._config?.chartOn ? 5 : 0) + Math.ceil((this._rows?.length || 0) * per) + 1;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: 'auto' };
  }

  _build() {
    const c = this._config, root = this.shadowRoot;
    const mode = `<div class="mode" role="group" aria-label="${esc(this._text('chart'))}"><button data-mode="temp" aria-pressed="true">°C</button><button data-mode="hum" aria-pressed="false">%</button></div>`;
    const header = c.title ? `<div class="header">${c.icon ? `<ha-icon icon="${esc(c.icon)}"></ha-icon>` : ''}${esc(c.title)}${mode}</div>` : '';
    const mods = [...root.children].filter((el) => el.localName === 'card-mod'); // card-mod's own element: it is added once, a new config keeps it
    root.innerHTML = `<style>${STYLE}</style><ha-card class="${[c.frame === false && 'frameless', c.hold_to_hide !== false && 'hold'].filter(Boolean).join(' ')}">${header}`
      + `<div class="chartbox"><div class="chart"></div>${header ? '' : mode}<div class="hit" aria-hidden="true"></div><div class="total" aria-hidden="true"></div><div class="moment" aria-hidden="true"></div></div>`
      + `<div class="rows" style="--trc-name-width:${c.name_width}px${c.hidden_opacity === undefined ? '' : `;--trc-hidden-opacity:${c.hidden_opacity / 100}`}${c.row_gap === undefined ? '' : `;--trc-row-gap:${c.row_gap}px`}${c.bar_height === undefined ? '' : `;--trc-bar-height:${c.bar_height}px`}${c.dot_ring_color ? `;--trc-dot-ring-color:${esc(cssColor(c.dot_ring_color))}` : ''}"></div></ha-card>`;
    root.append(...mods);
    // hit = over the activity lines (the row's name does the same from the keyboard); total = the picked row's (screen readers get it with the name)
    for (const k of ['chart', 'rows', 'mode', 'total', 'hit', 'moment']) this[`_${k}El`] = root.querySelector(`.${k}`);
    const box = this._hitEl.parentNode; // the chart only: scrolling over the rows stays the browser's
    box.addEventListener('chart-setup', (ev) => { this._followable(ev.composedPath()[0]?.chart); this._hideCurves(); });
    box.addEventListener('touchstart', (ev) => this._touch(ev), { passive: true });
    box.addEventListener('touchmove', (ev) => this._steer(ev), { passive: false });
    for (const end of ['touchend', 'touchcancel']) box.addEventListener(end, () => this._touch()); // after ECharts, which takes the end of a quick drag for a tap
    box.addEventListener('pointermove', (ev) => { if (this._drag?.sideways) ev.stopPropagation(); }, true); // Home Assistant drops the line once the finger is above or below the chart
    this._hitEl.addEventListener('click', (ev) => this._tapStrip(ev.clientY - this._hitEl.getBoundingClientRect().top));
    this._resize?.disconnect();
    if (window.ResizeObserver) (this._resize = new ResizeObserver(() => this._thinAxis())).observe(this._rowsEl);
    const hit = (ev, key) => ev.composedPath().find((n) => n.dataset?.[key])?.dataset[key];
    this._modeEl.addEventListener('click', (ev) => { const m = hit(ev, 'mode'); if (m) this._setMode(m); });
    const open = (ev) => {
      const pick = hit(ev, 'pick'), entityId = hit(ev, 'entity');
      if (pick) this._pickRow(+pick);
      else if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true }));
    };
    if (c.hold_to_hide !== false) this._holdable(); // before open: a hold is no tap
    this._rowsEl.addEventListener('click', open);
    this._rowsEl.addEventListener('keydown', (ev) => {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.getAttribute?.('role') === 'button') { ev.preventDefault(); open(ev); }
    });
  }

  // Hold a row, or right-click it (two fingers on a trackpad, which reports a tap only once it is over): hidden. Again, or a tap: back.
  _holdable() {
    const el = this._rowsEl, on = (type, f) => el.addEventListener(type, f, true);
    const sensor = (ev) => ev.composedPath().find((n) => n.classList?.contains('row'))?.dataset.entity;
    const stop = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
    let timer = null, from, finger = false, done = false; // done: this press has hidden something, its click is no tap
    const end = () => { clearTimeout(timer); timer = null; };
    on('pointerdown', (ev) => {
      end();
      done = false;
      finger = ev.pointerType !== 'mouse';
      const id = ev.isPrimary && ev.button === 0 && sensor(ev);
      if (!id) return;
      from = [ev.clientX, ev.clientY];
      timer = setTimeout(() => {
        timer = null;
        done = this._hideRow(id);
        if (done) this.dispatchEvent(new CustomEvent('haptic', { detail: 'medium', bubbles: true, composed: true }));
      }, HOLD_MS);
    });
    on('pointermove', (ev) => { if (timer && Math.hypot(ev.clientX - from[0], ev.clientY - from[1]) > HOLD_PX) end(); });
    for (const type of ['pointerup', 'pointercancel']) on(type, end);
    on('contextmenu', (ev) => {
      const id = sensor(ev);
      if (!id) return;
      stop(ev);
      if (finger || done) return; // Android sends it for the hold as well
      end(); // Ctrl and click on a Mac is a press, too
      done = this._hideRow(id);
    });
    const back = (ev) => { const id = sensor(ev); if (this._hidden.has(id)) { stop(ev); this._hideRow(id); } };
    on('click', (ev) => { if (done) { done = false; stop(ev); } else back(ev); });
    on('keydown', (ev) => { finger = done = false; if (ev.key === 'Enter' || ev.key === ' ') back(ev); });
  }

  // Hides a row or brings it back, until the page is loaded again: it fades, its curve goes, chart and bars scale to the other rows.
  // The last one that is hidden brings all back. false: nothing to hide it from
  _hideRow(id) {
    if (this._rows.length < 2 || !this._rows.some((r) => r.entity === id)) return false;
    if (!this._hidden.delete(id)) this._hidden.add(id);
    if (this._rows.every((r) => this._hidden.has(r.entity))) this._hidden.clear();
    if (this._hidden.has(this._rows[this._pick]?.entity)) this._pick = null; // its times go with it
    this._showActivity();
    this._hideCurves();
    return true;
  }

  // What a tap on the legend does in Home Assistant's chart, so that its axis follows. Not public: without it the curve stays.
  _hideCurves() {
    const find = (root) => root && (root.querySelector('ha-chart-base') || [...root.querySelectorAll('*')].map((el) => find(el.shadowRoot)).find(Boolean));
    for (const [mode, chart] of Object.entries(this._charts)) {
      const base = find(chart.shadowRoot);
      if (!base?._hiddenDatasets?.has || !base._handleDatasetToggle) continue;
      for (const r of this._rows) {
        const id = mode === 'hum' ? r.hum : r.entity;
        if (id && base._hiddenDatasets.has(id) !== this._hidden.has(r.entity)) base._handleDatasetToggle(id);
      }
    }
  }

  // the picked row's activity shows behind its curve; picked again: off; a hidden row comes back first
  _pickRow(i) {
    if (this._hidden.has(this._rows[i].entity)) { this._hideRow(this._rows[i].entity); return; }
    this._pick = this._pick === i || !this._hasHistory(this._rows[i]) ? null : i;
    if (this._pick !== null && !picked) {
      picked = true;
      stored(TAPPED, '1');
    }
    this._showActivity();
  }

  // a tap on the activity lines picks the nearest one's row
  _tapStrip(y) {
    const lines = this._strips[this._mode]?.lines || [], { top, line, gap } = STRIP;
    if (lines.length) this._pickRow(lines[Math.max(0, Math.min(lines.length - 1, Math.floor((y - top + gap / 2) / (line + gap))))]);
  }

  // narrow cards: a scale label that would touch the one before it is hidden; checked after each redraw and resize
  _thinAxis() {
    for (const ax of this._rowsEl.querySelectorAll('.axis')) {
      let right = -Infinity;
      for (const span of ax.querySelectorAll('span')) {
        span.style.visibility = '';
        const b = span.getBoundingClientRect();
        if (!b.width) return; // not laid out yet (hidden view); the resize observer comes back
        if (b.left < right + 4) span.style.visibility = 'hidden';
        else right = b.right;
      }
    }
  }

  // Rows changed which sensors they read (config or humidity lookup): start data and charts afresh.
  _resetData() {
    this._hidden = new Set(this._rows.map((r) => r.entity).filter((id) => this._hidden.has(id)));
    if (this._hidden.size && this._rows.every((r) => this._hidden.has(r.entity))) this._hidden.clear();
    this._past = this._moment = null;
    this._pastAsked = false;
    this._token += 1;
    this._open = {}; // requests without an answer yet: when they were sent
    this._used = {}; // answers in use: when they were asked for
    this._ids = this._rows.flatMap((r) => [r.entity, r.min_entity, r.max_entity, r.hum]).filter(Boolean);
    this._needsStats = this._rows.some((r) => this._asks(r) || r.hum);
    this._fetchedAt = 0;
    this._rowsEl.classList.toggle('loading', this._needsStats);
    this._seen = null;
    this._charts = {}; // these five per mode (temp, hum) …
    this._chartPending = {};
    this._chartFails = {}; // { count, next: when to try again }
    this._strips = {};
    this._activity = {}; // … this one per entity: [[time, state], …]
    this._activityAt = 0; // last asked
    this._activityTo = 0; // known up to
    this._activityIds = [];
    this._noStrip = false;
    this._pick = null;
    this._order = this._rows.map((_, i) => i); // as listed; see _sortRows
    this._sortedAt = 0;
    this._chartEl.replaceChildren();
    this._mode = this._wantMode === 'hum' && this._rows.some((r) => r.hum) ? 'hum' : 'temp';
    this._syncMode();
  }

  // Rows = entities, then what include reaches (of the card's sensor type), each with its humidity twin.
  // Re-run when the registries change (or the first sensor's type shows up); a different result starts afresh.
  _resolve(hass) {
    const c = this._config;
    const first = this._explicit[0]?.entity;
    const key = [hass.entities, hass.devices, hass.areas, hass.states[first]?.attributes.device_class];
    if (this._resolvedFor && key.every((k, i) => k === this._resolvedFor[i])) return;
    this._resolvedFor = key;
    const kind = c.sensor_type || key[3] || 'temperature';
    const ents = hass.entities || {}, attrs = (id) => hass.states[id]?.attributes || {};
    const rows = this._explicit.map((r) => ({ ...r }));
    if (c.include != null && hass.entities) {
      const reach = (t) => targetEntities(hass, t || {}), { direct, indirect } = reach(c.include), ex = reach(c.include.exclude);
      const skip = new Set([...rows.map((r) => r.entity), ...ex.direct, ...ex.indirect]);
      const fits = (id) => id.startsWith('sensor.') && attrs(id).device_class === kind && attrs(id).state_class === 'measurement';
      const area = (id) => areaOf(hass, id), name = (id) => String(attrs(id).friendly_name || id);
      const found = [...new Set([...direct, ...indirect.filter(fits)])].filter((id) => !skip.has(id))
        .sort((a, b) => String(area(a)?.name ?? '\uffff').localeCompare(String(area(b)?.name ?? '\uffff')) || name(a).localeCompare(name(b)));
      for (const id of found) { // named after its area when it is the only one there
        const a = area(id), alone = a && found.every((x) => x === id || area(x) !== a);
        rows.push({ entity: id, ...(alone ? { name: a.name } : {}), color: PALETTE[rows.length % PALETTE.length], hum: null });
      }
    }
    if (kind === 'temperature' && c.humidity !== false) {
      const sensors = Object.values(ents).filter((e) => e.entity_id.startsWith('sensor.') && attrs(e.entity_id).device_class === 'humidity');
      for (const r of rows.filter((x) => x.humidity !== false)) {
        const dev = ents[r.entity]?.device_id, found = dev ? sensors.filter((e) => e.device_id === dev) : [], twin = r.entity.replace('temperature', 'humidity');
        r.hum = r.humidity_entity || (found.find((e) => e.entity_id === twin) || found.find((e) => !e.hidden && !e.entity_category) || found[0])?.entity_id || null;
      }
    }
    const sig = (k, rs) => k + JSON.stringify(rs.map((r) => [r.entity, r.hum, r.name, r.color]));
    if (sig(kind, rows) === sig(this._kind, this._rows)) return;
    this._kind = kind;
    this._rows = rows;
    this._resetData();
  }

  _hours() {
    return this._config.hours ?? profile(this._kind)?.hours ?? 24;
  }

  _setMode(mode) {
    if (mode === this._mode) return;
    this._mode = this._wantMode = mode;
    stored(this._modeKey, mode);
    if (this._charts[mode]) this._charts[mode].hass = this._hass;
    else if (this._hass && !this._chartPending[mode]) this._makeChart(mode);
    this._syncMode();
    if (this._hass && this._config.show_mean === true) this._render(); // the mean moves to the other bar
  }

  _syncMode() {
    this._modeEl.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === this._mode)));
    for (const [m, el] of Object.entries(this._charts)) el.style.display = m === this._mode ? el.dataset.trcDisplay : 'none';
    this._showTotal();
  }

  async _makeChart(mode) {
    if (!window.loadCardHelpers) return;
    const token = this._token;
    this._chartPending[mode] = true;
    try {
      const c = this._config, hours = this._hours(), P = profile(this._kind) || {}, band = c.humidity_comfort;
      const { height, ...opts } = typeof c.chart === 'object' ? c.chart : {};
      if (!opts.period) delete opts.period; // cleared in the editor: back to the window's own period
      const { height: _h, ...humOpts } = typeof c.humidity_chart === 'object' ? c.humidity_chart : {};
      // the % chart of a temperature card (its rows' humidity twins), or the only chart of a humidity card
      const axis = mode === 'hum' || this._kind === 'humidity'
        ? { ...opts, min_y_axis: band[0] - 10, max_y_axis: band[1] + 10, fit_y_data: true, ...humOpts }
        : { min_y_axis: P.min, max_y_axis: P.max, ...opts };
      const { foreign } = this._misfits(), charted = mode === 'hum' ? this._rows : this._rows.filter((r) => !foreign.includes(r));
      const cfg = {
        ...CHART_DEFAULTS, period: chartPeriod(hours), days_to_show: hours / 24, ...axis, type: 'statistics-graph',
        entities: charted.map((r) => ({ entity: mode === 'hum' ? r.hum : r.entity, color: r.color, ...(r.name ? { name: r.name } : {}) })).filter((x) => x.entity),
      };
      if (!cfg.entities.length) return;
      // statistics-graph fills its container only when grid_options.rows is a number
      if (height != null) cfg.grid_options = { ...cfg.grid_options, rows: 1 };
      this._sizeChart(); // before anything is loaded: the rows below keep their place
      const helpers = await window.loadCardHelpers();
      if (token !== this._token) return;
      const el = helpers.createCardElement(cfg);
      if (this._rows.some((r) => r.activity_entity)) el.addEventListener('chart-setup', (ev) => this._stripReady(mode, ev, token));
      el.hass = this._hass;
      el.dataset.trcDisplay = height == null ? '' : 'block';
      if (height != null) el.style.height = '100%';
      this._chartEl.appendChild(el);
      this._charts[mode] = el;
      this._syncMode();
    } catch (e) {
      if (token !== this._token) return;
      const count = (this._chartFails[mode]?.count || 0) + 1, wait = pause(count);
      this._chartFails[mode] = { count, next: Date.now() + wait };
      console.warn(`temp-range-card: chart failed, next try in ${wait / 1000} s`, e);
    } finally {
      if (token === this._token) this._chartPending[mode] = false;
    }
  }

  // a line for every activity Home Assistant has a history of, also when nothing happened in it; until the history is here, for every activity
  _hasLine(r) {
    return this._activityTo ? this._hasHistory(r) : !!this._hass.states[r.activity_entity];
  }

  // without one (request failed, excluded from the recorder, unavailable all the time) there is no total: 0 min would be made up
  _hasHistory(r) {
    return !!this._activity[r.activity_entity]?.some(([, state]) => !NO_STATE.includes(state));
  }

  // a set chart.height grows by the activity lines, so that they do not take their room from the curves; from the start, or
  // everything below jumps when they arrive
  _sizeChart() {
    const height = this._config.chart?.height, strips = Object.values(this._strips).map((s) => s.room || 0);
    const room = strips.length ? Math.max(...strips) : drawsStrip(this._hass) && !this._noStrip ? stripRoom(this._rows.filter((r) => this._hasLine(r)).length) : 0;
    this._chartEl.style.height = height == null ? '' : typeof height === 'number' ? `${height + room}px` : room ? `calc(${height} + ${room}px)` : String(height);
  }

  _update() {
    if (!this._hass || !this._config) return;
    this._checkUnits();
    if (this._needsStats && Date.now() - this._fetchedAt > REFRESH_MS) this._fetch();
    if (this._config.chartOn && drawsStrip(this._hass) && Date.now() - this._activityAt > REFRESH_MS) this._fetchActivity();
    const seen = this._ids.map((id) => this._hass.states[id]), old = this._seen;
    this._seen = seen;
    seen.forEach((s, i) => { if (s !== old?.[i]) this._note(this._ids[i], num(s)); });
    const moved = Date.now() - this._sortedAt > REFRESH_MS && this._sortRows();
    if (moved) this._showActivity(); // its lines are in the rows' order
    else if (!old || seen.some((s, i) => s !== old[i])) this._render();
  }

  // a sensor's unit can be changed while the card is open: what is known of it so far is in the old one
  _checkUnits() {
    for (const id of this._ids) {
      const unit = this._hass.states[id]?.attributes.unit_of_measurement, old = this._units[id];
      if (!unit || unit === old) continue;
      if (!old) { this._units[id] = unit; continue; }
      this._units = { ...this._units, [id]: unit }; // a new object: _follow sees by it that its answer is in the old unit
      for (const known of [this._stats, this._live, this._open]) delete known[id];
      delete this._open.past;
      this._past = this._moment = null; // the rows show now until the pointer moves again
      this._pastAsked = false;
      this._momentEl.parentNode.classList.remove('past');
      this._fetchedAt = 0;
    }
  }

  // sort: lowest or highest reading first; rows without one, or in another unit, last. Only now and then, so that no row moves
  // away under a finger. Colours, the chart and _pick go by the number in _rows, which stays. true when the order changed
  _sortRows() {
    const sign = { lowest: 1, highest: -1 }[this._config.sort], { odd } = this._misfits(), before = String(this._order);
    if (!sign) return false;
    this._sortedAt = Date.now();
    const key = this._rows.map((r) => { const v = odd.includes(r) ? null : num(this._hass.states[r.entity]); return v === null ? Infinity : v * sign; });
    this._order.sort((a, b) => (key[a] === key[b] ? a - b : key[a] - key[b]));
    return String(this._order) !== before;
  }

  // One request per key at a time. use gets the answer, also a late one; the promise gives null for a failed request and
  // undefined when there is no answer yet, so that one slow sensor does not hold up the rest.
  _ask(key, msg, use) {
    const open = this._open, used = this._used, token = this._token, at = Date.now();
    if (at - open[key] < LOST_MS) return undefined;
    open[key] = at;
    let timer;
    const answer = this._hass.callWS(msg).catch(() => null).then((res) => {
      clearTimeout(timer);
      if (open[key] === at) delete open[key];
      if (res && token === this._token && !(used[key] > at)) { // not when a later request was answered first
        used[key] = at;
        use(res, at);
      }
      return res || null;
    });
    return Promise.race([answer, new Promise((go) => { timer = setTimeout(go, ANSWER_MS); })]);
  }

  // a row with its own min and max sensors needs no statistics, unless for the mean
  _asks(r) {
    return this._config.show_mean === true || !(r.min_entity && r.max_entity);
  }

  async _fetch() {
    if (this._fetching) return;
    this._fetching = true;
    this._pastAsked = false;
    this._fetchedAt = Date.now();
    const token = this._token;
    try {
      const ids = [...new Set([...this._rows.filter((r) => this._asks(r)).map((r) => r.entity), ...this._rows.map((r) => r.hum)])].filter((id) => this._hass.states[id]);
      const res = await Promise.all(ids.map((id) => {
        const unit = this._hass.states[id].attributes.unit_of_measurement, known = this._units[id];
        return this._ask(id, {
          type: 'recorder/statistic_during_period', statistic_id: id, types: ['min', 'max', ...(this._config.show_mean === true ? ['mean'] : [])], rolling_window: { duration: { hours: this._hours() } },
          ...(['°C', '°F', 'K'].includes(unit) ? { units: { temperature: unit } } : {}),
        }, (stats, asked) => {
          if (known !== this._units[id]) return; // still in the old unit
          this._stats[id] = { ...stats, asked };
          const keep = Math.min(1, this._hours()) * HOUR_MS;
          this._live[id] = this._live[id]?.filter((x) => (x.period + 1) * PERIOD_MS + keep > asked); // the rest is in the statistics now
          if (!this._fetching) this._render(); // a late one
        });
      }));
      if (token !== this._token) return;
      this._fails = res.includes(null) ? this._fails + 1 : 0;
      if (this._fails) this._fetchedAt = Date.now() - REFRESH_MS + pause(this._fails);
      this._dropOld(ids);
      this._rowsEl.classList.remove('loading');
      this._render();
    } finally {
      this._fetching = false;
      if (token !== this._token || !this._fetchedAt) this._update(); // other rows or another unit meanwhile
    }
  }

  // Statistics that got no newer answer for a whole window say nothing about the current one: no mean then, min and max from the
  // card's own readings. Only after a request, so that a page that was asleep does not lose them while it asks.
  _dropOld(ids) {
    const start = Date.now() - this._hours() * HOUR_MS;
    for (const id of ids) {
      if (!(this._stats[id]?.asked < start)) continue;
      this._stats[id] = { asked: 0, own: true };
      this._live[id] = this._live[id]?.filter((x) => (x.period + 1) * PERIOD_MS > start);
    }
  }

  // The whole window only once, then just what is new: some thermostats write thousands of states a day.
  async _fetchActivity() {
    this._activityAt = Date.now();
    const ids = [...new Set(this._rows.map((r) => r.activity_entity).filter((id) => id && this._hass.states[id]))];
    if (!ids.length) return;
    const token = this._token, now = Date.now(), start = now - Math.min(ACTIVITY_HOURS, this._hours() + 1) * HOUR_MS; // the chart starts an hour early
    const from = ids.every((id) => this._activityIds.includes(id)) ? Math.max(start, this._activityTo - ACTIVITY_OVERLAP) : start;
    const res = await this._ask('history', {
      type: 'history/history_during_period', entity_ids: ids, minimal_response: true, no_attributes: !ids.some(isClimate),
      start_time: new Date(from).toISOString(), end_time: new Date(now).toISOString(),
    }, (log) => this._keepActivity(log, ids, from, start, now));
    if (res === null && token === this._token) this._activityAt = now - REFRESH_MS + RETRY_MS;
  }

  // the answer to a request at `now` for everything since `from`; start = where the window begins
  _keepActivity(res, ids, from, start, now) {
    this._activityAt = now; // after a late answer the next request is due sooner: it brings what happened since
    this._activityTo = now;
    this._activityIds = ids;
    for (const id of ids) {
      if (!res[id]?.length) { // no history: no line, unless the state is older than the window (the recorder has dropped it)
        const s = this._hass.states[id];
        if (from === start && Date.parse(s?.last_updated) <= start) this._activity[id] = [[start, activityState(id, s.state, s.attributes)]];
        continue;
      }
      const old = from > start ? (this._activity[id] || []).filter(([t]) => t < from) : [];
      const log = [...old, ...res[id].map((x) => [Math.max(from, x.lu * 1000), activityState(id, x.s, x.a)])];
      // changes only, and none that ended before the window
      this._activity[id] = log.filter(([, state], i) => !i || state !== log[i - 1][1]).filter((x, i, all) => !(all[i + 1]?.[0] <= start));
    }
    this._liveActivity();
    this._showActivity();
    this._sizeChart();
  }

  // state changes since the last history request; true when there was one
  _liveActivity() {
    let changed = false;
    for (const [id, log] of Object.entries(this._activity)) {
      const s = this._hass.states[id];
      const state = s ? activityState(id, s.state, s.attributes) : null;
      if (state === (log.at(-1)?.[1] ?? null)) continue;
      log.push([Date.parse(s?.last_updated) || Date.now(), state]);
      changed = true;
    }
    return changed;
  }

  // stretches [from, to, kind] in which the row's activity_entity was active; not those shorter than activity_ignore (minutes),
  // measured before the window cuts them. One that is still running shows once it is long enough.
  _runs(r, hours = ACTIVITY_HOURS) {
    const now = Date.now(), start = now - hours * HOUR_MS, runs = [];
    (this._activity[r.activity_entity] || []).forEach(([t, state], i, log) => {
      const kind = activityKind(state, r.activeStates);
      const b = Math.min(log[i + 1]?.[0] ?? now, now), last = runs.at(-1);
      if (!kind || b <= t) return;
      if (last && last[2] === kind && last[1] >= t) last[1] = b;
      else runs.push([t, b, kind]);
    });
    return runs.filter(([a, b]) => b > start && b - a >= r.activity_ignore * 60000).map(([a, b, kind]) => [Math.max(a, start), b, kind]);
  }

  // totals within the card's window, e.g. [{ kind: 'heat', raw: 'heating', label: 'Heating', amount: '4.3 h (5×)', text: both }]; words in Home Assistant's language
  _totals(r) {
    const h = this._hass, s = h.states[r.activity_entity], domain = r.activity_entity.split('.')[0], climate = domain === 'climate', states = r.activeStates;
    const runs = this._runs(r, Math.min(ACTIVITY_HOURS, this._hours()));
    const kinds = ['heat', 'cool', 'on'].filter((k) => runs.some((x) => x[2] === k));
    if (!kinds.length) kinds.push(states ? activityKind(states[0], states) : climate ? 'heat' : 'on'); // nothing happened: 0 min
    return kinds.map((kind) => {
      const mine = runs.filter((x) => x[2] === kind), min = mine.reduce((sum, [a, b]) => sum + b - a, 0) / 60000;
      const own = kind === 'on' && states?.filter((x) => activityKind(x, states) === 'on'); // activity_state: its own word, "Active" for several
      const raw = own ? own[0] : { heat: 'heating', cool: 'cooling', on: ['cover', 'valve'].includes(domain) ? 'open' : 'on' }[kind];
      const said = own?.length > 1 ? this._text('active') : !s || (climate && raw === 'on') ? ''
        : climate ? h.formatEntityAttributeValue?.(s, 'hvac_action', raw) : h.formatEntityState?.(s, raw);
      const word = String(said || (own ? raw : this._text(kind)));
      const time = min >= 59.5 ? `${formatNum(min / 60, h.locale || { language: h.language }, 1)} h` : min > 0 && min < 1 ? '<1 min' : `${Math.round(min)} min`;
      const label = word[0].toUpperCase() + word.slice(1), amount = time + (mine.length ? ` (${mine.length}×)` : '');
      return { kind, raw, label, amount, text: `${label} ${amount}` };
    });
  }

  _showActivity() {
    this._render();
    for (const mode of Object.keys(this._strips)) this._drawStrip(mode);
    this._showTotal();
  }

  // Home Assistant disposes a chart that is out of view and has to change (theme, back on the page) and sets up a new one once
  // it is seen again. Until then the old one has no element: asking for it throws, and an error in `set hass` costs the card.
  _liveStrip() {
    const strip = this._strips[this._mode];
    return strip && !strip.ec.isDisposed?.() ? strip : undefined;
  }

  // the picked row's total above the plot's right edge: icon in the colour of its background, then the text; before the first
  // tap a hint in its place
  _showTotal() {
    const strip = this._liveStrip(), r = this._rows[this._pick], s = r && this._hass.states[r.activity_entity];
    this._totalEl.replaceChildren(...(strip?.box && s ? this._totals(r) : []).map(({ kind, raw, label, amount }) => {
      const el = document.createElement('span'), word = document.createElement('span');
      const known = ACTIVITY_ICONS[kind] || (isClimate(s.entity_id) && ACTIVITY_ICONS[raw]), icon = document.createElement(known ? 'ha-icon' : 'ha-state-icon');
      if (known) icon.setAttribute('icon', known); else Object.assign(icon, { hass: this._hass, stateObj: s, stateValue: raw });
      icon.style.color = this._meaning(kind, r);
      word.className = 'word';
      word.textContent = label;
      el.append(icon, word, amount);
      return el;
    }));
    if (strip?.box && this._pick === null && !(picked ||= !!stored(TAPPED)) && this._rows.some((x) => this._hasHistory(x))) {
      const el = document.createElement('span');
      el.className = 'word hint'; // word: gone when there is no room
      el.textContent = this._text(this._config.row_label === 'icon' ? 'tap_icon' : 'tap_name');
      this._totalEl.append(el);
    }
    this._place();
  }

  // Puts the tap area over the lines and the total above the plot. The tap area is an element of the card, not a click handler in
  // the chart: Home Assistant zooms the chart on a double tap, and a row switched on and off is one.
  _place() {
    const { ec, box, lines, room } = this._liveStrip() || {}, hit = this._hitEl, total = this._totalEl;
    if (!box || !lines.length) hit.style.display = 'none';
    if (!box) return;
    const dom = ec.getDom().getBoundingClientRect(), outer = hit.parentNode.getBoundingClientRect(), left = dom.left + box.x, top = dom.top + box.y;
    if (!dom.width) return; // not on screen: placed with the next draw
    if (lines.length) hit.style.cssText = `display: block; left: ${left - outer.left}px; top: ${top - outer.top + box.height}px; width: ${box.width}px; height: ${room + 4}px`;
    if (!total.firstChild) return;
    const at = this._modeEl.getBoundingClientRect(), mode = at.width && at.top > outer.top ? at : null; // the °C / % switch sits in the chart: no header, or moved by a style
    const taken = mode ? mode.width + 16 : 0;
    total.style.fontFamily = ec.getOption().textStyle?.fontFamily || ''; // part of the chart: its font, not the theme's
    total.style.right = `${outer.right - left - box.width + taken}px`;
    total.style.bottom = `${mode ? outer.bottom - (mode.top + mode.bottom) / 2 - 8 : outer.bottom - top + 2}px`; // level with the switch, else with the unit above the axis
    total.classList.remove('short');
    total.classList.toggle('short', total.offsetWidth > box.width - taken); // too long: the icons say it
  }

  // the colour of an activity: heating and cooling have theirs, anything else the row's own or the text colour
  _meaning(kind, r) {
    return cssColor((kind === 'on' && r.activity_color) || ACTIVITY_COLORS[kind]);
  }

  // ha-chart-base sends chart-setup (Home Assistant 2026.11+) for every new ECharts instance: first draw, theme change, back on
  // the page. Without the event there is no strip, and everything else works as without activity_entity.
  _stripReady(mode, ev, token) {
    const ec = ev.composedPath()[0]?.chart;
    if (token !== this._token || !ec?.setOption) return;
    const strip = { ec };
    this._strips[mode] = strip;
    // new data replaces all series, ours included: put them back with the first frame drawn without them (rendered), not when the
    // curves' animation ends (finished), or the lines flicker. ECharts may still be inside its setOption and would drop a
    // nested one, so right after it; that is still before the browser paints.
    const missing = () => this._strips[mode] === strip && strip.box && !ec.isDisposed?.()
      && !ec.containPixel({ seriesId: 'trc-strip' }, [strip.box.x + strip.box.width / 2, strip.box.y + strip.box.height / 2]);
    ec.on('rendered', () => { if (missing()) queueMicrotask(() => { if (missing()) this._drawStrip(mode); }); });
    this._showActivity();
  }

  _drawStrip(mode) {
    const strip = this._strips[mode];
    if (!strip || strip.ec.isDisposed?.()) return;
    try {
      strip.ec.setOption(this._stripOption(strip, mode));
      if (strip.ec.getOption().series.some((x) => x.id === 'trc-strip')) { this._sizeChart(); return; }
    } catch (e) {
      console.warn('temp-range-card: activity strip failed', e);
    }
    this._noStrip = true;
    delete this._strips[mode]; // the chart does not take it: leave it alone, names open the sensor again
    this._sizeChart();
    this._render();
    this._showTotal();
  }

  // Two custom series in Home Assistant's own chart: the lines below the plot, and the picked row's background.
  _stripOption(strip, mode) {
    const css = getComputedStyle(this), { top, line, gap, rest, pill, inset } = STRIP, picked = this._pick;
    const min = this._config.activity_dot, set = min >= 0, limit = (set ? min : this._hours() * 1.25) * 60000; // shorter times are a dot: activity_dot in minutes, else 1/48 of the window (30 min of 24 h), as long as they are narrower than a pill
    const color = (c) => (c.startsWith('var(') ? css.getPropertyValue(c.slice(4, -1)).trim() || '#898781' : c); // ECharts knows no var()
    const faded = (i) => (picked != null && picked !== i ? 0.3 : 1);
    const fade = (i) => (this._hidden.has(this._rows[i].entity) ? Math.min(faded(i), (this._config.hidden_opacity ?? 15) / 100) : faded(i)), meaning = (kind, r) => color(this._meaning(kind, r));
    const rows = this._rows.map((r, i) => ({ r, i, color: color(cssColor(r.color)), runs: r.activity_entity ? this._runs(r) : [] }));
    const lines = this._order.map((i) => rows[i]).filter(({ r }) => this._hasLine(r));
    strip.lines = lines.map((x) => x.i);
    strip.room = stripRoom(lines.length);
    const rect = (x, y, width, height, r, style) => ({ type: 'rect', shape: { x, y, width, height, r }, style });
    // null when empty: ECharts keeps the old marks of a group that lost all its children
    const group = (children) => (children.length ? { type: 'group', children } : null);
    // from-to in px, at least min wide, inside the plot; null when outside
    const span = (api, box, [a, b], min) => {
      const right = box.x + box.width, x0 = Math.max(box.x, api.coord([a, 0])[0]), x1 = Math.min(right, api.coord([b, 0])[0]);
      if (x1 < box.x || x0 > right) return null;
      const w = Math.max(min, x1 - x0);
      return [Math.min(x0, right - w), w];
    };
    // whole pixels, so that borders stay sharp on every display
    const drawLines = (params, api) => {
      const { x: x0, y: y0, width, height } = params.coordSys, box = { x: x0, y: y0, width, height }, kids = [], left = Math.round(x0), right = Math.round(x0 + width);
      strip.box = box;
      lines.forEach(({ r, i, color: c, runs }, n) => {
        const log = this._activity[r.activity_entity];
        if (!log) return; // not here yet, its room is
        const y = Math.round(y0 + height) + top + n * (line + gap), opacity = fade(i);
        const pills = []; // [from, to, fillings]: border in the row's colour, filling = what it did
        for (const run of runs) {
          const at = span(api, box, run, 0);
          if (!at) continue;
          const w = run[1] - run[0] < limit - 1000 && (set || at[1] < pill) ? line : Math.max(pill, Math.round(at[1]));
          const x = Math.max(left, Math.min(right - w, Math.round(at[0] + (at[1] - w) / 2)));
          const fill = [x + inset, x + w - inset, run[2]], last = pills.at(-1), before = last?.[2].at(-1);
          if (!last || x > last[1]) { pills.push([x, x + w, [fill]]); continue; }
          last[1] = Math.max(last[1], x + w); // too close for two borders: one around both
          if (before[2] === fill[2] && fill[0] <= before[1]) before[1] = Math.max(before[1], fill[1]); else last[2].push(fill);
        }
        let from = Math.max(left, Math.round(api.coord([log[0][0], 0])[0])); // the resting line, from where the history starts
        const resting = (to) => { if (to > from) kids.push(rect(from, y + (line - rest) / 2, to - from, rest, 0, { fill: c, opacity: 0.5 * opacity })); };
        const gaps = log.flatMap(([t, state], k) => { // nobody knows what it did: no line
          const px = (v) => Math.round(api.coord([v, 0])[0]), a = px(t), b = log[k + 1] ? px(log[k + 1][0]) : right;
          return NO_STATE.includes(state) && b - a > 2 ? [[a, b]] : []; // a restart of Home Assistant is no gap
        });
        for (const [a, b, fills] of [...pills, ...gaps].sort((p, q) => p[0] - q[0])) {
          resting(a);
          from = Math.max(from, b);
          if (!fills) continue;
          kids.push(rect(a + 0.5, y + 0.5, b - a - 1, line - 1, (line - 1) / 2, { fill: 'none', stroke: c, lineWidth: 1, opacity }));
          for (const [f, t, kind] of fills) kids.push(rect(f, y + inset, t - f, line - 2 * inset, line / 2 - inset, { fill: meaning(kind, r), opacity }));
        }
        resting(right);
      });
      if (mode === this._mode) this._place(); // the chart was resized
      return group(kids);
    };
    const drawBack = (params, api) => {
      const box = params.coordSys;
      return group((picked == null ? [] : rows[picked].runs).flatMap((run) => {
        const at = span(api, box, run, 3);
        return at ? [rect(at[0], box.y, at[1], box.height, 0, { fill: meaning(run[2], rows[picked].r), opacity: 0.24 })] : [];
      }));
    };
    // no x/y encoding: zooming must not filter them out, and the scale must not count them; no tooltip: they are not readings
    const own = { type: 'custom', silent: true, animation: false, tooltip: { show: false }, encode: { x: -1, y: -1 }, data: [[0]] };
    const series = [{ ...own, id: 'trc-strip', z: 3, clip: false, renderItem: drawLines }, { ...own, id: 'trc-back', z: 1, clip: true, renderItem: drawBack }];
    if (picked != null || strip.styled) { // the picked row's curve stands out (HA's own lines are 1.5 px)
      const ids = (strip.ec.getOption().series || []).map((x) => String(x.id));
      rows.forEach(({ r, i }) => ids.filter((id) => id.startsWith(`${mode === 'hum' ? r.hum : r.entity}-`)).forEach((id) => {
        series.push({ id, z: picked === i ? 4 : 2, lineStyle: { opacity: fade(i), width: picked === i ? 2.2 : 1.5 }, itemStyle: { opacity: fade(i) } });
      }));
      strip.styled = picked != null;
    }
    return { xAxis: [{ axisLabel: { margin: 8 + strip.room } }], series };
  }

  // One type and one unit per card. other = rows of another type (sensors without a device_class are fine), odd = in another unit:
  // no bar, they are not on the scale; foreign = both: no curve either (within a type Home Assistant's chart converts, °F to °C)
  _misfits() {
    const rows = this._rows.map((r) => { const a = this._hass.states[r.entity]?.attributes || {}; return { r, unit: a.unit_of_measurement, type: a.device_class }; });
    const other = rows.filter((x) => ![undefined, '', this._kind].includes(x.type)), unit = (rows.find((x) => x.unit && !other.includes(x)) || rows.find((x) => x.unit))?.unit;
    const norm = (u) => String(u).normalize('NFKC'); // two characters look like µ
    const odd = rows.filter((x) => x.unit && norm(x.unit) !== norm(unit)), only = (xs) => xs.map((x) => x.r);
    return { unit, other: only(other), odd: only(odd), foreign: only(odd.filter((x) => x.type !== this._kind)) };
  }

  // The statistics get a reading only minutes later. Until then it counts from here, or a peak would be gone with the next reading.
  _note(id, v) {
    if (v === null) return;
    const period = Math.floor(Date.now() / PERIOD_MS), log = (this._live[id] ||= []);
    if (log.at(-1)?.period !== period) log.push({ period, min: v, max: v });
    while (log[0].period < period - (Math.min(24, this._hours()) * HOUR_MS) / PERIOD_MS) log.shift(); // no statistics for a day
    const last = log.at(-1);
    last.min = Math.min(last.min, v);
    last.max = Math.max(last.max, v);
  }

  // live value plus the statistics' min/max, widened by the live value and the readings the statistics do not have yet
  _range(id) {
    const now = num(this._hass.states[id]), { min, max, mean, own } = this._stats[id] || {}, live = this._live[id] || [];
    const widen = (f, v, k) => {
      const all = [v, now, ...live.map((x) => x[k])].filter(Number.isFinite);
      return (own || Number.isFinite(v)) && all.length ? f(...all) : null;
    };
    return { now: this._moment && this._past ? this._then(id, now) : now, avg: Number.isFinite(mean) ? mean : null, mn: widen(Math.min, min, 'min'), mx: widen(Math.max, max, 'max') };
  }

  // --- the rows follow the pointer on the chart
  _period() {
    return this._config.chart?.period || chartPeriod(this._hours());
  }

  _followable(ec) {
    if (!ec?.setOption || !plotOf(ec)) return;
    this._follow(ec, null); // a new chart has no line yet
    ec.setOption({ tooltip: { showContent: false } }); // the rows say it; Home Assistant's line stays
    ec.on('updateAxisPointer', (ev) => this._follow(ec, ev.axesInfo?.find((a) => a.axisDim === 'x')?.value));
  }

  _follow(ec, moment) {
    this._moment = +moment || null;
    if (this._moment && !this._pastAsked) { // once per refresh, also when it failed
      this._pastAsked = true;
      const units = this._units;
      this._ask('past', { // no units: each sensor answers in its own, as its row shows it
        type: 'recorder/statistics_during_period', statistic_ids: [...new Set(this._ids)], types: ['mean'], period: this._period(),
        start_time: new Date(Date.now() - (this._hours() + 1) * HOUR_MS).toISOString(),
      }, (log) => { if (units === this._units) { this._past = log; this._follow(ec, this._moment); } });
    }
    this._frame ??= requestAnimationFrame(() => {
      this._frame = null;
      this._render();
      const el = this._momentEl, box = el.parentNode, past = !!(this._moment && this._past) && !ec.isDisposed?.();
      box.classList.toggle('past', past);
      if (!past) return;
      el.textContent = this._when(this._moment);
      const dom = ec.getDom().getBoundingClientRect(), to = box.getBoundingClientRect(), half = el.offsetWidth / 2 + 4;
      el.style.left = `${Math.max(half, Math.min(to.width - half, dom.left - to.left + ec.convertToPixel({ xAxisIndex: 0 }, this._moment)))}px`;
      el.style.top = `${dom.top - to.top + plotOf(ec).y - 20}px`;
    });
  }

  // The mean of the period the moment lies in, null in a gap. After the last one the reading of now, but only as long as statistics can
  // still be on their way: for an older moment it would be wrong. Hours, days and weeks are made from hourly statistics.
  _then(id, now) {
    const log = this._past[id] || [], t = this._moment;
    if (t >= log.at(-1)?.end) return Date.now() - t < LATE_MS + (this._period() === '5minute' ? 0 : HOUR_MS) ? now : null;
    return log.findLast((x) => x.start <= t && t < x.end)?.mean ?? null;
  }

  // Home Assistant's rules (format_time.ts, use_am_pm.ts): language, 12 or 24 hours and time zone from the user's profile
  _when(t) {
    const { language, time_format: clock, time_zone: zone } = this._hass.locale || { language: this._hass.language }, days = this._hours() > 24, hours = ['5minute', 'hour'].includes(this._period());
    const half = clock === '12' || (clock !== '24' && new Intl.DateTimeFormat(clock === 'system' ? undefined : language, { hour: 'numeric' }).resolvedOptions().hour12);
    return new Intl.DateTimeFormat(language, {
      ...(days || !hours ? { weekday: 'short', day: 'numeric', month: 'short' } : {}),
      ...(hours ? { hour: 'numeric', minute: '2-digit', hourCycle: half ? 'h12' : 'h23' } : {}),
      timeZone: zone === 'server' ? this._hass.config.time_zone : undefined,
    }).format(t);
  }

  // one finger on the chart, or on the activity lines, whose tap area lies over it; without ev: lifted
  _touch(ev) {
    const last = this._drag, leave = () => { if (!last.ec.isDisposed?.()) last.ec.dispatchAction({ type: 'updateAxisPointer', currTrigger: 'leave' }); };
    clearTimeout(this._tapped);
    if (last?.sideways) leave();
    else if (last && !ev) this._tapped = setTimeout(leave, TAP_MS); // a tap: old readings must not stay
    const path = ev?.composedPath() || [], ec = path.includes(this._hitEl) ? this._liveStrip()?.ec
      : path.some((el) => el.classList?.contains('touch-scrub')) && path.find((el) => el.localName === 'ha-chart-base').chart;
    this._drag = ec && ev.touches.length === 1 && ec.getOption().tooltip?.[0]?.showContent === false ? { ec, x: ev.touches[0].clientX, y: ev.touches[0].clientY } : null;
  }

  // The first move decides: sideways moves the line and keeps the page still, wherever the finger goes; up or down scrolls.
  _steer(ev) {
    const drag = this._drag, { clientX: x, clientY: y } = ev.touches[0];
    if (!drag || (x === drag.x && y === drag.y)) return;
    drag.sideways ??= Math.abs(x - drag.x) > Math.abs(y - drag.y);
    if (!drag.sideways || drag.ec.isDisposed?.()) return;
    if (ev.cancelable) ev.preventDefault();
    const plot = plotOf(drag.ec), at = x - drag.ec.getDom().getBoundingClientRect().left;
    drag.ec.dispatchAction({ type: 'showTip', x: Math.max(plot.x, Math.min(plot.x + plot.width, at)), y: plot.y + plot.height / 2 });
  }

  _render() {
    const c = this._config, states = this._hass.states, ents = this._hass.entities || {};
    const rows = this._rows.map((r) => {
      const s = states[r.entity], own = { ...(r.min_entity ? { mn: num(states[r.min_entity]) } : {}), ...(r.max_entity ? { mx: num(states[r.max_entity]) } : {}) };
      return { r, s, ...this._range(r.entity), ...own, h: r.hum ? this._range(r.hum) : null, name: r.name || s?.attributes.friendly_name || r.entity, unit: s?.attributes.unit_of_measurement };
    });
    const { unit, other, odd } = this._misfits(), shown = rows.filter((x) => !this._hidden.has(x.r.entity)), scaled = shown.filter((x) => !odd.includes(x.r));
    const isHum = this._kind === 'humidity', isTemp = this._kind === 'temperature', P = profile(this._kind);
    const band = c.humidity_comfort, loc = this._hass.locale || { language: this._hass.language };
    // decimals: the card's option, else the sensor's display precision (entity settings), else 1 (0 on humidity and presets)
    const fmt = (v, id) => (v === null ? '–' : formatNum(v, loc, c.decimals ?? ents[id]?.display_precision ?? (isHum || P ? 0 : 1)));
    const fmtH = (v, id) => (v === null ? '–' : formatNum(v, loc, ents[id]?.display_precision ?? 0));
    const values = (xs) => xs.flatMap((x) => (x ? [x.mn, x.mx, x.now] : [])).filter((v) => v !== null);
    let T, stops, suffix; // T = the main scale, H = the humidity bars' under it
    if (isHum) {
      T = this._humScale(values(scaled), band, c.humidity_scale_min ?? c.scale_min, c.humidity_scale_max ?? c.scale_max);
      stops = c.stops || T.stops;
      suffix = ` ${unit || '%'}`; // another one when sensor_type says humidity and the sensor does not
    } else {
      const ends = (k) => scaled.flatMap((x) => [x[k], x.now]).filter((v) => v !== null), lows = ends('mn');
      let lo = c.scale_min ?? P?.min ?? (lows.length ? Math.floor(Math.min(...lows)) : 0);
      if (c.scale_min == null && lo >= c.scale_max) lo = c.scale_max - 2; // all readings above scale_max
      const hi = c.scale_max ?? P?.max ?? Math.max(Math.ceil(Math.max(...ends('mx'))), lo + 2);
      T = this._scale(lo, hi, tickStep(hi - lo || 1, hi >= 100 ? 3 : 6));
      stops = c.stops || (!isTemp ? P?.stops : unit === '°F' ? STOPS_C.map(([t, col]) => [t * 9 / 5 + 32, col]) : STOPS_C);
      suffix = isTemp && ['°C', '°F', undefined].includes(unit) ? '°' : unit ? ` ${unit}` : ''; // raw: esc() where it meets HTML
    }
    const hums = shown.map((x) => x.h).filter(Boolean), H = rows.some((x) => x.h) ? this._humScale(values(hums), band, c.humidity_scale_min, c.humidity_scale_max) : null;
    const comfort = ([l, r]) => `<div class="band${l <= 0 ? ' first' : ''}${r >= 100 ? ' last' : ''}" style="left:${l}%;width:${r - l}%"></div>`; // first, last: round like the bar's end
    const dot = (at, out) => `<div class="dot${out ? ` out${at ? ' right' : ''}` : ''}" style="left:${at}%">${out ? OUT : ''}</div>`;
    const inBar = (S, col, x, color) => (S.band ? comfort(S.ends(...band)) : '')
      + this._seg(S, col, x.mn, x.mx, color) + (x.now !== null ? dot(S.pos(x.now), x.now < S.lo || x.now > S.hi) : '');
    const wetness = (v) => (v === null ? '' : v < band[0] ? ' dry' : v > band[1] ? ' wet' : '');
    // presets: the reading takes the bar colour once it leaves neutral grey (a battery's range can be a sliver)
    const tint = (v) => { const t = P && v !== null ? colorAt(stops, v) : null; return t && t !== rgb('#898781') ? ` style="color:${t}"` : ''; };

    const start = c.reading_position === 'start', bare = c.show_min_max === false, flip = c.scale_reverse === true, strip = !!this._strips[this._mode]; // names pick their row only while the chart shows a strip
    // the mean over `hours`: a triangle on the bar, the number right of it, left past 60 %; all of them left when one has to and all have the room
    // with a °C / % switch: on the bar of the chart's values
    const means = c.show_mean === true, wet = !!(H && c.chartOn && this._mode === 'hum');
    const spots = (means ? shown : []).map((x) => (wet ? x.h && [H, x.h.avg] : !odd.includes(x.r) && [T, x.avg])).filter((x) => x && x[1] !== null).map(([S, v]) => S.pos(v));
    const left = spots.some((at) => at > 60) && spots.every((at) => at >= 40);
    const mean = (S, { avg }, id, f) => (!means || avg === null || wet !== (S === H) ? '' : `<div class="mean${left || S.pos(avg) > 60 ? ' left' : ''}" style="left:${S.pos(avg)}%"><span>Ø ${f(avg, id)}</span></div>`);
    const spoken = (avg, id, f) => (means && avg !== null ? `, ${this._text('mean', { mean: f(avg, id) })}` : ''); // for screen readers, whichever bar has the mark
    let html = this._order.map((i) => {
      const x = rows[i], { r, now, h, name } = x, id = r.entity, off = odd.includes(r), gone = this._hidden.has(id), active = strip && !!states[r.activity_entity] && this._hasHistory(r);
      const mn = fmt(x.mn, id), mx = fmt(x.mx, id), reading = now === null ? '–' : fmt(now, id) + (off ? ` ${x.unit}` : suffix), say = this._text('row', { name, now: reading, min: mn, max: mx }) + spoken(x.avg, id, fmt) + (gone ? `, ${this._text('hidden')}` : '');
      let bars = off ? '<div class="bar none"></div>' : `<div class="bar">${T.ticks}${inBar(T, stops, x, r.color)}${mean(T, x, id, fmt)}</div>`, nowCell = esc(reading);
      // the name picks the row, so the reading is what opens the sensor from the keyboard
      if (active) nowCell = `<span class="val" ${button(`n:${id}`, say)}>${nowCell}</span>`;
      if (H) {
        let hbar = '<div class="hbar none"></div>';
        if (h) {
          const word = this._text('humidity'), hnow = h.now === null ? '–' : `${fmtH(h.now, r.hum)} %`;
          hbar = `<div class="hbar" data-entity="${esc(r.hum)}" title="${word} ${fmtH(h.mn, r.hum)}–${fmtH(h.mx, r.hum)} %">${inBar(H, H.stops, h)}${mean(H, h, r.hum, fmtH)}</div>`;
          nowCell = `<span>${nowCell}</span><span class="hnow${wetness(h.now)}" data-entity="${esc(r.hum)}" ${button(`h:${r.hum}`, `${word} ${fmtH(h.now, r.hum)} %${spoken(h.avg, r.hum, fmtH)}`)}>${hnow}</span>`;
        }
        bars = `<div class="bars">${bars}${hbar}</div>`;
      }
      const nowDiv = `<div class="now${isHum && !off ? wetness(now) : ''}"${off ? '' : tint(now)}>${nowCell}</div>`;
      return `<div class="row${active && this._pick === i ? ' me' : ''}${gone ? ' off' : ''}" data-entity="${esc(id)}">`
        + this._label(r, name, active ? [say, ...this._totals(r).map((t) => t.text)].join(', ') : say, active ? i : null) + (start ? nowDiv : '')
        + (bare ? bars : turn([`<div class="mn">${mn}</div>`, `<div class="mx">${mx}</div>`], flip).join(bars)) + `${start ? '' : nowDiv}</div>`;
    }).join('');
    const warn = (key, xs, vars) => { if (xs.length) html += `<div class="warn">${esc(this._text(key, { names: rows.filter((x) => xs.includes(x.r)).map((x) => x.name).join(', '), ...vars }))}</div>`; };
    warn('warn', other, { type: tx(this._hass.language, 'types', this._kind) ?? this._kind });
    warn('units', odd.filter((x) => !other.includes(x)), { unit });
    warn('no_stats', rows.filter((x) => x.now !== null && !x.s.attributes.state_class && x.mn === null && x.mx === null && !(x.r.min_entity && x.r.max_entity)).map((x) => x.r));
    if (!rows.length) html = `<div class="warn">${esc(this._text(c.include == null ? 'empty' : 'none'))}</div>`;
    else if (c.show_scale) {
      const tick = (t) => formatNum(t, loc);
      html += `<div class="axis">${T.labels(suffix === ' %' ? suffix : '', tick)}</div>${H ? `<div class="axis haxis">${H.labels(' %', tick)}</div>` : ''}`;
    }
    for (const [k, on] of Object.entries({ hum: !!H, start, bare, flip, means, picked: strip && this._pick != null })) this._rowsEl.classList.toggle(k, on);
    this._modeEl.classList.toggle('on', !!(c.chartOn && H));
    this._modeEl.querySelector('[data-mode="temp"]').textContent = unit && unit !== '%' ? unit : '°C';
    this._modeEl.setAttribute('aria-label', this._text('chart'));
    if (html !== this._html) {
      this._html = html;
      const focus = this.shadowRoot.activeElement?.dataset?.focus;
      this._rowsEl.innerHTML = html;
      this._thinAxis();
      if (focus) [...this._rowsEl.querySelectorAll('[data-focus]')].find((el) => el.dataset.focus === focus)?.focus();
    }
  }

  // the label cell is the row's keyboard target: Tab reaches it, Enter or Space opens the sensor (aria-label = the whole row)
  // pick = the row's number when its name picks it for the activity strip
  _label(r, name, say, pick) {
    const { row_label: show, chartOn } = this._config, color = esc(cssColor(r.color)), icon = show === 'icon' || show === 'both';
    const inside = icon ? `<ha-icon icon="${esc(this._icon(r))}" style="color:${color}"></ha-icon>${show === 'both' ? `<span>${esc(name)}</span>` : ''}`
      : `${chartOn ? `<span class="sw" style="background:${color}"></span>` : ''}${esc(name)}`;
    return `<div class="name${icon ? ' ic' : ''}" ${button(`r:${r.entity}`, say)}${pick == null ? '' : ` data-pick="${pick}" aria-pressed="${this._pick === pick}"`} title="${esc(name)}">${inside}</div>`;
  }

  // row icon, else the room's icon, else the sensor's, else one for the card's type
  _icon(r) {
    return r.icon || areaOf(this._hass, r.entity)?.icon || this._hass.entities?.[r.entity]?.icon || this._hass.states[r.entity]?.attributes.icon
      || profile(this._kind)?.icon || own({ humidity: 'mdi:water-percent', temperature: 'mdi:thermometer' }, this._kind) || 'mdi:gauge';
  }

  // humidity scale: 30–70 % (comfort band ± 10), widened to the data in steps of 10 (20 when wide)
  _humScale(vals, band, smin, smax) {
    const lo = smin ?? Math.max(0, Math.min(band[0] - 10, Math.floor(Math.min(...vals, 100) / 10) * 10));
    const hi = smax ?? Math.min(100, Math.max(band[1] + 10, Math.ceil(Math.max(...vals, 0) / 10) * 10));
    const step = hi - lo > 40 ? 20 : 10, from = smin ?? Math.floor(lo / step) * step;
    return { ...this._scale(from, Math.max(hi, from + 10), step), band, stops: humStops(band) };
  }

  _scale(lo, hi, step) {
    const span = hi - lo || 1;
    const flip = this._config.scale_reverse === true; // high values on the left
    const pos = (v) => { const p = Math.max(0, Math.min(100, ((v - lo) / span) * 100)); return flip ? 100 - p : p; };
    if (!(step > 0) || Math.abs(span) / step > MAX_TICKS) step = tickStep(Math.abs(span));
    const marks = [];
    for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9 && marks.length < MAX_TICKS; t += step) {
      const m = +t.toFixed(6);
      if (m === marks.at(-1)) break; // numbers too large for the step to move them
      marks.push(m);
    }
    return {
      lo,
      hi,
      pos,
      flip,
      ends: (a, b) => turn([pos(a), pos(b)], flip), // of a range: left, right
      ticks: marks.map((t) => `<div class="tick${pos(t) < 2 || pos(t) > 98 ? ' end' : ''}" style="left:${pos(t)}%"></div>`).join(''),
      labels: (last = '', f = String) => turn(marks.map((t, i) => `<span style="left:${pos(t)}%">${f(t)}${i === marks.length - 1 ? last : ''}</span>`), flip).join(''), // from left to right, for _thinAxis
    };
  }

  // min–max segment, coloured by the stops it covers; without stops (types without a profile) the row colour
  _seg(S, stops, mn, mx, color) {
    if (mn === null || mx === null) return '';
    let [l, rr] = S.ends(mn, mx);
    if (rr - l < 2) { const m = (l + rr) / 2; l = m - 1; rr = m + 1; }
    const inside = stops && mx > mn ? stops.filter(([at]) => at >= mn && at <= mx).map(([at, col]) => `${rgb(col)} ${+(((at - mn) / (mx - mn)) * 100).toFixed(1)}%`) : [];
    const bg = stops ? `linear-gradient(to ${S.flip ? 'left' : 'right'}, ${[colorAt(stops, mn), ...inside, colorAt(stops, mx)].join(', ')})`
      : HEX.test(color) ? rgb(color) : cssColor(color);
    return `<div class="seg" style="left:${l}%;width:${rr - l}%;background:${bg}"></div>`;
  }
}

if (!customElements.get('temp-range-card')) customElements.define('temp-range-card', TempRangeCard);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'temp-range-card')) {
  window.customCards.push({
    type: 'temp-range-card',
    name: tx(null, 'text', 'picker_name'),
    description: tx(null, 'text', 'picker_description'),
    preview: true,
    documentationURL: REPO, // the ? in the edit dialog
    // Add card → by entity: a temperature sensor on its own, and with the other rooms
    getEntitySuggestion(hass, entity) {
      const { ids, rooms } = perRoom(hass, entity), type = `custom:${this.type}`; // a dev build has another one
      if (!ids.includes(entity)) return null;
      const all = rooms.length > 1 && rooms.some((r) => r.entity === entity) ? [{ label: tx(hass.language, 'text', 'all_rooms'), config: { type, entities: rooms } }] : [];
      return [...all, { config: { type, entities: [{ entity }] } }];
    },
  });
}
// the name, the version and a bar from cold to warm with the dot of the current reading: styled text, drawn only in an open console
const banner = [
  ['Temperature Range Card', 'padding:2px 6px;border-radius:4px 0 0 4px;color:#fff;font-weight:600;background:#1f2226'],
  [VERSION, 'padding:2px 6px;border-radius:0 4px 4px 0;color:#fff;background:#3a3a3a'],
  [' 18° ', 'color:#3987e5;font-weight:600'],
  ['      ', 'font-size:8px;border-radius:6px 0 0 6px;background:linear-gradient(90deg,#1c5cab,#3987e5,#898781)'],
  ['●', 'font-size:8px;color:#fff;background:#898781'],
  ['          ', 'font-size:8px;border-radius:0 6px 6px 0;background:linear-gradient(90deg,#898781,#e66767,#c62f2f)'],
  [' 24° ', 'color:#e66767;font-weight:600'],
  [REPO, ''],
];
console.info(banner.map(([text]) => `%c${text}`).join(''), ...banner.map(([, css]) => css));
