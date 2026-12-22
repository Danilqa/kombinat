import js from '@eslint/js';
import pluginQuery from '@tanstack/eslint-plugin-query';
import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import { getDefaultSelectors } from 'eslint-plugin-better-tailwindcss/defaults';
import reactHooks from 'eslint-plugin-react-hooks';
import tsPattern from '@danilqa/eslint-plugin-ts-pattern';
import unicorn from 'eslint-plugin-unicorn';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import tseslint from 'typescript-eslint';
import {
  ALL_PACKAGES,
  DOMAIN_ROOTS,
  PACKAGE_LAYERS,
  PACKAGE_LEVELS,
  TOOLING_PACKAGES,
  toDomainOrderText,
  toListText,
  toPackageOrderText,
  toUnlistedDomains,
} from './architecture.js';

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
      icon: 'Render the icon as <Icon icon={{{name}}} size />, so its size, colour and stroke come from the design system.',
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
        context.report({ node, messageId: 'icon', data: { name: node.name.name } });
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

const NO_UI_IN_TERMINAL = {
  regex: String.raw`^(react|react-dom|react-router|@tanstack/react-query|lucide-react|design-system)(/|$)`,
  message: 'cli and tui never import React, React Query or design-system.',
};

const NO_ROUTER = {
  regex: '^react-router(/|$)',
  message: 'Only web-app imports react-router, so components that link stay there.',
};

