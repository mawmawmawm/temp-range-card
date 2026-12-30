# Tests

jsdom checks of the card logic (rows, min/max, scale, °F, loading state, chart config, editor, configs from earlier versions). They do not render HA's chart; [ha/](ha/README.md) does, in a real Home Assistant.

```sh
tests/run.sh            # all tests; exit 1 if any output differs from tests/expected/
tests/run.sh --update   # accept the current output as the new expectation
tests/run.sh --minified # the tests on the file a release carries, built as SECURITY.md says (without promises.js)
```

Each script prints its results; `tests/expected/<name>.txt` holds the reviewed output. After a change, run `--update` and read the diff (`git diff tests/expected`) before committing: every changed line should be one you meant. Needs Node; the script installs jsdom once into `~/.cache/temp-range-card-tests` (`TRC_DEPS` overrides).

`promises.js` reads the card's code instead of running it: no requests of its own, no code loaded at runtime, no service calls, as [SECURITY.md](../SECURITY.md) says.

The tests run side by side, as many at a time as there are cores. So none of them counts on being fast: `await settle()` (`lib/settle.js`) goes on once every answer that is there has been used, and 40 ms later, and a test that depends on time brings its own clock (`min-max.js`). One that waits a few milliseconds and looks can fail on a busy computer.

GitHub runs them for every push and pull request, on the source and minified (`.github/workflows/tests.yml`).

A single test by hand:

```sh
NODE_PATH=~/.cache/temp-range-card-tests/node_modules node tests/basic.js temp-range-card.js
```
