import { useState } from 'react';
import { SegmentedControl } from 'design-system';
import { Box, Grid, Text, VStack } from 'design-system/primitives';
import { GET_STARTED_ID } from './constants';
import { WAYS } from './setup-ways';
import { StepItem } from './step-item';

export function GetStarted() {
  const [wayIndex, setWayIndex] = useState(0);
  const steps = WAYS[wayIndex]?.steps ?? [];
  return (
    <Box
      as="section"
      id={GET_STARTED_ID}
      aria-labelledby={`${GET_STARTED_ID}-title`}
      className="mx-auto w-full max-w-page scroll-mt-20 px-4 pt-16 sm:px-6 sm:pt-20"
    >
      <Grid gap="10" className="lg:grid-cols-12 lg:gap-x-16">
        <VStack align="start" gap="6" className="lg:col-span-5">
          <VStack gap="3">
            <Text as="h2" id={`${GET_STARTED_ID}-title`} variant="display">
              Get started
            </Text>
            <Text variant="body" tone="secondary" className="max-w-sm text-pretty">
              Free and open source. You need Node&nbsp;24 and Claude Code or Codex, logged in.
            </Text>
          </VStack>
          <SegmentedControl.Root aria-label="How to set it up">
            {WAYS.map((way, index) => (
              <SegmentedControl.Item
                key={way.label}
                isSelected={index === wayIndex}
                onClick={() => {
                  setWayIndex(index);
                }}
              >
                {way.label}
              </SegmentedControl.Item>
            ))}
          </SegmentedControl.Root>
        </VStack>
        <VStack as="ol" gap="0" className="lg:col-span-7">
          {steps.map((step, index) => (
            <StepItem
              key={step.title}
              step={step}
              number={index + 1}
              isLast={index === steps.length - 1}
            />
          ))}
        </VStack>
      </Grid>
    </Box>
  );
}
