// Takes the README's pictures from the YAML next to them, so that a picture always shows what its code does.
//   node demo/readme.js <dir with node_modules/{playwright,js-yaml}> [picture name …]
// A picture's code block has a line before it: <!-- picture: strip.png width=380 pick=2 -->
// (options are the demo page's parameters: theme, pick, unit, width, annotate). Every other YAML block is only tried.
const fs = require('fs'), path = require('path');
const [deps, ...only] = process.argv.slice(2);
const { chromium } = require(path.resolve(deps, 'node_modules/playwright')), yaml = require(path.resolve(deps, 'node_modules/js-yaml'));
const root = path.join(__dirname, '..'), text = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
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
      const config = yaml.load(job.code), label = job.name || JSON.stringify(config).slice(0, 70);
      await page.goto(`file://${__dirname}/index.html?${new URLSearchParams({ ...job.options, config: JSON.stringify(config) })}`);
      await page.waitForTimeout(job.options.annotate ? 1600 : 900);
      const hint = await page.evaluate(() => [...document.querySelectorAll('temp-range-card')].map((c) => c.shadowRoot.querySelector('.warn')?.textContent || (c.shadowRoot.querySelectorAll('.row').length ? '' : 'no rows')).join(''));
      if (errors.length || hint) { bad += 1; console.log('FAIL', label, errors, hint); } else console.log('ok  ', label);
      if (job.name) {
        const box = await page.locator('#stack').boundingBox(), height = await page.evaluate(() => parseFloat(document.body.style.minHeight) || 0);
        if (!job.options.annotate) await page.evaluate(() => { document.body.style.background = 'none'; }); // clear corners on light and dark pages
        const clip = job.options.annotate ? { x: 0, y: 0, width: 580, height } : job.options.width ? box : { x: box.x - 12, y: box.y, width: box.width + 12, height: box.height + 12 }; // air towards the code and the text below
        await page.screenshot({ path: path.join(root, 'images', job.name), clip, omitBackground: !job.options.annotate });
      }
      await page.close();
    }
  };
  await Promise.all([1, 2, 3, 4].map(work));
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
