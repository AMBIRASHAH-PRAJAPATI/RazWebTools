import { useEffect, useMemo, useRef, useState } from 'react';
import { copyTextToClipboard } from '@/lib/utils';
import {
  AlertTriangle,
  Archive,
  Check,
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
import { type CsvDelimiter } from '@/lib/csvJsonUtils';
import {
  buildExcelAllSheetsZip,
  convertExcelSheetToOutput,
  parseExcelWorkbook,
  validateExcelFile,
  type ExcelConvertedResult,
  type ExcelExportFormat,
  type ParsedExcelSheet,
} from '@/lib/excelUtils';
import { downloadBlob, stripExtension } from '@/lib/imageUtils';
import { useIsMobile } from '@/lib/useIsMobile';
import {
  ProcessingStatusBar,
  ToolErrorBanner,
  formatBytes,
} from './ToolWorkspaceShell';

const RAW_PREVIEW_LIMIT = 15_000;

const DELIMITER_OPTIONS: Array<{ value: CsvDelimiter; label: string }> = [
  { value: ',', label: 'Comma' },
  { value: ';', label: 'Semicolon' },
  { value: '\t', label: 'Tab' },
  { value: '|', label: 'Pipe' },
];

const ExcelConverterTool = () => {
  const isMobile = useIsMobile();
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<ParsedExcelSheet[]>([]);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [loadingWorkbook, setLoadingWorkbook] = useState(false);

  const [format, setFormat] = useState<ExcelExportFormat>('csv');
  const [firstRowAsHeader, setFirstRowAsHeader] = useState(true);
  const [skipEmptyRows, setSkipEmptyRows] = useState(true);
  const [trimCells, setTrimCells] = useState(true);
  const [delimiter, setDelimiter] = useState<CsvDelimiter>(',');
  const [protectFormulas, setProtectFormulas] = useState(true);
  const [prettyJson, setPrettyJson] = useState(true);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const [previewTab, setPreviewTab] = useState<'table' | 'raw'>('table');
  const [converted, setConverted] = useState<ExcelConvertedResult | null>(null);
  const [convertedKey, setConvertedKey] = useState('');
  const [converting, setConverting] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const loadSeqRef = useRef(0);
  const convertSeqRef = useRef(0);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const activeSheet = sheets[activeSheetIdx] ?? sheets[0] ?? null;

  const settingsKey =
    sourceFile && activeSheet
      ? `${sourceFile.name}:${sourceFile.size}:${activeSheet.name}:${activeSheetIdx}:${format}:${firstRowAsHeader}:${skipEmptyRows}:${trimCells}:${delimiter}:${protectFormulas}:${prettyJson}`
      : '';

  const isOutputReady = Boolean(converted && convertedKey === settingsKey && !converting && !error);

  useEffect(() => {
    if (!activeSheet || !sourceFile) {
      setConverted(null);
      setConvertedKey('');
      return;
    }

    const seq = ++convertSeqRef.current;
    const keySnapshot = settingsKey;
    setConverting(true);
    setError('');
    setCopied(false);

    void convertExcelSheetToOutput(activeSheet, {
      format,
      firstRowAsHeader,
      skipEmptyRows,
      trimCells,
      delimiter,
      protectFormulas,
      prettyJson,
    })
      .then((res) => {
        if (convertSeqRef.current !== seq) return;
        setConverted(res);
        setConvertedKey(keySnapshot);
      })
      .catch((err) => {
        if (convertSeqRef.current !== seq) return;
        setConverted(null);
        setConvertedKey('');
        setError(err instanceof Error ? err.message : 'Failed to convert selected worksheet.');
      })
      .finally(() => {
        if (convertSeqRef.current === seq) {
          setConverting(false);
        }
      });
  }, [
    sourceFile,
    activeSheet,
    settingsKey,
    format,
    firstRowAsHeader,
    skipEmptyRows,
    trimCells,
    delimiter,
    protectFormulas,
    prettyJson,
  ]);

  const handleFileSelected = async (file: File) => {
    const fileErr = await validateExcelFile(file);
    if (fileErr) {
      setError(`"${file.name}": ${fileErr}`);
      return;
    }

    const mySeq = ++loadSeqRef.current;
    setError('');
    setLoadingWorkbook(true);
    setCopied(false);

    try {
      const parsedSheets = await parseExcelWorkbook(file);
      if (loadSeqRef.current !== mySeq) return;
      const firstPopulated = parsedSheets.findIndex((s) => s.rowCount > 0 && s.colCount > 0);
      setSourceFile(file);
      setSheets(parsedSheets);
      setActiveSheetIdx(firstPopulated >= 0 ? firstPopulated : 0);
      setPreviewTab('table');
    } catch (err) {
      if (loadSeqRef.current === mySeq) {
        setError(
          err instanceof Error
            ? `"${file.name}": Could not read workbook (${err.message}).`
            : `"${file.name}": Failed to parse Excel file.`
        );
      }
    } finally {
      if (loadSeqRef.current === mySeq) {
        setLoadingWorkbook(false);
      }
    }
  };

  const handleReset = () => {
    loadSeqRef.current += 1;
    convertSeqRef.current += 1;
    setSourceFile(null);
    setSheets([]);
    setActiveSheetIdx(0);
    setConverted(null);
    setConvertedKey('');
    setLoadingWorkbook(false);
    setConverting(false);
    setZipBusy(false);
    setCopied(false);
    setError('');
    setCustomizeOpen(false);
  };

  const handleDownloadSheet = () => {
    if (!converted || !isOutputReady || !sourceFile) return;
    const baseName = stripExtension(sourceFile.name);
    const safeSheet = converted.sheetName.replace(/[\\/:*?"<>|]+/g, '-').trim();
    const fileSuffix = sheets.length > 1 && safeSheet ? `-${safeSheet}` : '';
    const mime =
      converted.format === 'json'
        ? 'application/json;charset=utf-8'
        : 'text/csv;charset=utf-8';
    downloadBlob(new Blob([converted.text], { type: mime }), `${baseName}${fileSuffix}.${converted.format}`);
    toast.success('Download started');
  };

  const handleDownloadAllZip = async () => {
    if (!sourceFile || sheets.length <= 1 || zipBusy) return;
    setZipBusy(true);
    setError('');
    try {
      const { blob, filename } = await buildExcelAllSheetsZip(sheets, stripExtension(sourceFile.name), {
        format,
        firstRowAsHeader,
        skipEmptyRows,
        trimCells,
        delimiter,
        protectFormulas,
        prettyJson,
      });
      downloadBlob(blob, filename);
      toast.success('ZIP download started');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build ZIP archive.');
    } finally {
      setZipBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!converted || !isOutputReady) return;
    try {
      await copyTextToClipboard(converted.text);
      setCopied(true);
      toast.success('Copied to clipboard');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Clipboard access was denied. Use Download instead.');
    }
  };

  const rawPreviewText = useMemo(() => {
    if (!converted) return '';
    if (converted.text.length <= RAW_PREVIEW_LIMIT) return converted.text;
    return `${converted.text.slice(0, RAW_PREVIEW_LIMIT)}\n\n... Preview truncated (${formatBytes(
      converted.byteSize
    )} total). Download or copy to inspect all ${converted.rowCount} rows.`;
  }, [converted]);

  const nonEmptySheetCount = useMemo(
    () => sheets.filter((s) => s.rowCount > 0 && s.colCount > 0).length,
    [sheets]
  );

  const modifiedCount =
    (delimiter !== ',' && format === 'csv' ? 1 : 0) +
    (!prettyJson && format === 'json' ? 1 : 0) +
    (!firstRowAsHeader ? 1 : 0) +
    (!skipEmptyRows ? 1 : 0) +
    (!trimCells ? 1 : 0) +
    (!protectFormulas && format === 'csv' ? 1 : 0);

  const customizeFields = (
    <div className="space-y-4">
      {format === 'csv' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-foreground">CSV delimiter</span>
            <HelpTooltip
              label="CSV delimiter choice"
              text="Comma works with most apps; Semicolon suits regional European Excel settings; Tab produces TSV text."
            />
          </div>
          <SegmentedControl
            value={delimiter}
            ariaLabel="CSV delimiter"
            size="sm"
            onValueChange={(v) => setDelimiter(v as CsvDelimiter)}
            options={DELIMITER_OPTIONS}
          />
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
          <span className="text-xs font-semibold text-foreground">JSON layout</span>
          <SegmentedControl
            value={prettyJson ? 'pretty' : 'compact'}
            ariaLabel="JSON layout"
            size="sm"
            onValueChange={(v) => setPrettyJson(v === 'pretty')}
            options={[
              { value: 'pretty', label: 'Pretty (2-space)' },
              { value: 'compact', label: 'Minified' },
            ]}
          />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="flex items-center gap-2 min-h-[40px]">
          <label
            htmlFor="xlsx-header"
            className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer"
          >
            <Checkbox
              id="xlsx-header"
              checked={firstRowAsHeader}
              onCheckedChange={(c) => setFirstRowAsHeader(Boolean(c))}
            />
            <span>First row is header</span>
          </label>
          <HelpTooltip
            label="Header row mapping"
            text="Uses row 1 as JSON object keys and CSV column headers. Uncheck if your spreadsheet has no title row."
          />
        </div>

        <div className="flex items-center gap-2 min-h-[40px]">
          <label
            htmlFor="xlsx-empty"
            className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer"
          >
            <Checkbox
              id="xlsx-empty"
              checked={skipEmptyRows}
              onCheckedChange={(c) => setSkipEmptyRows(Boolean(c))}
            />
            <span>Skip empty rows</span>
          </label>
          <HelpTooltip
            label="Skipping blank rows"
            text="Drops completely blank rows inside the spreadsheet so CSV lines and JSON arrays stay clean."
          />
        </div>

        <div className="flex items-center gap-2 min-h-[40px]">
          <label
            htmlFor="xlsx-trim"
            className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer"
          >
            <Checkbox
              id="xlsx-trim"
              checked={trimCells}
              onCheckedChange={(c) => setTrimCells(Boolean(c))}
            />
            <span>Trim extra spaces</span>
          </label>
          <HelpTooltip
            label="Trimming whitespace"
            text="Removes accidental leading and trailing spaces inside text cells."
          />
        </div>

        {format === 'csv' && (
          <div className="flex items-center gap-2 min-h-[40px]">
            <label
              htmlFor="xlsx-guard"
              className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer"
            >
              <Checkbox
                id="xlsx-guard"
                checked={protectFormulas}
                onCheckedChange={(c) => setProtectFormulas(Boolean(c))}
              />
              <span>Spreadsheet formula guard</span>
            </label>
            <HelpTooltip
              label="Formula injection protection"
              text="Prefixes cells starting with =, +, -, or @ cleanly so opening the exported CSV will not run active spreadsheet formulas."
            />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFileSelected(f);
          e.target.value = '';
        }}
      />

      {!sourceFile && !loadingWorkbook && (
        <div className="space-y-3">
          <FileDropzone
            kind="pdf"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            title="Drop an Excel workbook (.xlsx)"
            formatsHint="XLSX · Multi-sheet selection & ZIP export"
            limitHint="Max 20 MB · Cell values only"
            onFiles={(files) => {
              if (files[0]) void handleFileSelected(files[0]);
            }}
          />
          {error && <ToolErrorBanner message={error} onRetry={() => setError('')} />}
        </div>
      )}

      {loadingWorkbook && (
        <ProcessingStatusBar status="Reading Excel sheets locally…" progress={null} />
      )}

      {sourceFile && sheets.length > 0 && (
        <div className="relative rounded-xl border border-border-subtle bg-card shadow-[var(--shadow-bench)] overflow-hidden">
          <div
            inert={zipBusy || undefined}
            aria-hidden={zipBusy || undefined}
            className="divide-y divide-border-subtle"
          >
            {/* Unified Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5">
              <div className="min-w-0 flex-1 sm:flex-initial">
                <p className="truncate font-mono text-xs sm:text-sm font-semibold text-foreground ph-mask" title={sourceFile.name}>
                  {sourceFile.name}
                </p>
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {formatBytes(sourceFile.size)} · {sheets.length} {sheets.length === 1 ? 'sheet' : 'sheets'} · {format.toUpperCase()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto sm:justify-end">
                <div className="flex items-center gap-1">
                  <ActionTooltip label="Replace workbook">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Replace workbook"
                      onClick={() => replaceInputRef.current?.click()}
                    >
                      <FilePlus2 className="size-4" />
                    </Button>
                  </ActionTooltip>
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
                </div>

                <CustomizeToggle
                  open={customizeOpen}
                  onToggle={() => setCustomizeOpen((v) => !v)}
                  controlsId="excel-customize"
                  modifiedCount={modifiedCount}
                  className="ml-auto sm:ml-0"
                />

                <Button
                  type="button"
                  disabled={!isOutputReady}
                  onClick={handleDownloadSheet}
                  className="w-full sm:w-auto sm:min-w-[148px]"
                >
                  <Download className="size-4" />
                  Download .{format.toUpperCase()}
                </Button>
              </div>
            </div>

            {!isMobile && (
              <CollapsiblePanel open={customizeOpen} id="excel-customize">
                <div className="bg-surface-subtle/40 px-5 py-4 border-b border-border-subtle">
                  {customizeFields}
                </div>
              </CollapsiblePanel>
            )}
            {isMobile && (
              <AppDrawer
                open={customizeOpen}
                onOpenChange={setCustomizeOpen}
                title="Customize export"
                description="Choose delimiter, header mapping, and cell trimming options."
              >
                {customizeFields}
              </AppDrawer>
            )}

            <div className="p-4 sm:p-5 space-y-4">
              {/* Target format visible outside Customize */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-foreground">Target format</span>
                <SegmentedControl
                  value={format}
                  ariaLabel="Target format"
                  size="sm"
                  onValueChange={(v) => setFormat(v as ExcelExportFormat)}
                  options={[
                    { value: 'csv', label: 'CSV' },
                    { value: 'json', label: 'JSON' },
                  ]}
                />
              </div>

              {sheets.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-border-subtle">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-foreground">Worksheet</span>
                    <HelpTooltip
                      label="Selecting worksheets"
                      text="Switch sheets to preview and export individually, or download all sheets together as a ZIP."
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {sheets.map((s, idx) => {
                      const active = activeSheetIdx === idx;
                      return (
                        <button
                          key={`${s.name}-${idx}`}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setActiveSheetIdx(idx)}
                          className={`min-h-[38px] px-3 rounded-md border text-xs font-mono transition-colors cursor-pointer ${
                            active
                              ? 'border-primary bg-primary-soft text-primary-ink font-semibold'
                              : 'border-border-control bg-card text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <span className="ph-mask">{s.name}</span>{' '}
                          <span className="opacity-70 tabular-nums">
                            ({s.rowCount}×{s.colCount})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="inline-flex items-start gap-1.5 text-xs text-muted-foreground">
                <AlertTriangle className="size-3.5 shrink-0 mt-0.5 text-warning-ink" />
                <span>
                  Formatting, cell colors, and Excel formulas are not kept. Cached values export cleanly as plain CSV or JSON.
                </span>
              </p>

              {error && <ToolErrorBanner message={error} />}
            </div>
          </div>

          {/* Output Stage */}
          {converting && (
            <div className="px-4 py-3 sm:px-5 border-t border-border-subtle">
              <ProcessingStatusBar status="Formatting worksheet output…" progress={null} />
            </div>
          )}

          {converted && !error && !converting && (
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
                    <p className="text-sm font-semibold text-foreground">
                      <span className="ph-mask">{converted.sheetName}</span> · {converted.format.toUpperCase()}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground tabular-nums truncate">
                      {formatBytes(converted.byteSize)} · {converted.rowCount} {converted.rowCount === 1 ? 'row' : 'rows'} · {converted.columns.length} {converted.columns.length === 1 ? 'col' : 'cols'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {nonEmptySheetCount > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!isOutputReady || zipBusy}
                      onClick={handleDownloadAllZip}
                      className="gap-1.5"
                    >
                      <Archive className="size-3.5" />
                      All {nonEmptySheetCount} (.zip)
                    </Button>
                  )}
                  <ActionTooltip label={copied ? 'Copied' : 'Copy output'}>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      disabled={!isOutputReady}
                      aria-label={copied ? 'Copied output' : 'Copy output'}
                      onClick={handleCopy}
                    >
                      {copied ? <Check className="size-4 text-success-ink" /> : <Copy className="size-4" />}
                    </Button>
                  </ActionTooltip>
                  <ActionTooltip label={`Download .${converted.format.toUpperCase()}`}>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      disabled={!isOutputReady}
                      aria-label={`Download ${converted.format.toUpperCase()} file`}
                      onClick={handleDownloadSheet}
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
                        Table ({Math.min(50, converted.rowCount)} of {converted.rowCount})
                      </span>
                    ),
                  },
                  {
                    value: 'raw',
                    label: (
                      <span className="inline-flex items-center gap-1.5">
                        <FileSpreadsheet className="size-3.5" />
                        {converted.format === 'json' ? 'JSON text' : 'CSV text'}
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
                        {converted.columns.map((col, idx) => (
                          <th key={`${col}-${idx}`} className="px-3 py-2 font-semibold text-foreground whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {converted.previewRows.map((row, rowIdx) => (
                        <tr key={rowIdx} className="hover:bg-surface-subtle/50">
                          {converted.columns.map((col, colIdx) => (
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
            open={zipBusy}
            title="Packaging worksheets…"
            progress={null}
            stage="process"
            detail="Building ZIP archive locally"
          />
        </div>
      )}
    </div>
  );
};

export default ExcelConverterTool;
