import { ArrowDown, ArrowRight } from 'lucide-react';
import { Card } from 'design-system';
import type { Flow, RoutineSummary } from 'domains/routine/types';
import { FlowMapNode } from './flow-map-node';

interface FlowMapProps {
  flow: Flow<RoutineSummary>;
}

export function FlowMap({ flow }: FlowMapProps) {
  return (
    <Card.Root className="relative overflow-x-auto">
      <ol
        aria-label={`Steps of the flow that starts with ${flow.start}`}
        className="flex flex-col gap-2 p-4 sm:w-max sm:flex-row sm:items-start"
      >
        {flow.steps.map((step, index) => (
          <li
            key={step[0]?.name}
            className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start"
          >
            {index > 0 && (
              <span aria-hidden="true" className="flex justify-center text-fg-muted sm:pt-14">
                <ArrowDown className="size-3.5 sm:hidden" />
                <ArrowRight className="size-3.5 max-sm:hidden" />
              </span>
            )}
            <section
              aria-label={`Step ${index + 1}`}
              className="flex min-w-0 flex-col gap-2 sm:w-60"
            >
              <h3 className="text-body-sm text-fg-muted">Step {index + 1}</h3>
              {step.map(routine => (
                <FlowMapNode key={routine.name} routine={routine} />
              ))}
            </section>
          </li>
        ))}
      </ol>
    </Card.Root>
  );
}
