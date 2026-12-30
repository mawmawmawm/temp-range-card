// A row held or right-clicked is hidden for a while: faded, its curve gone, the scales fit the others; a tap brings it back. And the
// mark of a reading off the scale.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', url: 'http://localhost' }).window;
const real = w.setTimeout; let held = null; // the timer of a press is the test's
w.setTimeout = (f, ms) => (ms === 500 ? (held = f, -1) : real(f, ms));
const clear = w.clearTimeout; w.clearTimeout = (t) => { if (t === -1) held = null; else clear(t); };
const curves = {};
w.loadCardHelpers = async () => ({ createCardElement: (cfg) => {
  const el = w.document.createElement('div'), base = el.attachShadow({ mode: 'open' }).appendChild(w.document.createElement('ha-chart-base')), gone = new Set();
  Object.assign(base, { _hiddenDatasets: gone, _handleDatasetToggle: (id) => { if (!gone.delete(id)) gone.add(id); } });
  curves[cfg.entities.some((e) => e.entity === 'sensor.damp') ? 'hum' : 'temp'] = { gone, ready: () => base.dispatchEvent(new w.Event('chart-setup', { bubbles: true, composed: true })) };
  return el;
} });
w.eval(src);
const settle = require('./lib/settle');
const s = (id, v, device_class, unit_of_measurement) => [id, { entity_id: id, state: String(v), attributes: { friendly_name: id.split('.')[1], state_class: 'measurement', device_class, unit_of_measurement } }];
const range = { living: [20, 22], kitchen: [19, 23], porch: [-4, 6], wet: [70, 95], damp: [45, 55] };
const states = Object.fromEntries([s('sensor.living', 21, 'temperature', '°C'), s('sensor.kitchen', 22, 'temperature', '°C'), s('sensor.porch', 2, 'temperature', '°C'), s('sensor.damp', 50, 'humidity', '%'), s('sensor.wet', 85, 'humidity', '%')]);
const hass = { states, entities: {}, locale: { language: 'en', number_format: 'language' }, callWS: async (m) => { const [min, max] = range[m.statistic_id.split('.')[1]]; return { min, max, mean: (min + max) / 2 }; } };
const base = { entities: [{ entity: 'sensor.living', humidity_entity: 'sensor.damp' }, 'sensor.kitchen', { entity: 'sensor.porch', humidity_entity: 'sensor.wet' }] };
const opened = [], haptic = [];
const draw = async (config, h = hass) => {
  const card = w.document.createElement('temp-range-card'); w.document.body.replaceChildren(card);
  card.addEventListener('hass-more-info', (ev) => opened.push(ev.detail.entityId.split('.')[1])); card.addEventListener('haptic', (ev) => haptic.push(ev.detail));
  card.setConfig(config); card.hass = h; await settle();
  return card;
};
const $ = (card, sel) => [...card.shadowRoot.querySelectorAll(sel)];
const cell = (card, row, sel = '.name') => $(card, '.row')[row].querySelector(sel);
const send = (el, type, more = {}) => { const ev = new w.MouseEvent(type, { bubbles: true, composed: true, cancelable: true, clientX: 10, clientY: 10, ...more }); Object.assign(ev, { isPrimary: true, pointerType: 'mouse', ...more.as }); return el.dispatchEvent(ev); };
const press = (el, as) => { send(el, 'pointerdown', { as }); const wait = held; if (wait) { held = null; wait(); } };
const lift = (el, as) => { send(el, 'pointerup', { as }); send(el, 'click'); };
const scale = (card) => $(card, '.axis').map((a) => `${a.firstChild.textContent}…${a.lastChild.textContent}`).join(' and ');
const mark = (d) => (d.classList.contains('out') ? (d.classList.contains('right') ? '(>' : '<)') + (d.querySelector('svg path') ? '' : ' without a mark') : 'o');
const look = (card) => `${$(card, '.row').map((r) => (r.classList.contains('off') ? 'faded' : 'full')).join(' ')} | scale ${scale(card)} | ${$(card, '.row').map((r) => [...r.querySelectorAll('.dot')].map(mark).join('')).join(' ')}`;
const lost = () => Object.entries(curves).map(([k, c]) => `${k}: ${[...c.gone].map((id) => id.split('.')[1]).join() || 'none'}`).join(', ');

