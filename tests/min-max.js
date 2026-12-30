// Min and max (and the activity) when things go wrong or lag behind: a request without an answer, an answer that comes late, a peak the
// statistics do not have yet, a recorder that fails for longer than the window, a sensor that changes its unit, and a row with only one of
// min_entity and max_entity.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
w.loadCardHelpers = async () => ({ createCardElement: () => w.document.createElement('div') });
// Nothing here waits for real time: the card's only timer (10 s without an answer) goes off in later(), whatever the computer is doing.
const timers = new Map(); let timer = 0;
w.setTimeout = (f, ms) => { if (ms !== 10000) throw new Error(`a timer of ${ms} ms, this test knows only the one of 10 s`); timers.set(timer += 1, f); return timer; };
w.clearTimeout = (id) => timers.delete(id);
let clock = Date.UTC(2026, 0, 1, 12, 1);
w.Date.now = () => clock;
w.eval(src);
const { turns: settle } = require('./lib/settle');
const later = async () => { const due = [...timers.values()]; timers.clear(); due.forEach((f) => f()); await settle(); };
const MIN = 60000;
const s = (id, v, more) => ({ entity_id: id, state: String(v), attributes: { friendly_name: id.split('.')[1], device_class: 'temperature', state_class: 'measurement', unit_of_measurement: '°C', ...more } });
let asked = [], answers = {};
const hass = (a, b = 21) => ({
  states: { 'sensor.a': s('sensor.a', a), 'sensor.b': s('sensor.b', b), 'sensor.low': s('sensor.low', 11), 'sensor.high': s('sensor.high', 29), 'sensor.bare': s('sensor.bare', 20, { state_class: undefined }) },
  callWS: (m) => { asked.push(m.statistic_id); return (answers[m.statistic_id] || (async () => ({ min: 18, max: 22 })))(); },
});
const mount = async (config, h) => {
  asked = [];
  const card = w.document.createElement('temp-range-card'); w.document.body.appendChild(card);
  card.setConfig({ show_chart: false, ...config }); card.hass = h; await settle();
  return card;
};
const text = (c, k) => [...c.shadowRoot.querySelectorAll(`.${k}`)].map((x) => x.textContent).join(' ');
const shown = (c) => (c.shadowRoot.querySelector('.rows.loading') ? 'rows hidden' : `min ${text(c, 'mn')} | max ${text(c, 'mx')}`);
const set = async (c, h) => { c.hass = h; await settle(); };

