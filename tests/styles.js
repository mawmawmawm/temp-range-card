// The card-mod recipes in STYLES.md and SHOWCASE.md: only the parts listed in STYLES.md, nothing loaded from elsewhere, animations can be turned off.
// (card-mod.js checks that the listed parts exist in the card.)
const fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const parts = read('STYLES.md').split('## card-mod')[1].split('\n').filter((l) => /^\| `/.test(l)).flatMap((l) => [...l.split('|')[1].matchAll(/`([^`]+)`/g)].flatMap((m) => m[1].split(' ')));
for (const file of ['STYLES.md', 'SHOWCASE.md']) {
  const bad = []; let count = 0, longest = 0;
  for (const [, title, body] of read(file).matchAll(/^##+ (.+)\n([\s\S]*?)(?=^##+ |(?![\s\S]))/gm)) {
    const css = body.match(/```yaml\n[\s\S]*?style: \|\n([\s\S]*?)```/)?.[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{%[\s\S]*?%\}|\{\{[\s\S]*?\}\}/g, '');
    if (!css) continue;
    count += 1; longest = Math.max(longest, css.trim().split('\n').length);
    const say = (text) => bad.push(`${title}: ${text}`);
    const names = css.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '').match(/[^{};]+(?=\{)/g).map((s) => s.trim()).filter((s) => !s.startsWith('@'))
      .flatMap((s) => s.replace(/::?[a-z-]+(\([^)]*\))?/g, '').split(/[\s,>+~]+/)).filter(Boolean);
    const other = [...new Set(names)].filter((n) => !parts.includes(n));
    if (other.length) say(`not in the list of parts: ${other.join(' ')}`);
    if (/url\(|@import|https?:|expression\(/i.test(css)) say('loads something');
    if (/animation:/.test(css) && !css.includes('prefers-reduced-motion') && !css.includes('animation-timeline')) say('animation without prefers-reduced-motion');
    if ((css.match(/\{/g) || []).length !== (css.match(/\}/g) || []).length) say('brackets do not match');
  }
  console.log(`${file}: ${count} recipes, longest ${longest} lines |`, bad.join(' | ') || 'all fine');
}
