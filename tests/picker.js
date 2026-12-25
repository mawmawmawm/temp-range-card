// The card in Home Assistant's lists: link to the README, suggestions for a temperature sensor, the line in the console.
const { JSDOM } = require('jsdom');
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
const said = []; w.console.info = (...x) => said.push(x);
w.eval(src);
const [line, ...styles] = said[0];
console.log('console:', line.replace(/\d+\.\d+\.\d+\S*/, 'X.Y.Z'), '| lines', said.length, '| a style for each %c', line.split('%c').length - 1 === styles.length);
const entry = w.customCards.find((c) => c.type === 'temp-range-card');
console.log('link:', entry.documentationURL);

const temp = (id, more = {}) => [id, { entity_id: id, state: '20', attributes: { device_class: 'temperature', state_class: 'measurement', ...more } }];
const rooms = ['Attic', 'Bath', 'Cellar', 'Den', 'Entrance', 'Foyer', 'Garage', 'Hall', 'Kitchen', 'Lounge'], id = (r) => `sensor.${r.toLowerCase()}`;
const hass = {
  language: 'en',
  states: Object.fromEntries([...rooms.map((r) => temp(id(r))), temp('sensor.kitchen_2'), temp('sensor.nowhere'), temp('sensor.total', { state_class: undefined }), temp('sensor.co2', { device_class: 'carbon_dioxide' }), temp('climate.x')]),
  areas: Object.fromEntries(rooms.map((r) => [r, { name: r }])), devices: {},
  entities: Object.fromEntries([...rooms.map((r) => [id(r), { entity_id: id(r), area_id: r }]), ['sensor.kitchen_2', { area_id: 'Kitchen' }], ['sensor.nowhere', {}]]),
};
const say = (what, h, entity) => console.log(`${what}:`, (entry.getEntitySuggestion(h, entity) || ['none']).map((x) => (x.config ? `${x.label || '-'} [${x.config.entities.map((e) => e.name || e.entity).join(' ')}]${x.config.type === 'custom:temp-range-card' ? '' : ' WRONG TYPE'}` : x)).join(' | '));
say('one of ten rooms', hass, 'sensor.bath');
say('a room past the eighth', hass, 'sensor.lounge');
say('without a room', hass, 'sensor.nowhere');
say('German', { ...hass, language: 'de' }, 'sensor.attic');
say('one room only', { ...hass, entities: { 'sensor.bath': { area_id: 'Bath' } } }, 'sensor.bath');
for (const no of ['sensor.total', 'sensor.co2', 'climate.x', 'sensor.gone']) say(no, hass, no);
const second = entry.getEntitySuggestion(hass, 'sensor.kitchen_2')[0].config.entities;
console.log('second sensor of a room stands for it:', second.some((e) => e.entity === 'sensor.kitchen_2') && !second.some((e) => e.entity === 'sensor.kitchen'));
console.log('no registries:', JSON.stringify(entry.getEntitySuggestion({ states: hass.states }, 'sensor.bath')));
