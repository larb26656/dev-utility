import { useEffect, useState } from 'react'
import type {
  OneToManyTransformerInstance,
  OneToManyTransformerTool,
} from '@/lib/tools/transformer'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

export function OneToManyTransformerConsole({
  tool,
  instance,
}: {
  tool: OneToManyTransformerTool
  instance: OneToManyTransformerInstance
}) {
  const [input, setInput] = useState(tool.defaultInput ?? '')
  const [format, setFormat] = useState(instance.getOutputFormat())
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let current = true
    instance.setOutputFormat(format)
    if (!input.trim()) {
      setOutput('')
      setError('')
      return () => {
        current = false
      }
    }
    instance
      .convert(input)
      .then((result) => {
        if (current) {
          setOutput(result)
          setError('')
        }
      })
      .catch((reason: unknown) => {
        if (current) {
          setOutput('')
          setError(
            reason instanceof Error ? reason.message : 'Conversion failed',
          )
        }
      })
    return () => {
      current = false
    }
  }, [input, format, instance])

  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 px-4 pb-24 md:pb-6">
      <header>
        <h1 className="text-2xl font-bold">{tool.name}</h1>
        <p className="text-sm text-muted-foreground">
          {tool.description}. Processing stays in your browser.
        </p>
      </header>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <label htmlFor="output-format" className="block text-sm font-medium">
            Output format
          </label>
          <select
            id="output-format"
            value={format}
            onChange={(event) => setFormat(event.target.value)}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            {instance.getFormats().map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
        <Button
          disabled={!output}
          onClick={() => {
            void navigator.clipboard
              .writeText(output)
              .then(() => setCopied(true))
              .catch(() => setCopied(false))
          }}
        >
          {copied ? 'Copied' : 'Copy output'}
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="transform-input" className="text-sm font-medium">
            {instance.getInputLabel()}
          </label>
          <Textarea
            id="transform-input"
            value={input}
            onChange={(event) => {
              setInput(event.target.value)
              setCopied(false)
            }}
            spellCheck={false}
            className="min-h-80 font-mono text-sm"
            aria-invalid={!!error}
            aria-describedby="transform-error"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="transform-output" className="text-sm font-medium">
            Generated output
          </label>
          <Textarea
            id="transform-output"
            value={output}
            readOnly
            spellCheck={false}
            className="min-h-80 font-mono text-sm"
            placeholder="Output appears here"
          />
        </div>
      </div>
      <p id="transform-error" role="alert" className="text-sm text-destructive">
        {error}
      </p>
      {tool.notes && (
        <p className="text-sm text-muted-foreground">{tool.notes}</p>
      )}
    </main>
  )
}
