// show_min_max: false leaves out the min and max numbers and nothing else; anything but false keeps them.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
w.eval(src);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const s = (id, v, attrs) => ({ entity_id: id, state: String(v), attributes: { friendly_name: id.split('.')[1], state_class: 'measurement', ...attrs } });
const states = {
  'sensor.kitchen_temperature': s('sensor.kitchen_temperature', 21.4, { device_class: 'temperature', unit_of_measurement: '°C' }),
  'sensor.kitchen_humidity': s('sensor.kitchen_humidity', 55, { device_class: 'humidity', unit_of_measurement: '%' }),
  'sensor.bare': s('sensor.bare', 19, { device_class: 'temperature', unit_of_measurement: '°C', state_class: undefined }),
};
const hass = { states, entities: {}, locale: { language: 'en', number_format: 'language' }, callWS: async (m) => (m.statistic_id === 'sensor.bare' ? { min: null, max: null } : { min: 18, max: 23.5 }) };
const draw = async (config) => {
  const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
  card.setConfig({ show_chart: false, ...config }); card.hass = hass; await sleep(20);
  return card.shadowRoot.querySelector('.rows');
};

(async () => {
  const entities = [{ entity: 'sensor.kitchen_temperature', humidity_entity: 'sensor.kitchen_humidity' }];
  for (const show_min_max of [undefined, true, false, 'bogus']) {
    for (const reading_position of ['end', 'start']) {
      const rows = await draw({ entities, reading_position, show_min_max }), row = rows.querySelector('.row');
      console.log(`${show_min_max} ${reading_position}: .${[...rows.classList].join('.')} | ${[...row.children].map((c) => c.className.split(' ')[0]).join(' ')} | ${row.querySelector('.name').getAttribute('aria-label')} | bars ${row.querySelectorAll('.seg').length}, axes ${rows.querySelectorAll('.axis').length}`);
    }
  }
  const css = w.document.querySelector('temp-range-card').shadowRoot.querySelector('style').textContent;
  // one column per cell, and the scale under the bar
  for (const [cls, cells, bar] of [['.rows', 5, 3], ['.rows.start', 5, 4], ['.rows.bare', 3, 2], ['.rows.bare.start', 3, 3]]) {
    const cols = css.match(new RegExp(`\\${cls.replaceAll('.', '\\.').slice(1)} \\{[^}]*grid-template-columns: ([^;]+);`))[1].replace(/\([^()]*\)/g, '').replace(/\([^()]*\)/g, '').trim().split(/\s+/);
    const axis = css.match(new RegExp(cls === '.rows' ? '\\n  \\.axis \\{ grid-column: (\\d)' : `${cls.replaceAll('.', '\\.')} \\.axis \\{ grid-column: (\\d)`))[1];
    console.log(`${cls}: ${cols.length} columns, scale in ${axis}`, cols.length === cells && +axis === bar ? 'ok' : 'FAIL');
  }
  const rows = await draw({ entities: ['sensor.bare'], show_min_max: false });
  console.log('no statistics:', rows.querySelector('.warn').textContent);
  process.exit(0);
})();
