# Design system

The design system is the only place where Kombinat's UI gets its look. The dashboard and the website put its components together and place them on the page. They never restyle them.

Its Storybook shows every token and component: https://kombinat.tech/design-system/. Run it with `pnpm --filter design-system storybook`.

## The rules

1. **A class uses a token.** Colours, text styles, radii, shadows, layers, durations and icon sizes come from `styles/index.css`. Tailwind's own palette and scales do not exist here: `bg-red-500`, `text-sm` and `font-bold` are not classes.
2. **A component's look comes from its props.** A caller picks a variant, such as `<Button size="small" phoneSize="large">`. A `className` on a design-system component only places it.
3. **A missing look is a new variant.** When no variant fits, add one to the component, with a story. Do not patch the component from the outside.
4. **An icon is an `Icon`.** Its size, colour and stroke come from props.
5. **Lint and the story tests check all of this.** `pnpm validate` and CI fail on a rule that is broken. There is no `eslint-disable`.

## Tokens

| Scale        | Classes                                                                                                                                                                                           | Storybook              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Colours      | Surfaces `page` `surface` `raised` `overlay` `hover` `pressed`, lines `line-faint` `line` `line-strong`, text `fg` `fg-prose` `fg-secondary` `fg-muted` `fg-faint`                                | Foundations/Colors     |
|              | Status `positive` `negative` `warning` `info`, each with `-soft` and `-tint`, and `neutral-soft` `neutral-tint`                                                                                   |                        |
|              | See-through `scrim` `glass` `glass-light` `shade` `info-line`, brand `brand-violet` `brand-pink` `brand-peach` and the gradient `bg-brand-flow`                                                   |                        |
| Text styles  | `text-display` `text-title-lg` `text-title-md` `text-title-sm` `text-body` `text-body-sm` `text-caption` `text-nav` `text-nav-sm`, and `eyebrow`                                                  | Foundations/Typography |
| Font weights | `font-normal` `font-medium` `font-semibold`                                                                                                                                                       | Foundations/Typography |
| Spacing      | Padding, gap and space: 0, px, 0.5 to 4 by 0.5, then 5, 6, 8, 10, 12, 16 and 20. One step is 4px                                                                                                  | Foundations/Spacing    |
| Radii        | `rounded-xs` `rounded-sm` `rounded-md` `rounded-lg` `rounded-xl` `rounded-xl-inner` `rounded-2xl` `rounded-full`                                                                                  | Foundations/Radius     |
| Shadows      | `shadow-popover` `shadow-focus` `shadow-highlight` `shadow-outline-negative` and the `shadow-stripe-*` of calendar blocks                                                                         | Foundations/Shadows    |
| Layers       | `z-behind` `z-fade` `z-marker` `z-raised` `z-sticky` `z-header` `z-floating` `z-overlay` `z-skip-link`                                                                                            | Foundations/Layers     |
| Durations    | `duration-xs` (100ms) `duration-sm` (150ms) `duration-md` (200ms) `duration-lg` (300ms) `duration-xl` (500ms), the same for `delay-*` and `animation-duration-*`, and the easing `ease-out-quint` | Foundations/Motion     |
| Icon sizes   | `2xs` (10px) `xs` (12px) `sm` (14px) `md` (16px), through `Icon`                                                                                                                                  | Foundations/Icons      |

The text styles grow on phones, so `text-body` is 13px on a laptop and 16px on a phone. The root font size is 14px, so a rem step such as `max-w-3xl` is not the px value its name suggests.

An opacity on a colour, such as `bg-page/70`, is not allowed in the apps. A see-through colour is a token, such as `bg-glass`.

## Components and their props

