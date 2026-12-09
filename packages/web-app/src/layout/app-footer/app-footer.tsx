import { ArrowUpRight } from 'lucide-react';
import { Icon } from 'design-system';
import { Box, Text, VStack } from 'design-system/primitives';
import type { ReactNode } from 'react';
import { CHANGELOG_URL, GITHUB_REPO_URL } from 'domains/release/constants';
import { useDaemonStatus } from '@web-app/domains/daemon/queries';

interface FooterLinkProps {
  href: string;
  children: ReactNode;
}

function FooterLink({ href, children }: FooterLinkProps) {
  return (
    <Text
      href={href}
      target="_blank"
      rel="noreferrer"
      as="a"
      hoverTone="fg"
      className="group inline-flex items-center gap-0.5 transition-colors"
    >
      {children}
      {/* Takes back the icon's inner padding, so the gap before the next "·" matches the others. */}
      <Icon
        icon={ArrowUpRight}
        size="xs"
        className="-mr-0.75 transition-transform duration-md ease-out-quint group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
      />
    </Text>
  );
}

interface CopyrightProps {
  owner: string;
}

function Copyright({ owner }: CopyrightProps) {
  const { data } = useDaemonStatus();
  return (
    <>
      {data?.version !== undefined && `v${data.version} · `}© {new Date().getFullYear()}{' '}
      <Text tone="fg">{owner}</Text> · <FooterLink href={CHANGELOG_URL}>Changelog</FooterLink> ·{' '}
      <FooterLink href={GITHUB_REPO_URL}>GitHub</FooterLink>
    </>
  );
}

interface AppFooterProps {
  owner?: string;
}

export function AppFooter({ owner = 'Kombinat' }: AppFooterProps) {
  return (
    <VStack
      as="footer"
      align="center"
      gap="5"
      className="mx-auto w-full max-w-page px-4 pb-10 sm:px-6"
    >
      <Box aria-hidden="true" as="span" surface="line-fade" className="h-px w-full max-w-md" />
      <Text as="p" variant="caption" weight="normal" tone="muted">
        <Copyright owner={owner} />
      </Text>
    </VStack>
  );
}
