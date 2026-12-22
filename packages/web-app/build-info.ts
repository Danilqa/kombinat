import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { formatDate } from 'utils/date-time';
import { parseJson } from 'utils/json';

const cliRoot = path.join(import.meta.dirname, '..', 'cli');

function readVersion(): string {
  const manifest = parseJson(readFileSync(path.join(cliRoot, 'package.json'), 'utf8'));
  if (typeof manifest !== 'object' || manifest === null || !('version' in manifest)) {
    throw new Error('packages/cli/package.json has no version');
  }
  return String(manifest.version);
}

// A copy of the sources without git still builds, with the version alone.
function readCommit(): string | null {
  try {
    return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], {
      cwd: cliRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

export function defineBuildInfo(): Record<string, string> {
  const commit = readCommit();
  const version = commit === null ? readVersion() : `${readVersion()}+sha-${commit}`;
  return {
    __BUILD_VERSION__: JSON.stringify(version),
    __BUILD_DATE__: JSON.stringify(formatDate(new Date().toISOString())),
  };
}
