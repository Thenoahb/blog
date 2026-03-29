#!/usr/bin/env node
/**
 * new-review.ts
 * Auto-fills movie or book metadata from TMDB / Google Books, downloads
 * the cover image, and scaffolds a Markdown review file.
 *
 * Usage:  npm run new
 * Env:    TMDB_API_KEY — from https://www.themoviedb.org/settings/api
 *         GOOGLE_BOOKS_API_KEY — optional, increases quota
 */

import * as fs from 'node:fs'
import * as path from 'node:path'
import * as readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'

const ROOT = path.resolve(import.meta.dirname, '..')
const COVERS_DIR = path.join(ROOT, 'public', 'covers')

// ── helpers ──────────────────────────────────────────────────────────────────

function slug(str: string): string {
  return str
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function downloadImage(url: string, dest: string): Promise<void> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to download image: ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, buf)
}

function today(): string {
  return new Date().toISOString().split('T')[0]
}

function formatMinutes(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

// ── TMDB ─────────────────────────────────────────────────────────────────────

const TMDB_BASE = 'https://api.themoviedb.org/3'
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500'

async function tmdbSearch(query: string, apiKey: string) {
  const url = `${TMDB_BASE}/search/movie?query=${encodeURIComponent(query)}&api_key=${apiKey}&include_adult=false`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`TMDB search failed: ${res.status}`)
  const data = (await res.json()) as { results: TmdbMovie[] }
  return data.results.slice(0, 6)
}

async function tmdbDetails(id: number, apiKey: string): Promise<TmdbDetails> {
  const url = `${TMDB_BASE}/movie/${id}?api_key=${apiKey}&append_to_response=credits`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`TMDB details failed: ${res.status}`)
  return res.json()
}

interface TmdbMovie {
  id: number
  title: string
  release_date: string
  poster_path: string | null
  overview: string
}

interface TmdbDetails extends TmdbMovie {
  genres: { id: number; name: string }[]
  runtime: number
  tagline: string
  credits: {
    crew: { id: number; job: string; name: string }[]
  }
}

// ── Google Books ──────────────────────────────────────────────────────────────

const GBOOKS_BASE = 'https://www.googleapis.com/books/v1'

async function booksSearch(query: string, apiKey?: string) {
  const key = apiKey ? `&key=${apiKey}` : ''
  const url = `${GBOOKS_BASE}/volumes?q=${encodeURIComponent(query)}&maxResults=6${key}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Google Books search failed: ${res.status}`)
  const data = (await res.json()) as { items?: GBookVolume[] }
  return data.items ?? []
}

async function booksDetails(id: string, apiKey?: string): Promise<GBookVolume> {
  const key = apiKey ? `?key=${apiKey}` : ''
  const url = `${GBOOKS_BASE}/volumes/${id}${key}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Google Books details failed: ${res.status}`)
  return res.json()
}

interface GBookVolume {
  id: string
  volumeInfo: {
    title: string
    authors?: string[]
    publishedDate?: string
    description?: string
    pageCount?: number
    categories?: string[]
    imageLinks?: { thumbnail?: string; smallThumbnail?: string }
  }
}

// ── prompts ───────────────────────────────────────────────────────────────────

async function pickNumber(rl: readline.Interface, max: number): Promise<number> {
  while (true) {
    const ans = await rl.question(`Pick [1-${max}]: `)
    const n = parseInt(ans, 10)
    if (n >= 1 && n <= max) return n - 1
    console.log(`  Please enter a number between 1 and ${max}`)
  }
}

async function askRating(rl: readline.Interface): Promise<number> {
  while (true) {
    const ans = await rl.question('Your rating [1-10]: ')
    const n = parseInt(ans, 10)
    if (n >= 1 && n <= 10) return n
    console.log('  Please enter a number between 1 and 10')
  }
}

// ── movie flow ────────────────────────────────────────────────────────────────

