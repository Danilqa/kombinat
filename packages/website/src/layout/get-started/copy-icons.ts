import { Check, Copy, X, type LucideIcon } from 'lucide-react';
import type { CopyState } from 'design-system';

export const COPY_ICONS: Record<CopyState, LucideIcon> = { idle: Copy, copied: Check, failed: X };
