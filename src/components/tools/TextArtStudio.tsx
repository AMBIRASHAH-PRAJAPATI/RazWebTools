import { useEffect, useMemo, useRef, useState } from 'react';
import { captureEvent } from '@/lib/posthog';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  RotateCcw,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CustomizeToggle } from '@/components/ui/collapsible';
import { ColorPicker } from '@/components/ui/color-picker';
import { SegmentedControl } from '@/components/ui/segmented';
import { AppSelect } from '@/components/ui/select';
import { SliderField } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { ActionTooltip } from '@/components/ui/tooltip';
import { downloadBlob } from '@/lib/imageUtils';
import { useIsMobile } from '@/lib/useIsMobile';
import {
  TEXT_ART_EFFECTS,
  TEXT_ART_FONTS,
  TEXT_ART_PRESETS,
  TEXT_ART_SIZES,
  TEXT_ART_SWATCHES,
  buildTextArtSvg,
  createDefaultTextArtConfig,
  renderTextArtCanvas,
  type TextArtAlign,
  type TextArtCaseMode,
  type TextArtConfig,
  type TextArtEffectId,
  type TextArtFillMode,
  type TextArtFontId,
  type TextArtPreset,
} from '@/lib/textArtRenderer';

export interface TextArtStudioProps {
  modeSlot?: React.ReactNode;
}

