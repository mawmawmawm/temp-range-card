// card-mod: its element survives a new config (the visual editor sets one with every change), and the class names in STYLES.md exist.
const { JSDOM } = require('jsdom'), fs = require('fs'), path = require('path');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
w.loadCardHelpers = async () => ({ createCardElement: () => w.document.createElement('div') });
w.eval(fs.readFileSync(process.argv[2], 'utf8'));
const s = (id, state, device_class, unit_of_measurement) => [id, { entity_id: id, state, attributes: { device_class, unit_of_measurement, state_class: 'measurement' } }];
const states = Object.fromEntries([s('sensor.a', '21', 'temperature', '°C'), s('sensor.h', '50', 'humidity', '%')]);
const config = { show_mean: true, scale_min: 22, scale_max: 24, title: 'T', icon: 'mdi:sofa', entities: [{ entity: 'sensor.a', humidity_entity: 'sensor.h' }] };
(async () => {
  const card = w.document.createElement('temp-range-card'), root = card.shadowRoot; w.document.body.appendChild(card);
  card.setConfig(config); card.hass = { states, callWS: async () => ({ min: 19, max: 23, mean: 21 }) };
  const mod = root.appendChild(w.document.createElement('card-mod'));
  await new Promise((r) => setTimeout(r, 30));
  card.setConfig({ ...config, title: 'New' });
  await new Promise((r) => setTimeout(r, 30));
  console.log('after a new config:', root.querySelector('.header').textContent.slice(0, 3), '| same card-mod element:', root.querySelector('card-mod') === mod, '| elements:', [...root.children].map((x) => x.localName).join(', '));
  const table = fs.readFileSync(path.join(__dirname, '../STYLES.md'), 'utf8').split('## card-mod')[1].split('\n').filter((l) => /^\| `/.test(l));
  const names = table.flatMap((l) => [...l.split('|')[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]));
  console.log('parts in STYLES.md:', names.join(' '));
  states['sensor.b'] = { ...states['sensor.a'], entity_id: 'sensor.b' }; card.setConfig({ ...config, entities: [...config.entities, 'sensor.b'] }); await new Promise((r) => setTimeout(r, 30)); card._hideRow('sensor.b');
  console.log('not in the card:', names.filter((n) => !root.querySelector(n)).join(', ') || 'none');
  process.exit(0);
})();
