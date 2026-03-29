import { defineCollection, z } from 'astro:content'

const movies = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    type: z.literal('movie'),
    tmdb_id: z.number().optional(),
    cover: z.string(),
    year: z.number(),
    director: z.string(),
    genres: z.array(z.string()),
    runtime: z.number(),
    rating: z.number().min(1).max(10),
    tagline: z.string().optional(),
    date: z.coerce.date(),
    status: z.enum(['reviewed', 'watching', 'want-to-watch']).default('reviewed'),
    featured: z.boolean().default(false),
  }),
})

const books = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    type: z.literal('book'),
    google_books_id: z.string().optional(),
    cover: z.string(),
    year: z.number(),
    author: z.string(),
    genres: z.array(z.string()),
    pages: z.number(),
    rating: z.number().min(1).max(10),
    date: z.coerce.date(),
    status: z.enum(['reviewed', 'reading', 'want-to-read']).default('reviewed'),
    featured: z.boolean().default(false),
  }),
})

export const collections = { movies, books }
