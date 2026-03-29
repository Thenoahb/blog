import { useState, useMemo } from 'react'

interface ReviewItem {
  slug: string
  type: 'movie' | 'book'
  title: string
  cover: string
  year: number
  rating: number
  genres: string[]
  status: string
  director?: string
  author?: string
}

interface Props {
  reviews: ReviewItem[]
  allGenres: string[]
}

function StarRow({ rating }: { rating: number }) {
  const filled = Math.round(rating / 2)
  return (
    <div className="flex gap-0.5 text-xs" aria-label={`${rating}/10`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={i < filled ? 'text-amber-400' : 'text-zinc-700'}>★</span>
      ))}
    </div>
  )
}

function Card({ review }: { review: ReviewItem }) {
  const href = `/${review.type === 'movie' ? 'movies' : 'books'}/${review.slug}`
  const credit = review.director ?? review.author ?? ''
  const statusConfig: Record<string, { label: string; classes: string }> = {
    reviewed: { label: 'Reviewed', classes: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
    watching: { label: 'Watching', classes: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
    'want-to-watch': { label: 'Want to Watch', classes: 'bg-zinc-700/50 text-zinc-400 border-zinc-600/30' },
    reading: { label: 'Reading', classes: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
    'want-to-read': { label: 'Want to Read', classes: 'bg-zinc-700/50 text-zinc-400 border-zinc-600/30' },
  }
  const badge = statusConfig[review.status] ?? { label: review.status, classes: 'bg-zinc-700/50 text-zinc-400 border-zinc-600/30' }

  return (
    <a
      href={href}
      className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60 transition-all duration-300 hover:-translate-y-1 hover:border-zinc-700 hover:shadow-2xl hover:shadow-violet-950/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-zinc-800">
        <img
          src={review.cover}
          alt={review.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 backdrop-blur-sm">
          <span className="text-xs font-bold text-amber-400">{review.rating}</span>
          <span className="text-xs text-amber-500/70">/10</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-100 transition-colors group-hover:text-violet-300">
          {review.title}
        </h2>
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span>{review.year}</span>
          {credit && <><span>·</span><span className="truncate">{credit}</span></>}
        </div>
        <StarRow rating={review.rating} />
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.classes}`}>
            {badge.label}
          </span>
          {review.genres.slice(0, 2).map((g) => (
            <span key={g} className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400">{g}</span>
          ))}
        </div>
      </div>
    </a>
  )
}

export default function ReviewGrid({ reviews, allGenres }: Props) {
  const [search, setSearch] = useState('')
  const [activeGenres, setActiveGenres] = useState<string[]>([])
  const [sort, setSort] = useState<'date' | 'rating' | 'year'>('date')

  const filtered = useMemo(() => {
    let result = reviews.filter((r) => {
      const matchesSearch =
        search.trim() === '' ||
        r.title.toLowerCase().includes(search.toLowerCase()) ||
        (r.director ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (r.author ?? '').toLowerCase().includes(search.toLowerCase())
      const matchesGenres =
        activeGenres.length === 0 || activeGenres.every((g) => r.genres.includes(g))
      return matchesSearch && matchesGenres
    })
    if (sort === 'rating') result = [...result].sort((a, b) => b.rating - a.rating)
    else if (sort === 'year') result = [...result].sort((a, b) => b.year - a.year)
    return result
  }, [reviews, search, activeGenres, sort])

  function toggleGenre(g: string) {
    setActiveGenres((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]))
  }

  return (
    <div>
      {/* Controls */}
      <div className="mb-8 flex flex-col gap-4">
        {/* Search + Sort */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search titles, directors, authors…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 py-2.5 pl-9 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500/50"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500 whitespace-nowrap">Sort by</span>
            {(['date', 'rating', 'year'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSort(s)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  sort === s
                    ? 'bg-violet-500/20 text-violet-300'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Genre pills */}
        {allGenres.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {allGenres.map((g) => (
              <button
                key={g}
                onClick={() => toggleGenre(g)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-all duration-150 ${
                  activeGenres.includes(g)
                    ? 'border-violet-500/60 bg-violet-500/20 text-violet-300'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                }`}
              >
                {g}
              </button>
            ))}
            {activeGenres.length > 0 && (
              <button
                onClick={() => setActiveGenres([])}
                className="rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Count */}
      <p className="mb-5 text-xs text-zinc-500">
        {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
      </p>

      {/* Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filtered.map((r) => (
            <Card key={r.slug} review={r} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 py-24 text-zinc-500">
          <span className="text-4xl">🎬</span>
          <p className="text-sm">No results found. Try a different search or filter.</p>
        </div>
      )}
    </div>
  )
}
