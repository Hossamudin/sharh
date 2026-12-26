// Writes docs/limits.md from extension/limits-text.js. Run it after changing those words, or a button's words that they name.
//   node scripts/limits.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url), c = vm.createContext({ navigator: { language: 'en' }, URL });
for (const f of ['shared.js', 'limits-text.js']) new vm.Script(fs.readFileSync(new URL('extension/' + f, root), 'utf8'), { filename: f }).runInContext(c);
export const { Sharh, SharhLimits } = c;
export const make = () => { const was = Sharh.lang, md = SharhLimits.markdown(Sharh.t, v => { Sharh.lang = v; }); Sharh.lang = was; return md; };
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.writeFileSync(new URL('docs/limits.md', root), make()); console.log('docs/limits.md'); }
