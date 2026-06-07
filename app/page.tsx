'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { TopBar } from '@/components/TopBar'
import { StatusBar } from '@/components/StatusBar'
import { Editor } from '@/components/Editor'
import { InspirationPanel } from '@/components/InspirationPanel'
import { UploadModal } from '@/components/UploadModal'
import { useSearch } from '@/lib/useSearch'

const DEBOUNCE_MS = 2000
const IDLE_REFRESH_MS = 30000

export default function Home() {
  const [title, setTitle] = useState('Untitled')
  const [showUpload, setShowUpload] = useState(false)
  const { state, search, toggleLock } = useSearch()

  const [wordCount, setWordCount] = useState(0)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const idleRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastContentRef = useRef('')

  function triggerSearch(content: string) {
    if (!content.trim()) return
    search('/api/search', { content })
  }

  const handleContentChange = useCallback((text: string) => {
    lastContentRef.current = text
    setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0)
    // Debounced trigger
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => triggerSearch(text), DEBOUNCE_MS)
    // Reset idle fallback
    if (idleRef.current) clearTimeout(idleRef.current)
    idleRef.current = setTimeout(() => triggerSearch(lastContentRef.current), IDLE_REFRESH_MS)
  }, [search])

  const handleHighlight = useCallback((selection: string, actionType: 'echoes' | 'expand' | 'theme') => {
    search('/api/search/highlight', { content: lastContentRef.current, selection, actionType })
  }, [search])

  const handleRefresh = useCallback(() => {
    triggerSearch(lastContentRef.current)
  }, [search])

  const handleNodeClick = useCallback((label: string) => {
    search('/api/search/highlight', { content: lastContentRef.current, selection: label, actionType: 'theme' })
  }, [search])

  // Cleanup timers
  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (idleRef.current) clearTimeout(idleRef.current)
  }, [])

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <TopBar title={title} onTitleChange={setTitle} onUploadClick={() => setShowUpload(true)} wordCount={wordCount} />
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <Editor onContentChange={handleContentChange} onHighlight={handleHighlight} />
        </main>
        <InspirationPanel state={state} onRefresh={handleRefresh} onNodeClick={handleNodeClick} onLockToggle={toggleLock} />
      </div>
      <StatusBar
        syncing={state.syncing}
        searchTerms={state.status.searchTerms}
        sourcesActive={state.status.sourcesActive}
        sourcesTotal={state.status.sourcesTotal}
      />
      {showUpload && <UploadModal onClose={() => setShowUpload(false)} />}
    </div>
  )
}
