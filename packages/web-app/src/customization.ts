import { createContext, use, type ReactNode } from 'react';

export interface CustomRoute {
  path: string;
  element: ReactNode;
}

export interface Customization {
  announcement?: ReactNode;
  banner?: ReactNode;
  footer?: ReactNode;
  routes?: CustomRoute[];
  routinesTitle?: string;
}

export const CustomizationContext = createContext<Customization>({});

export function useCustomization(): Customization {
  return use(CustomizationContext);
}
