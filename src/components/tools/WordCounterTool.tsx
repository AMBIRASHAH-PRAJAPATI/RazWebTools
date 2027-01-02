import { useMemo, useRef, useState } from 'react';
import { copyTextToClipboard } from '@/lib/utils';
import {
  Check,
  Copy,
  FilePlus2,
  RotateCcw,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CollapsiblePanel, CustomizeToggle } from '@/components/ui/collapsible';
import { AppDrawer } from '@/components/ui/drawer';
import { FileDropzone } from '@/components/ui/dropzone';
import { SegmentedControl } from '@/components/ui/segmented';
import { SliderField } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { ActionTooltip, HelpTooltip } from '@/components/ui/tooltip';
import { decodeUtf8TextSafely } from '@/lib/csvJsonUtils';
import { analyzeText, formatDurationMinutes } from '@/lib/textToolsUtils';
import { useIsMobile } from '@/lib/useIsMobile';
import { ToolErrorBanner } from './ToolWorkspaceShell';

const MAX_TEXT_FILE_BYTES = 20 * 1024 * 1024;

const SAMPLE_ARTICLE = `Fast browser tools keep drafts private because your text never leaves your device.

Paste notes or drop a Markdown file to check word count, reading pace, and limits.`;

const PLATFORM_LIMITS = [
  { id: 'seo-title', label: 'SEO title', limit: 60 },
  { id: 'instagram', label: 'Instagram bio', limit: 150 },
  { id: 'seo-meta', label: 'SEO meta description', limit: 160 },
  { id: 'linkedin', label: 'LinkedIn headline', limit: 220 },
  { id: 'x', label: 'X / Twitter post', limit: 280 },
] as const;

