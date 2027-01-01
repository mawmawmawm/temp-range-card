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
  // no service worker: when it takes over on a first visit, Home Assistant reloads the page, in the middle of the checks
  const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 1300, height: 900 } });
  page.on('pageerror', (e) => { if (!/reading 'addEventListener'\)\n.*\/frontend_latest\/app\./.test(e.stack)) errors.push(e.stack || e.message); }); // Home Assistant itself misses its service worker
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && /temp-range-card/.test(m.text() + m.location().url)) errors.push(m.text()); });
  const signedIn = [(t) => localStorage.setItem('hassTokens', t), JSON.stringify({ ...tokens, hassUrl: url, clientId: client, expires: Date.now() + tokens.expires_in * 1000 })];
  await page.addInitScript(...signedIn);
  const helpers = () => {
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
        const [r, gr, b] = getComputedStyle(c.shadowRoot.querySelector(`[data-entity="${c._rows[i].entity}"] .sw`)).backgroundColor.match(/\d+/g).map(Number); // as in the row, also for a colour's name
        const d = g.getImageData(x * k, (Math.round(y + height) + 6 + n * 11 + 4) * k, width * k, 1).data; let hits = 0;
        for (let p = 0; p < d.length; p += 4) { // resting lines are half transparent: same hue, any strength
          const a = d[p + 3] / 255, near = (v, w) => Math.abs(v - w) < 40; if (a > 0.1 && near(d[p], r) && near(d[p + 1], gr) && near(d[p + 2], b)) hits += 1;
        }
        return { row: c._rows[i].name, share: hits / (d.length / 4) };
      });
    };
    window.rowNames = () => [...cards()[0].shadowRoot.querySelectorAll('.row .name')].map((n) => n.textContent);
    // the rows as they are, the time above the chart, the tooltip box of Home Assistant, and where on the screen the plot is
    window.look = () => {
      const c = cards()[0], ec = base().chart, dom = ec.getDom().getBoundingClientRect(), plot = ec.getModel().getComponent('grid').coordinateSystem.getRect(), card = c.getBoundingClientRect();
      const box = [...base().shadowRoot.querySelectorAll('.chart div'), ...document.body.children].some((d) => /z-index: ?9999/.test(d.getAttribute('style') || '') && getComputedStyle(d).visibility !== 'hidden' && getComputedStyle(d).display !== 'none' && d.textContent.trim());
      return { rows: String([...c.shadowRoot.querySelectorAll('.row .now')].map((n) => n.textContent.trim())), time: c.shadowRoot.querySelector('.past .moment')?.textContent ?? null, box, left: dom.x + plot.x, width: plot.width, y: dom.y + plot.y + plot.height / 2, card: { top: card.top, bottom: card.bottom } };
    };
    // the first card's readings next to the points of its curves at the same moment
    window.offCurve = () => cards()[0]._rows.map((r) => {
      const data = base().chart.getOption().series.find((x) => String(x.id).startsWith(r.entity) && x.data?.length > 5).data.map((d) => d.value || d), t = cards()[0]._moment;
      return Math.abs(data.reduce((a, b) => (Math.abs(new Date(b[0]) - t) < Math.abs(new Date(a[0]) - t) ? b : a))[1] - cards()[0]._range(r.entity).now);
    });
  };
  await page.addInitScript(helpers);
  await page.goto(`${url}/trc-test/0`);
  const ask = (msg) => page.evaluate((m) => document.querySelector('home-assistant').hass.callWS(m), msg);
  await until('page of Home Assistant', () => page.evaluate(() => !!document.querySelector('home-assistant')?.hass?.states['sensor.office_temperature']), 60);
  const since = new Date(Date.now() - 864e5).toISOString(), id = 'sensor.living_room_temperature', climate = 'climate.living_room';
  await until('demo history', async () => (await ask({ type: 'history/history_during_period', start_time: since, entity_ids: [climate], minimal_response: true }))[climate]?.length > 3);
  await until('demo statistics', async () => (await ask({ type: 'recorder/statistics_during_period', start_time: since, statistic_ids: [id], period: '5minute', types: ['mean'] }))[id]?.length > 250);
  await page.reload(); // now with everything there

  phase = 'CARD';
  await until('cards', () => page.evaluate(() => cards().length === 5), 60);
  await until('rows with min and max', () => page.evaluate(() => cards().every((c) => !c.shadowRoot.querySelector('.rows.loading') && [...c.shadowRoot.querySelectorAll('.row:not([data-entity$=new_temperature]) :is(.mn, .mx)')].every((x) => /\d/.test(x.textContent)))));
  await until('charts', () => page.evaluate(() => cards().every((c) => all('canvas', c._charts.temp.shadowRoot).length)));
  await sleep(1500); // the curves' animation
  check('no error cards', !(await page.evaluate(() => all('hui-error-card').length)));
  check('rows sorted, lowest first', String(await page.evaluate(() => rowNames())) === 'Bedroom,Office,Living room,Kitchen', await page.evaluate(() => rowNames()));

  // behind the curves without a tap: red while it heats, grey while the window is open, nothing in between. Share of coloured pixels near the plot's top
  const shaded = () => page.evaluate(() => {
    const c = cards()[4], strip = c._strips.temp, chart = all('ha-chart-base', c._charts.temp.shadowRoot)[0], canvas = all('canvas', chart.shadowRoot)[0];
    if (!strip?.box) return null;
    const k = canvas.width / canvas.getBoundingClientRect().width, { x, y, width } = strip.box, g = canvas.getContext('2d');
    return Object.fromEntries(Object.entries({ heating: 4.25, between: 2.75, open: 1.5 }).map(([what, h]) => {
      const at = strip.ec.convertToPixel({ xAxisIndex: 0 }, Date.now() - h * 36e5), d = g.getImageData((at - 3) * k, (y + 4) * k, 6 * k, 12 * k).data; let red = 0, any = 0, low = 255, high = 0;
      for (let p = 0; p < d.length; p += 4) { low = Math.min(low, d[p + 3]); high = Math.max(high, d[p + 3]); if (d[p + 3] > 30) any += 1; if (d[p + 3] > 30 && d[p] > d[p + 1] + 60) red += 1; }
      return [what, { red: red / (d.length / 4), any: any / (d.length / 4), low, high, width }];
    }));
  });
  const lined = ({ low, high }) => low > 15 && high - low > 40;
  const shades = (v) => !!v && v.heating.red > 0.9 && v.between.any < 0.3 && v.open.red < 0.1 && v.open.any > 0.9 && !lined(v.heating) && !lined(v.open);
  const behind = async (name, right = shades) => { await until(name, async () => right(await shaded()), 10).catch(() => {}); check(name, right(await shaded()), JSON.stringify(await shaded())); };
  if (strips) {
    await behind('heating and an open window behind the curves');
    // striped: a tint everywhere and much darker lines on it, nothing beside it; and solid again. Not by the share of coloured pixels: it depends on where the soft edges fall
    const style = (v) => page.evaluate((activity_shading) => { const c = cards()[4]; c.setConfig({ ...c._config, activity_shading }); }, v);
    for (const stripes of ['striped_wide', 'striped_fine', 'striped']) {
      await style(stripes);
      await behind(`the same, ${stripes}`, (v) => !!v && lined(v.heating) && v.heating.red > 0.2 && v.between.any < 0.3 && v.open.red < 0.1 && lined(v.open));
    }
    if (process.env.TRC_SHOT) await page.locator('temp-range-card').nth(4).screenshot({ path: process.env.TRC_SHOT });
    await style('solid');
    await behind('and solid again');
  }
  const lines = () => page.evaluate(() => lines()), names = (ls) => ls.map((l) => l.row).join();
  const whole = (ls) => names(ls) === 'Bedroom,Living room,Kitchen' && ls.every((l) => l.share > 0.7);
  const pick = () => page.evaluate(() => { const c = cards()[0]; return c._pick == null ? null : c._rows[c._pick].name; });
  const row = (name) => page.locator('temp-range-card').first().locator('.name', { hasText: name });
  // the average: Home Assistant's own, against the demo data's (reading - swing / 2), and the mark where the scale has that number
  const means = (n) => page.evaluate((i) => Object.fromEntries([...cards()[i].shadowRoot.querySelectorAll('.row')].map((r) => {
    const m = r.querySelector('.mean'); if (!m) return [r.dataset.entity.split('.')[1], null];
    const wet = !!m.closest('.hbar'), scale = [...cards()[i].shadowRoot.querySelectorAll(wet ? '.haxis span' : '.axis:not(.haxis) span')].map((s) => [parseFloat(s.style.left), parseFloat(s.textContent)]), [a, b] = [scale[0], scale.at(-1)];
    return [r.dataset.entity.split('.')[1], { wet, value: parseFloat(m.textContent.replace('Ø', '')), scale: a[1] + ((parseFloat(m.style.left) - a[0]) * (b[1] - a[1])) / (b[0] - a[0]) }];
  })), n);
  const mean = (got, want, wet = false, off = 0.1) => (want === null ? got === null : !!got && got.wet === wet && Math.abs(got.value - want) <= off && Math.abs(got.scale - want) <= off);
  const right = (got, want, ...more) => Object.keys(got).length === Object.keys(want).length && Object.entries(want).every(([k, v]) => mean(got[k], v, ...more));
  const averages = async (name, i, ...want) => { // they come with an answer of Home Assistant
    await until(name, async () => right(await means(i), ...want), 10).catch(() => {});
    check(name, right(await means(i), ...want), JSON.stringify(await means(i)));
  };
  const rooms = { living_room_temperature: 20.8, kitchen_temperature: 21.7, bedroom_temperature: 18.5, office_temperature: 20 };
  await averages('averages', 0, rooms);
  await averages('averages turned around, none for a sensor without statistics', 3, { cellar_temperature: 11, new_temperature: null });
  check('no averages unless asked for', !(await page.evaluate(() => [1, 2].some((i) => cards()[i].shadowRoot.querySelector('.mean')))));
  await page.locator('temp-range-card').first().locator('[data-mode="hum"]').click();
  check('average of the humidity with the % chart', right(await means(0), { living_room_temperature: 42, kitchen_temperature: null, bedroom_temperature: null, office_temperature: null }, true, 0.5), JSON.stringify(await means(0)));
  await page.locator('temp-range-card').first().locator('[data-mode="temp"]').click();
  await sleep(1000); // the chart is back in its place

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
    await page.keyboard.press('Escape'); // the dialog covers the chart
    await until('closed dialog', () => page.evaluate(() => !all('ha-more-info-dialog').some((d) => d.shadowRoot?.childElementCount))).catch(() => {});
  }

  // a row held, or right-clicked, is hidden: its curve goes, chart and bars scale to the others; a tap brings it back
  const state = (p = page) => p.evaluate(() => {
    const c = cards()[0], rows = [...c.shadowRoot.querySelectorAll('.row')], y = base().chart?.getModel?.().getComponent('yAxis').axis.scale.getExtent();
    return { off: rows.filter((r) => getComputedStyle(r.firstChild).opacity === '0.15').map((r) => r.querySelector('.name').textContent).join(), y: String(y), scale: [...c.shadowRoot.querySelectorAll('.axis:not(.haxis) span')].map((s) => s.textContent).join(' '), mark: rows.map((r) => r.querySelector('.bar .dot').className).join() };
  });
  const dialogs = () => page.evaluate(() => all('ha-more-info-dialog').filter((d) => d.shadowRoot?.childElementCount).length), all4 = await state();
  const at = await row('Bedroom').boundingBox(); // the lowest
  await page.mouse.move(at.x + 20, at.y + 5); await page.mouse.down(); await sleep(700); await page.mouse.up(); await sleep(900);
  const less = await state();
  check('a row held: faded, chart and bars scale to the others', less.off === 'Bedroom' && less.y !== all4.y && less.scale !== all4.scale && /^dot out,/.test(less.mark), JSON.stringify([all4, less]));
  check('… nothing opened or picked', !(await dialogs()) && await page.evaluate(() => cards()[0]._pick === null));
  if (strips) { await page.evaluate(() => { base().data = [...base().data]; }); await sleep(900); const kept = await state(); check('… also after new readings', kept.y === less.y, JSON.stringify(kept)); }
  await row('Bedroom').click(); await sleep(900);
  check('a tap brings it back', JSON.stringify(await state()) === JSON.stringify(all4) && !(await dialogs()), JSON.stringify(await state()));
  await row('Bedroom').click({ button: 'right' }); await sleep(500);
  const clicked = await state();
  await row('Bedroom').click({ button: 'right' }); await sleep(900);
  check('a right click hides, too, and again: back', clicked.off === 'Bedroom' && JSON.stringify(await state()) === JSON.stringify(all4), JSON.stringify(clicked));

  await page.mouse.move(at.x + 20, at.y + 5); await page.mouse.down(); await sleep(100); await page.mouse.move(at.x + 20, 5); await page.mouse.up(); await sleep(900);
  check('a press let go outside the rows hides nothing', JSON.stringify(await state()) === JSON.stringify(all4), JSON.stringify(await state()));
  await page.mouse.move(at.x + 20, at.y + 5); await page.mouse.down(); await sleep(100); await page.evaluate(() => { const c = cards()[0]; c._html = null; c._render(); }); await sleep(600); await page.mouse.up(); await sleep(900);
  check('rows drawn anew during a press: it still hides', (await state()).off === 'Bedroom', JSON.stringify(await state()));
  await row('Bedroom').click(); await sleep(900);

  { // two rows with one humidity sensor: its curve goes with the last of them
    const hum = (f) => page.evaluate(f), shown = () => hum(() => all('ha-chart-base', cards()[1]._charts.hum.shadowRoot)[0].chart.getOption().series.filter((s) => String(s.id).startsWith('sensor.living_room_humidity') && s.data?.length).length);
    await hum(() => { const c = cards()[1]; window.plain = c._config; const humidity_entity = 'sensor.living_room_humidity'; c.setConfig({ type: plain.type, title: 'Plain', chart_mode: 'humidity', entities: [...['living_room', 'office'].map((r) => ({ entity: `sensor.${r}_temperature`, humidity_entity })), 'sensor.kitchen_temperature'] }); });
    await until('shared humidity curve', shown).catch(() => {});
    const seen = [await shown()];
    for (const i of [0, 0, 1, 0, 0, 1]) { await page.evaluate((n) => cards()[1]._hideRow(cards()[1]._rows[n].entity), i); await sleep(400); seen.push(await shown()); }
    check('a humidity sensor for two rows: its curve stays with either', seen.map((n) => (n ? 1 : 0)).join('') === '1111011', seen.join());
    if (strips) for (const [what, mode, ...entities] of [
      ['a humidity sensor for two rows', 'humidity', { entity: 'sensor.living_room_temperature', humidity_entity: 'sensor.living_room_humidity', activity_entity: 'climate.living_room' }, { entity: 'sensor.kitchen_temperature', humidity_entity: 'sensor.living_room_humidity', activity_entity: 'climate.kitchen' }],
      ['a sensor on two rows', 'temperature', { entity: 'sensor.living_room_temperature', activity_entity: 'climate.living_room' }, { entity: 'sensor.living_room_temperature', activity_entity: 'binary_sensor.bedroom_window' }],
    ]) {
      await page.evaluate(([chart_mode, rows]) => { cards()[1].setConfig({ type: plain.type, title: 'Plain', chart_mode, entities: rows }); }, [mode, entities]);
      await until('its lines', () => page.evaluate(() => { const c = cards()[1]; return c._strips[c._mode]?.box && c._activityTo && c._hasHistory(c._rows[1]); })).catch(() => {});
      const totals = [], total = () => page.evaluate(() => cards()[1]._totalEl.textContent.trim()), name = (n) => page.locator('temp-range-card').nth(1).locator('.name').nth(n);
      for (const n of [0, 1]) { await name(n).click(); await sleep(400); totals.push(await total()); }
      await page.evaluate(() => { const c = cards()[1], b = all('ha-chart-base', c._charts[c._mode].shadowRoot)[0]; window.before = b.chart; b.chart.dispose(); b._setupChart(); });
      const anew = await until('new chart', () => page.evaluate(() => { const c = cards()[1], s = c._strips[c._mode]; return s?.box && s.ec !== before && s.ec.getOption().series.some((x) => x.id === 'trc-strip'); }), 10).catch(() => false);
      totals.push(await total());
      check(`${what}: each picked with its total, also on a new chart`, anew && /\d/.test(totals[0]) && /\d/.test(totals[1]) && totals[0] !== totals[1] && totals[2] === totals[1] && !(await dialogs()), JSON.stringify([anew, totals]));
    }
  }

  if (strips) { // hidden, another row picked and let go, back: its curve must not stay faded
    const curve = () => page.evaluate(() => base().chart.getOption().series.find((x) => String(x.id).startsWith('sensor.bedroom_temperature-'))?.lineStyle?.opacity ?? 1);
    await row('Bedroom').click({ button: 'right' }); await sleep(500);
    for (let i = 0; i < 2; i += 1) { await row('Kitchen').click(); await sleep(400); }
    await row('Bedroom').click(); await sleep(900);
    check('… after another row was picked meanwhile: its curve is back in full', await curve() === 1 && JSON.stringify(await state()) === JSON.stringify(all4), String(await curve()));
  }

  // the rows follow the pointer on the chart
  const look = (p = page) => p.evaluate(() => look());
  await page.mouse.move(5, 5); await sleep(400);
  const rest = await look();
  await page.evaluate(() => { const c = cards()[0], ask = c._ask; window.asked = 0; c._ask = function (key, ...x) { if (key.startsWith('past')) window.asked += 1; return ask.call(this, key, ...x); }; });
  for (let i = 0; i <= 30; i += 1) await page.mouse.move(rest.left + rest.width * (0.2 + i / 100), rest.y);
  await sleep(800);
  const over = await look();
  if (strips) {
    check('mouse on the chart: the rows show that moment', !!over.time && over.rows !== rest.rows, JSON.stringify(over));
    check('… the same numbers as the curves', (await page.evaluate(() => offCurve())).every((d) => d < 0.06), JSON.stringify(await page.evaluate(() => offCurve())));
    check('… in place of the tooltip box', !over.box);
    check('… asked for once', await page.evaluate(() => window.asked) === 1, await page.evaluate(() => window.asked));
  } else check('mouse on the chart: Home Assistant’s tooltip, rows as they were', over.box && !over.time && over.rows === rest.rows, JSON.stringify(over));
  await page.mouse.move(5, 5); await sleep(500);
  const gone = await look();
  check('mouse gone: now again', !gone.time && gone.rows === rest.rows, JSON.stringify(gone));

  // no service worker: a new one makes older versions reload the page in the middle of a check
  const phone = await browser.newContext({ viewport: { width: 412, height: 800 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), small = await phone.newPage();
  small.on('pageerror', (e) => { if (/temp-range-card/.test(e.stack)) errors.push(e.stack); }); // Home Assistant itself misses its service worker
  await small.addInitScript(...signedIn); await small.addInitScript(helpers);
  await small.goto(`${url}/trc-test/0`);
  await until('chart on the phone', () => small.evaluate(() => !!cards()[0]?._charts.temp && !!base()?.chart && !cards()[0].shadowRoot.querySelector('.rows.loading')), 60);
  await sleep(2000);
  const cdp = await phone.newCDPSession(small), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const slide = async ([x0, y0], [x1, y1]) => { for (let i = 1; i <= 12; i += 1) { await touch('touchMove', x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * i / 12); await sleep(16); } await sleep(300); };
  const p = await look(small), a = [p.left + p.width * 0.3, p.y], b = [p.left + p.width * 0.6, p.y], below = [b[0], Math.min(790, p.card.bottom + 30)];
  await touch('touchStart', ...a); await slide(a, b);
  const on = await look(small);
  await slide(b, below);
  const off = await look(small);
  if (strips) {
    check('finger on the chart: the rows follow', !!on.time && on.rows !== p.rows && !on.box, JSON.stringify(on));
    check('… also when it leaves the card, and the page stays', off.time === on.time && off.card.top === p.card.top, JSON.stringify([on, off]));
  } else check('finger on the chart: rows as they were', !on.time && on.rows === p.rows, JSON.stringify(on));
  await touch('touchEnd'); await sleep(500);
  const lifted = await look(small);
  check('… lifted: now again', !lifted.time && lifted.rows === p.rows, JSON.stringify(lifted));
  if (strips) { // zoomed in, a finger still moves the line and not the chart
    const zoom = (start, end) => small.evaluate(([s, e]) => base().chart.dispatchAction({ type: 'dataZoom', start: s, end: e }), [start, end]);
    const range = () => small.evaluate(() => { const [z] = base().chart.getOption().dataZoom; return [Math.round(z.start), Math.round(z.end)]; });
    await zoom(50, 100); await sleep(800);
    await touch('touchStart', ...a); await slide(a, b); const first = await look(small); await slide(b, [p.left + p.width * 0.9, p.y]); const second = await look(small), still = await range();
    check('finger on a zoomed chart: the rows follow, the zoom stays', !!first.time && !!second.time && first.time !== second.time && first.time !== on.time && String(still) === '50,100', JSON.stringify([on.time, first.time, second.time, still]));
    await touch('touchEnd'); await sleep(500); const after = await look(small);
    check('… lifted: now again', !after.time && after.rows === p.rows, JSON.stringify(after));
    await zoom(0, 100); await sleep(800);
    const two = (type, apart) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [-1, 1].map((side, id) => ({ x: p.left + p.width / 2 + side * apart, y: p.y, id })) });
    await two('touchStart', 30); for (let i = 30; i <= 110; i += 8) { await two('touchMove', i); await sleep(16); }
    const pinched = await range(), during = await look(small); await two('touchEnd'); await sleep(700); const free = await look(small);
    check('zoomed with two fingers, lifted: now again', String(pinched) !== '0,100' && !!during.time && !free.time && free.rows === p.rows, JSON.stringify([pinched, during.time, free.time]));
    await zoom(0, 100); await sleep(800);
  }
  const name = await small.locator('temp-range-card').first().locator('.name').first().boundingBox(), spot = [name.x + 20, name.y + 5];
  await touch('touchStart', ...spot); await sleep(800); await touch('touchEnd'); await sleep(500);
  check('a finger held on a row hides it', (await state(small)).off === 'Bedroom', JSON.stringify(await state(small)));
  await small.touchscreen.tap(...spot); await sleep(500);
  check('… a tap brings it back', (await state(small)).off === '', JSON.stringify(await state(small)));
  await touch('touchStart', ...a); await slide(a, [a[0] + 4, a[1] - 150]); await touch('touchEnd'); await sleep(500);
  const scrolled = await look(small);
  check('finger up: the page scrolls', scrolled.card.top < p.card.top - 50 && !scrolled.time, JSON.stringify([p.card, scrolled.card, scrolled.time]));
  await phone.close();

  // real updates through Home Assistant, the chart gone meanwhile: that once cost the whole card
  if (strips) await page.evaluate(() => base().chart.dispose());
  await api(`/api/states/${climate}`, { state: 'auto', attributes: { hvac_modes: ['off', 'auto'], hvac_action: 'heating' } });
  await api(`/api/states/${id}`, { state: '24.7', attributes: { friendly_name: 'Living room temperature', unit_of_measurement: '°C', device_class: 'temperature', state_class: 'measurement' } });
  const reading = () => page.evaluate(() => [...(cards()[0]?.shadowRoot.querySelectorAll('.row') || [])].find((r) => r.textContent.includes('Living room'))?.textContent || '');
  await until('new reading', async () => (await reading()).includes('24.7°'), 10).catch(() => {});
  check('a new reading arrives, also in max', (await reading()).split('24.7').length === 3, await reading());
  check('its average stays', right(await means(0), rooms), JSON.stringify(await means(0)));
  for (const [name, state] of [['cellar', '53.6'], ['new', '55.4']]) await api(`/api/states/sensor.${name}_temperature`, { state, attributes: { friendly_name: name, unit_of_measurement: '°F', device_class: 'temperature', state_class: 'measurement' } });
  const cellar = () => page.evaluate(() => Object.fromEntries(['now', 'mn', 'mx', 'mean'].map((k) => [k, parseFloat(cards()[3].shadowRoot.querySelector(`.row .${k}`)?.textContent.replace('Ø', ''))])));
  const inF = (x) => Object.entries({ now: 53.6, mn: 49.8, mx: 53.8, mean: 51.8 }).every(([k, v]) => Math.abs(x[k] - v) <= 0.2);
  await until('°F', async () => inF(await cellar()), 10).catch(() => {});
  check('a sensor changed to °F: reading, min, max and average', inF(await cellar()), JSON.stringify(await cellar()));
  check('rows do not move with it', String(await page.evaluate(() => rowNames())) === 'Bedroom,Office,Living room,Kitchen', await page.evaluate(() => rowNames()));
  check('all cards still there', await page.evaluate(() => cards().length === 5 && !all('hui-error-card').length));
  check('no errors in the browser', !errors.length, `\n${errors.join('\n')}`);

  // very narrow cards: every reading inside its card, nothing on top of each other
  for (const px of [320, 240]) {
    const bad = await page.evaluate(async (width) => {
      cards().forEach((c) => { c.style.cssText = `display: block; width: ${width}px`; });
      await new Promise((r) => setTimeout(r, 500));
      return cards().flatMap((c) => [...c.shadowRoot.querySelectorAll('.now')].filter((n) => n.getBoundingClientRect().right > c.getBoundingClientRect().right
        || n.scrollWidth > n.clientWidth + 1).map((n) => `${c._config.title}: ${n.textContent}`));
    }, px);
    check(`readings whole on a card of ${px} px`, !bad.length, bad.join(', '));
  }

  // bar_height: humidity bar, dots and rings follow; a reading off the scale stays off the numbers and has no dot's ring behind its mark
  const sizes = (height) => page.evaluate(async (bar_height) => {
    const card = cards()[0], find = (sel) => card.shadowRoot.querySelector(sel), px = (sel) => find(sel).getBoundingClientRect().height;
    card.setConfig({ ...card._config, bar_height, scale_min: 40, scale_max: 50, humidity_scale_min: 90, humidity_scale_max: 100 });
    for (let i = 0; i < 40 && !find('.rows:not(.loading) .hbar .dot'); i += 1) await new Promise((r) => setTimeout(r, 250));
    const row = find('.row:has(.hbar)'), text = document.createRange(); text.selectNodeContents(row.querySelector('.mn'));
    const mark = row.querySelector('.bar .dot.out svg').getBoundingClientRect(), ring = px('.bar .dot') / 4;
    // from the humidity dot of one row to the average of the next
    const dot = [...card.shadowRoot.querySelectorAll('.hbar .dot')].map((d) => [d.closest('.row'), d.getBoundingClientRect()]);
    const free = dot.map(([r, d]) => (r.nextElementSibling?.querySelector('.bar .mean span')?.getBoundingClientRect().top ?? Infinity) - d.bottom - d.height / 4);
    // the mark is drawn on half of its box, the ring around it
    return { parts: [px('.bar'), px('.hbar'), px('.bar .dot'), px('.hbar .dot')].join(), room: mark.x + mark.width / 4 - ring - text.getBoundingClientRect().right, free: Math.min(...free),
      rings: ['.bar .dot.out', '.hbar .dot.out'].map((sel) => getComputedStyle(find(sel)).boxShadow).join() };
  }, height);
  for (const [height, parts] of [[undefined, '8,4,8,6'], [4, '4,2,6,5'], [16, '16,8,12,8']]) {
    const s = await sizes(height);
    check(`bar_height ${height ?? 'not set'}: bars and dots`, s.parts === parts && s.room >= -0.5 && s.free >= 0 && s.rings === 'none,none', JSON.stringify(s));
  }

  // the visual editor: open it, change settings by hand, save, and read back what Home Assistant has stored
  const before = { type: 'custom:temp-range-card', title: 'Edit me', entities: [{ entity: id, name: 'Living room' }, { entity: 'sensor.office_temperature' }],
    stops: [[18, '#1c5cab'], [24, '#c62f2f']], chart: { period: 'hour' } }; // stops: not in the editor, has to survive it
  await ask({ type: 'lovelace/dashboards/create', url_path: 'trc-edit', title: 'Edit', mode: 'storage' });
  await ask({ type: 'lovelace/config/save', url_path: 'trc-edit', config: { views: [{ title: 'Edit', type: 'sections', sections: [{ type: 'grid', cards: [before] }] }] } });
  const stored = async () => (await ask({ type: 'lovelace/config', url_path: 'trc-edit', force: true })).views[0].sections[0].cards[0];
  const field = (name) => page.evaluate((n) => { const el = all('ha-selector').find((x) => x.name === n); return el ? { value: el.value ?? null } : null; }, name);
  const open = async () => {
    await page.goto(`${url}/trc-edit/0?edit=1`);
    await until('card to edit', () => page.evaluate(() => all('hui-card-edit-mode').length && cards()[0]?._rows.length === 2), 60);
    await sleep(1000);
    await page.locator('hui-card-edit-mode').first().click({ position: { x: 100, y: 60 } });
    await until('editor', async () => (await field('entities'))?.value?.length === 2);
    await page.evaluate(() => all('ha-expansion-panel').forEach((e) => { e.expanded = true; }));
    await sleep(500);
  };
  const flip = (name) => page.evaluate((n) => { all('ha-switch', all('ha-selector').find((x) => x.name === n).shadowRoot)[0].click(); }, name);
  const save = async () => {
    await page.getByRole('button', { name: 'Save', exact: true }).last().click();
    await until('closed editor', () => page.evaluate(() => !all('hui-form-editor').length)).catch(() => {});
    await sleep(500);
  };
  const same = (x, y) => { const sorted = (o) => (Array.isArray(o) ? o.map(sorted) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, sorted(o[k])])) : o); return JSON.stringify(sorted(x)) === JSON.stringify(sorted(y)); };
  await open();
  const missing = await page.evaluate(() => { // every field of the form is there, with a label
    const flat = (xs) => xs.flatMap((x) => (x.schema ? flat(x.schema) : [x.name])), shown = all('ha-selector').map((x) => x.name);
    return flat(customElements.get('temp-range-card').getConfigForm().schema).filter((n) => !shown.includes(n));
  });
  check('editor shows every field', !missing.length, missing.join(', '));
  check('editor shows what is set', (await field('title')).value === 'Edit me' && (await field('period')).value === 'hour', JSON.stringify([await field('title'), await field('period')]));
  await flip('show_min_max');
  await page.getByRole('spinbutton', { name: /^Bars from/ }).first().fill('17');
  await page.getByRole('spinbutton', { name: /^Chart from/ }).first().fill('16');
  await page.getByRole('spinbutton', { name: /^Height/ }).first().fill('200');
  await page.keyboard.press('Tab');
  await sleep(800);
  if (process.env.OUT) await page.screenshot({ path: path.join(process.env.OUT, `ha-${version}-editor.png`) });
  check('preview follows', await page.evaluate(() => cards().some((c) => c._config.show_min_max === false && !c.shadowRoot.querySelector('.mn'))));
  await save();
  const after = { ...before, show_min_max: false, scale_min: 17, chart: { period: 'hour', min_y_axis: 16, height: 200 } };
  check('saved: the changes and nothing else', same(await stored(), after), JSON.stringify(await stored()));
  await open();
  check('opened again: as saved', (await field('show_min_max')).value === false && (await field('scale_min')).value === 17 && (await field('height')).value === 200,
    JSON.stringify([await field('show_min_max'), await field('scale_min'), await field('height')]));
  await flip('show_min_max'); // a sensor's own dialog, and a switch back
  await page.locator('ha-selector-object ha-icon-button').first().click();
  await until('sensor dialog', () => page.evaluate(() => all('dialog-form').some((d) => all('ha-selector', d.shadowRoot).length > 5)));
  await sleep(800);
  await page.locator('dialog-form').getByRole('textbox', { name: /^Name/ }).first().fill('Lounge');
  await page.locator('dialog-form').getByRole('spinbutton', { name: /^Ignore shorter than/ }).first().fill('1.5');
  await sleep(300);
  await page.locator('dialog-form').getByRole('button', { name: /^(Save|Submit|OK|Update)$/ }).last().click();
  await until('closed sensor dialog', () => page.evaluate(() => !all('dialog-form').some((d) => all('ha-selector', d.shadowRoot).length))).catch(() => {});
  await sleep(500);
  await save();
  check('a sensor changed in its dialog', same(await stored(), { ...after, show_min_max: true, entities: [{ entity: id, name: 'Lounge', activity_ignore: 1.5 }, before.entities[1]] }), JSON.stringify(await stored()));
  await open(); // not saved
  await flip('show_chart');
  await sleep(500);
  const lost = await page.evaluate(() => ['include', 'title', 'row_label', 'activity_about', 'humidity'].filter((n) => !all('ha-selector').some((x) => x.name === n)));
  check('editor without a chart: all sections stay', !lost.length, lost.join(', '));
  const ours = errors.filter((e) => /temp-range-card/.test(e));
  check('no errors from the card in the editor', !ours.length, `\n${ours.join('\n')}`);
  console.log(failed ? `CARD: ${failed} failed` : 'all ok');
  process.exitCode = failed ? 1 : 0;
})().catch((e) => { console.log([`${phase}: ${e.message}`, ...errors].join('\n')); process.exitCode = phase === 'CARD' ? 1 : 2; }).finally(() => browser?.close());
