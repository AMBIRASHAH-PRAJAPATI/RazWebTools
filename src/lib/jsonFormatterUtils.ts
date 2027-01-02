export type JsonIndentOption = '2' | '4' | 'tab';
export type JsonFormatMode = 'pretty' | 'minify';

export interface JsonStats {
  topLevelType: 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';
  keys: number;
  depth: number;
  itemCount: number;
  inputBytes: number;
}

export type JsonParseResult =
  | { ok: true; value: unknown; stats: JsonStats }
  | { ok: false; message: string; line?: number; column?: number };

export function byteLengthUtf8(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

function getLineColumnFromPosition(text: string, pos: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(text.length, pos));
  const slice = text.slice(0, clamped);
  const lines = slice.split('\n');
  return {
    line: lines.length,
    column: (lines[lines.length - 1]?.length ?? 0) + 1,
  };
}

function extractLineColumn(raw: string, errMessage: string): { line?: number; column?: number } {
  const lineColMatch = errMessage.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (lineColMatch) {
    return {
      line: Number(lineColMatch[1]),
      column: Number(lineColMatch[2]),
    };
  }
  const posMatch = errMessage.match(/position\s+(\d+)/i);
  if (posMatch) {
    return getLineColumnFromPosition(raw, Number(posMatch[1]));
  }
  return {};
}

export function countJsonStats(value: unknown, inputBytes = 0): JsonStats {
  let keys = 0;
  let maxDepth = 0;

  const walk = (node: unknown, level: number) => {
    if (node === null || typeof node !== 'object') return;
    if (level > maxDepth) maxDepth = level;
    if (Array.isArray(node)) {
      for (const item of node) walk(item, level + 1);
      return;
    }
    const entries = Object.entries(node as Record<string, unknown>);
    keys += entries.length;
    for (const [, v] of entries) walk(v, level + 1);
  };

  walk(value, 1);

  const topLevelType: JsonStats['topLevelType'] =
    value === null
      ? 'null'
      : Array.isArray(value)
        ? 'array'
        : typeof value === 'object'
          ? 'object'
          : typeof value === 'string'
            ? 'string'
            : typeof value === 'number'
              ? 'number'
              : 'boolean';

  const itemCount =
    Array.isArray(value)
      ? value.length
      : value !== null && typeof value === 'object'
        ? Object.keys(value as Record<string, unknown>).length
        : 1;

  return {
    topLevelType,
    keys,
    depth: maxDepth,
    itemCount,
    inputBytes,
  };
}

export function parseAndValidateJson(raw: string): JsonParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, message: 'Enter or upload JSON to format and validate.' };
  }
  try {
    const value = JSON.parse(raw) as unknown;
    return {
      ok: true,
      value,
      stats: countJsonStats(value, byteLengthUtf8(raw)),
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Invalid JSON syntax.';
    const { line, column } = extractLineColumn(raw, rawMsg);
    return {
      ok: false,
      message: rawMsg.replace(/\s*\(line\s+\d+\s+column\s+\d+\)/i, '').trim(),
      line,
      column,
    };
  }
}

export function sortJsonKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeysDeep);
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortJsonKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

export function formatJsonValue(
  value: unknown,
  options: { mode: JsonFormatMode; indent: JsonIndentOption; sortKeys: boolean }
): string {
  const normalized = options.sortKeys ? sortJsonKeysDeep(value) : value;
  if (options.mode === 'minify') {
    return JSON.stringify(normalized);
  }
  const space = options.indent === 'tab' ? '\t' : Number(options.indent);
  return JSON.stringify(normalized, null, space);
}
