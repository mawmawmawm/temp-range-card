// The card in a real, empty Home Assistant: does the activity strip live in its chart, and stay there? See README.md.
//   node check.js <http://localhost:8124> <dir with node_modules/playwright>
// Exit 1 = CARD: a check failed. Exit 2 = SETUP: Home Assistant, the sign-in or the demo data failed, before the card had its turn.
const path = require('path'), crypto = require('crypto');
const [url, deps] = process.argv.slice(2), { chromium } = require(path.resolve(deps, 'node_modules/playwright'));
const client = `${url}/`, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = []; // what the card said in the browser's console
let phase = 'SETUP', failed = 0, token, browser;
const check = (name, ok, more = '') => { if (!ok) failed += 1; console.log(ok ? 'ok   ' : 'FAIL ', name, ok ? '' : more); };
const until = async (what, f, seconds = 30) => {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(250)) { const v = await f().catch(() => null); if (v) return v; }
  throw new Error(`no ${what} after ${seconds} s`);
};
const api = async (route, body, form) => {
  const res = await fetch(url + route, { method: body ? 'POST' : 'GET', body: form ? new URLSearchParams(body) : body && JSON.stringify(body),
    headers: { ...(form ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  if (!res.ok) throw new Error(`${route}: ${res.status} ${await res.text()}`);
  return res.json();
};

(async () => {
  // what a person does on the first start: a user, the location, analytics, done
  await until('Home Assistant', () => api('/api/onboarding'), 240);
  const { auth_code } = await api('/api/onboarding/users', { name: 'Test', username: 'test', password: crypto.randomUUID(), client_id: client, language: 'en' });
  const tokens = await api('/auth/token', { grant_type: 'authorization_code', code: auth_code, client_id: client }, true);
  token = tokens.access_token;
  await api('/api/onboarding/core_config', {});
  await api('/api/onboarding/analytics', {});
  await api('/api/onboarding/integration', { client_id: client, redirect_uri: `${client}?auth_callback=1` });
  const { version } = await until('running Home Assistant', async () => { const c = await api('/api/config'); return c.state === 'RUNNING' && c; }, 120);
  const [year, month] = version.split('.').map(Number), strips = year > 2026 || (year === 2026 && month >= 11);
  console.log(`Home Assistant ${version}${strips ? '' : ': too old for the activity strip, the card has to work without it'}`);

  browser = await chromium.launch({ executablePath: process.env.TRC_CHROME || undefined });
  const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
  page.on('pageerror', (e) => errors.push(e.stack || e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && /temp-range-card/.test(m.text() + m.location().url)) errors.push(m.text()); });
  await page.addInitScript((t) => localStorage.setItem('hassTokens', t), JSON.stringify({ ...tokens, hassUrl: url, clientId: client, expires: Date.now() + tokens.expires_in * 1000 }));
  await page.addInitScript(() => {
    const all = (sel, root = document) => [...root.querySelectorAll(sel), ...[...root.querySelectorAll('*')].flatMap((el) => (el.shadowRoot ? all(sel, el.shadowRoot) : []))];
    window.all = all;
    window.cards = () => all('temp-range-card');
    window.base = () => all('ha-chart-base', cards()[0]._charts[cards()[0]._mode].shadowRoot)[0]; // Home Assistant's chart in the first card
    // the lines as they are on screen, top to bottom: does the row's colour cover a good part of each?
    window.lines = () => {
      const c = cards()[0], strip = c._strips[c._mode], canvas = all('canvas', base().shadowRoot)[0];
      if (!strip?.box || !canvas) return [];
      const k = canvas.width / canvas.getBoundingClientRect().width, { x, y, width, height } = strip.box, g = canvas.getContext('2d');
      return strip.lines.map((i, n) => {
        const [r, gr, b] = c._rows[i].color.slice(1).match(/../g).map((v) => parseInt(v, 16));
        const d = g.getImageData(x * k, (Math.round(y + height) + 6 + n * 11 + 4) * k, width * k, 1).data; let hits = 0;
        for (let p = 0; p < d.length; p += 4) { // resting lines are half transparent: same hue, any strength
          const a = d[p + 3] / 255, near = (v, w) => Math.abs(v - w) < 40; if (a > 0.1 && near(d[p], r) && near(d[p + 1], gr) && near(d[p + 2], b)) hits += 1;
        }
        return { row: c._rows[i].name, share: hits / (d.length / 4) };
      });
    };
    window.rowNames = () => [...cards()[0].shadowRoot.querySelectorAll('.row .name')].map((n) => n.textContent);
  });
  await page.goto(`${url}/trc-test/0`);
  const ask = (msg) => page.evaluate((m) => document.querySelector('home-assistant').hass.callWS(m), msg);
  await until('page of Home Assistant', () => page.evaluate(() => !!document.querySelector('home-assistant')?.hass?.states['sensor.office_temperature']), 60);
  const since = new Date(Date.now() - 864e5).toISOString(), id = 'sensor.living_room_temperature', climate = 'climate.living_room';
  await until('demo history', async () => (await ask({ type: 'history/history_during_period', start_time: since, entity_ids: [climate], minimal_response: true }))[climate]?.length > 3);
  await until('demo statistics', async () => (await ask({ type: 'recorder/statistics_during_period', start_time: since, statistic_ids: [id], period: '5minute', types: ['mean'] }))[id]?.length > 250);
  await page.reload(); // now with everything there

  phase = 'CARD';
  await until('cards', () => page.evaluate(() => cards().length === 3), 60);
  await until('rows with min and max', () => page.evaluate(() => cards().every((c) => !c.shadowRoot.querySelector('.rows.loading') && [...c.shadowRoot.querySelectorAll('.mn, .mx')].every((x) => /\d/.test(x.textContent)))));
  await until('charts', () => page.evaluate(() => cards().every((c) => all('canvas', c._charts.temp.shadowRoot).length)));
  await sleep(1500); // the curves' animation
  check('no error cards', !(await page.evaluate(() => all('hui-error-card').length)));
  check('rows sorted, lowest first', String(await page.evaluate(() => rowNames())) === 'Bedroom,Office,Living room,Kitchen', await page.evaluate(() => rowNames()));

  const lines = () => page.evaluate(() => lines()), names = (ls) => ls.map((l) => l.row).join();
  const whole = (ls) => names(ls) === 'Bedroom,Living room,Kitchen' && ls.every((l) => l.share > 0.7);
  const pick = () => page.evaluate(() => { const c = cards()[0]; return c._pick == null ? null : c._rows[c._pick].name; });
  const row = (name) => page.locator('temp-range-card').first().locator('.name', { hasText: name });
  if (strips) {
    const ls = await until('activity lines', async () => { const x = await lines(); return x.length && x; }).catch(() => []);
    check('activity lines drawn, in the order of the rows', whole(ls), JSON.stringify(ls));
    check('chart as high as asked, plus the lines', await page.evaluate(() => cards()[0]._chartEl.style.height) === '287px', await page.evaluate(() => cards()[0]._chartEl.style.height));

    // new readings: Home Assistant replaces every series, ours included. Each painted frame has to have the lines
    const flicker = await page.evaluate(async () => {
      let frames = 0, without = 0, on = true;
      const look = () => { if (!on) return; frames += 1; if (lines().some((l) => l.share < 0.7)) without += 1; requestAnimationFrame(look); };
      requestAnimationFrame(look);
      for (let i = 0; i < 20; i += 1) { base().data = [...base().data]; await new Promise((r) => setTimeout(r, 150)); }
      on = false;
      return { frames, without };
    });
    check('lines stay while new readings arrive', flicker.frames > 20 && !flicker.without, JSON.stringify(flicker));
    await sleep(800);
    check('lines there after the animation', whole(await lines()), JSON.stringify(await lines()));

    await row('Living room').click();
    check('a tap on a name picks its row', await pick() === 'Living room', await pick());
    const total = () => page.evaluate(() => cards()[0]._totalEl.textContent.trim());
    check('… and shows its total', /^Heating\s*3\.5 h \(2×\)$/.test(await total()), await total());
    await sleep(300);
    if (process.env.OUT) await page.screenshot({ path: path.join(process.env.OUT, `ha-${version}.png`) });
    await row('Living room').click();
    check('a second tap takes it back', await pick() === null, await pick());
    const box = await page.evaluate(() => { const b = cards()[0]._hitEl.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + 10 }; });
    await page.mouse.click(box.x, box.y);
    check('a tap on the first line picks the first row', await pick() === 'Bedroom', await pick());
    await page.mouse.click(box.x, box.y);

    await page.evaluate(() => { const ec = base().chart; ec.dispatchAction({ type: 'dataZoom', start: 50, end: 100 }); });
    await sleep(800);
    check('lines there when zoomed in', whole(await lines()), JSON.stringify(await lines()));
    await page.evaluate(() => base().chart.dispatchAction({ type: 'dataZoom', start: 0, end: 100 }));

    await page.locator('temp-range-card').first().locator('[data-mode="hum"]').click();
    await until('% chart', () => page.evaluate(() => !!cards()[0]._charts.hum && all('canvas', cards()[0]._charts.hum.shadowRoot).length)).catch(() => {});
    await sleep(1500);
    check('lines in the % chart', whole(await lines()), JSON.stringify(await lines()));
    await page.locator('temp-range-card').first().locator('[data-mode="temp"]').click();
    await sleep(500);
  } else {
    check('no strip', !(await page.evaluate(() => Object.keys(cards()[0]._strips).length)));
    await row('Living room').click();
    check('a tap on a name opens the sensor', await until('dialog', () => page.evaluate(() => all('ha-more-info-dialog').some((d) => d.shadowRoot?.childElementCount))).catch(() => false));
    if (process.env.OUT) await page.screenshot({ path: path.join(process.env.OUT, `ha-${version}.png`) });
  }

  // real updates through Home Assistant, the chart gone meanwhile: that once cost the whole card
  if (strips) await page.evaluate(() => base().chart.dispose());
  await api(`/api/states/${climate}`, { state: 'auto', attributes: { hvac_modes: ['off', 'auto'], hvac_action: 'heating' } });
  await api(`/api/states/${id}`, { state: '24.7', attributes: { friendly_name: 'Living room temperature', unit_of_measurement: '°C', device_class: 'temperature', state_class: 'measurement' } });
  const reading = () => page.evaluate(() => [...(cards()[0]?.shadowRoot.querySelectorAll('.row') || [])].find((r) => r.textContent.includes('Living room'))?.textContent || '');
  await until('new reading', async () => (await reading()).includes('24.7°'), 10).catch(() => {});
  check('a new reading arrives, also in max', (await reading()).split('24.7').length === 3, await reading());
  check('rows do not move with it', String(await page.evaluate(() => rowNames())) === 'Bedroom,Office,Living room,Kitchen', await page.evaluate(() => rowNames()));
  check('all cards still there', await page.evaluate(() => cards().length === 3 && !all('hui-error-card').length));
  check('no errors in the browser', !errors.length, `\n${errors.join('\n')}`);
  console.log(failed ? `CARD: ${failed} failed` : 'all ok');
  process.exitCode = failed ? 1 : 0;
})().catch((e) => { console.log([`${phase}: ${e.message}`, ...errors].join('\n')); process.exitCode = phase === 'CARD' ? 1 : 2; }).finally(() => browser?.close());
