import { useMemo, useRef, useState } from 'react';
import { copyTextToClipboard } from '@/lib/utils';
import {
  Check,
  Copy,
  Download,
  FilePlus2,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CollapsiblePanel, CustomizeToggle } from '@/components/ui/collapsible';
import { AppDrawer } from '@/components/ui/drawer';
import { FileDropzone } from '@/components/ui/dropzone';
import { SegmentedControl } from '@/components/ui/segmented';
import { AppSelect } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { ActionTooltip, HelpTooltip } from '@/components/ui/tooltip';
import { decodeUtf8TextSafely } from '@/lib/csvJsonUtils';
import { downloadBlob, stripExtension } from '@/lib/imageUtils';
import { cleanTextLines, type LineSortMode } from '@/lib/textToolsUtils';
import { useIsMobile } from '@/lib/useIsMobile';
import { ToolErrorBanner } from './ToolWorkspaceShell';

const MAX_TEXT_FILE_BYTES = 20 * 1024 * 1024;

const SAMPLE_LINES = [
  '  apple',
  'banana',
  'Apple',
  '',
  'cherry',
  'banana  ',
  '   ',
  'date',
  'fig',
  'cherry',
].join('\n');

const TextCleanerTool = () => {
  const isMobile = useIsMobile();
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [inputMode, setInputMode] = useState<'paste' | 'file'>('paste');
  const [rawInput, setRawInput] = useState('');
  const [error, setError] = useState('');

  const [dedupe, setDedupe] = useState(true);
  const [trim, setTrim] = useState(true);
  const [removeBlank, setRemoveBlank] = useState(true);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [keep, setKeep] = useState<'first' | 'last'>('first');
  const [sort, setSort] = useState<LineSortMode>('none');
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const result = useMemo(
    () => cleanTextLines(rawInput, { dedupe, trim, removeBlank, caseSensitive, keep, sort }),
    [rawInput, dedupe, trim, removeBlank, caseSensitive, keep, sort]
  );

  const modifiedCount =
    (caseSensitive ? 1 : 0) + (keep !== 'first' ? 1 : 0) + (sort !== 'none' ? 1 : 0);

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
      setCopied(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not read "${file.name}".`);
    }
  };

  const handleReset = () => {
    setSourceFile(null);
    setRawInput('');
    setError('');
    setCopied(false);
    setDedupe(true);
    setTrim(true);
    setRemoveBlank(true);
    setCaseSensitive(false);
    setKeep('first');
    setSort('none');
    setCustomizeOpen(false);
  };

  const handleCopy = async () => {
    if (!result.text) return;
    try {
      await copyTextToClipboard(result.text);
      setCopied(true);
      toast.success('Copied cleaned list');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Clipboard copy failed in this browser.');
    }
  };

  const handleDownload = () => {
    if (!result.text) return;
    const baseName = sourceFile ? stripExtension(sourceFile.name) : 'cleaned-lines';
    downloadBlob(
      new Blob([result.text], { type: 'text/plain;charset=utf-8' }),
      `${baseName}.txt`
    );
    toast.success('Download started');
  };

  const customizeFields = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <span className="text-xs font-semibold text-foreground">Keep duplicate</span>
        <SegmentedControl
          value={keep}
          ariaLabel="Which duplicate occurrence to keep"
          size="sm"
          onValueChange={(val) => setKeep(val as 'first' | 'last')}
          options={[
            { value: 'first', label: 'First', disabled: !dedupe },
            { value: 'last', label: 'Last', disabled: !dedupe },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <label htmlFor="text-cleaner-sort" className="text-xs font-semibold text-foreground">
          Sort order
        </label>
        <AppSelect
          id="text-cleaner-sort"
          ariaLabel="Sort order"
          size="sm"
          value={sort}
          onValueChange={(val) => setSort(val as LineSortMode)}
          className="w-44"
          options={[
            { value: 'none', label: 'Keep order' },
            { value: 'az', label: 'A–Z' },
            { value: 'za', label: 'Z–A' },
            { value: 'shortest', label: 'Shortest first' },
            { value: 'longest', label: 'Longest first' },
          ]}
        />
      </div>

      <div className="flex items-center justify-between gap-3 min-h-[40px]">
        <div className="flex items-center gap-2">
          <label
            htmlFor="text-cleaner-case-sensitive"
            className="text-xs font-medium text-foreground cursor-pointer"
          >
            Case-sensitive matching
          </label>
          <HelpTooltip
            label="About case sensitivity"
            text="When off, lines like Apple and apple count as duplicates and only one is kept."
          />
        </div>
        <Switch
          id="text-cleaner-case-sensitive"
          checked={caseSensitive}
          disabled={!dedupe}
          onCheckedChange={setCaseSensitive}
        />
      </div>
    </div>
  );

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
              {sourceFile ? sourceFile.name : 'Remove Duplicate Lines'}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {result.outputLines.toLocaleString()} {result.outputLines === 1 ? 'line' : 'lines'}
              {result.duplicatesRemoved > 0
                ? ` · ${result.duplicatesRemoved} ${result.duplicatesRemoved === 1 ? 'dupe' : 'dupes'} removed`
                : ''}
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
              controlsId="text-cleaner-customize"
              modifiedCount={modifiedCount}
              className="ml-auto sm:ml-0"
            />

            <Button
              type="button"
              disabled={!result.text}
              onClick={handleDownload}
              className="w-full sm:w-auto sm:min-w-[144px]"
            >
              <Download className="size-4" />
              Download .txt
            </Button>
          </div>
        </div>

        {!isMobile && (
          <CollapsiblePanel open={customizeOpen} id="text-cleaner-customize">
            <div className="bg-surface-subtle/40 px-5 py-4 border-b border-border-subtle">
              {customizeFields}
            </div>
          </CollapsiblePanel>
        )}
        {isMobile && (
          <AppDrawer
            open={customizeOpen}
            onOpenChange={setCustomizeOpen}
            title="Customize line cleanup"
            description="Choose duplicate priority, sort order, and case matching."
          >
            {customizeFields}
          </AppDrawer>
        )}

        {/* Primary Toggles & Input */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-8 gap-y-2.5">
            <div className="flex items-center justify-between sm:justify-start gap-2.5 min-h-[36px]">
              <label
                htmlFor="text-cleaner-dedupe"
                className="text-xs font-medium text-foreground cursor-pointer"
              >
                Remove duplicates
              </label>
              <Switch
                id="text-cleaner-dedupe"
                checked={dedupe}
                onCheckedChange={setDedupe}
              />
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2.5 min-h-[36px]">
              <label
                htmlFor="text-cleaner-trim"
                className="text-xs font-medium text-foreground cursor-pointer"
              >
                Trim whitespace
              </label>
              <Switch
                id="text-cleaner-trim"
                checked={trim}
                onCheckedChange={setTrim}
              />
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2.5 min-h-[36px]">
              <label
                htmlFor="text-cleaner-blanks"
                className="text-xs font-medium text-foreground cursor-pointer"
              >
                Remove blank lines
              </label>
              <Switch
                id="text-cleaner-blanks"
                checked={removeBlank}
                onCheckedChange={setRemoveBlank}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-border-subtle space-y-3">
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
                  setRawInput(SAMPLE_LINES);
                  setError('');
                  setCopied(false);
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
                title="Drop a line list to deduplicate and sort"
                formatsHint="TXT, MD, CSV"
                limitHint="Max 20 MB · Runs locally in your browser"
                onFiles={(files) => {
                  if (files[0]) void handleFileSelected(files[0]);
                }}
              />
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="text-cleaner-input" className="text-xs font-semibold text-foreground block">
                  {sourceFile ? `Loaded: ${sourceFile.name}` : 'Lines input'}
                </label>
                <textarea
                  id="text-cleaner-input"
                  value={rawInput}
                  onChange={(e) => {
                    setRawInput(e.target.value);
                    setCopied(false);
                    if (error) setError('');
                  }}
                  rows={7}
                  spellCheck={false}
                  placeholder="Paste one item per line..."
                  className="w-full rounded-lg border border-border-control bg-background px-3 py-2.5 text-xs sm:text-sm font-mono text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ph-no-capture"
                />
              </div>
            )}
          </div>

          {error && <ToolErrorBanner message={error} />}
        </div>

        {/* Live Output Stage */}
        {rawInput && (
          <div className="px-4 py-4 sm:px-5 space-y-3 bg-card animate-rb-fade-in">
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">Cleaned output</p>
                <p className="font-mono text-xs text-muted-foreground tabular-nums truncate">
                  {result.outputLines.toLocaleString()} of {result.inputLines.toLocaleString()} {result.inputLines === 1 ? 'line' : 'lines'} kept
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <ActionTooltip label={copied ? 'Copied' : 'Copy output'}>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    disabled={!result.text}
                    aria-label={copied ? 'Copied cleaned list' : 'Copy cleaned list'}
                    onClick={() => void handleCopy()}
                  >
                    {copied ? <Check className="size-4 text-success-ink" /> : <Copy className="size-4" />}
                  </Button>
                </ActionTooltip>
                <ActionTooltip label="Download .TXT">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    disabled={!result.text}
                    aria-label="Download cleaned list"
                    onClick={handleDownload}
                  >
                    <Download className="size-4" />
                  </Button>
                </ActionTooltip>
              </div>
            </div>

            <div className="rounded-lg bg-surface-sunken p-3 sm:p-4 max-h-[340px] overflow-y-auto ph-no-capture">
              {result.text ? (
                <pre className="font-mono text-xs sm:text-sm leading-relaxed text-foreground whitespace-pre-wrap break-words">
                  <code>{result.text}</code>
                </pre>
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  All lines were removed by the active filters.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-x-6 gap-y-1.5 pt-2 border-t border-border-subtle font-mono text-xs text-muted-foreground tabular-nums">
              <span>
                Original: <strong className="text-foreground">{result.inputLines}</strong>
              </span>
              <span>
                Output: <strong className="text-foreground">{result.outputLines}</strong>
              </span>
              <span>
                Duplicates removed: <strong className="text-foreground">{result.duplicatesRemoved}</strong>
              </span>
              <span>
                Blanks removed: <strong className="text-foreground">{result.blanksRemoved}</strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TextCleanerTool;
