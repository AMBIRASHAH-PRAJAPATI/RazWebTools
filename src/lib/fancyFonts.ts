export type FancyFontCategory =
  | 'script'
  | 'bold-italic'
  | 'gothic'
  | 'enclosed'
  | 'decorated'
  | 'fun';

export interface FancyFontStyle {
  id: string;
  name: string;
  category: FancyFontCategory;
  sample: string;
  transform: (text: string) => string;
}

export interface FancyFontFrame {
  id: string;
  label: string;
  group: 'Minimal' | 'Expressive';
  prefix: string;
  suffix: string;
}

export interface FancyFontSeparator {
  id: string;
  label: string;
  token: string;
  hint?: string;
}

export interface FancyFontOverlay {
  id: string;
  label: string;
  mark: string;
}

export type FancyFontCaseMode = 'as-is' | 'upper' | 'lower' | 'title';

export const FANCY_FONT_CATEGORIES: { id: 'all' | FancyFontCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'script', label: 'Script' },
  { id: 'bold-italic', label: 'Bold & Italic' },
  { id: 'gothic', label: 'Gothic' },
  { id: 'enclosed', label: 'Bubbles & Boxes' },
  { id: 'decorated', label: 'Decorated' },
  { id: 'fun', label: 'Fun' },
];

export const FANCY_FONT_FRAMES: FancyFontFrame[] = [
  { id: 'none', label: 'None', group: 'Minimal', prefix: '', suffix: '' },
  { id: 'brackets', label: 'Brackets', group: 'Minimal', prefix: '【', suffix: '】' },
  { id: 'corner', label: 'Corner quotes', group: 'Minimal', prefix: '「', suffix: '」' },
  { id: 'quotes', label: 'Curly quotes', group: 'Minimal', prefix: '❝ ', suffix: ' ❞' },
  { id: 'double-line', label: 'Double line', group: 'Minimal', prefix: '═ ', suffix: ' ═' },
  { id: 'pipe', label: 'Pipe bar', group: 'Minimal', prefix: '║ ', suffix: ' ║' },
  { id: 'sparkles', label: 'Sparkles', group: 'Expressive', prefix: '⋆˙⟡ ', suffix: ' ⟡˙⋆' },
  { id: 'stars', label: 'Stars', group: 'Expressive', prefix: '★ ', suffix: ' ★' },
  { id: 'hearts', label: 'Hearts', group: 'Expressive', prefix: '♡ ', suffix: ' ♡' },
  { id: 'wings', label: 'Wings', group: 'Expressive', prefix: '༺ ', suffix: ' ༻' },
  { id: 'flowers', label: 'Flowers', group: 'Expressive', prefix: '✿ ', suffix: ' ✿' },
  { id: 'crown', label: 'Crown', group: 'Expressive', prefix: '♛ ', suffix: ' ♛' },
];

export const FANCY_FONT_SEPARATORS: FancyFontSeparator[] = [
  { id: 'none', label: 'Normal', token: '' },
  { id: 'space', label: 'Wide space', token: ' ', hint: 'a b c' },
  { id: 'double-space', label: 'Extra wide', token: '  ', hint: 'a  b  c' },
  { id: 'dot', label: 'Dot', token: '·', hint: 'a·b·c' },
  { id: 'bullet', label: 'Bullet', token: '•', hint: 'a•b•c' },
  { id: 'dash', label: 'Dash', token: '–', hint: 'a–b–c' },
  { id: 'slash', label: 'Slash', token: '/', hint: 'a/b/c' },
  { id: 'star', label: 'Star', token: '★', hint: 'a★b★c' },
  { id: 'heart', label: 'Heart', token: '♡', hint: 'a♡b♡c' },
];

export const FANCY_FONT_OVERLAYS: FancyFontOverlay[] = [
  { id: 'none', label: 'None', mark: '' },
  { id: 'underline', label: 'Underline', mark: '\u0332' },
  { id: 'double-underline', label: 'Double underline', mark: '\u0333' },
  { id: 'strikethrough', label: 'Strikethrough', mark: '\u0336' },
  { id: 'slash', label: 'Diagonal slash', mark: '\u0338' },
  { id: 'overline', label: 'Overline', mark: '\u0305' },
  { id: 'wavy-underline', label: 'Wavy underline', mark: '\u0330' },
  { id: 'dot-above', label: 'Dot above', mark: '\u0307' },
];