| Component                  | Props that set its look                                                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                   | `variant`, `size` (`small`, `medium`, `nav`, `icon-small`, `icon-medium`), `phoneSize` (`small`, `medium`, `large`, `field`), `isIconOnPhone`, `tapArea`, `isActive`, `isGlass` |
| `ButtonGroup`              | Holds Buttons with `segment="first"` and `segment="last"`, as in a split button                                                                                                 |
| `Badge`                    | `variant`, `size`, `isMono`                                                                                                                                                     |
| `Icon`                     | `size`, `tone`, `weight`, `spin`, `isFilled`, `isLineAligned`, `hoverTone`, `openTone`                                                                                          |
| `Card.Root`                | `padding` (`none`, `small`, `medium`, `large`), `hasFocusBorder`                                                                                                                |
| `Callout`                  | `tone` (`neutral`, `info`, `warning`) on the root, `icon` and `iconTone` on the title                                                                                           |
| `Table.Head`, `Table.Cell` | `align`, and `tone` on a cell. The table sets `tabular-nums`, and a row with `onClick` gets the pointer                                                                         |
| `Input`, `Select`          | `isMono` for names and paths. Both are 44px tall on a phone                                                                                                                     |
| `SegmentedControl`         | `isSelected` on each item                                                                                                                                                       |
| `CodeBlock`, `Tooltip`     | `tone`, and `isMono` on a tooltip                                                                                                                                               |
| `Popover.Content`          | `isFlush` for content that brings its own padding, such as a `Command`                                                                                                          |
| `Command.Root`             | `size` (`large` in the search dialog, `small` in a popover)                                                                                                                     |
| `DayBar`                   | `size`, and a `tone` on each segment                                                                                                                                            |
| `Markdown`                 | `size`, `listSpacing`                                                                                                                                                           |
| `PageHeader.Title`         | `isMono`                                                                                                                                                                        |
| `StatusDot`                | `tone`, from `getRunStatusTone` for a run                                                                                                                                       |
| `StatusPill`               | `tone` (`muted`, `warning`), for a status in the app header that opens a popover                                                                                                |
| `HelpTip`                  | `label`, and the tip as its children: a `?` that opens a tooltip on hover, focus or tap                                                                                         |

A phone tap target smaller than 44px takes `tapArea` on a Button and the `tap-area` class anywhere else.

`Command.Empty` and `Command.Loading` go next to `Command.List`, not inside it. The list hides while it has no items, so it is never an empty listbox.

## What a caller's className may do

A `className` on a design-system component only places it:

- margin, width, `min-h-*` and `max-h-*`
- position, inset and layer
- visibility: `hidden`, `sr-only` and the like, also behind a breakpoint such as `max-sm:hidden`
- flex and grid placement: `shrink-0`, `basis-*`, `self-*`, `col-span-*`, `order-*`
- `gap-*` and `space-*` between its children, overflow and text wrapping
- motion: `animate-in`, `fade-in`, `transition-*`, `duration-*`, transforms and `group` markers

Anything else, such as a colour, a text style, padding or a radius, is a variant of the component. A Radix trigger takes the same rule: give it its look with `asChild` and a design-system component, such as `<Popover.Trigger asChild><StatusPill>`, or with an element you own.

An element the caller owns, such as a `div` or a `span` around a component, takes any token class.

## Adding a variant or a component

1. Add the variant to the component's `tv`, with literal class names, so Tailwind finds them. A look that spans several elements of one component takes `slots`.
2. Give it a story. A component with more than one kind of variant has an `AllVariants` story.
3. Add a new token to `styles/index.css` first, and to the `twMergeConfig` in `utils.ts` when its name can conflict with a Tailwind class.
4. A new component gets its own folder with an `index.ts` and its stories, and goes into the root `index.ts`.
5. Run `pnpm validate` and `pnpm --filter design-system test:stories`.

## Checks

- **`eslint-plugin-better-tailwindcss`** fails on:
  - a class that does not exist, conflicts with another or has a shorter form;
  - a number for a layer or a duration;
  - an arbitrary value for a text style, radius, shadow, layer, duration or icon;
  - a literal colour;
  - a padding or gap off the spacing scale;
  - a forced `!` class;
  - in the apps, an opacity on a colour.
- **`kombinat/design-system-class-name`** fails on a `className` that changes how a design-system component looks.
- **`kombinat/lucide-icon`** fails on a lucide icon that takes a `className`, `strokeWidth`, `size` or `color`. An icon inside a Button, a menu item or a command item can stay bare, since they size it.
- **`pnpm --filter design-system test:stories`** renders every story in Chromium and fails on any accessibility violation that axe finds. CI runs it in the website build job.
