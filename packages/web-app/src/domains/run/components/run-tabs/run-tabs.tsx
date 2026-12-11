import { Search } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { isMatching } from 'ts-pattern';
import { Button, Card, Separator, Tabs, useHeightProperty } from 'design-system';
import { HStack, Text } from 'design-system/primitives';
import type { RunWithTranscript } from 'domains/run/types';
import { useTabSearchParam } from '@web-app/hooks';
import { RunChat } from '../run-chat';
import { RunMetricsSection } from '../run-metrics-section';
import { RunOutput } from '../run-output';
import { useTabScroll } from './use-tab-scroll';

export const RUN_TABS = ['information', 'transcript'] as const;

function getParent(element: HTMLElement): HTMLElement | null {
  return element.parentElement;
}

interface RunTabsProps extends RunWithTranscript {
  details: ReactNode;
}

export function RunTabs({ run, transcript, details }: RunTabsProps) {
  const hasOutput = Boolean(run.error) || Boolean(run.resultText);
  const [tab, setTab] = useTabSearchParam(RUN_TABS);
  const [searchValue, setSearchValue] = useState<string | null>(null);
  const isSearchOpen = searchValue !== null;
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const canSearch = isMatching('transcript', tab) && transcript.items.length > 0;
  const rowRef = useRef<HTMLDivElement>(null);
  const setRowHeight = useHeightProperty('--section-header-height', getParent);
  const rememberScroll = useTabScroll(tab, rowRef);

  function handleTabChange(value: string) {
    rememberScroll();
    setTab(value);
    setSearchValue(null);
  }

  function handleSearchClose() {
    setSearchValue(null);
    searchButtonRef.current?.focus();
  }

  return (
    <Tabs.Root value={tab} onValueChange={handleTabChange} className="gap-4">
      <HStack
        ref={row => {
          rowRef.current = row;
          return setRowHeight(row);
        }}
        align="center"
        justify="between"
        gap="2"
        surface="page"
        className="sticky top-below-page-header z-sticky -my-2 py-2"
      >
        <Tabs.List>
          <Tabs.Trigger value="information">Information</Tabs.Trigger>
          <Tabs.Trigger value="transcript">
            Transcript & chat
            <Text tone="secondary" isNumeric>
              {transcript.eventCount}
            </Text>
          </Tabs.Trigger>
        </Tabs.List>
        {canSearch && (
          <Button
            ref={searchButtonRef}
            variant="tertiary"
            size="icon-small"
            phoneSize="large"
            className="max-sm:-my-0.5"
            isActive={isSearchOpen}
            aria-expanded={isSearchOpen}
            onClick={() => (isSearchOpen ? handleSearchClose() : setSearchValue(''))}
          >
            <Search aria-hidden="true" />
            <Text className="sr-only">Search the transcript</Text>
          </Button>
        )}
      </HStack>
      <Tabs.Content value="information" className="space-y-10">
        <Card.Root>
          {details}
          {hasOutput && (
            <>
              <Separator />
              <RunOutput run={run} />
            </>
          )}
        </Card.Root>
        {run.metrics !== null && <RunMetricsSection metrics={run.metrics} />}
      </Tabs.Content>
      <Tabs.Content value="transcript" isKeptMounted className="data-[state=active]:animate-none">
        <RunChat
          run={run}
          transcript={transcript}
          searchValue={searchValue}
          onSearchValueChange={setSearchValue}
          onSearchClose={handleSearchClose}
        />
      </Tabs.Content>
    </Tabs.Root>
  );
}
