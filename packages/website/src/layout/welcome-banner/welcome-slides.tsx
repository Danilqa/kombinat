import type { ReactNode } from 'react';
import { Text } from 'design-system/primitives';
import { ORCHESTRATION_REASONS } from './orchestration-reasons';
import { ReasonList } from './reason-list';
import { RoutineFile } from './routine-file';
import { WelcomeCard } from './welcome-card';

export interface WelcomeSlide {
  label: string;
  content: ReactNode;
}

export const SETUP_SLIDE: WelcomeSlide = {
  label: 'Setup',
  content: (
    <WelcomeCard backdrop="ribbon" title="No tears, no hassle" aside={<RoutineFile />}>
      <Text as="p">
        A routine is one markdown file: its settings on top, its task below. Merge it and it runs.
      </Text>
    </WelcomeCard>
  ),
};

export const ORCHESTRATION_SLIDE: WelcomeSlide = {
  label: 'Orchestration',
  content: (
    <WelcomeCard
      backdrop="ripples"
      title="Orchestration"
      details={<ReasonList reasons={ORCHESTRATION_REASONS} />}
    >
      <Text as="p">
        Kombinat handles limits, busy models and long chains of work. Your routine finishes instead
        of failing halfway.
      </Text>
    </WelcomeCard>
  ),
};
