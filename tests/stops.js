// `stops` must be [number, '#hex'] pairs; anything else is a config error, and no stop text reaches the HTML as written.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
w.loadCardHelpers = async () => ({ createCardElement: () => w.document.createElement('div') });
w.eval(src);
const settle = require('./lib/settle');
const t = (id, v) => ({ entity_id: id, state: String(v), attributes: { friendly_name: id.split('.')[1], unit_of_measurement: '°C' } });
const hass = { states: { 'sensor.a': t('sensor.a', 20), 'sensor.b': t('sensor.b', 12) }, callWS: async (m) => (m.statistic_id === 'sensor.a' ? { min: 19, max: 31 } : { min: 5, max: 14 }) };
const EVIL = 'red);background:url(x)"><img src=x onerror="window.pwned=1">';
const cases = {
  'evil colour above the last stop': [[0, '#1c5cab'], [25, EVIL]],
  'evil colour below the first stop': [[10, EVIL], [30, '#c62f2f']],
  'colour name': [[0, 'blue'], [30, 'red']],
  'missing colour': [[0, '#1c5cab'], [30]],
  'position not a number': [['cold', '#1c5cab'], [30, '#c62f2f']],
  'not a list': '#1c5cab',
  'empty list': [],
  '#rgb, #rrggbb, #rrggbbaa': [[0, '#15a'], [15, '#898781'], [30, '#c62f2fff']],
  'numeric strings as positions': [['0', '#1c5cab'], ['30', '#c62f2f']],
  'low to high': [[8, '#1c5cab'], [20, '#898781'], [30, '#c62f2f']],
  'the same, any order': [[30, '#c62f2f'], [8, '#1c5cab'], [20, '#898781']],
  'the same value twice': [[25, '#c62f2f'], [10, '#1c5cab'], [10, '#898781']],
};
(async () => {
  for (const [k, stops] of Object.entries(cases)) {
    const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
    try {
      card.setConfig({ entities: ['sensor.a', 'sensor.b'], stops, scale_min: 0, scale_max: 35 }); card.hass = hass; await settle();
      const html = card.shadowRoot.innerHTML;
      const segs = [...card.shadowRoot.querySelectorAll('.seg')].map((s) => s.getAttribute('style').replace(/^.*linear-gradient\(to right, /, '').replace(/\)$/, ''));
      console.log(k.padEnd(32), '| accepted | img:', !!card.shadowRoot.querySelector('img'), '| raw stop text:', html.includes('onerror') || html.includes('blue'), '| segs:', segs.join(' / '));
    } catch (e) { console.log(k.padEnd(32), '| rejected:', e.message); }
  }
  // a humidity card: with stops of its own the reading has the bar's colour, without them that of the comfort band
  const damp = { states: Object.fromEntries([['sensor.a', 82], ['sensor.b', 55], ['sensor.c', 30]].map(([id, v]) => [id, { ...t(id, v), attributes: { ...t(id, v).attributes, unit_of_measurement: '%', device_class: 'humidity' } }])), callWS: async () => ({ min: 30, max: 90 }) };
  for (const stops of [undefined, [[70, '#898781'], [70, '#d08a2e'], [80, '#c62f2f']]]) {
    const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
    card.setConfig({ entities: Object.keys(damp.states), sensor_type: 'humidity', stops }); card.hass = damp; await settle();
    console.log(`humidity, ${stops ? 'own' : 'default'} stops:`.padEnd(25), [...card.shadowRoot.querySelectorAll('.now')].map((n) => `${n.textContent} (${n.className}${n.style.color ? `, ${n.style.color}` : ''})`).join(' | '));
  }
  console.log('pwned:', !!w.pwned);
  console.log('expect: evil, names, missing, non-number, not a list, empty -> rejected; hex forms and numeric strings accepted; any order gives the colours of low to high, the same value twice a hard edge; humidity with its own stops: no wet or dry, 82 % in their red, grey stays uncoloured; never img, raw stop text or pwned');
  process.exit(0);
})();
