import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { QrCodeConsole } from './QrCodeConsole'
import { decodeQrImage, generateQr } from '@/lib/qr-code'
import { qrFrames } from '@/lib/qr-frames'

vi.mock('@/lib/qr-code', () => ({
  captureQr: vi.fn().mockResolvedValue('data:image/png;base64,export'),
  generateQr: vi.fn().mockResolvedValue('data:image/png;base64,abc'),
  decodeQrImage: vi.fn().mockResolvedValue('สวัสดี'),
}))
vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})
describe('QR code tool', () => {
  it('generates a preview and download from text', async () => {
    render(<QrCodeConsole />)
    fireEvent.change(screen.getByLabelText('Text or URL'), {
      target: { value: 'hello' },
    })
    expect(await screen.findByAltText('Generated QR code')).toBeTruthy()
    fireEvent.load(screen.getByAltText('Generated QR code'))
    await waitFor(() =>
      expect(screen.getByText('Download PNG').getAttribute('href')).toBe(
        'data:image/png;base64,export',
      ),
    )
    expect(screen.getByText('Download PNG').getAttribute('download')).toBe(
      'qr-code.png',
    )
  })
  it('offers every registered frame', () => {
    render(<QrCodeConsole />)
    for (const frame of qrFrames) {
      fireEvent.click(screen.getByRole('radio', { name: frame.name }))
      expect(
        screen.getByRole<HTMLInputElement>('radio', { name: frame.name })
          .checked,
      ).toBe(true)
    }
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
  it('updates the preview options', async () => {
    render(<QrCodeConsole />)
    fireEvent.change(screen.getByLabelText('Text or URL'), {
      target: { value: 'hello' },
    })
    fireEvent.click(screen.getByLabelText('Bottom label'))
    fireEvent.change(screen.getByLabelText('QR color'), {
      target: { value: '#123456' },
    })
    await waitFor(() =>
      expect(generateQr).toHaveBeenLastCalledWith(
        'hello',
        expect.objectContaining({ foreground: '#123456' }),
      ),
    )
  })
  it('accepts dropped and pasted images and rejects invalid files', async () => {
    render(<QrCodeConsole />)
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Decode' }), {
      button: 0,
      ctrlKey: false,
    })
    const zone = screen.getByText('Drop a QR image here').parentElement!
    const image = new File(['image'], 'qr.png', { type: 'image/png' })
    fireEvent.drop(zone, { dataTransfer: { files: { item: () => image } } })
    await waitFor(() => expect(decodeQrImage).toHaveBeenCalledWith(image))
    fireEvent.paste(zone, {
      clipboardData: { items: [{ type: 'image/png', getAsFile: () => image }] },
    })
    await waitFor(() => expect(decodeQrImage).toHaveBeenCalledTimes(2))
    fireEvent.drop(zone, {
      dataTransfer: {
        files: {
          item: () => new File(['bad'], 'bad.txt', { type: 'text/plain' }),
        },
      },
    })
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Select an image file under 10 MB.',
    )
  })
})
