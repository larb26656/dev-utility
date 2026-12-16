import QRCode from 'qrcode'
import {
  BinaryBitmap,
  HybridBinarizer,
  QRCodeReader,
  RGBLuminanceSource,
} from '@zxing/library'
import { qrFrames } from './qr-frames'
import type { QrFrameId } from './qr-frames'

export interface QrOptions {
  foreground: string
  background: string
  frame: QrFrameId
  logo: Blob | null
}

export async function generateQr(
  text: string,
  options: QrOptions,
): Promise<string> {
  const size = 512
  const frame = qrFrames.find((preset) => preset.id === options.frame)
  if (!frame) throw new Error('Unknown QR frame.')
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size + frame.top + frame.bottom
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available in this browser.')
  context.fillStyle = options.background
  context.fillRect(0, 0, canvas.width, canvas.height)
  // Keep the four-module quiet zone even when a frame is selected.
  const inset = frame.inset
  const qrCanvas = document.createElement('canvas')
  await QRCode.toCanvas(qrCanvas, text, {
    errorCorrectionLevel: 'H',
    margin: 4,
    width: size - inset * 2,
    color: { dark: options.foreground, light: options.background },
  })
  context.drawImage(qrCanvas, inset, frame.top + inset)
  if (options.logo) {
    let bitmap: ImageBitmap
    try {
      bitmap = await createImageBitmap(options.logo)
    } catch {
      throw new Error(
        'Could not read the logo. Please select a valid image file.',
      )
    }
    try {
      // Limit the backing plate to 18% of the image and preserve aspect ratio.
      const plate = 92
      const logoSize = 76
      context.fillStyle = options.background
      context.fillRect(
        (size - plate) / 2,
        frame.top + (size - plate) / 2,
        plate,
        plate,
      )
      const scale = Math.min(logoSize / bitmap.width, logoSize / bitmap.height)
      const width = bitmap.width * scale
      const height = bitmap.height * scale
      context.drawImage(
        bitmap,
        (size - width) / 2,
        frame.top + (size - height) / 2,
        width,
        height,
      )
    } finally {
      bitmap.close()
    }
  }
  frame.draw(context, options.foreground, options.background)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
  try {
    if (decodeQrPixels(pixels.data, pixels.width, pixels.height) !== text)
      throw new Error()
  } catch {
    throw new Error(
      'This combination could not be decoded. Try darker foreground, lighter background, or remove the logo.',
    )
  }
  return canvas.toDataURL('image/png')
}

export function decodeQrPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): string {
  const pixels = new Int32Array(width * height)
  for (let i = 0; i < pixels.length; i++) {
    const offset = i * 4
    const alpha = data[offset + 3] / 255
    const r = Math.round(data[offset] * alpha + 255 * (1 - alpha))
    const g = Math.round(data[offset + 1] * alpha + 255 * (1 - alpha))
    const b = Math.round(data[offset + 2] * alpha + 255 * (1 - alpha))
    pixels[i] = (r << 16) | (g << 8) | b
  }
  try {
    return new QRCodeReader()
      .decode(
        new BinaryBitmap(
          new HybridBinarizer(new RGBLuminanceSource(pixels, width, height)),
        ),
      )
      .getText()
  } catch {
    throw new Error('No QR code found in this image.')
  }
}

export async function decodeQrImage(file: Blob): Promise<string> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error(
      'Could not read this image. Please select a valid image file.',
    )
  }
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Could not read this image.')
    context.drawImage(bitmap, 0, 0)
    const image = context.getImageData(0, 0, canvas.width, canvas.height)
    return decodeQrPixels(image.data, image.width, image.height)
  } finally {
    bitmap.close()
  }
}
