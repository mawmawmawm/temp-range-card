// Row colours: hex, CSS and Home Assistant's colour names. The chart gets the name as written (it knows Home Assistant's), the row a colour CSS knows.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
let chart;
w.loadCardHelpers = async () => ({ createCardElement: (cfg) => { chart = cfg; return w.document.createElement('div'); } });
w.eval(src);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const states = { 'sensor.p': { entity_id: 'sensor.p', state: '20', attributes: { device_class: 'power', unit_of_measurement: 'W', state_class: 'measurement' } } };
(async () => {
  for (const color of ['#2a78d6', 'red', 'deep-purple', 'deep-orange', 'blue-grey', 'amber', 'light-grey', 'primary', 'accent', 'salmon', 'rgb(1, 2, 3)', 'var(--my-color)', 'no-such-color', 'red;background:url(x)']) {
    const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
    card.setConfig({ entities: [{ entity: 'sensor.p', color }] }); card.hass = { states, callWS: async () => ({ min: 10, max: 30 }) }; await sleep(20);
    const html = (sel) => card.shadowRoot.querySelector(sel).outerHTML.match(/background:([^"]*)"/)[1];
    console.log(color.padEnd(22), '| swatch', html('.sw').padEnd(36), '| bar', html('.seg').padEnd(36), '| chart', chart.entities[0].color);
  }
  for (const dot_ring_color of [undefined, '', '#2a78d6', 'teal', 'transparent', 'rgb(1, 2, 3)', 'no-such-color', 5, 'red;background:url(x)']) {
    const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
    card.setConfig({ entities: ['sensor.p'], dot_ring_color }); console.log('ring', String(dot_ring_color).padEnd(22), '|', card.shadowRoot.querySelector('.rows').getAttribute('style'));
  }
  process.exit(0);
})();
