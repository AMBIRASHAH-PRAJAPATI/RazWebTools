import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { captureEvent } from "./posthog"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Triggers a browser file download from an object or remote URL.
 */
export function triggerDownload(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  const dot = filename.lastIndexOf('.');
  captureEvent('tool_output_downloaded', {
    file_extension: dot >= 0 ? filename.slice(dot + 1).toLowerCase() : undefined,
  });
}

/**
 * Copies text to the clipboard and records a privacy-safe copy event (no text content sent).
 */
export async function copyTextToClipboard(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
  captureEvent('tool_output_copied', { format: 'text' });
}
