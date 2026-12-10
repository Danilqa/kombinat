import { MINUTE_MS } from 'utils/date-time';

export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Safari starts the download after the click returns. The URL has to outlive it.
  setTimeout(() => URL.revokeObjectURL(url), MINUTE_MS);
}
