import js from '@eslint/js';
import pluginQuery from '@tanstack/eslint-plugin-query';
import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import { getDefaultSelectors } from 'eslint-plugin-better-tailwindcss/defaults';
import reactHooks from 'eslint-plugin-react-hooks';
import tsPattern from '@danilqa/eslint-plugin-ts-pattern';
import unicorn from 'eslint-plugin-unicorn';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const componentPropsName = {
  meta: {
    type: 'suggestion',
    messages: { name: 'Type the props of {{component}} as a named `{{expected}}` interface.' },
    schema: [],
  },
  create(context) {
    const check = (name, fn) => {
      const annotation = fn.params[0]?.typeAnnotation?.typeAnnotation;
      if (name === undefined || !/^[A-Z]/.test(name) || annotation === undefined) return;
      const expected = `${name}Props`;
      const isExpected =
        annotation.type === 'TSTypeReference' &&
        annotation.typeName.type === 'Identifier' &&
        annotation.typeName.name === expected;
      if (!isExpected) {
        context.report({
          node: annotation,
          messageId: 'name',
          data: { component: name, expected },
        });
      }
    };
    return {
      FunctionDeclaration: node => check(node.id?.name, node),
      FunctionExpression: node => check(node.id?.name, node),
      VariableDeclarator: node => {
        if (node.id.type === 'Identifier' && node.init?.type === 'ArrowFunctionExpression') {
          check(node.id.name, node.init);
        }
      },
    };
  },
};

const collectStrings = node => {
  if (node === null || typeof node !== 'object') return [];
  if (node.type === 'Literal' && typeof node.value === 'string') return [node.value];
  if (node.type === 'TemplateElement') return [node.value.cooked ?? ''];
  return Object.entries(node)
    .filter(([key]) => key !== 'parent')
    .flatMap(([, value]) =>
      Array.isArray(value) ? value.flatMap(collectStrings) : collectStrings(value),
    );
};

const findClassNameAttribute = node =>
  node.attributes.find(item => item.type === 'JSXAttribute' && item.name.name === 'className');

const lucideIcon = {
  meta: {
    type: 'suggestion',
    messages: {
      icon: 'Render the icon as <Icon icon={{{name}}} size tone />, so its size, colour and stroke come from the design system.',
    },
    schema: [],
  },
  create(context) {
    const icons = new Set();
    return {
      ImportDeclaration: node => {
        if (node.source.value !== 'lucide-react') return;
        for (const specifier of node.specifiers) icons.add(specifier.local.name);
      },
      JSXOpeningElement: node => {
        if (node.name.type !== 'JSXIdentifier' || !icons.has(node.name.name)) return;
        const styling = node.attributes.find(
          item =>
            item.type === 'JSXAttribute' &&
            ['className', 'strokeWidth', 'size', 'color'].includes(item.name.name),
        );
        if (styling !== undefined) {
          context.report({ node: styling, messageId: 'icon', data: { name: node.name.name } });
        }
      },
    };
  },
};

const LAYOUT_CLASS = new RegExp(
  `^(?:${[
    '-?m[xytrblse]?-.+',
    '(?:min-|max-)?w-.+',
    '(?:min-|max-)h-.+',
    'relative|absolute|fixed|sticky|static',
    '-?(?:inset(?:-[xy])?|top|right|bottom|left|start|end)-.+',
    'z-.+',
    'hidden|invisible|visible|sr-only|not-sr-only|block|inline|inline-block|contents',
    'flex-(?:1|auto|initial|none|wrap|nowrap)|grow(?:-0)?|shrink(?:-0)?|basis-.+|order-.+',
    '(?:self|justify-self|place-self)-.+',
    '(?:col|row)-(?:span|start|end)-.+',
    '(?:gap(?:-[xy])?|space-[xy])-.+',
    'overflow(?:-[xy])?-.+',
    'truncate|whitespace-.+|break-.+|wrap-.+',
    'animate-.+|(?:fade|zoom|spin)-(?:in|out)(?:-.+)?|slide-(?:in|out)-.+|fill-mode-.+|paused|running',
    '(?:duration|delay|animation-duration|ease)-.+|transition(?:-.+)?',
    '-?(?:translate-[xy]|rotate|scale)-.+|origin-.+',
    'pointer-events-.+',
    '(?:group|peer)(?:/.+)?',
  ].join('|')})$`,
);

