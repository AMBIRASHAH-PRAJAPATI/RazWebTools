import { useMemo, useRef, useState } from 'react';
import { copyTextToClipboard } from '@/lib/utils';
import {
  ArrowUpLeft,
  Check,
  Copy,
  Download,
  FilePlus2,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FileDropzone } from '@/components/ui/dropzone';
import { SegmentedControl } from '@/components/ui/segmented';
import { AppSelect } from '@/components/ui/select';
import { toast } from '@/components/ui/toast';
import { ActionTooltip } from '@/components/ui/tooltip';
import { decodeUtf8TextSafely } from '@/lib/csvJsonUtils';
import { downloadBlob, stripExtension } from '@/lib/imageUtils';
import {
  analyzeText,
  transformCase,
  type CaseTransformId,
} from '@/lib/textToolsUtils';
import { ToolErrorBanner } from './ToolWorkspaceShell';

const MAX_TEXT_FILE_BYTES = 20 * 1024 * 1024;

const SAMPLE_TEXT = 'hello from razWebTools. convert titles, variable_names, and messy pasted NOTES in one click!';

const CASE_MODES: { id: CaseTransformId; label: string; group: string; sample: string }[] = [
  { id: 'sentence', label: 'Sentence case', group: 'Writing', sample: 'Hello world' },
  { id: 'upper', label: 'UPPERCASE', group: 'Writing', sample: 'HELLO WORLD' },
  { id: 'lower', label: 'lowercase', group: 'Writing', sample: 'hello world' },
  { id: 'title', label: 'Title Case', group: 'Writing', sample: 'Hello World' },
  { id: 'camel', label: 'camelCase', group: 'Code & identifiers', sample: 'helloWorld' },
  { id: 'pascal', label: 'PascalCase', group: 'Code & identifiers', sample: 'HelloWorld' },
  { id: 'snake', label: 'snake_case', group: 'Code & identifiers', sample: 'hello_world' },
  { id: 'kebab', label: 'kebab-case', group: 'Code & identifiers', sample: 'hello-world' },
  { id: 'constant', label: 'CONSTANT_CASE', group: 'Code & identifiers', sample: 'HELLO_WORLD' },
  { id: 'alternating', label: 'aLtErNaTiNg', group: 'Playful', sample: 'hElLo wOrLd' },
  { id: 'inverse', label: 'iNVERSE', group: 'Playful', sample: 'hELLO wORLD' },
];

const CaseConverterTool = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [inputMode, setInputMode] = useState<'paste' | 'file'>('paste');
  const [rawInput, setRawInput] = useState('');
  const [mode, setMode] = useState<CaseTransformId>('title');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const activeMeta = CASE_MODES.find((m) => m.id === mode) ?? CASE_MODES[0];
  const outputText = useMemo(() => transformCase(rawInput, mode), [rawInput, mode]);
  const outputStats = useMemo(() => analyzeText(outputText), [outputText]);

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
  };

  const handleCopy = async () => {
    if (!outputText) return;
    try {
      await copyTextToClipboard(outputText);
      setCopied(true);
      toast.success(`Copied ${activeMeta.label}`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Clipboard copy failed in this browser.');
    }
  };

  const handleDownload = () => {
    if (!outputText) return;
    const baseName = sourceFile ? stripExtension(sourceFile.name) : 'converted';
    downloadBlob(
      new Blob([outputText], { type: 'text/plain;charset=utf-8' }),
      `${baseName}-${mode}.txt`
    );
    toast.success('Download started');
  };

  const handleUseAsInput = () => {
    if (!outputText) return;
    setRawInput(outputText);
    setCopied(false);
    toast.success('Replaced input with converted text');
  };

  return (
    <div className="space-y-4">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".txt,.md,text/plain,text/markdown"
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
              {sourceFile ? sourceFile.name : 'Case Converter'}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {Array.from(rawInput).length.toLocaleString()} {Array.from(rawInput).length === 1 ? 'char' : 'chars'} · {activeMeta.label}
            </p>
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto sm:justify-end">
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

            <Button
              type="button"
              disabled={!outputText}
              onClick={() => void handleCopy()}
              className="ml-auto sm:ml-0 sm:min-w-[140px]"
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? 'Copied' : 'Copy output'}
            </Button>
          </div>
        </div>

        {/* Input & Mode Selector */}
        <div className="p-4 sm:p-5 space-y-4">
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
                setRawInput(SAMPLE_TEXT);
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
              accept=".txt,.md,text/plain,text/markdown"
              title="Drop a text file to convert letter case"
              formatsHint="TXT, MD"
              limitHint="Max 20 MB · Runs locally in your browser"
              onFiles={(files) => {
                if (files[0]) void handleFileSelected(files[0]);
              }}
            />
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="case-converter-input" className="text-xs font-semibold text-foreground block">
                {sourceFile ? `Loaded: ${sourceFile.name}` : 'Text input'}
              </label>
              <textarea
                id="case-converter-input"
                value={rawInput}
                onChange={(e) => {
                  setRawInput(e.target.value);
                  setCopied(false);
                  if (error) setError('');
                }}
                rows={5}
                placeholder="Paste a headline, sentence, or identifier list..."
                className="w-full rounded-lg border border-border-control bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ph-no-capture"
              />
            </div>
          )}

          {error && <ToolErrorBanner message={error} />}

          <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="case-style-select" className="text-xs font-semibold text-foreground">
              Case style
            </label>
            <AppSelect
              id="case-style-select"
              ariaLabel="Case style"
              mono
              value={mode}
              onValueChange={(val) => {
                setMode(val as CaseTransformId);
                setCopied(false);
              }}
              className="w-full sm:w-64"
              options={CASE_MODES.map((item) => ({
                value: item.id,
                label: item.label,
                group: item.group,
                hint: item.sample,
              }))}
            />
          </div>
        </div>

        {/* Live Output Stage */}
        {outputText && (
          <div className="px-4 py-4 sm:px-5 space-y-3 bg-card animate-rb-fade-in">
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">{activeMeta.label}</p>
                <p className="font-mono text-xs text-muted-foreground tabular-nums truncate">
                  {outputStats.words.toLocaleString()} {outputStats.words === 1 ? 'word' : 'words'} · {outputStats.characters.toLocaleString()} {outputStats.characters === 1 ? 'char' : 'chars'}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <ActionTooltip label="Use as input">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label="Use converted text as input"
                    onClick={handleUseAsInput}
                  >
                    <ArrowUpLeft className="size-4" />
                  </Button>
                </ActionTooltip>
                <ActionTooltip label={copied ? 'Copied' : 'Copy output'}>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={copied ? 'Copied converted text' : 'Copy converted text'}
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
                    aria-label="Download converted text file"
                    onClick={handleDownload}
                  >
                    <Download className="size-4" />
                  </Button>
                </ActionTooltip>
              </div>
            </div>

            <div className="rounded-lg bg-surface-sunken p-3 sm:p-4 max-h-[340px] overflow-y-auto ph-no-capture">
              <p className="font-mono text-xs sm:text-sm leading-relaxed text-foreground whitespace-pre-wrap break-words">
                {outputText}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CaseConverterTool;
