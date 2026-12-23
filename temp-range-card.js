const VERSION = '0.8.0-beta.3';

const PALETTE = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#c2255c', '#e87ba4', '#6250d6',
  '#70adfb', '#b45004', '#0f8b8d', '#9b59b6', '#898781'];
const STOPS_C = [[14, '#1c5cab'], [17, '#3987e5'], [19, '#898781'], [21, '#898781'], [23, '#e66767'], [26, '#c62f2f']];
const TEMP_UNITS = ['°C', '°F', 'K'];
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
const RETRY_MS = 30000; // after a failed statistics request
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
const activityState = (id, state, attrs) => (id.startsWith('climate.') ? attrs?.hvac_action ?? (Object.hasOwn(MODES, state) ? `mode ${state}` : state) : state);
// heat | cool | on, or null while not active; states = the row's activity_state, else the usual ones
const activityKind = (state, states) => {
  const v = states && String(state).startsWith('mode ') ? MODES[state.slice(5)] : state; // activity_state: heat takes the mode's word for it
  return states && !states.includes(String(v).toLowerCase()) ? null : Object.hasOwn(ACTIVE, v) ? ACTIVE[v] : states ? 'on' : null;
};
// activity_state: one state, "a, b" or a list; unquoted on/off arrive as booleans in YAML dashboards
const activityStates = (r) => {
  const list = [r.activity_state ?? []].flat().flatMap((x) => (x === true ? 'on' : x === false ? 'off' : String(x ?? '').split(',')))
    .map((x) => x.trim().toLowerCase()).filter(Boolean).map((x) => (r.activity_entity?.startsWith('climate.') && MODES[x]) || x);
  return list.length ? list : null;
};

const num = (s) => { const x = s ? parseFloat(s.state) : NaN; return Number.isFinite(x) ? x : null; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hexRgb = (h) => {
  let x = String(h).replace('#', '');
  if (x.length === 3) x = x.split('').map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(x.substr(i, 2), 16));
};
const rgb = (h) => `rgb(${hexRgb(h).join(',')})`;
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
// colours written into inline CSS: hex, names, rgb()/hsl() with numbers, var(--x); anything else (url(), ;, …) is dropped
const cssColor = (c) => (typeof c === 'string' && (HEX.test(c) || /^[a-z]{3,30}$/i.test(c) || /^(rgb|hsl)a?\([\d\s.,%/]+\)$/i.test(c)
  || /^var\(--[\w-]+\)$/.test(c)) ? c : 'var(--secondary-text-color)');
const validStops = (s) => Array.isArray(s) && s.length > 0 && s.every((p) => Array.isArray(p)
  && ['number', 'string'].includes(typeof p[0]) && String(p[0]).trim() !== '' && Number.isFinite(Number(p[0])) && HEX.test(p[1]));
const colorAt = (stops, v) => {
  if (v <= stops[0][0]) return rgb(stops[0][1]);
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) {
      const f = (v - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
      const a = hexRgb(stops[i - 1][1]), b = hexRgb(stops[i][1]);
      return `rgb(${a.map((c, j) => Math.round(c + (b[j] - c) * f)).join(',')})`;
    }
  }
  return rgb(stops[stops.length - 1][1]);
};
// at most n ticks; 3- and 4-digit labels (battery, CO2) get 3 so they fit a narrow column
const MAX_TICKS = 50; // per scale, whatever the config says
const tickStep = (span, n = 6) => [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].find((s) => span / s <= n)
  || (span / 5000 <= n ? 5000 : 10 ** Math.ceil(Math.log10(span / n))); // huge scale_max: still at most n ticks
// 5-minute statistics are kept for 10 days by default; longer windows draw daily, past 90 days weekly means (smooth lines)
const chartPeriod = (hours) => (hours <= 240 ? '5minute' : hours <= 2160 ? 'day' : 'week');
const SENSOR_TYPES = ['temperature', 'humidity', ...Object.keys(PROFILES)];
const profile = (kind) => (Object.hasOwn(PROFILES, kind) ? PROFILES[kind] : undefined);
// Numbers as Home Assistant's own cards show them: the user's number format (profile), fixed decimals when given.
const NUMBER_LOCALES = { comma_decimal: ['en-US', 'en'], decimal_comma: ['de', 'es', 'it'], space_comma: ['fr', 'sv', 'cs'], quote_decimal: ['de-CH'], system: undefined };
const numberFormats = new Map();
const formatNum = (v, locale, digits) => {
  const none = locale?.number_format === 'none';
  const lang = none ? 'en-US' : Object.hasOwn(NUMBER_LOCALES, locale?.number_format) ? NUMBER_LOCALES[locale.number_format] : locale?.language;
  const opts = digits == null ? { maximumFractionDigits: 2 } : { minimumFractionDigits: digits, maximumFractionDigits: digits };
  if (none) opts.useGrouping = false;
  const key = JSON.stringify([lang, opts]);
  if (!numberFormats.has(key)) {
    let f;
    try { f = new Intl.NumberFormat(lang, opts); } catch (e) { f = new Intl.NumberFormat('en-US', opts); }
    numberFormats.set(key, f);
  }
  return numberFormats.get(key).format(v);
};
const list = (v) => (v == null ? [] : (Array.isArray(v) ? v : [v]).map(String));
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

