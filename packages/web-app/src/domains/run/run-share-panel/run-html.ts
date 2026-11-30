import { micromark } from 'micromark';
import { gfm, gfmHtml } from 'micromark-extension-gfm';

import type { RunRecord } from 'domains/run/types';

const STYLE = `
:root { color-scheme: dark; --page: #0b0b0c; --raised: #18181b; --line: rgba(255, 255, 255, 0.1); --fg: #ececee; --fg-prose: #cfcfd3; --fg-muted: #8b8b92; }
@media (prefers-color-scheme: light) {
  :root { color-scheme: light; --page: #ffffff; --raised: #f4f4f5; --line: rgba(0, 0, 0, 0.1); --fg: #18181b; --fg-prose: #3f3f46; --fg-muted: #71717a; }
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--page); color: var(--fg-prose); font: 15px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; }
main { max-width: 52rem; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; overflow-wrap: anywhere; }
h1, h2, h3, h4, strong { color: var(--fg); }
h1 { font: 600 1.4rem/1.3 ui-monospace, SFMono-Regular, Menlo, monospace; margin: 0 0 1rem; }
h2 { font-size: 1.1rem; margin: 2.25rem 0 0.75rem; padding-bottom: 0.4rem; border-bottom: 1px solid var(--line); }
em { color: var(--fg-muted); }
a { color: inherit; }
code, pre { font: 13px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; }
:not(pre) > code { background: var(--raised); border-radius: 4px; padding: 0.1em 0.35em; }
pre { background: var(--raised); border: 1px solid var(--line); border-radius: 8px; padding: 0.75rem; overflow: auto; white-space: pre-wrap; }
blockquote { margin: 0; padding-left: 1rem; border-left: 2px solid var(--line); }
table { border-collapse: collapse; display: block; overflow-x: auto; }
th, td { border: 1px solid var(--line); padding: 0.3rem 0.6rem; text-align: left; }
`;

// A long run is megabytes of Markdown, which would hold the page for a moment at once.
const BATCH_MS = 30;

const MARKDOWN_OPTIONS = { extensions: [gfm()], htmlExtensions: [gfmHtml()] };

const yieldToPage = () => new Promise(resolve => setTimeout(resolve));

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export async function buildRunHtml(
  run: Pick<RunRecord, 'routine' | 'id'>,
  sections: string[],
): Promise<string> {
  const parts: string[] = [];
  let batchStart = performance.now();
  for (const section of sections) {
    if (performance.now() - batchStart > BATCH_MS) {
      await yieldToPage();
      batchStart = performance.now();
    }
    // micromark escapes the HTML that agent text holds. Opening the page runs nothing from the run.
    parts.push(micromark(section, MARKDOWN_OPTIONS));
  }
  const body = parts.join('\n');
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(`${run.routine} · ${run.id}`)}</title>`,
    `<style>${STYLE}</style>`,
    '</head>',
    '<body>',
    `<main>${body}</main>`,
    '</body>',
    '</html>',
    '',
  ].join('\n');
}
