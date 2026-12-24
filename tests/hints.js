// Two hints: names can be tapped (until the first tap in this browser), and why a row has no min and max.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const NOW = Date.now(), H = 3600000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const page = (url, stored) => {
  const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', url }).window;
  if (stored) w.localStorage.setItem('temp-range-card:tapped', '1');
  w.loadCardHelpers = async () => ({ createCardElement: (cfg) => {
    const el = w.document.createElement('div'), base = w.document.createElement('ha-chart-base');
    let series = cfg.entities.map((e) => ({ id: `${e.entity}-mean` }));
    el.attachShadow({ mode: 'open' }).appendChild(base);
    base.chart = { on() {}, isDisposed: () => false, getDom: () => ({ getBoundingClientRect: () => ({ left: 12, top: 8, width: 300 }) }), containPixel: () => true, getOption: () => ({ series }),
      setOption: (o) => { for (const s of o.series) { const old = series.find((x) => x.id === s.id); if (old) Object.assign(old, s); else series.push({ ...s }); }
        for (const s of series) s.renderItem?.({ coordSys: { x: 40, y: 15, width: 240, height: 150 } }, { coord: ([t]) => [40 + (240 * (t - (NOW - 24 * H))) / (24 * H), 0] }); } };
    queueMicrotask(() => base.dispatchEvent(new w.Event('chart-setup', { bubbles: true, composed: true }))); // no timer: see activity.js
    return el;
  } });
  w.eval(src);
  return w;
};
const s = (id, state, attributes = {}) => ({ entity_id: id, state, last_updated: new Date(NOW - 30 * H).toISOString(), attributes: { friendly_name: id.split('.')[1], ...attributes } });
const T = { device_class: 'temperature', unit_of_measurement: '°C' }, M = { ...T, state_class: 'measurement' };
const states = { 'sensor.kitchen': s('sensor.kitchen', '21', M), 'sensor.new': s('sensor.new', '20', M), 'sensor.bare <b>': s('sensor.bare <b>', '19', T), 'sensor.kept': s('sensor.kept', '18', T),
  'sensor.lo': s('sensor.lo', '17', T), 'sensor.hi': s('sensor.hi', '22', T), 'binary_sensor.window': s('binary_sensor.window', 'off'),
  'binary_sensor.fresh': { ...s('binary_sensor.fresh', 'off'), last_updated: new Date(NOW - H).toISOString() }, 'sensor.away': s('sensor.away', 'unavailable', { device_class: 'temperature' }) };
const hass = (language = 'en', history = { 'binary_sensor.window': [{ s: 'on', a: {}, lu: (NOW - 5 * H) / 1000 }, { s: 'off', lu: (NOW - 4 * H) / 1000 }] }) => ({ config: { version: '2026.12.1' }, states, entities: {}, devices: {}, areas: {}, language, locale: { language, number_format: 'language' },
  callWS: async (m) => (m.type.startsWith('history') ? history : ['sensor.kitchen', 'sensor.kept'].includes(m.statistic_id) ? { min: 18, max: 23 } : null) });
const make = async (w, config, h = hass()) => { const c = w.document.createElement('temp-range-card'); w.document.body.appendChild(c); c.setConfig(config); c.hass = h; await sleep(40); return c; };
const hint = (c) => c.shadowRoot.querySelector('.total .hint')?.textContent ?? '-', name = (c) => c.shadowRoot.querySelector('.name');
const warn = (c) => [...c.shadowRoot.querySelectorAll('.warn')].map((x) => x.textContent).join(' + ') || '-';
const row = { entity: 'sensor.kitchen', activity_entity: 'binary_sensor.window' };

(async () => {
  let w = page('http://x.test/'), c = await make(w, { entities: [row] });
  console.log('names:', hint(c));
  for (const row_label of ['icon', 'both']) console.log(`${row_label}:`, hint(await make(w, { entities: [row], row_label })));
  console.log('German:', hint(await make(w, { entities: [row] }, hass('de'))), '|', hint(await make(w, { entities: [row], row_label: 'icon' }, hass('de'))));
  console.log('no activity:', hint(await make(w, { entities: ['sensor.kitchen'] })), '| no history:', hint(await make(w, { entities: [{ ...row, activity_entity: 'binary_sensor.fresh' }] })), '| no chart:', hint(await make(w, { entities: [row], show_chart: false })));
  name(c).click();
  console.log('tapped:', hint(c), '| total shown', !!c.shadowRoot.querySelector('.total').firstChild, '| stored', w.localStorage.getItem('temp-range-card:tapped'));
  name(c).click();
  console.log('off again:', hint(c), '| other card:', hint(await make(w, { entities: [row] })));
  console.log('stored from before:', hint(await make(page('http://x.test/', true), { entities: [row] })));
  w = page(undefined); c = await make(w, { entities: [row] });
  const before = hint(c); name(c).click(); name(c).click();
  console.log('no storage:', before, '| after a tap:', hint(c));

  console.log('no state_class:', warn(await make(w, { entities: ['sensor.kitchen', 'sensor.bare <b>'] })));
  console.log('German:', warn(await make(w, { entities: ['sensor.bare <b>'] }, hass('de'))));
  console.log('state_class, no statistics yet:', warn(await make(w, { entities: ['sensor.new'] })), '| statistics from before:', warn(await make(w, { entities: ['sensor.kept'] })),
    '| own min and max:', warn(await make(w, { entities: [{ entity: 'sensor.bare <b>', min_entity: 'sensor.lo', max_entity: 'sensor.hi' }] })), '| unknown, unavailable:', warn(await make(w, { entities: ['sensor.gone', 'sensor.away'] })));
  console.log('expect: the tap hint only with a history and a chart, "icon" with icons only, gone after the first tap in every card, also without storage;'
    + ' the statistics hint only for sensor.bare without its own min and max');
  process.exit(0);
})();
