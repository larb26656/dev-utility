import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { TextDiffConsole } from './TextDiffConsole'
import { textDiffTool } from '@/lib/extensions/tools/converter/text-diff'

afterEach(cleanup)

describe('TextDiffConsole', () => {
  it('compares, copies, swaps, and clears text', () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    render(<TextDiffConsole tool={textDiffTool} />)
    const original = screen.getByLabelText<HTMLTextAreaElement>('Original')
    const modified = screen.getByLabelText<HTMLTextAreaElement>('Modified')
    fireEvent.change(original, { target: { value: 'old' } })
    fireEvent.change(modified, { target: { value: 'new' } })
    fireEvent.click(screen.getByText('Compare'))
    expect(screen.getByLabelText('Deletion').textContent).toBe('-')
    expect(screen.getByLabelText('Addition').textContent).toBe('+')
    fireEvent.click(screen.getByText('Copy diff'))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('-old'))
    fireEvent.click(screen.getByText('Swap'))
    expect(original.value).toBe('new')
    expect(modified.value).toBe('old')
    expect(screen.queryByText('Copy diff')).toBeNull()
    fireEvent.click(screen.getByText('Clear'))
    expect(original.value).toBe('')
    expect(modified.value).toBe('')
  })
})
