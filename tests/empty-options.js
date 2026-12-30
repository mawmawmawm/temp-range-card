// An option left empty in YAML (`chart:`, `scale_min:`) is null: the card has to be as if it were not there. Every option the editor
// knows, with its default and next to the options it is compared with.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
let charts = [], said = [];
w.console.warn = (...x) => said.push(x[0]); w.loadCardHelpers = async () => ({ createCardElement: (cfg) => { charts.push(cfg); return w.document.createElement('div'); } });
w.eval(src);
const { turns: settle } = require('./lib/settle');
const s = (id, state, device_class, unit_of_measurement) => [id, { entity_id: id, state, last_updated: new Date().toISOString(), attributes: { device_class, unit_of_measurement, state_class: 'measurement' } }];
const states = Object.fromEntries([s('sensor.freezer', '-18', 'temperature', '°C'), s('sensor.fridge', '5', 'temperature', '°C'), s('sensor.damp', '50', 'humidity', '%'), s('switch.fridge', 'on')]);
const hass = { states, entities: {}, language: 'en', config: { version: '2026.12.4' }, callWS: async (m) => (m.entity_ids ? {} : { min: -20, max: 8 }) };
const look = async (more, row) => {
  charts = []; said = [];
  const card = w.document.createElement('temp-range-card'); w.document.body.replaceChildren(card);
  card.setConfig({ entities: [{ entity: 'sensor.freezer', humidity_entity: 'sensor.damp', activity_entity: 'switch.fridge', ...row }, 'sensor.fridge'], ...more }); card.hass = hass; await settle();
  return JSON.stringify([card.shadowRoot.querySelector('ha-card').outerHTML, charts, said, String(card._config.activity_dot)]);
};
(async () => {
  const names = (xs) => xs.flatMap((x) => [x.name, ...(x.type === 'grid' && x.name ? [] : names(x.schema || []))]).filter((n) => n && n !== 'entities');
  const form = w.customElements.get('temp-range-card').getConfigForm(), options = [...new Set([...names(form.schema), 'stops', 'humidity_comfort'])];
  for (const [what, base] of Object.entries({ alone: {}, 'with scale_max: -5': { scale_max: -5 }, 'with scale_min: 5': { scale_min: 5 } })) {
    const without = await look(base), bad = [];
    for (const k of options) if (!(k in base) && await look({ ...base, [k]: null }) !== without) bad.push(k);
    console.log(`${what}:`, options.length > 25 ? 'all options' : 'too few options found', '| different when left empty:', bad.join(', ') || 'none');
  }
  const fields = Object.keys(form.schema.find((x) => x.name === 'entities').selector.object.fields).filter((k) => !/_note$|^entity$|^humidity_entity$|^activity_entity$/.test(k)), without = await look({}), bad = [];
  for (const k of fields) if (await look({}, { [k]: null }) !== without) bad.push(k);
  console.log('on a row:', fields.length > 5 ? 'all options' : 'too few options found', '| different when left empty:', bad.join(', ') || 'none');
  process.exit(0);
})();
