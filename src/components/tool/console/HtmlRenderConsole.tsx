import { useState } from 'react'
import Editor from '@monaco-editor/react'
import { Code2, Expand, Minimize2 } from 'lucide-react'
import type { FreeStyleTool } from '@/lib/tools/freestyle'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'

interface HtmlRenderConsoleProps {
  tool: FreeStyleTool
}

const starterHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>My page</title>
    <style>
      body { font-family: system-ui, sans-serif; padding: 2rem; color: #172033; }
      h1 { color: #6750e8; }
    </style>
  </head>
  <body>
    <h1>Hello, world!</h1>
    <p>Edit the HTML on the left and see your page update here.</p>
  </body>
</html>`

function Workspace({
  code,
  onChange,
  fullscreen = false,
  showEditor = true,
}: {
  code: string
  onChange: (value: string) => void
  fullscreen?: boolean
  showEditor?: boolean
}) {
  return (
    <div className={`grid min-h-0 flex-1 grid-cols-1 gap-3 ${showEditor ? 'md:grid-cols-2' : ''} ${fullscreen ? '' : 'h-[calc(100vh-14rem)] min-h-[460px]'}`}>
      {showEditor && <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border bg-background">
        <div className="flex h-10 shrink-0 items-center justify-between border-b bg-muted/40 px-3">
          <span className="text-sm font-medium">HTML</span>
          <span className="font-mono text-xs text-muted-foreground">{code.length} chars</span>
        </div>
        <div className="min-h-0 flex-1">
          <Editor
            height="100%"
            language="html"
            theme="vs-dark"
            value={code}
            onChange={(value) => onChange(value ?? '')}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              wordWrap: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              padding: { top: 12 },
            }}
          />
        </div>
      </section>}
      <section className="flex min-h-[260px] flex-col overflow-hidden rounded-lg border bg-background">
        <div className="flex h-10 shrink-0 items-center justify-between border-b bg-muted/40 px-3">
          <span className="text-sm font-medium">Preview</span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-2 rounded-full bg-emerald-500" />Live</span>
        </div>
        <iframe
          title="HTML preview"
          sandbox="allow-scripts"
          srcDoc={code}
          className="min-h-0 flex-1 border-0 bg-white"
        />
      </section>
    </div>
  )
}

export function HtmlRenderConsole({ tool }: HtmlRenderConsoleProps) {
  const [code, setCode] = useState(starterHtml)
  const [fullscreen, setFullscreen] = useState(false)
  const [showFullscreenEditor, setShowFullscreenEditor] = useState(false)

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 pb-24 md:pb-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{tool.name}</h1>
        <Button variant="outline" size="sm" onClick={() => { setShowFullscreenEditor(false); setFullscreen(true) }}>
          <Expand className="mr-2 size-4" />Full screen
        </Button>
      </header>
      <Workspace code={code} onChange={setCode} />
      <p className="text-center text-xs text-muted-foreground">Preview runs in an isolated browser frame. Your code stays on this device.</p>
      <Dialog open={fullscreen} onOpenChange={setFullscreen}>
        <DialogContent className="flex h-[100dvh] w-screen max-w-none flex-col gap-3 rounded-none border-0 p-3 sm:max-w-none md:p-5" showCloseButton={false}>
          <div className="flex shrink-0 items-center justify-between">
            <DialogTitle className="text-base">{tool.name}</DialogTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowFullscreenEditor((show) => !show)} aria-pressed={showFullscreenEditor}>
                <Code2 className="mr-2 size-4" />{showFullscreenEditor ? 'Hide code' : 'Show code'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setFullscreen(false)}>
              <Minimize2 className="mr-2 size-4" />Exit full screen
              </Button>
            </div>
          </div>
          <Workspace code={code} onChange={setCode} fullscreen showEditor={showFullscreenEditor} />
        </DialogContent>
      </Dialog>
    </main>
  )
}