const FIELDS = new Set(['Input', 'Textarea']);

const toUtility = className =>
  (className.match(/(?:[^:[\]]|\[[^\]]*\])+$/)?.[0] ?? className).replace(/^!|!$/g, '');

const PLAIN_ELEMENTS = new Set([
  'div',
  'span',
  'p',
  'section',
  'header',
  'footer',
  'aside',
  'main',
  'nav',
  'article',
  'ul',
  'ol',
  'li',
  'dl',
  'dt',
  'dd',
  'figure',
  'figcaption',
  'form',
  'fieldset',
  'legend',
  'label',
  'strong',
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'pre',
  'code',
  'time',
]);

const plainElement = {
  meta: {
    type: 'suggestion',
    messages: {
      plain:
        '`<{{tag}}>` is a plain element. Use Box, Text, HStack, VStack or Grid from design-system/primitives, with as="{{tag}}" when the tag matters.',
    },
    schema: [],
  },
  create(context) {
    return {
      JSXOpeningElement: node => {
        if (node.name.type !== 'JSXIdentifier' || !PLAIN_ELEMENTS.has(node.name.name)) return;
        context.report({ node, messageId: 'plain', data: { tag: node.name.name } });
      },
    };
  },
};

const designSystemClassName = {
  meta: {
    type: 'suggestion',
    messages: {
      look: '`{{className}}` changes how {{component}} looks. Use a variant of it or add one in design-system. A className on a design-system component only places it: margin, width, position, layer, visibility, flex and grid placement, overflow, wrapping and motion.',
    },
    schema: [],
  },
  create(context) {
    const components = new Set();
    return {
      ImportDeclaration: node => {
        if (node.source.value !== 'design-system' || node.importKind === 'type') return;
        for (const specifier of node.specifiers) {
          if (specifier.importKind !== 'type') components.add(specifier.local.name);
        }
      },
      JSXOpeningElement: node => {
        const name = context.sourceCode.getText(node.name);
        if (!components.has(name.split('.')[0]) || FIELDS.has(name)) return;
        const attribute = findClassNameAttribute(node);
        if (attribute === undefined) return;
        const className = collectStrings(attribute.value)
          .flatMap(value => value.split(/\s+/))
          .find(item => item !== '' && !LAYOUT_CLASS.test(toUtility(item)));
        if (className !== undefined) {
          context.report({
            node: attribute,
            messageId: 'look',
            data: { className, component: name },
          });
        }
      },
    };
  },
};

const TAILWIND_ENTRY_POINTS = {
  'design-system': 'packages/design-system/.storybook/preview.css',
  'web-app': 'packages/web-app/src/index.css',
  website: 'packages/website/src/index.css',
  promo: 'packages/promo/src/index.css',
};

const CLASS_CONSTANT_SELECTOR = {
  kind: 'variable',
  name: '^.*(?:[cC]lass(?:Name)?(?:s|es)?|CLASS(?:_NAMES?|ES)?)$',
  match: [{ type: 'strings' }, { type: 'objectValues' }],
};

const lintTailwindClasses = (name, rules) => ({
  files: [`packages/${name}/**/*.{ts,tsx}`],
  plugins: { 'better-tailwindcss': betterTailwindcss },
  settings: {
    'better-tailwindcss': {
      entryPoint: TAILWIND_ENTRY_POINTS[name],
      selectors: [...getDefaultSelectors(), CLASS_CONSTANT_SELECTOR],
    },
  },
  rules,
});

const TAILWIND_CORRECTNESS = {
  'better-tailwindcss/no-unknown-classes': [
    'error',
    { ignore: ['^markdown$', '^skip-link$', '^splide(?:__[a-z]+)?$'] },
  ],
  'better-tailwindcss/no-conflicting-classes': 'error',
  'better-tailwindcss/no-duplicate-classes': 'error',
  'better-tailwindcss/no-deprecated-classes': 'error',
  'better-tailwindcss/enforce-canonical-classes': 'error',
};

const ANY_VARIANTS = '^(?:.*:)?';

