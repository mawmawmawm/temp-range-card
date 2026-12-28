// What SECURITY.md promises: no requests of its own, no code loaded at runtime, no service calls, no cookies. Every way to do one of these
// is counted in the card's code, and what it does use (requests to Home Assistant, addresses, storage) is listed: anything new is a difference.
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const code = src.replace(/^\s*\/\/.*$/gm, ''); // comments may name them
const never = {
  'requests of its own': /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection|Worker|importScripts|fetchWithAuth|callApi)\b/g,
  'code at runtime': /\beval\b|\bFunction\s*\(|\bimport\s*\(|createElement\(['"`](script|iframe|link|object|embed)|<(script|iframe|link|object|embed)\b|\bset(Timeout|Interval)\(\s*['"`]/gi,
  'service calls': /\bcallService\b|\bcall_service\b|\bexecute_script\b/g,
  'sign-in and tokens': /\bauth\b|\baccess_?token\b|\bhassTokens\b|\.connection\b|\bsendMessage(Promise)?\b/gi,
  'other storage, leaving the page': /\bcookie\b|\bsessionStorage\b|\bindexedDB\b|\bwindow\.open\b|\blocation\b|\bpostMessage\b/g,
  'files from CSS': /\burl\(|@import\b/g,
};
for (const [what, re] of Object.entries(never)) console.log(what.padEnd(32), '|', [...code.matchAll(re)].map((m) => m[0]).join(', ') || 'none');
const all = (re) => [...new Set([...code.matchAll(re)].map((m) => m[1] || m[0]))].sort().join(', ');
console.log('callWS, times'.padEnd(32), '|', code.match(/\bcallWS\b/g).length);
console.log('asks Home Assistant for'.padEnd(32), '|', all(/type: '(\w+\/\w+)'/g));
console.log('addresses'.padEnd(32), '|', all(/\bhttps?:\/\/[^\s'"`<>)]+|['"`]\/\/[^\s'"`<>)]+/g));
console.log('localStorage, times'.padEnd(32), '|', code.match(/\blocalStorage\b/g).length);
console.log('expect: none six times; only the three requests SECURITY.md names; only the repository as an address');
