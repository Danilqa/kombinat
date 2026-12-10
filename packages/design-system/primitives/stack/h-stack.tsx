import type { ComponentProps, ElementType } from 'react';
import { Slot } from 'radix-ui';
import type { VariantProps } from 'tailwind-variants';
import { hStackVariants } from './stack-variants';

type HStackElement =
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

interface HStackOwnProps<Element extends HStackElement> extends VariantProps<
  typeof hStackVariants
> {
  as?: Element;
  asChild?: boolean;
  className?: string | undefined;
}

type HStackProps<Element extends HStackElement = 'div'> = HStackOwnProps<Element> &
  Omit<ComponentProps<Element>, keyof HStackOwnProps<Element>>;

export function HStack<Element extends HStackElement = 'div'>({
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
  justify,
  isWrapping,
  ...props
}: HStackProps<Element>) {
  const Comp: ElementType = asChild ? Slot.Root : (as ?? 'div');
  return (
    <Comp
      data-slot="h-stack"
      className={
        hStackVariants({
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
          justify,
          isWrapping,
          className,
        }) || undefined
      }
      {...props}
    />
  );
}
