# CLAUDE.md

This file provides guidance for AI assistants working in this repository.

## Repository Overview

Personal review blog for movies and books. Built with Astro 5, Tailwind CSS v4, and React (islands only). Content is authored as Markdown files with YAML frontmatter. No CMS, no database.

## Stack

| Layer | Choice |
|---|---|
| Framework | Astro 5 |
| Styling | Tailwind CSS v4 (via `@tailwindcss/vite`) |
| Interactive islands | React 19 |
| Content | Astro Content Collections (Markdown) |
| Metadata auto-fill | `scripts/new-review.ts` (TMDB + Google Books) |

## Directory Structure

```
src/
  content/
    movies/       ← one .md file per movie review
    books/        ← one .md file per book review
    config.ts     ← Zod schemas for both collections
  pages/
    index.astro          ← homepage
    movies/
      index.astro        ← browse + filter page (ReviewGrid React island)
      [slug].astro       ← movie detail page
    books/
      index.astro        ← browse + filter page
      [slug].astro       ← book detail page
  components/
    ReviewCard.astro     ← card used on the homepage
    ReviewGrid.tsx       ← React island: client-side search, filter, sort
    RatingDisplay.astro  ← star row (1–5 stars mapped from 1–10 rating)
    StatusBadge.astro    ← "Reviewed", "Watching", etc.
  layouts/
    Base.astro           ← HTML shell, nav, footer, ViewTransitions
    ReviewLayout.astro   ← detail page: cover + meta sidebar + review prose
  styles/
    global.css           ← Tailwind import + prose styles + scrollbar
scripts/
  new-review.ts          ← CLI to scaffold a new review with auto-filled metadata
  tsconfig.json          ← separate tsconfig for the script (NodeNext modules)
public/
  covers/                ← downloaded cover/poster images (git-ignored is fine)
```

## Key Scripts

```bash
npm run dev       # start dev server at http://localhost:4321
npm run build     # static build into dist/
npm run preview   # preview the build locally
npm run new       # interactive CLI to create a new review
```

## Adding a Review

The recommended workflow:

```bash
npm run new
# → prompts: movie or book?
# → prompts: search query
# → displays results, you pick one
# → downloads cover to public/covers/
# → creates src/content/{movies,books}/<slug>.md with all frontmatter
# → opens file in $EDITOR
# → you write the review body + adjust the rating
```

Then commit:
```bash
git add .
git commit -m "review: <Title>"
git push
```

## Frontmatter Reference

**Movie:**
```yaml
title: "..."
type: movie
tmdb_id: 12345         # optional, from TMDB
cover: "/covers/slug.jpg"
year: 2024
director: "..."
genres: ["Action", "Drama"]
runtime: 120           # minutes
rating: 8              # 1–10
tagline: "..."         # optional
date: 2026-03-29
status: reviewed       # reviewed | watching | want-to-watch
featured: false
```

**Book:**
```yaml
title: "..."
type: book
google_books_id: "..."  # optional
cover: "/covers/slug.jpg"
year: 1965
author: "..."
genres: ["Science Fiction"]
pages: 412
rating: 9              # 1–10
date: 2026-03-29
status: reviewed       # reviewed | reading | want-to-read
featured: false
```

## Environment Variables

```
TMDB_API_KEY=          # required for movie auto-fill (free at themoviedb.org)
GOOGLE_BOOKS_API_KEY=  # optional, increases Google Books quota
```

Copy `.env.example` to `.env` and fill in the values.

## Branch Conventions

- **Default branch**: `main`
- **Feature branches**: `claude/<description>-<id>` for AI-assisted work
- **Never push directly to `main`** without a pull request

## Development Workflow

1. Develop on the designated feature branch
2. Commit with clear messages summarizing *why* the change was made
3. Push with `git push -u origin <branch-name>`
4. Do not create a pull request unless explicitly asked

## Git Configuration

SSH-signed commits are configured. Do not bypass signing with `--no-gpg-sign`.

## Code Conventions

- Tailwind utility classes for all styling — no separate CSS files except `global.css`
- Astro components (`.astro`) for static/server-rendered UI
- React (`.tsx`) only for components that need client-side interactivity
- No comments unless logic is non-obvious
- Prefer editing existing files over creating new ones
