import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

interface MarkdownPageProps {
  entry: CollectionEntry<'docs'>;
}

export const getStaticPaths = (async () => {
  const entries = await getCollection('docs');
  return entries.map(entry => ({ params: { slug: entry.id }, props: { entry } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<MarkdownPageProps> = ({ props }) => {
  const { title, description } = props.entry.data;
  const lead = description === undefined ? '' : `> ${description}\n\n`;
  return new Response(`# ${title}\n\n${lead}${props.entry.body ?? ''}`, {
    headers: { 'content-type': 'text/markdown; charset=utf-8' },
  });
};
