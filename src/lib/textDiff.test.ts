import { describe, expect, it } from 'vitest'
import { applyPatch } from 'diff'
import { compareText } from './textDiff'

describe('compareText', () => {
  it('reports line numbers and preserves Unicode and whitespace', () => {
    const result = compareText('same\n猫  \nend\n', 'same\n🐈  \nend\n')
    expect(result.lines).toEqual([
      { kind: 'context', text: 'same', originalLine: 1, modifiedLine: 1 },
      { kind: 'deletion', text: '猫  ', originalLine: 2 },
      { kind: 'addition', text: '🐈  ', modifiedLine: 2 },
      { kind: 'context', text: 'end', originalLine: 3, modifiedLine: 3 },
    ])
    expect(applyPatch('same\n猫  \nend\n', result.patch)).toBe(
      'same\n🐈  \nend\n',
    )
  })

  it('handles empty inputs and missing final newlines', () => {
    expect(compareText('', '').lines).toEqual([])
    const result = compareText('', 'hello')
    expect(
      result.lines.some(
        (line) => line.kind === 'addition' && line.text === 'hello',
      ),
    ).toBe(true)
    expect(result.lines.some((line) => line.kind === 'notice')).toBe(true)
    expect(applyPatch('', result.patch)).toBe('hello')
  })

  it('preserves differences in line endings', () => {
    const original = 'one\r\ntwo\r\n'
    const modified = 'one\ntwo\n'
    const result = compareText(original, modified)
    expect(result.lines.some((line) => line.kind === 'deletion')).toBe(true)
    expect(result.lines.some((line) => line.kind === 'addition')).toBe(true)
    expect(applyPatch(original, result.patch)).toBe(modified)
  })
})
