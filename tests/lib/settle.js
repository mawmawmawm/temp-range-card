// Waits until every answer that is there has been used, by turns of the event loop, not by time: a busy computer changes nothing.
module.exports = async () => { for (let i = 0; i < 20; i += 1) await new Promise(setImmediate); };