const NO_ROUTER_IN_WEBSITE = {
  regex: '^react-router(/|$)',
  message:
    'Each page of the website is its own document, so a link is a plain <a>. The router lives inside the demo, in web-app.',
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

const ONLY_WEB_APP_EXPORTS_IN_WEBSITE = {
  regex: '^@web-app/',
  message:
    'website imports web-app through its package exports, such as web-app/app. The @web-app alias only resolves the imports of web-app itself.',
};

const ONLY_ZOD_IN_IDS = {
  regex: '^(?!zod$)',
  message: 'ids.ts imports only zod, so that any domain can import it without a cycle.',
};

const noOwnWebAppBarrel = folder => ({
  regex: String.raw`^(@web-app/${folder}|\.{1,2}(/index)?)/?$`,
  message: `Inside ${folder}/, import the file you need by relative path, never its own barrel.`,
});

const noOwnDomainBarrel = domain => ({
  regex: String.raw`^(@web-app/domains/${domain}/(components|hooks)|(\./|(\.\./)+)(components|hooks)|\.{1,2})(/index)?/?$`,
  message:
    'Inside a domain, folders import each other by relative path, such as ../run-duration, never their own barrel.',
});

const OWN_PATTERNS_OF_FILES = {
  'packages/cli/**': [NO_UI_IN_TERMINAL],
  'packages/tui/**': [NO_UI_IN_TERMINAL],
  'packages/web-app/src/hooks/**': [noOwnWebAppBarrel('hooks')],
  'packages/web-app/src/layout/**': [noOwnWebAppBarrel('layout')],
  'packages/web-app/src/pages/**': [noOwnWebAppBarrel('pages')],
  'packages/website/**': [ONLY_WEB_APP_EXPORTS_IN_WEBSITE, NO_ROUTER_IN_WEBSITE],
  'packages/domains/**': [NO_ROUTER],
  'packages/design-system/**': [
    NO_ROUTER,
    NO_BARREL_INSIDE_DESIGN_SYSTEM,
    NO_SELF_IMPORT_INSIDE_DESIGN_SYSTEM,
  ],
  'packages/utils/**': [NO_ROUTER],
};

const OWN_PATTERNS_OF_DOMAINS = {
  'packages/web-app/src/domains': domain => [noOwnDomainBarrel(domain)],
};

const MOST_CLIMBS_TO_OWN_FOLDERS = { cli: 2, tui: 1, website: 2 };

const BY_NAME_MESSAGE = 'Import other workspace packages by name, not by a relative path.';

const PACKAGE_ORDER_MESSAGE = `Packages import only the packages below them, bottom to top: ${toPackageOrderText()}.`;

const readJson = file => JSON.parse(readFileSync(path.join(import.meta.dirname, file), 'utf8'));

const listFolders = folder =>
  readdirSync(path.join(import.meta.dirname, folder), { withFileTypes: true })
    .filter(
      entry => entry.isDirectory() && entry.name !== 'node_modules' && !entry.name.startsWith('.'),
    )
    .map(entry => entry.name);

const assertEveryFolderIsListed = () => {
  const unlistedPackages = listFolders('packages').filter(
    folder => !ALL_PACKAGES.some(item => item.folder === folder),
  );
  if (unlistedPackages.length > 0) {
    throw new Error(
      `${toListText(unlistedPackages.map(folder => `packages/${folder}`))} ${unlistedPackages.length > 1 ? 'are' : 'is'} not in architecture.js. Add a new package to PACKAGE_LEVELS or TOOLING_PACKAGES first, so that its imports are checked.`,
    );
  }
  for (const root of DOMAIN_ROOTS) {
    if (!existsSync(path.join(import.meta.dirname, root.folder))) {
      throw new Error(
        `architecture.js lists the domain folder ${root.folder}, which does not exist. Remove it from DOMAIN_ROOTS.`,
      );
    }
    const unlisted = toUnlistedDomains(root, listFolders(root.folder));
    if (unlisted.length > 0) {
      throw new Error(
        `${toListText(unlisted.map(name => `${root.folder}/${name}`))} ${unlisted.length > 1 ? 'are' : 'is'} not in architecture.js. Add a new domain to a level of the ${root.name} order in architecture.js first, so that its imports are checked.`,
      );
    }
  }
};

const toLevel = item => PACKAGE_LEVELS.findIndex(level => level.includes(item));

const toDeclaredPackages = item => {
  const manifest = readJson(`packages/${item.folder}/package.json`);
  const names = Object.entries({ ...manifest.dependencies, ...manifest.devDependencies })
    .filter(([, version]) => version.startsWith('workspace:'))
    .map(([name]) => name);
  return ALL_PACKAGES.filter(other => names.includes(other.name));
};

const toLayering = item =>
  PACKAGE_LAYERS.find(layering => layering.folder.startsWith(`packages/${item.folder}/`));

const toSourceAliases = layering => {
  const packageFolder = layering.folder.split('/').slice(0, 2).join('/');
  const paths = readJson(`${packageFolder}/tsconfig.json`).compilerOptions?.paths ?? {};
  return Object.entries(paths)
    .filter(
      ([alias, targets]) =>
        alias.endsWith('/*') &&
        targets.some(target => path.posix.join(packageFolder, target) === `${layering.folder}/*`),
    )
    .map(([alias]) => alias.slice(0, -1));
};

const toSpecifierPattern = glob =>
  glob.endsWith('/**')
    ? `${glob.slice(0, -3)}(/|$)`
    : `${glob.replace(/\.tsx?$/, '').replaceAll('*', '[a-z-]+')}$`;

const toClimbs = minimum =>
  minimum === 1 ? String.raw`(\.\./)+` : String.raw`(\.\./){${minimum},}`;

const toNamePattern = (items, message) => ({
  regex: `^(${items.map(item => item.name).join('|')})(/|$)`,
  message,
});

const toToolingMessage = tooling =>
  tooling.importedFrom.length > 0
    ? `Only ${toListText(tooling.importedFrom)} files import ${tooling.name}.`
    : `${tooling.name} is tooling beside the packages, and no package imports it.`;

const toNamePatterns = item => {
  const others = ALL_PACKAGES.filter(other => other !== item);
  if (TOOLING_PACKAGES.includes(item)) {
    const imports = item.imports.length > 0 ? `only ${toListText(item.imports)}` : 'no package';
    return [
      toNamePattern(
        others.filter(other => !item.imports.includes(other.folder)),
        `${item.folder} is tooling beside the packages, and it imports ${imports}.`,
      ),
    ];
  }
  const level = toLevel(item);
  const declared = toDeclaredPackages(item);
  const products = others.filter(other => !TOOLING_PACKAGES.includes(other));
  const above = products.filter(other => toLevel(other) >= level);
  const below = products.filter(other => toLevel(other) < level);
  const undeclaredBelow = below.filter(other => !declared.includes(other));
  const declaredBelow = below.filter(other => declared.includes(other)).map(other => other.name);
  return [
    above.length > 0 && toNamePattern(above, PACKAGE_ORDER_MESSAGE),
    undeclaredBelow.length > 0 &&
      toNamePattern(
        undeclaredBelow,
        `${item.folder} imports only the packages below it that its package.json declares: ${toListText(declaredBelow)}.`,
      ),
    ...TOOLING_PACKAGES.filter(
      tooling => tooling.importedFrom.length === 0 || !declared.includes(tooling),
    ).map(tooling => toNamePattern([tooling], toToolingMessage(tooling))),
  ].filter(Boolean);
};

const toPathPatterns = item => {
  const others = ALL_PACKAGES.filter(other => other !== item).map(other => other.folder);
  const exceptions = (item.reachesByRelativePath ?? [])
    .map(target => `(?!${target.replace(/\.tsx?$/, '')}$)`)
    .join('');
  const ownFolders = (toLayering(item)?.layers ?? [])
    .flatMap(layer => layer.files)
    .filter(glob => glob.endsWith('/**'))
    .map(glob => glob.slice(0, -3));
  const mostClimbs = MOST_CLIMBS_TO_OWN_FOLDERS[item.folder] ?? 0;
  const groups =
    mostClimbs === 0
      ? [[1, others]]
      : [
          [1, others.filter(folder => !ownFolders.includes(folder))],
          [mostClimbs + 1, others.filter(folder => ownFolders.includes(folder))],
        ];
  return groups
    .filter(([, folders]) => folders.length > 0)
    .map(([minimum, folders]) => ({
      regex: `^${toClimbs(minimum)}${exceptions}(${folders.join('|')})/`,
      message: BY_NAME_MESSAGE,
    }));
};

const toEntrySpecifier = entry => entry.replace(/(\/index)?\.tsx?$/, '');

const toEntryPatterns = item => {
  const layering = toLayering(item);
  const folders = Object.entries(layering?.enteredThrough ?? {});
  const aliases = layering === undefined ? [] : toSourceAliases(layering);
  if (folders.length === 0 || aliases.length === 0) return [];
  const alternatives = folders.map(([folder, entries]) => {
    const files = entries
      .filter(entry => entry !== 'index.ts')
      .map(entry => toEntrySpecifier(entry).replaceAll('*', '[a-z-]+'));
    const folderPattern = folder.replaceAll('*', '[^/]+');
    return files.length > 0 ? `${folderPattern}(?!(${files.join('|')})$)` : folderPattern;
  });
  const descriptions = folders.flatMap(([folder, entries]) =>
    aliases.map(alias =>
      entries.includes('index.ts')
        ? `${alias}${folder.slice(0, -1)}`
        : `${alias}${folder}${toListText(entries.map(toEntrySpecifier))}`,
    ),
  );
  return [
    {
      regex: `^(${aliases.join('|')})(${alternatives.join('|')})`,
      message: `Import a folder of ${item.folder} only through its entry: ${toListText(descriptions)}.`,
    },
  ];
};

const toLayerPatterns = (layering, layer) => {
  const packageFolder = layering.folder.split('/')[1];
  const aliases = toSourceAliases(layering);
  const targets = layering.layers
    .filter(other => layer.neverImports.includes(other.name))
    .flatMap(other => other.files)
    .map(toSpecifierPattern);
  return [
    targets.length > 0 && {
      regex: `^(${[String.raw`(\.\./)+`, ...aliases].join('|')})(${targets.join('|')})`,
      message: `In ${packageFolder}, ${toListText(layer.neverImports)} build on ${layer.name}, so ${layer.name} never imports them.`,
    },
    layer.isUnderTheRest === true && {
      regex: `^(${[String.raw`\.\./`, ...aliases].join('|')})`,
      message: `${layer.name} is the layer under the rest of ${packageFolder}, so it imports nothing else of ${packageFolder}.`,
    },
  ].filter(Boolean);
};

const toDomainOrderPattern = (root, domains) => {
  const owner = ALL_PACKAGES.find(item => root.folder === `packages/${item.folder}`);
  const layering = PACKAGE_LAYERS.find(item => root.folder.startsWith(`${item.folder}/`));
  const prefixes = [
    String.raw`(\.\./)+(${path.posix.basename(root.folder)}/)?`,
    ...(owner === undefined ? [] : [`${owner.name}/`]),
    ...(layering === undefined
      ? []
      : toSourceAliases(layering).map(
          alias => `${alias}${path.posix.relative(layering.folder, root.folder)}/`,
        )),
  ];
  const ids = root.isIdsOpenToAllLevels ? '(?!/ids$)' : '';
  return {
    regex: `^(${prefixes.join('|')})(${domains.join('|')})${ids}(/|$)`,
    message: `A domain in ${root.folder} imports only the domains on the levels before its own${root.isIdsOpenToAllLevels ? ', and the ids.ts of any other' : ''}: ${toDomainOrderText(root.levels)}.`,
  };
};

const restrictImports = (files, ...patterns) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
});