const ASCII_UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ASCII_LOWER = 'abcdefghijklmnopqrstuvwxyz';
const ASCII_DIGITS = '0123456789';

function buildOffsetMapper(options: {
  upper?: number;
  lower?: number;
  digit?: number;
  exceptions?: Record<string, string>;
}): (text: string) => string {
  const map = new Map<string, string>();
  if (options.upper !== undefined) {
    for (let i = 0; i < 26; i++) {
      map.set(ASCII_UPPER[i], String.fromCodePoint(options.upper + i));
    }
  }
  if (options.lower !== undefined) {
    for (let i = 0; i < 26; i++) {
      map.set(ASCII_LOWER[i], String.fromCodePoint(options.lower + i));
    }
  }
  if (options.digit !== undefined) {
    for (let i = 0; i < 10; i++) {
      map.set(ASCII_DIGITS[i], String.fromCodePoint(options.digit + i));
    }
  }
  if (options.exceptions) {
    for (const [k, v] of Object.entries(options.exceptions)) {
      map.set(k, v);
    }
  }
  return (text: string) => Array.from(text, (ch) => map.get(ch) ?? ch).join('');
}

function buildCharTableMapper(options: {
  upper?: string[];
  lower?: string[];
  digits?: string[];
}): (text: string) => string {
  const map = new Map<string, string>();
  if (options.upper) {
    for (let i = 0; i < 26; i++) {
      if (options.upper[i]) map.set(ASCII_UPPER[i], options.upper[i]);
    }
  }
  if (options.lower) {
    for (let i = 0; i < 26; i++) {
      if (options.lower[i]) map.set(ASCII_LOWER[i], options.lower[i]);
    }
  }
  if (options.digits) {
    for (let i = 0; i < 10; i++) {
      if (options.digits[i]) map.set(ASCII_DIGITS[i], options.digits[i]);
    }
  }
  return (text: string) => Array.from(text, (ch) => map.get(ch) ?? ch).join('');
}

function buildCombiningMapper(mark: string): (text: string) => string {
  return (text: string) =>
    Array.from(text, (ch) => (/\s/.test(ch) ? ch : `${ch}${mark}`)).join('');
}

// Verified BMP exceptions for Mathematical Alphanumeric Symbols
const SCRIPT_REGULAR = buildOffsetMapper({
  upper: 0x1d49c,
  lower: 0x1d4b6,
  exceptions: {
    B: '\u212c',
    E: '\u2130',
    F: '\u2131',
    H: '\u210b',
    I: '\u2110',
    L: '\u2112',
    M: '\u2133',
    R: '\u211b',
    e: '\u212f',
    g: '\u210a',
    o: '\u2134',
  },
});

const SCRIPT_BOLD = buildOffsetMapper({ upper: 0x1d4d0, lower: 0x1d4ea });
const BOLD_SANS = buildOffsetMapper({ upper: 0x1d5d4, lower: 0x1d5ee, digit: 0x1d7ec });
const BOLD_SERIF = buildOffsetMapper({ upper: 0x1d400, lower: 0x1d41a, digit: 0x1d7ce });
const ITALIC_SANS = buildOffsetMapper({ upper: 0x1d608, lower: 0x1d622 });
const ITALIC_SERIF = buildOffsetMapper({
  upper: 0x1d434,
  lower: 0x1d44e,
  exceptions: { h: '\u210e' },
});
const BOLD_ITALIC_SANS = buildOffsetMapper({ upper: 0x1d63c, lower: 0x1d656 });
const BOLD_ITALIC_SERIF = buildOffsetMapper({ upper: 0x1d468, lower: 0x1d482 });
const DOUBLE_STRUCK = buildOffsetMapper({
  upper: 0x1d538,
  lower: 0x1d552,
  digit: 0x1d7d8,
  exceptions: {
    C: '\u2102',
    H: '\u210d',
    N: '\u2115',
    P: '\u2119',
    Q: '\u211a',
    R: '\u211d',
    Z: '\u2124',
  },
});
const MONOSPACE = buildOffsetMapper({ upper: 0x1d670, lower: 0x1d68a, digit: 0x1d7f6 });
const SANS_SERIF = buildOffsetMapper({ upper: 0x1d5a0, lower: 0x1d5ba, digit: 0x1d7e2 });

