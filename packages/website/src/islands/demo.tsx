import { StrictMode } from 'react';
import { App, loadInitialPage, loadWithFonts } from 'web-app/app';
import { CHANGELOG_URL, GITHUB_REPO_URL } from 'domains/release/constants';
import { AppFooter } from 'web-app/layout';
import { HOME_PATH } from 'web-app/paths';
import { CHANGELOG_PATH, DESIGN_SYSTEM_URL } from '../constants';
import { installDemoApi } from '../demo-api/install';
import { LeaveDemo, StarBar, openSiteLinksAsDocuments } from '../layout';

installDemoApi();
openSiteLinksAsDocuments([HOME_PATH, CHANGELOG_PATH]);
await loadWithFonts(loadInitialPage());

export function DemoIsland() {
  return (
    <StrictMode>
      <App
        customization={{
          announcement: <StarBar />,
          home: <LeaveDemo href={HOME_PATH} />,
          footer: (
            <AppFooter
              owner="Daniil Sitdikov"
              links={[
                { label: 'Changelog', href: CHANGELOG_URL },
                { label: 'Design system', href: DESIGN_SYSTEM_URL },
                { label: 'GitHub', href: GITHUB_REPO_URL },
              ]}
            />
          ),
          routes: [{ path: CHANGELOG_PATH, element: <LeaveDemo href={CHANGELOG_PATH} /> }],
          pages: { routines: { title: 'Demo routines' } },
        }}
      />
    </StrictMode>
  );
}
