import { createFreeStyleTool } from '@/lib/tools/freestyle'
import { JsonToCodeConsole } from '@/components/tool/console/JsonToCodeConsole'

type Shape =
  | { kind: 'unknown' | 'null' | 'string' | 'number' | 'boolean' }
  | { kind: 'array'; element: Shape }
  | { kind: 'object'; fields: Map<string, Shape> }
  | { kind: 'union'; types: Array<Shape> }
export type CodeLanguage = 'TypeScript' | 'Go' | 'Java'

function infer(value: unknown): Shape {
  if (value === null) return { kind: 'null' }
  if (Array.isArray(value))
    return {
      kind: 'array',
      element: value.map(infer).reduce(merge, { kind: 'unknown' } as Shape),
    }
  if (typeof value === 'object')
    return {
      kind: 'object',
      fields: new Map(
        Object.entries(value).map(([key, item]) => [key, infer(item)]),
      ),
    }
  const kind = typeof value
  if (kind === 'string' || kind === 'number' || kind === 'boolean')
    return { kind }
  return { kind: 'unknown' }
}

function merge(a: Shape, b: Shape): Shape {
  if (a.kind === 'unknown') return b
  if (b.kind === 'unknown') return a
  if (a.kind === 'object' && b.kind === 'object') {
    const fields = new Map(a.fields)
    for (const [key, value] of b.fields)
      fields.set(key, fields.has(key) ? merge(fields.get(key)!, value) : value)
    return { kind: 'object', fields }
  }
  if (a.kind === 'array' && b.kind === 'array')
    return { kind: 'array', element: merge(a.element, b.element) }
  if (a.kind === b.kind && a.kind !== 'union') return a
  const types = [
    ...(a.kind === 'union' ? a.types : [a]),
    ...(b.kind === 'union' ? b.types : [b]),
  ]
  const result: Array<Shape> = []
  for (const type of types) {
    const index = result.findIndex((item) => item.kind === type.kind)
    if (index < 0) result.push(type)
    else result[index] = merge(result[index], type)
  }
  return { kind: 'union', types: result }
}

function identifier(key: string, upper: boolean): string {
  const parts = key.match(/[\p{L}\p{N}]+/gu) ?? []
  let name =
    parts.map((part) => part[0].toUpperCase() + part.slice(1)).join('') ||
    'Field'
  if (!/^\p{L}/u.test(name)) name = `Field${name}`
  if (upper && !/^\p{Lu}/u.test(name)) name = `Field${name}`
  if (!upper) name = name[0].toLowerCase() + name.slice(1)
  if (
    /^(class|interface|enum|public|private|protected|static|final|void|int|long|double|boolean|float|short|byte|char|new|return|package|import|default|switch|case|if|else|for|while|do|try|catch|throw|throws|extends|implements|this|super|null|true|false|var|record|yield|sealed|permits)$/u.test(
      name,
    )
  )
    name += 'Value'
  return name
}

function unique(base: string, used: Set<string>): string {
  let name = base
  let suffix = 2
  while (used.has(name)) name = `${base}${suffix++}`
  used.add(name)
  return name
}

function ts(shape: Shape, depth = 0): string {
  switch (shape.kind) {
    case 'unknown':
      return 'unknown'
    case 'null':
      return 'null'
    case 'string':
    case 'number':
    case 'boolean':
      return shape.kind
    case 'union':
      return shape.types.map((type) => ts(type, depth)).join(' | ')
    case 'array':
      return `Array<${ts(shape.element, depth)}>`
    case 'object': {
      const indent = '  '.repeat(depth + 1)
      return `{\n${[...shape.fields].map(([key, value]) => `${indent}${JSON.stringify(key)}?: ${ts(value, depth + 1)};`).join('\n')}\n${'  '.repeat(depth)}}`
    }
  }
}

// encoding/json only accepts a restricted set of tag names; use a map when a key cannot be represented.
function goTagKey(key: string): boolean {
  return (
    key !== '' &&
    key !== '-' &&
    /^[\p{L}\p{N}!#$%&()*+\-./:;<=>?@[\]^_{|}~ ]+$/u.test(key)
  )
}
function go(shape: Shape, depth = 0): string {
  switch (shape.kind) {
    case 'unknown':
    case 'null':
    case 'union':
      return 'any'
    case 'string':
      return 'string'
    case 'number':
      return 'float64'
    case 'boolean':
      return 'bool'
    case 'array':
      return `[]${go(shape.element, depth)}`
    case 'object': {
      if ([...shape.fields.keys()].some((key) => !goTagKey(key)))
        return 'map[string]any'
      const used = new Set<string>()
      const indent = '\t'.repeat(depth + 1)
      const fields = [...shape.fields].map(
        ([key, value]) =>
          `${indent}${unique(identifier(key, true), used)} *${go(value, depth + 1)} ${JSON.stringify(`json:${JSON.stringify(key)}`)}`,
      )
      return `struct {\n${fields.join('\n')}\n${'\t'.repeat(depth)}}`
    }
  }
}

function javaString(value: string): string {
  return `"${Array.from(value, (char) => {
    const code = char.codePointAt(0)!
    if (char === '"' || char === '\\') return `\\${char}`
    if (code < 32 || code === 127)
      return `\\${code.toString(8).padStart(3, '0')}`
    return char
  }).join('')}"`
}

function java(shape: Shape): string {
  const declarations: Array<string> = []
  let counter = 0
  function render(node: Shape, root = false): string {
    switch (node.kind) {
      case 'unknown':
      case 'null':
      case 'union':
        return 'Object'
      case 'string':
        return 'String'
      case 'number':
        return 'Double'
      case 'boolean':
        return 'Boolean'
      case 'array':
        return `java.util.List<${render(node.element)}>`
      case 'object': {
        const name = root ? 'Root' : `Model${++counter}`
        const used = new Set<string>()
        const fields = [...node.fields].map(
          ([key, value]) =>
            `  @com.fasterxml.jackson.annotation.JsonProperty(${javaString(key)})\n  public ${render(value)} ${unique(identifier(key, false), used)};`,
        )
        declarations.push(`class ${name} {\n${fields.join('\n')}\n}`)
        return name
      }
    }
  }
  const rootType = render(shape, true)
  return `${shape.kind === 'object' ? '' : `// Root JSON type: ${rootType}\n`}${declarations.join('\n\n')}`.trim()
}

export function generateJsonCode(
  input: string,
  language: CodeLanguage,
): string {
  const shape = infer(JSON.parse(input) as unknown)
  if (language === 'TypeScript') return `export type Root = ${ts(shape)};`
  if (language === 'Go') return `type Root ${go(shape)}`
  return java(shape)
}

export const jsonToCodeTool = createFreeStyleTool({
  id: 'json-to-code',
  name: 'JSON to Code',
  category: 'Converter',
  description: 'Generate TypeScript, Go, or Java models from JSON locally',
  component: JsonToCodeConsole,
})