const SUPERSCRIPT_MAP: Record<string, string> = {
  a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ',
  k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', q: 'q', r: 'ʳ', s: 'ˢ', t: 'ᵗ',
  u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ',
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
};
const TINY_SUPERSCRIPT = (text: string) =>
  Array.from(text, (ch) => SUPERSCRIPT_MAP[ch] ?? SUPERSCRIPT_MAP[ch.toLowerCase()] ?? ch).join('');

const PARENTHESIZED = buildOffsetMapper({
  lower: 0x249c,
  upper: 0x249c,
  digit: 0x2474 - 1,
  exceptions: { '0': '0' },
});

const BOXED_BRACKETS = (text: string) =>
  Array.from(text, (ch) => (/\s/.test(ch) ? ch : `[${ch}]`)).join('');

const ALTERNATING_BOLD = (text: string) => {
  let idx = 0;
  return Array.from(text, (ch) => {
    if (/\s/.test(ch)) return ch;
    const out = idx % 2 === 0 ? BOLD_SANS(ch) : ch;
    idx += 1;
    return out;
  }).join('');
};

const MEDIUM_GLITCH = (text: string) =>
  Array.from(text, (ch, idx) => {
    if (/\s/.test(ch)) return ch;
    const m1 = GLITCH_MARKS[(idx * 3 + ch.charCodeAt(0)) % GLITCH_MARKS.length];
    const m2 = GLITCH_MARKS[(idx * 7 + ch.charCodeAt(0) + 1) % GLITCH_MARKS.length];
    const m3 = GLITCH_MARKS[(idx * 11 + ch.charCodeAt(0) + 4) % GLITCH_MARKS.length];
    return `${ch}${m1}${m2}${idx % 2 === 0 ? m3 : ''}`;
  }).join('');

const FRAKTUR_REGULAR = buildOffsetMapper({
  upper: 0x1d504,
  lower: 0x1d51e,
  exceptions: {
    C: '\u212d',
    H: '\u210c',
    I: '\u2111',
    R: '\u211c',
    Z: '\u2128',
  },
});
const FRAKTUR_BOLD = buildOffsetMapper({ upper: 0x1d56c, lower: 0x1d586 });

const SMALL_CAPS = buildCharTableMapper({
  lower: [
    'ᴀ', 'ʙ', 'ᴄ', 'ᴅ', 'ᴇ', 'ғ', 'ɢ', 'ʜ', 'ɪ', 'ᴊ', 'ᴋ', 'ʟ', 'ᴍ',
    'ɴ', 'ᴏ', 'ᴘ', 'ǫ', 'ʀ', 's', 'ᴛ', 'ᴜ', 'ᴠ', 'ᴡ', 'x', 'ʏ', 'ᴢ',
  ],
});

const CIRCLED = buildOffsetMapper({
  upper: 0x24b6,
  lower: 0x24d0,
  digit: 0x2460 - 1,
  exceptions: { '0': '\u24ea' },
});

const CIRCLED_FILLED = buildCharTableMapper({
  upper: [
    '🅐', '🅑', '🅒', '🅓', '🅔', '🅕', '🅖', '🅗', '🅘', '🅙', '🅚', '🅛', '🅜',
    '🅝', '🅞', '🅟', '🅠', '🅡', '🅢', '🅣', '🅤', '🅥', '🅦', '🅧', '🅨', '🅩',
  ],
  lower: [
    '🅐', '🅑', '🅒', '🅓', '🅔', '🅕', '🅖', '🅗', '🅘', '🅙', '🅚', '🅛', '🅜',
    '🅝', '🅞', '🅟', '🅠', '🅡', '🅢', '🅣', '🅤', '🅥', '🅦', '🅧', '🅨', '🅩',
  ],
  digits: ['⓿', '❶', '❷', '❸', '❹', '❺', '❻', '❼', '❽', '❾'],
});