const TextArtStudio = ({ modeSlot }: TextArtStudioProps) => {
  const isMobile = useIsMobile();
  const [config, setConfig] = useState<TextArtConfig>(() => createDefaultTextArtConfig());
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [copiedPng, setCopiedPng] = useState(false);
  const [fontsReadyTick, setFontsReadyTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const showMobileEditor = isMobile && customizeOpen;

  // Lock page scroll and allow Escape while mobile split-screen editor is open.
  useEffect(() => {
    if (!showMobileEditor) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCustomizeOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showMobileEditor]);

  // Re-render once self-hosted webfonts finish loading so canvas uses true glyphs.
  useEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled) setFontsReadyTick((t) => t + 1);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const raf = window.requestAnimationFrame(() => {
      renderTextArtCanvas(canvas, config);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [config, fontsReadyTick, showMobileEditor]);

  const activePreset = useMemo(
    () => TEXT_ART_PRESETS.find((p) => p.id === config.presetId) ?? TEXT_ART_PRESETS[0],
    [config.presetId]
  );

  const activeSize = useMemo(
    () => TEXT_ART_SIZES.find((s) => s.id === config.sizeId) ?? TEXT_ART_SIZES[0],
    [config.sizeId]
  );

  const defaultCfg = useMemo(() => createDefaultTextArtConfig(), []);
  const isModified =
    config.presetId !== defaultCfg.presetId ||
    config.fontId !== defaultCfg.fontId ||
    config.fillMode !== defaultCfg.fillMode ||
    config.color1 !== defaultCfg.color1 ||
    config.color2 !== defaultCfg.color2 ||
    config.bgColor !== defaultCfg.bgColor ||
    config.bgTransparent !== defaultCfg.bgTransparent ||
    config.strokeWidth !== defaultCfg.strokeWidth ||
    config.effect !== defaultCfg.effect ||
    config.effectDepth !== defaultCfg.effectDepth ||
    config.fontSize !== defaultCfg.fontSize ||
    config.letterSpacing !== defaultCfg.letterSpacing ||
    config.lineHeight !== defaultCfg.lineHeight ||
    config.align !== defaultCfg.align ||
    config.textCase !== defaultCfg.textCase ||
    config.grain !== defaultCfg.grain ||
    config.sizeId !== defaultCfg.sizeId;

  const update = <K extends keyof TextArtConfig>(key: K, value: TextArtConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (preset: TextArtPreset) => {
    setConfig((prev) => ({
      ...prev,
      presetId: preset.id,
      gradientStops: undefined,
      ...preset.config,
    }));
  };

  const handleReset = () => {
    setConfig(createDefaultTextArtConfig());
    setCustomizeOpen(false);
  };

  const exportFilenameBase = () => {
    const slug = config.text
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    return slug || 'styled-type';
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderTextArtCanvas(canvas, config);
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not export PNG in this browser.');
        return;
      }
      downloadBlob(blob, `${exportFilenameBase()}-${config.presetId}.png`);
      toast.success('PNG downloaded');
    }, 'image/png');
  };

  const handleCopyPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
      toast.error('Image copy is unavailable here. Download PNG instead.');
      return;
    }
    renderTextArtCanvas(canvas, config);
    canvas.toBlob(async (blob) => {
      if (!blob) {
        toast.error('Could not create PNG image.');
        return;
      }
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        captureEvent('tool_output_copied', { format: 'png' });
        setCopiedPng(true);
        toast.success('Copied PNG to clipboard');
        window.setTimeout(() => setCopiedPng(false), 1800);
      } catch {
        toast.error('Clipboard blocked image copy. Download PNG instead.');
      }
    }, 'image/png');
  };

  const handleDownloadSvg = () => {
    const svg = buildTextArtSvg(config);
    downloadBlob(
      new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
      `${exportFilenameBase()}-${config.presetId}.svg`
    );
    toast.success('SVG downloaded');
  };

  const canvasBoxStyle = config.bgTransparent
    ? {
        backgroundImage:
          'linear-gradient(45deg, rgba(148,163,184,0.18) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.18) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.18) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.18) 75%)',
        backgroundSize: '20px 20px',
        backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
      }
    : undefined;

  const controlsBody = (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-1 gap-3 pb-3 border-b border-border-subtle">
        <div className="space-y-1">
          <label htmlFor="text-art-font" className="text-xs font-medium text-foreground block">
            Font family
          </label>
          <AppSelect
            id="text-art-font"
            ariaLabel="Font family"
            size="sm"
            value={config.fontId}
            onValueChange={(v) => update('fontId', v as TextArtFontId)}
            className="w-full"
            options={TEXT_ART_FONTS.map((f) => ({ value: f.id, label: f.label }))}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="text-art-effect" className="text-xs font-medium text-foreground block">
            Text effect
          </label>
          <AppSelect
            id="text-art-effect"
            ariaLabel="Text effect"
            size="sm"
            value={config.effect}
            onValueChange={(v) => update('effect', v as TextArtEffectId)}
            className="w-full"
            options={TEXT_ART_EFFECTS.map((e) => ({ value: e.id, label: e.label }))}
          />
        </div>

        <div className="col-span-2 md:col-span-1 space-y-1">
          <label htmlFor="text-art-size" className="text-xs font-medium text-foreground block">
            Export size
          </label>
          <AppSelect
            id="text-art-size"
            ariaLabel="Export size"
            size="sm"
            mono
            value={config.sizeId}
            onValueChange={(v) => update('sizeId', v)}
            className="w-full"
            options={TEXT_ART_SIZES.map((s) => ({
              value: s.id,
              label: s.label,
              hint: s.hint,
            }))}
          />
        </div>
      </div>

      <div className="space-y-3 pb-3 border-b border-border-subtle">
        <div className="space-y-1.5">
          <SliderField
            id="text-art-stroke"
            label="Outline width"
            value={config.strokeWidth}
            min={0}
            max={16}
            step={1}
            unit=" px"
            onValueChange={(v) => update('strokeWidth', v)}
          />
          <div className="flex items-center gap-2">
            <ColorPicker
              ariaLabel="Outline color"
              value={config.strokeColor}
              swatches={TEXT_ART_SWATCHES}
              onValueChange={(hex) => update('strokeColor', hex)}
            />
            <span className="text-xs text-foreground-secondary">Outline color</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <SliderField
            id="text-art-depth"
            label="Effect depth"
            value={config.effectDepth}
            min={0}
            max={20}
            step={1}
            onValueChange={(v) => update('effectDepth', v)}
            disabled={config.effect === 'none' || config.effect === 'outline'}
          />
          <div className="flex items-center gap-2">
            <ColorPicker
              ariaLabel="Effect color"
              value={config.effectColor}
              swatches={TEXT_ART_SWATCHES}
              disabled={config.effect === 'none'}
              onValueChange={(hex) => update('effectColor', hex)}
            />
            <span className="text-xs text-foreground-secondary">Effect color</span>
          </div>
        </div>
      </div>

      <div className="space-y-2.5 pb-3 border-b border-border-subtle">
        <SliderField
          id="text-art-font-size"
          label="Font size"
          value={config.fontSize}
          min={48}
          max={240}
          step={2}
          unit=" px"
          onValueChange={(v) => update('fontSize', v)}
        />
        <SliderField
          id="text-art-tracking"
          label="Letter spacing"
          value={config.letterSpacing}
          min={-8}
          max={32}
          step={1}
          unit=" px"
          onValueChange={(v) => update('letterSpacing', v)}
        />
        <SliderField
          id="text-art-leading"
          label="Line height"
          value={config.lineHeight}
          min={0.85}
          max={1.6}
          step={0.02}
          formatValue={(v) => v.toFixed(2)}
          onValueChange={(v) => update('lineHeight', v)}
        />
        <SliderField
          id="text-art-angle"
          label="Gradient angle"
          value={config.gradientAngle}
          min={0}
          max={360}
          step={5}
          unit="°"
          disabled={config.fillMode !== 'gradient'}
          onValueChange={(v) => update('gradientAngle', v)}
        />
      </div>

      <div className="space-y-2.5 pb-3 border-b border-border-subtle">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-foreground">Align</span>
          <SegmentedControl
            value={config.align}
            ariaLabel="Text alignment"
            size="sm"
            onValueChange={(v) => update('align', v as TextArtAlign)}
            options={[
              { value: 'left', label: 'Left' },
              { value: 'center', label: 'Center' },
              { value: 'right', label: 'Right' },
            ]}
          />
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-foreground block">Case</span>
          <SegmentedControl
            value={config.textCase}
            ariaLabel="Text letter case"
            size="sm"
            onValueChange={(v) => update('textCase', v as TextArtCaseMode)}
            options={[
              { value: 'as-is', label: 'As typed' },
              { value: 'upper', label: 'UPPER' },
              { value: 'lower', label: 'lower' },
              { value: 'title', label: 'Title' },
            ]}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 min-h-[36px]">
        <label htmlFor="text-art-grain" className="text-xs font-medium text-foreground cursor-pointer">
          Subtle film grain texture
        </label>
        <Switch
          id="text-art-grain"
          checked={config.grain}
          disabled={config.bgTransparent}
          onCheckedChange={(checked) => update('grain', checked)}
        />
      </div>
    </div>
  );

  return (
    <div className="relative rounded-xl border border-border-subtle bg-card shadow-[var(--shadow-bench)] divide-y divide-border-subtle">
      {/* Unified Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5 rounded-t-xl">
        <div className="min-w-0 flex-1 sm:flex-initial">
          <p className="truncate font-mono text-xs sm:text-sm font-semibold text-foreground">
            Styled Graphic Studio
          </p>
          <p className="font-mono text-[11px] text-muted-foreground tabular-nums truncate">
            {activePreset.name} · {activeSize.label}
            {config.bgTransparent ? ' · Transparent' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto sm:justify-end">
          <div className="flex items-center gap-1">
            {isModified && (
              <ActionTooltip label="Start over">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Start over"
                  onClick={handleReset}
                  className="text-muted-foreground hover:text-destructive-ink"
                >
                  <RotateCcw className="size-4" />
                </Button>
              </ActionTooltip>
            )}
            <ActionTooltip label={copiedPng ? 'Copied' : 'Copy PNG'}>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Copy styled graphic as PNG"
                onClick={() => void handleCopyPng()}
              >
                {copiedPng ? <Check className="size-4 text-success-ink" /> : <Copy className="size-4" />}
              </Button>
            </ActionTooltip>
            <ActionTooltip label="Download SVG">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Download styled graphic as SVG"
                onClick={handleDownloadSvg}
              >
                <FileCode2 className="size-4" />
              </Button>
            </ActionTooltip>
          </div>

          <CustomizeToggle
            open={customizeOpen}
            onToggle={() => setCustomizeOpen((v) => !v)}
            controlsId="text-art-customize"
            className="ml-auto sm:ml-0"
          />

          <Button
            type="button"
            onClick={handleDownloadPng}
            className="w-full sm:w-auto sm:min-w-[144px]"
          >
            <Download className="size-4" />
            Download PNG
          </Button>
        </div>
      </div>

      {/* Mode Switcher + Display Text */}
      <div className="p-4 sm:p-5 space-y-3">
        {modeSlot}

        <div className="space-y-1.5">
          <label htmlFor="text-art-input" className="text-xs font-semibold text-foreground block">
            Display text
          </label>
          <textarea
            id="text-art-input"
            maxLength={240}
            value={config.text}
            onChange={(e) => update('text', e.target.value)}
            rows={2}
            placeholder="Type one or more lines..."
            className="w-full rounded-lg border border-border-control bg-background px-3 py-2 text-sm sm:text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ph-no-capture"
          />
        </div>
      </div>

      {/* Live Preview + Side-by-Side (Desktop/Tablet) Controls */}
      <div className={!isMobile && customizeOpen ? 'flex flex-col md:flex-row md:items-stretch' : 'block'}>
        {/* Live Canvas Column */}
        <div
          className={`min-w-0 flex-1 divide-y divide-border-subtle ${
            !isMobile && customizeOpen ? 'md:sticky md:top-20 md:self-start' : ''
          }`}
        >
          {!showMobileEditor && (
            <div className="p-3 sm:p-5 bg-surface-sunken/50 flex justify-center">
              <div
                className="relative w-fit max-w-full overflow-hidden rounded-lg border border-border-subtle"
                style={canvasBoxStyle}
              >
                <canvas
                  ref={canvasRef}
                  aria-label={`Live typography preview of ${config.text || 'STUDIO TYPE'}`}
                  className={`block max-w-full w-auto h-auto ph-no-capture ${
                    !isMobile && customizeOpen
                      ? 'max-h-[320px] lg:max-h-[380px]'
                      : 'max-h-[320px] sm:max-h-[360px]'
                  }`}
                />
              </div>
            </div>
          )}

          {/* Quick Color Row */}
          <div className="px-4 py-3.5 sm:px-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-foreground">Fill</span>
                <SegmentedControl
                  value={config.fillMode}
                  ariaLabel="Text fill mode"
                  size="sm"
                  onValueChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      fillMode: v as TextArtFillMode,
                      gradientStops: v === 'gradient' ? prev.gradientStops : undefined,
                    }))
                  }
                  options={[
                    { value: 'solid', label: 'Solid' },
                    { value: 'gradient', label: 'Gradient' },
                  ]}
                />
              </div>

              <div className="flex items-center gap-2.5 min-h-[36px]">
                <label
                  htmlFor="text-art-transparent-bg"
                  className="text-xs font-medium text-foreground cursor-pointer"
                >
                  Transparent background
                </label>
                <Switch
                  id="text-art-transparent-bg"
                  checked={config.bgTransparent}
                  onCheckedChange={(checked) => update('bgTransparent', checked)}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-2 border-t border-border-subtle">
              <div className="flex items-center gap-2">
                <ColorPicker
                  ariaLabel={config.fillMode === 'gradient' ? 'Start color' : 'Text color'}
                  value={config.color1}
                  swatches={TEXT_ART_SWATCHES}
                  onValueChange={(hex) =>
                    setConfig((prev) => ({
                      ...prev,
                      color1: hex,
                      gradientStops: undefined,
                    }))
                  }
                />
                <span className="text-xs text-foreground-secondary">
                  {config.fillMode === 'gradient' ? 'Start color' : 'Text color'}
                </span>
              </div>

              {config.fillMode === 'gradient' && (
                <div className="flex items-center gap-2">
                  <ColorPicker
                    ariaLabel="End color"
                    value={config.color2}
                    swatches={TEXT_ART_SWATCHES}
                    onValueChange={(hex) =>
                      setConfig((prev) => ({
                        ...prev,
                        color2: hex,
                        gradientStops: undefined,
                      }))
                    }
                  />
                  <span className="text-xs text-foreground-secondary">End color</span>
                </div>
              )}

              {!config.bgTransparent && (
                <div className="flex items-center gap-2">
                  <ColorPicker
                    ariaLabel="Background color"
                    value={config.bgColor}
                    swatches={TEXT_ART_SWATCHES}
                    onValueChange={(hex) => update('bgColor', hex)}
                  />
                  <span className="text-xs text-foreground-secondary">Background</span>
                </div>
              )}
            </div>
          </div>

          {/* Style Preset Strip */}
          <div className="px-4 py-3.5 sm:px-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">Style presets</span>
              <span className="text-[11px] font-mono text-muted-foreground">
                {TEXT_ART_PRESETS.length} styles
              </span>
            </div>

            <div
              className={`flex items-stretch gap-2 overflow-x-auto pb-1 sm:grid sm:overflow-visible sm:pb-0 ${
                customizeOpen ? 'sm:grid-cols-4' : 'sm:grid-cols-4 md:grid-cols-6'
              }`}
              role="group"
              aria-label="Typography style presets"
            >
              {TEXT_ART_PRESETS.map((preset) => {
                const active = config.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyPreset(preset)}
                    className={`group shrink-0 w-[100px] sm:w-auto rounded-lg border p-1.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-primary bg-primary-soft/50 ring-1 ring-primary'
                        : 'border-border-subtle bg-card hover:border-border-strong'
                    }`}
                  >
                    <span
                      className="flex h-10 w-full items-center justify-center rounded-md font-display text-base font-extrabold tracking-tight"
                      style={{
                        backgroundColor: preset.previewBg,
                        color: preset.previewColor,
                      }}
                    >
                      Aa
                    </span>
                    <span className="mt-1 block truncate text-[11px] font-medium text-foreground">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Side-by-side Customize Inspector (Desktop & Tablet) */}
        {!isMobile && customizeOpen && (
          <aside
            id="text-art-customize"
            aria-label="Typography controls"
            className="w-full md:w-[300px] lg:w-[340px] shrink-0 border-t md:border-t-0 md:border-l border-border-subtle bg-surface-subtle/30 p-4 sm:p-5 space-y-4 md:rounded-br-xl"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-border-subtle">
              <span className="text-xs font-semibold text-foreground">Typography controls</span>
              <div className="flex items-center gap-1">
                {isModified && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={handleReset}
                    className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset
                  </Button>
                )}
                <button
                  type="button"
                  aria-label="Close typography controls"
                  onClick={() => setCustomizeOpen(false)}
                  className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {controlsBody}
          </aside>
        )}
      </div>

      {/* Instant Split-Screen Mobile Editor: Crisp Live Canvas on Top + Scrollable Controls Below */}
      {showMobileEditor && (
        <div
          id="text-art-customize"
          role="dialog"
          aria-modal="true"
          aria-label="Customize graphic"
          className="fixed inset-0 z-50 flex flex-col bg-background animate-rb-fade-in"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-card px-4 py-2.5 shrink-0">
            <span className="font-display text-sm font-bold text-foreground">
              Customize graphic
            </span>
            <div className="flex items-center gap-1.5">
              {isModified && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleReset}
                  className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={() => setCustomizeOpen(false)}
                className="h-9 px-3.5 text-xs"
              >
                Done
              </Button>
            </div>
          </div>

          <div className="shrink-0 border-b border-border-subtle bg-surface-subtle px-4 py-3 flex justify-center">
            <div
              className="relative w-fit max-w-full overflow-hidden rounded-lg border border-border-subtle"
              style={canvasBoxStyle}
            >
              <canvas
                ref={canvasRef}
                aria-label={`Live typography preview of ${config.text || 'STUDIO TYPE'}`}
                className="block max-w-full max-h-[30dvh] w-auto h-auto ph-no-capture"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            {controlsBody}
          </div>
        </div>
      )}
    </div>
  );
};

export default TextArtStudio;