const TOKEN_RESTRICTIONS = [
  {
    pattern: `${ANY_VARIANTS}-?z-\\d+$`,
    message:
      'Use a layer: z-behind, z-fade, z-marker, z-raised, z-sticky, z-header, z-floating, z-overlay or z-skip-link.',
  },
  {
    pattern: `${ANY_VARIANTS}(?:duration|delay|animation-duration)-\\d+$`,
    message: 'Use a duration: xs (100ms), sm (150ms), md (200ms), lg (300ms) or xl (500ms).',
  },
  {
    pattern: `${ANY_VARIANTS}-?(?:text|leading|tracking|font|rounded(?:-[a-z]+)?|shadow|inset-shadow|drop-shadow|ease|opacity|z|duration|delay|icon)-(?:\\[.*\\]|\\(.*\\))$`,
    message: 'Use a token from design-system/styles/index.css, or add one there.',
  },
  {
    pattern: `${ANY_VARIANTS}[^\\[]*\\[[^\\]]*(?:#[0-9a-fA-F]{3,8}|rgba?\\(|hsla?\\(|oklch\\()`,
    message: 'Use a colour token from design-system/styles/index.css, not a literal colour.',
  },
  {
    pattern: `${ANY_VARIANTS}-?(?:p|px|py|pt|pb|pl|pr|ps|pe|gap|gap-x|gap-y|space-x|space-y)-(?!(?:0|px|0\\.5|1|1\\.5|2|2\\.5|3|3\\.5|4|5|6|8|10|12|16|20)$)[\\d.]+$`,
    message:
      'Use a step of the spacing scale: 0, px, 0.5 to 4 by 0.5, then 5, 6, 8, 10, 12, 16 or 20.',
  },
  {
    pattern: '^!|!$',
    message: 'Do not force a class with !. Add a variant to the component instead.',
  },
];

const OPACITY_RESTRICTION = {
  pattern: `${ANY_VARIANTS}(?:bg|text|border(?:-[xytrblse])?|ring|outline|fill|stroke|from|via|to|shadow|decoration|divide|placeholder|caret|accent)-[a-z-]+/(?:\\d+|\\[.+\\]|\\(.+\\))$`,
  message: 'Use a colour token, such as bg-glass or border-info-line, not an opacity on one.',
};

const LOOK_RESTRICTION = {
  pattern: `${ANY_VARIANTS}(?:text-(?!(?:left|right|center|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)$)[a-z]|bg-(?!(?:size|clip|origin|position|repeat|no-repeat|cover|contain|center|fixed|local|scroll)(?:-|$))|border|rounded|shadow|ring|outline|font-|tracking-|leading-|italic|not-italic|underline|no-underline|decoration|opacity-|fill-|stroke-|tabular-nums|uppercase|lowercase|capitalize|placeholder|eyebrow|backdrop|brightness|blur|divide-|from-|via-|to-|inset-ring|caret-|accent-|drop-shadow|grayscale(?:-|$)|invert(?:-|$)|sepia(?:-|$)|saturate-|contrast-\\d|hue-rotate|mix-blend|bg-blend|text-shadow|mask-)`,
  message:
    'Give it its look through the design system: Text for type and colour, Box, HStack or VStack for a surface, or a component. The apps take only layout classes.',
};

const CLASS_PART = '(?:[^:\\[\\]()]|\\[[^\\]]*\\]|\\([^)]*\\))';

const ARBITRARY_RESTRICTIONS = [
  {
    pattern: `^(?:${CLASS_PART}*:)*(?!transition-\\[)[^:\\[\\]()]*(?:\\[[^\\]]*\\]|\\([^)]*\\))${CLASS_PART}*$`,
    message:
      'Use a layout utility from design-system/styles/index.css or a prop of the component, not an arbitrary value.',
  },
  {
    pattern: '(?:^|:)(?:@(?:min-|max-)?|min-|max-)\\[',
    message: 'Use a named breakpoint or container size, not an arbitrary one.',
  },
];

const restrictTailwindClasses = restrictions => ({
  ...TAILWIND_CORRECTNESS,
  'better-tailwindcss/no-restricted-classes': ['error', { restrict: restrictions }],
});

const TAILWIND_TOKENS = restrictTailwindClasses(TOKEN_RESTRICTIONS);

const TAILWIND_APP_TOKENS = restrictTailwindClasses([
  ...TOKEN_RESTRICTIONS,
  OPACITY_RESTRICTION,
  LOOK_RESTRICTION,
  ...ARBITRARY_RESTRICTIONS,
]);

