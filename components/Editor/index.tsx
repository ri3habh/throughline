'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect } from 'react'
import { SceneExtension, ActExtension, StanzaExtension } from './extensions'
import { PopoverMenu } from '../PopoverMenu'
import { extractLastWords } from '@/lib/editor/extract'

interface Props {
  onContentChange: (text: string) => void
  onHighlight: (text: string, action: 'echoes' | 'expand' | 'theme') => void
}

export function Editor({ onContentChange, onHighlight }: Props) {
  const editor = useEditor({
    extensions: [StarterKit, SceneExtension, ActExtension, StanzaExtension],
    editorProps: {
      attributes: {
        style: 'outline:none;min-height:100%;padding:48px 60px;max-width:640px;margin:0 auto;',
      },
    },
    onUpdate({ editor }) {
      const text = editor.getText()
      const last300 = extractLastWords(text, 300)
      onContentChange(last300)
      // Auto-save to localStorage
      localStorage.setItem('throughline-content', JSON.stringify(editor.getJSON()))
    },
  })

  // Restore from localStorage on mount
  useEffect(() => {
    if (!editor) return
    const saved = localStorage.getItem('throughline-content')
    if (saved) {
      try { editor.commands.setContent(JSON.parse(saved)) } catch {}
    }
  }, [editor])

  if (!editor) return null

  return (
    <div style={{ flex: 1, overflowY: 'auto', position: 'relative' }}>
      <PopoverMenu editor={editor} onAction={onHighlight} />
      <EditorContent editor={editor} style={{ height: '100%' }} />
    </div>
  )
}
