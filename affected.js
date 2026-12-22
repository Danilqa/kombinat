import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const PACKAGES_FOLDER = 'packages';

// The slow jobs of CI, the package folders each one tests and the files in them it never reads.
const SLOW_JOBS = [
  {
    name: 'e2e',
    folders: ['web-app', 'cli', 'e2e'],
    unread: [/\.test\.ts$/, /\.stories\.tsx$/, /\.mdx?$/, /^packages\/e2e\/visual\//],
  },
  {
    name: 'website',
    folders: ['website', 'design-system', 'e2e'],
    unread: [/\.test\.ts$/, /\.e2e\.ts$/, /\/README\.md$/, /^packages\/e2e\/web-app\//],
  },
];

// Files outside the packages that neither slow job reads. Any other one can change both.
const UNREAD_ROOT_FILES = [
  /^[^/]+\.md$/,
  /^LICENSE$/,
  /^example\//,
  /^\.claude-plugin\//,
  /^\.github\/assets\//,
  /^\.(codacy\.yml|eslintrc\.json|markdownlint\.json|prettierignore|prettierrc\.json|stylelintrc\.json)$/,
  /^(architecture|affected\.test|architecture\.test|eslint\.config)\.js$/,
  /^knip\.json$/,
];

export function readWorkspace(root) {
  const manifests = readdirSync(path.join(root, PACKAGES_FOLDER), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .flatMap(({ name: folder }) => {
      try {
        const file = path.join(root, PACKAGES_FOLDER, folder, 'package.json');
        return [{ folder, manifest: JSON.parse(readFileSync(file, 'utf8')) }];
      } catch (error) {
        // The skills package is a folder of Markdown without a manifest.
        if (error.code === 'ENOENT') return [];
        throw error;
      }
    });
  const folders = new Map(manifests.map(({ folder, manifest }) => [manifest.name, folder]));
  return new Map(
    manifests.map(({ folder, manifest }) => [
      folder,
      Object.keys({ ...manifest.dependencies, ...manifest.devDependencies }).flatMap(
        name => folders.get(name) ?? [],
      ),
    ]),
  );
}

function listWithDependencies(workspace, folders) {
  const reached = new Set();
  const visit = folder => {
    if (reached.has(folder)) return;
    reached.add(folder);
    for (const dependency of workspace.get(folder) ?? []) visit(dependency);
  };
  folders.forEach(visit);
  return reached;
}

export function listAffectedJobs(files, workspace) {
  return SLOW_JOBS.filter(({ folders, unread }) => {
    const tested = listWithDependencies(workspace, folders);
    return files.some(file => {
      const [top, folder] = file.split('/');
      if (top !== PACKAGES_FOLDER) return !UNREAD_ROOT_FILES.some(pattern => pattern.test(file));
      return tested.has(folder) && !unread.some(pattern => pattern.test(file));
    });
  }).map(({ name }) => name);
}

function listChangedFiles(base) {
  // Without renames a moved file counts at both its old and its new place.
  const args = ['diff', '--name-only', '--no-renames', '-z', base, 'HEAD'];
  return execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);
}

if (import.meta.main) {
  const [base] = process.argv.slice(2);
  const affected =
    base === undefined
      ? SLOW_JOBS.map(({ name }) => name)
      : listAffectedJobs(listChangedFiles(base), readWorkspace(import.meta.dirname));
  for (const { name } of SLOW_JOBS) console.log(`${name}=${affected.includes(name)}`);
}
