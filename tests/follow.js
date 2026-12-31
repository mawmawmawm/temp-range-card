// The rows follow the pointer on the chart: readings of that moment, its time in the user's format, and what happens when an answer
// is missing, the chart is replaced or a finger scrolls. The chart is a stand-in; tests/ha/ does it with Home Assistant's.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
const NOW = Date.UTC(2026, 11, 17, 12), H = 3600000, START = NOW - 24 * H;
let now = NOW; w.Date.now = () => now;
w.requestAnimationFrame = setImmediate; // a frame is a turn of the event loop, see settle
const timers = []; const real = w.setTimeout; // the 5 seconds of a tap: rung by hand
w.setTimeout = (f, ms, ...x) => (ms === 5000 ? timers.push(f) : real.call(w, f, ms, ...x));
const PLOT = { x: 40, y: 30, width: 240, height: 150 }; // 10 px an hour
let known = true; const bases = [];
const chart = () => {
  let tooltip = {}, gone = false; const on = {}, said = [];
  return { said, on: (n, f) => { on[n] = f; }, isDisposed: () => gone, dispose: () => { gone = true; }, getDom: () => ({ getBoundingClientRect: () => ({ left: 0, top: 0, width: 300 }) }),
    ...(known ? { getModel: () => ({ getComponent: () => ({ coordinateSystem: { getRect: () => PLOT } }) }) } : {}),
    getOption: () => ({ series: [], tooltip: [tooltip] }), setOption: (o) => { tooltip = { ...tooltip, ...o.tooltip }; }, convertToPixel: (_, t) => PLOT.x + (t - START) / H * 10,
    point: (hours) => on.updateAxisPointer?.({ axesInfo: hours === null ? [] : [{ axisDim: 'x', value: NOW - hours * H }] }),
    dispatchAction(a) { said.push(a.type === 'showTip' ? `${a.x},${a.y}` : a.currTrigger); this.point(a.type === 'showTip' ? 24 - (a.x - PLOT.x) / 10 : null); } };
};
w.loadCardHelpers = async () => ({ createCardElement: (cfg) => {
  const el = w.document.createElement('div'); el.period = cfg.period; const base = w.document.createElement('ha-chart-base');
  el.attachShadow({ mode: 'open' }).appendChild(base);
  base.innerHTML = '<div class="touch-scrub"></div>';
  base.fire = () => { base.chart = chart(); base.dispatchEvent(new w.Event('chart-setup', { bubbles: true, composed: true })); };
  bases.push(base); queueMicrotask(base.fire);
  return el;
} });
w.eval(src);
const settle = require('./lib/settle');
const s = (id, state, unit = '°C', device_class = 'temperature') => ({ entity_id: id, state, last_updated: new Date(NOW).toISOString(), attributes: { friendly_name: id.split('.')[1], unit_of_measurement: unit, device_class, state_class: 'measurement' } });
const states = { 'sensor.a': s('sensor.a', '21'), 'sensor.b': s('sensor.b', '19'), 'sensor.f': s('sensor.f', '68', '°F'), 'sensor.h': s('sensor.h', '50', '%', 'humidity'), 'sensor.new': s('sensor.new', '18') };
const hour = (h, mean) => ({ start: NOW - h * H, end: NOW - (h - 1) * H, mean });
const log = { 'sensor.a': [hour(10, 17.5), hour(9, 18), hour(1.5, 20.5)], 'sensor.b': [hour(10, 15), hour(9, 16), hour(1.5, 18.5)], 'sensor.f': [hour(10, 60), hour(9, 61), hour(1.5, 67)], 'sensor.h': [hour(10, 40), hour(9, 42), hour(1.5, 49)] };
let asked = [], answer = async () => log;
const locale = { language: 'en', number_format: 'language', time_format: 'language', time_zone: 'server' };
const hass = (l = {}) => ({ config: { version: '2026.12.1', time_zone: 'Europe/Berlin' }, states, entities: {}, devices: {}, areas: {}, language: l.language || 'en', locale: { ...locale, ...l },
  callWS: async (m) => { if (m.type !== 'recorder/statistics_during_period') return { min: 15, max: 23, mean: 19 }; asked.push(m); return answer(); } });
const rows = [{ entity: 'sensor.a', humidity_entity: 'sensor.h' }, { entity: 'sensor.b' }];
const make = async (config = {}, h = hass()) => { asked = []; const c = w.document.createElement('temp-range-card'); w.document.body.appendChild(c); c.setConfig({ entities: rows, ...config }); c.hass = h; await settle(); return c; };
const show = (c) => `${[...c.shadowRoot.querySelectorAll('.now')].map((x) => x.textContent.trim().replace(/\s+/g, ' ')).join(' | ')} @ ${c.shadowRoot.querySelector('.past .moment')?.textContent ?? 'now'}`.replace(/[\u202f\u00a0]/g, ' ');
const at = async (hours) => { bases.at(-1).chart.point(hours); await settle(); };

