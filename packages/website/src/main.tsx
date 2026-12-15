import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, loadInitialPage } from 'web-app/app';
import { CHANGELOG_URL, GITHUB_REPO_URL } from 'domains/release/constants';
import { AppFooter } from 'web-app/layout';
import { CHANGELOG_PATH, DESIGN_SYSTEM_URL } from './constants';
import { installDemoApi } from './demo-api/install';
import { GithubLink, StarBar } from './layout';
import { ChangelogPage } from './pages/changelog';
import { HomePage } from './pages/home';
import './index.css';

installDemoApi();
await loadInitialPage();

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Missing #root element');

createRoot(rootElement).render(
  <StrictMode>
    <App
      customization={{
        announcement: <StarBar />,
        home: <HomePage />,
        homeHeaderActions: <GithubLink />,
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
        pages: { routines: { title: 'Demo routines' } },
      }}
    />
  </StrictMode>,
);