const TAILWIND_ART_TOKENS = restrictTailwindClasses([...TOKEN_RESTRICTIONS, OPACITY_RESTRICTION]);

const KEBAB_CASE_FILES = {
  plugins: { unicorn },
  rules: { 'unicorn/filename-case': ['error', { case: 'kebabCase' }] },
};

const PACKAGE_NAMES = {
  utils: 'utils',
  'design-system': 'design-system',
  domains: 'domains',
  'web-app': 'web-app',
  tui: 'tui',
  cli: 'kombinat',
  website: 'website',
};

// Matches 'tui' and '../../tui/src/app' alike.
const packagesAbove = (...folders) => ({
  regex: String.raw`^((\.\./)+(${folders.join('|')})/|(${folders.map(folder => PACKAGE_NAMES[folder]).join('|')})(/|$))`,
  message:
    'Packages import only the packages below them: utils, design-system, domains, then web-app and tui, then cli and website.',
});

// For a package with a src/domains folder of its own, which its files reach in at most ownLevels
// steps up: a path that climbs further is the domains package.
const domainsPackageByPath = ownLevels => ({
  regex: String.raw`^(\.\./){${ownLevels + 1},}domains/`,
  message: 'Import other workspace packages by name, not by a relative path.',
});

const packagesByPath = (...folders) => ({
  regex: String.raw`^(\.\./)+(${folders.join('|')})/`,
  message: 'Import other workspace packages by name, not by a relative path.',
});

const daemonDomains = (...domains) => ({
  regex: String.raw`^(\.\./)+(domains/)?(${domains.join('|')})(/|$)`,
  message:
    'Daemon domains import only the levels before their own: agent, settings, inbox and release, then routine, then run, then webhook, then scheduler.',
});

// Any domain may import the ids.ts of another, since ids.ts imports only zod.
const sharedDomains = (...domains) => ({
  regex: String.raw`^((\.\./)+|domains/)(${domains.join('|')})(?!/ids$)(/|$)`,
  message:
    'Shared domains import only the levels before their own, or the ids of any domain: agent, transcript, scheduler, daemon, webhook, settings and release, then run, then routine, calendar, inbox and insights.',
});

// web-app has a src/domains folder of its own, whose folders follow the shared order.
const webAppDomains = (...domains) => ({
  regex: String.raw`^(@web-app/domains/|(\.\./)+)(${domains.join('|')})(/|$)`,
  message:
    'A web-app domain imports only the domains on the levels before its own, as the shared domains do. Pages and the layout put domains of one level together.',
});

// tui has a src/domains folder too, and every import inside tui is a relative path.
const tuiDomains = (...domains) => ({
  regex: String.raw`^(\.\./)+(${domains.join('|')})/`,
  message:
    'A tui domain imports only the domains on the levels before its own, as the shared domains do. Pages and the app put domains of one level together.',
});

const NO_SHELL_IN_TUI_DOMAINS = {
  regex: String.raw`^(\.\./)+(app(-[a-z-]+)?$|pages/)`,
  message: 'The app and its pages build on the tui domains, so a domain never imports them.',
};

// A domain's folders, hooks/, layout/ and pages/ are reached through their barrels.
const ONLY_BARRELS_IN_WEB_APP = {
  regex: String.raw`^@web-app/((hooks|layout|pages)/|domains/[^/]+/(?!(components|queries|use-[a-z-]+)$))`,
  message:
    'Import components through the barrel of their domain, such as @web-app/domains/run/components, and hooks, the layout and pages through @web-app/hooks, @web-app/layout and @web-app/pages.',
};

const noOwnWebAppBarrel = folder => ({
  regex: String.raw`^(@web-app/${folder}|\.{1,2}(/index)?)/?$`,
  message: `Inside ${folder}/, import the file you need by relative path, never its own barrel.`,
});

const noOwnDomainBarrel = domain => ({
  regex: String.raw`^(@web-app/domains/${domain}/|(\./|\.\./))components$`,
  message:
    'Inside a domain, folders import each other by relative path, such as ../run-duration, never their own barrel.',
});

const NO_SHELL_IN_WEB_APP_DOMAINS = {
  regex: String.raw`^(@web-app/|(\.\./)+)(app(-[a-z-]+)?$|layout(/|$)|pages(/|$))`,
  message:
    'The app, its layout and its pages build on the web-app domains, so a domain never imports them.',
};

