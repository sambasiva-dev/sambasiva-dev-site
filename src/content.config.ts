import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    // Accepts a single category ("AI") or several (["AI", "Architecture"]).
    // Always normalised to an array so the rest of the site can treat them the same.
    category: z
      .union([z.string(), z.array(z.string()).min(1)])
      .default('Engineering')
      .transform(value => (Array.isArray(value) ? value : [value])),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    readingTime: z.string().optional()
  })
});

export const collections = { blog };