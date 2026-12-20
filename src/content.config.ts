import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const parseBlogDate = (value: unknown) => {
  if (value instanceof Date || typeof value !== 'string') return value;

  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(value);
  const preferredMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(value);
  const match = isoMatch ?? preferredMatch;
  if (!match) return value;

  const [, first, second, third] = match;
  const [year, month, day] = isoMatch
    ? [Number(first), Number(second), Number(third)]
    : [Number(third), Number(second), Number(first)];
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return new Date(Number.NaN);
  }
  return date;
};

const docs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    date: z.preprocess(parseBlogDate, z.date()),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { docs, blog };
