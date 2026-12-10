import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from 'web-app/app';
import { AppFooter } from 'web-app/layout';
import { CHANGELOG_PATH, DESIGN_SYSTEM_URL } from './constants';
import { installDemoApi } from './demo-api/install';
import { StarBar, WelcomeBanner } from './layout';
import { ChangelogPage } from './pages/changelog';
import './index.css';

installDemoApi();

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
            extraLinks={[{ label: 'Design system', href: DESIGN_SYSTEM_URL }]}
          />
        ),
        routes: [{ path: CHANGELOG_PATH, element: <ChangelogPage /> }],
        pages: { routines: { title: 'Demo routines', banner: <WelcomeBanner /> } },
      }}
    />
  </StrictMode>,
);
