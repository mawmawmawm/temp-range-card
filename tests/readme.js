// The README's examples: every option of the tables, the editor and the theme has to appear in an example with a picture.
const fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom');
const root = path.join(__dirname, '..'), md = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
const shown = [...md.matchAll(/(?:<!-- picture: .+? -->\n+)+```yaml\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n');
const tables = md.slice(md.indexOf('## Options'), md.indexOf('## Design decisions'));
const keys = [...tables.matchAll(/^\| ((?:`[a-z_-]+`(?:, )?)+) \|/gm)].flatMap((m) => [...m[1].matchAll(/`([a-z_-]+)`/g)].map((x) => x[1]));
const w = new JSDOM('', { runScripts: 'outside-only' }).window; w.eval(fs.readFileSync(process.argv[2], 'utf8'));
const editor = []; (function walk(schema) { for (const x of schema) { if (x.name) editor.push(x.name, ...Object.entries(x.selector?.object?.fields || {}).filter(([, f]) => !f.selector.constant).map(([k]) => k)); if (x.schema) walk(x.schema); } })(w.customElements.get('temp-range-card').getConfigForm().schema);
const same = ['area_id', 'device_id', 'climate', 'cover', 'valve', 'binary_sensor', 'switch', 'input_boolean', 'light', 'fan', 'battery', 'carbon_dioxide', 'device_class']; // ids that work like floor_id; not options
const options = [...new Set([...keys, ...editor])].filter((k) => !same.includes(k) && !/^pm/.test(k));
console.log('options found:', options.length);
console.log('without a picture:', options.filter((k) => !new RegExp(`(^|[\\s{,-])${k}:`, 'm').test(shown)).join(', ') || 'none');
const all = md + fs.readFileSync(path.join(root, 'STYLES.md'), 'utf8');
const files = [...all.matchAll(/<!-- picture: (\S+)/g)].map((m) => m[1]), dir = fs.readdirSync(path.join(root, 'images'));
console.log('pictures not taken:', files.filter((f) => !dir.includes(f)).join(', ') || 'none', '| on no page:', dir.filter((f) => f.endsWith('.png') && !all.includes(`images/${f}`)).join(', ') || 'none');
// Lines of small pictures (README, gallery of STYLES.md): the widths are in percent, the gaps between them are not. On a 320 px
// phone GitHub leaves 254 px, and a gap takes up to 5.5 px.
const lines = [...all.matchAll(/(?:^<a href="[^"]*#[^"]*"><img [^>]*width="[\d.]+%"[^>]*><\/a>\n)+/gm)].map(([line]) => [...line.matchAll(/images\/(\S+?)\.png" width="([\d.]+)%"/g)]);
const need = (line) => line.reduce((sum, x) => sum + Number(x[2]), 0) + ((line.length - 1) * 5.5 * 100) / 254;
console.log('lines of pictures:', lines.length, '| too wide for a phone:', lines.filter((line) => need(line) > 100).map((line) => `${line[0][1]} … ${need(line).toFixed(1)} %`).join(', ') || 'none');
