import type { ComponentProps, ElementType } from 'react';
import { Slot } from 'radix-ui';
import type { VariantProps } from 'tailwind-variants';
import { vStackVariants } from './stack-variants';

type VStackElement =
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

interface VStackOwnProps<Element extends VStackElement> extends VariantProps<
  typeof vStackVariants
> {
  as?: Element;
  asChild?: boolean;
  className?: string | undefined;
}

type VStackProps<Element extends VStackElement = 'div'> = VStackOwnProps<Element> &
  Omit<ComponentProps<Element>, keyof VStackOwnProps<Element>>;

export function VStack<Element extends VStackElement = 'div'>({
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
}: VStackProps<Element>) {
  const Comp: ElementType = asChild ? Slot.Root : (as ?? 'div');
  return (
    <Comp
      data-slot="v-stack"
      className={
        vStackVariants({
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
