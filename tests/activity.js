// Activity strip (activity_entity): history -> stretches, drawn into HA's chart through chart-setup; the name picks the row.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
const NOW = Date.UTC(2026, 11, 17, 12), H = 3600000;
w.eval(`Date.now = () => ${NOW}`);
// stand-in for ha-chart-base's ECharts instance: keeps the options, forgets our series when HA sends new data
let setup = true, refuse = false; const bases = [];
// like ECharts' custom series: null removes the old marks, a group without children leaves them on screen
const drawn = (old, out) => (!out ? { children: [] } : out.children.length ? out : old || out);
const ecFor = (cfg) => {
  let series = [], margin = null, sets = 0, busy = false, gone = false; const on = {};
  const ha = () => [...new Set(cfg.entities.map((e) => `${e.entity}-mean`))].map((id) => ({ id }));
  series = ha();
  return {
    on: (n, f) => { on[n] = f; }, isDisposed: () => gone, dispose: () => { gone = true; }, getDom: () => (gone ? null : { getBoundingClientRect: () => ({ left: 12, top: 8, width: 300 }) }), containPixel: ({ seriesId }) => series.some((s) => s.id === seriesId),
    getOption: () => ({ series }),
    setOption: (o) => {
      sets++; if (refuse || busy) return; if (new Set(o.series.map((x) => x.id)).size < o.series.length) throw new Error('Duplicated option on id'); margin = o.xAxis[0].axisLabel.margin;
      for (const s of o.series) { const old = series.find((x) => x.id === s.id); if (old) Object.assign(old, s); else series.push({ ...s }); }
      for (const s of series) if (s.renderItem) s.out = drawn(s.out, s.renderItem({ coordSys: { x: 40, y: 15, width: plot, height: 150 } }, { coord: ([t]) => [40 + plot * (t - (NOW - 24 * H)) / (24 * H), 0] }));
    },
    newData: () => { series = ha(); busy = true; on.rendered?.(); busy = false; }, idle: () => { on.rendered?.(); on.finished?.(); }, // finished comes only when the curves' animation has ended
    get: (id) => series.find((s) => s.id === id), margin: () => margin, sets: () => sets,
  };
};
w.loadCardHelpers = async () => ({ createCardElement: (cfg) => {
  const el = w.document.createElement('div'), base = w.document.createElement('ha-chart-base');
  el.attachShadow({ mode: 'open' }).appendChild(base);
  base.fire = () => { base.chart = ecFor(cfg); base.dispatchEvent(new w.Event('chart-setup', { bubbles: true, composed: true })); };
  bases.push(base);
  if (setup) queueMicrotask(base.fire); // no timer: on a slow machine it came after the test's own wait
  return el;
} });
w.eval(src);
const settle = require('./lib/settle');
const s = (id, state, attributes = {}, t = NOW - 30 * H) => ({ entity_id: id, state, last_updated: new Date(t).toISOString(), attributes: { friendly_name: id.split('.')[1], ...attributes } });
const T = { device_class: 'temperature', unit_of_measurement: '°C', state_class: 'measurement' };
const states = {
  'sensor.living': s('sensor.living', '21', T), 'sensor.office': s('sensor.office', '20', T), 'sensor.bath': s('sensor.bath', '22', T), 'sensor.plain': s('sensor.plain', '19', T),
  'sensor.washer': s('sensor.washer', 'idle'), 'climate.living': s('climate.living', 'auto', { hvac_action: 'idle' }), 'climate.old': s('climate.old', 'heat'), 'binary_sensor.window': s('binary_sensor.window', 'off', { device_class: 'window' }),
};
const at = (h) => (NOW - h * H) / 1000; // h hours ago
const act = (h, hvac_action) => ({ s: 'auto', a: { hvac_action }, lu: at(h) });
const history = {
  'climate.living': [act(30, 'heating'), act(22, 'idle'), act(12, 'preheating'), act(11, 'heating'), act(10, 'idle'), act(6, 'cooling'), act(5, 'idle'), act(4, 'cooling'), act(3.99, 'drying'), act(3, 'fan')],
  'binary_sensor.window': [{ s: 'off', a: {}, lu: at(25) }, { s: 'on', lu: at(8) }, { s: 'unavailable', lu: at(7.5) }, { s: 'on', lu: at(2) }, { s: 'off', lu: at(1.995) }],
  'sensor.washer': [{ s: 'idle', a: {}, lu: at(25) }, { s: 'Washing', lu: at(10) }, { s: 'rinsing', lu: at(9) }, { s: 'idle', lu: at(8.5) }, { s: 'heating', lu: at(4) }, { s: 'idle', lu: at(3) }],
  'climate.old': [{ s: 'heat', a: {}, lu: at(25) }, { s: 'off', a: {}, lu: at(23) }, { s: 'heat', a: {}, lu: at(1) }],
};
let asked = [];
const hass = { config: { version: '2026.12.1' }, states, entities: {}, devices: {}, areas: {}, language: 'en', locale: { language: 'en', number_format: 'language' },
  callWS: async (m) => { if (m.type !== 'history/history_during_period') return { min: 18, max: 23 }; asked.push(m); return history; },
  formatEntityState: (st, v) => (st.attributes.device_class === 'window' && v === 'on' ? 'Open' : v) };
