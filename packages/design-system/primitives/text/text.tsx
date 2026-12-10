import type { ComponentProps, ElementType } from 'react';
import { Slot } from 'radix-ui';
import type { VariantProps } from 'tailwind-variants';
import { textVariants } from './text-variants';

type TextElement =
  | 'span'
  | 'p'
  | 'div'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'dt'
  | 'dd'
  | 'li'
  | 'code'
  | 'pre'
  | 'time'
  | 'label'
  | 'legend'
  | 'strong'
  | 'figcaption'
  | 'a';

interface TextOwnProps<Element extends TextElement> extends VariantProps<typeof textVariants> {
  as?: Element;
  asChild?: boolean;
  className?: string | undefined;
}

type TextProps<Element extends TextElement = 'span'> = TextOwnProps<Element> &
  Omit<ComponentProps<Element>, keyof TextOwnProps<Element>>;

export function Text<Element extends TextElement = 'span'>({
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
  ...props
}: TextProps<Element>) {
  const Comp: ElementType = asChild ? Slot.Root : (as ?? 'span');
  return (
    <Comp
      data-slot="text"
      className={
        textVariants({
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
          className,
        }) || undefined
      }
      {...props}
    />
  );
}
