import { ArrowUp, Clock, Loader } from 'lucide-react';
import { useId, useState, useTransition } from 'react';
import type { KeyboardEvent, SyntheticEvent } from 'react';
import { isMatching, match } from 'ts-pattern';

import { Button, Collapsible, Icon, Textarea } from 'design-system';
import { Box, Text, HStack } from 'design-system/primitives';
import { getAgentLabel } from 'domains/agent/utils';
import { getActiveRunMessageTiming } from 'domains/run/messages';
import { checkIsRunActive, checkIsRunWaiting } from 'domains/run/status';
import type { RunMessage, RunRecord } from 'domains/run/types';
import type { MessageTiming } from 'domains/transcript/types';
import { useSendRunMessage } from '../../queries';

interface MessageCopy {
  placeholder: string;
  hint: string | null;
}

// A finished run continues its session at once, so only a message to an active run needs a hint.
function getCopy(
  run: RunRecord,
  timing: MessageTiming | null,
  canReadWhileWorking: boolean,
): MessageCopy {
  const agent = getAgentLabel(run.agent);
  return match({ timing, isWaiting: checkIsRunWaiting(run), canReadWhileWorking })
    .with({ timing: null }, () => ({ placeholder: `Message ${agent}`, hint: null }))
    .with({ timing: 'while_working', isWaiting: true }, () => ({
      placeholder: `Tell ${agent} something before it continues`,
      hint: `${agent} reads it when the run continues.`,
    }))
    .with({ timing: 'while_working' }, () => ({
      placeholder: `Tell ${agent} something while it works`,
      hint: `${agent} reads it at its next step, without stopping the run.`,
    }))
    .with({ canReadWhileWorking: false }, () => ({
      placeholder: `Message ${agent}`,
      hint: `${agent} can't read messages while it works. It gets this one once the run ends.`,
    }))
    .otherwise(() => ({
      placeholder: `Message ${agent} for after this run`,
      hint: `${agent} gets it once the run ends.`,
    }));
}

interface RunMessageFormProps {
  run: RunRecord;
  onSend: (message: RunMessage) => void;
  onSent: () => void;
}

export function RunMessageForm({ run, onSend, onSent }: RunMessageFormProps) {
  const id = useId();
  const hintId = useId();
  const [text, setText] = useState('');
  const [isAfterRun, setIsAfterRun] = useState(false);
  const [isPending, startSending] = useTransition();
  const { mutateAsync, error } = useSendRunMessage(run.routine, run.id, onSent);
  const isActive = checkIsRunActive(run);
  const canReadWhileWorking = isMatching(
    'while_working',
    getActiveRunMessageTiming(run.agent, 'while_working'),
  );
  const timing = isActive
    ? getActiveRunMessageTiming(run.agent, isAfterRun ? 'after_run' : 'while_working')
    : null;
  const copy = getCopy(run, timing, canReadWhileWorking);
  // aria-disabled instead of disabled keeps keyboard focus on the button after it is pressed.
  const isUnavailable = isPending || text.trim() === '';

  function send(event: SyntheticEvent) {
    event.preventDefault();
    if (isUnavailable) return;
    const message: RunMessage = { text, timing: timing ?? 'while_working' };
    setText('');
    startSending(async () => {
      onSend(message);
      await mutateAsync(message).catch(() => {
        setText(current => (current === '' ? message.text : current));
      });
    });
  }

  function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) send(event);
  }

  return (
    <Box
      onSubmit={send}
      as="form"
      radius="2xl"
      borderSide="all"
      border="default"
      surface="surface"
      shadow="popover"
      focusWithinBorder="strong"
      className="p-2 transition-colors"
    >
      <HStack align="end" gap="2">
        <Text htmlFor={id} as="label" className="sr-only">
          Message
        </Text>
        <Textarea
          id={id}
          rows={1}
          value={text}
          placeholder={copy.placeholder}
          aria-describedby={copy.hint === null ? undefined : hintId}
          onChange={event => setText(event.target.value)}
          onKeyDown={sendOnEnter}
          className="field-sizing-content max-h-48 min-h-7 flex-1 resize-none px-2 py-1"
        />
        <Button
          type="submit"
          size="icon-small"
          phoneSize="medium"
          aria-disabled={isUnavailable || undefined}
        >
          {isPending ? (
            <Icon icon={Loader} size="sm" spin="regular" />
          ) : (
            <Icon icon={ArrowUp} size="md" weight="bold" />
          )}
          <Text className="sr-only">Send message</Text>
        </Button>
      </HStack>
      <Collapsible.Fold isOpen={copy.hint !== null}>
        <HStack isWrapping align="center" justify="between" gapX="3" gapY="1" className="pl-2">
          <Text id={hintId} as="p" variant="caption" tone="muted" className="py-1">
            {copy.hint}
          </Text>
          {isActive && canReadWhileWorking && (
            <Button
              type="button"
              variant="tertiary"
              size="small"
              isActive={isAfterRun}
              aria-pressed={isAfterRun}
              onClick={() => setIsAfterRun(value => !value)}
              tapArea="around"
            >
              <Icon icon={Clock} size="sm" />
              After this run ends
            </Button>
          )}
        </HStack>
      </Collapsible.Fold>
      {error && (
        <Text
          role="alert"
          as="p"
          variant="body-sm"
          tone="negative"
          className="animate-in px-2 pt-1 duration-md fade-in"
        >
          {error.message}
        </Text>
      )}
    </Box>
  );
}
