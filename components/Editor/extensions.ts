import { Node, mergeAttributes } from '@tiptap/core'

function makeBlockMark(name: string, label: string) {
  return Node.create({
    name,
    group: 'block',
    content: 'inline*',
    parseHTML() {
      return [{ tag: `div[data-type="${name}"]` }]
    },
    renderHTML({ HTMLAttributes }) {
      return ['div', mergeAttributes(HTMLAttributes, { 'data-type': name, style: 'position:relative' }),
        ['span', {
          style: 'position:absolute;left:-56px;top:0;font-size:9px;letter-spacing:2px;text-transform:uppercase;color:var(--text-muted);',
          contenteditable: 'false',
        }, label],
        ['p', 0],
      ]
    },
  })
}

export const SceneExtension = makeBlockMark('scene', 'Scene')
export const ActExtension   = makeBlockMark('act',   'Act')
export const StanzaExtension = makeBlockMark('stanza', 'Stanza')
