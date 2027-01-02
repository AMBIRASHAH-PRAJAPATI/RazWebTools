import { useMemo, useRef, useState } from 'react';
import { copyTextToClipboard } from '@/lib/utils';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FilePlus2,
  FileSpreadsheet,
  RotateCcw,
  Table2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CollapsiblePanel, CustomizeToggle } from '@/components/ui/collapsible';
import { AppDrawer } from '@/components/ui/drawer';
import { FileDropzone } from '@/components/ui/dropzone';
import { ProcessingStageOverlay } from '@/components/ui/processing-overlay';
import { SegmentedControl } from '@/components/ui/segmented';
import { toast } from '@/components/ui/toast';
import { ActionTooltip, HelpTooltip } from '@/components/ui/tooltip';
import {
  convertCsvToJson,
  convertJsonToCsv,
  decodeUtf8TextSafely,
  validateDataFile,
  type ConversionDirection,
  type ConvertedDataResult,
  type CsvDelimiter,
} from '@/lib/csvJsonUtils';
import { downloadBlob, stripExtension } from '@/lib/imageUtils';
import { useIsMobile } from '@/lib/useIsMobile';
import {
  ToolErrorBanner,
  formatBytes,
} from './ToolWorkspaceShell';

const SAMPLE_CSV = `name,role,score,notes
Asha Verma,Designer,94,"Leads design systems"
Rohan Mehta,Developer,88,"Builds PDF tools"
Neha Nair,Tester,91,"Verifies mobile flows"`;

const SAMPLE_JSON = `[
  {
    "id": 101,
    "user": { "name": "Asha Verma", "city": "Pune" },
    "tags": ["design", "qa"],
    "active": true
  },
  {
    "id": 102,
    "user": { "name": "Rohan Mehta", "city": "Bengaluru" },
    "tags": ["pdf", "canvas"],
    "active": true
  }
]`;

const RAW_PREVIEW_LIMIT = 12_000;

interface CsvJsonToolProps {
  direction: ConversionDirection;
}

