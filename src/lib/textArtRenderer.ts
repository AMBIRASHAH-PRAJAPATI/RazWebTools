export type TextArtFontId =
  | 'display-grotesk'
  | 'geometric-sans'
  | 'editorial-serif'
  | 'brutalist-heavy'
  | 'classic-script'
  | 'tech-mono';

export type TextArtEffectId =
  | 'none'
  | 'shadow'
  | 'extrude'
  | 'neon'
  | 'outline'
  | 'risograph'
  | 'echo';

export type TextArtFillMode = 'solid' | 'gradient';
export type TextArtAlign = 'left' | 'center' | 'right';
export type TextArtCaseMode = 'as-is' | 'upper' | 'lower' | 'title';

export interface TextArtCanvasSize {
  id: string;
  label: string;
  width: number;
  height: number;
  hint: string;
}

export interface TextArtConfig {
  text: string;
  presetId: string;
  fontId: TextArtFontId;
  fillMode: TextArtFillMode;
  color1: string;
  color2: string;
  gradientStops?: { offset: number; color: string }[];
  gradientAngle: number;
  bgColor: string;
  bgTransparent: boolean;
  strokeWidth: number;
  strokeColor: string;
  effect: TextArtEffectId;
  effectColor: string;
  effectDepth: number;
  fontSize: number;
  letterSpacing: number;
  lineHeight: number;
  align: TextArtAlign;
  textCase: TextArtCaseMode;
  grain: boolean;
  sizeId: string;
}

export interface TextArtPreset {
  id: string;
  name: string;
  category: string;
  previewBg: string;
  previewColor: string;
  config: Partial<TextArtConfig>;
}

export const TEXT_ART_FONTS: { id: TextArtFontId; label: string; family: string; weight: number }[] = [
  {
    id: 'display-grotesk',
    label: 'Display Grotesk',
    family: '"Bricolage Grotesque Variable", "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif',
    weight: 800,
  },
  {
    id: 'geometric-sans',
    label: 'Geometric Sans',
    family: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    weight: 800,
  },
  {
    id: 'editorial-serif',
    label: 'Editorial Serif',
    family: '"Didot", "Bodoni MT", "Iowan Old Style", "Georgia", serif',
    weight: 700,
  },
  {
    id: 'brutalist-heavy',
    label: 'Brutalist Heavy',
    family: '"Impact", "Arial Black", "Bricolage Grotesque Variable", sans-serif',
    weight: 900,
  },
  {
    id: 'classic-script',
    label: 'Classic Script',
    family: '"Snell Roundhand", "Brush Script MT", "Apple Chancery", cursive',
    weight: 700,
  },
  {
    id: 'tech-mono',
    label: 'Tech Mono',
    family: '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace',
    weight: 700,
  },
];

export const TEXT_ART_EFFECTS: { id: TextArtEffectId; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'shadow', label: 'Soft shadow' },
  { id: 'extrude', label: '3D extrude' },
  { id: 'neon', label: 'Neon glow' },
  { id: 'outline', label: 'Outline only' },
  { id: 'risograph', label: 'Risograph offset' },
  { id: 'echo', label: 'Kinetic echo' },
];

export const TEXT_ART_SIZES: TextArtCanvasSize[] = [
  { id: 'banner', label: '1600 × 900', width: 1600, height: 900, hint: 'Banner 16:9' },
  { id: 'social', label: '1200 × 630', width: 1200, height: 630, hint: 'Link card' },
  { id: 'square', label: '1080 × 1080', width: 1080, height: 1080, hint: 'Square post' },
  { id: 'story', label: '1080 × 1920', width: 1080, height: 1920, hint: 'Vertical 9:16' },
  { id: 'hd', label: '1920 × 1080', width: 1920, height: 1080, hint: 'Full HD' },
];

export const TEXT_ART_SWATCHES = [
  '#0a0d12',
  '#f8f5ef',
  '#ffffff',
  '#0d7a5f',
  '#10b981',
  '#38bdf8',
  '#6366f1',
  '#a855f7',
  '#f43f5e',
  '#f97316',
  '#facc15',
  '#d946ef',
  '#e2e8f0',
  '#1e293b',
  '#7c2d12',
];

