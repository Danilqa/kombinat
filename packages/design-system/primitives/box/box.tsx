import type { ComponentProps, ElementType } from 'react';
import { Slot } from 'radix-ui';
import type { VariantProps } from 'tailwind-variants';
import { boxVariants } from './box-variants';

type BoxElement =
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
  | 'a'
  | 'hr'
  | 'img';

interface BoxOwnProps<Element extends BoxElement> extends VariantProps<typeof boxVariants> {
  as?: Element;
  asChild?: boolean;
  className?: string | undefined;
}

type BoxProps<Element extends BoxElement = 'div'> = BoxOwnProps<Element> &
  Omit<ComponentProps<Element>, keyof BoxOwnProps<Element>>;

export function Box<Element extends BoxElement = 'div'>({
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
  ...props
}: BoxProps<Element>) {
  const Comp: ElementType = asChild ? Slot.Root : (as ?? 'div');
  return (
    <Comp
      data-slot="box"
      className={
        boxVariants({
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
          className,
        }) || undefined
      }
      {...props}
    />
  );
}
