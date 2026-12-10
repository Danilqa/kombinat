const BYTE_UNITS = ['kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;

const numberFormatter = new Intl.NumberFormat('en');

const percentFormatter = new Intl.NumberFormat('en', {
  style: 'percent',
  maximumFractionDigits: 0,
});

const signedPercentFormatter = new Intl.NumberFormat('en', {
  style: 'percent',
  maximumFractionDigits: 0,
  signDisplay: 'exceptZero',
});

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export function formatCount(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

export function formatPercent(ratio: number): string {
  return percentFormatter.format(ratio);
}

export function formatSignedPercent(ratio: number): string {
  return signedPercentFormatter.format(ratio);
}

export function formatShare(share: number): string {
  return share > 0 && share < 0.01 ? '<1%' : formatPercent(share);
}

export function formatAddedShare(share: number): string {
  return share > 0 && share < 0.005 ? '<1%' : `+${formatPercent(share)}`;
}

// Decimal units, as Finder and Disk Utility count them.
export function formatBytes(bytes: number): string {
  if (bytes < 1000) return `${Math.round(bytes)} B`;
  const exponent = Math.min(BYTE_UNITS.length, Math.floor(Math.log10(bytes) / 3));
  const value = bytes / 1000 ** exponent;
  return new Intl.NumberFormat('en', {
    style: 'unit',
    unit: BYTE_UNITS[exponent - 1],
    unitDisplay: 'short',
    maximumFractionDigits: value < 10 ? 1 : 0,
  }).format(value);
}