export const TEXT_ART_PRESETS: TextArtPreset[] = [
  {
    id: 'liquid-chrome',
    name: 'Liquid Chrome',
    category: 'Metallic',
    previewBg: '#0b0e14',
    previewColor: '#e2e8f0',
    config: {
      fontId: 'display-grotesk',
      fillMode: 'gradient',
      color1: '#f8fafc',
      color2: '#64748b',
      gradientStops: [
        { offset: 0, color: '#ffffff' },
        { offset: 0.35, color: '#cbd5e1' },
        { offset: 0.5, color: '#334155' },
        { offset: 0.62, color: '#f8fafc' },
        { offset: 1, color: '#94a3b8' },
      ],
      gradientAngle: 180,
      bgColor: '#0b0e14',
      bgTransparent: false,
      strokeWidth: 4,
      strokeColor: '#1e293b',
      effect: 'shadow',
      effectColor: '#020617',
      effectDepth: 8,
      letterSpacing: -2,
      lineHeight: 0.98,
      textCase: 'upper',
      grain: true,
    },
  },
  {
    id: 'acid-aura',
    name: 'Acid Aura',
    category: 'Gradient',
    previewBg: '#0f1020',
    previewColor: '#a3e635',
    config: {
      fontId: 'display-grotesk',
      fillMode: 'gradient',
      color1: '#a3e635',
      color2: '#a855f7',
      gradientStops: [
        { offset: 0, color: '#bef264' },
        { offset: 0.48, color: '#22d3ee' },
        { offset: 1, color: '#c084fc' },
      ],
      gradientAngle: 125,
      bgColor: '#0f1020',
      bgTransparent: false,
      strokeWidth: 0,
      strokeColor: '#000000',
      effect: 'neon',
      effectColor: '#22d3ee',
      effectDepth: 10,
      letterSpacing: -2,
      lineHeight: 1.0,
      textCase: 'as-is',
      grain: true,
    },
  },
  {
    id: 'retro-3d',
    name: 'Retro 3D',
    category: '3D',
    previewBg: '#f6efe2',
    previewColor: '#f59e0b',
    config: {
      fontId: 'brutalist-heavy',
      fillMode: 'solid',
      color1: '#fbbf24',
      color2: '#ea580c',
      gradientStops: undefined,
      gradientAngle: 135,
      bgColor: '#f6efe2',
      bgTransparent: false,
      strokeWidth: 6,
      strokeColor: '#431407',
      effect: 'extrude',
      effectColor: '#c2410c',
      effectDepth: 14,
      letterSpacing: 1,
      lineHeight: 0.96,
      textCase: 'upper',
      grain: true,
    },
  },
  {
    id: 'neon-tube',
    name: 'Neon Tube',
    category: 'Glow',
    previewBg: '#09091a',
    previewColor: '#f472b6',
    config: {
      fontId: 'geometric-sans',
      fillMode: 'solid',
      color1: '#fdf2f8',
      color2: '#f472b6',
      gradientStops: undefined,
      gradientAngle: 90,
      bgColor: '#09091a',
      bgTransparent: false,
      strokeWidth: 3,
      strokeColor: '#ec4899',
      effect: 'neon',
      effectColor: '#ec4899',
      effectDepth: 16,
      letterSpacing: 4,
      lineHeight: 1.05,
      textCase: 'upper',
      grain: false,
    },
  },
  {
    id: 'editorial-serif',
    name: 'Editorial Gold',
    category: 'Serif',
    previewBg: '#141311',
    previewColor: '#e9cfa0',
    config: {
      fontId: 'editorial-serif',
      fillMode: 'gradient',
      color1: '#f5e6c8',
      color2: '#b88a44',
      gradientStops: [
        { offset: 0, color: '#fff7e6' },
        { offset: 0.55, color: '#d8b473' },
        { offset: 1, color: '#9a6f2e' },
      ],
      gradientAngle: 160,
      bgColor: '#141311',
      bgTransparent: false,
      strokeWidth: 0,
      strokeColor: '#000000',
      effect: 'shadow',
      effectColor: '#000000',
      effectDepth: 8,
      letterSpacing: 2,
      lineHeight: 1.02,
      textCase: 'title',
      grain: true,
    },
  },
  {
    id: 'brutalist-wire',
    name: 'Wireframe',
    category: 'Outline',
    previewBg: '#111111',
    previewColor: '#ffffff',
    config: {
      fontId: 'brutalist-heavy',
      fillMode: 'solid',
      color1: '#f4f4f5',
      color2: '#a1a1aa',
      gradientStops: undefined,
      gradientAngle: 90,
      bgColor: '#111111',
      bgTransparent: false,
      strokeWidth: 5,
      strokeColor: '#f4f4f5',
      effect: 'outline',
      effectColor: '#f4f4f5',
      effectDepth: 6,
      letterSpacing: 3,
      lineHeight: 0.96,
      textCase: 'upper',
      grain: false,
    },
  },
  {
    id: 'kinetic-echo',
    name: 'Kinetic Echo',
    category: 'Layered',
    previewBg: '#0c1614',
    previewColor: '#34d399',
    config: {
      fontId: 'display-grotesk',
      fillMode: 'solid',
      color1: '#ecfdf5',
      color2: '#10b981',
      gradientStops: undefined,
      gradientAngle: 135,
      bgColor: '#0c1614',
      bgTransparent: false,
      strokeWidth: 3,
      strokeColor: '#10b981',
      effect: 'echo',
      effectColor: '#10b981',
      effectDepth: 12,
      letterSpacing: -1,
      lineHeight: 0.96,
      textCase: 'upper',
      grain: false,
    },
  },
  {
    id: 'risograph',
    name: 'Riso Duotone',
    category: 'Print',
    previewBg: '#f4f1ea',
    previewColor: '#e11d48',
    config: {
      fontId: 'display-grotesk',
      fillMode: 'solid',
      color1: '#e11d48',
      color2: '#1d4ed8',
      gradientStops: undefined,
      gradientAngle: 0,
      bgColor: '#f4f1ea',
      bgTransparent: false,
      strokeWidth: 0,
      strokeColor: '#1d4ed8',
      effect: 'risograph',
      effectColor: '#1d4ed8',
      effectDepth: 10,
      letterSpacing: -2,
      lineHeight: 0.98,
      textCase: 'upper',
      grain: true,
    },
  },
  {
    id: 'holographic',
    name: 'Holographic',
    category: 'Iridescent',
    previewBg: '#161321',
    previewColor: '#f9a8d4',
    config: {
      fontId: 'display-grotesk',
      fillMode: 'gradient',
      color1: '#f9a8d4',
      color2: '#67e8f9',
      gradientStops: [
        { offset: 0, color: '#fda4af' },
        { offset: 0.28, color: '#fde68a' },
        { offset: 0.56, color: '#86efac' },
        { offset: 0.8, color: '#67e8f9' },
        { offset: 1, color: '#c4b5fd' },
      ],
      gradientAngle: 110,
      bgColor: '#161321',
      bgTransparent: false,
      strokeWidth: 0,
      strokeColor: '#ffffff',
      effect: 'shadow',
      effectColor: '#a855f7',
      effectDepth: 10,
      letterSpacing: -1,
      lineHeight: 1.0,
      textCase: 'as-is',
      grain: true,
    },
  },
  {
    id: 'sunset-synth',
    name: 'Sunset Synth',
    category: 'Retro',
    previewBg: '#1a0b2e',
    previewColor: '#fb7185',
    config: {
      fontId: 'classic-script',
      fillMode: 'gradient',
      color1: '#fde047',
      color2: '#f43f5e',
      gradientStops: [
        { offset: 0, color: '#fef08a' },
        { offset: 0.5, color: '#fb923c' },
        { offset: 1, color: '#ec4899' },
      ],
      gradientAngle: 180,
      bgColor: '#1a0b2e',
      bgTransparent: false,
      strokeWidth: 5,
      strokeColor: '#2e1065',
      effect: 'neon',
      effectColor: '#f43f5e',
      effectDepth: 12,
      letterSpacing: 1,
      lineHeight: 1.08,
      textCase: 'as-is',
      grain: false,
    },
  },
  {
    id: 'sticker-pop',
    name: 'Sticker Pop',
    category: 'Bold',
    previewBg: '#0d7a5f',
    previewColor: '#ffffff',
    config: {
      fontId: 'display-grotesk',
      fillMode: 'solid',
      color1: '#fef08a',
      color2: '#facc15',
      gradientStops: undefined,
      gradientAngle: 135,
      bgColor: '#0d7a5f',
      bgTransparent: false,
      strokeWidth: 14,
      strokeColor: '#ffffff',
      effect: 'extrude',
      effectColor: '#064e3b',
      effectDepth: 10,
      letterSpacing: 0,
      lineHeight: 1.04,
      textCase: 'upper',
      grain: false,
    },
  },
  {
    id: 'cyber-mono',
    name: 'Cyber Mono',
    category: 'Tech',
    previewBg: '#050806',
    previewColor: '#4ade80',
    config: {
      fontId: 'tech-mono',
      fillMode: 'solid',
      color1: '#4ade80',
      color2: '#22d3ee',
      gradientStops: undefined,
      gradientAngle: 90,
      bgColor: '#050806',
      bgTransparent: false,
      strokeWidth: 0,
      strokeColor: '#166534',
      effect: 'neon',
      effectColor: '#22c55e',
      effectDepth: 10,
      letterSpacing: 4,
      lineHeight: 1.08,
      textCase: 'upper',
      grain: true,
    },
  },
];

