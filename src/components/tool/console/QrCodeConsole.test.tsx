import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { QrCodeConsole } from './QrCodeConsole'

vi.mock('@/lib/qr-code', () => ({
  generateQr: vi.fn().mockResolvedValue('data:image/png;base64,abc'),
  decodeQrImage: vi.fn().mockResolvedValue('สวัสดี'),
}))
afterEach(cleanup)
describe('QR code tool', () => {
  it('generates a preview and download from text', async () => {
    render(<QrCodeConsole />)
    fireEvent.change(screen.getByLabelText('Text or URL'), {
      target: { value: 'hello' },
    })
    expect(await screen.findByAltText('Generated QR code')).toBeTruthy()
    expect(screen.getByText('Download PNG').getAttribute('download')).toBe(
      'qr-code.png',
    )
  })
  it('shows decoded text from a selected image', async () => {
    render(<QrCodeConsole />)
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Decode' }), {
      button: 0,
      ctrlKey: false,
    })
    fireEvent.change(screen.getByLabelText('Select an image'), {
      target: { files: [new File(['image'], 'qr.png', { type: 'image/png' })] },
    })
    await waitFor(() =>
      expect(
        screen.getByLabelText<HTMLTextAreaElement>('Decoded text').value,
      ).toBe('สวัสดี'),
    )
  })
})
