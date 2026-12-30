# Security

## Reporting a problem

Please report security problems privately, not as a public issue: email **temp-range-card2026@webermartin.net**, or use [Report a vulnerability](https://github.com/mawmawmawm/temp-range-card/security/advisories/new) on GitHub. Say which version you looked at and, if you can, how to reproduce it. Reports are answered, fixed in a new version and credited in the changelog if you like.

## Supported versions

The latest release and the latest beta. Fixes ship as a new version; older versions are not patched.

## What the card does

Like every dashboard card, it runs in the browser inside the Home Assistant frontend, with the rights of whoever is signed in.

- **Reads** the states of its entities, the entity, device and area registries and your language, number and time format, all of which the frontend already holds, and, only for rows with `activity_entity`, the history of those entities.
- **Asks Home Assistant** through the frontend's own connection: `recorder/statistic_during_period` for min, max and average; `recorder/statistics_during_period`, once you point at the chart, for the readings the rows then show; and, only for rows with `activity_entity`, `history/history_during_period`.
- **Draws the chart** with Home Assistant's own `statistics-graph` card, and the activity lines into that chart.
- **Opens** Home Assistant's own dialog of a sensor when you tap its row.
- **Stores** in the browser's local storage: per card the last °C / % chart choice, and once per browser that a row's name has been tapped (so that the hint about it stays away).

## What it does not do

- No requests of its own: no `fetch`, no `XMLHttpRequest`, no extra websocket, no outside URLs, no fonts or scripts from other servers.
- No `eval`, no `new Function`, no code loaded at runtime.
- No service calls: it changes nothing in Home Assistant.
- No cookies, no tracking.

`tests/promises.js` looks for all of this in the card's code, before every release and on every push.

Text that comes from sensors or the config (names, units, device classes, ids, icons, colours) is escaped before it goes into the page. Row, activity and ring colours must be a hex value, a colour name, `rgb()`/`hsl()` with numbers or a single `var(--…)`; anything else is dropped. Colours in `stops` must be hex values; the card writes only the colours it computes from them. `tests/hardening.js` and `tests/robustness.js` check this.

## The released file

After 1.0.0-beta.3, the file attached to a release is `temp-range-card.js` of the same tag, minified, with one line of comment on top. To check that, download it as `released.js` next to the tag's `temp-range-card.js`, build it again and compare every byte:

```sh
version=$(sed -n "s/^const VERSION = '\(.*\)';/\1/p" temp-range-card.js)
npx --yes terser@5.51.4 temp-range-card.js --compress --mangle --enclose --format "preamble='/* Temperature Range Card $version, MIT, source: https://github.com/mawmawmawm/temp-range-card */'" --output rebuilt.js
cmp released.js rebuilt.js && echo same
```

`tests/run.sh --minified` builds it with these lines and runs the tests on it, on GitHub with every push.

Up to 1.0.0-beta.3 it is the tag's file as it is.

## Past reports

| found in | what | fixed in |
|---|---|---|
| v0.5.0 and earlier | colours from `stops` written into the page unescaped (config only) | v0.5.1 |
| v0.7.0-beta.1 | sensor units and device classes written into the page unescaped | v0.7.0-beta.2 |
| v0.7.0-beta.1 | row `color` written into inline CSS unchecked, could load an outside URL (config only) | v0.7.0-beta.2 |
