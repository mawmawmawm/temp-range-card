# Contributing

Bug reports, ideas and pull requests are welcome. Please open an [issue](https://github.com/mawmawmawm/temp-range-card/issues/new/choose) first for anything bigger than a small fix, so we can agree on the option names before you write code.

## Ground rules

- **One file, no build step, no dependencies.** The card is `temp-range-card.js`; it runs as it is. Releases carry the same file minified (`bin/minify`).
- **Configs keep working.** Options are never renamed or removed (add, alias or deprecate instead). `tests/compat.js` holds configs from every earlier version and must pass.
- **Every option is documented.** A new option goes into the README tables and the visual editor (`formSchema`, and its texts in `I18N`, English and German) in the same change, with an example and its picture in `EXAMPLES.md`. `demo/readme.js` takes the picture; `tests/readme.js` fails when an option has none.
- **Simple to set up by hand.** If an option needs a paragraph to explain, look for a simpler one.

## Working on the card

```sh
tests/run.sh       # syntax check + jsdom tests (needs Node)
tests/ha/run.sh .  # the card in an empty Home Assistant (needs Docker and Playwright, see tests/ha/README.md)
```

`demo/index.html` renders the card with demo data and a stand-in chart; open it in a browser to see a change. The real chart is Home Assistant's `statistics-graph` and needs a Home Assistant; `tests/ha/` starts one. GitHub runs `tests/run.sh` on every pull request, and the ones in Home Assistant once it is merged.

To try a change in your own Home Assistant, copy `temp-range-card.js` to `/config/www/` and add `/local/temp-range-card.js` as a dashboard resource (instead of the installed one).

## Pull requests

GitHub is a mirror of the maintainer's own Git server. Pull requests are merged there with their original commits, then show up here as merged. Add a line to `CHANGELOG.md` under **Unreleased**.