const num_box = (extra = {}) => ({ number: { mode: 'box', ...extra } });
const SENSOR_FILTER = { domain: 'sensor' };
// Editor: sensors first, then header, rows, window; Scale, Chart and Humidity fold out.
const FORM_SCHEMA = [
  { name: 'entities', selector: { object: {
    multiple: true, reorder: true, label_field: 'entity', description_field: 'name',
    fields: {
      entity: { label: 'Sensor', required: true, selector: { entity: { filter: SENSOR_FILTER } } },
      name: { label: 'Name', description: 'Empty: the sensor name.', selector: { text: {} } },
      icon: { label: 'Icon', description: "Used when rows show icons. Empty: the room's icon.", selector: { icon: {} } },
      color: { label: 'Colour', description: 'Chart line and swatch, hex, e.g. #2a78d6. Empty: built-in palette.', selector: { text: {} } },
      humidity_entity: { label: 'Humidity sensor', description: 'Empty: the humidity sensor of the same device.', selector: { entity: { filter: { domain: 'sensor', device_class: 'humidity' } } } },
      humidity: { label: 'Show humidity', default: true, selector: { boolean: {} } },
      min_entity: { label: 'Min sensor', description: 'Optional: min from this sensor instead of the statistics.', selector: { entity: { filter: { domain: 'sensor' } } } },
      max_entity: { label: 'Max sensor', description: 'Optional: max from this sensor instead of the statistics.', selector: { entity: { filter: { domain: 'sensor' } } } },
      activity_entity: { label: 'Activity', description: 'Optional: a thermostat, window, door or switch. The chart shows when it was heating, cooling, open or on.', selector: { entity: {} } },
      activity_state: { label: 'Active state', description: 'Only for entities with other states, e.g. running. Several: separated by commas.', selector: { text: {} } },
      activity_color: { label: 'Activity colour', description: 'Hex, e.g. #9085e9. Empty: the text colour. Heating stays red, cooling blue.', selector: { text: {} } },
    },
  } } },
  { name: 'include', selector: { target: { entity: SENSOR_FILTER } } },
  { name: 'sensor_type', selector: { select: { mode: 'dropdown', options: [
    { value: 'temperature', label: 'Temperature' }, { value: 'humidity', label: 'Humidity' }, { value: 'battery', label: 'Battery' },
    { value: 'carbon_dioxide', label: 'CO2' }, { value: 'pm25', label: 'PM2.5' }] } } },
  { type: 'grid', name: '', schema: [{ name: 'title', selector: { text: {} } }, { name: 'icon', selector: { icon: {} } }] },
  { type: 'grid', name: '', schema: [
    { name: 'row_label', default: 'name', selector: { select: { mode: 'dropdown', options: [
      { value: 'name', label: 'Name' }, { value: 'icon', label: 'Icon' }, { value: 'both', label: 'Icon and name' }] } } },
    { name: 'name_width', selector: num_box({ min: 16, max: 300, unit_of_measurement: 'px' }) },
  ] },
  { name: 'reading_position', default: 'end', selector: { select: { mode: 'dropdown', options: [
    { value: 'end', label: 'At the end' }, { value: 'start', label: 'Next to the name' }] } } },
  { type: 'grid', name: '', schema: [
    { name: 'hours', selector: num_box({ min: 1, max: 8760, unit_of_measurement: 'h' }) },
    { name: 'decimals', selector: num_box({ min: 0, max: 2 }) },
  ] },
  { name: 'frame', default: true, selector: { boolean: {} } },
  { type: 'expandable', name: '', title: 'Scale', schema: [
    { name: 'show_scale', default: true, selector: { boolean: {} } },
    { type: 'grid', name: '', schema: [
      { name: 'scale_min', selector: num_box({ step: 1 }) },
      { name: 'scale_max', selector: num_box({ step: 1 }) },
    ] },
  ] },
  { type: 'expandable', name: '', title: 'Chart', schema: [
    { name: 'show_chart', default: true, selector: { boolean: {} } },
    { type: 'grid', name: 'chart', schema: [
      { name: 'min_y_axis', selector: num_box({ step: 'any' }) },
      { name: 'max_y_axis', selector: num_box({ step: 'any' }) },
      { name: 'fit_y_data', default: false, selector: { boolean: {} } },
      { name: 'height', selector: num_box({ min: 80, max: 1000, unit_of_measurement: 'px' }) },
      { name: 'period', selector: { select: { mode: 'dropdown', options: [
        { value: '5minute', label: '5 minutes' }, { value: 'hour', label: 'Hour' }, { value: 'day', label: 'Day' },
        { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }] } } },
    ] },
    { name: 'activity_dot', selector: num_box({ min: 0, max: 1440, unit_of_measurement: 'min' }) },
  ] },
  { type: 'expandable', name: '', title: 'Humidity', schema: [
    { type: 'grid', name: '', schema: [
      { name: 'humidity', default: true, selector: { boolean: {} } },
      { name: 'chart_mode', default: 'temperature', selector: { select: { mode: 'dropdown', options: [
        { value: 'temperature', label: 'Temperature' }, { value: 'humidity', label: 'Humidity' }] } } },
    ] },
    { type: 'grid', name: '', schema: [
      { name: 'humidity_scale_min', selector: num_box({ min: 0, max: 100, unit_of_measurement: '%' }) },
      { name: 'humidity_scale_max', selector: num_box({ min: 0, max: 100, unit_of_measurement: '%' }) },
    ] },
    { type: 'grid', name: 'humidity_chart', schema: [
      { name: 'min_y_axis', default: 30, selector: num_box({ step: 'any', unit_of_measurement: '%' }) },
      { name: 'max_y_axis', default: 70, selector: num_box({ step: 'any', unit_of_measurement: '%' }) },
      { name: 'fit_y_data', default: true, selector: { boolean: {} } },
    ] },
  ] },
];
const FORM_LABELS = {
  entities: 'Sensors', include: 'Also include', sensor_type: 'Sensor type', title: 'Title', icon: 'Title icon', row_label: 'Rows show', name_width: 'Name column',
  reading_position: 'Current reading',
  hours: 'Window', decimals: 'Decimals', frame: 'Card frame',
  show_scale: 'Scale row', scale_min: 'Scale min', scale_max: 'Scale max',
  show_chart: 'Chart', min_y_axis: 'Chart min', max_y_axis: 'Chart max', fit_y_data: 'Extend to fit data', height: 'Chart height', period: 'Chart points', activity_dot: 'Activity dot up to',
  humidity: 'Humidity', chart_mode: 'Chart starts on', humidity_scale_min: 'Humidity scale min', humidity_scale_max: 'Humidity scale max',
};
const FORM_HELPERS = {
  entities: 'Drag to reorder. Per sensor: name, icon, colour, humidity, optional min/max sensors and activity.',
  include: 'Areas, floors, labels or devices: their sensors of the card\'s type are added after the list. Hidden and diagnostic sensors are left out.',
  sensor_type: 'Empty: from the first sensor. One type per card.',
  hours: 'Empty: 24 h, on battery cards 30 days.',
  decimals: "Empty: the sensor's display precision, else 1 (0 on humidity, battery, CO2 and PM2.5 cards).",
  row_label: 'Icons leave the bars more room on a phone.',
  name_width: 'Empty: 100 px, 24 px with icons only.',
  reading_position: 'Next to the name: name and current reading first, then min, bar, max.',
  frame: 'Turn off inside a section that has its own background.',
  scale_min: 'Empty: from the data.',
  show_chart: 'Off: rows only, without the colour swatches.',
  height: 'Empty: the chart picks its own. 4 section rows = 248 px. Activity lines are added on top.',
  period: 'Empty: smoothed by the window (5 minutes, past 10 days daily, past 90 days weekly means). Hour: no smoothing on long windows.',
  activity_dot: 'Only for sensors with an activity: shorter times show as a dot, longer ones as a pill. Empty: 30 minutes on a 24 h window, more on longer ones.',
  humidity: 'Temperature cards: humidity bar under each temperature bar, and a °C / % switch on the chart.',
  chart_mode: 'Empty: °C. Each device then remembers the last switch.',
  humidity_scale_min: 'Empty: 30–70 %, widened to the data. Also the scale of humidity cards.',
};

