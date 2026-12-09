export const PACKAGE_LEVELS = [
  [{ folder: 'utils', name: 'utils' }],
  [{ folder: 'design-system', name: 'design-system' }],
  [{ folder: 'domains', name: 'domains' }],
  [
    { folder: 'web-app', name: 'web-app' },
    { folder: 'tui', name: 'tui' },
  ],
  [
    { folder: 'cli', name: 'kombinat' },
    { folder: 'website', name: 'website' },
  ],
];

export const TOOLING_PACKAGES = [
  {
    folder: 'e2e',
    name: 'e2e',
    hasCode: true,
    imports: ['domains'],
    reachesByRelativePath: ['cli/src/features/self-update/reload.ts'],
    importedFrom: ['*.e2e.ts'],
  },
  {
    folder: 'promo',
    name: 'promo',
    hasCode: true,
    imports: ['design-system'],
    reachesByRelativePath: [],
    importedFrom: [],
  },
  {
    folder: 'skills',
    name: 'skills',
    hasCode: false,
    imports: [],
    reachesByRelativePath: [],
    importedFrom: [],
  },
];

export const SHARED_DOMAIN_LEVELS = [
  ['agent'],
  ['transcript', 'scheduler', 'daemon', 'webhook', 'settings', 'release'],
  ['run'],
  ['routine', 'calendar', 'inbox', 'insights'],
  ['template'],
  ['api'],
];

export const DAEMON_DOMAIN_LEVELS = [
  ['agent', 'settings', 'inbox', 'release'],
  ['routine'],
  ['run'],
  ['webhook'],
  ['scheduler'],
];

export const DOMAIN_ROOTS = [
  {
    name: 'shared',
    folder: 'packages/domains',
    levels: SHARED_DOMAIN_LEVELS,
    isIdsOpenToAllLevels: true,
  },
  {
    name: 'daemon',
    folder: 'packages/cli/src/domains',
    levels: DAEMON_DOMAIN_LEVELS,
    isIdsOpenToAllLevels: false,
  },
  {
    name: 'web-app',
    folder: 'packages/web-app/src/domains',
    levels: SHARED_DOMAIN_LEVELS,
    isIdsOpenToAllLevels: false,
  },
  {
    name: 'tui',
    folder: 'packages/tui/src/domains',
    levels: SHARED_DOMAIN_LEVELS,
    isIdsOpenToAllLevels: false,
  },
  {
    name: 'website',
    folder: 'packages/website/src/domains',
    levels: SHARED_DOMAIN_LEVELS,
    isIdsOpenToAllLevels: false,
  },
];

export const PACKAGE_LAYERS = [
  {
    folder: 'packages/cli/src',
    hasRelativeImportsOnly: false,
    enteredThrough: {},
    layers: [
      { name: 'cli.ts', files: ['cli.ts'], neverImports: [] },
      { name: 'server.ts', files: ['server.ts'], neverImports: [] },
      { name: 'api/', files: ['api/**'], neverImports: ['server.ts', 'cli.ts'] },
      { name: 'features/', files: ['features/**'], neverImports: ['api/', 'server.ts', 'cli.ts'] },
      {
        name: 'domains/',
        files: ['domains/**'],
        neverImports: ['api/', 'features/', 'server.ts', 'cli.ts'],
      },
      { name: 'utils/', files: ['utils/**'], neverImports: [], isUnderTheRest: true },
    ],
  },
  {
    folder: 'packages/web-app/src',
    hasRelativeImportsOnly: false,
    enteredThrough: {
      'hooks/': ['index.ts'],
      'layout/': ['index.ts'],
      'pages/': ['index.ts'],
      'domains/*/': ['components.ts', 'queries.ts', 'use-*.ts'],
    },
    layers: [
      { name: 'the app', files: ['app.tsx', 'app-*.tsx'], neverImports: [] },
      { name: 'pages/', files: ['pages/**'], neverImports: [] },
      { name: 'layout/', files: ['layout/**'], neverImports: [] },
      {
        name: 'hooks/',
        files: ['hooks/**'],
        neverImports: ['domains/', 'pages/', 'layout/', 'the app'],
      },
      { name: 'domains/', files: ['domains/**'], neverImports: ['pages/', 'layout/', 'the app'] },
    ],
  },
  {
    folder: 'packages/tui/src',
    hasRelativeImportsOnly: true,
    enteredThrough: {},
    layers: [
      { name: 'the app', files: ['app.ts', 'app-*.ts'], neverImports: [] },
      { name: 'pages/', files: ['pages/**'], neverImports: [] },
      { name: 'domains/', files: ['domains/**'], neverImports: ['the app', 'pages/'] },
      { name: 'terminal/', files: ['terminal/**'], neverImports: [], isUnderTheRest: true },
    ],
  },
  {
    folder: 'packages/website/src',
    hasRelativeImportsOnly: true,
    enteredThrough: {
      'layout/': ['index.ts'],
      'domains/*/': ['components.ts', 'queries.ts', 'use-*.ts'],
    },
    layers: [
      { name: 'pages/', files: ['pages/**'], neverImports: [] },
      { name: 'layout/', files: ['layout/**'], neverImports: [] },
      { name: 'domains/', files: ['domains/**'], neverImports: [] },
      { name: 'demo-api/', files: ['demo-api/**'], neverImports: [] },
    ],
  },
];

export const UNCHECKED_DYNAMIC_IMPORTS = [];

export const ALL_PACKAGES = [...PACKAGE_LEVELS.flat(), ...TOOLING_PACKAGES];

export const toListText = names =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

export const toLevelsText = (levels, separator, quote = name => name) =>
  levels.map(level => toListText(level.map(quote))).join(separator);

export const toPackageOrderText = quote =>
  toLevelsText(
    PACKAGE_LEVELS.map(level => level.map(item => item.folder)),
    ' → ',
    quote,
  );

export const toDomainOrderText = (levels, quote) => toLevelsText(levels, ', then ', quote);

export const toUnlistedDomains = (root, folderNames) =>
  folderNames.filter(name => !root.levels.flat().includes(name));
