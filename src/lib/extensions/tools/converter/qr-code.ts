import { lazy } from 'react'
import { createFreeStyleTool } from '@/lib/tools/freestyle'

const QrCodeConsole = lazy(() =>
  import('@/components/tool/console/QrCodeConsole').then((module) => ({
    default: module.QrCodeConsole,
  })),
)

export const qrCodeTool = createFreeStyleTool({
  id: 'qr-code',
  name: 'QR Code',
  description: 'Generate QR codes and decode images locally',
  category: 'Converter',
  component: QrCodeConsole,
})
