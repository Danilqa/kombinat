import type { Meta, StoryObj } from '@storybook/react-vite';
import { CalendarClock, Webhook } from 'lucide-react';
import { Badge } from '../badge';
import { Button } from '../button';
import { HStack, Text } from '../primitives';
import * as Process from './process';

const meta = {
  title: 'Components/Process',
  component: Process.Root,
  subcomponents: {
    'Process.Label': Process.Label,
    'Process.Trigger': Process.Trigger,
    'Process.Connector': Process.Connector,
    'Process.Steps': Process.Steps,
    'Process.Step': Process.Step,
    'Process.StepRow': Process.StepRow,
    'Process.StepBody': Process.StepBody,
  },
} satisfies Meta<typeof Process.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Process.Root className="max-w-2xl">
      <Process.Label>Trigger</Process.Label>
      <Process.Trigger
        icon={CalendarClock}
        title="Weekdays at 08:00"
        description="Starts research-participants"
      />
      <Process.Connector variant="dotted" label={<Process.Label>Steps</Process.Label>} />
      <Process.Steps aria-label="Steps">
        <Process.Step>
          <Process.StepRow
            number={1}
            title="Research participants"
            description="Finds information online about the external participants of the meeting"
          />
        </Process.Step>
        <Process.Step>
          <Process.StepRow
            number={2}
            title="Find past meetings"
            description="Searches for earlier meetings with the same title or participants in the internal knowledge base, and the notes that were taken in them"
          />
        </Process.Step>
        <Process.Step>
          <Process.StepRow
            number={3}
            title="Gather context"
            description="Looks for messages, issues and documents that relate to the topic"
          />
        </Process.Step>
      </Process.Steps>
    </Process.Root>
  ),
};

export const WithAside: Story = {
  render: () => (
    <Process.Root className="max-w-2xl">
      <Process.Label>Trigger</Process.Label>
      <Process.Trigger
        icon={Webhook}
        title="Webhook"
        description="Starts triage-issues"
        action={
          <Button variant="secondary" size="small">
            Run now
          </Button>
        }
      />
      <Process.Connector variant="dotted" label={<Process.Label>Steps</Process.Label>} />
      <Process.Steps aria-label="Steps">
        <Process.Step>
          <Process.StepRow
            number={1}
            title="triage-issues"
            description="Sorts new issues by the area of the code they touch"
            aside={
              <>
                <Badge variant="positive">Succeeded</Badge>
                <Text variant="body-sm" tone="muted">
                  2 hr ago
                </Text>
              </>
            }
          />
        </Process.Step>
        <Process.Step>
          <Process.StepRow
            number={2}
            title="Your approval"
            description="You approve what triage-issues found before fix-issues starts"
            aside={<Badge variant="warning">1 waiting</Badge>}
          />
        </Process.Step>
      </Process.Steps>
    </Process.Root>
  ),
};

export const Expanded: Story = {
  render: () => (
    <Process.Root className="max-w-2xl">
      <Process.Steps aria-label="Steps">
        <Process.Step>
          <Process.StepRow
            number={1}
            title="Your approval"
            description="You approve what product-discovery found before product-engineer starts"
            aside={<Badge variant="warning">1 waiting</Badge>}
          />
          <Process.StepBody>
            <Text as="p" variant="body-sm" tone="prose">
              Three teams asked for a calendar export this month. Two of them use it to plan the
              week ahead.
            </Text>
            <HStack isWrapping justify="end" gap="2" className="mt-3">
              <Button variant="tertiary" size="small">
                Decline
              </Button>
              <Button variant="secondary" size="small">
                Ask for changes
              </Button>
              <Button size="small">Approve</Button>
            </HStack>
          </Process.StepBody>
        </Process.Step>
      </Process.Steps>
    </Process.Root>
  ),
};

export const SeveralRows: Story = {
  render: () => (
    <Process.Root className="max-w-2xl">
      <Process.Steps aria-label="Steps">
        <Process.Step>
          <Process.StepRow
            asChild
            number={1}
            title="tech-lead"
            description="Reviews the pull requests of the night"
            aside={<Badge variant="info">Running</Badge>}
          >
            <a href="#tech-lead" />
          </Process.StepRow>
          <Process.StepRow
            asChild
            title="security-review"
            description="Checks the same pull requests for secrets and unsafe calls"
            aside={
              <Text variant="body-sm" tone="muted">
                No runs yet
              </Text>
            }
          >
            <a href="#security-review" />
          </Process.StepRow>
        </Process.Step>
        <Process.Step>
          <Process.StepRow
            asChild
            number={2}
            title="release-notes"
            description="Writes the notes of the next release"
          >
            <a href="#release-notes" />
          </Process.StepRow>
        </Process.Step>
      </Process.Steps>
    </Process.Root>
  ),
};

export const Dimmed: Story = {
  render: () => (
    <Process.Root className="max-w-2xl">
      <Process.Steps aria-label="Steps">
        <Process.Step>
          <Process.StepRow
            number={1}
            title="triage-issues"
            description="Sorted 12 issues by area"
            aside={<Badge variant="negative">Failed</Badge>}
          />
        </Process.Step>
        <Process.Step>
          <Process.StepRow number={2} isDimmed title="fix-issues" description="Not reached" />
        </Process.Step>
      </Process.Steps>
    </Process.Root>
  ),
};