const SQUARED = buildCharTableMapper({
  upper: [
    '🄰', '🄱', '🄲', '🄳', '🄴', '🄵', '🄶', '🄷', '🄸', '🄹', '🄺', '🄻', '🄼',
    '🄽', '🄾', '🄿', '🅀', '🅁', '🅂', '🅃', '🅄', '🅅', '🅆', '🅇', '🅈', '🅉',
  ],
  lower: [
    '🄰', '🄱', '🄲', '🄳', '🄴', '🄵', '🄶', '🄷', '🄸', '🄹', '🄺', '🄻', '🄼',
    '🄽', '🄾', '🄿', '🅀', '🅁', '🅂', '🅃', '🅄', '🅅', '🅆', '🅇', '🅈', '🅉',
  ],
});

const SQUARED_FILLED = buildCharTableMapper({
  upper: [
    '🅰', '🅱', '🅲', '🅳', '🅴', '🅵', '🅶', '🅷', '🅸', '🅹', '🅺', '🅻', '🅼',
    '🅽', '🅾', '🅿', '🆀', '🆁', '🆂', '🆃', '🆄', '🆅', '🆆', '🆇', '🆈', '🆉',
  ],
  lower: [
    '🅰', '🅱', '🅲', '🅳', '🅴', '🅵', '🅶', '🅷', '🅸', '🅹', '🅺', '🅻', '🅼',
    '🅽', '🅾', '🅿', '🆀', '🆁', '🆂', '🆃', '🆄', '🆅', '🆆', '🆇', '🆈', '🆉',
  ],
});

const FULLWIDTH = (text: string) =>
  Array.from(text, (ch) => {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x21 && code <= 0x7e) return String.fromCodePoint(code + 0xfee0);
    if (ch === ' ') return '\u3000';
    return ch;
  }).join('');

const UPSIDE_DOWN_MAP: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ı', j: 'ɾ',
  k: 'ʞ', l: 'ן', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ',
  u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: '𐐒', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: 'פ', H: 'H', I: 'I', J: 'ſ',
  K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Q', R: 'ᴚ', S: 'S', T: '⊥',
  U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'ㄣ', '5': 'ϛ', '6': '9', '7': 'ㄥ', '8': '8', '9': '6', '0': '0',
  '.': '˙', ',': "'", '?': '¿', '!': '¡', '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{',
};

const UPSIDE_DOWN = (text: string) =>
  text
    .split('\n')
    .map((line) =>
      Array.from(line)
        .reverse()
        .map((ch) => UPSIDE_DOWN_MAP[ch] ?? ch)
        .join('')
    )
    .join('\n');

const MIRROR_REVERSE = (text: string) =>
  text
    .split('\n')
    .map((line) => Array.from(line).reverse().join(''))
    .join('\n');

const GLITCH_MARKS = ['\u0300', '\u0301', '\u0302', '\u0303', '\u0307', '\u0308', '\u0323', '\u0336', '\u0337'];

const LIGHT_GLITCH = (text: string) =>
  Array.from(text, (ch, idx) => {
    if (/\s/.test(ch)) return ch;
    const markA = GLITCH_MARKS[(idx * 3 + ch.charCodeAt(0)) % GLITCH_MARKS.length];
    const markB = GLITCH_MARKS[(idx * 5 + ch.charCodeAt(0) + 2) % GLITCH_MARKS.length];
    return `${ch}${markA}${idx % 2 === 0 ? markB : ''}`;
  }).join('');

