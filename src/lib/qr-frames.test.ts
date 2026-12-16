import { createCanvas, loadImage } from '@napi-rs/canvas'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { decodeQrPixels, generateQr } from './qr-code'
import { qrFrames } from './qr-frames'

afterEach(() => vi.restoreAllMocks())

describe('QR frame rendering', () => {
  it.each(qrFrames)('exports a decodable PNG for $name', async (frame) => {
    const original = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation(((tag: string) =>
      tag === 'canvas'
        ? createCanvas(1, 1)
        : original(tag)) as typeof document.createElement)
    const text = 'https://example.com/frames'
    const url = await generateQr(text, {
      frame: frame.id,
      foreground: '#112244',
      background: '#ffffff',
      logo: null,
    })
    const image = await loadImage(Buffer.from(url.split(',')[1], 'base64'))
    const canvas = createCanvas(image.width, image.height)
    const context = canvas.getContext('2d')
    context.drawImage(image, 0, 0)
    const pixels = context.getImageData(0, 0, image.width, image.height)
    expect(decodeQrPixels(pixels.data, image.width, image.height)).toBe(text)
    expect(image.height).toBe(512 + frame.top + frame.bottom)
  })
})
