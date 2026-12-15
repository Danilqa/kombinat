import { createContext, use, type ReactNode } from 'react';

interface CustomRoute {
  path: string;
  element: ReactNode;
}

interface PageCustomization {
  title?: string;
  banner?: ReactNode;
}

interface PagesCustomization {
  routines?: PageCustomization;
}

export interface Customization {
  home?: ReactNode;
  // Takes the place of the inbox and daemon status in the header of the home page.
  homeHeaderActions?: ReactNode;
  announcement?: ReactNode;
  footer?: ReactNode;
  routes?: CustomRoute[];
  pages?: PagesCustomization;
}

export const CustomizationContext = createContext<Customization>({});

export function useCustomization(): Customization {
  return use(CustomizationContext);
}
