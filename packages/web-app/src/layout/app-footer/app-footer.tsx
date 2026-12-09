import { ArrowUpRight } from 'lucide-react';
import { Icon } from 'design-system';
import { Box, Text, VStack } from 'design-system/primitives';
import { Fragment, type ReactNode } from 'react';
import { CHANGELOG_URL, GITHUB_REPO_URL } from 'domains/release/constants';
import { useDaemonStatus } from '@web-app/domains/daemon/queries';

interface FooterLinkItem {
  label: string;
  href: string;
}

const LINKS: FooterLinkItem[] = [
  { label: 'Changelog', href: CHANGELOG_URL },
  { label: 'GitHub', href: GITHUB_REPO_URL },
];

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
      <Text tone="fg">{owner}</Text>
    </>
  );
}

interface AppFooterProps {
  owner?: string;
  extraLinks?: FooterLinkItem[];
}

export function AppFooter({ owner = 'Kombinat', extraLinks = [] }: AppFooterProps) {
  return (
    <VStack
      as="footer"
      align="center"
      gap="5"
      className="mx-auto w-full max-w-page px-4 pb-10 sm:px-6"
    >
      <Box aria-hidden="true" as="span" surface="line-fade" className="h-px w-full max-w-md" />
      <VStack align="center" gap="1">
        <Text as="p" variant="caption" weight="normal" tone="muted">
          <Copyright owner={owner} />
        </Text>
        <Text as="p" variant="caption" weight="normal" tone="muted">
          {[...LINKS, ...extraLinks].map(({ label, href }, index) => (
            <Fragment key={href}>
              {index > 0 && ' · '}
              <FooterLink href={href}>{label}</FooterLink>
            </Fragment>
          ))}
        </Text>
      </VStack>
    </VStack>
  );
}
