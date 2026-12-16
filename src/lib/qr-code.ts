import QRCode from 'qrcode'
import {
  BinaryBitmap,
  HybridBinarizer,
  QRCodeReader,
  RGBLuminanceSource,
} from '@zxing/library'

export interface QrOptions {
  foreground: string
  background: string
  frame: 'none' | 'border' | 'label'
  logo: Blob | null
}

export async function generateQr(
  text: string,
  options: QrOptions,
): Promise<string> {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = options.frame === 'label' ? 566 : size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available in this browser.')
  context.fillStyle = options.background
  context.fillRect(0, 0, canvas.width, canvas.height)
  // Keep the four-module quiet zone even when a frame is selected.
  const inset = options.frame === 'none' ? 0 : 12
  const qrCanvas = document.createElement('canvas')
  await QRCode.toCanvas(qrCanvas, text, {
    errorCorrectionLevel: 'H',
    margin: 4,
    width: size - inset * 2,
    color: { dark: options.foreground, light: options.background },
  })
  context.drawImage(qrCanvas, inset, inset)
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
      context.fillRect((size - plate) / 2, (size - plate) / 2, plate, plate)
      const scale = Math.min(logoSize / bitmap.width, logoSize / bitmap.height)
      const width = bitmap.width * scale
      const height = bitmap.height * scale
      context.drawImage(
        bitmap,
        (size - width) / 2,
        (size - height) / 2,
        width,
        height,
      )
    } finally {
      bitmap.close()
    }
  }
  if (options.frame !== 'none') {
    context.strokeStyle = options.foreground
    context.lineWidth = 6
    context.strokeRect(3, 3, size - 6, size - 6)
  }
  if (options.frame === 'label') {
    context.fillStyle = options.foreground
    context.fillRect(0, size, size, 54)
    context.fillStyle = options.background
    context.font = 'bold 24px sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText('SCAN ME', size / 2, size + 27)
  }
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
