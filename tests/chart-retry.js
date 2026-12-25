// A chart that cannot be made: tried again after 30 s, then 1, 2, 4 and 5 min, not with every update; a new config starts afresh.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
let now = 1e12, tries = 0, broken = true;
const warned = [];
w.Date.now = () => now;
w.console.warn = (text) => warned.push(text);
w.loadCardHelpers = async () => { tries += 1; if (broken) throw new Error('no chart'); return { createCardElement: () => w.document.createElement('div') }; };
w.eval(src);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const states = { 'sensor.a': { entity_id: 'sensor.a', state: '20', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } } };
const hass = { states, callWS: async () => ({ min: 18, max: 22 }) };
(async () => {
  const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
  const update = async (times = 1) => { for (let i = 0; i < times; i += 1) { card.hass = { ...hass }; await sleep(1); } };
  card.setConfig({ entities: ['sensor.a'] });
  await update(50);
  console.log('50 updates at once:', tries, 'try,', warned.length, 'warning:', warned[0]);
  const at = [];
  for (let s = 5; s <= 1500; s += 5) { now += 5000; const before = tries; await update(); if (tries > before) at.push(s); }
  console.log('tried again after (s):', at.join(', '));
  card.setConfig({ entities: ['sensor.a'] }); await sleep(5);
  console.log('new config: tried at once', tries === at.length + 2);
  broken = false; now += 30000; await update(3);
  console.log('works again: charts', card.shadowRoot.querySelector('.chart').children.length, '| tries', tries - at.length - 2);
  process.exit(0);
})();
