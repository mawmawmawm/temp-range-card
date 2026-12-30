// Sensor attributes (unit, device_class) never reach the HTML as written; unusable numbers from YAML fall back to defaults.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
w.loadCardHelpers = async () => ({ createCardElement: () => w.document.createElement('div') });
w.eval(src);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EVIL = '<img src=x onerror="window.pwned=1">';
const s = (id, v, attrs) => ({ entity_id: id, state: String(v), attributes: { friendly_name: id.split('.')[1], state_class: 'measurement', ...attrs } });
const states = {
  'sensor.power': s('sensor.power', 120.5, { device_class: 'power', unit_of_measurement: `W${EVIL}` }),
  'sensor.temp': s('sensor.temp', 20.4, { device_class: 'temperature', unit_of_measurement: '°C' }),
  'sensor.odd': s('sensor.odd', 3, { device_class: EVIL, unit_of_measurement: 'x' }),
  'sensor.proto': s('sensor.proto', 7, { device_class: 'constructor', unit_of_measurement: 'u' }),
};
let msgs = [];
const hass = { states, callWS: async (m) => { msgs.push(m); return { min: 1, max: 30 }; } };

const show = async (label, config) => {
  msgs = [];
  const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
  const t0 = Date.now();
  try {
    card.setConfig(config); card.hass = hass; await sleep(30);
  } catch (e) { console.log(label.padEnd(34), '| error:', e.message); return; }
  const r = card.shadowRoot;
  const now = [...r.querySelectorAll('.now')].map((x) => x.textContent).join(' / ');
  const warn = r.querySelector('.warn')?.textContent || '';
  const hours = msgs.map((m) => m.rolling_window?.duration.hours).join(',');
  console.log(label.padEnd(34), '| img:', !!r.querySelector('img'), '| now:', now, '| ticks:', r.querySelectorAll('.bar .tick').length,
    '| ws hours:', hours, '| fast:', Date.now() - t0 < 2000, warn ? `| warn: ${warn}` : '');
  card.remove();
};

(async () => {
  await show('unit with HTML (power card)', { entities: ['sensor.power'] });
  await show('device_class with HTML, 2nd row', { entities: ['sensor.temp', 'sensor.odd'] });
  await show('device_class with HTML, 1st row', { entities: ['sensor.odd', 'sensor.temp'] });
  await show('device_class "constructor"', { entities: ['sensor.proto'] });
  for (const d of [-1, 500, 'abc', 1.7, '2']) await show(`decimals: ${JSON.stringify(d)}`, { entities: ['sensor.temp'], decimals: d });
  await show('scale_max: 1e12', { entities: ['sensor.temp'], scale_min: 0, scale_max: 1e12 });
  await show('scale_min/max as text', { entities: ['sensor.temp'], scale_min: 'low', scale_max: '35' });
  // name_width and scales that would turn the card inside out: 28° now, min 26, max 31
  const warm = { states: { 'sensor.temp': s('sensor.temp', 28, { device_class: 'temperature', unit_of_measurement: '°C' }) }, callWS: async () => ({ min: 26, max: 31 }) };
  for (const c of [{}, { scale_max: 25 }, { scale_max: 26 }, { scale_max: 27 }, { scale_min: 40 }, { scale_min: 30, scale_max: 10 }, { scale_min: 28, scale_max: 28 }, { name_width: -50 }, { name_width: 'wide' }, { name_width: 400 }, { row_gap: 20 }, { row_gap: '0' }, { row_gap: -5 }, { row_gap: 'wide' }, { row_gap: 1e9 }, { bar_height: 12 }, { bar_height: '4' }, { bar_height: 1 }, { bar_height: 99 }, { bar_height: 0 }, { bar_height: 'bold' }]) {
    const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
    card.setConfig({ entities: ['sensor.temp'], ...c }); card.hass = warm; await sleep(30);
    const q = (x) => card.shadowRoot.querySelector(x);
    console.log(JSON.stringify(c).padEnd(34), '| axis:', [...card.shadowRoot.querySelectorAll('.axis span')].map((x) => x.textContent).join(' '), '| dot:', q('.dot').style.left, '| name:', q('.rows').style.getPropertyValue('--trc-name-width'), '| gap:', q('.rows').style.getPropertyValue('--trc-row-gap') || 'default', '| bar:', q('.rows').style.getPropertyValue('--trc-bar-height') || 'default');
    card.remove();
  }
  // the comfort band: two rising numbers from 0 to 100, else the default
  const damp = { states: { 'sensor.hum': s('sensor.hum', 55, { device_class: 'humidity', unit_of_measurement: '%' }) }, callWS: async () => ({ min: 45, max: 65 }) };
  for (const c of [{}, { humidity_comfort: [45, 55] }, { humidity_comfort: ['45', '55'] }, ...[[60, 40], [50, 50], [-10, 150], [40], [40, 50, 60], ['a', 'b'], [], 50, '40-60', null].map((b) => ({ humidity_comfort: b })), { scale_min: 20, scale_max: 20 }, { humidity_scale_min: 50, humidity_scale_max: 50 }]) {
    const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
    card.setConfig(Object.freeze({ entities: ['sensor.hum'], ...c })); card.hass = damp; await sleep(30);
    console.log(JSON.stringify(c).padEnd(50), '| axis:', [...card.shadowRoot.querySelectorAll('.axis span')].map((x) => x.textContent).join(' '), '| band:', card.shadowRoot.querySelector('.band')?.getAttribute('style'));
    card.remove();
  }
  for (const h of [0, -5, 'x', '48']) await show(`hours: ${JSON.stringify(h)}`, { entities: ['sensor.temp'], hours: h });
  console.log('pwned:', !!w.pwned);
  console.log('expect: never img or pwned; HTML shows as text; decimals clamped to 0..20 (1.7 -> 1); 1e12 scale has a handful of ticks;'
    + ' unusable hours -> 24, "48" -> 48; text scale_min -> from the data;'
    + ' scale_max below the data ends the scale (dot 100%), min above or equal to max -> from the data; a comfort band other than two rising numbers from 0 to 100 -> 40-60; name_width not above 0 -> 100px');
  process.exit(0);
})();
