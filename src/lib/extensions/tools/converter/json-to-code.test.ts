import { describe, expect, it } from 'vitest'
import { generateJsonCode } from './json-to-code'

describe('JSON to code', () => {
  it('merges nested object examples and preserves nulls and mixed array types in TypeScript', () => {
    const output = generateJsonCode(
      '[{"person":{"name":"Ada"},"items":[1,null]},{"person":{"age":2},"items":["x"]}]',
      'TypeScript',
    )
    expect(output).toContain('"name"?: string')
    expect(output).toContain('"age"?: number')
    expect(output).toContain('Array<number | null | string>')
  })
  it('uses unknown for empty arrays and reports invalid input', () => {
    expect(generateJsonCode('{"empty":[]}', 'TypeScript')).toContain(
      'Array<unknown>',
    )
    expect(() => generateJsonCode('{', 'Go')).toThrow()
  })
  it('generates Go exported unique fields and JSON tags, and falls back for unsupported keys', () => {
    const output = generateJsonCode('{"a-b":1,"a_b":null,"名前":"x"}', 'Go')
    expect(output).toContain('AB *float64 "json:\\"a-b\\""')
    expect(output).toContain('AB2 *any')
    expect(output).toContain('Field名前 *string')
    expect(generateJsonCode('{"a,b":1}', 'Go')).toBe('type Root map[string]any')
  })
  it('generates Java Jackson mappings, valid identifiers and broad mixed types', () => {
    const output = generateJsonCode(
      '{"class":1,"a-b":true,"a_b":null,"名前":"x","mixed":[1,"x"],"child":{"x":1}}',
      'Java',
    )
    expect(output).toContain(
      '@com.fasterxml.jackson.annotation.JsonProperty("class")',
    )
    expect(output).toContain('Double classValue;')
    expect(output).toContain('Boolean aB;')
    expect(output).toContain('Object aB2;')
    expect(output).toContain('String 名前;')
    expect(output).toContain('java.util.List<Object> mixed;')
    expect(output).toContain('class Model1')
    expect(generateJsonCode('[1,2]', 'Java')).toContain(
      '// Root JSON type: java.util.List<Double>',
    )
  })
  it('escapes Java control characters without Unicode escape preprocessing', () => {
    expect(generateJsonCode('{"a\\u0000b":1}', 'Java')).toContain(
      'JsonProperty("a\\000b")',
    )
  })
})

describe('Java variants', () => {
  it('generates record components and nested declarations with Jackson mappings', () => {
    const result = generateJsonCode(
      '{"wait":null,"a-b":[{"x":1}]}',
      'Java Record',
    )
    expect(result).toContain('record Root(')
    expect(result).toContain(
      '@com.fasterxml.jackson.annotation.JsonProperty("wait") Object waitValue',
    )
    expect(result).toContain('java.util.List<Model1> aB')
    expect(result).toContain('record Model1(')
  })
  it('generates Lombok models with Jackson mappings and nullable reference types', () => {
    const result = generateJsonCode(
      '{"child":{"x":null},"items":[]}',
      'Java Lombok',
    )
    expect(result).toContain('@lombok.Data\n@lombok.NoArgsConstructor')
    expect(result).toContain('private Model1 child;')
    expect(result).toContain('private java.util.List<Object> items;')
    expect(result).toContain(
      '@com.fasterxml.jackson.annotation.JsonProperty("x")',
    )
  })
})
