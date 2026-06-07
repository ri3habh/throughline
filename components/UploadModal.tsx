'use client'

import { useRef, useState } from 'react'

interface Props { onClose: () => void }

export function UploadModal({ onClose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle')
  const [filename, setFilename] = useState('')

  async function upload(file: File) {
    setFilename(file.name)
    setStatus('uploading')
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: form })
      if (!res.ok) throw new Error()
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) upload(file)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500 }} onClick={onClose}>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 32, width: 380, cursor: 'default' }} onClick={e => e.stopPropagation()}>
        <h2 style={{ fontSize: 16, fontWeight: 'normal', marginBottom: 8 }}>Add to your Archive</h2>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>
          PDF, TXT, MD, or DOCX. Your writing will be embedded and searched alongside curated works.
        </p>
        <div
          onDrop={handleDrop}
          onDragOver={e => e.preventDefault()}
          onClick={() => inputRef.current?.click()}
          style={{
            border: '1.5px dashed var(--border)', borderRadius: 8, padding: '32px 20px',
            textAlign: 'center', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 13,
          }}
        >
          {status === 'idle' && 'Drop a file here or click to browse'}
          {status === 'uploading' && `Uploading ${filename}...`}
          {status === 'done' && `✓ ${filename} added to your archive`}
          {status === 'error' && 'Upload failed — please try again'}
        </div>
        <input ref={inputRef} type="file" accept=".pdf,.txt,.md,.docx" style={{ display: 'none' }} onChange={e => { if (e.target.files?.[0]) upload(e.target.files[0]) }} />
        <button onClick={onClose} style={{ marginTop: 16, width: '100%', padding: '8px', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-muted)', fontSize: 12 }}>
          Close
        </button>
      </div>
    </div>
  )
}
