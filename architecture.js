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

const SHARED_DOMAIN_LEVELS = [
  ['agent'],
  ['transcript', 'scheduler', 'daemon', 'webhook', 'settings', 'release'],
  ['run'],
  ['approval'],
  ['routine', 'calendar', 'inbox', 'insights'],
  ['template'],
  ['api'],
];

const DAEMON_DOMAIN_LEVELS = [
  ['agent', 'settings', 'inbox', 'release'],
  ['routine'],
  ['run'],
  ['webhook', 'approval'],
  ['scheduler'],
];

export const DOMAIN_ROOTS = [
  {
    name: 'shared',
    folder: 'packages/domains',
    levels: SHARED_DOMAIN_LEVELS,
    isIdsOpenToAllLevels: true,
    mostComponentFolders: null,
  },
  {
    name: 'daemon',
    folder: 'packages/cli/src/domains',
    levels: DAEMON_DOMAIN_LEVELS,
    isIdsOpenToAllLevels: false,
    mostComponentFolders: null,
  },
  {
    name: 'web-app',
    folder: 'packages/web-app/src/domains',
    levels: SHARED_DOMAIN_LEVELS,
    isIdsOpenToAllLevels: false,
    mostComponentFolders: 20,
  },
  {
    name: 'tui',
    folder: 'packages/tui/src/domains',
    levels: SHARED_DOMAIN_LEVELS,
    isIdsOpenToAllLevels: false,
    mostComponentFolders: null,
  },
  {
    name: 'website',
    folder: 'packages/website/src/domains',
    levels: SHARED_DOMAIN_LEVELS,
    isIdsOpenToAllLevels: false,
    mostComponentFolders: null,
  },
];

export const PACKAGE_LAYERS = [
  {
    folder: 'packages/cli/src',
    hasRelativeImportsOnly: false,
    enteredThrough: {},
    layers: [
      { name: 'cli.ts', files: ['cli.ts'], neverImports: [] },
      { name: 'server.ts', files: ['server.ts', 'server.test.ts'], neverImports: [] },
      { name: 'api/', files: ['api/**'], neverImports: ['server.ts', 'cli.ts'] },
      { name: 'features/', files: ['features/**'], neverImports: ['api/', 'server.ts', 'cli.ts'] },
      {
        name: 'domains/',
        files: ['domains/**'],
        neverImports: ['api/', 'features/', 'server.ts', 'cli.ts'],
      },
      {
        name: 'config.ts',
        files: ['config.ts', 'config.test.ts'],
        neverImports: ['domains/', 'features/', 'api/', 'server.ts', 'cli.ts'],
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
      'pages/': ['*.ts'],
      'domains/*/': ['components/index.ts', 'hooks/index.ts', 'queries.ts'],
    },
    layers: [
      { name: 'main.tsx', files: ['main.tsx', 'pwa.e2e.ts'], neverImports: [] },
      { name: 'the app', files: ['app.tsx', 'app-*.tsx', 'app-*.ts'], neverImports: ['main.tsx'] },
      { name: 'pages/', files: ['pages/**'], neverImports: ['main.tsx'] },
      { name: 'layout/', files: ['layout/**'], neverImports: ['main.tsx'] },
      {
        name: 'hooks/',
        files: ['hooks/**'],
        neverImports: ['domains/', 'pages/', 'layout/', 'the app', 'main.tsx'],
      },
      {
        name: 'domains/',
        files: ['domains/**'],
        neverImports: ['pages/', 'layout/', 'the app', 'main.tsx'],
      },
      {
        name: 'the app-wide layer',
        files: [
          'api.ts',
          'paths.ts',
          'polling.ts',
          'query-keys.ts',
          'query-boundary.tsx',
          'customization.ts',
        ],
        neverImports: [],
        isUnderTheRest: true,
      },
    ],
  },
  {
    folder: 'packages/tui/src',
    hasRelativeImportsOnly: true,
    enteredThrough: {},
    layers: [
      { name: 'index.ts', files: ['index.ts'], neverImports: [] },
      {
        name: 'the app',
        files: ['app.ts', 'app-*.ts', 'app.test.ts'],
        neverImports: ['index.ts'],
      },
      { name: 'pages/', files: ['pages/**'], neverImports: ['index.ts'] },
      { name: 'domains/', files: ['domains/**'], neverImports: ['the app', 'pages/', 'index.ts'] },
      {
        name: 'page-content.ts',
        files: ['page-content.ts'],
        neverImports: ['domains/', 'pages/', 'the app', 'index.ts'],
      },
      { name: 'terminal/', files: ['terminal/**'], neverImports: [], isUnderTheRest: true },
      {
        name: 'daemon-client.ts',
        files: ['daemon-client.ts', 'daemon-client.test.ts'],
        neverImports: [],
        isUnderTheRest: true,
      },
    ],
  },
  {
    folder: 'packages/website/src',
    hasRelativeImportsOnly: true,
    enteredThrough: {
      'layout/': ['index.ts'],
      'domains/*/': ['components/index.ts', 'hooks/index.ts', 'queries.ts'],
    },
    layers: [
      { name: 'pages/', files: ['pages/**'], neverImports: [] },
      { name: 'islands/', files: ['islands/**'], neverImports: ['pages/'] },
      { name: 'layout/', files: ['layout/**'], neverImports: ['pages/', 'islands/'] },
      { name: 'domains/', files: ['domains/**'], neverImports: ['pages/', 'islands/'] },
      { name: 'demo-api/', files: ['demo-api/**'], neverImports: ['pages/', 'islands/'] },
      {
        name: 'content.config.ts',
        files: ['content.config.ts'],
        neverImports: ['pages/', 'islands/'],
      },
      {
        name: 'docs-sidebar.ts',
        files: ['docs-sidebar.ts'],
        neverImports: [],
        isUnderTheRest: true,
      },
      { name: 'constants.ts', files: ['constants.ts'], neverImports: [], isUnderTheRest: true },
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

const toLayerLevel = (layering, layer) => {
  if (layer.isUnderTheRest === true) return 0;
  const base = layering.layers.some(other => other.isUnderTheRest === true) ? 1 : 0;
  return Math.max(
    base,
    ...layering.layers
      .filter(other => other.neverImports.includes(layer.name))
      .map(other => toLayerLevel(layering, other) + 1),
  );
};

const toLayerLevels = layering => {
  const levels = layering.layers.map(layer => toLayerLevel(layering, layer));
  return Array.from({ length: Math.max(...levels) + 1 }, (_, level) =>
    layering.layers.filter((_, index) => levels[index] === level).map(layer => layer.name),
  ).filter(level => level.length > 0);
};

export const toArchitectureMapText = () => {
  const domainLevels = [...new Set(DOMAIN_ROOTS.map(root => root.levels))];
  const rows = [
    ['Packages', toPackageOrderText()],
    ['Tooling', toListText(TOOLING_PACKAGES.map(item => item.folder))],
    ...domainLevels.map(levels => {
      const { name } = DOMAIN_ROOTS.find(root => root.levels === levels);
      return [`${name[0].toUpperCase()}${name.slice(1)} domains`, toLevelsText(levels, ' → ')];
    }),
    ...PACKAGE_LAYERS.map(layering => [
      `${layering.folder.slice('packages/'.length)}/`,
      toLevelsText(toLayerLevels(layering), ' → '),
    ]),
  ];
  const width = Math.max(...rows.map(([label]) => label.length)) + 2;
  return rows.map(([label, text]) => `${label.padEnd(width)}${text}`).join('\n');
};

export const toUnlistedDomains = (root, folderNames) =>
  folderNames.filter(name => !root.levels.flat().includes(name));
