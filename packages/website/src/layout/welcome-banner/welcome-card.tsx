import type { ReactNode } from 'react';
import { cn } from 'design-system';
import { WelcomeBackdrop, type WelcomeBackdropKind } from './welcome-backdrop';

const PLAY_WHILE_ACTIVE_CLASS = 'paused group-data-active/slide:running';

interface WelcomeCardProps {
  backdrop: WelcomeBackdropKind;
  title: string;
  children: ReactNode;
  details?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  scene?: ReactNode;
}

export function WelcomeCard({
  backdrop,
  title,
  children,
  details,
  actions,
  aside,
  scene,
}: WelcomeCardProps) {
  return (
    <div className="@container relative h-full overflow-hidden rounded-2xl border border-line bg-surface shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <WelcomeBackdrop kind={backdrop} />
      <div
        className={cn(
          'relative grid h-full gap-6 p-5 sm:p-8 lg:gap-10',
          aside && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:items-center',
        )}
      >
        <div className="flex flex-col items-start gap-4">
          <h2
            className={cn(
              'animate-title-flow bg-[linear-gradient(90deg,#b9a8ff,#d8a7d0,#f5a97f,#d8a7d0,#b9a8ff)] bg-size-[200%_100%] bg-clip-text pb-0.5 text-[24px] leading-7.5 font-semibold tracking-[-0.02em] text-transparent sm:text-[28px] sm:leading-8.5',
              PLAY_WHILE_ACTIVE_CLASS,
            )}
          >
            {title}
          </h2>
          <div className="max-w-[56ch] text-body text-fg-secondary [&_strong]:font-medium [&_strong]:text-fg">
            {children}
          </div>
          {details && <div className="mt-2 w-full">{details}</div>}
          {actions && <div className="mt-1 flex flex-wrap items-center gap-2">{actions}</div>}
          {scene}
        </div>
        {aside && <div className="max-sm:hidden">{aside}</div>}
      </div>
    </div>
  );
}
