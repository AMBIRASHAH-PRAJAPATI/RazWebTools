import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  QrCode,
  RotateCcw,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CollapsiblePanel, CustomizeToggle } from '@/components/ui/collapsible';
import { ColorPicker } from '@/components/ui/color-picker';
import { AppDrawer } from '@/components/ui/drawer';
import { FileDropzone } from '@/components/ui/dropzone';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented';
import { AppSelect } from '@/components/ui/select';
import { toast } from '@/components/ui/toast';
import { ActionTooltip, HelpTooltip } from '@/components/ui/tooltip';
import { canvasToBlob, downloadBlob, loadImageElement, validateImageFile } from '@/lib/imageUtils';
import { useIsMobile } from '@/lib/useIsMobile';
import { useObjectUrl } from '@/lib/useObjectUrl';
import { ToolErrorBanner, formatBytes } from './ToolWorkspaceShell';

type QrTab = 'create' | 'scan';
type PayloadKind = 'url' | 'text' | 'wifi' | 'email' | 'phone';
type EccLevel = 'M' | 'Q' | 'H';

function escapeWifiField(val: string) {
  return val.replace(/([\\;,:"])/g, '\\$1');
}

const QrCodeTool = () => {
  const isMobile = useIsMobile();
  const [tab, setTab] = useState<QrTab>('create');

  // Create mode state
  const [kind, setKind] = useState<PayloadKind>('url');
  const [urlText, setUrlText] = useState('https://razwebtools.pages.dev');
  const [plainText, setPlainText] = useState('');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiAuth, setWifiAuth] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [emailAddr, setEmailAddr] = useState('');
  const [emailSubj, setEmailSubj] = useState('');
  const [phoneNum, setPhoneNum] = useState('');

  const [fgHex, setFgHex] = useState('#141413');
  const [bgHex, setBgHex] = useState('#ffffff');
  const [qrSize, setQrSize] = useState<256 | 512 | 1024>(512);
  const [ecc, setEcc] = useState<EccLevel>('M');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Scan mode state
  const [scanFile, setScanFile] = useState<File | null>(null);
  const scanPreviewUrl = useObjectUrl();
  const [decodedText, setDecodedText] = useState('');
  const [scanError, setScanError] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const payload = (() => {
    if (kind === 'url') return urlText.trim();
    if (kind === 'text') return plainText;
    if (kind === 'wifi') {
      if (!wifiSsid.trim()) return '';
      const passPart = wifiAuth === 'nopass' ? '' : `P:${escapeWifiField(wifiPass)};`;
      return `WIFI:T:${wifiAuth};S:${escapeWifiField(wifiSsid)};${passPart};`;
    }
    if (kind === 'email') {
      if (!emailAddr.trim()) return '';
      const q = emailSubj.trim() ? `?subject=${encodeURIComponent(emailSubj.trim())}` : '';
      return `mailto:${emailAddr.trim()}${q}`;
    }
    if (!phoneNum.trim()) return '';
    return `tel:${phoneNum.trim()}`;
  })();

  const effectiveEcc: EccLevel = logoFile ? 'H' : ecc;

  const modifiedCount =
    (fgHex.toLowerCase() !== '#141413' ? 1 : 0) +
    (bgHex.toLowerCase() !== '#ffffff' ? 1 : 0) +
    (qrSize !== 512 ? 1 : 0) +
    (ecc !== 'M' ? 1 : 0) +
    (logoFile ? 1 : 0);

  useEffect(() => {
    if (tab !== 'create') return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    const render = async () => {
      if (!payload) {
        const ctx = canvas.getContext('2d');
        canvas.width = 320;
        canvas.height = 320;
        if (ctx) {
          ctx.fillStyle = bgHex;
          ctx.fillRect(0, 0, 320, 320);
        }
        return;
      }

      const QRCode = (await import('qrcode')).default;
      if (cancelled) return;
      await QRCode.toCanvas(canvas, payload, {
        width: 320,
        margin: 2,
        errorCorrectionLevel: effectiveEcc,
        color: { dark: fgHex, light: bgHex },
      });

      if (logoFile && !cancelled) {
        try {
          const { img, url } = await loadImageElement(logoFile);
          try {
            if (cancelled) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            const boxSide = Math.round(canvas.width * 0.22);
            const x = Math.round((canvas.width - boxSide) / 2);
            const y = Math.round((canvas.height - boxSide) / 2);
            ctx.fillStyle = bgHex;
            ctx.fillRect(x - 4, y - 4, boxSide + 8, boxSide + 8);
            ctx.drawImage(img, x, y, boxSide, boxSide);
          } finally {
            URL.revokeObjectURL(url);
          }
        } catch {
          // Skip logo stamp if decode fails.
        }
      }
    };

    render().catch((e) => {
      if (!cancelled) {
        setError(e instanceof Error ? e.message : 'Could not render QR code.');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [tab, payload, fgHex, bgHex, effectiveEcc, logoFile]);

  const handleDownloadPng = async () => {
    if (!payload) {
      setError('Enter text, a link, or network details first.');
      return;
    }
    setError('');
    try {
      const QRCode = (await import('qrcode')).default;
      const exportCanvas = document.createElement('canvas');
      await QRCode.toCanvas(exportCanvas, payload, {
        width: qrSize,
        margin: 2,
        errorCorrectionLevel: effectiveEcc,
        color: { dark: fgHex, light: bgHex },
      });

      if (logoFile) {
        const { img, url } = await loadImageElement(logoFile);
        try {
          const ctx = exportCanvas.getContext('2d');
          if (ctx) {
            const boxSide = Math.round(exportCanvas.width * 0.22);
            const x = Math.round((exportCanvas.width - boxSide) / 2);
            const y = Math.round((exportCanvas.height - boxSide) / 2);
            ctx.fillStyle = bgHex;
            ctx.fillRect(x - 6, y - 6, boxSide + 12, boxSide + 12);
            ctx.drawImage(img, x, y, boxSide, boxSide);
          }
        } finally {
          URL.revokeObjectURL(url);
        }
      }

      const blob = await canvasToBlob(exportCanvas, 'image/png');
      downloadBlob(blob, `qrcode_${qrSize}px.png`);
      toast.success('PNG download started');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'QR PNG export failed.');
    }
  };

  const handleDownloadSvg = async () => {
    if (!payload) {
      setError('Enter text, a link, or network details first.');
      return;
    }
    setError('');
    try {
      const QRCode = (await import('qrcode')).default;
      const svgText = await QRCode.toString(payload, {
        type: 'svg',
        margin: 2,
        errorCorrectionLevel: effectiveEcc,
        color: { dark: fgHex, light: bgHex },
      });
      const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      downloadBlob(blob, 'qrcode.svg');
      toast.success('SVG download started');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'QR SVG export failed.');
    }
  };

  const handleLogoPick = (file: File) => {
    const err = validateImageFile(file);
    if (err) {
      setError(`Logo: ${err}`);
      return;
    }
    setError('');
    setLogoFile(file);
  };

  const handleResetStyle = () => {
    setFgHex('#141413');
    setBgHex('#ffffff');
    setQrSize(512);
    setEcc('M');
    setLogoFile(null);
  };

  const handleScanFile = async (file: File) => {
    const err = validateImageFile(file);
    if (err) {
      setScanError(`"${file.name}": ${err}`);
      return;
    }
    setScanError('');
    setDecodedText('');
    setCopied(false);

    try {
      const { img, url } = await loadImageElement(file);
      scanPreviewUrl.setUrl(url);
      setScanFile(file);

      const maxSide = 1400;
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable.');
      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);

      const jsQR = (await import('jsqr')).default;
      const code = jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
      if (code?.data) {
        setDecodedText(code.data);
        toast.success('QR code decoded');
      } else {
        setScanError('No readable QR code was detected in this image. Try a clearer crop or higher-contrast photo.');
      }
    } catch {
      setScanError(`Could not decode "${file.name}".`);
    }
  };

  const isHttpUrl = /^https?:\/\/\S+$/i.test(decodedText.trim());

  const handleCopyDecoded = async () => {
    if (!decodedText) return;
    try {
      await navigator.clipboard.writeText(decodedText);
      setCopied(true);
      toast.success('Copied to clipboard');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setScanError('Clipboard copy failed in this browser.');
    }
  };

  const customizeFields = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-2.5">
            <ColorPicker value={fgHex} onValueChange={setFgHex} ariaLabel="QR foreground color" />
            <span className="text-xs font-semibold text-foreground">Dots</span>
          </div>
          <div className="flex items-center gap-2.5">
            <ColorPicker value={bgHex} onValueChange={setBgHex} ariaLabel="QR background color" />
            <span className="text-xs font-semibold text-foreground">Background</span>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={modifiedCount === 0}
          onClick={handleResetStyle}
          className="text-xs text-muted-foreground hover:text-foreground gap-1.5"
        >
          <RotateCcw className="size-3.5" />
          Reset
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-foreground block">PNG export size</span>
          <AppSelect
            ariaLabel="PNG export size"
            value={String(qrSize)}
            mono
            className="w-full"
            onValueChange={(v) => setQrSize(Number(v) as 256 | 512 | 1024)}
            options={[
              { value: '256', label: '256×256 px' },
              { value: '512', label: '512×512 px' },
              { value: '1024', label: '1024×1024 px' },
            ]}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-foreground">Error correction</span>
            <HelpTooltip
              label="What is QR error correction?"
              text="Higher levels add backup data so the QR code still scans even if scratched or covered. Adding a center logo sets this to 30% automatically."
            />
          </div>
          <AppSelect
            ariaLabel="Error correction level"
            value={effectiveEcc}
            disabled={Boolean(logoFile)}
            mono
            className="w-full"
            onValueChange={(v) => setEcc(v as EccLevel)}
            options={[
              { value: 'M', label: 'ECC M (15%)' },
              { value: 'Q', label: 'ECC Q (25%)' },
              { value: 'H', label: 'ECC H (30%)' },
            ]}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border-subtle">
        <span className="text-xs text-muted-foreground truncate">
          {logoFile ? (
            <>
              Center logo: <strong className="text-foreground ph-mask">{logoFile.name}</strong>
            </>
          ) : (
            'Optional center logo (PNG, JPG, WebP)'
          )}
        </span>
        <input
          ref={logoInputRef}
          type="file"
          accept="image/*,.png,.jpg,.jpeg,.webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) handleLogoPick(f);
          }}
        />
        <div className="flex items-center gap-1.5">
          {logoFile && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Remove center logo"
              onClick={() => setLogoFile(null)}
              className="size-9 text-muted-foreground hover:text-destructive-ink"
            >
              <Trash2 className="size-4" />
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => logoInputRef.current?.click()}
            className="gap-1.5"
          >
            <ImagePlus className="size-3.5" />
            {logoFile ? 'Change logo' : 'Add logo'}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {tab === 'create' ? (
        <div className="rounded-xl border border-border-subtle bg-card shadow-[var(--shadow-bench)] overflow-hidden divide-y divide-border-subtle">
          {/* Unified Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5">
            <SegmentedControl
              value={tab}
              ariaLabel="QR code tool mode"
              size="sm"
              onValueChange={(v) => setTab(v as QrTab)}
              options={[
                {
                  value: 'create',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <QrCode className="size-3.5" />
                      Create
                    </span>
                  ),
                },
                {
                  value: 'scan',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <ScanLine className="size-3.5" />
                      Scan
                    </span>
                  ),
                },
              ]}
            />

            <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto sm:justify-end">
              <CustomizeToggle
                open={customizeOpen}
                onToggle={() => setCustomizeOpen((v) => !v)}
                controlsId="qr-customize"
                modifiedCount={modifiedCount}
              />
              <Button
                type="button"
                variant="outline"
                disabled={!payload}
                onClick={handleDownloadSvg}
                className="gap-1.5"
              >
                <Download className="size-4" />
                SVG
              </Button>
              <Button
                type="button"
                disabled={!payload}
                onClick={handleDownloadPng}
                className="gap-1.5 flex-1 sm:flex-initial"
              >
                <Download className="size-4" />
                PNG ({qrSize}px)
              </Button>
            </div>
          </div>

          {!isMobile && (
            <CollapsiblePanel open={customizeOpen} id="qr-customize">
              <div className="bg-surface-subtle/40 px-5 py-4 border-b border-border-subtle">
                {customizeFields}
              </div>
            </CollapsiblePanel>
          )}
          {isMobile && (
            <AppDrawer
              open={customizeOpen}
              onOpenChange={setCustomizeOpen}
              title="Customize QR code"
              description="Adjust colors, export resolution, error correction, and optional logo."
            >
              {customizeFields}
            </AppDrawer>
          )}

          <div className="p-4 sm:p-5 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              <div className="md:col-span-7 space-y-4">
                <SegmentedControl
                  value={kind}
                  ariaLabel="QR code content type"
                  size="sm"
                  onValueChange={(v) => setKind(v as PayloadKind)}
                  options={[
                    { value: 'url', label: 'URL' },
                    { value: 'text', label: 'Text' },
                    { value: 'wifi', label: 'Wi-Fi' },
                    { value: 'email', label: 'Email' },
                    { value: 'phone', label: 'Phone' },
                  ]}
                />

                {kind === 'url' && (
                  <div className="space-y-1.5">
                    <label htmlFor="qr-url" className="text-xs font-semibold text-foreground block">
                      Website URL
                    </label>
                    <Input
                      id="qr-url"
                      type="url"
                      value={urlText}
                      onChange={(e) => setUrlText(e.target.value)}
                      placeholder="https://example.com"
                      className="font-mono"
                    />
                  </div>
                )}

                {kind === 'text' && (
                  <div className="space-y-1.5">
                    <label htmlFor="qr-text" className="text-xs font-semibold text-foreground block">
                      Text content
                    </label>
                    <textarea
                      id="qr-text"
                      rows={4}
                      value={plainText}
                      onChange={(e) => setPlainText(e.target.value)}
                      placeholder="Enter any message or snippet…"
                      className="w-full rounded-lg border border-border-control bg-background px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                )}

                {kind === 'wifi' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label htmlFor="qr-ssid" className="text-xs font-semibold text-foreground block">
                        Wi-Fi name (SSID)
                      </label>
                      <Input
                        id="qr-ssid"
                        type="text"
                        value={wifiSsid}
                        onChange={(e) => setWifiSsid(e.target.value)}
                        placeholder="Office_WiFi"
                        className="font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-foreground block">Security</span>
                      <AppSelect
                        ariaLabel="Wi-Fi security type"
                        value={wifiAuth}
                        mono
                        className="w-full"
                        onValueChange={(v) => setWifiAuth(v as 'WPA' | 'WEP' | 'nopass')}
                        options={[
                          { value: 'WPA', label: 'WPA / WPA2 / WPA3' },
                          { value: 'WEP', label: 'WEP' },
                          { value: 'nopass', label: 'None (Open)' },
                        ]}
                      />
                    </div>
                    {wifiAuth !== 'nopass' && (
                      <div className="sm:col-span-2 space-y-1.5">
                        <label htmlFor="qr-pass" className="text-xs font-semibold text-foreground block">
                          Password
                        </label>
                        <Input
                          id="qr-pass"
                          type="text"
                          value={wifiPass}
                          onChange={(e) => setWifiPass(e.target.value)}
                          placeholder="Network password"
                          className="font-mono"
                        />
                      </div>
                    )}
                  </div>
                )}

                {kind === 'email' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <label htmlFor="qr-email" className="text-xs font-semibold text-foreground">
                          Email address
                        </label>
                        <HelpTooltip
                          label="How Email QR codes open"
                          text="Builds a standard mailto link. Built-in camera apps open your mail app."
                        />
                      </div>
                      <Input
                        id="qr-email"
                        type="email"
                        value={emailAddr}
                        onChange={(e) => setEmailAddr(e.target.value)}
                        placeholder="hello@example.com"
                        className="font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="qr-subj" className="text-xs font-semibold text-foreground block">
                        Subject (optional)
                      </label>
                      <Input
                        id="qr-subj"
                        type="text"
                        value={emailSubj}
                        onChange={(e) => setEmailSubj(e.target.value)}
                        placeholder="Quick question"
                        className="font-mono"
                      />
                    </div>
                  </div>
                )}

                {kind === 'phone' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <label htmlFor="qr-phone" className="text-xs font-semibold text-foreground">
                        Phone number
                      </label>
                      <HelpTooltip
                        label="Phone QR number format"
                        text="Start with + and your country code (e.g. +1 or +91) so phone cameras dial cleanly."
                      />
                    </div>
                    <Input
                      id="qr-phone"
                      type="tel"
                      value={phoneNum}
                      onChange={(e) => setPhoneNum(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="font-mono"
                    />
                  </div>
                )}
              </div>

              <div className="md:col-span-5 flex flex-col items-center gap-2.5 p-4 rounded-lg bg-surface-sunken">
                <canvas
                  ref={previewCanvasRef}
                  width={320}
                  height={320}
                  className="w-52 h-52 sm:w-56 sm:h-56 rounded-md bg-white shadow-sm"
                />
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {payload ? `${payload.length} chars · ECC ${effectiveEcc}` : 'Enter content above'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-x-6 gap-y-1.5 pt-3 border-t border-border-subtle font-mono text-xs text-muted-foreground tabular-nums">
              <span>
                Type: <strong className="text-foreground">{kind.toUpperCase()}</strong>
              </span>
              <span>
                PNG size: <strong className="text-foreground">{qrSize}×{qrSize} px</strong>
              </span>
              <span>
                Error level: <strong className="text-foreground">{effectiveEcc}</strong>
              </span>
              <span>
                SVG: <strong className="text-foreground">{logoFile ? 'Plain QR' : 'Vector'}</strong>
              </span>
            </div>

            {error && <ToolErrorBanner message={error} onRetry={() => setError('')} />}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-border-subtle bg-card shadow-[var(--shadow-bench)] overflow-hidden divide-y divide-border-subtle">
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5">
            <SegmentedControl
              value={tab}
              ariaLabel="QR code tool mode"
              size="sm"
              onValueChange={(v) => setTab(v as QrTab)}
              options={[
                {
                  value: 'create',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <QrCode className="size-3.5" />
                      Create
                    </span>
                  ),
                },
                {
                  value: 'scan',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <ScanLine className="size-3.5" />
                      Scan
                    </span>
                  ),
                },
              ]}
            />

            {scanFile && (
              <ActionTooltip label="Scan another image">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Scan another image"
                  onClick={() => {
                    scanPreviewUrl.clear();
                    setScanFile(null);
                    setDecodedText('');
                    setScanError('');
                  }}
                  className="text-muted-foreground hover:text-destructive-ink"
                >
                  <RotateCcw className="size-4" />
                </Button>
              </ActionTooltip>
            )}
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {!scanFile && (
              <FileDropzone
                kind="image"
                accept="image/*,.png,.jpg,.jpeg,.webp,.gif"
                title="Drop a QR code screenshot or photo"
                formatsHint="PNG, JPG, WebP, GIF"
                limitHint="Decodes URLs, Wi-Fi & text locally"
                onFiles={(files) => {
                  if (files[0]) void handleScanFile(files[0]);
                }}
              />
            )}

            {scanFile && (
              <div className="space-y-4">
                <p className="font-mono text-xs text-muted-foreground truncate">
                  <strong className="text-foreground ph-mask">{scanFile.name}</strong> · {formatBytes(scanFile.size)}
                </p>

                {scanPreviewUrl.url && (
                  <div className="flex justify-center bg-surface-sunken rounded-lg p-3">
                    <img
                      src={scanPreviewUrl.url}
                      alt="Scanned QR input"
                      className="max-h-[240px] w-auto rounded-md"
                    />
                  </div>
                )}

                {decodedText && (
                  <div className="space-y-3 pt-3 border-t border-border-subtle">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">Decoded content</span>
                      <div className="flex items-center gap-1.5">
                        <ActionTooltip label={copied ? 'Copied' : 'Copy text'}>
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            aria-label={copied ? 'Copied decoded text' : 'Copy decoded text'}
                            onClick={handleCopyDecoded}
                          >
                            {copied ? <Check className="size-4 text-success-ink" /> : <Copy className="size-4" />}
                          </Button>
                        </ActionTooltip>
                        {isHttpUrl && (
                          <Button asChild size="sm" className="gap-1.5">
                            <a href={decodedText.trim()} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="size-3.5" />
                              Open link
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                    <pre className="text-xs font-mono whitespace-pre-wrap break-all text-foreground bg-surface-sunken p-3 rounded-lg ph-no-capture">
                      {decodedText}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {scanError && <ToolErrorBanner message={scanError} onRetry={() => setScanError('')} />}
          </div>
        </div>
      )}
    </div>
  );
};

export default QrCodeTool;
