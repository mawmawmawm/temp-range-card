// show_mean: true marks the average on the bar the chart belongs to; anything but true changes nothing. Also: scale lines and comfort zone at the bar's ends.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', url: 'http://localhost' }).window;
w.loadCardHelpers = async () => ({ createCardElement: () => w.document.createElement('div') });
w.eval(src);
const settle = async () => { for (let i = 0; i < 20; i += 1) await new Promise(setImmediate); }; // every answer that is there has been used
const s = (id, v, device_class, unit_of_measurement) => [id, { entity_id: id, state: String(v), attributes: { friendly_name: id.split('.')[1], state_class: 'measurement', device_class, unit_of_measurement } }];
const states = Object.fromEntries([s('sensor.kitchen', 21, 'temperature', '°C'), s('sensor.bath', 23, 'temperature', '°C'), s('sensor.cellar', 12, 'temperature', '°C'), s('sensor.porch', 60, 'temperature', '°F'),
  s('sensor.damp', 55, 'humidity', '%'), s('sensor.low', 20, 'temperature', '°C'), s('sensor.high', 22, 'temperature', '°C')]);
let stats, asked;
const hass = { states, entities: {}, locale: { language: 'en', number_format: 'language' }, callWS: async (m) => { asked.push(`${m.statistic_id.split('.')[1]} ${m.types}`); return stats[m.statistic_id.split('.')[1]] || {}; } };
const draw = async (config, given) => {
  asked = []; stats = given;
  const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
  card.setConfig({ show_chart: false, scale_min: 10, scale_max: 30, ...config }); card.hass = hass; await settle();
  return card;
};
const marks = (card) => [...card.shadowRoot.querySelectorAll('.row')].map((r) => `${r.dataset.entity.split('.')[1]}: ${[...r.querySelectorAll('.mean')].map((m) => `${m.parentNode.className} ${m.textContent} at ${+parseFloat(m.style.left).toFixed(1)} %, number ${m.classList.contains('left') ? 'left' : 'right'}`).join(' + ') || 'none'}`).join(' | ');
const both = { entities: ['sensor.kitchen', 'sensor.bath'] }, of = (a, b) => ({ kitchen: { min: 11, max: 29, mean: a }, bath: { min: 11, max: 29, mean: b } });

(async () => {
  const plain = await draw(both, of(20, 21)), html = plain.shadowRoot.querySelector('.rows').outerHTML;
  console.log('off:', asked.join(', '), '|', marks(plain));
  for (const show_mean of [false, null, 'bogus', 1]) console.log(`${show_mean}: as before`, (await draw({ ...both, show_mean }, of(20, 21))).shadowRoot.querySelector('.rows').outerHTML === html, asked.join(', '));
  let card = await draw({ ...both, show_mean: true }, of(20, 21.04));
  console.log('on:', asked.join(', '), '|', marks(card), '|', card.shadowRoot.querySelector('.name').getAttribute('aria-label'));
  for (const [a, b] of [[22, 21], [22.1, 21], [22.1, 18], [22.1, 17.9], [14, 13], [28, 29]]) console.log(`averages ${a} and ${b}:`, marks(await draw({ ...both, show_mean: true }, of(a, b))));
  console.log('turned around:', marks(await draw({ ...both, show_mean: true, scale_reverse: true }, of(12, 19))));
  console.log('without min and max:', marks(await draw({ ...both, show_mean: true, show_min_max: false }, of(12, 19))));
  console.log('no average:', marks(await draw({ ...both, show_mean: true }, { kitchen: { min: 11, max: 29, mean: null }, bath: {} })));
  const own = { entities: [{ entity: 'sensor.kitchen', min_entity: 'sensor.low', max_entity: 'sensor.high' }] };
  card = await draw(own, of(21, 0)); console.log('own min and max, off: asked for', asked.length);
  card = await draw({ ...own, show_mean: true }, of(21, 0)); console.log('own min and max, on:', asked.join(', '), '|', marks(card), '|', card.shadowRoot.querySelector('.mn').textContent, card.shadowRoot.querySelector('.mx').textContent);
  for (const mean of [18, 25]) console.log(`own min and max, average ${mean} from another time:`, marks(await draw({ ...own, show_mean: true, scale_min: 19, scale_max: 23 }, of(mean, 0))));
  console.log('another unit:', marks(await draw({ entities: ['sensor.kitchen', 'sensor.porch'], show_mean: true }, { ...of(20, 0), porch: { min: 50, max: 70, mean: 60 } })));

  const wet = { show_mean: true, entities: [{ entity: 'sensor.kitchen', humidity_entity: 'sensor.damp' }, 'sensor.cellar'] }, given = { ...of(20, 0), cellar: { min: 11, max: 13, mean: 12 }, damp: { min: 41, max: 59, mean: 52 } };
  console.log('humidity, no chart:', marks(await draw(wet, given)));
  card = await draw({ ...wet, show_chart: true }, given); const requests = asked.length;
  console.log('humidity, °C:', marks(card), '|', card.shadowRoot.querySelector('.hnow').getAttribute('aria-label'));
  card.shadowRoot.querySelector('[data-mode=hum]').click(); console.log('humidity, %:', marks(card), '| asked again:', asked.length - requests, '|', card.shadowRoot.querySelector('.name').getAttribute('aria-label'));
  card.shadowRoot.querySelector('[data-mode=temp]').click(); console.log('back to °C:', marks(card));
  card.setConfig({ ...wet, show_mean: false, show_chart: true }); card.hass = { ...hass }; await settle(); console.log('turned off again:', marks(card), card.shadowRoot.querySelector('.rows').className);

  const lines = (c) => [...c.shadowRoot.querySelector('.bar').querySelectorAll('.tick')].map((t) => `${parseFloat(t.style.left).toFixed(1)}${t.classList.contains('end') ? ' (end)' : ''}`).join(', ');
  console.log('scale lines:', lines(plain), '| not on whole values:', lines(await draw({ entities: ['sensor.kitchen'], scale_min: 17.4, scale_max: 22.6 }, of(20, 0))));
  for (const [humidity_scale_min, humidity_scale_max] of [[30, 70], [40, 70], [30, 60], [40, 60]]) console.log(`comfort zone, scale ${humidity_scale_min}-${humidity_scale_max}:`, (await draw({ ...wet, humidity_scale_min, humidity_scale_max }, given)).shadowRoot.querySelector('.band').className);
  process.exit(0);
})();
