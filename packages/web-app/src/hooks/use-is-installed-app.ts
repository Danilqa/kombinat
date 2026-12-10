import { useState } from 'react';

export function useIsInstalledApp(): boolean {
  const [isInstalledApp] = useState(() => window.matchMedia('(display-mode: standalone)').matches);
  return isInstalledApp;
}
