import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/projects" }),
  schema: z.object({
    slug: z.string(),
    title: z.object({ en: z.string(), es: z.string() }),
    summary: z.object({ en: z.string(), es: z.string() }),
    tags: z.array(z.string()),
    cover: z.string(),                    // path under /public/projects/<slug>/...
    link: z.string().url(),               // primary URL (live site or repo)
    repo: z.string().url().optional(),
    year: z.string(),
    role: z.object({ en: z.string(), es: z.string() }),
    weight: z.number(),                   // ordering on Building now
  }),
});

const work = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/work" }),
  schema: z.object({
    slug: z.string(),
    client: z.string(),
    title: z.object({ en: z.string(), es: z.string() }),
    role: z.object({ en: z.string(), es: z.string() }),
    year_range: z.string(),
    tags: z.array(z.string()),
    cover: z.string(),
    behance_url: z.string().url().optional(),
    summary: z.object({ en: z.string(), es: z.string() }),
    weight: z.number(),
    blocks: z.array(
      z.object({
        image: z.string(),
        caption: z.object({ en: z.string(), es: z.string() }).optional(),
        narrative: z.object({ en: z.string(), es: z.string() }),
      })
    ),
    what_i_did: z.object({
      en: z.array(z.string()),
      es: z.array(z.string()),
    }),
    outcome: z.object({ en: z.string(), es: z.string() }),
  }),
});

export const collections = { projects, work };
