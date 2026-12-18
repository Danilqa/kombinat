import type { LucideIcon } from 'lucide-react';
import { Icon } from '../icon';
import { cn } from '../utils';

interface ConveyorItem {
  icon: LucideIcon;
  label: string;
}

interface ConveyorProps {
  label: string;
  items: ConveyorItem[];
  className?: string;
}

const SPEED_PX_PER_S = 36;
const ROLLERS = Array.from({ length: 40 }, (_, index) => index);
const COPIES = [0, 1];
const PAUSABLE_ANIMATION_CLASS =
  'group-hover:paused group-data-offscreen:paused motion-reduce:animate-none';

function Roller() {
  return (
    <span
      className={cn(
        'block shrink-0 animate-conveyor-roller text-line-strong',
        PAUSABLE_ANIMATION_CLASS,
      )}
    >
      <svg
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        className="block icon-sm"
      >
        <circle cx="6" cy="6" r="5.25" />
        <path d="M6 6V1.5M6 6l3.9 2.25M6 6 2.1 8.25" />
      </svg>
    </span>
  );
}

function pauseWhileOffscreen(root: HTMLDivElement) {
  const observer = new IntersectionObserver(entries => {
    root.toggleAttribute('data-offscreen', !entries.some(entry => entry.isIntersecting));
  });
  observer.observe(root);
  return () => observer.disconnect();
}

export function Conveyor({ label, items, className }: ConveyorProps) {
  function observeCopyWidth(copy: HTMLDivElement) {
    const root = copy.closest<HTMLElement>('[data-slot="conveyor"]');
    if (!root) return;
    const update = () =>
      root.style.setProperty('--conveyor-duration', `${copy.offsetWidth / SPEED_PX_PER_S}s`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(copy);
    return () => observer.disconnect();
  }

  return (
    <div
      ref={pauseWhileOffscreen}
      data-slot="conveyor"
      className={cn('group overflow-hidden mask-x-from-90% mask-x-to-100%', className)}
    >
      <div className={cn('flex w-max animate-conveyor-belt', PAUSABLE_ANIMATION_CLASS)}>
        {COPIES.map(copy => (
          <div
            key={copy}
            ref={copy === 0 ? observeCopyWidth : undefined}
            aria-hidden={copy > 0 || undefined}
            className="flex shrink-0 flex-col"
          >
            <ul aria-label={copy === 0 ? label : undefined} className="flex gap-2 pr-2">
              {items.map(({ icon, label: itemLabel }) => (
                <li
                  key={itemLabel}
                  className="flex items-center gap-1.5 rounded-md border border-line bg-showcase px-2.5 py-1 text-body-sm whitespace-nowrap text-fg-muted"
                >
                  <Icon icon={icon} size="sm" tone="faint" />
                  {itemLabel}
                </li>
              ))}
            </ul>
            <div className="h-1.5 border-y border-line bg-raised bg-[repeating-linear-gradient(90deg,var(--line-strong)_0_1px,transparent_1px_10px)]" />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="flex gap-5 px-3 pt-0.5">
        {ROLLERS.map(roller => (
          <Roller key={roller} />
        ))}
      </div>
    </div>
  );
}

export type { ConveyorItem };
