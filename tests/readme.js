// The README's examples: every option of the tables, the editor and the theme has to appear in an example with a picture.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), md = fs.readFileSync(path.join(root, 'README.md'), 'utf8'), js = fs.readFileSync(path.join(root, 'temp-range-card.js'), 'utf8');
const shown = [...md.matchAll(/(?:<!-- picture: .+? -->\n+)+```yaml\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n');
const tables = md.slice(md.indexOf('## Options'), md.indexOf('## Design decisions'));
const keys = [...tables.matchAll(/^\| ((?:`[a-z_-]+`(?:, )?)+) \|/gm)].flatMap((m) => [...m[1].matchAll(/`([a-z_-]+)`/g)].map((x) => x[1]));
const schema = js.slice(js.indexOf('const FORM_SCHEMA'), js.indexOf('const FORM_LABELS')), editor = [...schema.matchAll(/name: '([a-z_]+)'/g)].map((m) => m[1]);
const same = ['area_id', 'device_id', 'climate', 'cover', 'valve', 'binary_sensor', 'switch', 'input_boolean', 'light', 'fan', 'battery', 'carbon_dioxide', 'device_class']; // ids that work like floor_id; not options
const options = [...new Set([...keys, ...editor])].filter((k) => !same.includes(k) && !/^pm/.test(k));
console.log('options found:', options.length);
console.log('without a picture:', options.filter((k) => !new RegExp(`(^|[\\s{,-])${k}:`, 'm').test(shown)).join(', ') || 'none');
const files = [...md.matchAll(/<!-- picture: (\S+)/g)].map((m) => m[1]), dir = fs.readdirSync(path.join(root, 'images'));
console.log('pictures not taken:', files.filter((f) => !dir.includes(f)).join(', ') || 'none', '| not in the README:', dir.filter((f) => f.endsWith('.png') && !md.includes(`images/${f}`)).join(', ') || 'none');
