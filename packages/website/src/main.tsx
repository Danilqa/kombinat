import { lazy, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from 'web-app/app';
import { CHANGELOG_URL, GITHUB_REPO_URL } from 'domains/release/constants';
import { AppFooter } from 'web-app/layout';
import { CHANGELOG_PATH, DESIGN_SYSTEM_URL } from './constants';
import { installDemoApi } from './demo-api/install';
import { StarBar, WelcomeBanner } from './layout';
import './index.css';

installDemoApi();

const ChangelogPage = lazy(async () => ({
  default: (await import('./pages/changelog')).ChangelogPage,
}));

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Missing #root element');

createRoot(rootElement).render(
  <StrictMode>
    <App
      customization={{
        announcement: <StarBar />,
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
        routes: [{ path: CHANGELOG_PATH, element: <ChangelogPage /> }],
        pages: { routines: { title: 'Demo routines', banner: <WelcomeBanner /> } },
      }}
    />
  </StrictMode>,
);