const make = async (config, h = hass) => { const c = w.document.createElement('temp-range-card'); w.document.body.appendChild(c); c.opened = []; c.addEventListener('hass-more-info', (e) => c.opened.push(e.detail.entityId)); c.setConfig(config); c.hass = h; await settle(); return c; };
// the picked row's total: icon (or the entity's own for that state), colour, text
const total = (c) => [...c.shadowRoot.querySelectorAll('.total > span')].map((x) => { const i = x.firstChild; return `[${i.getAttribute('icon') || `own icon of ${i.stateObj.entity_id} when ${i.stateValue}`} ${i.style.color}] ${x.querySelector('.word').textContent} ${x.lastChild.textContent}`; }).join(' + ');
const kids = (ec, id) => ec.get(id)?.out.children.map((k) => (k.type === 'path' ? `stripes ${Math.floor(k.clipPath.shape.x)}+${Math.round(k.clipPath.shape.width)}@${k.clipPath.shape.y} ${k.style.stroke}/${k.style.opacity}, ${k.style.lineWidth} px, first at ${k.shape.pathData.match(/^M([\d.-]+)/)[1]}, ${k.shape.pathData.split('M').length - 1} lines` : `${k.style.stroke ? 'border' : k.shape.height === 2 ? 'rest' : 'full'} ${Math.floor(k.shape.x)}+${Math.round(k.shape.width) + (k.style.stroke ? 1 : 0)}@${k.shape.y} ${k.style.stroke || k.style.fill}/${k.style.opacity}`));
const names = (c) => [...c.shadowRoot.querySelectorAll('.name')];
let plot = 240; // px, the chart's width without the axis
const rows = [{ entity: 'sensor.living', color: '#111111', activity_entity: 'climate.living' }, { entity: 'sensor.office', color: '#222222', activity_entity: 'binary_sensor.window' }, { entity: 'sensor.plain', color: '#333333' }];

