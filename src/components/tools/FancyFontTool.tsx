import { useEffect, useMemo, useState } from 'react';
import { copyTextToClipboard } from '@/lib/utils';
import {
  AlertTriangle,
  Check,
  Copy,
  RotateCcw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CollapsiblePanel, CustomizeToggle } from '@/components/ui/collapsible';
import { AppDrawer } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented';
import { AppSelect } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { ActionTooltip, HelpTooltip } from '@/components/ui/tooltip';
import TextArtStudio from './TextArtStudio';
import {
  FANCY_FONT_CATEGORIES,
  FANCY_FONT_FRAMES,
  FANCY_FONT_OVERLAYS,
  FANCY_FONT_SEPARATORS,
  FANCY_FONT_STYLES,
  applyFancyFont,
  type FancyFontCaseMode,
  type FancyFontCategory,
} from '@/lib/fancyFonts';
import { useIsMobile } from '@/lib/useIsMobile';

const FAVS_STORAGE_KEY = 'rb-fancy-font-favs';
const SAMPLE_TEXT = 'RazWebTools Studio';

type FilterCategory = 'all' | 'favorites' | FancyFontCategory;

function loadFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

const FancyFontTool = () => {
  const isMobile = useIsMobile();
  const [studioMode, setStudioMode] = useState<'unicode' | 'graphic'>('unicode');
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<FilterCategory>('all');
  const [favorites, setFavorites] = useState<string[]>([]);

  const [frameId, setFrameId] = useState('none');
  const [separatorId, setSeparatorId] = useState('none');
  const [overlayId, setOverlayId] = useState('none');
  const [inputCase, setInputCase] = useState<FancyFontCaseMode>('as-is');
  const [customPrefix, setCustomPrefix] = useState('');
  const [customSuffix, setCustomSuffix] = useState('');
  const [framePerLine, setFramePerLine] = useState(false);

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setFavorites(loadFavorites());
  }, []);

  const persistFavorites = (next: string[]) => {
    setFavorites(next);
    try {
      window.localStorage.setItem(FAVS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or private mode failures.
    }
  };

  const toggleFavorite = (id: string) => {
    const exists = favorites.includes(id);
    const next = exists ? favorites.filter((item) => item !== id) : [id, ...favorites];
    persistFavorites(next);
    toast.success(exists ? 'Removed from favorites' : 'Saved to favorites');
  };

  const modifiedCount =
    (frameId !== 'none' ? 1 : 0) +
    (separatorId !== 'none' ? 1 : 0) +
    (overlayId !== 'none' ? 1 : 0) +
    (inputCase !== 'as-is' ? 1 : 0) +
    (customPrefix ? 1 : 0) +
    (customSuffix ? 1 : 0) +
    (framePerLine ? 1 : 0);

  const hasAnyState = Boolean(inputText || searchQuery || category !== 'all' || modifiedCount > 0);

  const filteredStyles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FANCY_FONT_STYLES.filter((style) => {
      if (category === 'favorites' && !favorites.includes(style.id)) return false;
      if (category !== 'all' && category !== 'favorites' && style.category !== category) {
        return false;
      }
      if (q && !style.name.toLowerCase().includes(q) && !style.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [category, favorites, searchQuery]);

  const handleCopy = async (id: string, value: string, styleName: string) => {
    try {
      await copyTextToClipboard(value);
      setCopiedId(id);
      toast.success(`Copied ${styleName}`);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1600);
    } catch {
      toast.error('Clipboard copy failed in this browser.');
    }
  };

  const resetCustomizations = () => {
    setFrameId('none');
    setSeparatorId('none');
    setOverlayId('none');
    setInputCase('as-is');
    setCustomPrefix('');
    setCustomSuffix('');
    setFramePerLine(false);
  };

  const handleResetAll = () => {
    setInputText('');
    setSearchQuery('');
    setCategory('all');
    resetCustomizations();
    setCustomizeOpen(false);
  };

  const activeFrameLabel = FANCY_FONT_FRAMES.find((f) => f.id === frameId)?.label ?? 'None';
  const activeSepLabel = FANCY_FONT_SEPARATORS.find((s) => s.id === separatorId)?.label ?? 'Normal';
  const activeOverlayLabel = FANCY_FONT_OVERLAYS.find((o) => o.id === overlayId)?.label ?? 'None';

  const customizeFields = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">Style effects</span>
        {modifiedCount > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={resetCustomizations}
            className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-3 border-b border-border-subtle">
        <div className="space-y-1.5">
          <label htmlFor="fancy-frame-select" className="text-xs font-medium text-foreground block">
            Decorative frame
          </label>
          <AppSelect
            id="fancy-frame-select"
            ariaLabel="Decorative frame"
            size="sm"
            value={frameId}
            onValueChange={setFrameId}
            className="w-full"
            options={FANCY_FONT_FRAMES.map((frame) => ({
              value: frame.id,
              label: frame.label,
              group: frame.group,
              hint: frame.id !== 'none' ? `${frame.prefix}Aa${frame.suffix}` : undefined,
            }))}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="fancy-separator-select" className="text-xs font-medium text-foreground block">
            Letter separator
          </label>
          <AppSelect
            id="fancy-separator-select"
            ariaLabel="Letter separator"
            size="sm"
            value={separatorId}
            onValueChange={setSeparatorId}
            className="w-full"
            options={FANCY_FONT_SEPARATORS.map((sep) => ({
              value: sep.id,
              label: sep.label,
              hint: sep.hint,
            }))}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="fancy-overlay-select" className="text-xs font-medium text-foreground block">
            Overlay mark
          </label>
          <AppSelect
            id="fancy-overlay-select"
            ariaLabel="Overlay mark"
            size="sm"
            value={overlayId}
            onValueChange={setOverlayId}
            className="w-full"
            options={FANCY_FONT_OVERLAYS.map((ov) => ({
              value: ov.id,
              label: ov.label,
            }))}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <span className="text-xs font-medium text-foreground">Letter case</span>
        <SegmentedControl
          value={inputCase}
          ariaLabel="Input letter case"
          size="sm"
          onValueChange={(v) => setInputCase(v as FancyFontCaseMode)}
          options={[
            { value: 'as-is', label: 'As typed' },
            { value: 'upper', label: 'UPPER' },
            { value: 'lower', label: 'lower' },
            { value: 'title', label: 'Title' },
          ]}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 pb-3 border-b border-border-subtle">
        <div className="space-y-1.5">
          <label htmlFor="fancy-custom-prefix" className="text-xs font-medium text-foreground block">
            Custom prefix
          </label>
          <Input
            id="fancy-custom-prefix"
            value={customPrefix}
            onChange={(e) => setCustomPrefix(e.target.value)}
            placeholder="e.g. ⚡ "
            maxLength={16}
            className="h-9 text-xs ph-no-capture"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="fancy-custom-suffix" className="text-xs font-medium text-foreground block">
            Custom suffix
          </label>
          <Input
            id="fancy-custom-suffix"
            value={customSuffix}
            onChange={(e) => setCustomSuffix(e.target.value)}
            placeholder="e.g.  ✦"
            maxLength={16}
            className="h-9 text-xs ph-no-capture"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 min-h-[36px]">
        <div className="flex items-center gap-2">
          <label
            htmlFor="fancy-frame-per-line"
            className="text-xs font-medium text-foreground cursor-pointer"
          >
            Frame each line separately
          </label>
          <HelpTooltip
            label="About line-by-line frames"
            text="Wraps every non-empty line in your frame and custom prefix/suffix instead of only the start and end."
          />
        </div>
        <Switch
          id="fancy-frame-per-line"
          checked={framePerLine}
          onCheckedChange={setFramePerLine}
        />
      </div>
    </div>
  );

  const filterOptions: { id: FilterCategory; label: string; count?: number }[] = [
    { id: 'all', label: 'All' },
    { id: 'favorites', label: 'Favorites', count: favorites.length },
    ...FANCY_FONT_CATEGORIES.filter((c) => c.id !== 'all'),
  ];

  const summaryParts = [
    `${filteredStyles.length} ${filteredStyles.length === 1 ? 'style' : 'styles'}`,
    ...(frameId !== 'none' ? [`${activeFrameLabel} frame`] : []),
    ...(separatorId !== 'none' ? [activeSepLabel] : []),
    ...(overlayId !== 'none' ? [activeOverlayLabel] : []),
  ];

  const modeSwitcher = (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle">
      <SegmentedControl
        value={studioMode}
        ariaLabel="Font generator mode"
        size="sm"
        onValueChange={(v) => setStudioMode(v as 'unicode' | 'graphic')}
        options={[
          { value: 'unicode', label: 'Unicode text' },
          { value: 'graphic', label: 'Styled graphic' },
        ]}
      />
      <span className="text-[11px] text-muted-foreground">
        {studioMode === 'unicode'
          ? 'Copy & paste plain text (no color)'
          : 'Color, gradients, 3D & glow · PNG / SVG'}
      </span>
    </div>
  );

  if (studioMode === 'graphic') {
    return (
      <div className="space-y-4">
        <TextArtStudio modeSlot={modeSwitcher} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl border border-border-subtle bg-card shadow-[var(--shadow-bench)] overflow-hidden divide-y divide-border-subtle">
        {/* Unified Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-xs sm:text-sm font-semibold text-foreground">
              Fancy Font Generator
            </p>
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums truncate">
              {summaryParts.join(' · ')}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {hasAnyState && (
              <ActionTooltip label="Start over">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Start over"
                  onClick={handleResetAll}
                  className="text-muted-foreground hover:text-destructive-ink"
                >
                  <RotateCcw className="size-4" />
                </Button>
              </ActionTooltip>
            )}
            <CustomizeToggle
              open={customizeOpen}
              onToggle={() => setCustomizeOpen((v) => !v)}
              controlsId="fancy-fonts-customize"
              modifiedCount={modifiedCount}
            />
          </div>
        </div>

        {!isMobile && (
          <CollapsiblePanel open={customizeOpen} id="fancy-fonts-customize">
            <div className="bg-surface-subtle/40 px-5 py-4 border-b border-border-subtle">
              {customizeFields}
            </div>
          </CollapsiblePanel>
        )}
        {isMobile && (
          <AppDrawer
            open={customizeOpen}
            onOpenChange={setCustomizeOpen}
            title="Customize font style"
            description="Combine frames, letter separators, overlays, case, and custom symbols."
          >
            {customizeFields}
          </AppDrawer>
        )}

        {/* Input & Accessibility Note */}
        <div className="p-4 sm:p-5 space-y-3">
          {modeSwitcher}

          <div className="flex items-center justify-between gap-2">
            <label htmlFor="fancy-fonts-input" className="text-xs font-semibold text-foreground">
              Your text
            </label>
            <div className="flex items-center gap-1.5">
              {!inputText && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setInputText(SAMPLE_TEXT)}
                  className="h-8 px-2 text-xs text-primary-ink hover:text-primary-ink hover:bg-primary-soft"
                >
                  Load sample
                </Button>
              )}
              {inputText && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setInputText('')}
                  className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                  aria-label="Clear text"
                >
                  <X className="size-3.5" />
                </Button>
              )}
            </div>
          </div>

          <textarea
            id="fancy-fonts-input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={2}
            placeholder={`Type or paste text to preview ${FANCY_FONT_STYLES.length} Unicode styles...`}
            className="w-full rounded-lg border border-border-control bg-background px-3 py-2.5 text-sm sm:text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ph-no-capture"
          />

          <p className="inline-flex items-start gap-1.5 text-xs text-warning-ink leading-snug">
            <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
            <span>
              These styles use Unicode symbols, so screen readers may read them differently. Best for bios, captions, and display names rather than body paragraphs.
            </span>
          </p>
        </div>

        {/* Category Filters & Search */}
        <div className="px-4 py-3 sm:px-5 space-y-3 bg-surface-subtle/30">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0" role="group" aria-label="Font categories">
            {filterOptions.map((opt) => {
              const active = category === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(opt.id)}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-primary bg-primary-soft text-primary-ink font-semibold'
                      : 'border-border-subtle bg-card text-foreground-secondary hover:border-border-strong hover:text-foreground'
                  }`}
                >
                  {opt.id === 'favorites' && (
                    <Star className={`size-3 ${active ? 'fill-current' : ''}`} />
                  )}
                  <span>{opt.label}</span>
                  {typeof opt.count === 'number' && opt.count > 0 && (
                    <Badge variant={active ? 'default' : 'secondary'} className="px-1.5 py-0 text-[10px]">
                      {opt.count}
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative max-w-sm">
            <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search styles..."
              aria-label="Search font styles"
              className="pl-9 pr-9"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Rendered Style Rows */}
        {filteredStyles.length === 0 ? (
          <div className="px-4 py-10 sm:px-5 text-center space-y-2">
            <p className="text-sm font-medium text-foreground">
              {category === 'favorites' ? 'No favorite styles saved yet' : 'No matching styles'}
            </p>
            <p className="text-xs text-muted-foreground">
              {category === 'favorites'
                ? 'Tap the star next to any style to keep it handy here.'
                : 'Try clearing your search or switching back to All styles.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border-subtle" aria-label="Font style results">
            {filteredStyles.map((style) => {
              const source = inputText.trim() ? inputText : style.sample;
              const rendered = applyFancyFont(source, style, {
                frameId,
                separatorId,
                overlayId,
                inputCase,
                customPrefix,
                customSuffix,
                framePerLine,
              });
              const isFav = favorites.includes(style.id);
              const isCopied = copiedId === style.id;
              return (
                <li
                  key={style.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3.5 sm:px-5 hover:bg-surface-subtle/40 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="block font-mono text-[11px] font-medium text-muted-foreground">
                      {style.name}
                    </span>
                    <p className="text-lg sm:text-xl leading-relaxed text-foreground break-words select-all whitespace-pre-wrap ph-no-capture">
                      {rendered}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <ActionTooltip label={isFav ? 'Remove favorite' : 'Save favorite'}>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={isFav ? `Remove ${style.name} from favorites` : `Save ${style.name} to favorites`}
                        aria-pressed={isFav}
                        onClick={() => toggleFavorite(style.id)}
                        className={isFav ? 'text-warning-ink' : 'text-muted-foreground hover:text-foreground'}
                      >
                        <Star className={`size-4 ${isFav ? 'fill-current' : ''}`} />
                      </Button>
                    </ActionTooltip>

                    <ActionTooltip label={isCopied ? 'Copied' : `Copy ${style.name}`}>
                      <Button
                        type="button"
                        size="sm"
                        variant={isCopied ? 'secondary' : 'outline'}
                        onClick={() => void handleCopy(style.id, rendered, style.name)}
                        className="min-h-[40px] min-w-[82px]"
                      >
                        {isCopied ? (
                          <>
                            <Check className="size-3.5 text-success-ink" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="size-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </Button>
                    </ActionTooltip>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default FancyFontTool;