// Texts in Home Assistant's language (the card: hass.language; editor and config errors: <html lang>, which HA sets).
// English is the source: FORM_SCHEMA, FORM_LABELS, FORM_HELPERS and en below; other languages overlay it, missing keys fall back.
const I18N = {
  en: {
    labels: FORM_LABELS,
    helpers: FORM_HELPERS,
    types: { temperature: 'temperature', humidity: 'humidity', battery: 'battery', carbon_dioxide: 'CO2', pm25: 'PM2.5' },
    text: {
      warn: '{names}: not a {type} sensor. One sensor type per card (sensor_type).',
      units: '{names}: not in {unit}. One unit per card.',
      none: 'No sensors match include.',
      humidity: 'Humidity',
      row: '{name}: {now}, min {min}, max {max}',
      chart: 'Chart',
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
      picker_name: 'Temperature Range Card (and more)',
      picker_description: 'Temperature chart plus one min / now / max range bar per room on a shared scale, with optional humidity. Also humidity, battery, CO2, PM2.5 and other sensors.',
    },
  },
  de: {
    labels: {
      entities: 'Sensoren', include: 'Zusätzlich einbeziehen', sensor_type: 'Sensortyp', title: 'Titel', icon: 'Titelsymbol', row_label: 'Zeilen zeigen',
      name_width: 'Namensspalte', reading_position: 'Aktueller Wert', hours: 'Zeitraum', decimals: 'Nachkommastellen', frame: 'Kartenrahmen',
      show_scale: 'Skalenzeile', scale_min: 'Skala min', scale_max: 'Skala max',
      show_chart: 'Diagramm', min_y_axis: 'Diagramm min', max_y_axis: 'Diagramm max', fit_y_data: 'An Daten anpassen', height: 'Diagrammhöhe', period: 'Diagrammpunkte', activity_dot: 'Aktivität als Punkt bis',
      humidity: 'Luftfeuchtigkeit', chart_mode: 'Diagramm startet mit', humidity_scale_min: 'Feuchteskala min', humidity_scale_max: 'Feuchteskala max',
    },
    helpers: {
      entities: 'Ziehen zum Sortieren. Pro Sensor: Name, Symbol, Farbe, Luftfeuchtigkeit, optional Min-/Max-Sensoren und Aktivität.',
      include: 'Bereiche, Etagen, Labels oder Geräte: ihre Sensoren vom Typ der Karte kommen nach der Liste dazu. Ausgeblendete und Diagnosesensoren bleiben draußen.',
      sensor_type: 'Leer: vom ersten Sensor. Ein Typ pro Karte.',
      hours: 'Leer: 24 h, bei Batterie-Karten 30 Tage.',
      decimals: 'Leer: die Anzeigegenauigkeit des Sensors, sonst 1 (0 bei Luftfeuchtigkeit, Batterie, CO2 und PM2.5).',
      row_label: 'Symbole lassen den Balken auf dem Handy mehr Platz.',
      name_width: 'Leer: 100 px, 24 px nur mit Symbolen.',
      reading_position: 'Neben dem Namen: Name und aktueller Wert zuerst, dann Min, Balken, Max.',
      frame: 'Ausschalten in einem Abschnitt mit eigenem Hintergrund.',
      scale_min: 'Leer: aus den Daten.',
      show_chart: 'Aus: nur Zeilen, ohne Farbmarken.',
      height: 'Leer: das Diagramm wählt selbst. 4 Abschnittszeilen = 248 px. Aktivitätslinien kommen dazu.',
      period: 'Leer: geglättet nach Zeitraum (5 Minuten, ab 10 Tagen Tages-, ab 90 Tagen Wochenmittel). Stunde: keine Glättung bei langen Zeiträumen.',
      activity_dot: 'Nur für Sensoren mit Aktivität: kürzere Zeiten sind ein Punkt, längere eine Pille. Leer: 30 Minuten bei 24 h, bei längeren Zeiträumen mehr.',
      humidity: 'Temperatur-Karten: Feuchtebalken unter jedem Temperaturbalken und ein °C / %-Schalter am Diagramm.',
      chart_mode: 'Leer: °C. Danach merkt sich jedes Gerät die letzte Wahl.',
      humidity_scale_min: 'Leer: 30–70 %, auf die Daten erweitert. Auch die Skala von Feuchte-Karten.',
    },
    fields: {
      entity: ['Sensor'], name: ['Name', 'Leer: der Sensorname.'], icon: ['Symbol', 'Wenn Zeilen Symbole zeigen. Leer: das Symbol des Raums.'],
      color: ['Farbe', 'Diagrammlinie und Farbmarke, hex, z. B. #2a78d6. Leer: eingebaute Palette.'],
      humidity_entity: ['Feuchtesensor', 'Leer: der Feuchtesensor desselben Geräts.'], humidity: ['Luftfeuchtigkeit zeigen'],
      min_entity: ['Min-Sensor', 'Optional: Minimum von diesem Sensor statt aus der Statistik.'],
      max_entity: ['Max-Sensor', 'Optional: Maximum von diesem Sensor statt aus der Statistik.'],
      activity_entity: ['Aktivität', 'Optional: Thermostat, Fenster, Tür oder Schalter. Das Diagramm zeigt, wann geheizt, gekühlt, offen oder an war.'],
      activity_state: ['Aktiver Zustand', 'Nur für Entitäten mit anderen Zuständen, z. B. running. Mehrere mit Komma trennen.'],
      activity_color: ['Aktivitätsfarbe', 'Hex, z. B. #9085e9. Leer: die Textfarbe. Heizen bleibt rot, Kühlen blau.'],
    },
    options: {
      temperature: 'Temperatur', humidity: 'Luftfeuchtigkeit', battery: 'Batterie', name: 'Name', icon: 'Symbol', both: 'Symbol und Name', end: 'Am Ende', start: 'Neben dem Namen',
      '5minute': '5 Minuten', hour: 'Stunde', day: 'Tag', week: 'Woche', month: 'Monat',
    },
    titles: { Scale: 'Skala', Chart: 'Diagramm', Humidity: 'Luftfeuchtigkeit' },
    types: { temperature: 'Temperatur', humidity: 'Luftfeuchtigkeit', battery: 'Batterie' },
    text: {
      warn: '{names}: kein Sensor vom Typ {type}. Ein Sensortyp pro Karte (sensor_type).',
      units: '{names}: nicht in {unit}. Eine Einheit pro Karte.',
      none: 'Keine Sensoren passen zu include.',
      humidity: 'Luftfeuchtigkeit',
      row: '{name}: {now}, Min. {min}, Max. {max}',
      chart: 'Diagramm',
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
      picker_name: 'Temperature Range Card (und mehr)',
      picker_description: 'Temperaturdiagramm plus ein Min-/Aktuell-/Max-Balken pro Raum auf gemeinsamer Skala, optional mit Luftfeuchtigkeit. Auch für Luftfeuchtigkeit, Batterie, CO2, PM2.5 und andere Sensoren.',
    },
  },
};
const langOf = (l) => {
  const x = String(l || globalThis.document?.documentElement?.lang || 'en').split('-')[0].toLowerCase();
  return Object.hasOwn(I18N, x) ? x : 'en';
};
const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined);
const tx = (l, sec, k, vars) => {
  const v = own(I18N[langOf(l)][sec], k) ?? own(I18N.en[sec], k);
  return typeof v === 'string' && vars ? v.replace(/\{(\w+)\}/g, (_, n) => vars[n]) : v;
};
// the editor schema in language l: object field labels, select options and fold-out titles (FORM_SCHEMA holds the English)
const localSchema = (schema, l) => schema.map((x) => {
  const y = { ...x };
  if (y.title) y.title = tx(l, 'titles', y.title) ?? y.title;
  if (y.schema) y.schema = localSchema(y.schema, l);
  const sel = y.selector;
  if (sel?.select) y.selector = { select: { ...sel.select, options: sel.select.options.map((o) => ({ ...o, label: tx(l, 'options', o.value) ?? o.label })) } };
  if (sel?.object) {
    y.selector = { object: { ...sel.object, fields: Object.fromEntries(Object.entries(sel.object.fields).map(([k, f]) => {
      const [label, description] = tx(l, 'fields', k) || [];
      return [k, { ...f, ...(label ? { label } : {}), ...(description ? { description } : {}) }];
    })) } };
  }
  return y;
});

