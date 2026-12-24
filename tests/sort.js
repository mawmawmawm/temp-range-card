// sort: lowest or highest reading first, rows without a reading or in another unit last. Renewed every 5 minutes, not with every
// reading. Colours stay with their sensor, the chart keeps the list's order, and the activity lines follow the rows.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
let charted;
w.loadCardHelpers = async () => ({ createCardElement: (cfg) => { charted = cfg.entities.map((e) => e.entity.split('.')[1]); return w.document.createElement('div'); } });
w.eval(src);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let clock = Date.now(); w.Date.now = () => clock;
const s = (name, v, unit = '%') => [`sensor.${name}`, { entity_id: `sensor.${name}`, state: String(v), last_updated: new Date(clock).toISOString(), attributes: { friendly_name: name, state_class: 'measurement', device_class: 'battery', unit_of_measurement: unit } }];
const start = { ...Object.fromEntries([s('door', 80), s('window', 12), s('dead', 'unavailable'), s('hall', 27), s('volts', 3, 'V'), s('smoke', 80)]),
  'switch.a': { entity_id: 'switch.a', state: 'off', last_updated: new Date(clock).toISOString(), attributes: {} }, 'switch.b': { entity_id: 'switch.b', state: 'off', last_updated: new Date(clock).toISOString(), attributes: {} } };
const hassOf = (states) => ({ states, entities: {}, devices: {}, areas: {}, config: { version: '2026.12.0' }, locale: { language: 'en', number_format: 'language' },
  callWS: async (m) => (m.type.startsWith('history/') ? Object.fromEntries(m.entity_ids.map((id) => [id, [{ s: 'off', lu: clock / 1000 - 9e4 }]])) : { min: 1, max: 99 }) });
const names = (c) => [...c.shadowRoot.querySelectorAll('.row')].map((r) => r.querySelector('.name').textContent).join(' ');
const colours = (c) => [...c.shadowRoot.querySelectorAll('.row')].map((r) => `${r.querySelector('.name').textContent}=${r.querySelector('.sw')?.style.background}`).sort().join(' ');
const list = ['door', 'window', 'dead', 'hall', 'volts', 'smoke'].map((n) => ({ entity: `sensor.${n}` }));
const make = async (config, states = start) => { const c = w.document.createElement('temp-range-card'); w.document.body.append(c); c.setConfig(config); c.hass = hassOf(states); await sleep(30); return c; };

(async () => {
  let plain;
  for (const sort of [undefined, 'lowest', 'highest', 'bogus', '']) {
    const c = await make({ entities: list, sort });
    plain ??= colours(c);
    console.log(`sort: ${sort} | ${names(c)} | colours stay: ${colours(c) === plain} | chart: ${charted.join(' ')}`);
    c.remove();
  }
  const c = await make({ entities: list, sort: 'lowest' });
  const later = { ...start, ...Object.fromEntries([s('door', 5), s('dead', 50)]) };
  c.hass = hassOf(later); await sleep(10);
  console.log('new readings at once:', names(c), '|', c.shadowRoot.querySelector('.row:nth-child(3) .now').textContent);
  clock += 301000; c.hass = hassOf({ ...later }); await sleep(30);
  console.log('5 minutes later:     ', names(c));
  c.setConfig({ entities: list, sort: 'highest' }); await sleep(30);
  console.log('option changed:      ', names(c));
  c.setConfig({ entities: list }); await sleep(30);
  console.log('option removed:      ', names(c));
  c.remove();

  // activity lines: same order as the rows; a tap on the first line picks the first row
  const a = await make({ entities: [{ entity: 'sensor.door', activity_entity: 'switch.a' }, { entity: 'sensor.window', activity_entity: 'switch.b' }], sort: 'lowest' });
  const strip = { ec: {}, box: null };
  a._stripOption(strip, 'temp');
  a._strips = { temp: { ...strip, ec: { isDisposed: () => true } } };
  a._tapStrip(7);
  console.log('activity lines:      ', strip.lines.map((i) => a._rows[i].entity).join(' '), '| first line picks', a._rows[a._pick]?.entity);

  const f = w.customElements.get('temp-range-card').getConfigForm();
  const find = (sc) => { for (const x of sc) { if (x.name === 'sort') return x; const y = x.schema && find(x.schema); if (y) return y; } };
  const field = find(f.schema);
  console.log('editor:', f.computeLabel(field), '| default', field.default, '|', field.selector.select.options.map((o) => `${o.value}=${o.label}`).join(', '), '|', f.computeHelper(field));
  process.exit(0);
})();