async function newMovie(rl: readline.Interface) {
  const apiKey = process.env.TMDB_API_KEY
  if (!apiKey) {
    console.error('\n  ✗ TMDB_API_KEY is not set. Get a free key at https://www.themoviedb.org/settings/api\n')
    process.exit(1)
  }

  const query = await rl.question('Movie title: ')
  console.log('\n  Searching TMDB…')
  const results = await tmdbSearch(query, apiKey)

  if (!results.length) {
    console.error('  No results found.')
    process.exit(1)
  }

  console.log()
  results.forEach((r, i) => {
    const year = r.release_date ? r.release_date.slice(0, 4) : '?'
    console.log(`  ${i + 1}. ${r.title} (${year})`)
  })

  const idx = await pickNumber(rl, results.length)
  const picked = results[idx]

  console.log('\n  Fetching details…')
  const details = await tmdbDetails(picked.id, apiKey)
  const rating = await askRating(rl)

  const year = details.release_date ? parseInt(details.release_date.slice(0, 4)) : 0
  const director = details.credits.crew.find((c) => c.job === 'Director')?.name ?? 'Unknown'
  const genres = details.genres.map((g) => g.name)
  const fileSlug = slug(details.title)
  const coverFile = `${fileSlug}.jpg`
  const coverPath = `/covers/${coverFile}`
  const coverDest = path.join(COVERS_DIR, coverFile)

  if (details.poster_path) {
    process.stdout.write('  Downloading poster… ')
    await downloadImage(`${TMDB_IMG}${details.poster_path}`, coverDest)
    console.log('done')
  }

  const frontmatter = [
    '---',
    `title: "${details.title.replace(/"/g, '\\"')}"`,
    `type: movie`,
    `tmdb_id: ${details.id}`,
    `cover: "${coverPath}"`,
    `year: ${year}`,
    `director: "${director}"`,
    `genres: [${genres.map((g) => `"${g}"`).join(', ')}]`,
    `runtime: ${details.runtime}`,
    `rating: ${rating}`,
    details.tagline ? `tagline: "${details.tagline.replace(/"/g, '\\"')}"` : null,
    `date: ${today()}`,
    `status: reviewed`,
    `featured: false`,
    '---',
    '',
    `<!-- Write your review here -->`,
    '',
  ]
    .filter((l) => l !== null)
    .join('\n')

  const outPath = path.join(ROOT, 'src', 'content', 'movies', `${fileSlug}.md`)
  fs.writeFileSync(outPath, frontmatter)

  console.log(`\n  ✓ Created ${path.relative(ROOT, outPath)}`)
  console.log(`  ✓ Cover saved to public/covers/${coverFile}\n`)

  const editor = process.env.EDITOR ?? process.env.VISUAL
  if (editor) {
    const { spawn } = await import('node:child_process')
    spawn(editor, [outPath], { stdio: 'inherit', detached: true }).unref()
  }
}

// ── book flow ─────────────────────────────────────────────────────────────────

async function newBook(rl: readline.Interface) {
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY

  const query = await rl.question('Book title (or author): ')
  console.log('\n  Searching Google Books…')
  const results = await booksSearch(query, apiKey)

  if (!results.length) {
    console.error('  No results found.')
    process.exit(1)
  }

  console.log()
  results.forEach((r, i) => {
    const info = r.volumeInfo
    const year = info.publishedDate ? info.publishedDate.slice(0, 4) : '?'
    const author = info.authors?.[0] ?? 'Unknown'
    console.log(`  ${i + 1}. ${info.title} — ${author} (${year})`)
  })

  const idx = await pickNumber(rl, results.length)
  const picked = results[idx]

  console.log('\n  Fetching details…')
  const details = await booksDetails(picked.id, apiKey)
  const info = details.volumeInfo
  const rating = await askRating(rl)

  const title = info.title
  const author = info.authors?.[0] ?? 'Unknown'
  const year = info.publishedDate ? parseInt(info.publishedDate.slice(0, 4)) : 0
  const pages = info.pageCount ?? 0
  const genres = info.categories ?? []
  const fileSlug = slug(title)
  const coverFile = `${fileSlug}.jpg`
  const coverPath = `/covers/${coverFile}`
  const coverDest = path.join(COVERS_DIR, coverFile)

  const imgUrl = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail
  if (imgUrl) {
    process.stdout.write('  Downloading cover… ')
    // Google Books thumbnails sometimes return http; force https
    await downloadImage(imgUrl.replace(/^http:/, 'https:'), coverDest)
    console.log('done')
  }

  const frontmatter = [
    '---',
    `title: "${title.replace(/"/g, '\\"')}"`,
    `type: book`,
    `google_books_id: "${details.id}"`,
    `cover: "${coverPath}"`,
    `year: ${year}`,
    `author: "${author}"`,
    `genres: [${genres.map((g) => `"${g}"`).join(', ')}]`,
    `pages: ${pages}`,
    `rating: ${rating}`,
    `date: ${today()}`,
    `status: reviewed`,
    `featured: false`,
    '---',
    '',
    `<!-- Write your review here -->`,
    '',
  ].join('\n')

  const outPath = path.join(ROOT, 'src', 'content', 'books', `${fileSlug}.md`)
  fs.writeFileSync(outPath, frontmatter)

  console.log(`\n  ✓ Created ${path.relative(ROOT, outPath)}`)
  if (imgUrl) console.log(`  ✓ Cover saved to public/covers/${coverFile}`)
  console.log()

  const editor = process.env.EDITOR ?? process.env.VISUAL
  if (editor) {
    const { spawn } = await import('node:child_process')
    spawn(editor, [outPath], { stdio: 'inherit', detached: true }).unref()
  }
}

// ── main ──────────────────────────────────────────────────────────────────────

async function main() {
  const rl = readline.createInterface({ input, output })

  console.log('\n  ✦ New Review\n')

  const typeAns = await rl.question('  Type — (m)ovie or (b)ook? ')
  const type = typeAns.trim().toLowerCase()

  if (type === 'm' || type === 'movie') {
    await newMovie(rl)
  } else if (type === 'b' || type === 'book') {
    await newBook(rl)
  } else {
    console.error('  Please enter m or b')
    process.exit(1)
  }

  rl.close()
}

main().catch((err) => {
  console.error('\n  ✗', err.message)
  process.exit(1)
})
