// scale_reverse: true mirrors the bars, with the numbers and the scale's labels, and nothing else; anything but true leaves them.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
const charts = []; w.loadCardHelpers = async () => ({ createCardElement: (cfg) => { charts.push(JSON.stringify(cfg)); return w.document.createElement('div'); } });
w.eval(src);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const s = (id, v, device_class, unit_of_measurement) => [id, { entity_id: id, state: String(v), attributes: { friendly_name: id.split('.')[1], state_class: 'measurement', device_class, unit_of_measurement } }];
const states = Object.fromEntries([s('sensor.kitchen', 21.4, 'temperature', '°C'), s('sensor.bath', 23, 'temperature', '°C'), s('sensor.damp', 55, 'humidity', '%'), s('sensor.door', 12, 'battery', '%'), s('sensor.fridge', 90, 'power', 'W')]);
const stats = { 'sensor.kitchen': [18, 23.5], 'sensor.bath': [20, 26], 'sensor.damp': [35, 62], 'sensor.door': [12, 80], 'sensor.fridge': [0, 140] };
const hass = { states, entities: {}, locale: { language: 'en', number_format: 'language' }, callWS: async ({ statistic_id: id }) => ({ min: stats[id][0], max: stats[id][1] }) };
const draw = async (config) => {
  charts.length = 0;
  const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
  card.setConfig(config); card.hass = hass; await sleep(20);
  const rows = card.shadowRoot.querySelector('.rows'), $ = (sel) => [...rows.querySelectorAll(sel)];
  const at = (el) => [parseFloat(el.style.left), parseFloat(el.style.left) + (parseFloat(el.style.width) || 0)];
  return {
    rows, chart: charts.join(), labels: $('.name').map((n) => n.getAttribute('aria-label')).join(), order: $('.row').map((r) => r.dataset.entity).join(), colours: $('.now').map((n) => n.className + n.getAttribute('style') + n.textContent).join(),
    places: $('.seg, .dot, .tick, .band').map((el) => [el.className, ...at(el)]), scale: $('.axis').map((a) => [...a.children].map((x) => [x.textContent, ...at(x)])),
    cells: [...rows.querySelector('.row').children].map((c) => c.className.split(' ')[0]).join(' '), seg: $('.seg').map((x) => x.style.background),
  };
};
const key = (list) => list.map(([k, l, r]) => `${k} ${l.toFixed(4)} ${r.toFixed(4)}`).sort().join();
const mirrored = (list) => list.map(([k, l, r]) => [k, 100 - r, 100 - l]);

(async () => {
  for (const [name, config] of Object.entries({
    temperature: { entities: [{ entity: 'sensor.bath' }, { entity: 'sensor.kitchen', humidity_entity: 'sensor.damp' }], sort: 'lowest' },
    'fixed scale': { entities: ['sensor.kitchen'], scale_min: 19, scale_max: 22 }, humidity: { entities: ['sensor.damp'] }, battery: { entities: ['sensor.door'] },
    'no profile': { entities: ['sensor.fridge'] }, 'reading at the start': { entities: ['sensor.door'], reading_position: 'start' }, 'no numbers': { entities: ['sensor.door'], show_min_max: false },
  })) {
    const a = await draw(config), b = await draw({ ...config, scale_reverse: true });
    const same = ['chart', 'labels', 'order', 'colours'].filter((k) => a[k] !== b[k]);
    console.log(`${name}: ${b.cells} | scale ${b.scale.map((x) => x.map(([t]) => t).join(' ')).join(' / ')}`,
      '| mirrored:', key(mirrored(a.places)) === key(b.places), '| labels from left to right, mirrored:', b.scale.every((x, i) => key(mirrored(a.scale[i])) === key(x) && x.every(([, l], n) => !n || l > x[n - 1][1])),
      '| otherwise different:', same.join(' ') || 'nothing');
    console.log('  colours:', a.seg[0], '->', b.seg[0]);
  }
  const plain = (await draw({ entities: ['sensor.kitchen'] })).rows.outerHTML;
  for (const scale_reverse of [false, null, 'bogus']) console.log(`${scale_reverse}: as before`, (await draw({ entities: ['sensor.kitchen'], scale_reverse })).rows.outerHTML === plain);
  process.exit(0);
})();