const WordCounterTool = () => {
  const isMobile = useIsMobile();
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [inputMode, setInputMode] = useState<'paste' | 'file'>('paste');
  const [rawInput, setRawInput] = useState('');
  const [error, setError] = useState('');

  const [readingWpm, setReadingWpm] = useState(200);
  const [showLimits, setShowLimits] = useState(true);
  const [showKeywords, setShowKeywords] = useState(true);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [copiedStats, setCopiedStats] = useState(false);

  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const stats = useMemo(() => analyzeText(rawInput, readingWpm), [rawInput, readingWpm]);
  const modifiedCount =
    (readingWpm !== 200 ? 1 : 0) + (!showLimits ? 1 : 0) + (!showKeywords ? 1 : 0);

  const handleFileSelected = async (file: File) => {
    if (file.size === 0) {
      setError(`"${file.name}" is empty (0 bytes).`);
      return;
    }
    if (file.size > MAX_TEXT_FILE_BYTES) {
      setError(`"${file.name}" exceeds the 20 MB browser limit.`);
      return;
    }
    try {
      const buffer = await file.arrayBuffer();
      const decoded = decodeUtf8TextSafely(buffer, file.name);
      setSourceFile(file);
      setInputMode('file');
      setRawInput(decoded);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not read "${file.name}".`);
    }
  };

  const handleReset = () => {
    setSourceFile(null);
    setRawInput('');
    setError('');
    setCopiedStats(false);
    setReadingWpm(200);
    setShowLimits(true);
    setShowKeywords(true);
    setCustomizeOpen(false);
  };

  const handleCopyStats = async () => {
    const summary = [
      `Words: ${stats.words}`,
      `Characters: ${stats.characters}`,
      `Characters (no spaces): ${stats.charactersNoSpaces}`,
      `Sentences: ${stats.sentences}`,
      `Paragraphs: ${stats.paragraphs}`,
      `Lines: ${stats.lines}`,
      `Read time (${readingWpm} wpm): ${formatDurationMinutes(stats.readingMinutes)}`,
      `Speak time: ${formatDurationMinutes(stats.speakingMinutes)}`,
    ].join('\n');
    try {
      await copyTextToClipboard(summary);
      setCopiedStats(true);
      toast.success('Copied stats summary');
      window.setTimeout(() => setCopiedStats(false), 1800);
    } catch {
      toast.error('Clipboard copy failed in this browser.');
    }
  };

  const customizeFields = (
    <div className="space-y-4">
      <div className="pb-3 border-b border-border-subtle">
        <SliderField
          id="word-counter-wpm"
          label="Reading speed"
          value={readingWpm}
          min={100}
          max={400}
          step={10}
          unit=" wpm"
          onValueChange={setReadingWpm}
          hint="Average adult silent reading speed is about 200 to 250 words per minute."
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-8">
        <div className="flex items-center justify-between sm:justify-start gap-3 min-h-[36px]">
          <label
            htmlFor="word-counter-limits"
            className="text-xs font-medium text-foreground cursor-pointer"
          >
            Show platform limits
          </label>
          <Switch
            id="word-counter-limits"
            checked={showLimits}
            onCheckedChange={setShowLimits}
          />
        </div>

        <div className="flex items-center justify-between sm:justify-start gap-3 min-h-[36px]">
          <label
            htmlFor="word-counter-keywords"
            className="text-xs font-medium text-foreground cursor-pointer"
          >
            Show top keywords
          </label>
          <Switch
            id="word-counter-keywords"
            checked={showKeywords}
            onCheckedChange={setShowKeywords}
          />
        </div>
      </div>
    </div>
  );

  const statItems: { label: string; value: string; help?: string }[] = [
    { label: 'Words', value: stats.words.toLocaleString() },
    { label: 'Characters', value: stats.characters.toLocaleString() },
    {
      label: 'Chars (no spaces)',
      value: stats.charactersNoSpaces.toLocaleString(),
      help: 'Total characters excluding spaces, tabs, and line breaks.',
    },
    { label: 'Sentences', value: stats.sentences.toLocaleString() },
    { label: 'Paragraphs', value: stats.paragraphs.toLocaleString() },
    { label: 'Lines', value: stats.lines.toLocaleString() },
    { label: 'Read time', value: formatDurationMinutes(stats.readingMinutes) },
    { label: 'Speak time', value: formatDurationMinutes(stats.speakingMinutes) },
  ];

  return (
    <div className="space-y-4">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".txt,.md,.csv,text/plain,text/markdown"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFileSelected(f);
          e.target.value = '';
        }}
      />

      <div className="relative rounded-xl border border-border-subtle bg-card shadow-[var(--shadow-bench)] overflow-hidden divide-y divide-border-subtle">
        {/* Unified Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1 sm:flex-initial">
            <p className="truncate font-mono text-xs sm:text-sm font-semibold text-foreground ph-mask">
              {sourceFile ? sourceFile.name : 'Word & Character Counter'}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {stats.words.toLocaleString()} {stats.words === 1 ? 'word' : 'words'} · {stats.characters.toLocaleString()} {stats.characters === 1 ? 'char' : 'chars'} · {formatDurationMinutes(stats.readingMinutes)} read
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto sm:justify-end">
            <div className="flex items-center gap-1">
              {sourceFile && (
                <ActionTooltip label="Replace file">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Replace text file"
                    onClick={() => replaceInputRef.current?.click()}
                  >
                    <FilePlus2 className="size-4" />
                  </Button>
                </ActionTooltip>
              )}
              {(rawInput || sourceFile || modifiedCount > 0) && (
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
            </div>

            <CustomizeToggle
              open={customizeOpen}
              onToggle={() => setCustomizeOpen((v) => !v)}
              controlsId="word-counter-customize"
              modifiedCount={modifiedCount}
              className="ml-auto sm:ml-0"
            />

            <ActionTooltip label={copiedStats ? 'Copied' : 'Copy stats'}>
              <Button
                type="button"
                variant="outline"
                disabled={!rawInput}
                onClick={() => void handleCopyStats()}
                className="w-full sm:w-auto"
              >
                {copiedStats ? <Check className="size-4 text-success-ink" /> : <Copy className="size-4" />}
                <span>{copiedStats ? 'Copied' : 'Copy stats'}</span>
              </Button>
            </ActionTooltip>
          </div>
        </div>

        {!isMobile && (
          <CollapsiblePanel open={customizeOpen} id="word-counter-customize">
            <div className="bg-surface-subtle/40 px-5 py-4 border-b border-border-subtle">
              {customizeFields}
            </div>
          </CollapsiblePanel>
        )}
        {isMobile && (
          <AppDrawer
            open={customizeOpen}
            onOpenChange={setCustomizeOpen}
            title="Customize counters"
            description="Adjust reading pace and optional breakdown sections."
          >
            {customizeFields}
          </AppDrawer>
        )}

        {/* Input Switcher */}
        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SegmentedControl
              value={inputMode}
              ariaLabel="Input method"
              size="sm"
              onValueChange={(val) => setInputMode(val as 'paste' | 'file')}
              options={[
                { value: 'paste', label: 'Paste text' },
                { value: 'file', label: 'Upload file' },
              ]}
            />

            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setInputMode('paste');
                setSourceFile(null);
                setRawInput(SAMPLE_ARTICLE);
                setError('');
              }}
              className="text-xs text-primary-ink hover:text-primary-ink hover:bg-primary-soft"
            >
              Load sample
            </Button>
          </div>

          {inputMode === 'file' && !sourceFile ? (
            <FileDropzone
              kind="pdf"
              accept=".txt,.md,.csv,text/plain,text/markdown"
              title="Drop a text or Markdown file to count words"
              formatsHint="TXT, MD, CSV"
              limitHint="Max 20 MB · Runs locally in your browser"
              onFiles={(files) => {
                if (files[0]) void handleFileSelected(files[0]);
              }}
            />
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="word-counter-input" className="text-xs font-semibold text-foreground block">
                {sourceFile ? `Loaded: ${sourceFile.name}` : 'Text input'}
              </label>
              <textarea
                id="word-counter-input"
                value={rawInput}
                onChange={(e) => {
                  setRawInput(e.target.value);
                  if (error) setError('');
                }}
                rows={7}
                placeholder="Start typing or paste text here..."
                className="w-full rounded-lg border border-border-control bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ph-no-capture"
              />
            </div>
          )}

          {error && <ToolErrorBanner message={error} />}
        </div>

        {/* Unboxed Stats Grid */}
        <div className="px-4 py-4 sm:px-5 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4">
          {statItems.map((item) => (
            <div key={item.label} className="space-y-0.5">
              <div className="h-5 flex items-center gap-1">
                <p className="text-xs text-muted-foreground leading-none">{item.label}</p>
                {item.help && <HelpTooltip label={`About ${item.label}`} text={item.help} />}
              </div>
              <p className="font-mono text-xl sm:text-2xl font-semibold text-foreground tabular-nums tracking-tight">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {/* Platform Limits */}
        {showLimits && (
          <div className="px-4 py-4 sm:px-5 space-y-3">
            <h2 className="text-xs font-semibold text-foreground">Platform character limits</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
              {PLATFORM_LIMITS.map((platform) => {
                const ratio = platform.limit > 0 ? stats.characters / platform.limit : 0;
                const pct = Math.min(100, Math.round(ratio * 100));
                const over = stats.characters > platform.limit;
                const near = !over && ratio >= 0.85;
                const barClass = over
                  ? 'bg-destructive'
                  : near
                    ? 'bg-warning'
                    : 'bg-primary';
                const textClass = over
                  ? 'text-destructive-ink font-semibold'
                  : near
                    ? 'text-warning-ink font-medium'
                    : 'text-muted-foreground';

                return (
                  <div key={platform.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-foreground-secondary">{platform.label}</span>
                      <span className={`font-mono tabular-nums ${textClass}`}>
                        {stats.characters.toLocaleString()} / {platform.limit}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-surface-sunken overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width,background-color] duration-150 ${barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Top Keywords */}
        {showKeywords && stats.topKeywords.length > 0 && (
          <div className="px-4 py-4 sm:px-5 space-y-2.5">
            <h2 className="text-xs font-semibold text-foreground">Top keywords</h2>
            <div className="flex flex-wrap gap-2">
              {stats.topKeywords.map((kw) => (
                <span
                  key={kw.word}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-foreground"
                >
                  <span>{kw.word}</span>
                  <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                    {kw.count}
                  </Badge>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WordCounterTool;
