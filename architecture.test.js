import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import {
  DOMAIN_ROOTS,
  PACKAGE_LAYERS,
  PACKAGE_LEVELS,
  TOOLING_PACKAGES,
  UNCHECKED_DYNAMIC_IMPORTS,
  toArchitectureMapText,
  toDomainOrderText,
  toLevelsText,
  toListText,
  toUnlistedDomains,
} from './architecture.js';

const ARCHITECTURE = {
  packageLevels: PACKAGE_LEVELS,
  toolingPackages: TOOLING_PACKAGES,
  domainRoots: DOMAIN_ROOTS,
  packageLayers: PACKAGE_LAYERS,
  uncheckedDynamicImports: UNCHECKED_DYNAMIC_IMPORTS,
};

const SKIPPED_FOLDERS = new Set([
  'node_modules',
  '.astro',
  'dist',
  'out',
  'playwright-report',
  'test-results',
]);

const TYPE_ONLY_KINDS = new Set(['import type', 'export type from', 'import() type']);

const DYNAMIC_KINDS = new Set(['import()', 'require()']);

const RESOLVED_EXTENSIONS = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];

const toGlobRegex = glob =>
  new RegExp(
    `^${glob
      .split('**')
      .map(part =>
        part
          .split('*')
          .map(text => text.replaceAll(/[.+?^${}()|[\]\\]/g, String.raw`\$&`))
          .join('[^/]*'),
      )
      .join('.*')}$`,
  );

const checkMatchesGlob = (glob, text) => toGlobRegex(glob).test(text);

const toPackageFolder = file => file.split('/')[1];

const toLocation = edge => `${edge.file}:${edge.line}`;

const toAllPackages = architecture => [
  ...architecture.packageLevels.flat(),
  ...architecture.toolingPackages,
];

const listFolders = folder =>
  readdirSync(folder, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !SKIPPED_FOLDERS.has(entry.name))
    .filter(entry => !entry.name.startsWith('.'))
    .map(entry => entry.name);

const listFiles = (root, folder) =>
  readdirSync(path.join(root, folder), { withFileTypes: true })
    .filter(entry => !SKIPPED_FOLDERS.has(entry.name))
    .flatMap(entry => {
      const file = `${folder}/${entry.name}`;
      return entry.isDirectory() ? listFiles(root, file) : [file];
    });

const readJsonIfExists = file => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});

const toManifest = (folder, packageJson, tsconfig) => ({
  folder,
  name: packageJson.name,
  exports:
    typeof packageJson.exports === 'string' ? { '.': packageJson.exports } : packageJson.exports,
  workspaceDependencies: Object.entries({
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  })
    .filter(([, version]) => version.startsWith('workspace:'))
    .map(([name]) => name),
  paths: tsconfig.compilerOptions?.paths ?? {},
});

const readWorkspace = (root, architecture) => {
  const files = new Set(listFiles(root, 'packages'));
  const packageFolders = listFolders(path.join(root, 'packages'));
  return {
    files,
    sources: new Map(
      [...files]
        .filter(file => /\.tsx?$/.test(file))
        .map(file => [file, readFileSync(path.join(root, file), 'utf8')]),
    ),
    packageFolders,
    manifests: new Map(
      packageFolders
        .filter(folder => existsSync(path.join(root, 'packages', folder, 'package.json')))
        .map(folder => [
          folder,
          toManifest(
            folder,
            readJsonIfExists(path.join(root, 'packages', folder, 'package.json')),
            readJsonIfExists(path.join(root, 'packages', folder, 'tsconfig.json')),
          ),
        ]),
    ),
    domainFolders: new Map(
      architecture.domainRoots.map(domainRoot => [
        domainRoot.folder,
        existsSync(path.join(root, domainRoot.folder))
          ? listFolders(path.join(root, domainRoot.folder))
          : null,
      ]),
    ),
    agentsGuide: readFileSync(path.join(root, 'AGENTS.md'), 'utf8'),
  };
};

