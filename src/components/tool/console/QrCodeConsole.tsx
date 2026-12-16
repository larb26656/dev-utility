import { useEffect, useRef, useState } from 'react'
import type { QrFrame, QrFrameId } from '@/lib/qr-frames'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { captureQr, decodeQrImage, generateQr } from '@/lib/qr-code'
import { qrFrames } from '@/lib/qr-frames'

function FrameThumbnail({ frame }: { frame: QrFrame }) {
  const Frame = frame.component
  return (
    <div aria-hidden="true" className="w-14">
      <Frame foreground="#111827" background="#ffffff">
        <div className="aspect-square bg-white p-2">
          <div
            className="h-full w-full"
            style={{
              background:
                'repeating-conic-gradient(#111827 0% 25%, white 0% 50%) 0 0 / 8px 8px',
            }}
          />
        </div>
      </Frame>
    </div>
  )
}

export function QrCodeConsole() {
  const [tab, setTab] = useState('generate')
  const [text, setText] = useState('')
  const [preview, setPreview] = useState('')
  const [exportUrl, setExportUrl] = useState('')
  const frameRef = useRef<HTMLDivElement>(null)
  const [foreground, setForeground] = useState('#111827')
  const [background, setBackground] = useState('#ffffff')
  const [frame, setFrame] = useState<QrFrameId>('none')
  const [logo, setLogo] = useState<File | null>(null)
  const [logoError, setLogoError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [generateError, setGenerateError] = useState('')
  const [result, setResult] = useState('')
  const [decodeError, setDecodeError] = useState('')
  const [status, setStatus] = useState('')
  const request = useRef(0)

  useEffect(() => {
    let active = true
    setPreview('')
    setExportUrl('')
    setGenerateError('')
    if (text)
      generateQr(text, { foreground, background, logo })
        .then((url) => {
          if (active) setPreview(url)
        })
        .catch((error: unknown) => {
          if (active)
            setGenerateError(
              error instanceof Error
                ? error.message
                : 'Could not generate this QR code.',
            )
        })
    return () => {
      active = false
    }
  }, [text, foreground, background, logo])

  useEffect(() => {
    let active = true
    setExportUrl('')
    if (preview && frameRef.current) {
      const image = frameRef.current.querySelector('img')
      const capture = () => {
        if (!frameRef.current) return
        void captureQr(frameRef.current, text)
          .then((url) => {
            if (active) {
              setExportUrl(url)
              setGenerateError('')
            }
          })
          .catch((error: unknown) => {
            if (active)
              setGenerateError(
                error instanceof Error
                  ? error.message
                  : 'Could not export this QR code.',
              )
          })
      }
      if (image?.complete) capture()
      else image?.addEventListener('load', capture, { once: true })
      return () => {
        active = false
        image?.removeEventListener('load', capture)
      }
    }
    return () => {
      active = false
    }
  }, [preview, frame, foreground, background, text])

  const Frame = qrFrames.find((preset) => preset.id === frame)!.component

  async function decode(file: Blob) {
    const id = ++request.current
    setResult('')
    setDecodeError('')
    setStatus('Reading image…')
    try {
      if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024)
        throw new Error('Select an image file under 10 MB.')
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

  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      if (tab !== 'decode') return
      const image = Array.from(event.clipboardData?.items ?? [])
        .find((item) => item.type.startsWith('image/'))
        ?.getAsFile()
      if (image) {
        event.preventDefault()
        void decode(image)
      }
    }
    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  })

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
      const blob = await (await fetch(exportUrl)).blob()
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ])
      setStatus('Image copied.')
    } catch {
      setStatus('Could not copy the image. Download the PNG instead.')
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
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
          <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
            <label className="flex items-center justify-between gap-3">
              QR color{' '}
              <input
                aria-label="QR color"
                type="color"
                value={foreground}
                onChange={(event) => setForeground(event.target.value)}
              />
            </label>
            <label className="flex items-center justify-between gap-3">
              Background color{' '}
              <input
                aria-label="Background color"
                type="color"
                value={background}
                onChange={(event) => setBackground(event.target.value)}
              />
            </label>
            <fieldset className="space-y-2 sm:col-span-2">
              <legend className="font-medium">Frame</legend>
              <div className="flex flex-wrap gap-2">
                {qrFrames.map((preset) => (
                  <label
                    key={preset.id}
                    className={`focus-within:ring-ring focus-within:ring-2 flex w-24 cursor-pointer flex-col items-center gap-1 rounded-md border p-2 text-center text-xs ${frame === preset.id ? 'border-primary ring-2 ring-primary' : 'border-input'}`}
                  >
                    <input
                      type="radio"
                      aria-label={preset.name}
                      name="qr-frame"
                      value={preset.id}
                      checked={frame === preset.id}
                      onChange={() => setFrame(preset.id)}
                      className="sr-only"
                    />
                    <FrameThumbnail frame={preset} />
                    {preset.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="space-y-1">
              <label htmlFor="qr-logo" className="block">
                Logo (optional)
              </label>
              <input
                id="qr-logo"
                type="file"
                accept="image/*"
                className="block w-full text-sm"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  setLogoError('')
                  if (
                    file &&
                    (!file.type.startsWith('image/') ||
                      file.size > 2 * 1024 * 1024)
                  ) {
                    setLogoError('Select an image file under 2 MB.')
                    setLogo(null)
                  } else setLogo(file ?? null)
                  event.target.value = ''
                }}
              />
              {logo && (
                <button
                  type="button"
                  className="text-sm underline"
                  onClick={() => setLogo(null)}
                >
                  Remove logo ({logo.name})
                </button>
              )}
              {logoError && (
                <p role="alert" className="text-destructive text-sm">
                  {logoError}
                </p>
              )}
            </div>
          </div>
          <p className="text-muted-foreground text-sm">
            Use a dark QR color on a light background. Logos and frames can
            affect scanning; test the downloaded code on different devices and
            at its final size.
          </p>
          {generateError && (
            <p role="alert" className="text-destructive">
              {generateError}
            </p>
          )}
          {preview && (
            <div className="space-y-4">
              <div ref={frameRef} className="w-64 max-w-full">
                <Frame foreground={foreground} background={background}>
                  <img
                    src={preview}
                    alt="Generated QR code"
                    className="block h-auto w-full"
                  />
                </Frame>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild disabled={!exportUrl}>
                  <a href={exportUrl || undefined} download="qr-code.png">
                    Download PNG
                  </a>
                </Button>
                {typeof ClipboardItem !== 'undefined' &&
                  'clipboard' in navigator &&
                  'write' in navigator.clipboard &&
                  exportUrl && (
                    <Button variant="outline" onClick={() => void copyImage()}>
                      Copy image
                    </Button>
                  )}
              </div>
            </div>
          )}
        </TabsContent>
        <TabsContent value="decode" className="space-y-4">
          <div
            className={`space-y-3 rounded-lg border-2 border-dashed p-6 text-center ${dragging ? 'border-primary bg-accent' : 'border-input'}`}
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={(event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null,
                )
              )
                setDragging(false)
            }}
            onDrop={(event) => {
              event.preventDefault()
              setDragging(false)
              const file = event.dataTransfer.files.item(0)
              if (file) void decode(file)
            }}
          >
            <p className="font-medium">Drop a QR image here</p>
            <p className="text-muted-foreground text-sm">
              Or press <kbd className="rounded border px-1">Ctrl</kbd> +{' '}
              <kbd className="rounded border px-1">V</kbd> /{' '}
              <kbd className="rounded border px-1">⌘</kbd> +{' '}
              <kbd className="rounded border px-1">V</kbd> to paste an image
            </p>
            <label
              htmlFor="qr-image"
              className="inline-block cursor-pointer rounded-md border px-4 py-2 text-sm font-medium"
            >
              Select an image
            </label>
            <input
              id="qr-image"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void decode(file)
                event.target.value = ''
              }}
            />
            <div>
              <Button variant="outline" onClick={() => void pasteImage()}>
                Paste image
              </Button>
            </div>
          </div>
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
