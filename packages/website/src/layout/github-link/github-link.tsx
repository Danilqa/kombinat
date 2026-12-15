import { ArrowUpRight } from 'lucide-react';
import { Icon } from 'design-system';
import { HStack } from 'design-system/primitives';
import { REPO_URL } from '../../constants';
import { GithubMark } from './github-mark';

export function GithubLink() {
  return (
    <HStack
      asChild
      align="center"
      gap="1.5"
      radius="md"
      variant="body"
      weight="medium"
      tone="secondary"
      hoverTone="fg"
      className="group h-8 px-2 transition-colors"
    >
      <a href={REPO_URL} target="_blank" rel="noreferrer">
        <GithubMark />
        GitHub
        <Icon
          icon={ArrowUpRight}
          size="xs"
          tone="muted"
          hoverTone="fg"
          className="transition-transform duration-md ease-out-quint group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </a>
    </HStack>
  );
}
