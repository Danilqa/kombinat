import { ArrowUpRight } from 'lucide-react';
import { Icon } from 'design-system';
import { Box, Text, VStack } from 'design-system/primitives';
import { Fragment, type ReactNode } from 'react';
import { CHANGELOG_URL, GITHUB_REPO_URL, WEBSITE_URL } from 'domains/release/constants';

declare const __BUILD_VERSION__: string;
declare const __BUILD_DATE__: string;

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

const KOMBINAT_LINK = <FooterLink href={WEBSITE_URL}>Kombinat</FooterLink>;

interface AppFooterProps {
  owner?: ReactNode;
  links?: FooterLinkItem[];
}

export function AppFooter({ owner = KOMBINAT_LINK, links = LINKS }: AppFooterProps) {
  return (
    <VStack
      as="footer"
      align="center"
      gap="5"
      className="relative z-raised mx-auto w-full max-w-page px-4 pb-10 sm:px-6"
    >
      <Box aria-hidden="true" as="span" surface="line-fade" className="h-px w-full max-w-md" />
      <VStack align="center" gap="1">
        <Text as="p" variant="caption" weight="normal" tone="muted">
          © {new Date().getFullYear()} <Text tone="fg">{owner}</Text>
        </Text>
        <Text as="p" variant="caption" weight="normal" tone="muted">
          {links.map(({ label, href }, index) => (
            <Fragment key={href}>
              {index > 0 && ' · '}
              <FooterLink href={href}>{label}</FooterLink>
            </Fragment>
          ))}
        </Text>
        <Text as="p" variant="caption" weight="normal" tone="muted">
          {`v${__BUILD_VERSION__} · Built ${__BUILD_DATE__}`}
        </Text>
      </VStack>
    </VStack>
  );
}
