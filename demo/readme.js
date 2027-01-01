// Takes the pictures of README.md, EXAMPLES.md and STYLES.md from the YAML next to them, so that a picture always shows what its code does.
//   node demo/readme.js <dir with node_modules/{playwright,js-yaml}> [picture name …]
// A picture's code block has a line before it: <!-- picture: strip.png width=380 pick=2 -->
// (options are the demo page's parameters: theme, pick, hide, unit, width, annotate, tall, mean, at, hand, bg; until=word ends the code before the CSS comment with that word, without=word leaves out the sensors with that word in their id, activity_shading=value replaces the code's). Every other YAML block is only tried.
// A theme's variables are shown on the card of another picture (card=comfort.png) or on the one after them, below a ---
// A .gif moves the hand of &hand along the chart, or with annotate=tap from row to row (TOUR); it needs ffmpeg.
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
// The hand goes from row to row and holds or taps, with the browser's own mouse: [row, what to do there, line of the text that says it, seconds to look at it; multiples of FRAME].
// 'slide': along the chart, from the first of SLIDE's [place, seconds to get there] to the last
const TOUR = [[7, 'hold', 0, 2.2], [null, 'slide', 1, 0.4], [2, 'tap', 2, 3], [6, 'tap', 2, 3], [6, 'tap', 3, 0.6], [7, 'tap', 3, 0.4]], SLIDE = [[0.2], [0.93, 3.2], [0.45, 2]], FRAME = 0.04; // ffmpeg reads a list of pictures at 25 a second
const tour = async (page, clip, file) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trc-')), list = []; let n = 0;
  const { spots, plot } = await page.evaluate(() => ({ spots: window.tour.spots, plot: window.tour.plot }));
  let [x, y] = spots[TOUR[0][0]];
  const shot = async (seconds, how) => {
    await page.evaluate(([a, b, c]) => { window.tour.show(a, b, c); return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); }, [x, y, how]);
    const name = path.join(dir, `${String(n += 1).padStart(4, '0')}.png`);
    await page.screenshot({ path: name, clip }); list.push(`file '${name}'\nduration ${seconds}`);
  };
  await shot(1.6, { line: 0 });
  for (const [row, what, line, look] of TOUR) {
    const from = [x, y], to = spots[row] || [plot.x + plot.width * SLIDE[0][0], plot.y + plot.height * 0.6], frames = Math.round(Math.abs(to[1] - y) / 10);
    for (let i = 1; i <= frames; i += 1) {
      const part = (1 - Math.cos((Math.PI * i) / frames)) / 2;
      [x, y] = [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part]; await shot(FRAME, { line });
    }
    if (what === 'slide') {
      await page.mouse.move(x, y); await shot(0.32, { line, down: true });
      for (let i = 1; i < SLIDE.length; i += 1) {
        const start = x, end = plot.x + plot.width * SLIDE[i][0], steps = Math.round(SLIDE[i][1] / (2 * FRAME));
        for (let k = 1; k <= steps; k += 1) { x = start + ((end - start) * (1 - Math.cos((Math.PI * k) / steps))) / 2; await page.mouse.move(x, y); await shot(2 * FRAME, { line, down: true }); }
      }
      await page.mouse.move(1, 1); await page.waitForTimeout(100); await shot(look, { line }); // lifted: now again
      continue;
    }
    if (what === 'hold') for (let i = 1; i <= 12; i += 1) await shot(FRAME, { line, down: true, held: i / 12 });
    else await shot(0.16, { line, down: true });
    await page.mouse.move(x - 20, y); await page.mouse.down(); await page.waitForTimeout(what === 'hold' ? 700 : 30); await page.mouse.up(); await page.waitForTimeout(300);
    await shot(0.2, { line, down: true });
    await shot(look, { line });
  }
  fs.writeFileSync(path.join(dir, 'list.txt'), `${list.join('\n')}\nfile '${path.join(dir, `${String(n).padStart(4, '0')}.png`)}'\n`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-filter_complex', '[0]split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', '-fps_mode', 'vfr', '-loop', '0', file]);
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
      const config = docs[1] || (on ? yaml.load(on.code) : loaded); if (job.options.without) config.entities = config.entities.filter((e) => !e.entity.includes(job.options.without));
      if (job.options.activity_shading) config.activity_shading = job.options.activity_shading;
      const theme = on || docs[1] ? Object.values(loaded)[0] : {}, label = job.name || JSON.stringify(config).slice(0, 70);
      await page.goto(`file://${__dirname}/index.html?${new URLSearchParams({ ...job.options, config: JSON.stringify(config), vars: JSON.stringify(theme) })}`);
      await page.waitForTimeout(job.options.annotate ? 1600 : config.card_mod || config.cards?.some((c) => c.card_mod) ? 2500 : 900);
      const hint = await page.evaluate(() => [...document.querySelectorAll('temp-range-card')].map((c) => c.shadowRoot.querySelector('.warn')?.textContent || (c.shadowRoot.querySelectorAll('.row').length ? '' : 'no rows')).join(''));
      if (errors.length || hint) { bad += 1; console.log('FAIL', label, errors, hint); } else console.log('ok  ', label);
      if (job.name) {
        const box = await page.locator('#stack').boundingBox(), height = await page.evaluate(() => parseFloat(document.body.style.minHeight) || 0);
        if (!job.options.annotate) await page.evaluate(() => { document.body.style.background = 'none'; }); // clear corners on light and dark pages
        const clip = job.options.annotate ? { x: 0, y: 0, width: parseFloat(await page.evaluate(() => document.body.style.width)), height } : job.options.width || job.options.bg ? box : { x: box.x - 12, y: box.y, width: box.width + 12, height: box.height + 12 }; // air towards the code and the text below
        const file = path.join(root, 'images', job.name);
        if (file.endsWith('.gif') && job.options.annotate) await tour(page, clip, file);
        else if (file.endsWith('.gif')) await film(page, clip, file, +job.options.hand);
        else await page.screenshot({ path: file, clip, omitBackground: !job.options.annotate });
      }
      await page.close();
    }
  };
  await Promise.all([1, 2, 3, 4].map(work));
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
