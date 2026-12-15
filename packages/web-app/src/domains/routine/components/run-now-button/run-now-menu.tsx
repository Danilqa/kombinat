import { useRef, type ReactNode, type Ref } from 'react';
import { ChevronDown, Repeat } from 'lucide-react';
import { Button, DropdownMenu, Icon, Tooltip } from 'design-system';
import type { RoutineName } from 'domains/routine/ids';
import { RunLaterMenuItems } from './run-later-menu-items';

export type RunNowVariant = 'primary' | 'secondary';

export type RunNowForm = 'later' | 'several';

interface RunNowMenuProps {
  routine: RoutineName;
  variant: RunNowVariant;
  menu: ReactNode;
  scheduledTime: string | null;
  isUnavailable: boolean;
  triggerRef: Ref<HTMLButtonElement>;
  onScheduledNoteClose: () => void;
  onRunLater: (at: Date) => void;
  onFormOpen: (form: RunNowForm) => void;
}

export function RunNowMenu({
  routine,
  variant,
  menu,
  scheduledTime,
  isUnavailable,
  triggerRef,
  onScheduledNoteClose,
  onRunLater,
  onFormOpen,
}: RunNowMenuProps) {
  const requestedForm = useRef<RunNowForm | null>(null);
  return (
    <Tooltip.Root
      open={scheduledTime !== null}
      onOpenChange={isOpen => {
        if (!isOpen) onScheduledNoteClose();
      }}
    >
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Tooltip.Trigger asChild>
            <Button
              ref={triggerRef}
              variant={variant}
              size="small"
              aria-label={`More ways to run ${routine}`}
              segment="last"
            >
              <Icon
                size="sm"
                icon={ChevronDown}
                className="transition-transform duration-md ease-out-quint group-data-[state=open]/button:rotate-180"
              />
            </Button>
          </Tooltip.Trigger>
        </DropdownMenu.Trigger>
        {/* Portaled clicks still bubble to the row link. */}
        <DropdownMenu.Content
          onClick={event => event.stopPropagation()}
          // Opened any sooner, the picker loses the focus to the closing menu's focus trap.
          onCloseAutoFocus={event => {
            const form = requestedForm.current;
            if (form === null) return;
            requestedForm.current = null;
            event.preventDefault();
            onFormOpen(form);
          }}
        >
          {menu}
          <DropdownMenu.Item
            disabled={isUnavailable}
            onSelect={() => {
              requestedForm.current = 'several';
            }}
          >
            <Icon icon={Repeat} size="sm" />
            Run several times…
          </DropdownMenu.Item>
          <DropdownMenu.Separator />
          <RunLaterMenuItems
            onSchedule={onRunLater}
            onPickTime={() => {
              requestedForm.current = 'later';
            }}
          />
        </DropdownMenu.Content>
      </DropdownMenu.Root>
      <Tooltip.Content collisionPadding={8} onClick={event => event.stopPropagation()}>
        Runs once at {scheduledTime}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}
