// The options in README.md: every one of the tables, the editor and the theme has to appear in an example with a picture (README.md,
// EXAMPLES.md). And no link between the pages leads nowhere.
const fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom');
const root = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8'), md = read('README.md'), examples = md + read('EXAMPLES.md');
const shown = [...examples.matchAll(/(?:<!-- picture: .+? -->\n+)+```yaml\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n');
const tables = md.slice(md.indexOf('## Options'), md.indexOf('## Troubleshooting'));
const keys = [...tables.matchAll(/^\| ((?:`[a-z_-]+`(?:, )?)+) \|/gm)].flatMap((m) => [...m[1].matchAll(/`([a-z_-]+)`/g)].map((x) => x[1]));
const w = new JSDOM('', { runScripts: 'outside-only' }).window; w.eval(fs.readFileSync(process.argv[2], 'utf8'));
const editor = []; (function walk(schema) { for (const x of schema) { if (x.name && !x.selector?.constant) editor.push(x.name, ...Object.entries(x.selector?.object?.fields || {}).filter(([, f]) => !f.selector.constant).map(([k]) => k)); if (x.schema) walk(x.schema); } })(w.customElements.get('temp-range-card').getConfigForm().schema);
const same = ['area_id', 'device_id', 'climate', 'cover', 'valve', 'binary_sensor', 'switch', 'input_boolean', 'light', 'fan', 'battery', 'carbon_dioxide', 'device_class']; // ids that work like floor_id; not options
const options = [...new Set([...keys, ...editor])].filter((k) => !same.includes(k) && !/^pm/.test(k));
console.log('options found:', options.length);
console.log('without a picture:', options.filter((k) => !new RegExp(`(^|[\\s{,-])${k}:`, 'm').test(shown)).join(', ') || 'none');
const all = examples + read('STYLES.md');
const files = [...all.matchAll(/<!-- picture: (\S+)/g)].map((m) => m[1]), dir = fs.readdirSync(path.join(root, 'images'));
console.log('pictures not taken:', files.filter((f) => !dir.includes(f)).join(', ') || 'none', '| on no page:', dir.filter((f) => /\.(png|gif)$/.test(f) && !all.includes(`images/${f}`)).join(', ') || 'none');
// The parts of the card and the tapped card stand side by side: at the widths in the README both have to be equally high
const size = (f) => { const b = fs.readFileSync(path.join(root, 'images', f)); return f.endsWith('.gif') ? [b.readUInt16LE(6), b.readUInt16LE(8)] : [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const side = [...md.matchAll(/images\/((?:labelled|tapped)-light\.\w+)" width="(\d+)"/g)].map(([, f, width]) => { const [x, y] = size(f); return (width * y) / x; });
console.log('panel:', side.length, 'pictures | equally high:', Math.abs(side[0] - side[1]) < 1, '| dark like light:', ['labelled', 'tapped'].every((n) => { const [a, b] = dir.filter((f) => f.startsWith(`${n}-`)); return String(size(a)) === String(size(b)); }));
// Lines of small pictures (README, galleries of STYLES.md): the widths are in percent, the gaps between them are not. On a 320 px
// phone GitHub leaves 254 px, and a gap takes up to 5.5 px.
const lines = [...all.matchAll(/(?:^<a href="[^"]*#[^"]*"><img [^>]*width="[\d.]+%"[^>]*><\/a>\n)+/gm)].map(([line]) => [...line.matchAll(/images\/(\S+?)\.png" width="([\d.]+)%"/g)]);
const need = (line) => line.reduce((sum, x) => sum + Number(x[2]), 0) + ((line.length - 1) * 5.5 * 100) / 254;
console.log('lines of pictures:', lines.length, '| too wide for a phone:', lines.filter((line) => need(line) > 100).map((line) => `${line[0][1]} … ${need(line).toFixed(1)} %`).join(', ') || 'none');
// GitHub's anchors: lower case, punctuation gone, spaces to dashes, a second one of the same name gets -1
const pages = fs.readdirSync(root).filter((f) => f.endsWith('.md') && f !== 'CLAUDE.md'), anchors = {};
for (const f of pages) { const seen = {}; anchors[f] = new Set([...read(f).replace(/^```[\s\S]*?^```/gm, '').matchAll(/^#+ (.+)$/gm)].map(([, h]) => { const a = h.replace(/\[(.*?)\]\(.*?\)/g, '$1').trim().toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-'), n = seen[a] = (seen[a] ?? -1) + 1; return n ? `${a}-${n}` : a; })); }
let links = 0; const dead = [];
for (const f of pages) for (const [, to] of read(f).replace(/^```[\s\S]*?^```/gm, '').matchAll(/(?:\]\(|href="|src=")([^)\s"]+)/g)) {
  if (/^[a-z]+:/.test(to)) continue;
  links += 1; const [file, id] = to.split('#'), page = file || f;
  if (!fs.existsSync(path.join(root, page)) || (id && !anchors[page]?.has(id))) dead.push(`${f} → ${to}`);
}
console.log('links between the pages:', links > 100 ? 'found' : links, '| leading nowhere:', dead.join(', ') || 'none');
