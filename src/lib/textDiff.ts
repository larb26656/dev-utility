import { createPatch, structuredPatch } from 'diff'

export interface DiffLine {
  kind: 'context' | 'addition' | 'deletion' | 'notice'
  text: string
  originalLine?: number
  modifiedLine?: number
}

export function compareText(original: string, modified: string) {
  const patch = structuredPatch(
    'Original',
    'Modified',
    original,
    modified,
    '',
    '',
    { context: Infinity },
  )
  const lines: Array<DiffLine> = []
  for (const hunk of patch.hunks) {
    let oldLine = hunk.oldStart
    let newLine = hunk.newStart
    for (const line of hunk.lines) {
      const marker = line[0]
      if (marker === '+') {
        lines.push({
          kind: 'addition',
          text: line.slice(1),
          modifiedLine: newLine++,
        })
      } else if (marker === '-') {
        lines.push({
          kind: 'deletion',
          text: line.slice(1),
          originalLine: oldLine++,
        })
      } else if (marker === ' ') {
        lines.push({
          kind: 'context',
          text: line.slice(1),
          originalLine: oldLine++,
          modifiedLine: newLine++,
        })
      } else {
        lines.push({ kind: 'notice', text: line })
      }
    }
  }
  return {
    lines,
    patch: createPatch('Text', original, modified, 'Original', 'Modified', {
      context: Infinity,
    }),
  }
}