const restrictDomainOrder = (root, patterns) =>
  root.levels.flatMap((level, index) => {
    const notBelow = root.levels.slice(index).flat();
    return level.map(domain => {
      const others = notBelow.filter(other => other !== domain);
      return restrictImports(
        [`${root.folder}/${domain}/**`],
        ...patterns,
        ...(OWN_PATTERNS_OF_DOMAINS[root.folder]?.(domain) ?? []),
        ...(others.length > 0 ? [toDomainOrderPattern(root, others)] : []),
      );
    });
  });

const restrictPackageImports = item => {
  const packageFiles = `packages/${item.folder}/**`;
  const packagePatterns = [
    ...toNamePatterns(item),
    ...toPathPatterns(item),
    ...toEntryPatterns(item),
    ...(OWN_PATTERNS_OF_FILES[packageFiles] ?? []),
  ];
  const layering = toLayering(item);
  const layerBlocks = (layering?.layers ?? []).flatMap(layer => {
    const files = layer.files.map(glob => `${layering.folder}/${glob}`);
    const layerPatterns = [
      ...toLayerPatterns(layering, layer),
      ...files.flatMap(file => OWN_PATTERNS_OF_FILES[file] ?? []),
    ];
    const roots = DOMAIN_ROOTS.filter(root => files.includes(`${root.folder}/**`));
    return [
      ...(layerPatterns.length > 0
        ? [restrictImports(files, ...packagePatterns, ...layerPatterns)]
        : []),
      ...roots.flatMap(root => restrictDomainOrder(root, [...packagePatterns, ...layerPatterns])),
    ];
  });
  const rootBlocks = DOMAIN_ROOTS.filter(root => root.folder === `packages/${item.folder}`).flatMap(
    root => [
      ...restrictDomainOrder(root, packagePatterns),
      ...(root.isIdsOpenToAllLevels
        ? [restrictImports([`${root.folder}/*/ids.ts`], ONLY_ZOD_IN_IDS)]
        : []),
    ],
  );
  return [restrictImports([packageFiles], ...packagePatterns), ...layerBlocks, ...rootBlocks];
};

