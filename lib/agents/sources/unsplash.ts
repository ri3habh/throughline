import { ImageResult } from '../../types'

interface UnsplashPhoto {
  id: string
  urls: { regular: string; thumb: string }
  alt_description: string | null
  user: { name: string }
}

export async function fetchImages(query: string, count = 3): Promise<ImageResult[]> {
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${count}&orientation=landscape`
  const res = await fetch(url, {
    headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` },
  })
  if (!res.ok) return []
  const data = await res.json()
  return (data.results as UnsplashPhoto[]).map((p) => ({
    id: p.id,
    url: p.urls.regular,
    thumb: p.urls.thumb,
    description: p.alt_description ?? query,
    artist: p.user.name,
  }))
}
