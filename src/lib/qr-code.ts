import QRCode from 'qrcode'
import {
  BinaryBitmap,
  HybridBinarizer,
  QRCodeReader,
  RGBLuminanceSource,
} from '@zxing/library'

export function generateQr(text: string) {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: 'M',
    margin: 4,
    width: 512,
  })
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