(async () => {
  let c = await make({ entities: rows }), ec = bases.at(-1).chart;
  const { start_time, end_time, ...ask } = asked[0];
  console.log('history request:', JSON.stringify(ask), '| hours', (Date.parse(end_time) - Date.parse(start_time)) / H, '| requests', asked.length);
  console.log('strip:\n  ' + kids(ec, 'trc-strip').join('\n  '));
  console.log('background, nothing picked:', kids(ec, 'trc-back').length, '| label margin:', ec.margin());
  console.log('own series: tooltip', ec.get('trc-strip').tooltip.show, '| silent', ec.get('trc-strip').silent, '| encode', JSON.stringify(ec.get('trc-strip').encode));
  console.log('names:\n  ' + names(c).map((n) => `pick=${n.dataset.pick} pressed=${n.getAttribute('aria-pressed')} "${n.getAttribute('aria-label')}"`).join('\n  '));
  names(c)[0].click();
  console.log('picked 0:', c.shadowRoot.querySelector('.rows').className, '|', [...c.shadowRoot.querySelectorAll('.row')].map((r) => r.className).join(','), '| opened', c.opened.length);
  console.log('  ' + total(c), '| at', c.shadowRoot.querySelector('.total').style.cssText, '\n  back:', kids(ec, 'trc-back').join(' ; '));
  console.log('  curves:', rows.map((r) => { const l = ec.get(r.entity + '-mean'); return `${l.lineStyle.width}/${l.lineStyle.opacity}`; }).join(' '));
  names(c)[1].dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }));
  console.log('Enter on 1:', total(c), '| back:', kids(ec, 'trc-back').join(' ; '), '| focus kept on names:', names(c)[1].getAttribute('aria-pressed'));
  names(c)[1].click();
  console.log('same again:', c.shadowRoot.querySelector('.rows').className, '| total', JSON.stringify(total(c)), '| back', kids(ec, 'trc-back').length, '| curves:', ec.get('sensor.living-mean').lineStyle.opacity, ec.get('sensor.office-mean').lineStyle.width);
  const opacity = () => rows.map((r) => ec.get(r.entity + '-mean').lineStyle.opacity).join(' '); // a row hidden while another is picked: its curve must not stay faded once it is back
  c._hideRow('sensor.plain'); names(c)[0].click(); names(c)[0].click(); const hidden = opacity(); c._hideRow('sensor.plain'); console.log('hidden, picked, unpicked:', hidden, '| back:', opacity());
  names(c)[2].click(); c.shadowRoot.querySelector('.bar').click(); c.shadowRoot.querySelector('.val').click();
  console.log('row without activity, bar, reading open:', c.opened.join(', '));

  let n = ec.sets(); ec.newData(); await settle(); // the first frame is drawn inside setOption, which drops nested calls
  console.log('HA replaced the series: strip back', !!ec.get('trc-strip'), '| extra setOption', ec.sets() - n);
  n = ec.sets(); ec.idle(); console.log('nothing changed: extra setOption', ec.sets() - n);
  n = ec.sets(); c.hass = { ...hass, states: { ...states, 'sensor.living': s('sensor.living', '21.5', T) } };
  console.log('temperature change: extra setOption', ec.sets() - n);
  c.hass = { ...hass, states: { ...states, 'binary_sensor.window': s('binary_sensor.window', 'on', { device_class: 'window' }, NOW - H / 2) } };
  console.log('window opened half an hour ago:', kids(ec, 'trc-strip').filter((k) => k.startsWith('full')).at(-1), '|', names(c)[1].getAttribute('aria-label'), '| requests', asked.length);
  bases.at(-1).fire(); ec = bases.at(-1).chart;
  console.log('new chart instance (theme change): strip', !!ec.get('trc-strip')); c.remove();

  // two rows with one curve: ECharts refuses an update that names it twice. It stands out with either, and stays while one is shown
  states['sensor.damp'] = s('sensor.damp', '50', { device_class: 'humidity', unit_of_measurement: '%', state_class: 'measurement' });
  const pair = [{ entity: 'sensor.living', activity_entity: 'climate.living', humidity_entity: 'sensor.damp' }, { entity: 'sensor.office', activity_entity: 'binary_sensor.window', humidity_entity: 'sensor.damp' }, { entity: 'sensor.plain', activity_entity: 'sensor.washer' }];
  for (const [what, config] of Object.entries({ 'one humidity sensor': { chart_mode: 'humidity', entities: pair }, 'one sensor twice': { entities: [pair[0], { ...pair[1], entity: 'sensor.living' }, pair[2]] } })) {
    c = await make(config); ec = bases.at(-1).chart; const seen = [], look = (step) => { const { lineStyle: l } = bases.at(-1).chart.get(what.includes('humidity') ? 'sensor.damp-mean' : 'sensor.living-mean'); seen.push(`${step} ${l ? `${l.width}/${l.opacity}` : '-'} ${c.shadowRoot.querySelectorAll('.total > span:not(.hint)').length}`); };
    look('at rest'); for (const i of [0, 1]) { names(c)[i].click(); look(`row ${i}`); } bases.at(-1).fire(); await settle(); look('new chart'); names(c)[2].click(); look('row 2'); names(c)[2].click(); look('let go');
    if (what.includes('humidity')) { c._hideRow('sensor.living'); names(c)[1].click(); look('0 hidden, row 1'); names(c)[2].click(); look('row 2'); c._hideRow('sensor.living'); names(c)[2].click(); look('back'); }
    console.log(`${what} (curve, totals):`, seen.join(' | '), '| opened', c.opened.length); c.remove();
  }

  c = await make({ entities: [{ entity: 'sensor.bath', activity_entity: 'climate.old' }] }); ec = bases.at(-1).chart;
  console.log('no hvac_action, mode counts as on:', names(c)[0].getAttribute('aria-label')); c.remove();
  c = await make({ entities: [{ entity: 'sensor.bath', activity_entity: 'binary_sensor.never' }, { entity: 'sensor.plain', activity_entity: 7 }] }); ec = bases.at(-1).chart;
  console.log('unknown entity, not an entity:', kids(ec, 'trc-strip').length, 'marks | margin', ec.margin(), '|', names(c).map((x) => `pick=${x.dataset.pick} "${x.getAttribute('aria-label')}"`).join(' ; ')); c.remove();
  c = await make({ entities: rows }, { ...hass, callWS: async (m) => { if (m.type.startsWith('history')) throw new Error('no recorder'); return { min: 18, max: 23 }; } });
  console.log('history fails: rows', c.shadowRoot.querySelectorAll('.row').length, '| marks', kids(bases.at(-1).chart, 'trc-strip').length); c.remove();

  // dot (8 px) or pill (12 px and more): by minutes, the limit follows the window; unless set, a time that is wide enough is a pill
  const dots = async (label, config, act = 'sensor.short') => {
    states['sensor.short'] = s('sensor.short', 'off'); history['sensor.short'] = [{ s: 'off', lu: at(25) }, ...[[20, 29], [16, 30], [12, 60], [8, 120]].flatMap(([h, min]) => [{ s: 'on', lu: at(h) }, { s: 'off', lu: at(h - min / 60) }])];
    states['sensor.burst'] = s('sensor.burst', 'off'); history['sensor.burst'] = [{ s: 'off', lu: at(25) }, ...[20, 19.5, 19, 10, 9.8, 9.6].flatMap((h) => [{ s: 'on', lu: at(h) }, { s: 'off', lu: at(h - 0.1) }])];
    c = await make({ entities: [{ entity: 'sensor.bath', color: '#444444', activity_entity: act }], ...config });
    const k = kids(bases.at(-1).chart, 'trc-strip').filter((x) => !x.startsWith('rest'));
    console.log(`activity_dot ${label}:`, k.filter((x) => x.startsWith('border')).map((x) => /\d+\+\d+/.exec(x)[0]).join(' '), '| fillings', k.filter((x) => x.startsWith('full')).map((x) => /\d+\+\d+/.exec(x)[0]).join(' ')); c.remove(); };
  await dots('unset, 29 30 60 120 min', {});
  await dots('unset, 72 h', { hours: 72 });
  await dots('60', { activity_dot: 60 });
  await dots('"60", 72 h', { activity_dot: '60', hours: 72 });
  await dots('0', { activity_dot: 0 });
  await dots('not a number', { activity_dot: 'x' });
  await dots('negative', { activity_dot: -5 });
  plot = 1200;
  await dots('unset, wide card', {});
  await dots('60, wide card', { activity_dot: 60 });
  await dots('unset, 72 h, wide card', { hours: 72 });
  plot = 240;
  await dots('bursts too close share a border', {}, 'sensor.burst');

  // activity_ignore: shorter times are gone from line, background, total and count; 35 s, 2 min, 1 min of a run cut by the window, two of 90 s, one running for a minute
  const m = 1 / 60;
  states['climate.valve'] = s('climate.valve', 'auto', { hvac_action: 'heating' }, NOW - H * m);
  history['climate.valve'] = [act(25, 'heating'), act(24 - m, 'idle'), act(20, 'heating'), act(20 - 35 / 3600, 'idle'), act(16, 'heating'), act(16 - 2 * m, 'idle'),
    act(12, 'preheating'), act(12 - 1.5 * m, 'heating'), act(12 - 3 * m, 'idle'), act(8, 'heating'), act(8 - 1.5 * m, 'idle'), act(m, 'heating')];
  const ignore = async (label, activity_ignore, more = {}) => { c = await make({ entities: [{ entity: 'sensor.bath', activity_entity: 'climate.valve', activity_ignore, ...more }] }); const ec = bases.at(-1).chart; names(c)[0].click();
    console.log(`activity_ignore ${label}:`, kids(ec, 'trc-strip').filter((k) => k.startsWith('border')).length, 'marks,', kids(ec, 'trc-back').length, 'behind |', names(c)[0].getAttribute('aria-label').split('23.0, ')[1], '|', total(c), '| line', kids(ec, 'trc-strip').some((k) => k.startsWith('rest'))); return c; };
  (await ignore('unset')).remove();
  (await ignore('0', 0)).remove();
  (await ignore('0.5', 0.5)).remove();
  (await ignore('"1"', '1')).remove();
  (await ignore('2', 2)).remove();
  (await ignore('2, the entity has other states', 2, { activity_entity: 'sensor.washer', activity_state: 'rinsing' })).remove();
  (await ignore('100, all of them', 100)).remove();
  (await ignore('not a number', 'x')).remove();
  (await ignore('negative', -5)).remove();
  c = await ignore('2, before', 2); w.eval(`Date.now = () => ${NOW + 90000}`); c.hass = { ...hass, states: { ...states, 'sensor.bath': s('sensor.bath', '22.1', T) } }; c._showActivity();
  console.log('  … and when the running one is 2.5 min old:', names(c)[0].getAttribute('aria-label').split('23.0, ')[1]); w.eval(`Date.now = () => ${NOW}`); c.remove();
  c = await make({ entities: [{ entity: 'sensor.bath', activity_entity: 'climate.valve', activity_ignore: 2 }, { entity: 'sensor.plain', activity_entity: 'climate.valve' }] });
  console.log('one entity, only the first row ignores:', names(c).map((x) => x.getAttribute('aria-label').split('23.0, ')[1]).join(' / ')); c.remove();

  const said = async (label, activity_entity, activity_state) => { c = await make({ entities: [{ entity: 'sensor.bath', activity_entity, activity_state }] });
    console.log(`activity_state ${label}:`, names(c)[0].getAttribute('aria-label').split('23.0, ')[1], '|', kids(bases.at(-1).chart, 'trc-strip').filter((k) => k.startsWith('border')).length, 'marks'); c.remove(); };
  await said('unset, other states', 'sensor.washer');
  await said('washing (any case)', 'sensor.washer', 'washing');
  await said('"Washing, rinsing"', 'sensor.washer', 'Washing, rinsing');
  await said('list', 'sensor.washer', ['washing', 'rinsing']);
  await said('no match', 'sensor.washer', 'spinning');
  await said('empty', 'binary_sensor.window', '');
  await said('false (YAML off)', 'binary_sensor.window', false);
  await said('climate drying', 'climate.living', 'drying');
  await said('climate cool, fan', 'climate.living', 'cool, fan');
  await said('climate mode heat', 'climate.old', 'heat');
  await said('constructor', 'sensor.washer', 'constructor');
  c = await make({ entities: [{ entity: 'sensor.bath', activity_entity: 'sensor.washer', activity_state: 'washing' }, { entity: 'sensor.plain', activity_entity: 'sensor.washer', activity_state: 'rinsing' }] });
  console.log('one entity, two rows:', names(c).map((x) => x.getAttribute('aria-label').split('23.0, ')[1]).join(' / ')); c.remove();

  const picked = async (label, row) => { c = await make({ entities: [{ entity: 'sensor.bath', ...row }] }); names(c)[0].click();
    console.log(`total, ${label}:`, total(c), '| back:', kids(bases.at(-1).chart, 'trc-back')[0]); c.remove(); };
  await picked('activity_color', { activity_entity: 'sensor.washer', activity_state: 'washing', activity_color: '#9085e9' });
  await picked('activity_color not a colour', { activity_entity: 'sensor.washer', activity_state: 'washing', activity_color: 'red;x' });
  await picked('heating keeps its red', { activity_entity: 'climate.living', activity_color: '#9085e9' });
  await picked('mode only, neutral', { activity_entity: 'climate.old' });
  await picked('mode only, activity_state heat', { activity_entity: 'climate.old', activity_state: 'heat' });
  await picked('climate drying', { activity_entity: 'climate.living', activity_state: 'drying' });
  c = await make({ entities: rows }); c.style.setProperty('--primary-text-color', '#e1e1e1'); names(c)[1].click();
  console.log("theme's text colour: filling", kids(bases.at(-1).chart, 'trc-strip').filter((k) => k.startsWith('full')).at(-1), '| back', kids(bases.at(-1).chart, 'trc-back')[0]); c.remove();
  c = w.document.createElement('temp-range-card'); c.style.setProperty('--deep-purple-color', '#6e41ab'); w.document.body.appendChild(c); // the chart knows no var()
  c.setConfig({ entities: ['deep-purple', 'amber', 'salmon'].map((color) => ({ ...rows[0], color })) }); c.hass = hass; await settle();
  console.log('named colours, amber not in the theme:', [...new Set(kids(bases.at(-1).chart, 'trc-strip').filter((k) => k.startsWith('border')).map((k) => /\S+$/.exec(k)[0]))].join(' ')); c.remove();

  // a set chart.height grows by the lines that are drawn
  const tall = async (label, config, h = hass) => { c = await make({ entities: rows, ...config }, h); const el = c.shadowRoot.querySelector('.chart');
    console.log(`height, ${label}:`, JSON.stringify(el.style.height)); return el; };
  await tall('248, two lines', { chart: { height: 248 } }); c.remove();
  await tall('15rem', { chart: { height: '15rem' } }); c.remove();
  await tall('not set', {}); c.remove();
  await tall('248, no activity', { entities: rows.map(({ activity_entity, ...r }) => r), chart: { height: 248 } }); c.remove();
  await tall('248, never active', { entities: [{ entity: 'sensor.bath', activity_entity: 'binary_sensor.never' }], chart: { height: 248 } }); c.remove();
  setup = false; await tall('248, HA without chart-setup', { chart: { height: 248 } }, { ...hass, config: { version: '2026.10.4' } }); c.remove(); setup = true;
  refuse = true; await tall('248, chart refuses the series', { chart: { height: 248 } }); c.remove(); refuse = false;

  // every activity with a history has its line, also a quiet one; none for an entity without history or never available
  Object.assign(states, { 'climate.quiet': s('climate.quiet', 'off'), 'binary_sensor.nohistory': s('binary_sensor.nohistory', 'off', {}, NOW - 2 * H), 'binary_sensor.gone': s('binary_sensor.gone', 'unavailable') });
  Object.assign(history, { 'climate.quiet': [{ s: 'off', a: {}, lu: at(25) }], 'binary_sensor.gone': [{ s: 'unavailable', lu: at(25) }, { s: 'unknown', lu: at(5) }] });
  const quiet = (id) => ({ entity: 'sensor.bath', color: '#555555', activity_entity: id });
  await tall('248, quiet', { entities: [quiet('climate.quiet')], chart: { height: 248 } });
  console.log('quiet all day:', kids(bases.at(-1).chart, 'trc-strip').join(' ; '), '|', names(c)[0].getAttribute('aria-label')); names(c)[0].click(); console.log('  picked:', total(c)); c.remove();
  for (const id of ['binary_sensor.nohistory', 'binary_sensor.gone']) { await tall(`248, ${id}`, { entities: [quiet(id)], chart: { height: 248 } }); console.log('  marks', kids(bases.at(-1).chart, 'trc-strip').length); c.remove(); }

  // no history, but unchanged since before the window: the recorder dropped it, the line is there
  const long = { ...hass, states: { ...states, 'binary_sensor.nohistory': s('binary_sensor.nohistory', 'off', {}, NOW - 300 * H) } };
  c = await make({ entities: [quiet('binary_sensor.nohistory')] }, long); console.log('unchanged since before the window:', kids(bases.at(-1).chart, 'trc-strip').join(' ; ')); c.remove();

  // no history = no total and the name opens the sensor, never "0 min"; unavailable = a gap in the line, a restart is none
  const answer = (f, h = hass) => ({ ...h, callWS: async (m) => (m.type.startsWith('history') ? f(m) : { min: 18, max: 23 }) });
  const blank = async (label, id, f) => { c = await make({ entities: [quiet(id)] }, answer(f)); names(c)[0].click();
    console.log(`no history, ${label}:`, names(c)[0].getAttribute('aria-label'), '| total', JSON.stringify(total(c)), '| opened', c.opened.join());
    c.shadowRoot.querySelector('.hit').dispatchEvent(new w.MouseEvent('click', { clientY: 0, bubbles: true, composed: true })); console.log('  tap on its room: picked', c._pick); c.remove(); };
  await blank('request failed', 'climate.living', () => { throw new Error('busy'); });
  await blank('excluded from the recorder', 'binary_sensor.nohistory', () => ({}));
  await blank('always unavailable', 'binary_sensor.gone', () => history);
  c = await make({ entities: [quiet('binary_sensor.window')] }, answer(() => ({ 'binary_sensor.window': [{ s: 'off', a: {}, lu: at(25) }, { s: 'unavailable', lu: at(20) }, { s: 'off', lu: at(14) }, { s: 'unavailable', lu: at(10) }, { s: 'off', lu: at(9.9) }, { s: 'unknown', lu: at(3) }] })));
  console.log('unavailable for 6 h, 6 min and the last 3 h:', kids(bases.at(-1).chart, 'trc-strip').join(' ; ')); c.remove();

  // an entity that goes away while its history is on the way does not cost the others theirs
  let arrive; const late = answer(() => new Promise((r) => { arrive = () => r({ 'climate.quiet': history['climate.quiet'] }); }));
  const { 'climate.living': _gone, ...left } = states;
  c = await make({ entities: [quiet('climate.living'), quiet('climate.quiet')] }, late); c.hass = { ...late, states: left }; arrive(); await settle();
  console.log('entity gone during the request: histories', Object.keys(c._activity).join(), '| total', JSON.stringify(total(c))); c.remove();

  // the room for the lines is there from the first moment: nothing jumps while the chart and the history load
  const steps = async (label, version, ids) => {
    let arrive; const slow = answer(() => new Promise((r) => { arrive = () => r(history); }), { ...hass, config: { version } }); // no arrive: not asked for
    c = w.document.createElement('temp-range-card'); w.document.body.appendChild(c); c.setConfig({ entities: ids.map(quiet), chart: { height: 248 } }); c.hass = slow;
    const el = c.shadowRoot.querySelector('.chart'), seen = [el.style.height]; await settle(); seen.push(`${el.style.height} margin ${bases.at(-1).chart?.margin()} marks ${bases.at(-1).chart?.get('trc-strip')?.out.children.length}`); arrive?.(); await settle(); seen.push(`${el.style.height} margin ${bases.at(-1).chart?.margin()}`);
    console.log(`loading, ${label}: at once ${seen[0]} | chart ${seen[1]} | history ${seen[2]}`); c.remove(); };
  await steps('2026.12', '2026.12.2', ['climate.quiet', 'climate.living', 'binary_sensor.unknown']);
  await steps('one without history', '2027.1.0', ['climate.quiet', 'binary_sensor.nohistory']);
  setup = false; await steps('2026.10, no strip', '2026.10.4', ['climate.quiet']); setup = true;
  refuse = true; await steps('chart refuses', '2026.12.2', ['climate.quiet']); refuse = false;

  // the whole window once, then only what is new; what was there stays, repeats and states from before the window go
  const real = w.Date.now, later = async (min) => { w.eval(`Date.now = () => ${NOW + min * 60000}`); c._update(false); await settle(); };
  const span = () => { const { start_time, end_time } = asked.at(-1); return `${(Date.parse(end_time) - Date.parse(start_time)) / 60000} min`; };
  const log = () => c._activity['climate.busy'].map(([t, state]) => `${Math.round((t - NOW) / 60000)}:${state}`).join(' ');
  const busy = (min, state) => ({ s: state, a: {}, lu: (NOW + min * 60000) / 1000 });
  states['climate.busy'] = s('climate.busy', 'heat');
  let reply = [busy(-1500, 'off'), busy(-1490, 'heat'), busy(-1450, 'off'), ...[...Array(500).keys()].map((i) => busy(-1400 + i, 'off')), busy(-30, 'heat')];
  asked = []; c = await make({ entities: [quiet('climate.busy')] }, { ...hass, callWS: async (m) => (m.type.startsWith('history') ? (asked.push(m), { 'climate.busy': reply }) : { min: 18, max: 23 }) });
  console.log('first request:', span(), '|', log());
  reply = [busy(-1, 'heat'), busy(2, 'off'), busy(3, 'heat')]; await later(6); console.log('second request:', span(), '|', log());
  reply = []; await later(12); console.log('empty answer keeps the log:', span(), '|', log());
  reply = [busy(11, 'heat')]; await later(1440); console.log('a day later:', span(), '|', log()); c.remove(); w.Date.now = real;

  // an answer that takes longer than the 5 min between two requests: no second one, but one for new rows
  let clock = NOW, open = 0; const wait = []; w.Date.now = () => clock;
  const stuck = { ...hass, config: { version: '2026.12.1' }, callWS: (m) => (m.type.startsWith('history') ? (open++, new Promise((r) => wait.push(r))) : Promise.resolve({ min: 18, max: 23 })) };
  c = await make({ entities: rows }, stuck);
  const tick = async () => { clock += 6 * 60000; c.hass = { ...stuck }; await settle(); };
  await tick(); await tick(); const pending = open;
  c.setConfig({ entities: rows, title: 'Rooms' }); await settle(); const reset = open;
  wait[0]({}); await tick(); const stale = open; wait[1](history); await settle(); await tick();
  console.log('slow history: open after 12 min', pending, '| new config', reset, '| old answer arrives', stale, '| after the answer', open); c.remove(); w.Date.now = real;

  // HA disposed the chart (out of view), then the thermostat changes: an error in set hass would replace the card with HA's error card
  c = await make({ entities: rows }); names(c)[0].click(); bases.at(-1).chart.dispose();
  const change = { ...hass, states: { ...states, 'climate.living': s('climate.living', 'auto', { hvac_action: 'heating' }, NOW - H / 2) } };
  const tryIt = (f) => { try { f(); return 'ok'; } catch (e) { return `throws ${e.message}`; } };
  console.log('disposed chart: state change', tryIt(() => { c.hass = change; }), '| tap', tryIt(() => names(c)[1].click()), '| total', JSON.stringify(total(c)), '| tap area', c.shadowRoot.querySelector('.hit').style.display);
  bases.at(-1).fire(); console.log('  chart back:', total(c), '| tap area', c.shadowRoot.querySelector('.hit').style.display); c.remove();

  // taps on the lines: nearest line, same as its name; rows without a line are skipped
  c = await make({ entities: [rows[2], rows[0], { entity: 'sensor.bath', activity_entity: 'binary_sensor.never' }, rows[1]] });
  const hit = c.shadowRoot.querySelector('.hit');
  console.log('tap area:', hit.style.cssText);
  const tap = (y) => { hit.dispatchEvent(new w.MouseEvent('click', { clientY: y, bubbles: true, composed: true })); return `${y}px -> ${[...c.shadowRoot.querySelectorAll('.row')].findIndex((r) => r.classList.contains('me'))}`; };
  console.log('taps:', [0, 0, 10, 15, 16, 21, 32].map(tap).join(' | '), '| opened', c.opened.length); c.remove();
  c = await make({ entities: [{ entity: 'sensor.bath', activity_entity: 'binary_sensor.never' }] });
  console.log('no line, no tap area:', JSON.stringify(c.shadowRoot.querySelector('.hit').style.cssText)); c.remove();

  // behind the chart all the time: one that heats or cools, one that opens; no row needs them
  Object.assign(states, { 'switch.boiler': s('switch.boiler', 'off') });
  history['switch.boiler'] = [{ s: 'off', lu: at(25) }, { s: 'on', lu: at(20) }, { s: 'off', lu: at(18) }];
  const bare = rows.map(({ activity_entity, ...r }) => r);
  const behind = async (label, config, then = () => {}) => {
    asked = []; c = await make({ entities: bare, chart: { height: 248 }, ...config }); const ec = bases.at(-1).chart; then(ec);
    console.log(`background, ${label}:`, kids(ec, 'trc-back')?.join(' ; ') || 'nothing', '| lines below', kids(ec, 'trc-strip')?.length ?? '-', '| height', c.shadowRoot.querySelector('.chart').style.height, '| asked for', asked.flatMap((m) => m.entity_ids).join() || 'nothing'); c.remove(); };
  await behind('both', { background_climate: 'climate.living', background_open: 'binary_sensor.window' });
  await behind('climate', { background_climate: 'climate.living' });
  await behind('open', { background_open: 'binary_sensor.window' });
  await behind('a boiler, on = heating', { background_climate: 'switch.boiler' });
  await behind('mode only, neutral as in its row', { background_climate: 'climate.old' });
  await behind('unknown entity, not an entity', { background_climate: 'climate.nope', background_open: 7 });
  await behind('left empty', { background_climate: null, background_open: '' });
  await behind('a list', { background_open: ['binary_sensor.window', 'switch.boiler'] });
  await behind('a row has them: its state and colour', { background_climate: 'climate.living', background_open: 'sensor.washer', entities: [{ ...rows[0], activity_state: 'cool' }, { entity: 'sensor.bath', activity_entity: 'sensor.washer', activity_state: 'washing', activity_color: '#9085e9' }] });
  await behind('mode only, its row takes the word for it', { background_climate: 'climate.old', entities: [{ entity: 'sensor.living', activity_entity: 'climate.old', activity_state: 'heat' }] });
  const two = [{ ...rows[0], activity_state: 'heating', activity_ignore: 31 }, { entity: 'sensor.office', activity_entity: 'climate.living', activity_state: 'cooling', activity_ignore: 31 }];
  await behind('two rows have it: what they agree on', { background_climate: 'climate.living', entities: two });
  await behind('the other way round', { background_climate: 'climate.living', entities: [...two].reverse() });
  await behind('two rows, the same states', { background_climate: 'climate.living', entities: two.map((r, i) => ({ ...r, activity_state: ['cool, heating', ['heat', 'cooling']][i] })) });
  await behind('a row has it: its shortest time', { background_open: 'binary_sensor.window', entities: [{ ...rows[1], activity_ignore: 2 }] });
  const mixed = { background_climate: 'switch.boiler', background_open: 'binary_sensor.window', entities: rows };
  await behind('a row picked instead', mixed, () => names(c)[0].click());
  await behind('and let go', mixed, () => { names(c)[0].click(); names(c)[0].click(); });
  await behind('its row hidden', { ...mixed, entities: rows }, () => c._hideRow('sensor.office'));
  await behind('the door opens now', { background_open: 'binary_sensor.window' }, () => { c.hass = { ...hass, states: { ...states, 'binary_sensor.window': s('binary_sensor.window', 'on', { device_class: 'window' }, NOW - H) } }; });
  // a minute is less than a pixel: drawn 3 px wide, and joined with its neighbours instead of lying on top of them
  states['switch.relay'] = s('switch.relay', 'off'); history['switch.relay'] = [{ s: 'off', lu: at(25) }, ...[[20, 60], [18.9, 1], [18.8, 1], [18.7, 60], [10, 1], [9, 1]].flatMap(([h, min]) => [{ s: 'on', lu: at(h) }, { s: 'off', lu: at(h - min / 60) }])];
  await behind('short times side by side', { background_climate: 'switch.relay' });
  const both = { background_climate: 'climate.living', background_open: 'binary_sensor.window' };
  await behind('striped', { ...both, activity_shading: 'striped' });
  await behind("striped, the door's row picked: its stripes stay in place", { ...both, activity_shading: 'striped', entities: [{ entity: 'sensor.office', activity_entity: both.background_open }] }, () => names(c)[0].click());
  await behind('striped, a row picked', { ...mixed, activity_shading: 'striped' }, () => names(c)[0].click());
  await behind('striped_wide', { ...both, activity_shading: 'striped_wide' });
  await behind('striped_fine', { ...both, activity_shading: 'striped_fine' });
  for (const wrong of ['dots', 'constructor', true]) await behind(`unknown shading ${JSON.stringify(wrong)} is solid`, { ...both, activity_shading: wrong });
  const same2 = async (version) => { asked = []; c = await make({ entities: bare, background_climate: 'climate.living' }, { ...hass, config: { version } }); const n = asked.length; c.remove(); return n; };
  console.log('background, HA 2026.10.4: history requests', await same2('2026.10.4'), '| 2026.11.0:', await same2('2026.11.0'));

  // exactly as without the option: no request, plain names
  const plain = rows.map(({ activity_entity, ...r }) => r);
  asked = []; const a = await make({ entities: plain });
  console.log('option not set: history requests', asked.length, '| our series', !!bases.at(-1).chart.get('trc-strip'));
  const same = (x) => x.shadowRoot.querySelector('.rows').outerHTML === a.shadowRoot.querySelector('.rows').outerHTML;
  setup = false; const old = await make({ entities: rows }); names(old)[0].click();
  console.log('HA without chart-setup: rows as without the option', same(old), '| name opens', old.opened.join());
  setup = true; refuse = true; const no = await make({ entities: rows }); names(no)[0].click();
  console.log('chart refuses the series: rows as without the option', same(no), '| name opens', no.opened.join(), '| tries', bases.at(-1).chart.sets()); refuse = false;
  asked = []; for (const version of ['2024.8.0', '2026.10.4', '2026.11.0']) { const n = asked.length; (await make({ entities: rows }, { ...hass, config: { version } })).remove(); console.log(`HA ${version}: history requests`, asked.length - n); }
  asked = []; const off = await make({ entities: rows, show_chart: false }); names(off)[0].click();
  console.log('show_chart false: history requests', asked.length, '| name opens', off.opened.join());
  const de = await make({ entities: rows }, { ...hass, language: 'de', locale: { language: 'de', number_format: 'language' } });
  console.log('de:', names(de)[0].getAttribute('aria-label'));
  process.exit(0);
})();