(async () => {
  // one of two sensors gets no answer
  const waiting = [];
  answers = { 'sensor.b': () => new Promise((yes, no) => waiting.push({ yes, no })) };
  let c = await mount({ entities: ['sensor.a', 'sensor.b'] }, hass(20));
  console.log('at once                 |', shown(c));
  await later();
  console.log('after 10 s              |', shown(c), '| now', text(c, 'now'));
  asked = []; clock += 6 * MIN; await set(c, hass(20));
  console.log('6 min later, asked      |', asked.join(', '));
  waiting[0].yes({ min: 15, max: 25 }); await settle();
  console.log('the late answer         |', shown(c));
  await later(); asked = []; clock += 6 * MIN; await set(c, hass(20));
  console.log('6 min later, asked      |', asked.join(', '));
  await later(); asked = []; clock += 16 * MIN; await set(c, hass(20));
  console.log('lost for 16 min, asked  |', asked.join(', '), '|', shown(c));
  waiting.at(-1).yes({ min: 16, max: 24 }); await settle(); const newer = shown(c);
  waiting.at(-2).yes({ min: 1, max: 99 }); await settle();
  console.log('answers swapped         |', newer, '| then the older one:', shown(c));
  await later(); c.remove();

  // the answer to a config that is gone
  waiting.length = 0;
  c = await mount({ entities: ['sensor.b'] }, hass(20));
  answers = {}; c.setConfig({ show_chart: false, entities: ['sensor.b', 'sensor.a'] }); await later();
  waiting[0].yes({ min: 1, max: 99 }); await settle();
  console.log('answer to an old config |', shown(c)); c.remove();

  // a peak between two statistics
  clock = Date.UTC(2026, 0, 1, 12, 1);
  c = await mount({ entities: ['sensor.a'] }, hass(20)); const at = [];
  const step = async (label, minutes, v) => { clock += minutes * MIN; await set(c, hass(v)); at.push(`${label} ${text(c, 'mn')}-${text(c, 'mx')}`); };
  await step('start', 0, 20); await step('25.0', 1, 25); await step('then 24.0', 1, 24); await step('16.0', 0, 16); await step('then 20.0', 0, 20);
  await step('12:05, not in the statistics yet', 2, 20.1);
  answers = { 'sensor.a': async () => ({ min: 16, max: 25 }) }; await step('12:11, in them', 6, 20.2);
  answers = { 'sensor.a': async () => ({ min: 17, max: 23 }) }; await step('12:17, but the recorder is behind', 6, 20.3); await step('13:12, out of the window', 55, 20.4);
  console.log(`peak                    | ${at.join(' | ')}`);
  answers = { 'sensor.a': async () => { throw new Error('down'); } };
  await set(c, hass(28)); const without = [];
  for (let i = 1; i <= 100; i += 1) { clock += 18 * MIN; await set(c, hass(20 + (i % 2) / 10)); c._fetching = false; if (i === 77 || i === 82) without.push(`after ${Math.round(i * 0.3)} h max ${text(c, 'mx')}`); }
  console.log('30 h without statistics |', without.join(' | '), '| periods kept', c._live['sensor.a'].length); c.remove(); answers = {};

  // the recorder fails for longer than the window: no average from a time that is over, min and max from the card's own readings
  const all = (x) => `${text(x, 'now')} min ${text(x, 'mn')} max ${text(x, 'mx')} ${text(x, 'mean') || 'no average'}`;
  const good = async () => ({ min: 15, max: 25, mean: 18 }), down = async () => { throw new Error('down'); }; const gone = [];
  answers = { 'sensor.a': good };
  c = await mount({ hours: 1, show_mean: true, entities: ['sensor.a'] }, hass(20)); gone.push(`start ${all(c)}`);
  answers = { 'sensor.a': down };
  for (let i = 1; i <= 13; i += 1) { clock += 6 * MIN; await set(c, hass(20 + i / 2)); if (i === 9 || i === 13) gone.push(`${i * 6} min ${all(c)}`); }
  answers = { 'sensor.a': good }; clock += 6 * MIN; await set(c, hass(21)); gone.push(`recorder back ${all(c)}`);
  clock += 300 * MIN; let wake; answers = { 'sensor.a': () => new Promise((yes) => { wake = yes; }) }; await set(c, hass(21.1)); gone.push(`asleep for 5 h, asking ${all(c)}`);
  wake({ min: 20, max: 22, mean: 21 }); await settle(); gone.push(`answered ${all(c)}`);
  console.log(`recorder fails, 1 h     | ${gone.join(' | ')}`); c.remove();

  // the same, and then an answer to a question from before the window: about a time that is over. One from within it still counts
  for (const [hours, wait] of [[1, 75], [24, 75]]) {
    const held = [], seen = [], sent = clock; let calls = 0;
    answers = { 'sensor.a': good }; c = await mount({ hours, show_mean: true, entities: ['sensor.a'] }, hass(20));
    answers = { 'sensor.a': () => ((calls += 1) === 1 ? new Promise((yes) => held.push(yes)) : down()) };
    for (let i = 0; i < wait; i += 6) { clock += 6 * MIN; await set(c, hass(21)); await later(); }
    seen.push(`before ${all(c)}`); held[0]({ min: 15, max: 25, mean: 18.5 }); await settle(); seen.push(`after ${all(c)}`);
    answers = { 'sensor.a': async () => ({ min: 19, max: 23, mean: 21 }) }; clock += 6 * MIN; await set(c, hass(21)); await settle(); seen.push(`recorder back ${all(c)}`);
    console.log(`answer ${(clock - sent) / MIN - 12} min late, ${hours} h`.padEnd(23), `| ${seen.join(' | ')}`); c.remove();
  }

  // a sensor changes its unit while the card is open: nothing in the old unit stays, nor comes with a late answer
  const unit = (v, u) => { const h = hass(v); h.states['sensor.a'] = s('sensor.a', v, { unit_of_measurement: u }); return h; };
  const F = { min: 59, max: 77, mean: 64.4 }, one = { show_mean: true, entities: ['sensor.a'] }; const units = [];
  answers = { 'sensor.a': good }; c = await mount(one, unit(20, '°C')); units.push(all(c));
  await set(c, unit('unavailable', undefined)); answers = { 'sensor.a': async () => F };
  asked = []; await set(c, unit(68, '°F')); units.push(`°F ${all(c)}, asked ${asked.length}`);
  clock += 6 * MIN; await set(c, unit(68.1, '°F')); units.push(`6 min later ${all(c)}`);
  const slow = []; answers = { 'sensor.a': () => new Promise((yes) => slow.push(yes)) };
  clock += 6 * MIN; await set(c, unit(68.2, '°F')); await set(c, unit(20, '°C')); units.push(`°C while asking ${all(c)}`);
  slow[0](F); await settle(); units.push(`the answer in °F ${all(c)}`);
  slow[1]({ min: 15, max: 25, mean: 18 }); await settle(); units.push(`the one in °C ${all(c)}`);
  console.log(`another unit            | ${units.join(' | ')}`); c.remove(); answers = {};

  // the activity's history, answered after 7 min: used, and the time since then is asked for right away
  const log = [], since = (m) => (clock - Date.parse(m.start_time)) / MIN; let late;
  const door = (state) => ({ ...hass(20), config: { version: '2026.12.0' }, states: { ...hass(20).states, 'binary_sensor.door': { entity_id: 'binary_sensor.door', state, last_updated: new Date(clock).toISOString(), attributes: {} } },
    callWS: (m) => (m.type.startsWith('history') ? (log.push(Math.round(since(m))), new Promise((r) => { late = r; })) : Promise.resolve({ min: 18, max: 22 })) });
  const start = clock / 1000 - 3600;
  c = await mount({ show_chart: true, hours: 24, entities: [{ entity: 'sensor.a', activity_entity: 'binary_sensor.door' }] }, door('off'));
  await later(); clock += 7 * MIN; await set(c, door('off')); const open = log.length;
  late({ 'binary_sensor.door': [{ s: 'on', lu: start }, { s: 'off', lu: start + 600 }] }); await settle();
  const known = c._activity['binary_sensor.door'].map(([, state]) => state).join(' '); clock += 1000; await set(c, door('off'));
  console.log('late history            | open', open, '| then known:', known, '| asked again, minutes back:', log.slice(1).join(' ')); c.remove();

  // one sensor of its own is enough
  for (const [label, row] of [['only min_entity', { min_entity: 'sensor.low' }], ['only max_entity', { max_entity: 'sensor.high' }], ['both', { min_entity: 'sensor.low', max_entity: 'sensor.high' }]]) {
    c = await mount({ entities: [{ entity: 'sensor.a', ...row }] }, hass(20));
    console.log(label.padEnd(23), '|', shown(c), '| asked', asked.length); c.remove();
  }
  answers = { 'sensor.bare': async () => ({ min: null, max: null }) };
  c = await mount({ entities: [{ entity: 'sensor.bare', min_entity: 'sensor.low' }] }, hass(20));
  await set(c, hass(20)); console.log('min_entity, no statistics |', shown(c), '| hint', text(c, 'warn') || 'none'); c.remove();

  // … in the unit of its row, or without one; another unit is no number for this row, nor for the scale
  const inF = { states: Object.fromEntries([['f', 70, '°F'], ['c', 21, '°C'], ['low_f', 65, '°F'], ['low_c', 18, '°C'], ['high_c', 24, '°C'], ['none', 64, undefined], ['odd', 5, 'µg/m³'], ['mu', 3, 'μg/m³']].map(([id, v, u]) => [`sensor.${id}`, s(`sensor.${id}`, v, { unit_of_measurement: u })])), callWS: async () => ({ min: 66, max: 74 }) };
  for (const [label, ...rows] of [['same unit', ['f', 'low_f']], ['no unit', ['f', 'none']], ['min in °C', ['f', 'low_c']], ['min and max in °C', ['f', 'low_c', 'high_c']], ['two rows', ['f', 'low_c'], ['f', 'low_c']], ['a row in °C, too', ['f'], ['c', 'low_c', 'high_c']], ['both kinds of µ', ['odd', 'mu']]]) {
    c = await mount({ entities: rows.map(([id, low, high]) => ({ entity: `sensor.${id}`, ...(low && { min_entity: `sensor.${low}` }), ...(high && { max_entity: `sensor.${high}` }) })) }, inF);
    const ends = [...c.shadowRoot.querySelectorAll('.axis span')].map((x) => x.textContent); console.log(`own min, ${label}`.padEnd(29), '|', shown(c), '| scale', `${ends[0]}…${ends.at(-1)}`, '| hint', text(c, 'warn') || 'none'); c.remove();
  }

  console.log('expect: rows after 10 s with – for sensor.b; an open request is not repeated, a late answer still shown, lost after 15 min; an older answer never replaces a newer one;'
    + ' old config ignored; 25 and 16 stay for an hour, then the statistics decide; without statistics for a day; after a window without the recorder no average, 21.5 and 26.5 are what the card saw itself; a late answer from before the window changes nothing, one from within it brings 18.5; 59 to 77 right after the change to °F, never 15, 20 or 25; late history used and continued from 1 min before it was asked; own sensor plus statistics, – with a hint when it is in another unit than its row');
  process.exit(0);
})();