const ONLY_WEB_APP_EXPORTS_IN_WEBSITE = {
  regex: '^@web-app/',
  message:
    'website imports web-app through its package exports, such as web-app/app. The @web-app alias only resolves the imports of web-app itself.',
};

const ONLY_TERMINAL_IN_TERMINAL = {
  regex: String.raw`^\.\./`,
  message: 'terminal/ is the layer under the rest of tui, so it imports nothing else of tui.',
};

const ONLY_ZOD_IN_IDS = {
  regex: '^(?!zod$)',
  message: 'ids.ts imports only zod, so that any domain can import it without a cycle.',
};

const DAEMON_DOMAIN_LEVELS = [
  ['agent', 'settings', 'inbox', 'release'],
  ['routine'],
  ['run'],
  ['webhook'],
  ['scheduler'],
];

const SHARED_DOMAIN_LEVELS = [
  ['agent', 'transcript', 'scheduler', 'daemon', 'webhook', 'settings', 'release'],
  ['run'],
  ['routine', 'calendar', 'inbox', 'insights'],
];

const NO_UI_IN_TERMINAL = {
  regex: String.raw`^(react|react-dom|react-router|@tanstack/react-query|lucide-react|design-system)(/|$)`,
  message: 'cli and tui never import React, React Query or design-system.',
};

const NO_ROUTER = {
  regex: '^react-router(/|$)',
  message: 'Only web-app and website import react-router, so components that link stay there.',
};

const NO_NODE = {
  regex: '^node:',
  message: 'This code runs in the browser, so it never imports node:*.',
};

const NO_UI_IN_DOMAINS = {
  regex: String.raw`^(react|react-dom|@tanstack/react-query|lucide-react|design-system)(/|$)`,
  message:
    'domains is pure TypeScript that cli and tui import too, so it never imports React, React Query, lucide-react or design-system. Domain components live in web-app.',
};

const NO_REACT_IN_UTILS = {
  regex: '^(react|react-dom|@tanstack/react-query)(/|$)',
  message: 'cli and tui import utils too, so it never imports React.',
};

const NO_BARREL_INSIDE_DESIGN_SYSTEM = {
  regex: String.raw`^\.{1,2}(/index)?/?$`,
  message:
    'Inside design-system, import the component you need by relative path, such as ../tooltip, never the root barrel.',
};

const NO_SELF_IMPORT_INSIDE_DESIGN_SYSTEM = {
  regex: '^design-system(/|$)',
  message:
    'Inside design-system, import the component you need by relative path, not by package name.',
};

const ONLY_SPECS_IMPORT_E2E = {
  regex: '^e2e(/|$)',
  message: 'Only *.e2e.ts specs import e2e/*.',
};

const ONLY_E2E_IMPORTS_PLAYWRIGHT = {
  regex: '^@playwright/test(/|$)',
  message:
    "Only packages/e2e imports @playwright/test. Specs take test and expect from 'e2e/web-app'.",
};

const ONLY_TESTS_IMPORT_MOCKS = {
  regex: '(^|/)mocks(/|$)',
  message: 'Only *.test.ts, *.e2e.ts and packages/e2e import mocks.',
};

const NO_ENTRY_POINTS_IN_CLI = {
  regex: String.raw`^(\.\./)+(server|cli|api/.+)$`,
  message:
    'cli.ts, server.ts and api/ wire the daemon together, so domains and features never import them.',
};

const NO_TRANSPORT_IN_CLI_API = {
  regex: String.raw`^\.\./(server|cli)$`,
  message: 'server.ts serves the handlers of api/, so api/ never imports it or cli.ts.',
};

const NO_FEATURES_IN_DAEMON_DOMAINS = {
  regex: String.raw`^(\.\./)+features/`,
  message: 'A feature builds on the daemon domains, so a domain never imports a feature.',
};

const ONLY_UTILS_API_IMPORTS_KY = {
  regex: '^ky(/|$)',
  message: 'Only utils/api.ts imports ky. Make a client with createApi from utils/api.',
};

const DATA_LAYER_MESSAGE =
  'Only queries.ts files call the requests and React Query. Add a hook to the queries.ts of the domain and call it.';

