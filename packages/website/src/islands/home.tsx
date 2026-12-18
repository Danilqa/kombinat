import { Tooltip } from 'design-system';
import { GetStarted, HomeHero, WelcomeStack } from '../layout';

export function HomeIsland() {
  return (
    <Tooltip.Provider delayDuration={300}>
      <HomeHero />
      <WelcomeStack />
      <GetStarted />
    </Tooltip.Provider>
  );
}
