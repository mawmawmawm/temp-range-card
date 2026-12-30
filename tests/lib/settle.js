// Waits until every answer that is there has been used, by turns of the event loop, not by time: a busy computer changes nothing.
// Then 40 ms more, for what a card should not do later on its own. `turns` leaves these out, for tests that wait hundreds of times.
const turns = async () => { for (let i = 0; i < 20; i += 1) await new Promise(setImmediate); };
module.exports = async () => { await turns(); await new Promise((r) => setTimeout(r, 40)); await turns(); };
module.exports.turns = turns;
