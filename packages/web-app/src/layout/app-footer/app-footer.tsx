import { ArrowUpRight } from 'lucide-react';
import { Icon } from 'design-system';
import type { ReactNode } from 'react';
import { CHANGELOG_URL, GITHUB_REPO_URL } from 'domains/release/constants';
import { useDaemonStatus } from '@web-app/domains/daemon/queries';

interface FooterLinkProps {
  href: string;
  children: ReactNode;
}

function FooterLink({ href, children }: FooterLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="group inline-flex items-center gap-0.5 transition-colors hover:text-fg"
    >
      {children}
      {/* Takes back the icon's inner padding, so the gap before the next "·" matches the others. */}
      <Icon
        icon={ArrowUpRight}
        size="xs"
        className="-mr-0.75 transition-transform duration-md ease-out-quint group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
      />
    </a>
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
      <span className="text-fg">{owner}</span> ·{' '}
      <FooterLink href={CHANGELOG_URL}>Changelog</FooterLink> ·{' '}
      <FooterLink href={GITHUB_REPO_URL}>GitHub</FooterLink>
    </>
  );
}

interface AppFooterProps {
  owner?: string;
}

export function AppFooter({ owner = 'Kombinat' }: AppFooterProps) {
  return (
    <footer className="mx-auto flex w-full max-w-page flex-col items-center gap-5 px-4 pb-10 sm:px-6">
      <span
        aria-hidden="true"
        className="h-px w-full max-w-md bg-linear-to-r from-transparent via-line-strong to-transparent"
      />
      <p className="text-caption font-normal text-fg-muted">
        <Copyright owner={owner} />
      </p>
    </footer>
  );
}