export function createDefaultTextArtConfig(): TextArtConfig {
  const first = TEXT_ART_PRESETS[0];
  return {
    text: 'STUDIO\nTYPE',
    presetId: first.id,
    fontId: 'display-grotesk',
    fillMode: 'gradient',
    color1: '#f8fafc',
    color2: '#64748b',
    gradientStops: first.config.gradientStops,
    gradientAngle: 180,
    bgColor: '#0b0e14',
    bgTransparent: false,
    strokeWidth: 4,
    strokeColor: '#1e293b',
    effect: 'shadow',
    effectColor: '#38bdf8',
    effectDepth: 12,
    fontSize: 156,
    letterSpacing: -2,
    lineHeight: 0.98,
    align: 'center',
    textCase: 'upper',
    grain: true,
    sizeId: 'banner',
    ...first.config,
  };
}

export function applyTextArtCase(text: string, mode: TextArtCaseMode): string {
  if (mode === 'upper') return text.toUpperCase();
  if (mode === 'lower') return text.toLowerCase();
  if (mode === 'title') {
    return text.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
  }
  return text;
}

export function getGradientCoords(
  width: number,
  height: number,
  angleDeg: number
): { x0: number; y0: number; x1: number; y1: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const half = Math.sqrt(width * width + height * height) / 2;
  const cx = width / 2;
  const cy = height / 2;
  return {
    x0: cx - dx * half,
    y0: cy - dy * half,
    x1: cx + dx * half,
    y1: cy + dy * half,
  };
}

