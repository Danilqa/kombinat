import { DocumentTitle } from 'web-app/layout';
import { FeaturesConveyor, GetStarted, HomeHero, WelcomeStack } from '../layout';

export function HomePage() {
  return (
    <>
      <DocumentTitle title="" />
      <HomeHero />
      <WelcomeStack />
      <GetStarted />
      <FeaturesConveyor />
    </>
  );
}
