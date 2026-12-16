import { describe, expect, it } from 'vitest'
import { createOneToManyTransformerTool } from './factory'
import { createTransformerInstance } from './instance'

describe('one-to-many transformers', () => {
  it('uses a fixed input and dispatches to the selected output converter', async () => {
    const tool = createOneToManyTransformerTool({
      id: 'example',
      name: 'Example',
      category: 'Converter',
      inputLabel: 'Source',
      converters: {
        Upper: (value) => value.toUpperCase(),
        Length: (value) => Promise.resolve(String(value.length)),
      },
    })
    const instance = createTransformerInstance(tool)
    if (instance.type !== 'one-to-many') throw new Error('wrong instance')
    expect(instance.canSwap).toBe(false)
    expect(instance.getInputLabel()).toBe('Source')
    expect(instance.getFormats()).toEqual(['Upper', 'Length'])
    expect(await instance.convert('abc')).toBe('ABC')
    instance.setOutputFormat('Length')
    expect(await instance.convert('abc')).toBe('3')
    expect(() => instance.setOutputFormat('missing')).toThrow()
  })
})
