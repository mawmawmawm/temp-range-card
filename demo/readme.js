// Takes the pictures of README.md, EXAMPLES.md and STYLES.md from the YAML next to them, so that a picture always shows what its code does.
//   node demo/readme.js <dir with node_modules/{playwright,js-yaml}> [picture name …]
// A picture's code block has a line before it: <!-- picture: strip.png width=380 pick=2 -->
// (options are the demo page's parameters: theme, pick, hide, unit, width, annotate, mean, at, hand, bg; until=word ends the code before the CSS comment with that word). Every other YAML block is only tried.
// A theme's variables are shown on the card of another picture (card=comfort.png) or on the one after them, below a ---
// A .gif moves the hand of &hand along the chart; it needs ffmpeg.
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
// the hand's way: [place on the chart, seconds to get there]; the first place again at the end, so that it loops
const WAY = [[0.225, 0.9], [0.92, 3.2], [0.92, 0.3], [0.08, 3.4], [0.225, 0.8]], STEP = 0.06;
const film = async (page, clip, file, down) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trc-')); let n = 0, from = WAY[0][0];
  for (const [to, seconds] of WAY) {
    const frames = Math.round(seconds / STEP);
    for (let i = 1; i <= frames; i += 1) {
      const at = from + ((to - from) * (1 - Math.cos((Math.PI * i) / frames))) / 2;
      await page.evaluate(([x, y]) => { window.point(x, y); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, [at, down + 0.05 * Math.sin(at * 7)]);
      await page.screenshot({ path: path.join(dir, `${String(n += 1).padStart(4, '0')}.png`), clip, omitBackground: true });
    }
    from = to;
  }
  // Only what changes is stored per frame (transdiff), which ffmpeg does for opaque pictures alone: what is clear becomes pink, and
  // that pink the first frame's transparent colour. Later frames never touch it.
  const pink = [255, 0, 255], solid = "format=rgba,lutrgb=a='if(gte(val,128),255,0)'[c];color=0xff00ff,format=rgba[k];[k][c]scale2ref[k][c];[k][c]overlay=shortest=1:format=rgb,format=rgb24";
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(1 / STEP), '-i', path.join(dir, '%04d.png'), '-filter_complex', `[0]${solid},split[a][b];[a]palettegen=stats_mode=full:reserve_transparent=1[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, '-gifflags', '+transdiff+offsetting', '-loop', '0', file]);
  const gif = fs.readFileSync(file), far = (k) => pink.reduce((sum, v, c) => sum + Math.abs(gif[13 + k * 3 + c] - v), 0);
  const key = [...Array(256).keys()].reduce((a, b) => (far(b) < far(a) ? b : a)), at = gif.indexOf(Buffer.from([0x21, 0xf9, 0x04]));
  if (far(key) > 12) throw new Error('no pink in the palette');
  gif[at + 3] |= 1; gif[at + 6] = key;
  fs.writeFileSync(file, gif);
  fs.rmSync(dir, { recursive: true });
};
const [deps, ...only] = process.argv.slice(2);
const { chromium } = require(path.resolve(deps, 'node_modules/playwright')), yaml = require(path.resolve(deps, 'node_modules/js-yaml'));
const root = path.join(__dirname, '..'), text = ['README.md', 'EXAMPLES.md', 'STYLES.md'].map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
const blocks = [...text.matchAll(/((?:<!-- picture: .+? -->\n+)*)```yaml\n([\s\S]*?)```/g)].map(([, marks, code]) => ({
  pictures: [...marks.matchAll(/<!-- picture: (\S+)(.*?) -->/g)].map(([, name, rest]) => ({ name, options: Object.fromEntries(rest.trim().split(/\s+/).filter(Boolean).map((x) => x.split('='))) })), code,
}));
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.TRC_CHROME || undefined });
  let bad = 0;
  const jobs = blocks.flatMap(({ pictures, code }) => (pictures.length ? pictures : [{ name: null, options: {} }]).map((p) => ({ ...p, code }))).filter((j) => !only.length || only.includes(j.name));
  const work = async () => {
    for (let job; (job = jobs.shift());) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 1600 }, deviceScaleFactor: 2 });
      const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => (m.type() === 'error' || m.text().startsWith('temp-range-card')) && errors.push(m.text()));
      const docs = yaml.loadAll(job.options.until ? job.code.split(new RegExp(`\\n *\\/\\* ${job.options.until}`))[0] : job.code), loaded = docs[0], on = job.options.card && blocks.find((b) => b.pictures.some((p) => p.name === job.options.card));
      const config = docs[1] || (on ? yaml.load(on.code) : loaded), theme = on || docs[1] ? Object.values(loaded)[0] : {}, label = job.name || JSON.stringify(config).slice(0, 70);
      await page.goto(`file://${__dirname}/index.html?${new URLSearchParams({ ...job.options, config: JSON.stringify(config), vars: JSON.stringify(theme) })}`);
      await page.waitForTimeout(job.options.annotate ? 1600 : config.card_mod || config.cards?.some((c) => c.card_mod) ? 2500 : 900);
      const hint = await page.evaluate(() => [...document.querySelectorAll('temp-range-card')].map((c) => c.shadowRoot.querySelector('.warn')?.textContent || (c.shadowRoot.querySelectorAll('.row').length ? '' : 'no rows')).join(''));
      if (errors.length || hint) { bad += 1; console.log('FAIL', label, errors, hint); } else console.log('ok  ', label);
      if (job.name) {
        const box = await page.locator('#stack').boundingBox(), height = await page.evaluate(() => parseFloat(document.body.style.minHeight) || 0);
        if (!job.options.annotate) await page.evaluate(() => { document.body.style.background = 'none'; }); // clear corners on light and dark pages
        const clip = job.options.annotate ? { x: 0, y: 0, width: parseFloat(await page.evaluate(() => document.body.style.width)), height } : job.options.width || job.options.bg ? box : { x: box.x - 12, y: box.y, width: box.width + 12, height: box.height + 12 }; // air towards the code and the text below
        const file = path.join(root, 'images', job.name);
        if (file.endsWith('.gif')) await film(page, clip, file, +job.options.hand);
        else await page.screenshot({ path: file, clip, omitBackground: !job.options.annotate });
      }
      await page.close();
    }
  };
  await Promise.all([1, 2, 3, 4].map(work));
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
