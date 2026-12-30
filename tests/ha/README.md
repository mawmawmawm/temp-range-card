# The card in a real Home Assistant

The other tests run in jsdom with a stand-in for the chart. The activity strip draws into Home Assistant's own chart and depends on its insides, and the visual editor is Home Assistant's form, so this one starts an empty Home Assistant in Docker, fills it with demo data and looks at the card in a real browser.

```sh
npm install playwright && npx playwright install chromium
tests/ha/run.sh .                 # HA=beta, dev or a version like 2026.10.4; OUT=<dir> keeps a picture
```

- `compose.yaml`: Home Assistant with the card on a dashboard (`config/`). To look around by hand: `docker compose up` in this folder, then http://localhost:8124. It asks for a new user, and forgets everything after `docker compose down -v`.
- `config/custom_components/trc_demo`: writes 24 hours of thermostat and window states and 31 days of statistics into the past. It uses internals of Home Assistant for that and is no part of the card.
- `check.js`: signs up a test user with a random password, then checks rows, sorting, chart height, taps, the °C / % switch, the averages (against those of the demo data, and against the scale), the activity lines, a row that is hidden and comes back, and the rows that follow the mouse or a finger on the chart. The lines are read from the canvas, frame by frame while new readings arrive. Then a sensor that changes from °C to °F, the readings on cards of 320 and 240 px, and the sizes with `bar_height`.
- The visual editor, also in `check.js`: opens it on a second dashboard, changes a switch, numbers, and a sensor's name and `activity_ignore`, saves, and compares what Home Assistant has stored: the changes, and nothing else. An option that is YAML only has to survive it.

`CARD` in the output means that the card failed (exit 1). `SETUP` means that Home Assistant or the demo data did not come up (exit 2).

GitHub runs it for every push that changes the card, and every Monday on `main` (`.github/workflows/home-assistant.yml`): stable, beta, dev and a version from before the strip. A failed Monday opens an issue. Not covered: how it looks, the Companion app, real devices. The touches are Chromium's: a page that wobbles under the finger in Safari does not wobble here.
