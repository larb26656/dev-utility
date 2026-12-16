import { describe, expect, it, vi } from 'vitest'
import QRCode from 'qrcode'
import { decodeQrImage, decodeQrPixels } from './qr-code'

function pixelsFor(text: string) {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' })
  const scale = 5
  const width = (qr.modules.size + 8) * scale
  const pixels = new Uint8ClampedArray(width * width * 4).fill(255)
  for (let y = 0; y < qr.modules.size; y++)
    for (let x = 0; x < qr.modules.size; x++) {
      if (!qr.modules.get(y, x)) continue
      for (let dy = 0; dy < scale; dy++)
        for (let dx = 0; dx < scale; dx++) {
          const index =
            (((y + 4) * scale + dy) * width + (x + 4) * scale + dx) * 4
          pixels[index] = pixels[index + 1] = pixels[index + 2] = 0
        }
    }
  return { pixels, width }
}

describe('QR code decoding', () => {
  it.each(['https://example.com/path?q=hello', 'สวัสดีโลก 🌏'])(
    'round trips %s',
    (text) => {
      const { pixels, width } = pixelsFor(text)
      expect(decodeQrPixels(pixels, width, width)).toBe(text)
    },
  )
  it('reports an image without a QR code', () => {
    expect(() =>
      decodeQrPixels(new Uint8ClampedArray(100 * 100 * 4).fill(255), 100, 100),
    ).toThrow('No QR code found')
  })
  it('reports invalid images', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockRejectedValue(new Error('bad image')),
    )
    await expect(decodeQrImage(new Blob(['bad']))).rejects.toThrow(
      'valid image file',
    )
    vi.unstubAllGlobals()
  })
})