(async () => {
  let c = await make(), ec = bases.at(-1).chart;
  console.log('at rest:', show(c), '| asked', asked.length, '| tooltip box', ec.getOption().tooltip[0].showContent);
  await at(9.5);
  const { start_time, ...ask } = asked[0];
  console.log('request:', JSON.stringify(ask), '| hours', (NOW - Date.parse(start_time)) / H);
  console.log('9.5 h ago:', show(c), '| dot', c.shadowRoot.querySelector('.bar .dot').style.left, '| time at', c.shadowRoot.querySelector('.moment').style.cssText);
  await at(8.5); console.log('8.5 h ago:', show(c)); await at(5); console.log('in a gap:', show(c)); await at(0.1); console.log('newer than the statistics:', show(c));
  for (let i = 0; i < 100; i += 1) ec.point(9 - i / 100);
  c.hass = { ...hass(), states: { ...states, 'sensor.b': s('sensor.b', '19.4') } }; await settle();
  console.log('100 moves and a new reading:', show(c), '| asked', asked.length);
  await at(null); console.log('left:', show(c), '| asked', asked.length); c.remove();

  // the average belongs to the whole time window, like min and max: it stays while the reading moves
  c = await make({ show_mean: true }); const mean = () => [...c.shadowRoot.querySelectorAll('.mean')].map((x) => `${x.textContent} at ${x.style.left}`).join(', '), before = mean();
  await at(9.5); console.log('average:', before, '| stays:', mean() === before, '|', show(c)); c.remove();

  // a sensor whose statistics end hours ago: the reading of now only for the time they may still be on their way (15 min, with hourly ones 1 h more)
  const ends = { 'sensor.a': [hour(10, 17.5), hour(4, 18)], 'sensor.b': [hour(4, 16), hour(3, 16.5), hour(2, 17), { start: NOW - H, end: NOW - H / 12, mean: 18.5 }] }, two = { entities: [{ entity: 'sensor.a' }, { entity: 'sensor.b' }] };
  for (const [what, config] of Object.entries({ 'statistics of the first end 3 h ago': {}, 'the same, hourly': { chart: { period: 'hour' } } })) {
    answer = async () => ends; c = await make({ ...two, ...config }); const seen = [];
    for (const h of [3.5, 2.5, 1.3, 1.2, 0.26, 0.24, 0.05]) { await at(h); seen.push(`${h} h: ${show(c).split(' @')[0]}`); }
    console.log(`${what}:`, seen.join(', ')); await at(2.5); c.hass = { ...hass(), states: { ...states, 'sensor.a': s('sensor.a', '25') } }; await settle(); console.log('  pointer still at 2.5 h, a new reading comes:', show(c)); c.remove();
  }
  answer = async () => log;

  c = await make({ entities: [...rows, { entity: 'sensor.f' }, { entity: 'sensor.new' }] }); await at(9.5); console.log('own unit, and a sensor without statistics:', show(c)); c.remove();

  // a sensor that is gone from Home Assistant, but not from its statistics: its row shows them, the others follow as well
  answer = async () => ({ ...log, 'sensor.gone': [hour(10, 12), hour(9, 12.5)] }); c = await make({ entities: [{ entity: 'sensor.gone' }, ...rows] }); const none = show(c); await at(9.5);
  console.log('a sensor that is gone:', none, '| pointed at:', show(c)); c.remove(); answer = async () => log;

  for (const [what, l] of Object.entries({ German: { language: 'de' }, British: { language: 'en-GB' }, '24 h': { time_format: '24' }, 'German, 12 h': { language: 'de', time_format: '12' } })) { c = await make({}, hass(l)); await at(9.5); console.log(`${what}:`, show(c)); c.remove(); }
  for (const [what, config] of Object.entries({ '3 days': { hours: 72 }, '30 days': { hours: 720 }, '30 days, hourly': { hours: 720, chart: { period: 'hour' } } })) { c = await make(config); await at(9.5); console.log(`${what}:`, show(c), '| period', asked[0].period); c.remove(); }

  for (const [what, f] of Object.entries({ refused: async () => { throw new Error('no'); }, 'no answer': () => new Promise(() => {}) })) {
    answer = f; c = await make(); for (let i = 0; i < 60; i += 1) { ec = bases.at(-1).chart; ec.point(9 - i / 60); if (i % 20 === 0) await settle(); } await settle();
    console.log(`${what}, 60 moves:`, show(c), '| asked', asked.length);
    if (what === 'refused') { answer = async () => log; now += 301000; await c._fetch(); await at(8.5); console.log('after the next refresh:', show(c), '| asked', asked.length); now = NOW; }
    c.remove();
  }
  answer = async () => log;

  c = await make(); await at(9.5); console.log('before:', show(c)); bases.at(-1).fire(); await settle(); console.log('chart replaced (theme):', show(c));
  await at(9.5); c.setConfig({ entities: rows, title: 'New' }); c.hass = hass(); await settle(); console.log('new config:', show(c)); await at(9.5); console.log('and again:', show(c)); c.remove();

  // a sensor changes its unit: nothing in the old one stays, nor comes with a late answer
  const inF = { ...hass(), states: { ...states, 'sensor.b': s('sensor.b', '66.2', '°F') } }, logF = { ...log, 'sensor.b': [hour(10, 59), hour(9, 60.8), hour(1.5, 65.3)] };
  c = await make(); await at(9.5); answer = async () => logF; c.hass = inF; await settle(); console.log('°C to °F:', show(c)); await at(9.5); console.log('and pointed at again:', show(c), '| asked', asked.length); c.remove();
  let late; answer = () => new Promise((go) => { late = go; }); c = await make(); await at(9.5); const old = late; c.hass = inF; await settle(); await at(9.5); late(logF); await settle(); old(log); await settle(); console.log('late answer in °C, after the new one:', show(c), '| asked', asked.length); c.remove();
  c = await make(); await at(9.5); c.hass = inF; await settle(); late(log); await settle(); await at(9.5); console.log('before it:', show(c)); late(logF); await settle(); console.log('then the new one:', show(c)); c.remove(); answer = async () => log;

  c = await make(); ec = bases.at(-1).chart;
  const finger = (type, x, y, on = bases.at(-1).firstChild, n = 1) => { const e = new w.Event(type, { bubbles: true, composed: true, cancelable: true }); e.touches = Array(type === 'touchend' ? n - 1 : n).fill({ clientX: x, clientY: y }); on.dispatchEvent(e); return e.defaultPrevented ? 'kept' : 'left'; };
  const move = () => { let passed = 0; const seen = () => { passed += 1; }; bases.at(-1).firstChild.addEventListener('pointermove', seen); bases.at(-1).firstChild.dispatchEvent(new w.Event('pointermove', { bubbles: true, composed: true })); bases.at(-1).firstChild.removeEventListener('pointermove', seen); return passed ? 'passed on' : 'held back'; };
  finger('touchstart', 100, 60);
  console.log('sideways:', finger('touchmove', 185, 62), finger('touchmove', 185, 700), finger('touchmove', 900, -50), finger('touchmove', 0, 60), '|', ec.said.join(' '), '| pointermove', move());
  finger('touchmove', 185, 700); await settle(); console.log('finger below the card:', show(c)); finger('touchend'); await settle(); console.log('lifted:', show(c), '|', ec.said.at(-1));
  ec.said.length = 0; finger('touchstart', 100, 60); console.log('up and down:', finger('touchmove', 102, 90), finger('touchmove', 180, 95), '|', ec.said.length, 'moves | pointermove', move()); finger('touchend'); timers.length = 0;
  finger('touchstart', 100, 60); await at(9.5); finger('touchend'); console.log('tap:', show(c), '| timers', timers.length); timers.pop()(); await settle(); console.log('5 s later:', show(c));
  bases.at(-1).firstChild.addEventListener('touchstart', (e) => { if (e.touches.length > 1) e.stopPropagation(); }); // as ECharts does
  finger('touchstart', 100, 60); finger('touchmove', 185, 60); finger('touchstart', 185, 60, undefined, 2); console.log('second finger:', finger('touchmove', 190, 60, undefined, 2), '|', ec.said.at(-1));
  await at(9.5); const zoomed = [show(c)]; for (const n of [2, 1]) { ec.said.length = 0; finger('touchend', 0, 0, undefined, n); zoomed.push(ec.said.join() || 'nothing said'); } console.log('zoomed with two, one lifted, both:', zoomed.join(' ; '), '| timers', timers.length); timers.length = 0;
  ec.said.length = 0; const row = c.shadowRoot.querySelector('.bar'); finger('touchstart', 100, 300, row); console.log('finger on a row:', finger('touchmove', 180, 300, row), '|', ec.said.length, 'moves'); c.remove();

  // °C and % chart with a period each: the rows' readings are those of the chart on screen, asked for once per period; empty = not set
  const mode = async (m) => { c.shadowRoot.querySelector(`[data-mode="${m}"]`).click(); await settle(); }, periods = () => asked.map((m) => m.period).join();
  answer = async () => (asked.at(-1).period === 'hour' ? { ...log, 'sensor.h': [hour(10, 40), hour(9, 50)] } : { ...log, 'sensor.h': [hour(10, 40), hour(9, 70)] });
  c = await make({ chart: { period: '5minute' }, humidity_chart: { period: 'hour' } }); await at(8.5); const per = [show(c)]; await mode('hum'); per.push(show(c)); await at(8.5); per.push(show(c)); await mode('temp'); await at(8.5); per.push(show(c)); await mode('hum'); await at(8.5); per.push(show(c));
  console.log('a period each, °C, switched, %, °C, %:', per.join(' ; '), '| asked', periods()); c.remove();
  for (const [what, config] of Object.entries({ 'only the °C chart has one': { chart: { period: 'hour' } }, 'empty for %': { chart: { period: 'hour' }, humidity_chart: { period: '' } }, 'only the % chart': { humidity_chart: { period: 'hour' } } })) { c = await make(config); await at(8.5); await mode('hum'); await at(8.5); console.log(`${what}: charts`, Object.values(c._charts).map((x) => x.period).join(), '| asked', periods()); c.remove(); }
  c = await make({ entities: [{ entity: 'sensor.h' }], chart: { period: '5minute' }, humidity_chart: { period: 'hour' } }); await at(8.5); console.log('humidity card:', show(c), '| asked', periods()); c.remove();
  let slow; answer = () => new Promise((go) => { slow = go; }); c = await make({ chart: { period: '5minute' }, humidity_chart: { period: 'hour' } }); await at(8.5); const first = slow; await mode('hum'); await at(8.5); first({ ...log, 'sensor.h': [hour(9, 70)] }); await settle(); const wait = show(c); slow(log); await settle(); console.log('answer for the other chart comes late:', wait, '| then its own:', show(c)); c.remove();

  // every row with its own min and max: nothing else is asked for, the readings of then are renewed all the same
  const own = { entities: [{ entity: 'sensor.a', min_entity: 'sensor.b', max_entity: 'sensor.a' }] };
  for (const what of ['answered', 'refused at first']) {
    answer = what === 'answered' ? async () => log : async () => { throw new Error('no'); }; c = await make(own); await at(8.5); const was = show(c), counts = []; answer = async () => log;
    for (let min = 0.5; min <= 30; min += 0.5) { now = NOW + min * 60000; ec = bases.at(-1).chart; ec.point(8.5); if ([0.5, 1, 5, 5.5, 10, 30].includes(min)) { await settle(); counts.push(`${min} min ${asked.length}`); } await settle(); }
    console.log(`own min and max, ${what}:`, was, '| later', show(c), '| asked after', counts.join(', ')); c.remove(); now = NOW;
  }
  // no answer at all is not a refusal: not asked again for 15 minutes, and pointing at the chart goes on meanwhile; an answer that comes after all counts
  for (const [what, late] of Object.entries({ 'never answered': null, 'answered after 7 min': 7 })) {
    let go; answer = () => new Promise((f) => { go ||= f; }); c = await make(own); const seen = []; let thrown = 0;
    for (let min = 0; min <= 32; min += 0.5) {
      now = NOW + min * 60000; if (min === late) go(log);
      try { bases.at(-1).chart.point(8.5); } catch (e) { thrown += 1; } await settle();
      if ([0, 6, 7, 14.5, 16, 21, 32].includes(min)) seen.push(`${min} min ${show(c)} asked ${asked.length}`);
    }
    try { await at(null); } catch (e) { thrown += 1; } console.log(`${what}: errors ${thrown} |`, seen.join(' ; '), '| left:', show(c)); c.remove(); now = NOW;
  }
  answer = async () => { throw new Error('no'); }; c = await make(own); for (let min = 0; min <= 30; min += 0.25) { now = NOW + min * 60000; await at(8.5); } console.log('refused for 30 min: asked', asked.length); c.remove(); now = NOW; answer = async () => log;

  known = false; c = await make(); await at(9.5); finger('touchstart', 100, 60); console.log('chart without the parts we need:', show(c), '| tooltip box', bases.at(-1).chart.getOption().tooltip[0].showContent ?? 'as it was', '| finger', finger('touchmove', 185, 60), '| asked', asked.length);
  process.exit(0);
})();
