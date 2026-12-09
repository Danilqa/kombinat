import { createContext, use, type ReactNode } from 'react';

export interface CustomRoute {
  path: string;
  element: ReactNode;
}

export interface PageCustomization {
  title?: string;
  banner?: ReactNode;
}

export interface PagesCustomization {
  routines?: PageCustomization;
}

export interface Customization {
  announcement?: ReactNode;
  footer?: ReactNode;
  routes?: CustomRoute[];
  pages?: PagesCustomization;
}

export const CustomizationContext = createContext<Customization>({});

export function useCustomization(): Customization {
  return use(CustomizationContext);
}
