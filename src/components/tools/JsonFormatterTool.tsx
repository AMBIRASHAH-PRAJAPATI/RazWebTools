import React, { useMemo, useRef, useState } from 'react';
import { copyTextToClipboard } from '@/lib/utils';
import {
  AlertTriangle,
  Braces,
  Check,
  CheckCircle2,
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
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { ActionTooltip, HelpTooltip } from '@/components/ui/tooltip';
import { decodeUtf8TextSafely } from '@/lib/csvJsonUtils';
import { downloadBlob, stripExtension } from '@/lib/imageUtils';
import {
  byteLengthUtf8,
  formatJsonValue,
  parseAndValidateJson,
  type JsonFormatMode,
  type JsonIndentOption,
  type JsonStats,
} from '@/lib/jsonFormatterUtils';
import { useIsMobile } from '@/lib/useIsMobile';
import { ToolErrorBanner, formatBytes } from './ToolWorkspaceShell';

const MAX_JSON_FILE_BYTES = 20 * 1024 * 1024;
const HIGHLIGHT_LIMIT = 60_000;

const SAMPLE_JSON = `{
  "service": "razwebtools",
  "version": 2,
  "localOnly": true,
  "categories": ["audio", "video", "image", "pdf", "utilities"],
  "limits": { "jsonMb": 20, "imageMb": 50 },
  "notes": null
}`;

function renderHighlightedLine(line: string): React.ReactNode {
  const tokenRegex =
    /("(?:\\.|[^"\\])*"\s*:)|("(?:\\.|[^"\\])*")|(\b(?:true|false)\b)|(\bnull\b)|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const [full, propKey, strVal, boolVal, nullVal, numVal] = match;
    if (propKey) {
      const colonIdx = propKey.lastIndexOf(':');
      parts.push(
        <span key={keyIdx++} className="text-primary-ink font-medium">
          {propKey.slice(0, colonIdx)}
        </span>
      );
      parts.push(propKey.slice(colonIdx));
    } else if (strVal) {
      parts.push(
        <span key={keyIdx++} className="text-success-ink">
          {strVal}
        </span>
      );
    } else if (boolVal) {
      parts.push(
        <span key={keyIdx++} className="text-warning-ink font-medium">
          {boolVal}
        </span>
      );
    } else if (nullVal) {
      parts.push(
        <span key={keyIdx++} className="text-muted-foreground italic">
          {nullVal}
        </span>
      );
    } else if (numVal) {
      parts.push(
        <span key={keyIdx++} className="text-foreground font-semibold">
          {numVal}
        </span>
      );
    } else {
      parts.push(full);
    }
    lastIndex = match.index + full.length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

const JsonFormatterTool = () => {
  const isMobile = useIsMobile();
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [inputMode, setInputMode] = useState<'paste' | 'file'>('paste');
  const [rawInput, setRawInput] = useState('');
  const [inputVersion, setInputVersion] = useState(0);

  const [mode, setMode] = useState<JsonFormatMode>('pretty');
  const [indent, setIndent] = useState<JsonIndentOption>('2');
  const [sortKeys, setSortKeys] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const [outputText, setOutputText] = useState('');
  const [outputBytes, setOutputBytes] = useState(0);
  const [outputStats, setOutputStats] = useState<JsonStats | null>(null);
  const [outputKey, setOutputKey] = useState('');
  const [error, setError] = useState('');
  const [errorLoc, setErrorLoc] = useState<{ line?: number; column?: number } | null>(null);
  const [copied, setCopied] = useState(false);

  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const settingsKey = `${inputVersion}:${mode}:${indent}:${sortKeys}`;
  const isStale = Boolean(outputText && outputKey !== settingsKey);
  const hasFreshResult = Boolean(outputText && !isStale);

  const inputBytes = useMemo(() => byteLengthUtf8(rawInput), [rawInput]);
  const modifiedCount =
    (mode !== 'pretty' ? 1 : 0) + (indent !== '2' ? 1 : 0) + (sortKeys ? 1 : 0);

  const runFormat = (
    textToFormat = rawInput,
    nextOpts?: { mode?: JsonFormatMode; indent?: JsonIndentOption; sortKeys?: boolean },
    nextVersion = inputVersion
  ) => {
    const activeMode = nextOpts?.mode ?? mode;
    const activeIndent = nextOpts?.indent ?? indent;
    const activeSort = nextOpts?.sortKeys ?? sortKeys;

    const parsed = parseAndValidateJson(textToFormat);
    if (!parsed.ok) {
      setOutputText('');
      setOutputStats(null);
      setOutputBytes(0);
      setError(parsed.message);
      setErrorLoc(parsed.line ? { line: parsed.line, column: parsed.column } : null);
      return;
    }

    const formatted = formatJsonValue(parsed.value, {
      mode: activeMode,
      indent: activeIndent,
      sortKeys: activeSort,
    });
    const outBytes = byteLengthUtf8(formatted);

    setError('');
    setErrorLoc(null);
    setCopied(false);
    setOutputText(formatted);
    setOutputBytes(outBytes);
    setOutputStats(parsed.stats);
    setOutputKey(`${nextVersion}:${activeMode}:${activeIndent}:${activeSort}`);
    toast.success(activeMode === 'minify' ? 'Minified valid JSON' : 'Formatted valid JSON');
  };

  const handleFileSelected = async (file: File) => {
    if (file.size === 0) {
      setError(`"${file.name}" is empty (0 bytes).`);
      setErrorLoc(null);
      return;
    }
    if (file.size > MAX_JSON_FILE_BYTES) {
      setError(`"${file.name}" exceeds the 20 MB browser limit.`);
      setErrorLoc(null);
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const decoded = decodeUtf8TextSafely(buffer, file.name);
      const nextVer = inputVersion + 1;
      setSourceFile(file);
      setInputMode('file');
      setRawInput(decoded);
      setInputVersion(nextVer);
      setOutputText('');
      setOutputStats(null);
      setError('');
      setErrorLoc(null);
      setCopied(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not read "${file.name}".`);
      setErrorLoc(null);
    }
  };

  const handleReset = () => {
    setSourceFile(null);
    setRawInput('');
    setOutputText('');
    setOutputBytes(0);
    setOutputStats(null);
    setOutputKey('');
    setError('');
    setErrorLoc(null);
    setCopied(false);
    setCustomizeOpen(false);
  };

  const handleCopy = async () => {
    if (!outputText || isStale) return;
    try {
      await copyTextToClipboard(outputText);
      setCopied(true);
      toast.success('Copied to clipboard');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Clipboard copy failed in this browser. Download the file instead.');
    }
  };

  const handleDownload = () => {
    if (!outputText || isStale) return;
    const baseName = sourceFile ? stripExtension(sourceFile.name) : 'formatted';
    const suffix = mode === 'minify' ? '.min.json' : '.json';
    downloadBlob(
      new Blob([outputText], { type: 'application/json;charset=utf-8' }),
      `${baseName}${suffix}`
    );
    toast.success('Download started');
  };

  const outputLines = useMemo(() => {
    if (!outputText) return [];
    return outputText.split('\n');
  }, [outputText]);

  const shouldHighlight = mode === 'pretty' && outputText.length <= HIGHLIGHT_LIMIT && outputLines.length <= 2000;

  const customizeFields = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <span className="text-xs font-semibold text-foreground">Indentation</span>
        <SegmentedControl
          value={indent}
          ariaLabel="JSON indentation"
          size="sm"
          onValueChange={(v) => setIndent(v as JsonIndentOption)}
          options={[
            { value: '2', label: '2 spaces', disabled: mode === 'minify' },
            { value: '4', label: '4 spaces', disabled: mode === 'minify' },
            { value: 'tab', label: 'Tab', disabled: mode === 'minify' },
          ]}
        />
      </div>

      <div className="flex items-center justify-between gap-3 min-h-[40px]">
        <div className="flex items-center gap-2">
          <label
            htmlFor="json-sort-keys"
            className="text-xs font-medium text-foreground cursor-pointer"
          >
            Sort object keys A–Z
          </label>
          <HelpTooltip
            label="About key sorting"
            text="Recursively sorts object keys alphabetically while preserving the order of array items."
          />
        </div>
        <Switch
          id="json-sort-keys"
          checked={sortKeys}
          onCheckedChange={setSortKeys}
        />
      </div>
    </div>
  );

  const primaryLabel = mode === 'minify' ? 'Minify JSON' : 'Format JSON';
  const modeSummary = mode === 'minify' ? 'Minified' : indent === 'tab' ? 'Tab indent' : `${indent}-space indent`;

  return (
    <div className="space-y-4">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".json,.txt,application/json"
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
              {sourceFile ? sourceFile.name : 'JSON Formatter'}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {formatBytes(inputBytes)} · {modeSummary}
              {sortKeys ? ' · A–Z' : ''}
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
                    aria-label="Replace JSON file"
                    onClick={() => replaceInputRef.current?.click()}
                  >
                    <FilePlus2 className="size-4" />
                  </Button>
                </ActionTooltip>
              )}
              {(rawInput || sourceFile) && (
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
              controlsId="json-formatter-customize"
              modifiedCount={modifiedCount}
              className="ml-auto sm:ml-0"
            />

            {hasFreshResult ? (
              <Button
                type="button"
                onClick={handleDownload}
                className="w-full sm:w-auto sm:min-w-[148px]"
              >
                <CheckCircle2 className="size-4" />
                Download JSON
              </Button>
            ) : (
              <Button
                type="button"
                disabled={!rawInput.trim()}
                onClick={() => runFormat()}
                className="w-full sm:w-auto sm:min-w-[148px]"
              >
                <Braces className="size-4" />
                {primaryLabel}
              </Button>
            )}
          </div>
        </div>

        {!isMobile && (
          <CollapsiblePanel open={customizeOpen} id="json-formatter-customize">
            <div className="bg-surface-subtle/40 px-5 py-4 border-b border-border-subtle">
              {customizeFields}
            </div>
          </CollapsiblePanel>
        )}
        {isMobile && (
          <AppDrawer
            open={customizeOpen}
            onOpenChange={setCustomizeOpen}
            title="Customize JSON output"
            description="Choose indentation style and optional key sorting."
          >
            {customizeFields}
          </AppDrawer>
        )}

        <div className="p-4 sm:p-5 space-y-4">
          {/* Output mode (Beautify / Minify) visible outside Customize */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-foreground">Output style</span>
            <SegmentedControl
              value={mode}
              ariaLabel="Output style"
              size="sm"
              onValueChange={(v) => setMode(v as JsonFormatMode)}
              options={[
                { value: 'pretty', label: 'Beautify' },
                { value: 'minify', label: 'Minify' },
              ]}
            />
          </div>

          {/* Single input switcher: Paste text / Upload file */}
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
                  const nextVer = inputVersion + 1;
                  setInputMode('paste');
                  setSourceFile(null);
                  setRawInput(SAMPLE_JSON);
                  setInputVersion(nextVer);
                  setError('');
                  setErrorLoc(null);
                }}
                className="text-xs text-primary-ink hover:text-primary-ink hover:bg-primary-soft"
              >
                Load sample
              </Button>
            </div>

            {inputMode === 'file' && !sourceFile ? (
              <FileDropzone
                kind="pdf"
                accept=".json,.txt,application/json"
                title="Drop a JSON file to format or validate"
                formatsHint="JSON, TXT"
                limitHint="Max 20 MB · Runs locally in your browser"
                onFiles={(files) => {
                  if (files[0]) void handleFileSelected(files[0]);
                }}
              />
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="json-formatter-input" className="text-xs font-semibold text-foreground block">
                  {sourceFile ? `Loaded: ${sourceFile.name}` : 'JSON input'}
                </label>
                <textarea
                  id="json-formatter-input"
                  value={rawInput}
                  onChange={(e) => {
                    setRawInput(e.target.value);
                    setInputVersion((v) => v + 1);
                    if (error) {
                      setError('');
                      setErrorLoc(null);
                    }
                  }}
                  rows={8}
                  spellCheck={false}
                  placeholder='{"name": "Asha", "role": "Designer", "active": true}'
                  className="w-full rounded-lg border border-border-control bg-background px-3 py-2.5 text-xs sm:text-sm font-mono text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ph-no-capture"
                />
              </div>
            )}
          </div>

          {error && (
            <ToolErrorBanner
              message={
                errorLoc?.line
                  ? `Line ${errorLoc.line}${errorLoc.column ? `, Col ${errorLoc.column}` : ''}: ${error}`
                  : error
              }
              onRetry={rawInput.trim() ? () => runFormat() : undefined}
            />
          )}

          {isStale && (
            <p role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-warning-ink">
              <AlertTriangle className="size-3.5 shrink-0" />
              Input or settings changed. Click {primaryLabel} to update the output.
            </p>
          )}
        </div>

        {/* Output Stage */}
        {hasFreshResult && outputStats && (
          <div className="px-4 py-4 sm:px-5 space-y-3 bg-card animate-rb-fade-in">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-success-soft text-success-ink shrink-0">
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M5 13l4 4L19 7"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="rb-check-path"
                    />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">Valid JSON</p>
                  <p className="font-mono text-xs text-muted-foreground tabular-nums truncate">
                    {formatBytes(outputBytes)} · {outputStats.keys} {outputStats.keys === 1 ? 'key' : 'keys'} · depth {outputStats.depth}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <ActionTooltip label={copied ? 'Copied' : 'Copy output'}>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={copied ? 'Copied formatted JSON' : 'Copy formatted JSON'}
                    onClick={handleCopy}
                  >
                    {copied ? <Check className="size-4 text-success-ink" /> : <Copy className="size-4" />}
                  </Button>
                </ActionTooltip>
                <ActionTooltip label="Download .JSON">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label="Download formatted JSON file"
                    onClick={handleDownload}
                  >
                    <Download className="size-4" />
                  </Button>
                </ActionTooltip>
              </div>
            </div>

            <div className="rounded-lg bg-surface-sunken overflow-x-auto max-h-[420px] ph-no-capture">
              {shouldHighlight ? (
                <pre className="p-3 sm:p-4 text-xs font-mono leading-relaxed text-foreground">
                  <code>
                    {outputLines.map((line, idx) => (
                      <div key={idx} className="flex">
                        <span
                          aria-hidden="true"
                          className="select-none w-9 pr-3 text-right text-muted-foreground/60 tabular-nums shrink-0"
                        >
                          {idx + 1}
                        </span>
                        <span className="whitespace-pre">{renderHighlightedLine(line)}</span>
                      </div>
                    ))}
                  </code>
                </pre>
              ) : (
                <pre className="p-3 sm:p-4 text-xs font-mono leading-relaxed text-foreground whitespace-pre-wrap break-all">
                  <code>{outputText}</code>
                </pre>
              )}
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-x-6 gap-y-1.5 pt-2 border-t border-border-subtle font-mono text-xs text-muted-foreground tabular-nums">
              <span>
                Type: <strong className="text-foreground capitalize">{outputStats.topLevelType}</strong>
              </span>
              <span>
                Keys: <strong className="text-foreground">{outputStats.keys}</strong>
              </span>
              <span>
                Depth: <strong className="text-foreground">{outputStats.depth}</strong>
              </span>
              <span>
                Size: <strong className="text-foreground">{formatBytes(outputStats.inputBytes)} → {formatBytes(outputBytes)}</strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default JsonFormatterTool;