const toImports = (file, source) => {
  const sourceFile = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const imports = [];
  const addImport = (node, kind, specifier, isLiteral) =>
    imports.push({
      line: sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1,
      kind,
      specifier,
      isLiteral,
    });
  const visit = node => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const kind =
        node.importClause === undefined
          ? 'side-effect import'
          : node.importClause.isTypeOnly
            ? 'import type'
            : 'import';
      addImport(node.moduleSpecifier, kind, node.moduleSpecifier.text, true);
    }
    if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const kind = node.isTypeOnly ? 'export type from' : 'export from';
      addImport(node.moduleSpecifier, kind, node.moduleSpecifier.text, true);
    }
    if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference) &&
      ts.isStringLiteral(node.moduleReference.expression)
    ) {
      const { expression } = node.moduleReference;
      addImport(expression, node.isTypeOnly ? 'import type' : 'require()', expression.text, true);
    }
    if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal)
    ) {
      addImport(node.argument.literal, 'import() type', node.argument.literal.text, true);
    }
    if (ts.isCallExpression(node)) {
      const isImportCall = node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const isRequireCall = ts.isIdentifier(node.expression) && node.expression.text === 'require';
      const [argument] = node.arguments;
      if ((isImportCall || isRequireCall) && argument !== undefined) {
        const kind = isImportCall ? 'import()' : 'require()';
        const isLiteral = ts.isStringLiteralLike(argument);
        addImport(
          argument,
          kind,
          isLiteral ? argument.text : argument.getText(sourceFile),
          isLiteral,
        );
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return imports;
};

const resolveFile = (workspace, base) =>
  RESOLVED_EXTENSIONS.map(extension => `${base}${extension}`).find(candidate =>
    workspace.files.has(candidate),
  ) ?? null;

const toAliasRest = (alias, specifier) => {
  if (!alias.endsWith('*')) return alias === specifier ? '' : null;
  const prefix = alias.slice(0, -1);
  return specifier.startsWith(prefix) ? specifier.slice(prefix.length) : null;
};

const resolveAlias = (workspace, manifest, specifier) => {
  const matches = Object.entries(manifest?.paths ?? {})
    .map(([alias, targets]) => ({ alias, targets, rest: toAliasRest(alias, specifier) }))
    .filter(match => match.rest !== null)
    .sort((first, second) => second.alias.length - first.alias.length);
  const [match] = matches;
  if (match === undefined) return null;
  const target = match.targets
    .map(item =>
      resolveFile(
        workspace,
        path.posix.join('packages', manifest.folder, item.replace('*', match.rest)),
      ),
    )
    .find(item => item !== null);
  return { via: 'alias', target: target ?? null };
};

const toExportedPath = (exportsMap, subpath) => {
  const key = subpath === '' ? '.' : `./${subpath}`;
  for (const [pattern, value] of Object.entries(exportsMap)) {
    const star = pattern.indexOf('*');
    if (typeof value !== 'string') continue;
    if (star === -1 && pattern === key) return value;
    const prefix = pattern.slice(0, star);
    const suffix = pattern.slice(star + 1);
    const hasWildcardMatch =
      star !== -1 &&
      key.length > prefix.length + suffix.length &&
      key.startsWith(prefix) &&
      key.endsWith(suffix);
    if (hasWildcardMatch) {
      return value.replace('*', key.slice(prefix.length, key.length - suffix.length));
    }
  }
  return null;
};

const resolvePackage = (workspace, manifest, subpath) => {
  const exportedPath =
    manifest.exports === undefined ? null : toExportedPath(manifest.exports, subpath);
  const base = path.posix.join('packages', manifest.folder, exportedPath ?? (subpath || 'index'));
  return {
    via: 'package',
    target: resolveFile(workspace, base),
    isExported: exportedPath !== null,
  };
};

const resolveImport = (workspace, file, specifier) => {
  const [bare] = specifier.split('?');
  if (bare.startsWith('.')) {
    return {
      via: 'relative',
      target: resolveFile(workspace, path.posix.join(path.posix.dirname(file), bare)),
    };
  }
  const alias = resolveAlias(workspace, workspace.manifests.get(toPackageFolder(file)), bare);
  if (alias !== null) return alias;
  const name = bare
    .split('/')
    .slice(0, bare.startsWith('@') ? 2 : 1)
    .join('/');
  const manifest = [...workspace.manifests.values()].find(item => item.name === name);
  if (manifest === undefined) return { via: 'external', target: null };
  return resolvePackage(workspace, manifest, bare.slice(name.length + 1));
};

const buildGraph = workspace =>
  [...workspace.sources].flatMap(([file, source]) =>
    toImports(file, source).map(item => ({
      file,
      ...item,
      ...(item.isLiteral
        ? resolveImport(workspace, file, item.specifier)
        : { via: 'unknown', target: null }),
    })),
  );

const findFolderFailures = (workspace, architecture) => {
  const allPackages = toAllPackages(architecture);
  return [
    ...workspace.packageFolders
      .filter(folder => !allPackages.some(item => item.folder === folder))
      .map(
        folder =>
          `packages/${folder} is not in architecture.js; add it to PACKAGE_LEVELS or TOOLING_PACKAGES before it holds code, so that its imports are checked.`,
      ),
    ...allPackages
      .filter(item => workspace.manifests.get(item.folder)?.name !== item.name)
      .map(
        item =>
          `architecture.js names packages/${item.folder} ${item.name}, but its package.json does not; make the two agree.`,
      ),
    ...architecture.toolingPackages
      .filter(item => !item.hasCode)
      .flatMap(item =>
        [...workspace.sources.keys()].filter(file => toPackageFolder(file) === item.folder),
      )
      .map(
        file =>
          `${file} is code in a package that architecture.js says has none; set hasCode and what it imports there.`,
      ),
    ...architecture.domainRoots.flatMap(domainRoot => {
      const folders = workspace.domainFolders.get(domainRoot.folder);
      if (folders === null || folders === undefined) {
        return [
          `architecture.js lists the domain folder ${domainRoot.folder}, which does not exist; remove it from DOMAIN_ROOTS.`,
        ];
      }
      return toUnlistedDomains(domainRoot, folders).map(
        name =>
          `${domainRoot.folder}/${name} is a domain folder that architecture.js does not list; add it to a level of the ${domainRoot.name} order there, so that its imports are checked.`,
      );
    }),
  ];
};

const toPackageFailure = (edge, workspace, architecture) => {
  const allPackages = toAllPackages(architecture);
  const source = allPackages.find(item => item.folder === toPackageFolder(edge.file));
  const target = allPackages.find(item => item.folder === toPackageFolder(edge.target));
  if (source === undefined || target === undefined || source === target) return null;
  const location = `${toLocation(edge)} imports '${edge.specifier}'`;
  const isRelativeException =
    edge.via === 'relative' &&
    (source.reachesByRelativePath ?? []).includes(edge.target.slice('packages/'.length));
  if (edge.via !== 'package' && !isRelativeException) {
    return `${location} of ${target.folder} by ${edge.via === 'alias' ? 'an alias' : 'a relative path'}; import it by its package name, ${target.name}, through a subpath that its package.json exports.`;
  }
  if (edge.via === 'package' && !edge.isExported) {
    return `${location}, a subpath that ${target.name} does not export; import one that packages/${target.folder}/package.json exports, or add it to its exports.`;
  }
  const sourceLevel = architecture.packageLevels.findIndex(level => level.includes(source));
  const targetLevel = architecture.packageLevels.findIndex(level => level.includes(target));
  if (sourceLevel === -1 && !source.imports.includes(target.folder) && !isRelativeException) {
    return `${location}, but ${source.folder} is tooling that imports only ${toListText(source.imports) || 'nothing'}; reach ${target.folder} another way, or change ${source.folder} in TOOLING_PACKAGES of architecture.js and in AGENTS.md together.`;
  }
  const isAllowedSpec = target.importedFrom?.some(glob =>
    checkMatchesGlob(glob, path.posix.basename(edge.file)),
  );
  if (sourceLevel !== -1 && targetLevel === -1 && isAllowedSpec !== true) {
    return `${location}, but only ${toListText(target.importedFrom) || 'no'} files import the tooling package ${target.folder}; import it from such a file or not at all.`;
  }
  if (sourceLevel !== -1 && targetLevel !== -1 && targetLevel >= sourceLevel) {
    const order = toLevelsText(
      architecture.packageLevels.map(level => level.map(item => item.folder)),
      ' → ',
    );
    return `${location}, but ${target.folder} is not below ${source.folder} in the package order ${order}; move what both need into a package below ${source.folder}.`;
  }
  const isDeclared = workspace.manifests
    .get(source.folder)
    ?.workspaceDependencies.includes(target.name);
  if (edge.via === 'package' && isDeclared !== true) {
    return `${location}, but packages/${source.folder}/package.json does not declare ${target.name}; add "${target.name}": "workspace:*" to its dependencies.`;
  }
  return null;
};

const findPackageFailures = (graph, workspace, architecture) =>
  graph
    .filter(edge => edge.target !== null)
    .map(edge => toPackageFailure(edge, workspace, architecture))
    .filter(failure => failure !== null);

const toDomain = (domainRoot, file) => {
  if (!file.startsWith(`${domainRoot.folder}/`)) return undefined;
  const parts = file.slice(domainRoot.folder.length + 1).split('/');
  return parts.length > 1 ? parts[0] : undefined;
};

const checkIsOpenIds = (domainRoot, file) =>
  domainRoot.isIdsOpenToAllLevels &&
  file === `${domainRoot.folder}/${toDomain(domainRoot, file)}/ids.ts`;

const toDomainFailure = (edge, domainRoot) => {
  const sourceDomain = toDomain(domainRoot, edge.file);
  const targetDomain = toDomain(domainRoot, edge.target);
  if (sourceDomain === undefined || targetDomain === undefined) return null;
  if (sourceDomain === targetDomain || checkIsOpenIds(domainRoot, edge.target)) return null;
  const sourceLevel = domainRoot.levels.findIndex(level => level.includes(sourceDomain));
  const targetLevel = domainRoot.levels.findIndex(level => level.includes(targetDomain));
  if (sourceLevel === -1 || targetLevel === -1 || targetLevel < sourceLevel) return null;
  const ids = domainRoot.isIdsOpenToAllLevels ? ', or an id into the ids.ts of its domain' : '';
  return `${toLocation(edge)} imports '${edge.specifier}' (${edge.kind}) of the ${targetDomain} domain into ${sourceDomain}, but in ${domainRoot.folder} a domain imports only the levels before its own, ${toDomainOrderText(domainRoot.levels)}; move what both need into a domain on an earlier level${ids}, or put the two together a layer up.`;
};

const findDomainFailures = (graph, architecture) =>
  graph
    .filter(edge => edge.target !== null)
    .flatMap(edge => architecture.domainRoots.map(domainRoot => toDomainFailure(edge, domainRoot)))
    .filter(failure => failure !== null);

const toLayer = (layering, file) => {
  if (!file.startsWith(`${layering.folder}/`)) return undefined;
  const relativeFile = file.slice(layering.folder.length + 1);
  return layering.layers.find(layer =>
    layer.files.some(glob => checkMatchesGlob(glob, relativeFile)),
  );
};

const toEnteredFolder = (folderGlob, relativeTarget) => {
  const depth = folderGlob.split('/').length - 1;
  const parts = relativeTarget.split('/');
  const folder = `${parts.slice(0, depth).join('/')}/`;
  return parts.length > depth && checkMatchesGlob(folderGlob, folder) ? folder : undefined;
};

const checkMatchesEntry = (entry, rest) =>
  [entry, entry.replace(/\.ts$/, '.tsx')].some(glob => checkMatchesGlob(glob, rest));

const checkIsBarrel = entry => path.posix.basename(entry) === 'index.ts';

const toEntryFailure = (edge, layering) => {
  const relativeSource = edge.file.slice(layering.folder.length + 1);
  const relativeTarget = edge.target.slice(layering.folder.length + 1);
  return (
    Object.entries(layering.enteredThrough)
      .map(([folderGlob, entries]) => {
        const folder = toEnteredFolder(folderGlob, relativeTarget);
        if (folder === undefined) return null;
        const rest = relativeTarget.slice(folder.length);
        if (relativeSource.startsWith(folder)) {
          const isOwnBarrel = entries.some(
            entry => checkIsBarrel(entry) && checkMatchesEntry(entry, rest),
          );
          return isOwnBarrel
            ? `${toLocation(edge)} imports '${edge.specifier}', ${edge.target}, the barrel of the folder it sits in, ${layering.folder}/${folder}; import the file you need by relative path, never its own barrel.`
            : null;
        }
        if (entries.some(entry => checkMatchesEntry(entry, rest))) return null;
        const through = toListText(entries.map(entry => `${folder}${entry}`));
        return `${toLocation(edge)} imports '${edge.specifier}' past the entry of ${layering.folder}/${folder}; import it through ${through}, and export it there if it is not yet.`;
      })
      .find(failure => failure !== null) ?? null
  );
};

const toLayerFailures = (edge, layering) => {
  const packageFolder = `packages/${toPackageFolder(layering.folder)}`;
  if (!edge.file.startsWith(`${layering.folder}/`)) return [];
  if (!edge.target.startsWith(`${packageFolder}/`)) return [];
  const sourceLayer = toLayer(layering, edge.file);
  const targetLayer = toLayer(layering, edge.target);
  const location = `${toLocation(edge)} imports '${edge.specifier}'`;
  const packageName = toPackageFolder(layering.folder);
  return [
    sourceLayer !== undefined &&
      targetLayer !== undefined &&
      sourceLayer.neverImports.includes(targetLayer.name) &&
      `${location} from ${sourceLayer.name} into ${targetLayer.name}, but in ${packageName} ${toListText(sourceLayer.neverImports)} build on ${sourceLayer.name}, which never imports them; move what it needs into ${sourceLayer.name} or a layer under it, or pass it in from above.`,
    sourceLayer?.isUnderTheRest === true &&
      targetLayer !== sourceLayer &&
      `${location}, but ${sourceLayer.name} is the layer under the rest of ${packageName} and imports nothing else of it; move what it needs into ${sourceLayer.name}.`,
    layering.hasRelativeImportsOnly &&
      edge.via !== 'relative' &&
      `${location} by ${edge.via === 'alias' ? 'an alias' : 'its package name'}, but every import inside ${packageName} is a relative path; write it as one.`,
    edge.target.startsWith(`${layering.folder}/`) && toEntryFailure(edge, layering),
  ].filter(failure => typeof failure === 'string');
};

const findLayerFailures = (graph, architecture) =>
  graph
    .filter(edge => edge.target !== null)
    .flatMap(edge =>
      architecture.packageLayers.flatMap(layering => toLayerFailures(edge, layering)),
    );

const findUnlayeredFileFailures = (workspace, architecture) =>
  architecture.packageLayers.flatMap(layering =>
    [...workspace.sources.keys()]
      .filter(file => file.startsWith(`${layering.folder}/`))
      .filter(file => toLayer(layering, file) === undefined)
      .map(
        file =>
          `${file} is in no layer of ${layering.folder}; add it to the files of the layer it belongs to in PACKAGE_LAYERS of architecture.js, a test to the layer of the code it tests, so that its imports are checked.`,
      ),
  );

const checkIsUnchecked = (edge, architecture) =>
  architecture.uncheckedDynamicImports.some(
    item => item.file === edge.file && item.specifier === edge.specifier,
  );

const findResolutionFailures = (graph, architecture) => [
  ...graph
    .filter(edge => edge.target === null && edge.via !== 'external')
    .filter(edge => !(DYNAMIC_KINDS.has(edge.kind) && checkIsUnchecked(edge, architecture)))
    .map(edge =>
      edge.isLiteral
        ? `${toLocation(edge)} imports '${edge.specifier}' (${edge.kind}), which resolves to no file; fix the path${DYNAMIC_KINDS.has(edge.kind) ? ', or list it in UNCHECKED_DYNAMIC_IMPORTS of architecture.js with the reason' : ''}.`
        : `${toLocation(edge)} has a ${edge.kind} of ${edge.specifier}, which is not a literal path, so its target cannot be checked; import a literal path, or list it in UNCHECKED_DYNAMIC_IMPORTS of architecture.js with the reason.`,
    ),
  ...architecture.uncheckedDynamicImports
    .filter(
      item =>
        !graph.some(
          edge =>
            edge.file === item.file &&
            edge.specifier === item.specifier &&
            DYNAMIC_KINDS.has(edge.kind),
        ),
    )
    .map(
      item =>
        `UNCHECKED_DYNAMIC_IMPORTS in architecture.js lists ${item.file} '${item.specifier}', which no longer exists; remove it from the list.`,
    ),
];

const findCycles = edges => {
  const targetsByFile = Map.groupBy(edges, edge => edge.from);
  const indexes = new Map();
  const lowLinks = new Map();
  const stack = [];
  const onStack = new Set();
  const cycles = [];
  const visit = node => {
    indexes.set(node, indexes.size);
    lowLinks.set(node, indexes.get(node));
    stack.push(node);
    onStack.add(node);
    for (const edge of targetsByFile.get(node) ?? []) {
      if (!indexes.has(edge.to)) {
        visit(edge.to);
        lowLinks.set(node, Math.min(lowLinks.get(node), lowLinks.get(edge.to)));
      } else if (onStack.has(edge.to)) {
        lowLinks.set(node, Math.min(lowLinks.get(node), indexes.get(edge.to)));
      }
    }
    if (lowLinks.get(node) !== indexes.get(node)) return;
    const component = [];
    let member;
    do {
      member = stack.pop();
      onStack.delete(member);
      component.push(member);
    } while (member !== node);
    const isCycle =
      component.length > 1 || (targetsByFile.get(node) ?? []).some(edge => edge.to === node);
    if (isCycle) cycles.push(toCyclePath(component, targetsByFile));
  };
  for (const node of new Set(edges.flatMap(edge => [edge.from, edge.to]))) {
    if (!indexes.has(node)) visit(node);
  }
  return cycles;
};

const toCyclePath = (component, targetsByFile) => {
  const members = new Set(component);
  const [start] = component;
  const previous = new Map();
  const queue = [start];
  while (queue.length > 0) {
    const node = queue.shift();
    for (const edge of targetsByFile.get(node) ?? []) {
      if (!members.has(edge.to)) continue;
      if (edge.to === start) {
        const path = [edge];
        let current = node;
        while (current !== start) {
          const back = previous.get(current);
          path.unshift(back);
          current = back.from;
        }
        return path;
      }
      if (!previous.has(edge.to)) {
        previous.set(edge.to, edge);
        queue.push(edge.to);
      }
    }
  }
  return [];
};

const toRuntimeEdges = graph =>
  graph
    .filter(edge => edge.target !== null && !TYPE_ONLY_KINDS.has(edge.kind))
    .filter(edge => /\.tsx?$/.test(edge.target))
    .map(edge => ({ from: edge.file, to: edge.target, edge }));

const findFileCycleFailures = graph =>
  findCycles(toRuntimeEdges(graph)).map(
    cycle =>
      `These files import each other at runtime in a cycle: ${cycle.map(step => `${toLocation(step.edge)} '${step.edge.specifier}'`).join(' → ')}; move what they share into a file that both import.`,
  );

const toDomainNode = (architecture, file) => {
  const domainRoot = architecture.domainRoots.find(item => toDomain(item, file) !== undefined);
  return domainRoot === undefined
    ? undefined
    : `${domainRoot.folder}/${toDomain(domainRoot, file)}`;
};

const findDomainCycleFailures = (graph, architecture) => {
  const edges = graph
    .filter(edge => edge.target !== null)
    .filter(edge => !architecture.domainRoots.some(item => checkIsOpenIds(item, edge.target)))
    .map(edge => ({
      from: toDomainNode(architecture, edge.file),
      to: toDomainNode(architecture, edge.target),
      edge,
    }))
    .filter(item => item.from !== undefined && item.to !== undefined && item.from !== item.to);
  return findCycles(edges).map(
    cycle =>
      `These domains import each other in a cycle: ${cycle.map(step => `${step.from} (${toLocation(step.edge)} '${step.edge.specifier}')`).join(' → ')}; move what they share into a domain on an earlier level, or into an ids.ts.`,
  );
};

const findGuideFailures = workspace => {
  const map = toArchitectureMapText();
  return workspace.agentsGuide.includes(`\n${map}\n`)
    ? []
    : [
        `AGENTS.md does not show the map of architecture.js as it is; put these lines in the block at the top of its Architecture section, in place of the old ones:\n${map}`,
      ];
};

const COMPONENTS_FOLDER = 'components';

const HOOKS_FOLDER = 'hooks';

const DOMAIN_FOLDERS = [COMPONENTS_FOLDER, HOOKS_FOLDER];

const toDomainPaths = (workspace, domainRoot) =>
  [...workspace.files]
    .filter(file => file.startsWith(`${domainRoot.folder}/`))
    .map(file => file.slice(domainRoot.folder.length + 1).split('/'));

const toUnknownDomainFolders = (workspace, domainRoot) => [
  ...new Set(
    toDomainPaths(workspace, domainRoot)
      .filter(parts => parts.length > 2 && !DOMAIN_FOLDERS.includes(parts[1]))
      .map(parts => `${parts[0]}/${parts[1]}`),
  ),
];

const toHooksAtDomainRoots = (workspace, domainRoot) =>
  toDomainPaths(workspace, domainRoot)
    .filter(parts => parts.length === 2 && /^use-.+\.tsx?$/.test(parts[1]))
    .map(parts => parts.join('/'));

const toComponentFolders = (workspace, domainRoot) =>
  Map.groupBy(
    new Set(
      toDomainPaths(workspace, domainRoot)
        .filter(parts => parts.length > 3 && parts[1] === COMPONENTS_FOLDER)
        .map(parts => `${parts[0]}/${parts[2]}`),
    ),
    folder => folder.split('/')[0],
  );

const findDomainLayoutFailures = (workspace, architecture) =>
  architecture.domainRoots
    .filter(domainRoot => domainRoot.mostComponentFolders !== null)
    .flatMap(domainRoot => [
      ...toUnknownDomainFolders(workspace, domainRoot).map(
        folder =>
          `${domainRoot.folder}/${folder} is a folder at the root of its domain, which holds only ${toListText(DOMAIN_FOLDERS.map(name => `${name}/`))}; move it into ${domainRoot.folder}/${folder.split('/')[0]}/${COMPONENTS_FOLDER}/, where the component folders of a domain live.`,
      ),
      ...toHooksAtDomainRoots(workspace, domainRoot).map(
        file =>
          `${domainRoot.folder}/${file} is a hook at the root of its domain; move it into ${domainRoot.folder}/${file.split('/')[0]}/${HOOKS_FOLDER}/ and export it from the index.ts there if another folder uses it.`,
      ),
      ...[...toComponentFolders(workspace, domainRoot)]
        .filter(([, folders]) => folders.length > domainRoot.mostComponentFolders)
        .map(
          ([domain, folders]) =>
            `${domainRoot.folder}/${domain} holds ${folders.length} component folders in ${COMPONENTS_FOLDER}/, more than the ${domainRoot.mostComponentFolders} that mostComponentFolders of architecture.js allows; split it by concept into a new domain, as template was split from routine.`,
        ),
    ]);

const assertNoFailures = failures => {
  if (failures.length > 0) assert.fail(`\n${failures.join('\n')}`);
};

const buildFixtureWorkspace = (sources, manifests, architecture) => {
  const files = new Set(Object.keys(sources));
  return {
    files,
    sources: new Map(Object.entries(sources)),
    packageFolders: manifests.map(item => item.folder),
    manifests: new Map(
      manifests.map(item => [
        item.folder,
        toManifest(
          item.folder,
          { name: item.name, exports: item.exports, dependencies: item.dependencies },
          { compilerOptions: { paths: item.paths } },
        ),
      ]),
    ),
    domainFolders: new Map(
      architecture.domainRoots.map(domainRoot => [
        domainRoot.folder,
        [...new Set([...files].map(file => toDomain(domainRoot, file)).filter(Boolean))],
      ]),
    ),
    agentsGuide: '',
  };
};

const FIXTURE_ARCHITECTURE = {
  packageLevels: [[{ folder: 'domains', name: 'domains' }], [{ folder: 'cli', name: 'kombinat' }]],
  toolingPackages: [],
  domainRoots: [
    {
      name: 'shared',
      folder: 'packages/domains',
      levels: [['run'], ['routine']],
      isIdsOpenToAllLevels: true,
      mostComponentFolders: null,
    },
  ],
  packageLayers: [
    {
      folder: 'packages/cli/src',
      hasRelativeImportsOnly: false,
      enteredThrough: {},
      layers: [
        { name: 'server.ts', files: ['server.ts'], neverImports: [] },
        { name: 'api/', files: ['api/**'], neverImports: ['server.ts'] },
      ],
    },
  ],
  uncheckedDynamicImports: [],
};

const FIXTURE_MANIFESTS = [
  { folder: 'domains', name: 'domains', exports: { './*': './*.ts' }, dependencies: {} },
  { folder: 'cli', name: 'kombinat', dependencies: { domains: 'workspace:*' } },
];

const toFixtureFailures = (sources, architecture = FIXTURE_ARCHITECTURE) => {
  const workspace = buildFixtureWorkspace(sources, FIXTURE_MANIFESTS, architecture);
  const graph = buildGraph(workspace);
  return [
    ...findFolderFailures(workspace, architecture),
    ...findPackageFailures(graph, workspace, architecture),
    ...findDomainFailures(graph, architecture),
    ...findLayerFailures(graph, architecture),
    ...findUnlayeredFileFailures(workspace, architecture),
    ...findResolutionFailures(graph, architecture),
    ...findFileCycleFailures(graph),
    ...findDomainCycleFailures(graph, architecture),
    ...findDomainLayoutFailures(workspace, architecture),
  ];
};

test('the parser finds every kind of import with its line', () => {
  const source = [
    "import type { A } from './a';",
    "import { b } from './b';",
    "export { c } from './c';",
    "export type { D } from './d';",
    "import './e.css';",
    'const text = "import(\'./not-an-import\')";',
    "await import('./f');",
    "type G = typeof import('./g');",
    "require('./h');",
    'await import(name);',
  ].join('\n');
  assert.deepEqual(
    toImports('x.ts', source).map(item => [item.line, item.kind, item.specifier, item.isLiteral]),
    [
      [1, 'import type', './a', true],
      [2, 'import', './b', true],
      [3, 'export from', './c', true],
      [4, 'export type from', './d', true],
      [5, 'side-effect import', './e.css', true],
      [7, 'import()', './f', true],
      [8, 'import() type', './g', true],
      [9, 'require()', './h', true],
      [10, 'import()', 'name', false],
    ],
  );
});

test('the checker allows the ids.ts of a later shared domain and rejects the rest of it, and the cycle it makes', () => {
  const failures = toFixtureFailures({
    'packages/domains/run/status.ts': "import type { RoutineName } from '../routine/ids';",
    'packages/domains/run/label.ts': "import { toTitle } from '../routine/utils';",
    'packages/domains/routine/ids.ts': '',
    'packages/domains/routine/utils.ts': "import { status } from '../run/status';",
  });
  assert.equal(failures.length, 2);
  assert.match(failures[0], /^packages\/domains\/run\/label\.ts:1 imports '\.\.\/routine\/utils'/);
  assert.match(failures[1], /^These domains import each other in a cycle: /);
});

test('the checker rejects a relative import into another package and a layer above', () => {
  const failures = toFixtureFailures({
    'packages/domains/run/status.ts': '',
    'packages/cli/src/server.ts': '',
    'packages/cli/src/api/runs.ts': [
      "import { status } from '../../../domains/run/status';",
      "import { serve } from '../server';",
      "import { other } from 'domains/run/status';",
    ].join('\n'),
  });
  assert.deepEqual(
    failures.map(failure => failure.split(' ').slice(0, 3).join(' ')),
    [
      "packages/cli/src/api/runs.ts:1 imports '../../../domains/run/status'",
      "packages/cli/src/api/runs.ts:2 imports '../server'",
    ],
  );
});

test('the checker rejects a file of a layered package that is in no layer', () => {
  const failures = toFixtureFailures({
    'packages/cli/src/server.ts': '',
    'packages/cli/src/config.ts': '',
    'packages/cli/src/api/runs.ts': '',
  });
  assert.deepEqual(
    failures.map(failure => failure.split(';')[0]),
    ['packages/cli/src/config.ts is in no layer of packages/cli/src'],
  );
});

test('the checker rejects a dynamic import it cannot follow unless architecture.js lists it', () => {
  const failures = toFixtureFailures(
    {
      'packages/cli/src/api/load.ts': 'await import(name);',
      'packages/cli/src/api/other.ts': "await import(name);\nawait import('./missing');",
    },
    {
      ...FIXTURE_ARCHITECTURE,
      uncheckedDynamicImports: [
        { file: 'packages/cli/src/api/load.ts', specifier: 'name', because: 'a fixture' },
      ],
    },
  );
  assert.deepEqual(
    failures.map(failure => failure.split(' ')[0]),
    ['packages/cli/src/api/other.ts:1', 'packages/cli/src/api/other.ts:2'],
  );
});

test('the checker finds a runtime cycle and ignores one made of type imports', () => {
  const failures = toFixtureFailures({
    'packages/cli/src/api/a.ts': "import { b } from './b';\nimport type { C } from './c';",
    'packages/cli/src/api/b.ts': "import { a } from './a';",
    'packages/cli/src/api/c.ts': "import type { A } from './a';",
  });
  assert.equal(failures.length, 1);
  assert.match(failures[0], /^These files import each other at runtime in a cycle: /);
});

test('the checker rejects a domain with more component folders than architecture.js allows, a folder outside its components and hooks, and a hook at its root', () => {
  const failures = toFixtureFailures(
    {
      'packages/domains/run/components/index.ts': '',
      'packages/domains/run/components/run-row/run-row.tsx': '',
      'packages/domains/run/components/run-row/index.ts': '',
      'packages/domains/run/components/runs-list/runs-list.tsx': '',
      'packages/domains/run/components/run-chat/run-chat.tsx': '',
      'packages/domains/run/hooks/index.ts': '',
      'packages/domains/run/hooks/use-run.ts': '',
      'packages/domains/run/queries.ts': '',
      'packages/domains/routine/components/routine-header/routine-header.tsx': '',
      'packages/domains/routine/routine-picker/routine-picker.tsx': '',
      'packages/domains/routine/use-routine.ts': '',
    },
    {
      ...FIXTURE_ARCHITECTURE,
      domainRoots: [{ ...FIXTURE_ARCHITECTURE.domainRoots[0], mostComponentFolders: 2 }],
    },
  );
  assert.deepEqual(failures, [
    'packages/domains/routine/routine-picker is a folder at the root of its domain, which holds only components/ and hooks/; move it into packages/domains/routine/components/, where the component folders of a domain live.',
    'packages/domains/routine/use-routine.ts is a hook at the root of its domain; move it into packages/domains/routine/hooks/ and export it from the index.ts there if another folder uses it.',
    'packages/domains/run holds 3 component folders in components/, more than the 2 that mostComponentFolders of architecture.js allows; split it by concept into a new domain, as template was split from routine.',
  ]);
});

test('the checker rejects an import past the barrel of a domain, and of its own barrel from inside it', () => {
  const failures = toFixtureFailures(
    {
      'packages/cli/src/domains/run/queries.ts': "import { RunRow } from './components';",
      'packages/cli/src/domains/run/components/index.ts': "export * from './run-row';",
      'packages/cli/src/domains/run/components/run-row/index.ts': "export * from './run-row';",
      'packages/cli/src/domains/run/components/run-row/run-row.tsx': '',
      'packages/cli/src/domains/run/components/runs-list/runs-list.tsx': [
        "import { RunRow } from '..';",
        "import { RunRow as Row } from '../index';",
        "import { RunRow as Item } from '../run-row';",
        "import { useRun } from '../../hooks';",
        "import { useRun as useItem } from '../../hooks/use-run';",
      ].join('\n'),
      'packages/cli/src/domains/run/hooks/index.ts': "export * from './use-run';",
      'packages/cli/src/domains/run/hooks/use-run.ts': '',
      'packages/cli/src/domains/run/hooks/use-runs.ts': "import { useRun } from '.';",
      'packages/cli/src/api/runs.ts': [
        "import { RunRow } from '../domains/run/components';",
        "import { RunRow as Row } from '../domains/run/components/run-row';",
        "import { useRun } from '../domains/run/hooks';",
        "import { useRun as useItem } from '../domains/run/hooks/use-run';",
      ].join('\n'),
    },
    {
      ...FIXTURE_ARCHITECTURE,
      packageLayers: [
        {
          folder: 'packages/cli/src',
          hasRelativeImportsOnly: false,
          enteredThrough: { 'domains/*/': ['components/index.ts', 'hooks/index.ts', 'queries.ts'] },
          layers: [
            { name: 'api/', files: ['api/**'], neverImports: [] },
            { name: 'domains/', files: ['domains/**'], neverImports: ['api/'] },
          ],
        },
      ],
    },
  );
  assert.deepEqual(
    failures.map(failure => failure.split(' ')[0]),
    [
      'packages/cli/src/domains/run/queries.ts:1',
      'packages/cli/src/domains/run/components/runs-list/runs-list.tsx:1',
      'packages/cli/src/domains/run/components/runs-list/runs-list.tsx:2',
      'packages/cli/src/domains/run/components/runs-list/runs-list.tsx:4',
      'packages/cli/src/domains/run/hooks/use-runs.ts:1',
      'packages/cli/src/api/runs.ts:2',
      'packages/cli/src/api/runs.ts:4',
    ],
  );
});

const WORKSPACE = readWorkspace(import.meta.dirname, ARCHITECTURE);
const GRAPH = buildGraph(WORKSPACE);

test('every package folder and domain folder is in architecture.js', () => {
  assertNoFailures(findFolderFailures(WORKSPACE, ARCHITECTURE));
});

test('a package imports only the packages below it, by name, through their exports', () => {
  assertNoFailures(findPackageFailures(GRAPH, WORKSPACE, ARCHITECTURE));
});

test('a domain imports only the domains on the levels before its own', () => {
  assertNoFailures(findDomainFailures(GRAPH, ARCHITECTURE));
});

test('the layers of cli, web-app, tui and website import only what architecture.js allows', () => {
  assertNoFailures(findLayerFailures(GRAPH, ARCHITECTURE));
});

test('every file of cli, web-app, tui and website is in a layer of architecture.js', () => {
  assertNoFailures(findUnlayeredFileFailures(WORKSPACE, ARCHITECTURE));
});

test('every import resolves to a file, dynamic imports included', () => {
  assertNoFailures(findResolutionFailures(GRAPH, ARCHITECTURE));
});

test('no files import each other at runtime in a cycle', () => {
  assertNoFailures(findFileCycleFailures(GRAPH));
});

test('no domains import each other in a cycle, except through ids.ts', () => {
  assertNoFailures(findDomainCycleFailures(GRAPH, ARCHITECTURE));
});

test('a web-app domain holds its component folders in its components folder, no more than architecture.js allows, and its own hooks in its hooks folder', () => {
  assertNoFailures(findDomainLayoutFailures(WORKSPACE, ARCHITECTURE));
});

test('AGENTS.md shows the map of architecture.js as it is', () => {
  assertNoFailures(findGuideFailures(WORKSPACE));
});
