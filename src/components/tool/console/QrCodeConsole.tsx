import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { decodeQrImage, generateQr } from '@/lib/qr-code'

export function QrCodeConsole() {
  const [tab, setTab] = useState('generate')
  const [text, setText] = useState('')
  const [preview, setPreview] = useState('')
  const [generateError, setGenerateError] = useState('')
  const [result, setResult] = useState('')
  const [decodeError, setDecodeError] = useState('')
  const [status, setStatus] = useState('')
  const request = useRef(0)

  useEffect(() => {
    let active = true
    setPreview('')
    setGenerateError('')
    if (text)
      generateQr(text)
        .then((url) => {
          if (active) setPreview(url)
        })
        .catch(() => {
          if (active) setGenerateError('Text is too long to fit in a QR code.')
        })
    return () => {
      active = false
    }
  }, [text])

  async function decode(file: Blob) {
    const id = ++request.current
    setResult('')
    setDecodeError('')
    setStatus('Reading image…')
    try {
      const value = await decodeQrImage(file)
      if (id === request.current) {
        setResult(value)
        setStatus('QR code decoded.')
      }
    } catch (error) {
      if (id === request.current) {
        setDecodeError(
          error instanceof Error ? error.message : 'Could not read this image.',
        )
        setStatus('')
      }
    }
  }

  async function pasteImage() {
    try {
      if (!('clipboard' in navigator) || !('read' in navigator.clipboard))
        throw new Error(
          'Clipboard image reading is not supported in this browser. Paste an image or select a file instead.',
        )
      const items = await navigator.clipboard.read()
      for (const item of items) {
        const type = item.types.find((value) => value.startsWith('image/'))
        if (type) {
          await decode(await item.getType(type))
          return
        }
      }
      throw new Error('No image found on the clipboard.')
    } catch (error) {
      setResult('')
      setStatus('')
      setDecodeError(
        error instanceof Error && error.name !== 'NotAllowedError'
          ? error.message
          : 'Clipboard access was denied. Paste an image or select a file instead.',
      )
    }
  }

  async function copyImage() {
    try {
      const blob = await (await fetch(preview)).blob()
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ])
      setStatus('Image copied.')
    } catch {
      setStatus('Could not copy the image. Download the PNG instead.')
    }
  }

  return (
    <div
      className="mx-auto w-full max-w-3xl space-y-4 p-4"
      onPaste={(event) => {
        const image = Array.from(event.clipboardData.items)
          .find((item) => item.type.startsWith('image/'))
          ?.getAsFile()
        if (image) {
          event.preventDefault()
          setTab('decode')
          void decode(image)
        }
      }}
    >
      <h1 className="text-2xl font-semibold">QR Code</h1>
      <p className="text-muted-foreground text-sm">
        Generate and decode QR codes locally in your browser. Images and text
        are not uploaded.
      </p>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="generate">Generate</TabsTrigger>
          <TabsTrigger value="decode">Decode</TabsTrigger>
        </TabsList>
        <TabsContent value="generate" className="space-y-4">
          <label htmlFor="qr-text" className="block font-medium">
            Text or URL
          </label>
          <textarea
            id="qr-text"
            className="border-input bg-background min-h-32 w-full rounded-md border p-3"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Enter text or a URL"
          />
          {generateError && (
            <p role="alert" className="text-destructive">
              {generateError}
            </p>
          )}
          {preview && (
            <div className="space-y-4">
              <img
                src={preview}
                alt="Generated QR code"
                className="h-auto w-64 max-w-full rounded border bg-white"
              />
              <div className="flex flex-wrap gap-2">
                <Button asChild>
                  <a href={preview} download="qr-code.png">
                    Download PNG
                  </a>
                </Button>
                {typeof ClipboardItem !== 'undefined' &&
                  'clipboard' in navigator &&
                  'write' in navigator.clipboard && (
                    <Button variant="outline" onClick={() => void copyImage()}>
                      Copy image
                    </Button>
                  )}
              </div>
            </div>
          )}
        </TabsContent>
        <TabsContent value="decode" className="space-y-4">
          <label htmlFor="qr-image" className="block font-medium">
            Select an image
          </label>
          <input
            id="qr-image"
            type="file"
            accept="image/*"
            className="block w-full text-sm"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void decode(file)
              event.target.value = ''
            }}
          />
          <p className="text-muted-foreground text-sm">
            Or paste an image from your clipboard.
          </p>
          <Button variant="outline" onClick={() => void pasteImage()}>
            Paste image
          </Button>
          {decodeError && (
            <p role="alert" className="text-destructive">
              {decodeError}
            </p>
          )}
          {result && (
            <div className="space-y-2">
              <label htmlFor="qr-result" className="block font-medium">
                Decoded text
              </label>
              <textarea
                id="qr-result"
                readOnly
                value={result}
                className="border-input bg-background min-h-32 w-full rounded-md border p-3"
              />
              <Button
                variant="outline"
                onClick={() => {
                  void navigator.clipboard
                    .writeText(result)
                    .then(() => setStatus('Text copied.'))
                    .catch(() =>
                      setStatus(
                        'Could not copy text. Select it above to copy.',
                      ),
                    )
                }}
              >
                Copy text
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>
      <p role="status" className="text-sm">
        {status}
      </p>
    </div>
  )
}
