export interface TextCountStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  readingMinutes: number;
  speakingMinutes: number;
  topKeywords: { word: string; count: number }[];
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was',
  'one', 'our', 'out', 'has', 'have', 'been', 'from', 'that', 'this', 'with', 'they',
  'will', 'your', 'into', 'more', 'when', 'what', 'which', 'their', 'there', 'about',
  'than', 'them', 'then', 'were', 'would', 'could', 'should', 'some', 'such', 'only',
]);

export function analyzeText(text: string, readingWpm = 200): TextCountStats {
  const characters = Array.from(text).length;
  const charactersNoSpaces = Array.from(text.replace(/\s+/g, '')).length;
  const trimmed = text.trim();

  if (!trimmed) {
    return {
      words: 0,
      characters,
      charactersNoSpaces,
      sentences: 0,
      paragraphs: 0,
      lines: text ? text.split(/\r\n|\r|\n/).length : 0,
      readingMinutes: 0,
      speakingMinutes: 0,
      topKeywords: [],
    };
  }

  const wordTokens = trimmed.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];
  const words = wordTokens.length;
  const sentences = trimmed
    .split(/[.!?]+(?:\s|$)/)
    .map((s) => s.trim())
    .filter(Boolean).length;
  const paragraphs = trimmed
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean).length;
  const lines = text.split(/\r\n|\r|\n/).length;

  const safeWpm = Math.max(80, readingWpm);
  const readingMinutes = words / safeWpm;
  const speakingMinutes = words / 130;

  const freq = new Map<string, number>();
  for (const token of wordTokens) {
    const low = token.toLowerCase();
    if (low.length < 3 || STOP_WORDS.has(low)) continue;
    freq.set(low, (freq.get(low) ?? 0) + 1);
  }
  const topKeywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    lines,
    readingMinutes,
    speakingMinutes,
    topKeywords,
  };
}

export function formatDurationMinutes(minutes: number): string {
  if (minutes <= 0) return '0s';
  const totalSec = Math.max(1, Math.round(minutes * 60));
  if (totalSec < 60) return `${totalSec}s`;
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

export type CaseTransformId =
  | 'sentence'
  | 'upper'
  | 'lower'
  | 'title'
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'constant'
  | 'alternating'
  | 'inverse';

const SMALL_TITLE_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of', 'on', 'or', 'so', 'the', 'to', 'up', 'yet']);

function splitWordsForIdentifier(line: string): string[] {
  return line
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function mapIdentifierLines(text: string, formatLine: (words: string[]) => string): string {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => {
      const words = splitWordsForIdentifier(line);
      return words.length ? formatLine(words) : '';
    })
    .join('\n');
}

export function transformCase(text: string, mode: CaseTransformId): string {
  if (!text) return '';
  switch (mode) {
    case 'upper':
      return text.toUpperCase();
    case 'lower':
      return text.toLowerCase();
    case 'sentence':
      return text
        .toLowerCase()
        .replace(/(^\s*|[.!?]\s+|\n\s*)([a-z])/g, (_, prefix: string, ch: string) => prefix + ch.toUpperCase());
    case 'title':
      return text
        .toLowerCase()
        .replace(/\b([a-z])([a-z']*)/g, (word, first: string, rest: string, offset: number) => {
          const prevChar = offset > 0 ? text[offset - 1] : '';
          const atStart = offset === 0 || /[.!?:\n]/.test(prevChar);
          if (!atStart && SMALL_TITLE_WORDS.has(word)) return word;
          return first.toUpperCase() + rest;
        });
    case 'camel':
      return mapIdentifierLines(text, (words) =>
        words
          .map((w, i) => {
            const low = w.toLowerCase();
            return i === 0 ? low : low.charAt(0).toUpperCase() + low.slice(1);
          })
          .join('')
      );
    case 'pascal':
      return mapIdentifierLines(text, (words) =>
        words
          .map((w) => {
            const low = w.toLowerCase();
            return low.charAt(0).toUpperCase() + low.slice(1);
          })
          .join('')
      );
    case 'snake':
      return mapIdentifierLines(text, (words) => words.map((w) => w.toLowerCase()).join('_'));
    case 'kebab':
      return mapIdentifierLines(text, (words) => words.map((w) => w.toLowerCase()).join('-'));
    case 'constant':
      return mapIdentifierLines(text, (words) => words.map((w) => w.toUpperCase()).join('_'));
    case 'alternating': {
      let toggle = false;
      return Array.from(text, (ch) => {
        if (!/[a-zA-Z]/.test(ch)) return ch;
        const out = toggle ? ch.toUpperCase() : ch.toLowerCase();
        toggle = !toggle;
        return out;
      }).join('');
    }
    case 'inverse':
      return Array.from(text, (ch) =>
        ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()
      ).join('');
  }
}

export type LineSortMode = 'none' | 'az' | 'za' | 'shortest' | 'longest';

export interface CleanLinesOptions {
  dedupe: boolean;
  trim: boolean;
  removeBlank: boolean;
  caseSensitive: boolean;
  keep: 'first' | 'last';
  sort: LineSortMode;
}

export interface CleanLinesResult {
  text: string;
  inputLines: number;
  outputLines: number;
  duplicatesRemoved: number;
  blanksRemoved: number;
}

export function cleanTextLines(raw: string, opts: CleanLinesOptions): CleanLinesResult {
  if (!raw) {
    return { text: '', inputLines: 0, outputLines: 0, duplicatesRemoved: 0, blanksRemoved: 0 };
  }

  let lines = raw.split(/\r\n|\r|\n/);
  const inputLines = lines.length;

  if (opts.trim) {
    lines = lines.map((l) => l.trim());
  }

  let blanksRemoved = 0;
  if (opts.removeBlank) {
    const before = lines.length;
    lines = lines.filter((l) => l.length > 0);
    blanksRemoved = before - lines.length;
  }

  let duplicatesRemoved = 0;
  if (opts.dedupe) {
    const seen = new Set<string>();
    const working = opts.keep === 'last' ? [...lines].reverse() : lines;
    const kept: string[] = [];
    for (const line of working) {
      const key = opts.caseSensitive ? line : line.toLowerCase();
      if (seen.has(key)) {
        duplicatesRemoved += 1;
        continue;
      }
      seen.add(key);
      kept.push(line);
    }
    lines = opts.keep === 'last' ? kept.reverse() : kept;
  }

  if (opts.sort === 'az') {
    lines = [...lines].sort((a, b) => a.localeCompare(b));
  } else if (opts.sort === 'za') {
    lines = [...lines].sort((a, b) => b.localeCompare(a));
  } else if (opts.sort === 'shortest') {
    lines = [...lines].sort((a, b) => a.length - b.length || a.localeCompare(b));
  } else if (opts.sort === 'longest') {
    lines = [...lines].sort((a, b) => b.length - a.length || a.localeCompare(b));
  }

  return {
    text: lines.join('\n'),
    inputLines,
    outputLines: lines.length,
    duplicatesRemoved,
    blanksRemoved,
  };
}
