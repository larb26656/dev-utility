import { useState } from 'react'
import { toast } from 'sonner'
import type { CodeLanguage } from '@/lib/extensions/tools/converter/json-to-code'
import type { FreeStyleTool } from '@/lib/tools/freestyle'
import { generateJsonCode } from '@/lib/extensions/tools/converter/json-to-code'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

const example =
  '{\n  "name": "Ada",\n  "roles": ["admin", "editor"],\n  "profile": { "active": true }\n}'

export function JsonToCodeConsole({ tool }: { tool: FreeStyleTool }) {
  const [input, setInput] = useState(example)
  const [language, setLanguage] = useState<CodeLanguage>('TypeScript')
  let output = ''
  let error = ''
  if (input.trim()) {
    try {
      output = generateJsonCode(input, language)
    } catch (err) {
      error = err instanceof Error ? err.message : 'Invalid JSON'
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(output)
      toast.success('Copied to clipboard')
    } catch {
      toast.error('Could not copy to clipboard')
    }
  }
  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 px-4 pb-24 md:pb-6">
      <header>
        <h1 className="text-2xl font-bold">{tool.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Generate models from an example JSON value. Processing stays in your
          browser.
        </p>
      </header>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <label htmlFor="code-language" className="block text-sm font-medium">
            Language
          </label>
          <select
            id="code-language"
            value={language}
            onChange={(event) =>
              setLanguage(event.target.value as CodeLanguage)
            }
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            <option>TypeScript</option>
            <option>Go</option>
            <option>Java</option>
          </select>
        </div>
        <Button onClick={copy} disabled={!output}>
          Copy code
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="json-input" className="text-sm font-medium">
            JSON input
          </label>
          <Textarea
            id="json-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            className="min-h-80 font-mono text-sm"
            aria-invalid={!!error}
            aria-describedby="json-error"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="code-output" className="text-sm font-medium">
            Generated code
          </label>
          <Textarea
            id="code-output"
            value={output}
            readOnly
            spellCheck={false}
            className="min-h-80 font-mono text-sm"
            placeholder="Generated code appears here"
          />
        </div>
      </div>
      <p id="json-error" role="alert" className="text-sm text-destructive">
        {error ? `Invalid JSON: ${error}` : ''}
      </p>
      <p className="text-sm text-muted-foreground">
        Models describe the sample, not a schema. TypeScript properties are
        optional; empty arrays and mixed values use broad types. Java uses
        Jackson annotations. Go falls back to a map for unsupported JSON tag
        names.
      </p>
    </main>
  )
}