export const FANCY_FONT_STYLES: FancyFontStyle[] = [
  { id: 'bold-script', name: 'Bold Script', category: 'script', sample: 'Bold Script', transform: SCRIPT_BOLD },
  { id: 'script', name: 'Cursive Script', category: 'script', sample: 'Cursive Script', transform: SCRIPT_REGULAR },
  { id: 'bold-sans', name: 'Bold Sans', category: 'bold-italic', sample: 'Bold Sans', transform: BOLD_SANS },
  { id: 'bold-serif', name: 'Bold Serif', category: 'bold-italic', sample: 'Bold Serif', transform: BOLD_SERIF },
  { id: 'sans-serif', name: 'Clean Sans', category: 'bold-italic', sample: 'Clean Sans', transform: SANS_SERIF },
  { id: 'italic-sans', name: 'Italic Sans', category: 'bold-italic', sample: 'Italic Sans', transform: ITALIC_SANS },
  { id: 'italic-serif', name: 'Italic Serif', category: 'bold-italic', sample: 'Italic Serif', transform: ITALIC_SERIF },
  { id: 'bold-italic-sans', name: 'Bold Italic Sans', category: 'bold-italic', sample: 'Bold Italic Sans', transform: BOLD_ITALIC_SANS },
  { id: 'bold-italic-serif', name: 'Bold Italic Serif', category: 'bold-italic', sample: 'Bold Italic Serif', transform: BOLD_ITALIC_SERIF },
  { id: 'double-struck', name: 'Double-Struck', category: 'bold-italic', sample: 'Double-Struck', transform: DOUBLE_STRUCK },
  { id: 'monospace', name: 'Monospace', category: 'bold-italic', sample: 'Monospace', transform: MONOSPACE },
  { id: 'small-caps', name: 'Small Caps', category: 'bold-italic', sample: 'Small Caps', transform: SMALL_CAPS },
  { id: 'tiny-superscript', name: 'Tiny Superscript', category: 'bold-italic', sample: 'Tiny Text', transform: TINY_SUPERSCRIPT },
  { id: 'alternating-bold', name: 'Alternating Bold', category: 'bold-italic', sample: 'Alternating Bold', transform: ALTERNATING_BOLD },
  { id: 'fraktur-bold', name: 'Bold Gothic', category: 'gothic', sample: 'Bold Gothic', transform: FRAKTUR_BOLD },
  { id: 'fraktur', name: 'Gothic Fraktur', category: 'gothic', sample: 'Gothic Fraktur', transform: FRAKTUR_REGULAR },
  { id: 'circled', name: 'Bubble Circled', category: 'enclosed', sample: 'Bubble', transform: CIRCLED },
  { id: 'circled-filled', name: 'Filled Bubble', category: 'enclosed', sample: 'Filled', transform: CIRCLED_FILLED },
  { id: 'squared', name: 'Squared', category: 'enclosed', sample: 'Squared', transform: SQUARED },
  { id: 'squared-filled', name: 'Block Square', category: 'enclosed', sample: 'Blocks', transform: SQUARED_FILLED },
  { id: 'parenthesized', name: 'Parenthesized', category: 'enclosed', sample: 'Parens', transform: PARENTHESIZED },
  { id: 'boxed-brackets', name: 'Bracketed', category: 'enclosed', sample: 'Boxed', transform: BOXED_BRACKETS },
  { id: 'fullwidth', name: 'Aesthetic Wide', category: 'enclosed', sample: 'Vaporwave', transform: FULLWIDTH },
  { id: 'strikethrough', name: 'Strikethrough', category: 'decorated', sample: 'Strikethrough', transform: buildCombiningMapper('\u0336') },
  { id: 'slash', name: 'Diagonal Slash', category: 'decorated', sample: 'Diagonal Slash', transform: buildCombiningMapper('\u0338') },
  { id: 'underline', name: 'Underline', category: 'decorated', sample: 'Underline', transform: buildCombiningMapper('\u0332') },
  { id: 'double-underline', name: 'Double Underline', category: 'decorated', sample: 'Double Underline', transform: buildCombiningMapper('\u0333') },
  { id: 'overline', name: 'Overline', category: 'decorated', sample: 'Overline', transform: buildCombiningMapper('\u0305') },
  { id: 'wavy-underline', name: 'Wavy Underline', category: 'decorated', sample: 'Wavy Underline', transform: buildCombiningMapper('\u0330') },
  { id: 'dot-above', name: 'Dot Above', category: 'decorated', sample: 'Dot Above', transform: buildCombiningMapper('\u0307') },
  { id: 'ring-above', name: 'Ring Above', category: 'decorated', sample: 'Ring Above', transform: buildCombiningMapper('\u030a') },
  { id: 'tilde-overlay', name: 'Tilde Strike', category: 'decorated', sample: 'Tilde Strike', transform: buildCombiningMapper('\u0334') },
  { id: 'arrow-below', name: 'Arrow Below', category: 'decorated', sample: 'Arrow Below', transform: buildCombiningMapper('\u034e') },
  { id: 'upside-down', name: 'Upside Down', category: 'fun', sample: 'Upside Down', transform: UPSIDE_DOWN },
  { id: 'reverse', name: 'Backward Text', category: 'fun', sample: 'Backward Text', transform: MIRROR_REVERSE },
  { id: 'glitch', name: 'Light Glitch', category: 'fun', sample: 'Light Glitch', transform: LIGHT_GLITCH },
  { id: 'glitch-medium', name: 'Medium Glitch', category: 'fun', sample: 'Glitch Mode', transform: MEDIUM_GLITCH },
];

