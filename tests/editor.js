// Visual editor: schema shape, assertConfig, labels.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
w.eval(src);
const C = w.customElements.get('temp-range-card');
const f = C.getConfigForm();
const names = [];
const walk = (s) => s.forEach((x) => { if (x.name) names.push(x.name); if (x.schema) walk(x.schema); });
walk(f.schema);
console.log('fields:', names.join(', '));
try { f.assertConfig({ entities: [{ entity: 'sensor.a', name: 'A', color: '#123456', min_entity: 'sensor.b' }], chart: { height: 248 } }); console.log('objects: accepted'); } catch (e) { console.log('FAIL objects rejected', e.message); }
try { f.assertConfig({ entities: [{ entity: 'sensor.a' }], chart: false }); console.log('FAIL chart:false accepted'); } catch (e) { console.log('chart:false: rejected ->', e.message); }
try { f.assertConfig({ entities: [{ entity: 'sensor.a' }], chart: true, show_chart: false }); console.log('chart:true + show_chart:false: accepted'); } catch (e) { console.log('FAIL', e.message); }
try { f.assertConfig({ entities: ['sensor.a'] }); console.log('FAIL plain ids accepted'); } catch (e) { console.log('plain ids: rejected ->', e.message); }
console.log('entity fields:', Object.keys(f.schema[0].selector.object.fields).join(', '), '| label_field', f.schema[0].selector.object.label_field);
console.log('stub:', JSON.stringify(C.getStubConfig({ states: { 'sensor.t': { attributes: { device_class: 'temperature', state_class: 'measurement' } } } })));
console.log('labels:', f.computeLabel({ name: 'frame' }), '|', f.computeLabel({ name: 'unknown' }), '| helper:', f.computeHelper({ name: 'height' }));
console.log('defaults:', JSON.stringify(Object.fromEntries((function d(s, o = []) { s.forEach((x) => { if ('default' in x) o.push([x.name, x.default]); if (x.schema) d(x.schema, o); }); return o; })(f.schema))));
const inc = f.schema.flatMap((x) => x.schema || []).find((x) => x.name === 'include');
console.log('groups:', f.schema.filter((x) => x.title).map((x) => x.title + (x.expanded ? ' (open)' : '')).join(', '));
console.log('lines of text in the sensor dialog, without a value:', Object.entries(f.schema[0].selector.object.fields).filter(([, x]) => x.selector.constant).map(([k, x]) => `${k} ${JSON.stringify(x.selector.constant.value)} ${x.selector.constant.label.split(':')[0]}`).join(' | '), '| colour from', f.schema[0].selector.object.color_field);
console.log('v0.6 include selector:', JSON.stringify(inc.selector), '| labels:', f.computeLabel({ name: 'include' }), '/', f.computeLabel({ name: 'sensor_type' }), '/', f.computeLabel({ name: 'entities' }));
try { f.assertConfig({ include: { floor_id: 'eg' } }); console.log('include only: accepted'); } catch (e) { console.log('FAIL include only rejected', e.message); }

// what the form shows as default is what the card does without the option: set by hand, nothing may change
(async () => {
  const charts = []; w.loadCardHelpers = async () => ({ createCardElement: (cfg) => { charts.push(cfg); return w.document.createElement('div'); } });
  const s = (id, state, device_class, unit_of_measurement) => ({ entity_id: id, state, attributes: { device_class, unit_of_measurement, state_class: 'measurement' } });
  const hass = { states: { 'sensor.t': s('sensor.t', '21.3', 'temperature', '°C'), 'sensor.h': s('sensor.h', '45', 'humidity', '%') }, callWS: async ({ statistic_id }) => (statistic_id === 'sensor.t' ? { min: 19, max: 23 } : { min: 40, max: 50 }) };
  const look = async (more) => {
    charts.length = 0; w.localStorage?.clear?.();
    const c = w.document.createElement('temp-range-card'); w.document.body.appendChild(c);
    c.setConfig({ title: 'T', entities: [{ entity: 'sensor.t', humidity_entity: 'sensor.h' }], ...more }); c.hass = hass; await new Promise((r) => setTimeout(r, 15));
    c._setMode('hum'); await new Promise((r) => setTimeout(r, 15)); c.remove();
    return c.shadowRoot.innerHTML + JSON.stringify(charts.map((x) => Object.entries({ fit_y_data: false, ...x }).sort()));
  };
  const plain = await look({}), wrong = []; let n = 0;
  const each = async (schema, group) => {
    for (const x of schema) {
      if (x.schema) await each(x.schema, x.name || group);
      else if ('default' in x) { n += 1; if (await look(group ? { [group]: { [x.name]: x.default } } : { [x.name]: x.default }) !== plain) wrong.push([group, x.name].filter(Boolean).join('.')); }
    }
  };
  await each(f.schema);
  console.log(`defaults as in the card: ${n - wrong.length} of ${n}`, wrong.join(', '));
  process.exit(0);
})();
