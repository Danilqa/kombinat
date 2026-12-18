import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { DOCS_SIDEBAR } from '../docs-sidebar';

export const GET: APIRoute = async ({ site }) => {
  const entries = await getCollection('docs');
  const toLine = (slug: string) => {
    const entry = entries.find(candidate => candidate.id === slug);
    if (entry === undefined) {
      throw new Error(`The docs sidebar names ${slug}, which has no page.`);
    }
    const url = new URL(`/${slug}.md`, site);
    return `- [${entry.data.title}](${url}): ${entry.data.description ?? ''}`;
  };
  const sections = DOCS_SIDEBAR.map(group => {
    const lines = group.items.map(item => toLine(item.slug));
    return `## ${group.label}\n\n${lines.join('\n')}`;
  });
  const text = [
    '# Kombinat',
    '> Kombinat runs AI agents on a schedule or webhook, from markdown files in your repo, on your own machine and with the plan you already pay for.',
    'Each page below is plain Markdown. Add `.md` to the address of any page at https://kombinat.tech/docs to get it.',
    ...sections,
  ].join('\n\n');
  return new Response(`${text}\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
