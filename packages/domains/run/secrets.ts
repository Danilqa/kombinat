import { formatCount } from 'utils/number-format';

interface SecretPattern {
  label: string;
  pattern: RegExp;
}

// Prefixes that providers put on their keys. Ordinary text and hashes have none of them.
const SECRET_PATTERNS: SecretPattern[] = [
  {
    label: 'private key',
    pattern:
      /-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----/g,
  },
  { label: 'Anthropic API key', pattern: /\bsk-ant-[\w-]{20,}/g },
  { label: 'OpenAI API key', pattern: /\bsk-(?:proj-|svcacct-|admin-)?[\w-]{32,}/g },
  { label: 'GitHub token', pattern: /\b(?:gh[oprsu]_[A-Za-z0-9]{36,}|github_pat_\w{22,})/g },
  { label: 'GitLab token', pattern: /\bglpat-[\w-]{20,}/g },
  { label: 'Slack token', pattern: /\bxox[abeoprs]-[A-Za-z0-9-]{10,}/g },
  { label: 'AWS access key', pattern: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  { label: 'Google API key', pattern: /\bAIza[\w-]{35}/g },
  { label: 'Stripe key', pattern: /\b[rs]k_(?:live|test)_[A-Za-z0-9]{16,}/g },
  { label: 'npm token', pattern: /\bnpm_[A-Za-z0-9]{36}\b/g },
  {
    label: 'JSON web token',
    pattern: /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/g,
  },
];

// An environment variable named like a secret: API_KEY=…, GITHUB_TOKEN: "…". A $ value only names another variable.
const SECRET_VARIABLE =
  /\b([A-Z][A-Z0-9_]*(?:API_KEY|SECRET|TOKEN|PASSWORD|PASSWD)[A-Z0-9_]*)(["']?\s*[=:]\s*["']?)([^\s"'$][^\s"']{7,})/g;
const BEARER = /\b(Bearer\s+)([\w.~+/-]{20,}=*)/g;

export interface HiddenSecret {
  label: string;
  count: number;
}

// Code that reads a setting, such as MAX_TOKENS = getLimit(), has no digits in its value, and a secret almost always has.
function checkLooksLikeSecret(value: string): boolean {
  return /\d/.test(value) && /[A-Za-z]/.test(value) && !/[()]/.test(value);
}

// Counts each secret once, however often the run repeated it.
export class SecretFilter {
  private readonly found = new Map<string, Set<string>>();

  hide(text: string): string {
    let result = text;
    for (const { label, pattern } of SECRET_PATTERNS) {
      result = result.replace(pattern, secret => this.replace(label, secret));
    }
    return result
      .replace(SECRET_VARIABLE, (found: string, name: string, separator: string, value: string) =>
        checkLooksLikeSecret(value)
          ? `${name}${separator}${this.replace('variable value', value)}`
          : found,
      )
      .replace(
        BEARER,
        (_, prefix: string, token: string) => `${prefix}${this.replace('bearer token', token)}`,
      );
  }

  list(): HiddenSecret[] {
    return [...this.found]
      .map(([label, secrets]) => ({ label, count: secrets.size }))
      .sort((a, b) => b.count - a.count);
  }

  private replace(label: string, secret: string): string {
    const secrets = this.found.get(label) ?? new Set();
    this.found.set(label, secrets.add(secret));
    return `[hidden ${label}]`;
  }
}

export function getHiddenSecretsLabel(hiddenSecrets: HiddenSecret[]): string {
  if (hiddenSecrets.length === 0) return 'Checked for API keys and other secrets: none found';
  const total = hiddenSecrets.reduce((sum, { count }) => sum + count, 0);
  const kinds = hiddenSecrets.map(({ label }) => label).join(', ');
  return `Hid ${formatCount(total, 'secret')}: ${kinds}`;
}
