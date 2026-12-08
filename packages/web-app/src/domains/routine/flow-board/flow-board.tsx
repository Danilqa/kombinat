import { isMatching } from 'ts-pattern';

import { Badge } from 'design-system';
import type { Flow, FlowCard, RoutineSummary } from 'domains/routine/types';
import { getFlowCardStateLabel, listFlowCards } from 'domains/routine/utils';
import type { RunRecord } from 'domains/run/types';
import { FlowBoardCard } from './flow-board-card';

const MAX_CARDS = 12;

interface FlowBoardColumnProps {
  title: string;
  note: string;
  cards: FlowCard[];
  stepCount: number;
}

function FlowBoardColumn({ title, note, cards, stepCount }: FlowBoardColumnProps) {
  return (
    <section
      aria-label={title}
      className="flex min-w-52 flex-1 basis-0 flex-col gap-2 rounded-xl border border-line bg-surface p-2"
    >
      <header className="flex min-w-0 items-center gap-2 px-1 pt-1">
        <h3 className="truncate text-body-sm font-medium text-fg">{title}</h3>
        <Badge variant="ghost" size="small">
          {cards.length}
        </Badge>
      </header>
      <p className="truncate px-1 text-body-sm text-fg-muted" title={note}>
        {note}
      </p>
      {cards.map(card => (
        <FlowBoardCard
          key={`${card.start.routine}/${card.start.id}`}
          card={card}
          stepCount={stepCount}
        />
      ))}
    </section>
  );
}

interface FlowBoardProps {
  flow: Flow<RoutineSummary>;
  runs: RunRecord[];
}

export function FlowBoard({ flow, runs }: FlowBoardProps) {
  const cards = listFlowCards(flow, runs).slice(0, MAX_CARDS);
  const stepCount = flow.steps.length;
  const waiting = cards.filter(card => isMatching({ state: 'needs_you' }, card));
  return (
    <div className="relative flex gap-3 overflow-x-auto pb-2">
      <FlowBoardColumn
        title={getFlowCardStateLabel('needs_you')}
        note="Failed or blocked runs"
        cards={waiting}
        stepCount={stepCount}
      />
      {flow.steps.map((step, index) => (
        <FlowBoardColumn
          key={step[0]?.name}
          title={`Step ${index + 1}`}
          note={step.map(routine => routine.name).join(', ')}
          cards={cards.filter(
            card => !isMatching({ state: 'needs_you' }, card) && card.step === index,
          )}
          stepCount={stepCount}
        />
      ))}
    </div>
  );
}
