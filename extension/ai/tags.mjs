// Turns the model's answer for each token into stretches of text to cover. No model and no page here, so it can be tested on its own.
const LABELS = ['', 'name', 'phone', 'email', 'number', 'number', 'number', 'number', 'address', 'born', ''];   // the model's ten kinds, in its order. IP addresses are left alone
export const kindOf = tag => LABELS[(tag + 1) >> 1];
const DIGITS = { phone: 6, number: 5, born: 2 };
const letter = c => c !== undefined && /[\p{L}\p{M}\p{N}]/u.test(c);
const PLACE = /\d|[٠-٩۰-۹]|شارع|طريق|ميدان|عمار[ةه]|برج|شق[ةه]|فيلا|كمبوند|مساكن|\b(?:st|street|road|rd|ave|avenue|lane|ln|drive|dr|blvd|boulevard|building|flat|apt|suite|floor|p\.? ?o\.? box)\b/i;

// Products and buttons that read like people. "Claude" alone is the AI, "Claude Dupont" is still a person.
const THINGS = 'claude|gemini|copilot|chatgpt|grok|llama|mistral|perplexity|siri|alexa|cortana|figma|canva|notion|scrimba|duet|anthropic|openai|google|microsoft|github|youtube|whatsapp|linkedin|facebook|instagram|telegram|hn';
const PLAIN = 'opus|sonnet|haiku|fable|code|cowork|tag|ship|data|docs|motion|sheets|slides|whiteboards?|design|desktop|chrome|max|pro|team|free|plus|enterprise|api|app|ai|platform|console|studio|agents?|sdk|skills?|models?|search|help|pricing|contact|sales|support|try|meet|ask|use|get|new|with|for|in|and|the|by|login|sign|edit|home|menu|share|reply|settings';
const NOT_NAME = new RegExp(`^(?:(?:${THINGS}|${PLAIN}|v?\\d+(?:\\.\\d+)*)(?:['’]s)?(?:[\\s·|/&-]+|$))+$`, 'i'), NOT_AR = /^(?:عدل|تعديل|تحرير|كلود|جيميناي|شات جي بي تي|الرئيسية|بحث|مشاركة|رد)$/;
const thing = s => NOT_NAME.test(s) || NOT_NAME.test(s.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2'));      // buttons side by side read as one word: "ClaudeContact"

// The tokens of a text and where each one sits in it. The tokenizer gives no positions, so they are found by walking the text.
export function tokens(tok, text) {
  const out = []; let at = 0, bytes = 0;
  for (const part of text.split(/(?= )/)) for (const t of tok.encode(part, { add_special_tokens: false }).tokens) {
    const id = tok.token_to_id(t), byte = /^<0x([0-9A-F]{2})>$/.exec(t);
    if (byte) {                                       // one character spelled out in several tokens
      const b = parseInt(byte[1], 16), size = text.codePointAt(at) > 0xffff ? 2 : 1; if (!bytes) bytes = b >= 0xf0 ? 4 : b >= 0xe0 ? 3 : b >= 0xc0 ? 2 : 1;
      out.push([id, at, at + size]); if (!--bytes) at += size; continue;
    }
    let from = at, first = true, moved = false;
    for (const c of t) {
      if (c === '▁') { if (text[at] === ' ' || text[at] === '▁') { at++; moved = true; } }
      else { if (first && !text.startsWith(c, at)) while (/\s/.test(text[at] || '')) at++; if (first && !moved) from = at; if (!text.startsWith(c, at)) throw new Error('The text and its tokens differ'); at += c.length; moved = true; }
      first = false;
    }
    out.push([id, from, at]);
  }
  return out;
}

// tags[i] is the model's answer for list[i]: 0 for ordinary text, odd for the start of something private, even for its continuation.
export function spans(text, list, tags) {
  const raw = []; let cur = null;
  list.forEach(([, a, b], i) => {
    if (a === b) return;
    const kind = kindOf(tags[i]);
    if (!kind) { if (tags[i] || text.slice(a, b).trim()) cur = null; return; }   // a lone space does not end a name
    if (cur && cur[2] === kind && (tags[i] % 2 === 0 || !text.slice(cur[1], a).trim())) cur[1] = b;
    else raw.push(cur = [a, b, kind]);
  });
  return raw.map(s => tidy(text, ...s)).filter(Boolean);
}
function tidy(text, a, b, kind) {
  const trim = () => { while (a < b && /[\s"'«»“”(،؛,;:!?؟\u200c-\u200f]/.test(text[a])) a++; while (b > a && /[\s"'«»“”)،؛,;:!?؟\u200c-\u200f]/.test(text[b - 1])) b--; if (text[b - 1] === '.' && !(kind === 'name' && /(?:^|[\s.])\p{L}\.$/u.test(text.slice(a, b)))) b--; };
  trim(); if (a >= b) return;
  // A cover never stops in the middle of a word: take the whole word when most of it was found, or drop the scrap.
  let l = a, r = b; while (l > 0 && letter(text[l - 1]) && letter(text[l])) l--; while (r < text.length && letter(text[r]) && letter(text[r - 1])) r++;
  if (l < a && a - l === 1 && /[وبلفكس]/.test(text[l])) l = a;            // و and the like are joined to the name after them
  if ((l < a || r > b) && (b - a) / (r - l) < 0.6) return;
  a = l; b = r;
  if (kind === 'name') {
    const before = /(?:^|[^\p{L}])((?:أبو|ابو|أبي|أبا|أم|ام|ابن|بن|بنت|عبد|آل|Abu|Umm|Bin|Ibn|Abd|Al|El)[ -])$/u.exec(text.slice(Math.max(0, a - 6), a)); if (before) a -= before[1].length;
  }
  const s = text.slice(a, b), n = (s.match(/[\d٠-٩۰-۹]/g) || []).length;
  if (kind === 'name' ? s.length < 2 || thing(s) || NOT_AR.test(s) || !/\p{L}{2}|\p{L}\./u.test(s) || /[@/\\_]|\d{2}/.test(s) : kind === 'address' ? !PLACE.test(s) && s.split(/\s+/).length < 4 : kind === 'email' ? !s.includes('@') : n < DIGITS[kind]) return;
  return [a, b, kind];
}

// Long texts are read in overlapping pieces, and each token keeps the answer from the piece where it is furthest from an edge.
export const WINDOW = 254, STEP = 190;
export const windows = n => { if (n <= WINDOW) return [0]; const out = []; for (let s = 0; s < n - WINDOW; s += STEP) out.push(s); return [...out, n - WINDOW]; };
