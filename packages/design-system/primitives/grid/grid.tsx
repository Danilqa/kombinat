import type { ComponentProps, ElementType } from 'react';
import { Slot } from 'radix-ui';
import type { VariantProps } from 'tailwind-variants';
import { gridVariants } from './grid-variants';

type GridElement =
  | 'div'
  | 'span'
  | 'section'
  | 'header'
  | 'footer'
  | 'aside'
  | 'main'
  | 'nav'
  | 'article'
  | 'ul'
  | 'ol'
  | 'li'
  | 'dl'
  | 'dt'
  | 'dd'
  | 'figure'
  | 'form'
  | 'fieldset'
  | 'label'
  | 'p'
  | 'pre'
  | 'code'
  | 'time'
  | 'button'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'a';

interface GridOwnProps<Element extends GridElement> extends VariantProps<typeof gridVariants> {
  as?: Element;
  asChild?: boolean;
  className?: string | undefined;
}

type GridProps<Element extends GridElement = 'div'> = GridOwnProps<Element> &
  Omit<ComponentProps<Element>, keyof GridOwnProps<Element>>;

export function Grid<Element extends GridElement = 'div'>({
  as,
  asChild = false,
  className,
  variant,
  tone,
  weight,
  font,
  leading,
  isNumeric,
  hoverTone,
  groupHoverTone,
  isUnderlined,
  hasHoverUnderline,
  surface,
  hoverSurface,
  focusSurface,
  groupHoverSurface,
  border,
  borderSide,
  isDashed,
  hoverBorder,
  focusBorder,
  focusWithinBorder,
  divider,
  radius,
  shadow,
  focusShadow,
  focusRing,
  hasInnerFocusRing,
  hoverEffect,
  gap,
  gapX,
  gapY,
  align,
  ...props
}: GridProps<Element>) {
  const Comp: ElementType = asChild ? Slot.Root : (as ?? 'div');
  return (
    <Comp
      data-slot="grid"
      className={
        gridVariants({
          variant,
          tone,
          weight,
          font,
          leading,
          isNumeric,
          hoverTone,
          groupHoverTone,
          isUnderlined,
          hasHoverUnderline,
          surface,
          hoverSurface,
          focusSurface,
          groupHoverSurface,
          border,
          borderSide,
          isDashed,
          hoverBorder,
          focusBorder,
          focusWithinBorder,
          divider,
          radius,
          shadow,
          focusShadow,
          focusRing,
          hasInnerFocusRing,
          hoverEffect,
          gap,
          gapX,
          gapY,
          align,
          className,
        }) || undefined
      }
      {...props}
    />
  );
}
