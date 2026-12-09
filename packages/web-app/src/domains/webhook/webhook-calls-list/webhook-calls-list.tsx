import { Link } from 'react-router';
import { match } from 'ts-pattern';
import { Badge, type BadgeVariant, EmptyState, RelativeTime } from 'design-system';
import { Box, Text, HStack } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import { getWebhookPath } from 'domains/routine/utils';
import type { WebhookCall, WebhookCallOutcome } from 'domains/webhook/types';
import { getWebhookCallOutcomeLabel, getWebhookCallStatusLabel } from 'domains/webhook/utils';
import { formatBytes } from 'utils/number-format';
import { getRunPath } from '@web-app/paths';

function getStatusVariant(outcome: WebhookCallOutcome): BadgeVariant {
  return match(outcome)
    .with('started', 'continued', 'queued', (): BadgeVariant => 'positive')
    .with('ignored', (): BadgeVariant => 'neutral')
    .with('disabled', 'queue_full', (): BadgeVariant => 'warning')
    .with('rejected', 'timed_out', (): BadgeVariant => 'negative')
    .exhaustive();
}

interface WebhookCallRowProps {
  routine: RoutineName;
  call: WebhookCall;
}

function WebhookCallRow({ routine, call }: WebhookCallRowProps) {
  const label = getWebhookCallOutcomeLabel(call.outcome);
  // A queued call's run does not exist until the queue reaches it.
  const runId = match(call.outcome)
    .with('queued', () => null)
    .otherwise(() => call.runId);
  return (
    <Box as="li" className="space-y-1.5 px-4 py-3">
      <HStack isWrapping align="center" gapX="2" gapY="1" className="min-w-0">
        <Badge variant={getStatusVariant(call.outcome)} size="small">
          {getWebhookCallStatusLabel(call)}
        </Badge>
        {runId !== null ? (
          <Text
            asChild
            hasHoverUnderline
            variant="body"
            weight="medium"
            tone="fg"
            className="truncate"
          >
            <Link to={getRunPath(routine, runId)}>{label}</Link>
          </Text>
        ) : (
          <Text variant="body" weight="medium" tone="fg" className="truncate">
            {label}
          </Text>
        )}
        <Text
          variant="body-sm"
          tone="muted"
          isNumeric
          className="ml-auto shrink-0 pl-2 max-sm:ml-0 max-sm:basis-full max-sm:pl-0"
        >
          <RelativeTime iso={call.receivedAt} /> · {formatBytes(call.bytes)}
        </Text>
      </HStack>
      {call.reason !== null && (
        <Text as="p" variant="body-sm" tone="negative" className="wrap-break-word">
          {call.reason}
        </Text>
      )}
      {call.preview === '' ? (
        <Text as="p" variant="body-sm" tone="muted">
          Empty body
        </Text>
      ) : (
        <Text
          as="pre"
          font="mono"
          variant="caption"
          tone="secondary"
          className="line-clamp-3 break-all whitespace-pre-wrap"
        >
          {call.preview}
        </Text>
      )}
    </Box>
  );
}

interface WebhookCallsListProps {
  routine: RoutineName;
  calls: WebhookCall[];
  hasWebhook: boolean;
}

export function WebhookCallsList({ routine, calls, hasWebhook }: WebhookCallsListProps) {
  if (calls.length === 0) {
    return (
      <EmptyState>
        {hasWebhook ? (
          <>
            Calls to{' '}
            <Text as="code" font="mono">
              POST {getWebhookPath(routine)}
            </Text>{' '}
            show up here.
          </>
        ) : (
          'The new items of its poll show up here.'
        )}
      </EmptyState>
    );
  }
  return (
    <Box aria-label="Webhook calls" as="ul" divider="default">
      {calls.map(call => (
        <WebhookCallRow key={call.id} routine={routine} call={call} />
      ))}
    </Box>
  );
}
