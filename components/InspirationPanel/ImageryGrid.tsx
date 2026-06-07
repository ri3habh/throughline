'use client'

import { useState } from 'react'
import { ImageResult } from '@/lib/types'

interface Props { images: ImageResult[] }

export function ImageryGrid({ images }: Props) {
  const [lightbox, setLightbox] = useState<ImageResult | null>(null)

  if (images.length === 0) return null

  return (
    <>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '12px 14px' }}>
        <div style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
          Evocative Imagery
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>
          {images.map(img => (
            <div
              key={img.id}
              onClick={() => setLightbox(img)}
              style={{
                aspectRatio: '4/3', borderRadius: 4, overflow: 'hidden',
                background: 'var(--border)', cursor: 'pointer', position: 'relative',
              }}
            >
              <img src={img.thumb} alt={img.description} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              {img.artist && (
                <span style={{ position: 'absolute', bottom: 3, left: 5, fontSize: 8, color: 'rgba(255,255,255,0.75)' }}>
                  {img.artist}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000, cursor: 'zoom-out',
          }}
        >
          <img src={lightbox.url} alt={lightbox.description} style={{ maxWidth: '90vw', maxHeight: '90vh', borderRadius: 6 }} />
        </div>
      )}
    </>
  )
}
