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