const ONLY_QUERIES_FETCH = [
  { regex: String.raw`^domains/[^/]+/requests$`, message: DATA_LAYER_MESSAGE },
  { regex: '^@web-app/api$', message: DATA_LAYER_MESSAGE },
  {
    regex: '^@tanstack/react-query$',
    importNames: [
      'useQuery',
      'useQueries',
      'useInfiniteQuery',
      'useSuspenseQuery',
      'useSuspenseQueries',
      'useSuspenseInfiniteQuery',
      'useMutation',
    ],
    message: DATA_LAYER_MESSAGE,
  },
];

const TEST_ONLY_IMPORTS = [
  ONLY_SPECS_IMPORT_E2E,
  ONLY_E2E_IMPORTS_PLAYWRIGHT,
  ONLY_TESTS_IMPORT_MOCKS,
];

// cli has its own domains/ and utils/ folders.
const CLI_IMPORTS = [
  {
    ...packagesAbove('web-app'),
    message: 'cli serves the web-app build from dist/web-app and never imports web-app.',
  },
  packagesAbove('website'),
  NO_UI_IN_TERMINAL,
  packagesByPath('design-system', 'tui', 'e2e'),
];

const WEB_APP_IMPORTS = [
  packagesAbove('tui', 'cli', 'website'),
  packagesByPath('utils', 'design-system', 'domains', 'e2e'),
  ONLY_BARRELS_IN_WEB_APP,
];

const TUI_IMPORTS = [
  packagesAbove('web-app', 'cli', 'website'),
  NO_UI_IN_TERMINAL,
  packagesByPath('utils', 'design-system', 'e2e'),
  domainsPackageByPath(1),
];

const DOMAINS_IMPORTS = [
  packagesAbove('web-app', 'tui', 'cli', 'website'),
  NO_ROUTER,
  packagesByPath('utils', 'design-system', 'e2e'),
];

const restrictImports = (files, ...patterns) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
});

const restrictDomainOrder = (folder, levels, domainsPattern, imports, ownPatterns = () => []) =>
  levels.flatMap((level, index) => {
    const notBelow = levels.slice(index).flat();
    return level.map(domain =>
      restrictImports(
        [`${folder}/${domain}/**`],
        ...imports,
        ...ownPatterns(domain),
        domainsPattern(...notBelow.filter(other => other !== domain)),
      ),
    );
  });

const restrictImportsOfKind = (files, ignores, ...patterns) => ({
  files,
  ignores,
  rules: { '@typescript-eslint/no-restricted-imports': ['error', { patterns }] },
});