export interface ApplyFancyFontOptions {
  frameId?: string;
  wideSpacing?: boolean;
  separatorId?: string;
  overlayId?: string;
  inputCase?: FancyFontCaseMode;
  customPrefix?: string;
  customSuffix?: string;
  framePerLine?: boolean;
}

function applyInputCase(text: string, mode: FancyFontCaseMode): string {
  if (mode === 'upper') return text.toUpperCase();
  if (mode === 'lower') return text.toLowerCase();
  if (mode === 'title') {
    return text.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
  }
  return text;
}

function splitGraphemeClusters(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(seg.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

function applySeparator(text: string, token: string): string {
  if (!token) return text;
  const isWhitespace = /^\s+$/.test(token);
  return text
    .split('\n')
    .map((line) => {
      const chars = splitGraphemeClusters(line);
      if (isWhitespace) return chars.join(token);
      let out = '';
      for (let i = 0; i < chars.length; i++) {
        out += chars[i];
        const curSpace = /\s/.test(chars[i]);
        const nextSpace = i + 1 >= chars.length || /\s/.test(chars[i + 1]);
        if (!curSpace && !nextSpace) out += token;
      }
      return out;
    })
    .join('\n');
}

export function applyFancyFont(
  text: string,
  style: FancyFontStyle,
  options?: ApplyFancyFontOptions
): string {
  const cased = applyInputCase(text, options?.inputCase ?? 'as-is');
  let result = style.transform(cased);

  const overlay = FANCY_FONT_OVERLAYS.find((o) => o.id === options?.overlayId);
  if (overlay && overlay.mark) {
    result = Array.from(result, (ch) => (/\s/.test(ch) ? ch : `${ch}${overlay.mark}`)).join('');
  }

  const sep =
    FANCY_FONT_SEPARATORS.find((s) => s.id === options?.separatorId)?.token ??
    (options?.wideSpacing ? ' ' : '');
  if (sep) {
    result = applySeparator(result, sep);
  }

  const frame = FANCY_FONT_FRAMES.find((f) => f.id === options?.frameId);
  const framePre = frame && frame.id !== 'none' ? frame.prefix : '';
  const frameSuf = frame && frame.id !== 'none' ? frame.suffix : '';
  const prefix = `${options?.customPrefix ?? ''}${framePre}`;
  const suffix = `${frameSuf}${options?.customSuffix ?? ''}`;

  if ((!prefix && !suffix) || !result.trim()) return result;
  if (options?.framePerLine) {
    return result
      .split('\n')
      .map((line) => (line.trim() ? `${prefix}${line}${suffix}` : line))
      .join('\n');
  }
  return `${prefix}${result}${suffix}`;
}
