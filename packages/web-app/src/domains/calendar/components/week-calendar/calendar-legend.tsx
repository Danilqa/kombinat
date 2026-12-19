import { Icon } from 'design-system';
import { Box, HStack } from 'design-system/primitives';
import { getBlockStyle, getBlockSurface, type BlockVariant } from './block-styles';

interface LegendItem {
  label: string;
  variant: BlockVariant;
}

const legendItems: LegendItem[] = [
  { label: 'Planned', variant: 'planned' },
  { label: 'Planned, no past runs', variant: 'plannedDefault' },
  { label: 'Succeeded', variant: 'succeeded' },
  { label: 'Failed', variant: 'failed' },
  { label: 'Timed out', variant: 'timed_out' },
  { label: 'Aborted', variant: 'aborted' },
  { label: 'Running', variant: 'running' },
  { label: 'Waiting for limit', variant: 'waiting' },
  { label: 'Retrying', variant: 'retrying' },
];

interface LegendSwatchProps {
  variant: BlockVariant;
}

function LegendSwatch({ variant }: LegendSwatchProps) {
  const icon = getBlockStyle(variant).icon;
  return (
    <HStack
      aria-hidden="true"
      as="span"
      radius="xs"
      align="center"
      justify="center"
      {...getBlockSurface(variant)}
      className="h-3.5 w-5"
    >
      {icon && <Icon icon={icon.component} size="2xs" tone={icon.tone} />}
    </HStack>
  );
}

interface CalendarLegendProps {
  isHighlightingOverlaps: boolean;
}

export function CalendarLegend({ isHighlightingOverlaps }: CalendarLegendProps) {
  return (
    <HStack
      borderSide="top"
      border="default"
      variant="body-sm"
      tone="muted"
      isWrapping
      align="center"
      className="gap-x-5 gap-y-2 px-4 py-3 sm:px-6"
    >
      {legendItems.map(item => (
        <HStack key={item.label} as="span" align="center" gap="1.5">
          <LegendSwatch variant={item.variant} />
          {item.label}
        </HStack>
      ))}
      {isHighlightingOverlaps && (
        <HStack
          as="span"
          align="center"
          gap="1.5"
          className="animate-in duration-md fade-in slide-in-from-left-1"
        >
          <Box
            as="span"
            radius="full"
            surface="surface"
            shadow="outline-negative"
            className="size-1.5"
          />
          Overlaps another routine
        </HStack>
      )}
    </HStack>
  );
}
