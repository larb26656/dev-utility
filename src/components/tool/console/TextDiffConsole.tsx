import { useState } from 'react'
import { toast } from 'sonner'
import type { FreeStyleTool } from '@/lib/tools/freestyle'
import { compareText } from '@/lib/textDiff'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'

export function TextDiffConsole({ tool }: { tool: FreeStyleTool }) {
  const [original, setOriginal] = useState('')
  const [modified, setModified] = useState('')
  const [result, setResult] = useState<ReturnType<typeof compareText> | null>(
    null,
  )

  async function copyDiff() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.patch)
      toast.success('Diff copied to clipboard')
    } catch {
      toast.error('Failed to copy diff')
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-24 md:pb-6">
      <h1 className="text-2xl font-bold">{tool.name}</h1>
      <p className="text-sm text-muted-foreground">
        Compare text locally in your browser.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="diff-original" className="text-sm font-medium">
            Original
          </label>
          <Textarea
            id="diff-original"
            className="min-h-52 font-mono"
            value={original}
            onChange={(event) => {
              setOriginal(event.target.value)
              setResult(null)
            }}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="diff-modified" className="text-sm font-medium">
            Modified
          </label>
          <Textarea
            id="diff-modified"
            className="min-h-52 font-mono"
            value={modified}
            onChange={(event) => {
              setModified(event.target.value)
              setResult(null)
            }}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setResult(compareText(original, modified))}>
          Compare
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setOriginal(modified)
            setModified(original)
            setResult(null)
          }}
        >
          Swap
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setOriginal('')
            setModified('')
            setResult(null)
          }}
        >
          Clear
        </Button>
      </div>
      {result && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Diff</CardTitle>
            <Button variant="outline" size="sm" onClick={copyDiff}>
              Copy diff
            </Button>
          </CardHeader>
          <CardContent>
            {result.lines.length === 0 ? (
              <p>No differences found.</p>
            ) : (
              <div
                className="overflow-x-auto rounded-md border font-mono text-sm"
                aria-label="Unified diff"
              >
                {result.lines.map((line, index) => (
                  <div
                    key={index}
                    className={`grid min-w-max grid-cols-[3rem_3rem_2rem_1fr] ${line.kind === 'addition' ? 'bg-green-500/15' : line.kind === 'deletion' ? 'bg-red-500/15' : ''}`}
                  >
                    <span
                      className="select-none px-2 text-right text-muted-foreground"
                      aria-label={
                        line.originalLine
                          ? `Original line ${line.originalLine}`
                          : undefined
                      }
                    >
                      {line.originalLine}
                    </span>
                    <span
                      className="select-none px-2 text-right text-muted-foreground"
                      aria-label={
                        line.modifiedLine
                          ? `Modified line ${line.modifiedLine}`
                          : undefined
                      }
                    >
                      {line.modifiedLine}
                    </span>
                    <span
                      className="px-2"
                      aria-label={
                        line.kind === 'addition'
                          ? 'Addition'
                          : line.kind === 'deletion'
                            ? 'Deletion'
                            : line.kind === 'notice'
                              ? 'Notice'
                              : 'Unchanged'
                      }
                    >
                      {line.kind === 'addition'
                        ? '+'
                        : line.kind === 'deletion'
                          ? '-'
                          : line.kind === 'notice'
                            ? ''
                            : ' '}
                    </span>
                    <span className="whitespace-pre pr-4">{line.text}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
