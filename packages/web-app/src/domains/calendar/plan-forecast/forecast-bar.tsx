import { Box, HStack } from 'design-system/primitives';

type LegendSwatch = 'fg' | 'fg-muted' | 'negative';

interface LegendItemProps {
  label: string;
  swatch: LegendSwatch;
}

function LegendItem({ label, swatch }: LegendItemProps) {
  return (
    <HStack as="span" align="center" gap="1.5">
      <Box aria-hidden="true" as="span" radius="full" surface={swatch} className="h-1.5 w-3" />
      {label}
    </HStack>
  );
}

interface ForecastBarProps {
  usedRatio: number;
  plannedRatio: number;
}

// The bar stretches past the limit when the forecast does, so the mark at 100% stays in view.
export function ForecastBar({ usedRatio, plannedRatio }: ForecastBarProps) {
  const used = Math.min(usedRatio, 1);
  const total = usedRatio + plannedRatio;
  const scale = Math.max(1, total);
  const plannedInLimit = Math.max(0, Math.min(total, 1) - used);
  const overLimit = Math.max(0, total - Math.max(1, used));
  const toWidth = (ratio: number) => `${(ratio / scale) * 100}%`;
  return (
    <Box className="space-y-2">
      <Box aria-hidden="true" className="relative">
        <HStack radius="full" surface="overlay" className="h-1.5 overflow-hidden">
          <Box as="span" surface="fg" style={{ width: toWidth(used) }} />
          <Box as="span" surface="fg-muted" style={{ width: toWidth(plannedInLimit) }} />
          <Box as="span" surface="negative" style={{ width: toWidth(overLimit) }} />
        </HStack>
        {total > 1 && (
          <Box
            as="span"
            radius="full"
            surface="fg"
            className="absolute -inset-y-1 w-0.5 -translate-x-1/2"
            style={{ left: toWidth(1) }}
          />
        )}
      </Box>
      <HStack variant="body-sm" tone="muted" isWrapping className="gap-x-4 gap-y-1">
        <LegendItem label="Used" swatch="fg" />
        <LegendItem label="Planned runs" swatch="fg-muted" />
        {overLimit > 0 && <LegendItem label="Over the limit" swatch="negative" />}
      </HStack>
    </Box>
  );
}
