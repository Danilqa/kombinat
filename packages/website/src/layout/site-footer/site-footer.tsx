import { CHANGELOG_URL, GITHUB_REPO_URL } from 'domains/release/constants';
import { AppFooter } from 'web-app/layout';
import { DESIGN_SYSTEM_URL } from '../../constants';

export function SiteFooter() {
  return (
    <AppFooter
      owner="Daniil Sitdikov"
      links={[
        { label: 'Changelog', href: CHANGELOG_URL },
        { label: 'Design system', href: DESIGN_SYSTEM_URL },
        { label: 'GitHub', href: GITHUB_REPO_URL },
      ]}
    />
  );
}