function resolveStops(config: TextArtConfig): { offset: number; color: string }[] {
  if (config.gradientStops && config.gradientStops.length >= 2) {
    return config.gradientStops;
  }
  return [
    { offset: 0, color: config.color1 },
    { offset: 1, color: config.color2 },
  ];
}

function resolveCanvasSize(sizeId: string): TextArtCanvasSize {
  return TEXT_ART_SIZES.find((s) => s.id === sizeId) ?? TEXT_ART_SIZES[0];
}

function resolveFont(fontId: TextArtFontId) {
  return TEXT_ART_FONTS.find((f) => f.id === fontId) ?? TEXT_ART_FONTS[0];
}

let cachedGrainCanvas: HTMLCanvasElement | null = null;
function getGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  if (!cachedGrainCanvas) {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const g = c.getContext('2d');
    if (g) {
      const img = g.createImageData(160, 160);
      let seed = 1337;
      for (let i = 0; i < img.data.length; i += 4) {
        seed = (seed * 16807) % 2147483647;
        const val = (seed % 256);
        img.data[i] = val;
        img.data[i + 1] = val;
        img.data[i + 2] = val;
        img.data[i + 3] = 18;
      }
      g.putImageData(img, 0, 0);
    }
    cachedGrainCanvas = c;
  }
  return ctx.createPattern(cachedGrainCanvas, 'repeat');
}

function drawSpacedLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  x: number,
  y: number,
  spacing: number,
  align: TextArtAlign,
  mode: 'fill' | 'stroke'
) {
  const chars = Array.from(line);
  if (chars.length === 0) return;

  if (spacing === 0) {
    ctx.textAlign = align;
    if (mode === 'stroke') ctx.strokeText(line, x, y);
    else ctx.fillText(line, x, y);
    return;
  }

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + spacing * (chars.length - 1);
  let cursorX = x;
  if (align === 'center') cursorX = x - totalWidth / 2;
  else if (align === 'right') cursorX = x - totalWidth;

  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    if (mode === 'stroke') ctx.strokeText(chars[i], cursorX, y);
    else ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + spacing;
  }
}

export function renderTextArtCanvas(
  canvas: HTMLCanvasElement,
  config: TextArtConfig
): void {
  const size = resolveCanvasSize(config.sizeId);
  canvas.width = size.width;
  canvas.height = size.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, size.width, size.height);

  if (!config.bgTransparent) {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, size.width, size.height);
  }

  const font = resolveFont(config.fontId);
  const prepared = applyTextArtCase(config.text || 'STUDIO TYPE', config.textCase);
  const lines = prepared.split(/\r\n|\r|\n/);

  const scaleFactor = Math.min(size.width / 1600, size.height / 900);
  const fontSize = Math.max(24, Math.round(config.fontSize * Math.max(0.75, scaleFactor)));
  const spacing = config.letterSpacing * Math.max(0.75, scaleFactor);
  const strokeW = config.strokeWidth * Math.max(0.75, scaleFactor);
  const depth = Math.max(0, Math.round(config.effectDepth * Math.max(0.75, scaleFactor)));

  ctx.font = `${font.weight} ${fontSize}px ${font.family}`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const lineStep = fontSize * config.lineHeight;
  const totalHeight = lineStep * (lines.length - 1);
  const startY = size.height / 2 - totalHeight / 2;
  const padX = size.width * 0.08;
  const anchorX =
    config.align === 'left' ? padX : config.align === 'right' ? size.width - padX : size.width / 2;

  let fillStyle: string | CanvasGradient = config.color1;
  if (config.fillMode === 'gradient') {
    const textBoxH = Math.max(fontSize * 1.15, totalHeight + fontSize * 1.15);
    const textBoxW = Math.max(size.width * 0.5, fontSize * 4);
    const coords = getGradientCoords(textBoxW, textBoxH, config.gradientAngle);
    const cx = size.width / 2;
    const cy = size.height / 2;
    const grad = ctx.createLinearGradient(
      cx + (coords.x0 - textBoxW / 2),
      cy + (coords.y0 - textBoxH / 2),
      cx + (coords.x1 - textBoxW / 2),
      cy + (coords.y1 - textBoxH / 2)
    );
    for (const stop of resolveStops(config)) {
      grad.addColorStop(stop.offset, stop.color);
    }
    fillStyle = grad;
  }

  // Effect passes behind primary text
  if (config.effect === 'extrude' && depth > 0) {
    ctx.save();
    ctx.fillStyle = config.effectColor;
    ctx.strokeStyle = config.effectColor;
    ctx.lineWidth = strokeW;
    for (let d = depth; d >= 1; d--) {
      lines.forEach((line, idx) => {
        const y = startY + idx * lineStep;
        if (strokeW > 0) drawSpacedLine(ctx, line, anchorX + d, y + d, spacing, config.align, 'stroke');
        drawSpacedLine(ctx, line, anchorX + d, y + d, spacing, config.align, 'fill');
      });
    }
    ctx.restore();
  } else if (config.effect === 'echo' && depth > 0) {
    ctx.save();
    ctx.strokeStyle = config.effectColor;
    ctx.lineWidth = Math.max(2, strokeW * 0.7);
    const steps = 4;
    for (let s = steps; s >= 1; s--) {
      ctx.globalAlpha = 0.16 + (steps - s) * 0.12;
      const offset = s * Math.max(4, depth * 0.9);
      lines.forEach((line, idx) => {
        drawSpacedLine(ctx, line, anchorX + offset, startY + idx * lineStep + offset * 0.55, spacing, config.align, 'stroke');
      });
    }
    ctx.restore();
  } else if (config.effect === 'risograph' && depth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = config.effectColor;
    lines.forEach((line, idx) => {
      drawSpacedLine(ctx, line, anchorX + depth, startY + idx * lineStep + depth * 0.6, spacing, config.align, 'fill');
    });
    ctx.restore();
  }

  // Primary shadow / glow setup
  ctx.save();
  if (config.effect === 'shadow' && depth > 0) {
    ctx.shadowColor = config.effectColor;
    ctx.shadowBlur = depth * 2.2;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.round(depth * 0.6);
  } else if (config.effect === 'neon' && depth > 0) {
    ctx.shadowColor = config.effectColor;
    ctx.shadowBlur = depth * 2.4;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    // Extra outer glow pass
    ctx.fillStyle = config.effectColor;
    ctx.strokeStyle = config.effectColor;
    ctx.lineWidth = Math.max(2, strokeW);
    lines.forEach((line, idx) => {
      const y = startY + idx * lineStep;
      drawSpacedLine(ctx, line, anchorX, y, spacing, config.align, strokeW > 0 ? 'stroke' : 'fill');
    });
    ctx.shadowBlur = depth * 1.1;
  }

  // Stroke behind fill so letters stay crisp
  if (strokeW > 0) {
    ctx.strokeStyle = config.strokeColor;
    ctx.lineWidth = strokeW * 2;
    lines.forEach((line, idx) => {
      drawSpacedLine(ctx, line, anchorX, startY + idx * lineStep, spacing, config.align, 'stroke');
    });
  }

  // Keep core fill razor sharp inside neon glow
  if (config.effect === 'neon') {
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
  }

  if (config.effect !== 'outline') {
    ctx.fillStyle = fillStyle;
    lines.forEach((line, idx) => {
      drawSpacedLine(ctx, line, anchorX, startY + idx * lineStep, spacing, config.align, 'fill');
    });
  }
  ctx.restore();

  if (config.grain && !config.bgTransparent) {
    const pattern = getGrainPattern(ctx);
    if (pattern) {
      ctx.save();
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, size.width, size.height);
      ctx.restore();
    }
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildTextArtSvg(config: TextArtConfig): string {
  const size = resolveCanvasSize(config.sizeId);
  const font = resolveFont(config.fontId);
  const prepared = applyTextArtCase(config.text || 'STUDIO TYPE', config.textCase);
  const lines = prepared.split(/\r\n|\r|\n/);

  const scaleFactor = Math.min(size.width / 1600, size.height / 900);
  const fontSize = Math.max(24, Math.round(config.fontSize * Math.max(0.75, scaleFactor)));
  const spacing = config.letterSpacing * Math.max(0.75, scaleFactor);
  const strokeW = config.strokeWidth * Math.max(0.75, scaleFactor);
  const depth = Math.max(0, Math.round(config.effectDepth * Math.max(0.75, scaleFactor)));
  const lineStep = fontSize * config.lineHeight;
  const totalHeight = lineStep * (lines.length - 1);
  const startY = size.height / 2 - totalHeight / 2;
  const padX = size.width * 0.08;
  const anchorX =
    config.align === 'left' ? padX : config.align === 'right' ? size.width - padX : size.width / 2;
  const svgAnchor = config.align === 'left' ? 'start' : config.align === 'right' ? 'end' : 'middle';

  const coords = getGradientCoords(size.width, size.height, config.gradientAngle);
  const stopsXml = resolveStops(config)
    .map((s) => `<stop offset="${Math.round(s.offset * 100)}%" stop-color="${escapeXml(s.color)}" />`)
    .join('');

  const fillAttr = config.effect === 'outline' ? 'none' : config.fillMode === 'gradient' ? 'url(#tg)' : escapeXml(config.color1);
  const strokeAttrs =
    strokeW > 0
      ? `stroke="${escapeXml(config.strokeColor)}" stroke-width="${(strokeW * 2).toFixed(1)}" stroke-linejoin="round" paint-order="stroke fill"`
      : '';

  const defsParts: string[] = [];
  if (config.fillMode === 'gradient') {
    defsParts.push(
      `<linearGradient id="tg" gradientUnits="userSpaceOnUse" x1="${coords.x0.toFixed(1)}" y1="${coords.y0.toFixed(1)}" x2="${coords.x1.toFixed(1)}" y2="${coords.y1.toFixed(1)}">${stopsXml}</linearGradient>`
    );
  }
  if ((config.effect === 'shadow' || config.effect === 'neon') && depth > 0) {
    const dy = config.effect === 'shadow' ? (depth * 0.5).toFixed(1) : '0';
    defsParts.push(
      `<filter id="fx" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${Math.max(2, depth * 0.85).toFixed(1)}" flood-color="${escapeXml(config.effectColor)}" flood-opacity="0.9"/></filter>`
    );
  }

  const baseTextAttrs = `font-family="${escapeXml(font.family)}" font-weight="${font.weight}" font-size="${fontSize}" text-anchor="${svgAnchor}" dominant-baseline="central" letter-spacing="${spacing.toFixed(1)}"`;
  const renderLines = (xOff: number, yOff: number, extraAttrs: string) =>
    lines
      .map(
        (line, idx) =>
          `<text x="${(anchorX + xOff).toFixed(1)}" y="${(startY + idx * lineStep + yOff).toFixed(1)}" ${baseTextAttrs} ${extraAttrs}>${escapeXml(line)}</text>`
      )
      .join('');

  const layers: string[] = [];
  if (!config.bgTransparent) {
    layers.push(`<rect width="${size.width}" height="${size.height}" fill="${escapeXml(config.bgColor)}" />`);
  }
  if (config.effect === 'risograph' && depth > 0) {
    layers.push(renderLines(depth, depth * 0.6, `fill="${escapeXml(config.effectColor)}" opacity="0.78"`));
  } else if (config.effect === 'extrude' && depth > 0) {
    layers.push(renderLines(depth, depth, `fill="${escapeXml(config.effectColor)}" stroke="${escapeXml(config.effectColor)}" stroke-width="${strokeW.toFixed(1)}" stroke-linejoin="round"`));
  } else if (config.effect === 'echo' && depth > 0) {
    for (let s = 3; s >= 1; s--) {
      const off = s * Math.max(4, depth * 0.9);
      layers.push(
        renderLines(
          off,
          off * 0.55,
          `fill="none" stroke="${escapeXml(config.effectColor)}" stroke-width="${Math.max(2, strokeW * 0.7).toFixed(1)}" opacity="${(0.18 + (3 - s) * 0.14).toFixed(2)}"`
        )
      );
    }
  }

  const filterAttr = (config.effect === 'shadow' || config.effect === 'neon') && depth > 0 ? 'filter="url(#fx)"' : '';
  layers.push(renderLines(0, 0, `fill="${fillAttr}" ${strokeAttrs} ${filterAttr}`));

  return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size.width} ${size.height}" width="${size.width}" height="${size.height}"><defs>${defsParts.join('')}</defs>${layers.join('')}</svg>`;
}