export default defineConfig(
  globalIgnores(['**/dist/', '**/playwright-report/', '**/test-results/']),
  {
    linterOptions: {
      noInlineConfig: true,
    },
  },
  js.configs.recommended,
  pluginQuery.configs['flat/recommended'],
  {
    files: ['**/*.tsx', 'packages/{web-app,website,design-system,promo}/**/*.ts'],
    extends: [reactHooks.configs.flat['recommended-latest']],
    rules: { 'react-hooks/todo': 'error', 'react-hooks/invariant': 'error' },
  },
  KEBAB_CASE_FILES,
  {
    files: ['**/*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['packages/web-app/public/sw.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { 'ts-pattern': tsPattern },
    rules: {
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-check': false, 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true },
      ],
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { fixStyle: 'separate-type-imports' },
      ],
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'typeLike', format: ['PascalCase'] },
        {
          selector: 'interface',
          format: ['PascalCase'],
          custom: { regex: '^(Props$|I[A-Z])', match: false },
        },
      ],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      '@typescript-eslint/no-empty-object-type': [
        'error',
        { allowInterfaces: 'with-single-extends' },
      ],
      '@typescript-eslint/no-explicit-any': ['error', { ignoreRestArgs: false }],
      '@typescript-eslint/no-floating-promises': [
        'error',
        {
          allowForKnownSafeCalls: [{ from: 'package', name: ['test'], package: 'node:test' }],
        },
      ],
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'SwitchStatement',
          message: 'Use ts-pattern `match(...).exhaustive()` instead of switch/case.',
        },
        {
          selector: 'TSEnumDeclaration',
          message: 'Enums are not allowed. Use a union of literal types.',
        },
        {
          selector: 'TSTypeLiteral',
          message: 'Inline types are not allowed. Declare a named interface.',
        },
      ],
      'ts-pattern/prefer-match-on-union': 'error',
    },
  },
  {
    files: ['**/*.tsx'],
    plugins: {
      kombinat: {
        rules: {
          'component-props-name': componentPropsName,
          'lucide-icon': lucideIcon,
          'design-system-class-name': designSystemClassName,
          'plain-element': plainElement,
        },
      },
    },
    rules: { 'kombinat/component-props-name': 'error' },
  },
  {
    files: ['packages/{design-system,web-app,website}/**/*.tsx'],
    rules: { 'kombinat/lucide-icon': 'error' },
  },
  {
    files: ['packages/{web-app,website}/**/*.tsx'],
    rules: { 'kombinat/design-system-class-name': 'error', 'kombinat/plain-element': 'error' },
  },
  {
    files: ['packages/design-system/**/*.stories.tsx'],
    rules: { 'kombinat/plain-element': 'error' },
  },
  lintTailwindClasses('design-system', TAILWIND_TOKENS),
  lintTailwindClasses('web-app', TAILWIND_APP_TOKENS),
  lintTailwindClasses('website', TAILWIND_APP_TOKENS),
  {
    files: ['packages/website/src/layout/{welcome-banner,star-bar}/**/*.{ts,tsx}'],
    rules: TAILWIND_ART_TOKENS,
  },
  lintTailwindClasses('promo', TAILWIND_CORRECTNESS),
  {
    // Parses raw terminal input, which is made of escape sequences.
    files: ['packages/tui/src/terminal/keys.ts'],
    rules: { 'no-control-regex': 'off' },
  },
  {
    // Playwright fixtures without dependencies take `{}`.
    files: ['packages/e2e/**/*.ts'],
    rules: { 'no-empty-pattern': ['error', { allowObjectPatternsAsParameters: true }] },
  },
  // A later block replaces the options of an earlier one, so each lists them all.
  restrictImports(['packages/cli/**'], ...CLI_IMPORTS),
  restrictImports(['packages/cli/src/features/**'], ...CLI_IMPORTS, NO_ENTRY_POINTS_IN_CLI),
  restrictImports(['packages/cli/src/api/**'], ...CLI_IMPORTS, NO_TRANSPORT_IN_CLI_API),
  ...restrictDomainOrder('packages/cli/src/domains', DAEMON_DOMAIN_LEVELS, daemonDomains, [
    ...CLI_IMPORTS,
    NO_ENTRY_POINTS_IN_CLI,
    NO_FEATURES_IN_DAEMON_DOMAINS,
  ]),
  restrictImports(['packages/tui/**'], ...TUI_IMPORTS),
  restrictImports(['packages/tui/src/terminal/**'], ...TUI_IMPORTS, ONLY_TERMINAL_IN_TERMINAL),
  ...restrictDomainOrder('packages/tui/src/domains', SHARED_DOMAIN_LEVELS, tuiDomains, [
    ...TUI_IMPORTS,
    NO_SHELL_IN_TUI_DOMAINS,
  ]),
  restrictImports(['packages/web-app/**'], ...WEB_APP_IMPORTS),
  ...['hooks', 'layout', 'pages'].map(folder =>
    restrictImports(
      [`packages/web-app/src/${folder}/**`],
      ...WEB_APP_IMPORTS,
      noOwnWebAppBarrel(folder),
    ),
  ),
  ...restrictDomainOrder(
    'packages/web-app/src/domains',
    SHARED_DOMAIN_LEVELS,
    webAppDomains,
    [...WEB_APP_IMPORTS, NO_SHELL_IN_WEB_APP_DOMAINS],
    domain => [noOwnDomainBarrel(domain)],
  ),
  restrictImports(
    ['packages/website/**'],
    packagesAbove('tui', 'cli'),
    packagesByPath('utils', 'design-system', 'web-app', 'e2e'),
    domainsPackageByPath(2),
    ONLY_WEB_APP_EXPORTS_IN_WEBSITE,
  ),
  restrictImports(
    ['packages/promo/**'],
    {
      ...packagesAbove('web-app', 'tui', 'cli', 'website'),
      message:
        'promo draws its scenes with design-system and records the website from its build, never by import.',
    },
    packagesByPath('utils', 'design-system', 'domains', 'e2e'),
  ),
  restrictImports(['packages/domains/**'], ...DOMAINS_IMPORTS),
  ...restrictDomainOrder('packages/domains', SHARED_DOMAIN_LEVELS, sharedDomains, DOMAINS_IMPORTS),
  restrictImports(['packages/domains/*/ids.ts'], ONLY_ZOD_IN_IDS),
  restrictImports(
    ['packages/design-system/**'],
    packagesAbove('domains', 'web-app', 'tui', 'cli', 'website'),
    NO_ROUTER,
    packagesByPath('utils', 'e2e'),
    NO_BARREL_INSIDE_DESIGN_SYSTEM,
    NO_SELF_IMPORT_INSIDE_DESIGN_SYSTEM,
  ),
  restrictImports(
    ['packages/utils/**'],
    packagesAbove('design-system', 'domains', 'web-app', 'tui', 'cli', 'website'),
    NO_ROUTER,
    packagesByPath('e2e'),
  ),
  // The typescript-eslint copy of the rule, so these do not replace the blocks above.
  restrictImportsOfKind(
    ['packages/**/*.{ts,tsx}'],
    ['packages/e2e/**'],
    ...TEST_ONLY_IMPORTS,
    ONLY_UTILS_API_IMPORTS_KY,
  ),
  restrictImportsOfKind(
    ['packages/{web-app,website,design-system}/**/*.{ts,tsx}'],
    ['packages/{web-app,website}/vite.config.ts'],
    NO_NODE,
    ...TEST_ONLY_IMPORTS,
    ONLY_UTILS_API_IMPORTS_KY,
  ),
  restrictImportsOfKind(
    ['packages/{web-app,website}/src/**/*.{ts,tsx}'],
    ['packages/{web-app,website}/src/**/queries.ts', 'packages/web-app/src/api.ts'],
    NO_NODE,
    ...TEST_ONLY_IMPORTS,
    ONLY_UTILS_API_IMPORTS_KY,
    ...ONLY_QUERIES_FETCH,
  ),
  restrictImportsOfKind(
    ['packages/{web-app,website}/src/**/queries.ts'],
    [],
    NO_NODE,
    ...TEST_ONLY_IMPORTS,
    ONLY_UTILS_API_IMPORTS_KY,
    {
      ...NO_ROUTER,
      message:
        'queries.ts never imports react-router. What follows a request stays with the caller.',
    },
  ),
  // The scenes run in the browser, the scripts that record them in Node.
  restrictImportsOfKind(
    ['packages/promo/src/**/*.{ts,tsx}'],
    [],
    NO_NODE,
    ...TEST_ONLY_IMPORTS,
    ONLY_UTILS_API_IMPORTS_KY,
  ),
  restrictImportsOfKind(
    ['packages/domains/**/*.ts'],
    [],
    NO_UI_IN_DOMAINS,
    NO_NODE,
    ...TEST_ONLY_IMPORTS,
    ONLY_UTILS_API_IMPORTS_KY,
  ),
  restrictImportsOfKind(
    ['packages/utils/**/*.{ts,tsx}'],
    ['packages/utils/api.ts'],
    NO_REACT_IN_UTILS,
    NO_NODE,
    ...TEST_ONLY_IMPORTS,
    ONLY_UTILS_API_IMPORTS_KY,
  ),
  restrictImportsOfKind(
    ['packages/utils/api.ts'],
    [],
    NO_REACT_IN_UTILS,
    NO_NODE,
    ...TEST_ONLY_IMPORTS,
  ),
  restrictImportsOfKind(
    ['packages/**/*.test.ts'],
    ['packages/e2e/**', 'packages/utils/api.test.ts'],
    ONLY_SPECS_IMPORT_E2E,
    ONLY_E2E_IMPORTS_PLAYWRIGHT,
    ONLY_UTILS_API_IMPORTS_KY,
  ),
  restrictImportsOfKind(
    ['packages/utils/api.test.ts'],
    [],
    ONLY_SPECS_IMPORT_E2E,
    ONLY_E2E_IMPORTS_PLAYWRIGHT,
  ),
  restrictImportsOfKind(
    ['packages/**/*.e2e.ts'],
    ['packages/e2e/**'],
    ONLY_E2E_IMPORTS_PLAYWRIGHT,
    ONLY_UTILS_API_IMPORTS_KY,
  ),
);
