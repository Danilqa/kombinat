# AGENTS.md

Kombinat runs routines, markdown files in `routines/`, with AI agents on a schedule under launchd or systemd. This repo is a pnpm workspace: the published CLI and daemon, the browser and terminal dashboards, and the packages they share. `example/` is a routines folder with the example routines of `kombinat init`.

## Packages

| Package         | Description                                                                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cli`           | `kombinat`, the only published package: CLI commands and the daemon                                                                                                                  |
| `web-app`       | Browser dashboard (React, Vite, Tailwind), built into `packages/cli/dist/web-app`                                                                                                    |
| `tui`           | Terminal dashboard, an HTTP client of the daemon. Bundled into `cli`                                                                                                                 |
| `website`       | The site at https://kombinat.tech/, built with Astro: the home page, the docs, the changelog and the demo of the browser dashboard with sample data, deployed to GitHub Pages        |
| `domains`       | Shared domain layer in pure TypeScript: schemas, types, requests, labels and mocks, see [its README](packages/domains/README.md)                                                     |
| `design-system` | Tailwind tokens and styles, and the components that know no domain: shadcn/radix and generic layout pieces, with their Storybook at https://kombinat.tech/design-system/             |
| `utils`         | Every helper that knows no business, whoever uses it: api, route, response, error, date-time, number-format, cron, search, json, markdown and scroll-spy                             |
| `e2e`           | Playwright config and fixtures. The specs live in `web-app` as `*.e2e.ts`, next to the page or component they cover. `visual/` holds the screenshot tests                            |
| `promo`         | Source of the promo video and the README's dashboard GIF: scenes drawn with React, tours of the website and the scripts that record them, see [its README](packages/promo/README.md) |
| `skills`        | The `kombinat` plugin for Claude Code, with the skills that teach an agent to work with Kombinat, see [its README](packages/skills/README.md)                                        |

## Package manager

pnpm 11 and Node 24, with one lockfile at the root. Versions that several packages use live in the catalog in `pnpm-workspace.yaml`. A package imports another workspace package only after it declares it as `"<name>": "workspace:*"`. A package extends the root `tsconfig.json`, or `tsconfig.browser.json` when its code runs in a browser.

## Commands

Run them from the repo root.

```bash
pnpm install
pnpm build                         # packages/cli/dist/cli.js and the dashboard in packages/cli/dist/web-app
pnpm validate                      # format check, lint, knip, typecheck and unit tests
pnpm test:e2e                      # Playwright against a real daemon from this checkout
pnpm --filter e2e run web-app:ui   # the same in Playwright's UI mode
pnpm test:visual                   # every story and the main website pages against their screenshots, in Docker
pnpm test:visual --update-snapshots   # take the screenshots again after a change you meant
pnpm cli <command>                 # the CLI from source, with example/routines as the routines folder
pnpm --filter website dev          # the site at http://localhost:5174/
pnpm --filter design-system storybook   # the Storybook of the design system at http://localhost:6006/
pnpm --filter promo record          # the promo video in packages/promo/out, see its README
```

`pnpm dev`, `pnpm cli install` and `pnpm cli uninstall` take over, rewrite or remove the launchd daemon of this Mac. Run them only when asked.

The checkout scripts (`cli`, `serve`, `dev`, `tui` and their `:local` variants) stay in the root `package.json`. pnpm runs a script in its own package folder, and the CLI treats the nearest folder with a `package.json` as the project: the launchd working directory and the folder it pulls. The scripts point `KOMBINAT_ROUTINES_DIR` at `example/routines`, whose files `packages/cli/src/features/init/examples.ts` repeats for `init`.

To release, bump `version` in `packages/cli/package.json` and the `kombinat` version in `example/package.json`, and run `npm publish` in `packages/cli`. npm copies `package.json` as it is, so the `dependencies` of `cli` keep exact versions instead of `catalog:`.

`.github/workflows/ci.yml` runs each check of `pnpm validate`, with knip as a step of the lint job, the website and Storybook builds with the story and screenshot tests, the npm package check and the e2e tests as parallel jobs on every PR and on every push to `main`. The slow ones, the e2e shards, the story tests and the screenshot tests, run on a PR only when `affected.js` finds a changed file that they can depend on, and always on `main`. A file that no rule there names runs them all. The ruleset of `main` requires `Format`, `Lint`, `Typecheck`, `Unit tests`, `Website build`, `npm package` and `E2E tests` by their names, so a PR merges only once they all pass. `Website build` and `E2E tests` only gather the results of the slow jobs, and fail when one of them failed or was skipped without a reason. When you add or rename a required job, update the ruleset too.

## Structure

Every kind of file has one home and one name. The only folders named `components` are those of the domains of `web-app` and `website`, each holding the component folders of its domain and their barrel `index.ts`. Beside `components/`, a domain with hooks of its own keeps them in its `hooks/`, apart from `web-app/src/hooks/` and `design-system/hooks/`, which hold the hooks that know no domain. There is no catch-all folder for code that merely appears together.

```
architecture.js                   The map of the repo: the package order, the tooling packages, the domain folders with their orders, the most component folders of a web-app domain and the layers inside cli, web-app, tui and website.
affected.js                       Which slow jobs of CI the changed files can affect, from the dependencies of the packages and the files that each job never reads. affected.test.js lists a case of each kind.
architecture.test.js              Checks every import under packages/, resolved to the file it reaches, and the size of each web-app domain against that map.
.codacy.yml                       The files that Codacy's review leaves out, for every tool or for one: tests, AGENTS.md, and files that are long by nature.
.eslintrc.json                    The few rules Codacy's ESLint 8 checks, since it runs without types; the repo's own ESLint reads eslint.config.js only.
.stylelintrc.json                 The rules Codacy's Stylelint checks: real mistakes only, with Tailwind's at-rules allowed.
.markdownlint.json                The rules Codacy's markdownlint checks, without line length, inline HTML and bare URLs.
knip.json                         The entry files of each package, from which `pnpm knip` finds the files, exports and dependencies that nothing uses.
packages/
  utils/                          Pure TypeScript that knows no business: api.ts, route.ts, response.ts, error.ts, date-time.ts, number-format.ts, cron.ts, search.ts, json.ts, markdown.ts, scroll-spy.ts.
  design-system/                  UI that knows no domain.
    index.ts                      Re-exports every component, hooks/, environment.ts and utils.ts. Other packages import `design-system`.
    utils.ts                      The class engine: `tv`, `cn` and the merge config they share.
    hooks/                        The hooks that know no domain and need neither react-router nor the installed app: a file per hook, or per pair such as `useLiveValue` and `useLiveText`.
    environment.ts                `checkPrefersReducedMotion` and `checkIsApplePlatform`.
    DESIGN_SYSTEM.md              The guideline: tokens, components and their props, and the checks.
    .storybook/                   The Storybook config, its theme and its logo.
    vitest.config.ts              Runs every story as a test in Chromium, with its accessibility checks.
    styles/index.css              The Tailwind entry: tokens, base styles and custom utilities.
    styles/*.stories.tsx          The Storybook pages of the tokens and scales, under Foundations.
    styles/guidelines.mdx         Shows DESIGN_SYSTEM.md as the first page of Storybook.
    primitives/                   Box, Text, HStack, VStack and Grid, one folder each, exported as `design-system/primitives`.
    <component>/                  One folder per component.
  domains/                        Pure TypeScript. No React.
    <domain>/                     ids.ts, types.ts, schemas.ts, routes.ts, requests.ts, constants.ts, mocks.ts, and its rules and labels in utils.ts or one file per concept: run/status.ts, run/worktree.ts.
    api/routes.ts                 The routes of every domain in one table. api is not a domain.
  web-app/src/                    The browser dashboard.
    main.tsx  app.tsx  app-providers.tsx  app-routes.tsx
    app-pages.ts                  The pages that load on demand, and `loadInitialPage`, which loads the page of the address.
    app-fonts.ts                  `loadWithFonts`, which holds the first render for the fonts of its text.
    app-lazy-page.tsx             Loads a page's code on demand: the page of the address before the first render, the others after it, and while one is missing it suspends, retries and at last reloads once.
    api.ts                        The ky client of the daemon's API.
    query-keys.ts                 The root query keys, and the keys that change with each kind of data.
    polling.ts                    Every poll interval.
    query-boundary.tsx            The boundaries of suspense queries: their error state, the polls that bring a failed one back, and the loading state of a secondary section.
    paths.ts  customization.ts    The paths of the routes and the slots of an embedding app. With api.ts, query-keys.ts, polling.ts and query-boundary.tsx, the app-wide layer: every other layer may import it, and it imports none of them.
    layout/                       The shell around the pages: app-header/, app-dock/, app-footer/, search-dialog/, breadcrumbs/, document-title/, nav-items.ts.
    hooks/                        Hooks that need react-router, React Query or the installed app.
    domains/<domain>/
      queries.ts                  The React Query hooks around the domain's requests.
      components/
        index.ts                  The barrel of the domain's components.
        <component>/              One folder per component that knows the domain.
      hooks/
        index.ts                  The barrel of the hooks that other folders use.
        use-*.ts                  The other hooks of the domain, such as inbox/hooks/use-mark-run-read.ts.
    pages/                        One file per route, next to its spec: routines.tsx, routines.e2e.ts. No barrel, since app-pages.ts loads most pages through app-lazy-page.tsx.
  tui/src/                        The terminal dashboard.
    index.ts  daemon-client.ts  page-content.ts
    app.ts  app-*.ts              The shell and its pieces: types, bottom bar, help popup, copyright.
    pages/                        routine-page.ts, run-page.ts.
    domains/<domain>/             What the terminal draws of a domain.
    terminal/                     The layer under them all.
  cli/src/                        The CLI and the daemon.
    cli.ts  server.ts  config.ts
    api/                          routes.ts, the handlers of every route, response.ts and one file of handlers and read models per domain.
    domains/<domain>/             The daemon half of a domain.
    features/<feature>/           What the cli does that is not a domain.
    utils/
  website/                        The site, built with Astro. astro.config.ts sits at its root.
    src/pages/                    Astro's routes, one .astro file per page: index, changelog, the demo's sections and 404, and the endpoints of the docs as Markdown and of llms.txt.
    src/content/docs/docs/        The docs, one Markdown file per page, which Starlight serves under /docs.
    src/docs-sidebar.ts           The groups and pages of the docs' sidebar, which llms.txt follows too.
    src/docs.css                  The docs' colours and fonts, as Starlight variables.
    src/layouts/                  The .astro frames of a page: the document head, the site's page and the demo's page.
    src/islands/                  The React roots that need more than one piece of layout/: changelog.tsx and demo.tsx.
    src/layout/                   The React pieces of the site's frame and of the home page: header, dock, footer, star bar, hero.
    src/domains/<domain>/         components/ and hooks/, as in the web-app.
    src/demo-api/                 The daemon's API, answered in the browser.
    src/constants.ts
  promo/                          The promo video: src/ draws it, scripts/ record it.
  e2e/web-app/                    playwright.config.ts, index.ts and fixtures/.
  e2e/visual/                     The screenshot tests: their config, specs, static server and screenshots/.
  skills/                         The Claude Code plugin: .claude-plugin/plugin.json and skills/<skill>/SKILL.md.
```

### A component folder

A component folder sits at the root of `design-system` or in the `components/` folder of a domain.

```
run-status-badge/
  index.ts                        export * from './run-status-badge'
  run-status-badge.tsx
  <part>.tsx                      A part only this component uses.
  use-<hook>.ts  <helper>.ts      A hook or a helper only this component and its parts use.
  run-status-badge.e2e.ts         Its spec, when it has one.
  run-status-badge.stories.tsx    Its stories, for a design-system component.
```

A part that is more than a few lines of JSX gets its own `<part>.tsx` in the component's folder, named after the part: one part per file, or a few tiny ones that are only used together. A component file holds one component and at most small private parts, and what is not a component goes into a `use-*.ts` hook or a plain `.ts` file beside it, such as `download-file.ts` in `run-share-panel/`. Every `.ts` and `.tsx` file of `packages/web-app/src`, `packages/domains` and `packages/utils`, specs, unit tests and stories aside, stays at 200 lines or fewer, which the `max-lines` rule of ESLint checks. `LONG_FILES` in `eslint.config.js` names the only files that may be longer, each with its own limit, its length when it was listed rounded up to the next ten, so that it can shrink but not grow: `domains/template/templates.ts`, the data of the templates, and `utils/cron.ts`, one engine. `cli`, `tui`, `website`, `design-system`, `e2e` and `promo` do not keep the limit yet.

A component that only one other component of its domain uses is a part of that component: its files live in that component's folder, its tests join that component's spec, and the `components/index.ts` of the domain does not export it, such as `runs-table.tsx` in `runs-list/`. A part that two components use, or that a page, the layout or another domain uses, gets a folder of its own. A test of one component's behaviour sits in that component's `<component>.e2e.ts`, and a page's spec covers what the page does with its components together.

A domain of `web-app` holds at most 20 component folders in its `components/`, `mostComponentFolders` in `architecture.js`, and the architecture test fails above it. A domain that reaches it is split by concept into a new domain, the way `template` was split from `routine`. The test also fails on a folder at the root of a domain other than `components/` and `hooks/`, and on a `use-*.ts` file there.

### Where a new thing goes

- A component that knows no domain goes in `design-system`. One that knows a domain goes in the `components/` folder of that domain in `web-app`, the domain whose request or type it is built on, not the page it appears on. A component that calls a mutation goes in the domain of that request, and one that only displays goes in the domain of the type it shows. A component that only one other component of the domain uses goes into that component's folder as a part, and a new component of a domain that already holds 20 goes into a new domain split from it by concept.
- A new request is a route in `packages/domains/<domain>/routes.ts` first, then its request in `requests.ts` of the same folder, its handler in the daemon's `cli/src/api/<domain>.ts` and its handler in the demo's `website/src/demo-api/api.ts`. The type checker points at each handler that is missing. What the request answers, its checks in their order with their status and text, is a pure decision of the same domain, such as `decideStartRun` in `routine/start-run.ts`: it takes the body and the facts and returns an error or what to do, and the two handlers only gather the facts and carry it out. Its hook goes in `packages/web-app/src/domains/<domain>/queries.ts`. Only `queries.ts` files call the requests and React Query, and only `utils/api.ts` imports ky: every client comes from its `createApi`.
- A page puts domains together, so it goes in `pages/`, and what surrounds every page goes in `layout/`.
- A hook that knows no domain goes in `packages/web-app/src/hooks/` when it needs react-router, React Query or the installed app, and in `packages/design-system/hooks/` otherwise, in a file of its own. One that knows a domain goes in that domain's `hooks/` as a `use-*.ts` file, and into its `hooks/index.ts` once another folder uses it. A hook that only one component uses and that is about that component stays in its folder, such as `use-swipe-panels.ts` in `week-calendar/`.
- A helper that knows no business goes in `packages/utils`, in the file of its topic, such as `date-time.ts` or `number-format.ts`. A new topic gets a new file, never a catch-all.
- Every pure rule and label of a domain goes in `packages/domains/<domain>/`, whoever uses it, in the file named after its concept, such as `run/status.ts`, or in `utils.ts` in a small domain. The daemon half holds what needs node, files, processes or config.
- A new domain gets a folder in `packages/domains`, and one in `cli`, `web-app` or `tui` only once that app has code for it.
- A new domain or package goes into `architecture.js` first: a domain on a level of its order, a package on a level of the package order or among the tooling packages. ESLint and the architecture test stop at a folder that it does not list.

## Architecture

The map of `architecture.js`. Each line but Tooling runs bottom to top: a package or a domain imports only what stands before it on its line, and a layer never imports what stands after it. Tooling stands beside the packages.

```
Packages        utils → design-system → domains → web-app and tui → cli and website
Tooling         e2e, promo and skills
Shared domains  agent → transcript, scheduler, daemon, webhook, settings and release → run → approval → routine, calendar, inbox and insights → template → api
Daemon domains  agent, settings, inbox and release → routine → run → webhook and approval → scheduler
cli/src/        utils/ → config.ts → domains/ → features/ → api/ → cli.ts and server.ts
web-app/src/    the app-wide layer → hooks/ → domains/ → the app, pages/ and layout/ → main.tsx
tui/src/        terminal/ and daemon-client.ts → page-content.ts → domains/ → the app and pages/ → index.ts
website/src/    docs-sidebar.ts and constants.ts → layout/, domains/, demo-api/ and content.config.ts → islands/ → pages/
```

### Dependency rules

A package imports only the packages below it, by name. `e2e` is tooling beside them: it imports `domains` and reaches `packages/cli` by relative path. `promo` is tooling too: its scenes import `design-system`, and it records the website from its build, never by import.

- `domains` and `utils` never import `cli`, its config, env, `node:*`, react-router or React. `domains` never imports `design-system`.
- Only `web-app` imports react-router. Each page of `website` is its own document, so its links are plain `<a>` elements.
- `cli` and `tui` never import React, React Query or `design-system`.
- Browser code never imports `node:*`. Tests, `vite.config.ts`, `astro.config.ts` and the `build-info.ts` they share may.
- Specs import `test` and `expect` only from `e2e/web-app`, and only `packages/e2e` imports `@playwright/test`. Mocks are imported only from `*.test.ts`, `*.e2e.ts` and `packages/e2e`.

`architecture.js` at the repo root is the map behind these rules: the package order with the folder and npm name of each package, the tooling packages with what they may reach, the domain folders with their orders and the most component folders of a `web-app` domain, and the layers inside `cli`, `web-app`, `tui` and `website` with what each may import. `eslint.config.js` builds its `no-restricted-imports` blocks and their messages from it, so the editor flags an import as you write it, by the way its path is written. `architecture.test.js` resolves every import under `packages/` to the file it reaches, re-exports, `await import()` and tests included, and checks those files against the same map, as the first step of `pnpm test`. It also fails on an import cycle between files or between domains, on a dynamic import that it cannot resolve, on a package or domain folder that the map does not list, on a `.ts` or `.tsx` file of `cli`, `web-app`, `tui` or `website` that is in no layer, a test in the layer of the code it tests, on a `web-app` domain with more component folders than the map allows, or with a folder other than `components/` and `hooks/` or a `use-*.ts` file at its root, on an import of a folder's own barrel from inside it, and when the block at the top of this section differs from the map.

### Domains

A domain lives in up to five folders with the same name:

- `packages/domains/<domain>`: the shared half that every app needs.
- `packages/cli/src/domains/<domain>`: the daemon half, with files, child processes and config.
- `packages/web-app/src/domains/<domain>`: the dashboard's hooks and components.
- `packages/tui/src/domains/<domain>`: what the terminal draws.
- `packages/website/src/domains/<domain>`: what only the demo site shows, such as the changelog of `release`.

Each has an order of levels, a domain line of the map above: the shared order, which the domain folders of `web-app`, `tui` and `website` follow too, and the daemon order. A domain imports only the domains on the levels before its own, never one on its own level. Any daemon, dashboard, terminal or website domain may import any shared domain. `api` is the one folder of the shared order that is not a domain: it puts the routes of every domain into one table. Besides, a shared domain may import the `ids.ts` of any other, which imports only zod.

A shared domain can have `ids.ts`, `types.ts`, `schemas.ts` (zod), `routes.ts` (the method, path and schemas of each of its API requests), `requests.ts` (each request takes the `Api` of `utils/api` first, and its path and schema from its route), `constants.ts` and `mocks.ts`. It keeps its rules and labels in files named after the concept, as its daemon half does: `run` has `status.ts`, `outcome.ts`, `messages.ts`, `blocked-actions.ts`, `worktree.ts`, `wait-action.ts`, `runs-page.ts`, `retention.ts`, `tokens.ts`, `metrics.ts`, `run-id.ts`, `run-key.ts`, the key of a run and of its flow run as `<routine>/<id>` and whether a run is a first run, `export.ts`, a run as one Markdown file to share, and `secrets.ts`, the secrets it hides. `inbox` has `unread-runs.ts`, the unread runs and marking them read, `groups.ts`, the groups of the inbox and their labels, and `notifications.ts`, the notify levels and the notifications of the runs they notify of. A small domain keeps them in one `utils.ts`, and there is no `run/utils.ts` or `inbox/utils.ts`. `agent` also has `plan-usage.ts`, the plan usage of a Claude login and the labels of its limits. `routine` has `chain.ts`, the routines that start after each other and the condition each waits for, `name.ts`, a free name, what is wrong with a name and the error of a name that is taken, `search.ts`, what a search of routines finds, `summary.ts`, the summary of a routine from its settings and its state, `start-run.ts`, `one-time-runs.ts` and `queue.ts`, the decisions of those requests, and `memory.ts`, the decision of saving notes, their labels and the lines a change added and removed, `flows.ts`, the chains of the Flows page, finding one and their stages, `flow-labels.ts`, the trigger, the step notes and the steps line of a flow, `flow-runs.ts`, the flow runs, one pass each through a flow, all of them or those of the Flow runs card, finding one and their order, `flow-run-links.ts`, where a flow run starts and the runs and approvals that join it, `flow-run-state.ts`, the state of a flow run, the approval and the run it shows, its label and its title, and `flow-run-stages.ts`, the stages of a flow run, `approval` has `decision.ts`, the decision of approving, asking for changes or declining, `records.ts`, the approvals that wait, are decided and start, and the flow run of each, `answer.ts`, the newest answer of the run under review and the error of its last reply, and `labels.ts`, the state of an approval and its label, and `template` has `templates.ts`, the ready routines of New routine, and `add-routine.ts`, the decision of adding a routine from one, its schedule and agent checks among them. `calendar` has `forecast.ts`, the forecast of each Claude account's weekly limit, and `labels.ts`, the length and state of a calendar entry, and `insights` has `metric-bars.ts`, the bars of a metric's days. Inside `packages/domains`, files import each other by relative path. Other packages import them per file, such as `domains/run/status`.

The domain map, definitions and invariants are in [packages/domains/README.md](packages/domains/README.md).

### cli

- `src/cli.ts` parses the arguments and dispatches the commands. `src/server.ts` is the HTTP transport and the daemon's wiring. `src/config.ts` stays one folder below the package root, which it finds from its own location.
- `src/api/` is the HTTP API: `routes.ts` dispatches each request through the shared table of `domains/api/routes` to its handler, `response.ts` holds the answers and the lookups of a routine and a run, and each other file holds the handlers and read models of one domain. Each domain's handlers are typed over its routes and `routes.ts` puts them together over the whole table, so the type checker fails on a route without a handler or a handler without a route. `GET /api/events` is a stream route, which `server.ts` serves outside the handlers. It imports the domains and the features, and `server.ts` serves it.
- `src/domains/` holds the daemon halves, `src/features/` connect, init, keep-awake, live-updates, login, machine-usage, readme, self-update and service, and `src/utils/` json and package-manager.
- In a daemon domain, `storage.ts` reads and writes the domain's JSON state files and `mocks.ts` holds builders for tests. It may have `types.ts`, `schemas.ts`, `constants.ts` and one `utils.ts`, as `routine` does, and every other file is named after what it does: `runner.ts` runs inside the `kombinat run` process, `launcher.ts` starts and tracks those processes from the daemon.
- `bin/kombinat.js` runs `src/cli.ts` through tsx in a checkout and `dist/cli.js` when installed from npm. esbuild bundles the workspace packages and ky, and keeps only zod and ts-pattern external. An npm package that bundled code imports at runtime must be a `cli` dependency, on the esbuild external list and in the CI check of `dist/cli.js` imports.

### web-app

- `src/app.tsx`, `app-providers.tsx` and `app-routes.tsx` make the shell. `App` takes an optional `customization` that the layout and the pages read with `useCustomization()` from `src/customization.ts`, so an embedding app such as `website` can fill the slots around the pages and change their text: the `announcement` at the top of the sticky header, the `homeHeaderActions` that take the place of the inbox and the daemon status in the header of the home page, the `footer`, more `routes`, and in `pages` the slots of one page. `pages.routines` holds the `title` of the routines page and the `banner` that the layout shows under the header of that page only. Route patterns and path helpers live in `src/paths.ts`.
- Server data comes through React Query. `src/api.ts` is the ky client, a request is a function of `domains/<domain>/requests`, and its hook lives in `src/domains/<domain>/queries.ts`: only those files call the requests, the query hooks of React Query and `useMutation`. A query key starts with the API path, such as `['routines', name]` for `/api/routines/<name>`. Every query that can poll takes `{ isPolling }`, which is `false` unless the caller passes `true`, and polls with `refetchInterval` at an interval of `src/polling.ts`, the only place that holds one. `src/query-keys.ts` lists the keys that change with each kind of data, such as the running runs, the schedule or the inbox, and names each list after that data, not after a mutation: a mutation passes the list of the data it changes to `invalidateQueryKeys`, and a new mutation picks a list that exists before it adds one. `useLiveUpdates` invalidates every query each time the daemon's `GET /api/events` stream reports a change, and follows the stream only while the tab is visible. The polls stay as the fallback for when the stream is down.
- Data that a page or a section waits for comes through `useSuspenseQuery`, `useSuspenseInfiniteQuery` or `useSuspenseQueries`, so a component that reads it always has its data. The main content of a page suspends into the `Suspense` around the routes in `app.tsx`. React Router navigates in a transition, so the old page stays until the new one has its data and then shows it whole, and a first load shows the `PageLoadingState` of `app-routes.tsx`, a `LoadingState` as tall as the screen, so the footer stays out of view until the page shows. On a reload, `useKeepScrollOnReload` of `hooks/` brings the page back to its place once its data has made it tall enough, which the browser does not wait for, before the frame is drawn, and keeps `main` hidden as loading while a long list loads the rows of its place, so the page shows once, at its place. The page wraps its content in `QueryErrorBoundary` from `src/query-boundary.tsx`, whose `renderError` draws the page's frame around the `ErrorState`, so an error keeps the breadcrumbs and the title. A secondary section that must not hold up a navigation, such as the plan forecast, the metrics of a routine, the links of a run or the search, sits in `QueryBoundary` instead, which adds a `Suspense` with `LoadingState` unless the caller passes its own `fallback`. So does the run page while its run starts, since the record of the run can take minutes to appear. While a boundary shows an error, it fetches the failed queries again at the idle poll interval and each time a query is invalidated, as the live updates do, and shows its children once one of them answers. `resetKeys` clears the error when the key of the query changes. A fetch that fails after the data came does not reach a boundary, so a component shows that `error` next to its data. A query whose key changes in place keeps the old data on screen through a transition: React Router changes the URL in one, so the Insights tabs switch through `useOptimistic`, and a search goes through `useDeferredValue`. The data shown in passing keeps `useQuery`: the daemon status, the inbox, the approvals in the inbox drawer, the release update, the retention setting and the calendar weeks.
- A page in `src/pages/` puts the components of several domains together, and `src/layout/` is the shell around the pages. `queries.ts` never imports react-router: what follows a mutation, such as opening the new run, is a callback that the caller passes to the hook.
- Imports across folders inside `web-app` use the `@web-app/*` alias and go through barrels, so one line brings several things: a domain's components come from its `components/index.ts`, such as `import { RetryCard, RunChat } from '@web-app/domains/run/components'`, its hooks from `queries.ts` and `hooks/index.ts`, and the rest from `@web-app/hooks` and `@web-app/layout`. A page has no barrel: `app-routes.tsx` imports Routines and Not found by their files, such as `@web-app/pages/routines`, and `app-pages.ts` loads the others through `app-lazy-page.tsx`. `main.tsx` of the web-app and `islands/demo.tsx` of the website await `loadWithFonts(loadInitialPage())` of `app-fonts.ts` before the first render, so the page of the address never suspends and its first frame is drawn in Geist, which waits at most a blink past the code, and the others load after the first paint. The demo's pages preload the two Latin Geist files, so on a slow network they come with the code. It is not `React.lazy`, which suspends once even for code that has loaded, and a shown fallback holds the page back for at least 300 ms. Inside one domain, folders import each other by relative path, such as `../run-duration`, `../../queries` and `../../hooks/use-wait-countdown` from a component folder and `../queries` from a hook, never their own barrel, and so do the files of `hooks/`, `layout/` and `pages/`. A new component folder goes into the `components/` of its domain and its `index.ts`, which the domain's first component creates. A domain's `components/index.ts` exports its components, and the rare view helper that another domain needs, such as `getRunStatusTone` of `run` in `components/run-status-tone/`, the tone of a run's status, which the calendar uses. A domain's `hooks/index.ts` exports the hooks that other folders use, and the first of them creates it.
- `src/index.css` imports the design-system stylesheet. Tailwind scans the package, so every class lives in `web-app` or `design-system`.
- `public/` makes the dashboard an installable app: the manifest, the icons and `sw.js`, the service worker that `src/main.tsx` registers in the build. It answers only page loads, with `offline.html` when the daemon is unreachable, and caches nothing else. It also opens the run of a notification that is clicked. The edges of the layout pad by `env(safe-area-inset-*)`, since the app draws under the iPhone's status bar.

### tui

- `src/index.ts` starts the terminal with `runTui`, and `src/app.ts` is the shell: `TuiApp` holds the state, handles the keys and lays out the panels. Its types, bottom bar, help popup and copyright line are the `app-*.ts` files next to it. `src/daemon-client.ts` reads the daemon through the domain requests, and `src/page-content.ts` holds the lines of the detail panel with their actions.
- `src/pages/` composes the routine and the run page from `src/domains/<domain>/`, which holds what the terminal draws of each domain: rows, tables, headers and popups.
- `src/terminal/` and `src/daemon-client.ts` are the layers under them all and import nothing else of `tui`. `src/terminal/` holds key parsing, spans and lines with their widths, the theme, markdown, and the generic drawing pieces, the box, the columns, the detail rows and the section title. `src/page-content.ts` stands on `terminal/`, under the domains that fill it.
- Every import inside `tui` is a relative path.

### website

- Astro builds every page to static HTML in `dist/`, with `build.format: 'file'`, so `/changelog` is `changelog.html`, as GitHub Pages serves it. A route is a `.astro` file in `src/pages/`, which stays thin: it picks a frame of `src/layouts/` and renders islands of `src/islands/` or of `src/layout/`. A `.astro` file imports an island from its own folder, such as `../layout/site-header`, never from a barrel: Astro sends the browser every export of the module it hydrates, and the barrel of `layout/` reaches the web-app's layout through `SiteFooter`. The architecture test and ESLint read only `.ts` and `.tsx`, so code that needs a check goes in an island or below it, never in a `.astro` file. `astro check` is not run, since it needs the API of TypeScript 6 and the repo type-checks with 7.
- The home page and the changelog are the site's own pages. `src/layouts/site-page.astro` frames them with `src/layout/site-header/`, whose sticky header holds the star bar, `src/layout/site-dock/`, whose links open the demo's sections, and `src/layout/site-footer/`, the web-app's `AppFooter` rendered once at build time. The last line of the footer, there and in the dashboard, is the version, the commit and the date of the build, which `build-info.ts` of the web-app gives to both builds as Vite constants. Astro renders their islands to HTML at build time and React hydrates them in the browser: the frame and the hero with `client:load`, and the welcome cards and Get started with `client:visible`, 400 px before they scroll into view. So the code they run renders on the server too: a `useSyncExternalStore` takes a server snapshot, and the code reads `window`, `document` and storage only in effects and handlers. A page that only shows text, such as a doc or a post to come, needs no island.
- The home page shows `src/layout/home-hero/`, a switching headline over an animated diagram of what starts routines, the machine that runs them and some routine files, then `src/layout/welcome-banner/`, two cards about Kombinat and the belt of its features, and last `src/layout/get-started/`, the steps to install it by hand or with a prompt for an agent, which the hero's first button scrolls to. The heads in the Orchestration card are the robots of the README banner, kept as SVG files in `src/layout/welcome-banner/drawings/` with their linework in the centre, so they line up with text as icons do. Its endless animations run on the compositor, except the gradient of the headline and the beams of the wires, which run only while the hero is in view. The conveyor and the welcome cards pause too while they are off-screen.
- The docs at `/docs` are Starlight, Astro's docs theme, with its Pagefind search. Each page is a Markdown file in `src/content/docs/docs/`, with a `title` and a `description`, and `src/docs-sidebar.ts` lists them in the order of the sidebar: a new page goes into both. Starlight's components draw the page, apart from the ones `astro.config.ts` overrides with `src/layouts/docs-*.astro`: the header, with the brand and the links of the site header, the page title, with Copy page and View as Markdown, and the theme, which stays dark. Starlight's stylesheet does not load Tailwind, since its preflight would undo Starlight's own styles, so `src/docs.css` repeats the tokens the docs need as Starlight variables. `src/pages/[...slug].md.ts` serves every page as Markdown at its address with `.md`, and `src/pages/llms.txt.ts` lists them for agents, as Vercel's docs do. GitHub Pages sends `/docs` to the folder `docs/` when there is one, so after the build `astro.config.ts` copies each page that has a folder of the same name into that folder as `index.html`. The sitemap lists only the home page, the changelog and the docs, since the demo's pages carry `noindex`. The docs are written in simple English, as the README is.
- The changelog page reads the releases from the GitHub API at build time, in the frontmatter of `src/pages/changelog.astro`, and passes them to its island, which draws them with the components of `src/domains/release/components/`. When GitHub does not answer, the page shows an error with the link to the release notes. Only the website has it: the dashboard shows newer releases in its update card.
- The demo is the web-app's `App`, exported as `web-app/app`, in `src/islands/demo.tsx`, which `src/layouts/demo-page.astro` renders with `client:only`, so it never renders at build time and the web-app needs no change for it. `src/pages/[section].astro` gives each section of the dock its own page, such as `routines.html`, and `src/pages/404.astro` the same demo, so that GitHub Pages opens a deep link such as a run, with status 404 as before. The demo's pages carry `noindex`. Its `customization` sets the star bar as the `announcement`, which opens, as on the site's pages, only once the visitor has scrolled 120 px, so the HTML of the build has it closed and hydration changes nothing on screen, the web-app's `AppFooter` with Daniil Sitdikov as its owner as the `footer`, "Demo routines" as the `title` of the routines page, and `LeaveDemo` of `src/layout/leave-demo/` as `home` and at `/changelog`, which loads the site's page when a link of the demo leads there.
- It imports the web-app only through its package exports: `web-app/app`, `web-app/paths` and `web-app/layout`, its stylesheet as `web-app/index.css`, which `src/layouts/site-document.astro` imports, and `web-app/build-info`, which `astro.config.ts` imports. Every import inside the website is a relative path, through the barrels `layout/index.ts` and `domains/release/components/index.ts` as in the web-app. A drawing that an `<img>` shows is imported with `?url`, since Astro turns a plain image import into an object.
- `src/demo-api/` answers the dashboard's `/api` requests in the browser, as `cli/src/api/` does: `install.ts` puts it in front of `fetch`, `api.ts` holds the state and a handler for every route of the shared table, `history.ts` builds runs and skips from the schedules relative to the time the demo began, and `demo-visit.ts` keeps that time in local storage, so a reload or a new tab within an hour of the last visit, and within a day of the start, goes on with the same runs. The routes the demo leaves out, receiving a webhook and skipping a release, have the handler `respondNotInDemo`, which answers 404 as an unknown path does. `api.test.ts` sends the demo a request of every route that succeeds, found in the sample data, and checks that it answers each one with a success and the route's schema. `sample/` holds the sample data: one file per routine in `routines/`, with its run outcomes and transcripts, the types, the values several routines share and the builders of transcript steps.
- `public/og-image.gif` is the link preview image, and `src/layouts/site-document.astro` names it by its full URL in the Open Graph tags, since apps that unfurl links do not resolve relative paths. `public/favicon.svg` is the icon of the tab.
- `.github/workflows/website.yml` deploys it on every push to `main` and every published release, so a new release reaches the changelog, with the Storybook of `design-system` copied into `dist/design-system/`. It passes `GITHUB_TOKEN` to the build, so the changelog's call to GitHub is not held to the limit of 60 an hour.

### Screenshot tests

- `packages/e2e/visual/` compares every story of the Storybook build and the main pages of the website build, on a laptop and a phone, with the PNGs in `screenshots/`, to the pixel. A spec lists the pages in `pages.visual.ts`, and `stories.visual.ts` reads the stories from the Storybook's `index.json`.
- They run in Playwright's Docker image, `mcr.microsoft.com/playwright` with the same version as `@playwright/test`, so a Mac and CI draw the same pixels. `serve.ts` serves the two `dist` folders as GitHub Pages does, a path by its file, its `.html` file or `404.html`, the clock stands at 9 Dec 2026 14:00 UTC, every request to another host fails, and a page is taken at its full height by resizing the window once its loading states are gone and its height holds, waits for its fonts and images, pins the footer's version, commit and date and drops `will-change`, so the pages show the same pixels each time. Chromium's own full-page capture moves the calendar's swipe panels, and it does not draw a `will-change` layer the same way twice. Geist comes from `@fontsource-variable`, not a font CDN.
- `pnpm test:visual` builds both and runs them. After a change that you meant, run it with `--update-snapshots`, look at the new PNGs and commit them with the change. CI uploads the screenshots that differ.

### promo

- `src/timeline.ts` lists the video's segments with their lengths. Each scene is a folder in `src/scenes/` that draws one moment from `time`, and `scripts/record.ts` seeks it frame by frame, so the video is the same on every machine. The dashboard tour in `scripts/capture-tour.ts` clicks through the built website in real time.
- A piece that one scene draws lives in that scene's folder. A piece that several draw has a folder named after what it draws: `code-window/`, `heading/`, `routine-card/`, `avatar/` and `flow-arrow/`.
- `src/narration.ts` is the voiceover script. Its takes come from Fish Audio by hand, and `scripts/voice.ts` brings them to one pace before `record` lays them over the video.
- The recording goes to `packages/promo/out/`, which git ignores. The video is published by hand, not from CI.
- `pnpm --filter promo readme-gif` records `scripts/readme-tour.ts` into `.github/assets/dashboard.gif`, the GIF of the root README.
- `pnpm --filter promo welcome-backdrops` renders `src/stills/welcome-backdrops.ts` into the images behind the website's welcome cards, which git keeps.

### design-system

- Other packages import the components from `design-system`, the primitives from `design-system/primitives` and the stylesheet as `design-system/styles.css`. Inside the package, a component imports another by its folder, such as `import { Tooltip } from '../tooltip'`, and a hook by its file, such as `../hooks/use-live-value`, never the root barrel, `../hooks` or the package name.
- `styles/index.css` is the only place that defines tokens: colours, radii, text styles, font weights, shadows, the page width, animations, layers, durations and icon sizes. A literal token goes in the plain `@theme`, and one that points at another variable in `@theme inline`. The website's stylesheet adds only the animations of its banner.
- [DESIGN_SYSTEM.md](packages/design-system/DESIGN_SYSTEM.md) is the guideline of the UI, and Storybook shows it as its first page. Read it before you write UI: the tokens and scales, the props that set each component's look, what a caller's `className` may do, and the checks. ESLint, with `eslint-plugin-better-tailwindcss` and the `kombinat/design-system-class-name`, `kombinat/plain-element` and `kombinat/lucide-icon` rules, and `pnpm --filter design-system test:stories` enforce it. A change to a token, a variant or a rule goes into the guideline too.
- A component's look is one `tv` from `utils.ts`, the `tv` of tailwind-variants with Kombinat's merge config: a `base`, its `variants`, and `slots` when the look spans several elements, such as `Callout`, `Command` and `DayBar`. A caller's `className` goes into the same call, so it merges with the variants. `cn` in `utils.ts` merges the classes of anything else with the same engine. The `twMergeConfig` there lists the custom names that can conflict with a Tailwind class: the text sizes, radii, shadows, easings, animations and container of `@theme`, the layers, durations and icon sizes, `bg-brand-flow` and the layout utilities, such as `top-below-*`, `pb-safe-*` and `grid-cols-fit-fill`. Add a new one of these there too. The stylesheet leaves `utils.ts` out of the class scan.
- `prettier-plugin-tailwindcss` sorts the classes, in `className` and in the calls of `cn` and `tv`, so `pnpm format:check` fails on another order.
- An endless animation moves `transform` or `opacity` of an HTML element, so it runs on the compositor: Chrome draws a transform inside an `<svg>`, an animated custom property and a property such as `stroke-dashoffset` on the main thread every frame. One that can pause is written `animate-<name> motion-reduce:animate-none` next to `paused` and the variant that sets it `running`, never `motion-safe:animate-<name>`, since that class comes later in the stylesheet and its `animation` shorthand sets the play state back to running.
- The base layer owns the focus ring and the outline of forced colours, so an element does not take `outline-none`, except one that scripts focus without a ring, such as `main`. The app is dark only, and `<html>` carries `class="dark"` for the `dark:` classes of generated shadcn code.
- Every component folder has a `<component>.stories.tsx`, titled `Components/<Component>`, or `Website/<Component>` when only the website uses the component, the primitives in `primitives/` theirs under `Primitives/`, and `styles/` has the token pages under `Foundations/`. A new component gets its stories too, and a component with more than one kind of variant an `AllVariants` story. `pnpm --filter design-system test:stories` renders every story in Chromium through the Vitest addon and fails on any accessibility violation, since `preview.tsx` sets `a11y.test` to `error`. CI runs it in the website build job. Stories import components by relative path like the rest of the package, build their examples from the primitives as the apps do, set `component` for the docs page of its props, and `subcomponents` for the parts of a namespace.
- While Storybook runs, `@storybook/addon-mcp` serves an MCP server at http://localhost:6006/mcp with each component's props and stories and a tool that runs the story tests. Connect it with `claude mcp add --transport http storybook http://localhost:6006/mcp`, and look a component up there before you use or change it. `features.componentsManifest` in `.storybook/main.ts` feeds its docs tools.
- `pnpm --filter design-system storybook:build` builds the Storybook into `dist/`, which the website workflow publishes at `/design-system/`. The stylesheet leaves `.storybook/` and the stories out of the class scan of the apps, and `.storybook/preview.css` adds the stories back for Storybook alone. `.storybook/theme.ts` repeats the tokens for Storybook's own UI, which the stylesheet does not reach.
- To add a shadcn component, run the shadcn CLI in `packages/design-system`, where `components.json` is; its aliases resolve through the tsconfig paths there. It writes `<name>.tsx` at the package root. Move it into `<name>/<name>.tsx` with an `index.ts`, rewrite the generated `design-system/...` imports to relative ones, such as `../utils`, replace shadcn's colour names such as `bg-background`, `text-muted-foreground` and `border-input` with Kombinat's, such as `bg-page`, `text-fg-muted` and `border-line-strong`, name the props interfaces `<Function>Props`, end the file with an export block as described in Code style and add the folder to the root `index.ts`.

### skills

- `.claude-plugin/marketplace.json` at the repo root lists the plugin for `/plugin marketplace add`, and `packages/skills/.claude-plugin/plugin.json` describes it. Neither sets a version, so every commit is a new version of the plugin.
- The skills repeat in short what the README and the docs in `packages/website/src/content/docs/docs/` say: `write-routines` the routine settings, `debug-runs` the statuses and errors of a run, `review-routines` what makes a routine costly or risky, `write-webhook-gates` the gate of the webhooks page of the docs and `migrate-to-routines` the cron syntax. A change to one of these goes into its skill too.
- A skill is one `SKILL.md`, short and in simple English. An example in it must work as written, so validate a routine and run a script again after you change them.

## Code style

- File names are kebab-case. Object types are interfaces. No enums, no switch (use ts-pattern `match`) and no inline type literals. A component's props interface is `<Component>Props`. ESLint enforces these.
- A function or method that returns a boolean is named `check<…>`, not `get<…>` or `is<…>`: `checkIsTickStale`, `checkHasRunningRun`, `tunnel.checkIsOpen()`, type guards too. Its result goes into an `is…` or `has…` variable. A function that does work and returns whether it succeeded keeps its verb, such as `buildWebApp`.
- A component made of parts is a namespace, as in Radix. Its file keeps full names, `TableRow` with `TableRowProps`, and ends with `export { Table as Root, TableRow as Row }`. The folder's `index.ts` re-exports it with `export * as Table from './table'`, and callers write `<Table.Root>` and `<Table.Row>`. A component of one part keeps its name: `export * from './badge'`. Domain components follow the same rule.
- An id is a branded zod type from the `ids.ts` of the domain it names, such as `RoutineName` from `domains/routine/ids` or `RunId` from `domains/run/ids`, never a plain `string`. A string becomes an id only through its schema's `parse`, where it comes in: a file, a URL, a CLI argument, an agent's output or a test.
- React Compiler memoizes every component and hook of `web-app`, `website`, `design-system` and `promo`, so code does not call `memo`, `useMemo` or `useCallback`. The `react-hooks` rules of ESLint flag most code it cannot compile, but not all: no rule flags a conditional, `&&` or `?.` inside `try`, so compute such a value before the `try`. An effect reads a value it should not re-run on through `useEffectEvent`, and a page sets its title with `<DocumentTitle>` from `layout/`.
- A component that sends a request from a click or a submit wraps its mutation in `useTransitionMutation` from `@web-app/hooks`. React Query tells a component that a request started a task later, so a second click that comes in between would see `isPending` still false and send the request again. The pending state of a transition changes before the next click, and `pendingVariables` says which request is on its way.
- Unit tests sit next to their code as `*.test.ts` and run on node:test through tsx. `pnpm test` runs `architecture.test.js` and `affected.test.js` first, then the tests of every package.
- `pnpm knip` fails on a file that nothing loads, an export that nothing imports and a dependency that no file of its package uses. Every package's entry files, tests and specs among them, are in `knip.json`, and a package export counts only through what another package or a test imports from it. An export used only in its own file loses its `export`, and code that nothing uses is deleted.
- Do not write comments by default. Write one short line only for a "why" the code cannot say.