const MOST_LINES = 200;

const LONG_FILES = {
  'packages/domains/template/templates.ts': 550,
  'packages/utils/cron.ts': 320,
};

const limitLines = (files, ignores, max) => ({
  files,
  ignores,
  rules: { 'max-lines': ['error', { max, skipBlankLines: false, skipComments: false }] },
});

const restrictImportsOfKind = (files, ignores, ...patterns) => ({
  files,
  ignores,
  rules: { '@typescript-eslint/no-restricted-imports': ['error', { patterns }] },
});

assertEveryFolderIsListed();

export default defineConfig(
  globalIgnores(['**/dist/', '**/.astro/', '**/playwright-report/', '**/test-results/']),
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
    files: ['packages/website/src/layout/{welcome-banner,star-bar,home-hero}/**/*.{ts,tsx}'],
    rules: TAILWIND_ART_TOKENS,
  },
  lintTailwindClasses('promo', TAILWIND_CORRECTNESS),
  limitLines(
    ['packages/{web-app/src,domains,utils}/**/*.{ts,tsx}'],
    ['**/*.test.ts', '**/*.e2e.ts', '**/*.stories.tsx', ...Object.keys(LONG_FILES)],
    MOST_LINES,
  ),
  ...Object.entries(LONG_FILES).map(([file, max]) => limitLines([file], [], max)),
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
  ...ALL_PACKAGES.flatMap(restrictPackageImports),
  // The typescript-eslint copy of the rule, so these do not replace the blocks above.
  restrictImportsOfKind(
    ['packages/**/*.{ts,tsx}'],
    ['packages/e2e/**'],
    ...TEST_ONLY_IMPORTS,
    ONLY_UTILS_API_IMPORTS_KY,
  ),
  restrictImportsOfKind(
    ['packages/{web-app,website,design-system}/**/*.{ts,tsx}'],
    ['packages/web-app/{build-info,vite.config}.ts', 'packages/website/astro.config.ts'],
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