// Theme variables (README → Theme): --trc-dry-color, --trc-wet-color, --trc-dot-color, --trc-dot-ring-color; everything else
// uses Home Assistant's own (--primary-color, --divider-color, …). Bar colours are computed from stops, so `stops` sets those.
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
  .hit { position: absolute; display: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .total { position: absolute; width: max-content; display: flex; gap: 12px; pointer-events: none; white-space: nowrap; font-size: 12px; font-weight: 500; line-height: 16px; color: var(--primary-text-color); }
  .total:empty { display: none; }
  .total > span { display: flex; align-items: center; gap: 4px; }
  .total.short .word { display: none; }
  .total ha-icon, .total ha-state-icon { --mdc-icon-size: 16px; width: 16px; height: 16px; display: block; }
  .mode button { all: unset; cursor: pointer; padding: 2px 10px; font-size: 12px; font-weight: 500; line-height: 18px; color: var(--secondary-text-color); }
  .mode button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; border-radius: 12px; }
  .name[tabindex]:focus-visible, .hnow[tabindex]:focus-visible, .val[tabindex]:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; border-radius: 4px; }
  .mode button[aria-pressed="true"] { background: var(--primary-color); color: var(--text-primary-color, #fff); }
  .rows { display: grid; grid-template-columns: var(--trc-name-width, 100px) minmax(4ch, auto) minmax(48px, 1fr) minmax(4ch, auto) minmax(6ch, auto);
    column-gap: 6px; row-gap: 14px; align-items: center; padding: 12px 12px 0; font-size: 13px; }
  .rows.loading { visibility: hidden; }
  .row { display: contents; cursor: pointer; }
  .name { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; color: var(--primary-text-color); }
  .name.ic { display: flex; align-items: center; gap: 6px; }
  .name.ic ha-icon { --mdc-icon-size: 18px; flex: none; }
  .name.ic span { overflow: hidden; text-overflow: ellipsis; }
  .sw { display: inline-block; width: 10px; height: 3px; border-radius: 2px; margin-right: 6px; vertical-align: middle; }
  .mn, .mx, .now { white-space: nowrap; }
  .mn, .mx { font-size: 13px; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
  .mn { text-align: right; }
  .now { font-size: 15px; font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; color: var(--primary-text-color); }
  .bar { position: relative; height: 8px; border-radius: 4px; background: var(--secondary-background-color); }
  .tick { position: absolute; top: 0; bottom: 0; width: 1px; background: var(--divider-color); }
  .seg { position: absolute; top: 0; bottom: 0; border-radius: 4px; }
  .dot { position: absolute; top: 50%; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%;
    background: var(--trc-dot-color, #fff); box-shadow: 0 0 0 2px var(--trc-dot-ring-color, rgba(0, 0, 0, 0.45)); }
  .axis { grid-column: 3; position: relative; height: 14px; font-size: 11px; color: var(--secondary-text-color); margin-top: -6px; }
  .axis span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
  .rows.hum { row-gap: 10px; }
  .bars { display: flex; flex-direction: column; gap: 5px; }
  .hbar { position: relative; height: 4px; border-radius: 2px; background: var(--secondary-background-color); }
  .hbar.none { visibility: hidden; }
  .hbar .band, .bar .band { position: absolute; top: -1px; bottom: -1px; background: var(--divider-color); }
  .hbar .seg { border-radius: 2px; }
  .hbar .dot { width: 6px; height: 6px; margin: -3px 0 0 -3px; box-shadow: 0 0 0 1.5px var(--trc-dot-ring-color, rgba(0, 0, 0, 0.45)); }
  .rows.hum .now { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.15; }
  .hnow { font-size: 11px; font-weight: 400; color: var(--secondary-text-color); }
  .hnow.dry, .now.dry { color: var(--trc-dry-color, #d08a2e); }
  .hnow.wet, .now.wet { color: var(--trc-wet-color, #3987e5); }
  .rows.picked .row:not(.me) > * { opacity: 0.55; }
  .warn { grid-column: 1 / -1; font-size: 12px; color: var(--secondary-text-color); }
  .axis.haxis { margin-top: -10px; }
  .rows.start { grid-template-columns: var(--trc-name-width, 100px) minmax(6ch, auto) minmax(4ch, auto) minmax(48px, 1fr) minmax(4ch, auto); }
  .rows.start .axis { grid-column: 4; }
  .rows.start .now { padding-right: 4px; }
  ha-card.frameless { background: none; border: none; box-shadow: none; border-radius: 0; padding: 0 0 4px; }
  .frameless .header, .frameless .chart { padding-left: 0; padding-right: 0; }
  .frameless .chart { padding-top: 0; }
  .frameless .chartbox > .mode { top: 8px; right: 8px; }
`;

class TempRangeCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._stats = {};
    this._fetchedAt = 0;
    this._token = 0;
  }

  static getConfigForm() {
    const l = langOf();
    return {
      schema: localSchema(FORM_SCHEMA, l),
      assertConfig: (config) => {
        if ((config.entities || []).some((e) => typeof e === 'string')) throw new Error(tx(l, 'text', 'err_bare'));
        if (config.chart === false) throw new Error(tx(l, 'text', 'err_chart'));
      },
      computeLabel: (schema) => tx(l, 'labels', schema.name),
      computeHelper: (schema) => tx(l, 'helpers', schema.name),
    };
  }

  // one temperature sensor per area, named after it (as the Overview does); else the first three
  static getStubConfig(hass) {
    const st = hass?.states || {}, ents = hass?.entities || {}, devs = hass?.devices || {}, areas = hass?.areas || {};
    const ids = Object.keys(st).filter((id) => {
      const a = st[id].attributes;
      return id.startsWith('sensor.') && a.device_class === 'temperature' && a.state_class === 'measurement'
        && !ents[id]?.hidden && !ents[id]?.entity_category;
    });
    const byArea = new Map();
    for (const id of ids) {
      const e = ents[id];
      const area = e?.area_id || (e?.device_id && devs[e.device_id]?.area_id);
      if (area && areas[area] && !byArea.has(area)) byArea.set(area, id);
    }
    let rows = [...byArea].sort(([a], [b]) => String(areas[a].name).localeCompare(String(areas[b].name)))
      .slice(0, 8).map(([area, entity]) => ({ entity, name: areas[area].name }));
    if (!rows.length) rows = ids.slice(0, 3).map((entity) => ({ entity }));
    return { entities: rows.length ? rows : [{ entity: 'sensor.temperature' }] };
  }

  setConfig(config) {
    const inc = config?.include;
    if (inc != null && (typeof inc !== 'object' || Array.isArray(inc))) {
      throw new Error(tx(this._hass?.language, 'text', 'err_include'));
    }
    if (!config || !Array.isArray(config.entities ?? []) || (!(config.entities || []).length && inc == null)) {
      throw new Error(tx(this._hass?.language, 'text', 'err_entities'));
    }
    if (config.sensor_type != null && !SENSOR_TYPES.includes(config.sensor_type)) {
      throw new Error(tx(this._hass?.language, 'text', 'err_sensor_type', { list: SENSOR_TYPES.join(', ') }));
    }
    if (config.stops != null && !validStops(config.stops)) {
      throw new Error(tx(this._hass?.language, 'text', 'err_stops'));
    }
    this._explicit = (config.entities || []).map((e, i) => {
      const o = typeof e === 'string' ? { entity: e } : { ...e };
      if (!o.entity) throw new Error(tx(this._hass?.language, 'text', 'err_entity', { i }));
      o.color = o.color || PALETTE[i % PALETTE.length];
      o.hum = null;
      o.activity_entity = String(o.activity_entity ?? '').includes('.') ? String(o.activity_entity) : undefined;
      o.activeStates = activityStates(o);
      return o;
    });
    this._rows = this._explicit.map((r) => ({ ...r }));
    this._kind = config.sensor_type || 'temperature';
    this._config = { chart: true, show_scale: true, humidity: true, row_label: 'name', ...config };
    this._config.name_width = Number(config.name_width) || (this._config.row_label === 'icon' ? 24 : 100);
    // numbers typed in YAML (the editor limits them): unusable values fall back to the default instead of breaking the card
    for (const k of ['scale_min', 'scale_max', 'humidity_scale_min', 'humidity_scale_max', 'hours', 'decimals', 'activity_dot']) {
      const v = config[k];
      if (v == null) continue;
      const n = typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? Number(v) : NaN;
      this._config[k] = Number.isFinite(n) && (k !== 'hours' || n > 0) ? n : undefined;
    }
    if (this._config.decimals != null) this._config.decimals = Math.min(20, Math.max(0, Math.trunc(this._config.decimals)));
    this._config.chartOn = config.chart !== false && config.show_chart !== false;
    this._token += 1;
    this._stats = {};
    this._fails = 0;
    this._fetchedAt = 0;
    this._resolvedFor = null;
    this._modeKey = 'temp-range-card:mode:' + (config.title || '') + ':' + this._explicit.map((r) => r.entity).join(',')
      + (inc != null ? ':' + JSON.stringify(inc) : '');
    let saved = null;
    try { saved = window.localStorage.getItem(this._modeKey); } catch (e) { /* no storage */ }
    this._wantMode = saved === 'hum' || saved === 'temp' ? saved : config.chart_mode === 'humidity' ? 'hum' : 'temp';
    this._mode = 'temp';
    this._html = null;
    this._ids = [];
    this._build();
    this._resetData();
    if (this._hass) this.hass = this._hass;
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    this._resolve(hass);
    const chart = this._charts[this._mode];
    if (chart) chart.hass = hass;
    else if (this._config.chartOn && !this._chartPending[this._mode]) this._makeChart(this._mode);
    this._update(false);
    if (this._liveActivity()) this._showActivity();
  }

  connectedCallback() {
    this._timer = setInterval(() => this._update(false), 60000);
    if (this._resize && this._rowsEl) this._resize.observe(this._rowsEl);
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
    const c = this._config;
    const mode = `<div class="mode" role="group" aria-label="${esc(tx(this._hass?.language, 'text', 'chart'))}"><button data-mode="temp" aria-pressed="true">°C</button><button data-mode="hum" aria-pressed="false">%</button></div>`;
    const header = c.title
      ? `<div class="header">${c.icon ? `<ha-icon icon="${esc(c.icon)}"></ha-icon>` : ''}${esc(c.title)}${mode}</div>` : '';
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card class="${c.frame === false ? 'frameless' : ''}">${header}`
      + `<div class="chartbox"><div class="chart"></div>${header ? '' : mode}<div class="hit" aria-hidden="true"></div><div class="total" aria-hidden="true"></div></div>`
      + `<div class="rows" style="--trc-name-width:${c.name_width}px"></div></ha-card>`;
    this._chartEl = this.shadowRoot.querySelector('.chart');
    this._rowsEl = this.shadowRoot.querySelector('.rows');
    this._modeEl = this.shadowRoot.querySelector('.mode');
    this._totalEl = this.shadowRoot.querySelector('.total'); // the picked row's; screen readers get it with the row's name
    this._hitEl = this.shadowRoot.querySelector('.hit'); // over the activity lines; the row's name does the same from the keyboard
    this._hitEl.addEventListener('click', (ev) => this._tapStrip(ev.clientY - this._hitEl.getBoundingClientRect().top));
    this._resize?.disconnect();
    if (window.ResizeObserver) (this._resize = new ResizeObserver(() => this._thinAxis())).observe(this._rowsEl);
    this._modeEl.addEventListener('click', (ev) => {
      const m = ev.composedPath().find((n) => n.dataset?.mode)?.dataset.mode;
      if (m) this._setMode(m);
    });
    const open = (ev) => {
      const pick = ev.composedPath().find((n) => n.dataset?.pick)?.dataset.pick;
      if (pick != null) { this._pickRow(+pick); return; }
      const el = ev.composedPath().find((n) => n.dataset?.entity);
      if (el) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: el.dataset.entity }, bubbles: true, composed: true }));
    };
    this._rowsEl.addEventListener('click', open);
    this._rowsEl.addEventListener('keydown', (ev) => {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.getAttribute?.('role') === 'button') { ev.preventDefault(); open(ev); }
    });
  }

  _pickRow(i) {
    this._pick = this._pick === i ? null : i;
    this._showActivity();
  }

  // a tap on the activity lines picks the nearest one's row
  _tapStrip(y) {
    const lines = this._strips[this._mode]?.lines || [], { top, line, gap } = STRIP;
    const n = Math.max(0, Math.min(lines.length - 1, Math.floor((y - top + gap / 2) / (line + gap))));
    if (lines.length) this._pickRow(lines[n]);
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
    this._token += 1;
    this._ids = this._rows.flatMap((r) => [r.entity, r.min_entity, r.max_entity, r.hum]).filter(Boolean);
    this._needsStats = this._rows.some((r) => !(r.min_entity && r.max_entity) || r.hum);
    this._fetchedAt = 0;
    this._loaded = !this._needsStats;
    this._rowsEl.classList.toggle('loading', !this._loaded);
    this._seen = null;
    this._charts = {};
    this._chartPending = {};
    this._strips = {};
    this._activity = {};
    this._activityAt = 0;
    this._activityTo = 0;
    this._activityIds = [];
    this._noStrip = false;
    this._pick = null;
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
    const ents = hass.entities || {}, devs = hass.devices || {}, areas = hass.areas || {};
    const rows = this._explicit.map((r) => ({ ...r, hum: null }));
    if (c.include != null && hass.entities) {
      const seen = new Set(rows.map((r) => r.entity));
      const ex = c.include.exclude ? targetEntities(hass, c.include.exclude) : { direct: [], indirect: [] };
      const out = new Set([...ex.direct, ...ex.indirect]);
      const { direct, indirect } = targetEntities(hass, c.include);
      const fits = (id) => {
        const a = hass.states[id]?.attributes;
        return id.startsWith('sensor.') && a?.device_class === kind && a.state_class === 'measurement';
      };
      const area = (id) => areas[ents[id]?.area_id || devs[ents[id]?.device_id]?.area_id];
      const name = (id) => String(hass.states[id]?.attributes.friendly_name || id);
      const found = [...new Set([...direct, ...indirect.filter(fits)])].filter((id) => !seen.has(id) && !out.has(id))
        .sort((a, b) => String(area(a)?.name ?? '\uffff').localeCompare(String(area(b)?.name ?? '\uffff')) || name(a).localeCompare(name(b)));
      const perArea = {};
      found.forEach((id) => { const a = area(id)?.area_id; if (a) perArea[a] = (perArea[a] || 0) + 1; });
      found.forEach((id) => {
        const a = area(id);
        rows.push({ entity: id, ...(a && perArea[a.area_id] === 1 ? { name: a.name } : {}), color: PALETTE[rows.length % PALETTE.length], hum: null });
      });
    }
    if (kind === 'temperature' && c.humidity !== false) {
      let byDevice = null;
      rows.forEach((r) => {
        if (r.humidity === false) return;
        if (r.humidity_entity) { r.hum = r.humidity_entity; return; }
        const dev = ents[r.entity]?.device_id;
        if (!dev) return;
        if (!byDevice) {
          byDevice = {};
          for (const e of Object.values(ents)) {
            if (e.device_id && e.entity_id.startsWith('sensor.') && hass.states[e.entity_id]?.attributes.device_class === 'humidity') {
              (byDevice[e.device_id] = byDevice[e.device_id] || []).push(e);
            }
          }
        }
        const found = byDevice[dev] || [];
        const twin = r.entity.replace('temperature', 'humidity');
        r.hum = (found.find((e) => e.entity_id === twin) || found.find((e) => !e.hidden && !e.entity_category) || found[0])?.entity_id || null;
      });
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
    this._mode = mode;
    this._wantMode = mode;
    try { window.localStorage.setItem(this._modeKey, mode); } catch (e) { /* no storage */ }
    if (this._hass && !this._charts[mode] && !this._chartPending[mode]) this._makeChart(mode);
    else if (this._charts[mode]) this._charts[mode].hass = this._hass;
    this._syncMode();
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
      const c = this._config;
      const { height, ...opts } = typeof c.chart === 'object' ? c.chart : {};
      if (!opts.period) delete opts.period; // cleared in the editor: back to the window's own period
      const hours = this._hours(), P = profile(this._kind) || {};
      const base0 = { ...CHART_DEFAULTS, period: chartPeriod(hours), days_to_show: hours / 24 };
      let cfg;
      // the % chart of a temperature card (its rows' humidity twins), or the only chart of a humidity card
      if (mode === 'hum' || this._kind === 'humidity') {
        const { min_y_axis, max_y_axis, fit_y_data, ...base } = opts;
        const band = c.humidity_comfort || HUM_COMFORT;
        const { height: _h, ...hopts } = typeof c.humidity_chart === 'object' ? c.humidity_chart : {};
        const src = mode === 'hum' ? this._rows.filter((r) => r.hum).map((r) => ({ ...r, entity: r.hum })) : this._rows;
        if (!src.length) return;
        cfg = {
          ...base0, ...base, min_y_axis: band[0] - 10, max_y_axis: band[1] + 10, fit_y_data: true, ...hopts,
          type: 'statistics-graph',
          entities: src.map((r) => ({ entity: r.entity, color: r.color, ...(r.name ? { name: r.name } : {}) })),
        };
      } else {
        if (!this._rows.length) return;
        cfg = {
          ...base0, min_y_axis: P.min, max_y_axis: P.max, ...opts,
          type: 'statistics-graph',
          entities: this._rows.map((r) => ({ entity: r.entity, color: r.color, ...(r.name ? { name: r.name } : {}) })),
        };
      }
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
      console.warn('temp-range-card: chart failed', e);
    } finally {
      if (token === this._token) this._chartPending[mode] = false;
    }
  }

  // a line for every activity Home Assistant has a history of, also when nothing happened in it; until the history is here, for every activity
  _hasLine(r) {
    const id = r.activity_entity;
    return !!id && (this._activityTo ? !!this._activity[id]?.some(([, state]) => !NO_STATE.includes(state)) : !!this._hass.states[id]);
  }

  // a set chart.height grows by the activity lines, so that they do not take their room from the curves; from the start, or
  // everything below jumps when they arrive
  _sizeChart() {
    const height = this._config.chart?.height, strips = Object.values(this._strips).map((s) => s.room || 0);
    const room = strips.length ? Math.max(...strips) : drawsStrip(this._hass) && !this._noStrip ? stripRoom(this._rows.filter((r) => this._hasLine(r)).length) : 0;
    this._chartEl.style.height = height == null ? '' : typeof height === 'number' ? `${height + room}px` : room ? `calc(${height} + ${room}px)` : String(height);
  }

  _update(force) {
    if (!this._hass || !this._config) return;
    if (this._needsStats && Date.now() - this._fetchedAt > REFRESH_MS) this._fetch();
    if (this._config.chartOn && Date.now() - this._activityAt > REFRESH_MS) this._fetchActivity();
    const seen = this._ids.map((id) => this._hass.states[id]);
    const changed = !this._seen || seen.some((s, i) => s !== this._seen[i]);
    this._seen = seen;
    if (force || changed) this._render();
  }

  async _fetch() {
    if (this._fetching) return;
    this._fetching = true;
    this._fetchedAt = Date.now();
    const token = this._token;
    const hours = this._hours();
    try {
      const ids = [...new Set([
        ...this._rows.filter((r) => !(r.min_entity && r.max_entity)).map((r) => r.entity),
        ...this._rows.map((r) => r.hum).filter(Boolean),
      ])].filter((id) => this._hass.states[id]);
      const res = await Promise.all(ids.map((id) => {
        const unit = this._hass.states[id].attributes.unit_of_measurement;
        const msg = { type: 'recorder/statistic_during_period', statistic_id: id, types: ['min', 'max'], rolling_window: { duration: { hours } } };
        if (TEMP_UNITS.includes(unit)) msg.units = { temperature: unit };
        return this._hass.callWS(msg).catch(() => null);
      }));
      if (token !== this._token) return;
      ids.forEach((id, i) => { if (res[i] || !(id in this._stats)) this._stats[id] = res[i]; });
      this._fails = res.some((x) => !x) ? (this._fails || 0) + 1 : 0;
      if (this._fails) this._fetchedAt = Date.now() - REFRESH_MS + Math.min(REFRESH_MS, RETRY_MS * 2 ** (this._fails - 1));
      this._loaded = true;
      this._rowsEl.classList.remove('loading');
      this._render();
    } finally {
      this._fetching = false;
      if (token !== this._token) this._update(true);
    }
  }

  // The whole window only once, then just what is new: some thermostats write thousands of states a day.
  async _fetchActivity() {
    this._activityAt = Date.now();
    const ids = [...new Set(this._rows.map((r) => r.activity_entity).filter((id) => id && this._hass.states[id]))];
    if (!ids.length) return;
    const token = this._token, now = Date.now(), start = now - Math.min(ACTIVITY_HOURS, this._hours() + 1) * 3600000; // the chart starts an hour early
    const from = ids.every((id) => this._activityIds.includes(id)) ? Math.max(start, this._activityTo - ACTIVITY_OVERLAP) : start;
    const res = await this._hass.callWS({
      type: 'history/history_during_period', entity_ids: ids, minimal_response: true, no_attributes: !ids.some((id) => id.startsWith('climate.')),
      start_time: new Date(from).toISOString(), end_time: new Date(now).toISOString(),
    }).catch(() => null);
    if (token !== this._token) return;
    if (!res) { this._activityAt = now - REFRESH_MS + RETRY_MS; return; }
    this._activityTo = now;
    this._activityIds = ids;
    for (const id of ids) {
      if (!res[id]?.length) { // no history: no line, unless the state is older than the window (the recorder has dropped it)
        const s = this._hass.states[id];
        if (from === start && Date.parse(s.last_updated) <= start) this._activity[id] = [[start, activityState(id, s.state, s.attributes)]];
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
    for (const [id, log] of Object.entries(this._activity || {})) {
      const s = this._hass.states[id];
      const state = s ? activityState(id, s.state, s.attributes) : null;
      if (state === (log[log.length - 1]?.[1] ?? null)) continue;
      log.push([Date.parse(s?.last_updated) || Date.now(), state]);
      changed = true;
    }
    return changed;
  }

  // stretches [from, to, kind] in which the row's activity_entity was active
  _runs(r, hours = ACTIVITY_HOURS) {
    const now = Date.now(), start = now - hours * 3600000, runs = [];
    (this._activity[r.activity_entity] || []).forEach(([t, state], i, log) => {
      const kind = activityKind(state, r.activeStates);
      const a = Math.max(t, start), b = Math.min(log[i + 1]?.[0] ?? now, now), last = runs[runs.length - 1];
      if (!kind || b <= a) return;
      if (last && last[2] === kind && last[1] >= a) last[1] = b;
      else runs.push([a, b, kind]);
    });
    return runs;
  }

  // active times shorter than this are a dot, in ms: activity_dot in minutes, else 1/48 of the window (30 min of 24 h)
  _dotLimit() {
    const min = this._config.activity_dot;
    return (min >= 0 ? min : this._hours() * 1.25) * 60000;
  }

  // totals within the card's window, e.g. [{ kind: 'heat', raw: 'heating', label: 'Heating', amount: '4.3 h (5×)', text: both }]; words in Home Assistant's language
  _totals(r) {
    const h = this._hass, id = r.activity_entity, s = h.states[id], domain = id.split('.')[0], climate = domain === 'climate';
    const runs = this._runs(r, Math.min(ACTIVITY_HOURS, this._hours()));
    const kinds = ['heat', 'cool', 'on'].filter((k) => runs.some((x) => x[2] === k));
    return (kinds.length ? kinds : [r.activeStates ? activityKind(r.activeStates[0], r.activeStates) : climate ? 'heat' : 'on']).map((kind) => {
      const mine = runs.filter((x) => x[2] === kind), min = mine.reduce((sum, [a, b]) => sum + b - a, 0) / 60000;
      const usual = { heat: 'heating', cool: 'cooling', on: ['cover', 'valve'].includes(domain) ? 'open' : 'on' }[kind];
      const own = kind === 'on' && r.activeStates?.filter((x) => activityKind(x, r.activeStates) === 'on'); // activity_state: its own word, "Active" for several
      const raw = own ? own[0] : usual;
      const word = String((own?.length > 1 ? tx(h.language, 'text', 'active') : s && !(climate && raw === 'on') && (climate ? h.formatEntityAttributeValue?.(s, 'hvac_action', raw) : h.formatEntityState?.(s, raw))) || (own ? raw : tx(h.language, 'text', kind)));
      const time = min >= 59.5 ? `${formatNum(min / 60, h.locale || { language: h.language }, 1)} h` : min > 0 && min < 1 ? '<1 min' : `${Math.round(min)} min`;
      const label = `${word[0].toUpperCase()}${word.slice(1)}`, amount = `${time}${mine.length ? ` (${mine.length}×)` : ''}`;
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

  // the picked row's total above the plot's right edge: icon in the colour of its background, then the text
  _showTotal() {
    this._placeHit();
    const strip = this._liveStrip(), r = this._rows[this._pick], s = r && this._hass.states[r.activity_entity];
    if (!strip?.box || !s) { this._totalEl.replaceChildren(); return; }
    this._totalEl.replaceChildren(...this._totals(r).map(({ kind, raw, label, amount }) => {
      const el = document.createElement('span'), known = ACTIVITY_ICONS[kind] || (s.entity_id.startsWith('climate.') && ACTIVITY_ICONS[raw]);
      const icon = document.createElement(known ? 'ha-icon' : 'ha-state-icon');
      if (known) icon.setAttribute('icon', known); else Object.assign(icon, { hass: this._hass, stateObj: s, stateValue: raw });
      icon.style.color = cssColor((kind === 'on' && r.activity_color) || ACTIVITY_COLORS[kind]);
      const word = document.createElement('span');
      word.className = 'word';
      word.textContent = label;
      el.append(icon, word, amount);
      return el;
    }));
    this._placeTotal(strip);
  }

  // An element of the card over the lines, not a click handler in the chart: Home Assistant zooms the chart on a double tap,
  // and a row switched on and off is one.
  _placeHit() {
    const { ec, box, lines, room } = this._liveStrip() || {}, el = this._hitEl;
    if (!box || !lines?.length) { el.style.display = 'none'; return; }
    const dom = ec.getDom().getBoundingClientRect(), outer = el.parentNode.getBoundingClientRect();
    if (!dom.width) return; // not on screen: placed with the next draw
    el.style.cssText = `display: block; left: ${dom.left - outer.left + box.x}px; top: ${dom.top - outer.top + box.y + box.height}px; width: ${box.width}px; height: ${room + 4}px`;
  }

  _placeTotal({ ec, box }) {
    const dom = ec.getDom().getBoundingClientRect(), outer = this._totalEl.parentNode.getBoundingClientRect();
    if (!dom.width) return; // not on screen: placed with the next draw
    const toggle = this._totalEl.parentNode.contains(this._modeEl) ? this._modeEl.offsetWidth : 0; // no header: the °C / % switch sits there
    const taken = toggle ? toggle + 16 : 0;
    this._totalEl.style.fontFamily = ec.getOption().textStyle?.fontFamily || ''; // part of the chart: its font, not the theme's
    this._totalEl.style.right = `${outer.right - dom.left - box.x - box.width + taken}px`;
    this._totalEl.classList.remove('short');
    this._totalEl.classList.toggle('short', this._totalEl.offsetWidth > box.width - taken); // too long: the icons say it
    const mode = toggle && this._modeEl.getBoundingClientRect(); // level with the switch, else with the unit above the axis
    this._totalEl.style.bottom = `${mode ? outer.bottom - (mode.top + mode.bottom) / 2 - 8 : outer.bottom - dom.top - box.y + 2}px`;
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
    const missing = () => this._strips[mode] === strip && strip.box && !ec.isDisposed?.() && !this._stripShown(strip);
    ec.on('rendered', () => { if (missing()) queueMicrotask(() => { if (missing()) this._drawStrip(mode); }); });
    this._showActivity();
  }

  _stripShown({ ec, box }) {
    return ec.containPixel({ seriesId: 'trc-strip' }, [box.x + box.width / 2, box.y + box.height / 2]);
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
    const style = getComputedStyle(this), { top, line, gap, rest, pill, inset } = STRIP, limit = this._dotLimit();
    const color = (c) => { const v = /^var\((--[\w-]+)\)$/.exec(c); return (v ? style.getPropertyValue(v[1]).trim() : c) || '#898781'; };
    const picked = this._pick;
    const rows = this._rows.map((r, i) => ({ r, i, color: color(cssColor(r.color)), runs: r.activity_entity ? this._runs(r) : [] }));
    const lines = rows.filter(({ r }) => this._hasLine(r));
    strip.lines = lines.map((x) => x.i);
    const room = strip.room = stripRoom(lines.length);
    const rect = (x, y, width, height, fill, opacity, r = 0) => ({ type: 'rect', shape: { x, y, width, height, r }, style: { fill, opacity } });
    // null when empty: ECharts keeps the old marks of a group that lost all its children
    const group = (children) => (children.length ? { type: 'group', children } : null);
    // from-to in px, at least min wide, inside the plot; null when outside
    const span = (api, box, [a, b], min) => {
      const right = box.x + box.width, x0 = Math.max(box.x, api.coord([a, 0])[0]), x1 = Math.min(right, api.coord([b, 0])[0]);
      if (x1 < box.x || x0 > right) return null;
      const w = Math.max(min, x1 - x0);
      return [Math.min(x0, right - w), w];
    };
    const meaning = (kind, r) => color(kind === 'on' && r.activity_color ? cssColor(r.activity_color) : ACTIVITY_COLORS[kind]);
    // whole pixels, so that borders stay sharp on every display
    const drawLines = (params, api) => {
      const box = params.coordSys, kids = [], left = Math.round(box.x), right = Math.round(box.x + box.width);
      strip.box = { x: box.x, y: box.y, width: box.width, height: box.height };
      lines.forEach(({ r, i, color: c, runs }, n) => {
        const log = this._activity[r.activity_entity];
        if (!log) return; // not here yet, its room is
        const y = Math.round(box.y + box.height) + top + n * (line + gap), o = picked != null && picked !== i ? 0.3 : 1;
        const pills = []; // [from, to, fillings]: border in the row's colour, filling = what it did
        for (const run of runs) {
          const at = span(api, box, run, 0);
          if (!at) continue;
          const w = run[1] - run[0] < limit - 1000 ? line : Math.max(pill, Math.round(at[1]));
          const x = Math.max(left, Math.min(right - w, Math.round(at[0] + (at[1] - w) / 2)));
          const fill = [x + inset, x + w - inset, run[2]], last = pills[pills.length - 1];
          if (!last || x > last[1]) { pills.push([x, x + w, [fill]]); continue; }
          last[1] = Math.max(last[1], x + w); // too close for two borders: one around both
          const before = last[2][last[2].length - 1];
          if (before[2] === fill[2] && fill[0] <= before[1]) before[1] = Math.max(before[1], fill[1]); else last[2].push(fill);
        }
        // resting line, from where the history starts
        let from = Math.max(left, Math.round(api.coord([log[0][0], 0])[0]));
        const resting = (to) => { if (to > from) kids.push(rect(from, y + (line - rest) / 2, to - from, rest, c, 0.5 * o)); };
        for (const [a, b, fills] of pills) {
          resting(a);
          from = b;
          kids.push({ type: 'rect', shape: { x: a + 0.5, y: y + 0.5, width: b - a - 1, height: line - 1, r: (line - 1) / 2 }, style: { fill: 'none', stroke: c, lineWidth: 1, opacity: o } });
          for (const [f, t, kind] of fills) kids.push(rect(f, y + inset, t - f, line - 2 * inset, meaning(kind, r), o, line / 2 - inset));
        }
        resting(right);
      });
      if (mode === this._mode) { // the chart was resized
        this._placeHit();
        if (picked != null) this._placeTotal(strip);
      }
      return group(kids);
    };
    const drawBack = (params, api) => {
      const box = params.coordSys;
      return group((picked == null ? [] : rows[picked].runs).flatMap((run) => {
        const at = span(api, box, run, 3);
        return at ? [rect(at[0], box.y, at[1], box.height, meaning(run[2], rows[picked].r), 0.24)] : [];
      }));
    };
    // no x/y encoding: zooming must not filter them out, and the scale must not count them; no tooltip: they are not readings
    const own = { type: 'custom', silent: true, animation: false, tooltip: { show: false }, encode: { x: -1, y: -1 }, data: [[0]] };
    const series = [{ ...own, id: 'trc-strip', z: 3, clip: false, renderItem: drawLines }, { ...own, id: 'trc-back', z: 1, clip: true, renderItem: drawBack }];
    if (picked != null || strip.styled) { // the picked row's curve stands out (HA's own lines are 1.5 px)
      const ids = (strip.ec.getOption().series || []).map((x) => String(x.id));
      rows.forEach(({ r, i }) => ids.filter((id) => id.startsWith(`${mode === 'hum' ? r.hum : r.entity}-`)).forEach((id) => {
        const opacity = picked != null && picked !== i ? 0.3 : 1;
        series.push({ id, z: picked === i ? 4 : 2, lineStyle: { opacity, width: picked === i ? 2.2 : 1.5 }, itemStyle: { opacity } });
      }));
      strip.styled = picked != null;
    }
    return { xAxis: [{ axisLabel: { margin: 8 + room } }], series };
  }

  // live value plus the stats min/max, widened by the live value
  _range(id) {
    const now = num(this._hass.states[id]);
    const v = this._stats[id];
    let mn = Number.isFinite(v?.min) ? v.min : null;
    let mx = Number.isFinite(v?.max) ? v.max : null;
    if (now !== null) {
      if (mn !== null) mn = Math.min(mn, now);
      if (mx !== null) mx = Math.max(mx, now);
    }
    return { now, mn, mx };
  }

  _values() {
    const st = this._hass.states;
    return this._rows.map((r) => {
      const s = st[r.entity];
      let { now, mn, mx } = this._range(r.entity);
      if (r.min_entity && r.max_entity) {
        mn = num(st[r.min_entity]);
        mx = num(st[r.max_entity]);
      }
      const h = r.hum ? this._range(r.hum) : null;
      return { r, s, now, mn, mx, h, name: r.name || s?.attributes.friendly_name || r.entity };
    });
  }

  _render() {
    const c = this._config;
    const rows = this._values();
    const unit = rows.find((x) => x.s)?.s.attributes.unit_of_measurement;
    const isHum = this._kind === 'humidity', isTemp = this._kind === 'temperature', P = profile(this._kind);
    const band = c.humidity_comfort || HUM_COMFORT;
    // decimals: the card's option, else the sensor's display precision (entity settings), else 1 (0 on humidity and presets)
    const loc = this._hass.locale || { language: this._hass.language };
    const lang = this._hass.language || loc.language, T_ = (k, vars) => tx(lang, 'text', k, vars);
    const ents = this._hass.entities || {};
    const digits = (id, dflt) => c.decimals ?? ents[id]?.display_precision ?? dflt;
    const fmt = (v, id) => (v === null ? '–' : formatNum(v, loc, digits(id, isHum || P ? 0 : 1)));
    const fmtH = (v, id) => (v === null ? '–' : formatNum(v, loc, ents[id]?.display_precision ?? 0));
    const tickFmt = (t) => formatNum(t, loc);
    let T, stops, suffix;
    if (isHum) {
      T = this._humScale(rows.flatMap((x) => [x.mn, x.mx, x.now]), band, c.humidity_scale_min ?? c.scale_min, c.humidity_scale_max ?? c.scale_max);
      stops = c.stops || T.stops;
      suffix = ' %';
    } else {
      const lows = rows.flatMap((x) => [x.mn, x.now]).filter((x) => x !== null);
      const highs = rows.flatMap((x) => [x.mx, x.now]).filter((x) => x !== null);
      const lo = c.scale_min ?? P?.min ?? (lows.length ? Math.floor(Math.min(...lows)) : 0);
      const hi = c.scale_max ?? P?.max ?? Math.max(highs.length ? Math.ceil(Math.max(...highs)) : lo + 2, lo + 2);
      T = this._scale(lo, hi, tickStep(hi - lo || 1, hi >= 100 ? 3 : 6));
      stops = c.stops || (!isTemp ? P?.stops : unit === '°F' ? STOPS_C.map(([t, col]) => [t * 9 / 5 + 32, col]) : STOPS_C);
      suffix = !isTemp ? (unit ? ` ${unit}` : '') : unit === 'K' ? ' K' : '°'; // raw: esc() where it meets HTML
    }
    const bandDiv = (S) => `<div class="band" style="left:${S.pos(S.band[0])}%;width:${S.pos(S.band[1]) - S.pos(S.band[0])}%"></div>`;
    const wetness = (v, S) => (v === null ? '' : v < S.band[0] ? ' dry' : v > S.band[1] ? ' wet' : '');
    // presets: the reading takes the bar colour once it leaves neutral grey (a battery's range can be a sliver)
    const tint = (v) => { const t = P && v !== null ? colorAt(stops, v) : null; return t && t !== rgb('#898781') ? ` style="color:${t}"` : ''; };

    const H = rows.some((x) => x.h)
      ? this._humScale(rows.flatMap((x) => (x.h ? [x.h.mn, x.h.mx, x.h.now] : [])), band, c.humidity_scale_min, c.humidity_scale_max) : null;

    const start = c.reading_position === 'start';
    const strip = !!this._strips[this._mode]; // names pick their row only while the chart shows a strip
    let html = rows.map(({ r, now, mn, mx, h, name }, i) => {
      const active = strip && !!this._hass.states[r.activity_entity];
      const say = T_('row', { name, now: now === null ? '–' : fmt(now, r.entity) + suffix, min: fmt(mn, r.entity), max: fmt(mx, r.entity) });
      const bar = `<div class="bar">${T.ticks}${isHum ? bandDiv(T) : ''}${this._seg(T, stops, mn, mx, r.color)}${now !== null ? `<div class="dot" style="left:${T.pos(now)}%"></div>` : ''}</div>`;
      let bars = bar, nowCell = now === null ? '–' : fmt(now, r.entity) + esc(suffix);
      // the name picks the row, so the reading is what opens the sensor from the keyboard
      if (active) nowCell = `<span class="val" role="button" tabindex="0" data-focus="n:${esc(r.entity)}" aria-label="${esc(say)}">${nowCell}</span>`;
      if (H) {
        let hbar = '<div class="hbar none"></div>';
        if (h) {
          const tip = `${T_('humidity')} ${fmtH(h.mn, r.hum)}–${fmtH(h.mx, r.hum)} %`;
          hbar = `<div class="hbar" data-entity="${esc(r.hum)}" title="${tip}">`
            + bandDiv(H)
            + `${this._seg(H, H.stops, h.mn, h.mx)}${h.now !== null ? `<div class="dot" style="left:${H.pos(h.now)}%"></div>` : ''}</div>`;
          nowCell = `<span>${nowCell}</span><span class="hnow${wetness(h.now, H)}" data-entity="${esc(r.hum)}" role="button" tabindex="0" data-focus="h:${esc(r.hum)}" aria-label="${T_('humidity')} ${fmtH(h.now, r.hum)} %">${h.now === null ? '–' : fmtH(h.now, r.hum) + ' %'}</span>`;
        }
        bars = `<div class="bars">${bar}${hbar}</div>`;
      }
      const nowDiv = `<div class="now${isHum ? wetness(now, T) : ''}"${tint(now)}>${nowCell}</div>`;
      return `<div class="row${active && this._pick === i ? ' me' : ''}" data-entity="${esc(r.entity)}">`
        + this._label(r, name, active ? [say, ...this._totals(r).map((t) => t.text)].join(', ') : say, active ? i : null) + (start ? nowDiv : '')
        + `<div class="mn">${fmt(mn, r.entity)}</div>${bars}`
        + `<div class="mx">${fmt(mx, r.entity)}</div>${start ? '' : nowDiv}</div>`;
    }).join('');
    // one type per card: other-type sensors still render, with a hint (sensors without a device_class are fine)
    const other = rows.filter((x) => x.s?.attributes.device_class && x.s.attributes.device_class !== this._kind);
    if (other.length) {
      html += `<div class="warn">${esc(T_('warn', { names: other.map((x) => x.name).join(', '), type: tx(lang, 'types', this._kind) ?? this._kind }))}</div>`;
    }
    const odd = rows.filter((x) => x.s?.attributes.unit_of_measurement && x.s.attributes.unit_of_measurement !== unit && !other.includes(x));
    if (odd.length) html += `<div class="warn">${esc(T_('units', { names: odd.map((x) => x.name).join(', '), unit }))}</div>`;
    if (!rows.length) html = `<div class="warn">${esc(T_('none'))}</div>`;
    if (c.show_scale && rows.length) {
      html += `<div class="axis">${T.labels(isHum || (!isTemp && unit === '%') ? ' %' : '', tickFmt)}</div>`;
      if (H) html += `<div class="axis haxis">${H.labels(' %', tickFmt)}</div>`;
    }
    this._rowsEl.classList.toggle('hum', !!H);
    this._rowsEl.classList.toggle('start', start);
    this._rowsEl.classList.toggle('picked', strip && this._pick != null);
    this._modeEl.classList.toggle('on', !!(c.chartOn && H));
    this._modeEl.querySelector('[data-mode="temp"]').textContent = unit && unit !== '%' ? unit : '°C';
    this._modeEl.setAttribute('aria-label', T_('chart'));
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
    const c = this._config;
    const a11y = `role="button" tabindex="0" data-focus="r:${esc(r.entity)}" aria-label="${esc(say)}"${pick == null ? '' : ` data-pick="${pick}" aria-pressed="${this._pick === pick}"`}`;
    if (c.row_label !== 'icon' && c.row_label !== 'both') {
      return `<div class="name" ${a11y} title="${esc(name)}">${c.chartOn ? `<span class="sw" style="background:${esc(cssColor(r.color))}"></span>` : ''}${esc(name)}</div>`;
    }
    return `<div class="name ic" ${a11y} title="${esc(name)}"><ha-icon icon="${esc(this._icon(r))}" style="color:${esc(cssColor(r.color))}"></ha-icon>`
      + `${c.row_label === 'both' ? `<span>${esc(name)}</span>` : ''}</div>`;
  }

  // row icon, else the room's icon, else the sensor's, else one for the card's type
  _icon(r) {
    if (r.icon) return r.icon;
    const h = this._hass;
    const e = h.entities?.[r.entity];
    const area = e?.area_id || (e?.device_id && h.devices?.[e.device_id]?.area_id);
    return (area && h.areas?.[area]?.icon) || e?.icon || h.states[r.entity]?.attributes.icon
      || (this._kind === 'humidity' ? 'mdi:water-percent' : profile(this._kind)?.icon || (this._kind === 'temperature' ? 'mdi:thermometer' : 'mdi:gauge'));
  }

  // humidity scale: 30–70 % (comfort band ± 10), widened to the data in steps of 10 (20 when wide)
  _humScale(vals, band, smin, smax) {
    const hv = vals.filter((x) => x !== null);
    const hlo = smin ?? Math.max(0, Math.min(band[0] - 10, Math.floor(Math.min(...hv, 100) / 10) * 10));
    const hhi = smax ?? Math.min(100, Math.max(band[1] + 10, Math.ceil(Math.max(...hv, 0) / 10) * 10));
    const hstep = hhi - hlo > 40 ? 20 : 10;
    const hlo2 = smin ?? Math.floor(hlo / hstep) * hstep;
    return { ...this._scale(hlo2, Math.max(hhi, hlo2 + 10), hstep), band, stops: humStops(band) };
  }

  _scale(lo, hi, step) {
    const span = hi - lo || 1;
    const pos = (v) => Math.max(0, Math.min(100, ((v - lo) / span) * 100));
    if (!(step > 0) || Math.abs(span) / step > MAX_TICKS) step = tickStep(Math.abs(span));
    const marks = [];
    for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9 && marks.length < MAX_TICKS; t += step) {
      const m = +t.toFixed(6);
      if (m === marks[marks.length - 1]) break; // numbers too large for the step to move them
      marks.push(m);
    }
    return {
      pos,
      ticks: marks.map((t) => `<div class="tick" style="left:${pos(t)}%"></div>`).join(''),
      labels: (last = '', f = String) => marks.map((t, i) => `<span style="left:${pos(t)}%">${f(t)}${i === marks.length - 1 ? last : ''}</span>`).join(''),
    };
  }

  // min–max segment, coloured by the stops along its length; without stops (types without a profile) the row colour
  _seg(S, stops, mn, mx, color) {
    if (mn === null || mx === null) return '';
    let l = S.pos(mn), rr = S.pos(mx);
    if (rr - l < 2) { const m = (l + rr) / 2; l = m - 1; rr = m + 1; }
    const bg = stops ? `linear-gradient(to right, ${[0, 0.25, 0.5, 0.75, 1].map((f) => colorAt(stops, mn + (mx - mn) * f)).join(', ')})`
      : HEX.test(color) ? rgb(color) : 'var(--primary-color)';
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
  });
}
console.info(`%c TEMP-RANGE-CARD %c v${VERSION} `, 'color:#fff;background:#2a78d6;font-weight:600', 'color:#2a78d6');
