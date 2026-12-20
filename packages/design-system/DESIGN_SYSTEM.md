# Design system

The design system is the only place where Kombinat's UI gets its look. The apps, which are the dashboard and the website, arrange its components on the page. They never restyle them.

Storybook shows every token and component: https://kombinat.tech/design-system/. Run it locally with `pnpm --filter design-system storybook`.

## The rules

1. **A class uses a token.** Colours, text styles, radii, shadows, layers, durations and icon sizes come from `styles/index.css`. Tailwind's own palette and scales do not exist here: `bg-red-500`, `text-sm` and `font-bold` are not classes.
2. **A look comes from props.** Pick a variant of a component, such as `<Button size="small" phoneSize="large">`. Build the rest from the primitives `Box`, `Text`, `HStack`, `VStack` and `Grid`, such as `<Text variant="body-sm" tone="muted">`. A `className` in the apps only lays things out.
3. **A missing look is a new variant.** When no variant fits, add one to the component, with a story. Never patch a component from the outside.
4. **An icon is an `Icon` with a `size`.** Its size, colour and stroke come from props, never from its parent.
5. **Lint and the story tests check these rules.** `pnpm validate` and CI fail on a broken rule. ESLint ignores `eslint-disable` comments.

## Tokens

| Scale        | Classes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Storybook              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Colours      | Surfaces `page` `surface` `showcase` (the website's art cards, whose drawings are made on it) `raised` `overlay` `selected` `hover` `pressed`, lines `line-faint` `line` `line-strong`, text `fg` `fg-prose` `fg-secondary` `fg-muted` `fg-faint`                                                                                                                                                                                                                                                       | Foundations/Colors     |
|              | Status `positive` `negative` `warning` `info`, each with `-soft` and `-tint`, and `neutral-soft` `neutral-tint`                                                                                                                                                                                                                                                                                                                                                                                         |                        |
|              | See-through `scrim` `glass` `glass-light` `glass-overlay` `shade` `info-line`, brand `brand-violet` `brand-pink` `brand-peach`, the gradient `bg-brand-flow` and pure `white`                                                                                                                                                                                                                                                                                                                           |                        |
| Text styles  | `text-hero` `text-display` `text-title-lg` `text-title-md` `text-title-sm` `text-body` `text-body-sm` `text-caption` `text-nav` `text-nav-sm` `text-nav-xs`, and `eyebrow`                                                                                                                                                                                                                                                                                                                              | Foundations/Typography |
| Font weights | `font-normal` `font-medium` `font-semibold`                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Foundations/Typography |
| Spacing      | Padding, gap and space: 0, px, 0.5 to 4 by 0.5, then 5, 6, 8, 10, 12, 16 and 20. One step is 4px                                                                                                                                                                                                                                                                                                                                                                                                        | Foundations/Spacing    |
| Radii        | `rounded-xs` `rounded-sm` `rounded-md` `rounded-lg` `rounded-xl` `rounded-xl-inner` `rounded-2xl` `rounded-full`                                                                                                                                                                                                                                                                                                                                                                                        | Foundations/Radius     |
| Shadows      | `shadow-popover` `shadow-dock` `shadow-focus` `shadow-highlight` `shadow-outline-negative` and the `shadow-stripe-*` of calendar blocks                                                                                                                                                                                                                                                                                                                                                                 | Foundations/Shadows    |
| Layout       | Safe areas `pt-safe` `pr-safe` `pr-safe-drawer` `pl-safe` `pb-safe-*` `bottom-safe-*`, the dock `bottom-dock` `pr-safe-dock` and the room above it `pb-dock` `pb-above-dock` `bottom-above-dock`, `top-below-app-header` `top-below-page-header` `top-below-headers` `h-reading-rail`, `max-w-page` `max-w-screen-inset` `max-w-bubble` `max-h-floating` `max-h-below-page-header` `min-h-editor`, `grid-cols-fit-fill` `grid-cols-fill-fit` `grid-cols-main-aside` `grid-cols-rail-main`, `align-icon` |                        |
| Layers       | `z-behind` `z-fade` `z-marker` `z-raised` `z-sticky` `z-header` `z-floating` `z-overlay` `z-skip-link`                                                                                                                                                                                                                                                                                                                                                                                                  | Foundations/Layers     |
| Durations    | `duration-xs` (100ms) `duration-sm` (150ms) `duration-md` (200ms) `duration-lg` (300ms) `duration-xl` (500ms), the same for `delay-*` and `animation-duration-*`, and the easing `ease-out-quint`                                                                                                                                                                                                                                                                                                       | Foundations/Motion     |
| Icon sizes   | `2xs` (10px) `xs` (12px) `sm` (14px) `md` (16px) `lg` (18px), through `Icon`                                                                                                                                                                                                                                                                                                                                                                                                                            | Foundations/Icons      |

The text styles grow on phones: `text-body` is 13px on a laptop and 16px on a phone.

The root font size is 14px, which makes a rem step such as `max-w-3xl` smaller than in Tailwind's docs.

The apps never put an opacity on a colour, such as `bg-page/70`. Use a see-through token instead, such as `bg-glass`.

The page ends above the dock with `pb-dock` on the app shell. A card that sticks to the bottom stops above the dock with `bottom-above-dock`. A bar that sticks to the bottom takes `pb-above-dock`: its content stops above the dock, and its surface goes on behind it.

The page keeps the room of its scrollbar, also on a page too short to scroll and under a dialog, so nothing slides sideways between pages or when a dialog opens. A page header is as tall as the controls beside its title, so the title sits at one height on every page.

## Primitives

The primitives take the tokens as props. They live in `primitives/`. Import them from `design-system/primitives`, and the components from `design-system`.

The apps and the stories have no `div`, `span`, `p`, `ul` or heading of their own. They build every container and every piece of text from the primitives, such as `<Box as="ul">`.

| Primitive | Renders             | Props that set its look                                                                                                                                                        |
| --------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Text`    | a `span`            | `variant` (a text style, `body-sm-relaxed` or `eyebrow`), `tone`, `weight`, `font`, `leading`, `isNumeric`, `isUnderlined`, `hasHoverUnderline`, `hoverTone`, `groupHoverTone` |
| `Box`     | a `div`             | All of `Text`'s, and `surface`, `border` with `borderSide` and `isDashed`, `radius`, `shadow`, `divider`, `focusRing`, `hasInnerFocusRing` and their hover and focus states    |
| `HStack`  | a `div`, `flex`     | All of `Box`'s, and `gap`, `gapX`, `gapY`, `align`, `justify` and `isWrapping`                                                                                                 |
| `VStack`  | a `div`, `flex-col` | The same as `HStack`                                                                                                                                                           |
| `Grid`    | a `div`, `grid`     | All of `Box`'s, and `gap`, `gapX`, `gapY` and `align`. Its columns come from a `grid-cols-*` class, such as `grid-cols-fit-fill` or `sm:grid-cols-2`                           |

Each takes `as` to change its element, such as `<Text as="h2">` or `<HStack as="label">`. With `asChild`, it gives its look to its one child, such as a router `Link`.

## Components and their props

| Component                  | Props that set its look                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                   | `variant` (`soft` is the rounded square of the controls in a page header), `size` (`small`, `medium`, 40px on a phone, `large` for a call to action, 44px on a phone, `nav`, `icon-small`, `icon-medium`), `phoneSize` (`small`, `medium`, `large`, `field`), `isIconOnPhone`, `tapArea`, `isActive`, `isGlass`, `isTextFixed` (keeps the 13px label on phones, as in a filter pill)                                |
| `ButtonGroup`              | Holds Buttons with `segment="first"` and `segment="last"`, as in a split button                                                                                                                                                                                                                                                                                                                                     |
| `Badge`                    | `variant`, `size`, `isMono`                                                                                                                                                                                                                                                                                                                                                                                         |
| `Icon`                     | `size`, `tone`, `weight`, `spin`, `isFilled`, `isLineAligned`, `hoverTone`, `openTone`, `nudge` (`left` or `right`, a step that way when its Button is hovered), `isPending` (a spinning loader in its place)                                                                                                                                                                                                       |
| `Card.Root`                | `padding` (`none`, `small`, `medium`, `large`, `inset`: the side padding of a table, for cards that sit next to one), `hasFocusBorder`                                                                                                                                                                                                                                                                              |
| `Callout`                  | `tone` (`neutral`, `info`, `warning`) on the root, `icon` and `iconTone` on the title                                                                                                                                                                                                                                                                                                                               |
| `Table.Head`, `Table.Cell` | `align`, and `tone` on a cell. `width` and `phoneWidth` on a head, as a percentage. The table sets `tabular-nums`, and a row with `onClick` gets the pointer. A hovered row, or one with an open menu, shows a rounded outline instead of a fill, which only fades, so its corners stay round. A cell is `relative` for it. The header has no line under it                                                         |
| `Input`, `Select`          | `isMono` for names and paths. Both are 44px tall on a phone. An Input inside another field takes `look="bare"` and a `variant`                                                                                                                                                                                                                                                                                      |
| `Textarea`                 | `variant` (`body`, `body-sm-relaxed`), `isMono`. Its frame comes from its container                                                                                                                                                                                                                                                                                                                                 |
| `Dock`                     | A bar of links that floats over the bottom edge of the page: `Root`, the centred row, which sets `--dock-height` and moves aside for an open `push` drawer on a wide screen, `Bar`, a `nav` of items with a pill that slides to the current one, `Item` (`isActive`, around a link: an `Icon size="lg"` above a `Label`), `Label`, and `Action`, a round icon-only button beside the bar that needs an `aria-label` |
| `SegmentedControl`         | `isSelected` on each item. It and `Tabs.List` mark the active item with a square-cornered highlight, while the `Dock` keeps a round pill                                                                                                                                                                                                                                                                            |
| `Tabs.Content`             | `isKeptMounted` for a panel that keeps its state while another tab shows: it mounts when it is first opened and then stays mounted inside React's `<Activity>`. With `isPrerendered` it also mounts before it is opened, rendered in the background while it is hidden                                                                                                                                              |
| `TickMeter`                | `value` from 0 to 1, `ticks` (40): a share as a row of thin ticks, the filled ones muted and the last of them white                                                                                                                                                                                                                                                                                                 |
| `CodeBlock`, `Tooltip`     | `tone`, and `isMono` on a tooltip                                                                                                                                                                                                                                                                                                                                                                                   |
| `Popover.Content`          | `isFlush` for content that brings its own padding, such as a `Command`, and `isScrollable` for content that can be taller than the screen                                                                                                                                                                                                                                                                           |
| `Drawer.Root`              | `variant`: `overlay`, a panel that floats over the right edge of the page, or `push`, where a layout with `pr-safe-drawer` makes room for the panel on a screen of 1440px or wider. There the panel is a flat card beside the page, and its close button shows a panel. The panel fills a phone's screen. The page stays in use, and the drawer stays open until it is closed                                       |
| `Command.Root`             | `size` (`large` in the search dialog, `small` in a popover), which also sets the height of its list                                                                                                                                                                                                                                                                                                                 |
| `DayBar`                   | `size`, and a `tone` on each segment. Bars with captions sit `gap-1.5 sm:gap-2` apart and bars without `gap-0.5`, since each bar's hover area covers half that gap. Its tip opens at once and without a fade, so it moves from bar to bar with the pointer                                                                                                                                                          |
| `Process`                  | A trigger and numbered steps joined by lines: `Root`, `Label`, `Trigger` (`icon`, `title`, `description`, `action`), `Connector` (`variant` `solid` or `dotted`, a `label` beside it), `Steps`, `Step` (a card), `StepRow` (`number`, `title`, `description`, `aside`, `isDimmed` for a step not reached, `asChild` for a link) and `StepBody`, the part under a hairline                                           |
| `StageTrack`               | `label`, `stages`, `current`, `start`, and the `tone` of the current stage (`positive`, `warning`, `info`, `ghost`): dots on a line for the stages a pass went through                                                                                                                                                                                                                                              |
| `Markdown`                 | `size`, `listSpacing`                                                                                                                                                                                                                                                                                                                                                                                               |
| `PageHeader.Title`         | `isMono`                                                                                                                                                                                                                                                                                                                                                                                                            |
| `StatusDot`                | `tone`, from `getRunStatusTone` for a run. `isLowercaseAligned` for a dot before a name in small letters, such as a routine's: it sits in the middle of those letters, a little under the middle of the line                                                                                                                                                                                                        |
| `StatusPill`               | `tone` (`muted`, `warning`), for a status in the app header that opens a popover                                                                                                                                                                                                                                                                                                                                    |
| `HelpTip`                  | `label`, and the tip as its children: a `?` that opens a tooltip on hover, focus or tap                                                                                                                                                                                                                                                                                                                             |
| `InlineError`              | `message`: one line beside the buttons it belongs to, cut with an ellipsis, with the whole message in its title                                                                                                                                                                                                                                                                                                     |
| `RelativeTime`             | `isFocusable`, and `hasTooltip={false}` to drop the tooltip of the exact time, for a time inside a popover                                                                                                                                                                                                                                                                                                          |
| `PromptEditor`             | `header`, `footer`, `label` and `submitLabel`: a monospaced textarea in a card that submits its form on ⌘↵ or Ctrl ↵                                                                                                                                                                                                                                                                                                |
| `FindBar`                  | `label`, `matchCount` and `current`: a find in page with the count of matches and buttons to move between them                                                                                                                                                                                                                                                                                                      |
| `WheelNav.Root`            | `current`, the bright row on the middle line, and `index` on each `WheelNav.Item`. Rows fade away from it, glide after the first click, tap, key or wheel, and take focus only near it                                                                                                                                                                                                                              |

A phone tap target smaller than 44px takes `tapArea` on a Button and the `tap-area` class anywhere else. A row that scrolls sideways, such as the filters of a page header, takes `overflow-x-auto` with `scrollbar-hidden`. A label that must sit in the optical centre of a control, such as the text of a filter pill, takes `text-box-cap`, which trims its line box to the capitals and the baseline.

Tabs whose panels differ in height change their tab through `useKeptTabsPosition`, whose ref goes on `Tabs.Root`. A shorter panel then leaves the tab list where it was, under the pointer.

A `DropdownMenu` and a `Popover` grow from their trigger. Their open and close take `animation-duration-*`, never `duration-*`, which would make every property glide, the transform origin among them. A closing menu fades where it stands, even when its trigger changes size, as a picked filter does, and a tap outside closes it without reaching what is under it, as a click does.

`Command.Empty` and `Command.Loading` go next to `Command.List`, not inside it. The list hides while it has no items, and is never an empty listbox.

## What a `className` may do

A `className` on a design-system component only places it:

- margin, width, `min-h-*` and `max-h-*`
- position, inset and layer
- visibility: `hidden`, `sr-only` and the like, also behind a breakpoint such as `max-sm:hidden`
- flex and grid placement: `shrink-0`, `basis-*`, `self-*`, `col-span-*`, `order-*`
- `gap-*` and `space-*` between its children, overflow and text wrapping
- motion: `animate-in`, `fade-in`, `transition-*`, `duration-*`, transforms and `group` markers

Anything else, such as a colour, a text style, padding or a radius, is a variant of the component.

A Radix trigger follows the same rule. Give it its look with `asChild` and a design-system component, such as `<Popover.Trigger asChild><StatusPill>`, or with an element you own.

A `className` on a primitive may also set padding, height and size, display, flex and grid layout, text alignment, line clamping, the cursor and an `@container`. It never sets a look: no colour, text style, border, radius or shadow. The same goes for `Input` and `Textarea`, and for the elements that stay plain, such as a `button`, `a`, `img`, `svg`, `input` or a table cell.

No class in the apps takes an arbitrary value, such as `w-[15%]`, `grid-cols-[max-content_1fr]` or `@max-[32px]:`. Use one of these instead:

- a named utility in `styles/index.css`, for a layout that repeats
- `width` and `phoneWidth` of `Table.Head`, for a column width
- a named utility or variant in the app's stylesheet, for the geometry of one domain, such as the calendar's hour height

Only `transition-[…]` keeps its list of properties.

The website's welcome banner and star bar are the exception. They are drawings, and their elements may take any token class and arbitrary values.

## Adding a variant or a component

1. When the look needs a new token, add it to `styles/index.css` first. Add it to the `twMergeConfig` in `utils.ts` too when its name can conflict with a Tailwind class.
2. Add the variant to the component's `tv`. Write each class name in full: Tailwind finds only whole names. A look that spans several elements of one component takes `slots`.
3. Give it a story, built from the primitives. A component with more than one kind of variant has an `AllVariants` story. Storybook shows each story's code as the JSX it renders, with namespace parts as `Callout.Title` and icons by name.
4. A new component gets its own folder with an `index.ts` and its stories, and goes into the root `index.ts`. Its stories go under `Components` in Storybook, or under `Website` when only the website uses it.
5. Run `pnpm validate` and `pnpm --filter design-system test:stories`.

## For agents

While Storybook runs, it serves an MCP server at http://localhost:6006/mcp. Connect an agent to it with `claude mcp add --transport http storybook http://localhost:6006/mcp`. The agent reads there what it would otherwise guess:

- `docs-list`, `docs-show` and `docs-show-story` give every component with its props and the code of its stories, with the imports from `design-system`.
- `get-storybook-story-instructions` tells how to write a story here, and `stories-preview` returns a link to a story.
- `test-run` runs the stories with their accessibility checks.

An agent without a local Storybook reads the same component list at https://kombinat.tech/design-system/manifests/components.json.

## Checks

- **`eslint-plugin-better-tailwindcss`** fails on:
  - a class that does not exist, conflicts with another or has a shorter form;
  - a number for a layer or a duration;
  - an arbitrary value for a text style, radius, shadow, layer, duration or icon;
  - a literal colour;
  - a padding or gap off the spacing scale;
  - a forced `!` class;
  - in the apps, an opacity on a colour;
  - in the apps, a class that sets a look rather than a layout;
  - in the apps, an arbitrary value or an arbitrary breakpoint or container size.
- **`kombinat/design-system-class-name`** fails on a `className` that changes how a design-system component looks. It skips the primitives, which the look check of `eslint-plugin-better-tailwindcss` already covers.
- **`kombinat/plain-element`** fails on a `div`, `span`, `p`, list, heading or other container or text element in the apps and the stories.
- **`kombinat/lucide-icon`** fails on a lucide icon rendered as an element instead of through `Icon`, and the type checker on an `Icon` without its `size`.
- **`pnpm --filter design-system test:stories`** renders every story in Chromium and fails on any accessibility violation that axe finds. CI runs it in the website build job.
- **`pnpm test:visual`** compares every story and the main website pages with their screenshots in Playwright's Docker image, and fails on one pixel of difference. After you change a look, run `pnpm test:visual --update-snapshots` and commit the new screenshots in the same PR.