export const CsvJsonTool = ({ direction }: CsvJsonToolProps) => {
  const isMobile = useIsMobile();
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [inputMode, setInputMode] = useState<'file' | 'paste'>('file');
  const [rawInput, setRawInput] = useState('');
  const [inputVersion, setInputVersion] = useState(0);
  const [csvDelimiter, setCsvDelimiter] = useState<'auto' | CsvDelimiter>('auto');
  const [jsonDelimiter, setJsonDelimiter] = useState<CsvDelimiter>(',');
  const [includeHeader, setIncludeHeader] = useState(true);
  const [prettyJson, setPrettyJson] = useState(true);
  const [detectTypes, setDetectTypes] = useState(false);
  const [protectFormulas, setProtectFormulas] = useState(true);
  const [previewTab, setPreviewTab] = useState<'table' | 'raw'>('table');
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<ConvertedDataResult | null>(null);
  const [resultKey, setResultKey] = useState('');

  const seqRef = useRef(0);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const isCsvToJson = direction === 'csv-to-json';
  const acceptAttr = isCsvToJson
    ? '.csv,.tsv,.txt,text/csv,text/tab-separated-values'
    : '.json,.txt,application/json';

  const settingsKey = `${direction}:${inputVersion}:${csvDelimiter}:${jsonDelimiter}:${includeHeader}:${prettyJson}:${detectTypes}:${protectFormulas}`;
  const isStale = Boolean(result && resultKey !== settingsKey);

  const modifiedCount = isCsvToJson
    ? (csvDelimiter !== 'auto' ? 1 : 0) + (!includeHeader ? 1 : 0) + (!prettyJson ? 1 : 0) + (detectTypes ? 1 : 0)
    : (jsonDelimiter !== ',' ? 1 : 0) + (!includeHeader ? 1 : 0) + (!protectFormulas ? 1 : 0);

  const handleFileSelected = async (file: File) => {
    const fileErr = validateDataFile(file, direction);
    if (fileErr) {
      setError(`"${file.name}": ${fileErr}`);
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const decoded = decodeUtf8TextSafely(buffer, file.name);
      setError('');
      setSourceFile(file);
      setInputMode('file');
      setRawInput(decoded);
      setInputVersion((v) => v + 1);
      setResult(null);
      setCopied(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not read "${file.name}".`);
    }
  };

  const handleReset = () => {
    seqRef.current += 1;
    setProcessing(false);
    setSourceFile(null);
    setRawInput('');
    setResult(null);
    setResultKey('');
    setError('');
    setCopied(false);
    setCustomizeOpen(false);
  };

  const handleConvert = async () => {
    const currentSeq = ++seqRef.current;
    const keyAtStart = settingsKey;
    setError('');
    setProcessing(true);
    setCopied(false);

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      if (currentSeq !== seqRef.current) return;

      const converted =
        direction === 'csv-to-json'
          ? await convertCsvToJson(rawInput, {
              delimiter: csvDelimiter,
              hasHeader: includeHeader,
              pretty: prettyJson,
              dynamicTyping: detectTypes,
            })
          : await convertJsonToCsv(rawInput, {
              delimiter: jsonDelimiter,
              includeHeader,
              protectFormulas,
            });

      if (currentSeq !== seqRef.current) return;
      setResult(converted);
      setResultKey(keyAtStart);
      setPreviewTab('table');
      toast.success(`Converted ${converted.rowCount} ${converted.rowCount === 1 ? 'row' : 'rows'}`);
    } catch (err) {
      if (currentSeq === seqRef.current) {
        setError(err instanceof Error ? err.message : 'Conversion failed.');
      }
    } finally {
      if (currentSeq === seqRef.current) {
        setProcessing(false);
      }
    }
  };

  const handleCancel = () => {
    seqRef.current += 1;
    setProcessing(false);
    setError('Conversion cancelled.');
  };

  const handleDownload = () => {
    if (!result || isStale) return;
    const baseName = sourceFile ? stripExtension(sourceFile.name) : 'converted-data';
    if (result.direction === 'csv-to-json') {
      downloadBlob(
        new Blob([result.text], { type: 'application/json;charset=utf-8' }),
        `${baseName}.json`
      );
    } else {
      downloadBlob(
        new Blob([result.text], { type: 'text/csv;charset=utf-8' }),
        `${baseName}.csv`
      );
    }
    toast.success('Download started');
  };

  const handleCopy = async () => {
    if (!result || isStale) return;
    try {
      await copyTextToClipboard(result.text);
      setCopied(true);
      toast.success('Copied to clipboard');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Clipboard copy failed in this browser. Download the file instead.');
    }
  };

  const inputBytes = useMemo(() => new TextEncoder().encode(rawInput).byteLength, [rawInput]);
  const rawPreviewText = useMemo(() => {
    if (!result) return '';
    return result.text.length > RAW_PREVIEW_LIMIT
      ? `${result.text.slice(0, RAW_PREVIEW_LIMIT)}\n\n... (preview trimmed; download exports the full ${result.rowCount} rows)`
      : result.text;
  }, [result]);

  const customizeFields = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <span className="text-xs font-semibold text-foreground">
          {isCsvToJson ? 'Input delimiter' : 'CSV delimiter'}
        </span>
        <SegmentedControl
          value={isCsvToJson ? csvDelimiter : jsonDelimiter}
          ariaLabel={isCsvToJson ? 'Input delimiter' : 'CSV delimiter'}
          size="sm"
          onValueChange={(val) =>
            isCsvToJson
              ? setCsvDelimiter(val as 'auto' | CsvDelimiter)
              : setJsonDelimiter(val as CsvDelimiter)
          }
          options={
            isCsvToJson
              ? [
                  { value: 'auto', label: 'Auto' },
                  { value: ',', label: ',' },
                  { value: ';', label: ';' },
                  { value: '\t', label: 'Tab' },
                  { value: '|', label: '|' },
                ]
              : [
                  { value: ',', label: ',' },
                  { value: ';', label: ';' },
                  { value: '\t', label: 'Tab' },
                  { value: '|', label: '|' },
                ]
          }
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label
          htmlFor="csv-json-header"
          className="flex items-center gap-2.5 min-h-[40px] text-xs font-medium text-foreground cursor-pointer"
        >
          <Checkbox
            id="csv-json-header"
            checked={includeHeader}
            onCheckedChange={(c) => setIncludeHeader(Boolean(c))}
          />
          <span>
            {isCsvToJson ? 'First row contains column headers' : 'Include column header row'}
          </span>
        </label>

        {isCsvToJson ? (
          <>
            <label
              htmlFor="csv-json-pretty"
              className="flex items-center gap-2.5 min-h-[40px] text-xs font-medium text-foreground cursor-pointer"
            >
              <Checkbox
                id="csv-json-pretty"
                checked={prettyJson}
                onCheckedChange={(c) => setPrettyJson(Boolean(c))}
              />
              <span>Pretty JSON (2-space indent)</span>
            </label>
            <div className="flex items-center gap-2 min-h-[40px]">
              <label
                htmlFor="csv-json-types"
                className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer"
              >
                <Checkbox
                  id="csv-json-types"
                  checked={detectTypes}
                  onCheckedChange={(c) => setDetectTypes(Boolean(c))}
                />
                <span>Auto-detect types</span>
              </label>
              <HelpTooltip
                label="What auto types does"
                text="Converts text like 42, true, or null into real numbers and booleans instead of strings."
              />
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2 min-h-[40px]">
            <label
              htmlFor="csv-json-guard"
              className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer"
            >
              <Checkbox
                id="csv-json-guard"
                checked={protectFormulas}
                onCheckedChange={(c) => setProtectFormulas(Boolean(c))}
              />
              <span>Spreadsheet formula guard</span>
            </label>
            <HelpTooltip
              label="Why spreadsheet formula guard matters"
              text="Adds a leading quote before values starting with =, +, -, or @ so Excel and Google Sheets treat them as plain text instead of formulas."
            />
          </div>
        )}
      </div>
    </div>
  );

  const hasFreshResult = Boolean(result && !isStale);

  return (
    <div className="space-y-4">
      <input
        ref={replaceInputRef}
        type="file"
        accept={acceptAttr}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFileSelected(f);
          e.target.value = '';
        }}
      />

      <div className="relative rounded-xl border border-border-subtle bg-card shadow-[var(--shadow-bench)] overflow-hidden">
        <div
          inert={processing || undefined}
          aria-hidden={processing || undefined}
          className="divide-y divide-border-subtle"
        >
          {/* Unified Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1 sm:flex-initial">
              <p className="truncate font-mono text-xs sm:text-sm font-semibold text-foreground">
                {sourceFile ? sourceFile.name : isCsvToJson ? 'CSV → JSON' : 'JSON → CSV'}
              </p>
              <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {formatBytes(inputBytes)} · {isCsvToJson ? (prettyJson ? 'Indented JSON' : 'Minified JSON') : protectFormulas ? 'Formula guard on' : 'Raw CSV'}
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
                      aria-label="Replace file"
                      disabled={processing}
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
                      disabled={processing}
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
                controlsId="csv-json-customize"
                modifiedCount={modifiedCount}
                className="ml-auto sm:ml-0"
              />

              {hasFreshResult && result ? (
                <Button
                  type="button"
                  onClick={handleDownload}
                  className="w-full sm:w-auto sm:min-w-[148px]"
                >
                  <CheckCircle2 className="size-4" />
                  {result.direction === 'csv-to-json' ? 'Download JSON' : 'Download CSV'}
                </Button>
              ) : (
                <Button
                  type="button"
                  loading={processing}
                  disabled={processing || !rawInput.trim()}
                  onClick={handleConvert}
                  className="w-full sm:w-auto sm:min-w-[148px]"
                >
                  {!processing && <ArrowLeftRight className="size-4" />}
                  {isCsvToJson ? 'Convert to JSON' : 'Convert to CSV'}
                </Button>
              )}
            </div>
          </div>

          {!isMobile && (
            <CollapsiblePanel open={customizeOpen} id="csv-json-customize">
              <div className="bg-surface-subtle/40 px-5 py-4 border-b border-border-subtle">
                {customizeFields}
              </div>
            </CollapsiblePanel>
          )}
          {isMobile && (
            <AppDrawer
              open={customizeOpen}
              onOpenChange={setCustomizeOpen}
              title={isCsvToJson ? 'Customize JSON output' : 'Customize CSV output'}
              description="Adjust delimiter, header mapping, and formatting options."
            >
              {customizeFields}
            </AppDrawer>
          )}

          <div className="p-4 sm:p-5 space-y-4">
            {/* Switch between File upload and Paste text */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SegmentedControl
                value={inputMode}
                ariaLabel="Input method"
                size="sm"
                onValueChange={(val) => setInputMode(val as 'file' | 'paste')}
                options={[
                  { value: 'file', label: 'Upload file' },
                  { value: 'paste', label: 'Paste text' },
                ]}
              />

              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setInputMode('paste');
                  setRawInput(isCsvToJson ? SAMPLE_CSV : SAMPLE_JSON);
                  setInputVersion((v) => v + 1);
                  setSourceFile(null);
                  setResult(null);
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
                accept={acceptAttr}
                title={isCsvToJson ? 'Drop a CSV or TSV file' : 'Drop a JSON file'}
                formatsHint={isCsvToJson ? 'CSV, TSV' : 'JSON'}
                limitHint="Max 20 MB · Runs locally in your browser"
                onFiles={(files) => {
                  if (files[0]) void handleFileSelected(files[0]);
                }}
              />
            ) : (
              <div className="space-y-2">
                <label htmlFor="csv-json-input" className="text-xs font-semibold text-foreground block">
                  {sourceFile
                    ? `Loaded: ${sourceFile.name}`
                    : isCsvToJson
                      ? 'CSV or TSV input'
                      : 'JSON input (object or array)'}
                </label>
                <textarea
                  id="csv-json-input"
                  value={rawInput}
                  onChange={(e) => {
                    setRawInput(e.target.value);
                    setInputVersion((v) => v + 1);
                    if (error) setError('');
                  }}
                  rows={7}
                  spellCheck={false}
                  placeholder={
                    isCsvToJson
                      ? 'name,role,score\nAsha,Designer,94'
                      : '[{"name": "Asha", "profile": {"role": "Designer"}}]'
                  }
                  className="w-full rounded-lg border border-border-control bg-background px-3 py-2.5 text-xs sm:text-sm font-mono text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ph-no-capture"
                />
              </div>
            )}

            {!isCsvToJson && (
              <p className="inline-flex items-start gap-1.5 text-xs text-muted-foreground">
                <AlertTriangle className="size-3.5 shrink-0 mt-0.5 text-warning-ink" />
                <span>
                  Nested JSON objects flatten into dot-notation columns (e.g. user.name); arrays serialize cleanly inside cells.
                </span>
              </p>
            )}

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-x-6 gap-y-1.5 pt-3 border-t border-border-subtle font-mono text-xs text-muted-foreground tabular-nums">
              <span>
                Mode: <strong className="text-foreground">{isCsvToJson ? 'CSV → JSON' : 'JSON → CSV'}</strong>
              </span>
              <span>
                Input: <strong className="text-foreground">{formatBytes(inputBytes)}</strong>
              </span>
              <span>
                Headers: <strong className="text-foreground">{includeHeader ? 'On' : 'Off'}</strong>
              </span>
              <span>
                {isCsvToJson ? 'Format' : 'Safety'}:{' '}
                <strong className="text-foreground">
                  {isCsvToJson ? (prettyJson ? 'Indented' : 'Minified') : protectFormulas ? 'Guarded' : 'Raw'}
                </strong>
              </span>
            </div>

            {isStale && (
              <p role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-warning-ink">
                <AlertTriangle className="size-3.5 shrink-0" />
                Input or options changed. Convert again to refresh output.
              </p>
            )}

            {error && <ToolErrorBanner message={error} onRetry={rawInput.trim() ? handleConvert : undefined} />}
          </div>
        </div>

        {/* Output Stage */}
        {hasFreshResult && result && (
          <div className="px-4 py-4 sm:px-5 space-y-4 bg-card animate-rb-fade-in border-t border-border-subtle">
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
                  <p className="text-sm font-semibold text-foreground">Ready to download</p>
                  <p className="font-mono text-xs text-muted-foreground tabular-nums truncate">
                    {result.direction === 'csv-to-json' ? 'JSON' : 'CSV'} · {formatBytes(result.byteSize)} · {result.rowCount} {result.rowCount === 1 ? 'row' : 'rows'} · {result.columns.length} {result.columns.length === 1 ? 'col' : 'cols'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <ActionTooltip label={copied ? 'Copied' : 'Copy output'}>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={copied ? 'Copied output' : 'Copy output'}
                    onClick={handleCopy}
                  >
                    {copied ? <Check className="size-4 text-success-ink" /> : <Copy className="size-4" />}
                  </Button>
                </ActionTooltip>
                <ActionTooltip label={result.direction === 'csv-to-json' ? 'Download .JSON' : 'Download .CSV'}>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={result.direction === 'csv-to-json' ? 'Download JSON file' : 'Download CSV file'}
                    onClick={handleDownload}
                  >
                    <Download className="size-4" />
                  </Button>
                </ActionTooltip>
              </div>
            </div>

            <SegmentedControl
              value={previewTab}
              ariaLabel="Output preview mode"
              size="sm"
              onValueChange={(v) => setPreviewTab(v as 'table' | 'raw')}
              options={[
                {
                  value: 'table',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Table2 className="size-3.5" />
                      Table ({Math.min(25, result.rowCount)} of {result.rowCount})
                    </span>
                  ),
                },
                {
                  value: 'raw',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <FileSpreadsheet className="size-3.5" />
                      {result.direction === 'csv-to-json' ? 'JSON text' : 'CSV text'}
                    </span>
                  ),
                },
              ]}
            />

            {previewTab === 'table' ? (
              <div className="overflow-x-auto rounded-lg border border-border-subtle ph-no-capture">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead className="bg-surface-sunken border-b border-border-subtle">
                    <tr>
                      {result.columns.map((col, idx) => (
                        <th key={`${col}-${idx}`} className="px-3 py-2 font-semibold text-foreground whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {result.previewRows.map((row, rowIdx) => (
                      <tr key={rowIdx} className="hover:bg-surface-subtle/50">
                        {result.columns.map((col, colIdx) => (
                          <td
                            key={`${rowIdx}-${colIdx}`}
                            className="px-3 py-2 text-muted-foreground max-w-[260px] truncate"
                            title={row[col] ?? ''}
                          >
                            {row[col] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <pre className="p-4 rounded-lg bg-surface-sunken text-xs font-mono text-foreground overflow-x-auto max-h-[360px] ph-no-capture">
                {rawPreviewText}
              </pre>
            )}
          </div>
        )}

        <ProcessingStageOverlay
          open={processing}
          title={isCsvToJson ? 'Parsing CSV to JSON…' : 'Flattening JSON to CSV…'}
          progress={null}
          stage="process"
          detail="Converting locally in your browser"
          onCancel={handleCancel}
        />
      </div>
    </div>
  );
};

export const CsvToJsonTool = () => <CsvJsonTool direction="csv-to-json" />;
export const JsonToCsvTool = () => <CsvJsonTool direction="json-to-csv" />;

export default CsvJsonTool;