(async () => {
  let card = await draw(base); const html = card.shadowRoot.querySelector('.rows').innerHTML;
  console.log('before:', look(card));
  press(cell(card, 2)); console.log('held:', look(card), '| curves gone', lost(), '| haptic', haptic.join());
  lift(cell(card, 2)); console.log('lifted: still hidden', card._hidden.size === 1, '| opened', opened.join() || 'nothing');
  console.log('numbers as before:', ['mn', 'mx'].map((k) => cell(card, 2, `.${k}`).textContent).join(), '| said:', cell(card, 2).getAttribute('aria-label'));
  card.shadowRoot.querySelector('[data-mode=hum]').click(); await settle(); curves.hum.ready(); console.log('% chart, made later:', lost());
  send(cell(card, 2, '.hnow'), 'click'); console.log('tap on the row:', card.shadowRoot.querySelector('.rows').innerHTML === html ? 'as before' : look(card), '| curves gone', lost(), '| opened', opened.join() || 'nothing');
  send(cell(card, 2), 'click'); console.log('another tap opens:', opened.splice(0).join());

  console.log('right click, menu of the browser stays away:', !send(cell(card, 2, '.bar'), 'contextmenu'), look(card).split(' |')[0]); lift(cell(card, 2));
  send(cell(card, 2), 'contextmenu'); lift(cell(card, 2)); console.log('again:', look(card).split(' |')[0], '| opened', opened.join() || 'nothing');
  send(cell(card, 2), 'pointerdown'); send(cell(card, 2), 'pointermove', { clientY: 14 }); const still = !!held; send(cell(card, 2), 'pointermove', { clientY: 30 }); console.log('a finger that trembles, one that scrolls:', still, !!held);
  send(cell(card, 2), 'pointerdown'); send(cell(card, 2), 'pointercancel'); console.log('taken by the browser:', !!held);
  send(cell(card, 2), 'pointerdown', { button: 2 }); console.log('right button held:', !!held);
  const touch = { pointerType: 'touch' }; press(cell(card, 2), touch); send(cell(card, 2), 'contextmenu'); lift(cell(card, 2), touch); console.log('finger, Android sends both:', look(card).split(' |')[0]);
  cell(card, 2).dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true })); console.log('Enter:', look(card).split(' |')[0], '| opened', opened.join() || 'nothing');

  for (const i of [0, 1]) { press(cell(card, i)); lift(cell(card, i)); } console.log('two hidden:', look(card));
  press(cell(card, 2)); lift(cell(card, 2)); console.log('the last one, too:', look(card).split(' |')[0], '| curves gone', lost());
  press(cell(card, 2)); lift(cell(card, 2)); states['sensor.porch'] = { ...states['sensor.porch'], state: '3' }; card.hass = { ...hass, states: { ...states } }; console.log('a new reading:', look(card));
  card.setConfig(base); console.log('a new config:', card._hidden.size, 'hidden');
  card = await draw({ entities: ['sensor.living'] }); haptic.length = 0; press(cell(card, 0)); lift(cell(card, 0)); console.log('a single row:', look(card), '| haptic', haptic.length, '| opened', opened.splice(0).join());

  const css = (c) => c.shadowRoot.querySelector('.rows').style.getPropertyValue('--trc-hidden-opacity') || 'default';
  for (const hidden_opacity of [undefined, 40, '40', 0, 100, -1, 101, 'x', null]) console.log(`hidden_opacity ${hidden_opacity}:`, css(await draw({ ...base, hidden_opacity })));
  card = await draw({ ...base, hold_to_hide: false }); press(cell(card, 2)); console.log('hold_to_hide: false:', look(card).split(' |')[0], '| menu of the browser:', send(cell(card, 2), 'contextmenu'), '| text can be selected:', !card.shadowRoot.querySelector('ha-card.hold'));
  lift(cell(card, 2)); console.log('a tap opens:', opened.splice(0).join());

  // two rows with one humidity sensor: its curve stays as long as one of them does, whichever is listed first
  for (const [what, own] of Object.entries({ 'a sensor for two rows': true, 'the same, both on its device': false })) {
    const devices = own ? {} : Object.fromEntries([['living', 'one'], ['kitchen', 'one'], ['damp', 'one'], ['porch', 'two']].map(([id, device_id]) => [`sensor.${id}`, { entity_id: `sensor.${id}`, device_id }]));
    const more = own ? { humidity_entity: 'sensor.damp' } : {}, seen = [];
    card = await draw({ entities: [{ entity: 'sensor.living', ...more }, { entity: 'sensor.kitchen', ...more }, { entity: 'sensor.porch', humidity_entity: 'sensor.wet' }], chart_mode: 'humidity' }, { ...hass, entities: devices });
    for (const [step, i] of [['living off', 0], ['on', 0], ['kitchen off', 1], ['living off, too', 0], ['living on', 0], ['kitchen on', 1]]) { card._hideRow(card._rows[i].entity); seen.push(`${step}: ${[...curves.hum.gone].map((id) => id.split('.')[1]).join() || 'none'}`); }
    console.log(`${what}, curves gone |`, seen.join(' | '));
  }

  // a press that ends where the rows do not hear of it hides nothing
  card = await draw(base); const pressed = () => send(cell(card, 2), 'pointerdown'), leaves = (el) => send(el, 'pointerleave', { bubbles: false });
  pressed(); leaves(cell(card, 2)); const inside = !!held; leaves($(card, '.rows')[0]); console.log('the mouse goes to the next cell, out of the rows:', inside, !!held);
  pressed(); card.remove(); console.log('the card goes meanwhile:', !!held); w.document.body.append(card);
  pressed(); card.setConfig({ ...base, hold_to_hide: false }); console.log('a new config meanwhile:', !!held);

  const fixed = { ...base, scale_min: 5, scale_max: 21, humidity_scale_min: 40, humidity_scale_max: 60 };
  console.log('fixed scale:', look(await draw(fixed)), '| turned around:', look(await draw({ ...fixed, scale_reverse: true })));
  process.exit(0);
})();
