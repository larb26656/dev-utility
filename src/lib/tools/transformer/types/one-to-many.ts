import type { BaseTool } from '../../types'

export interface OneToManyTransformerTool extends BaseTool {
  type: 'transformer'
  transformType: 'one-to-many'
  inputLabel: string
  defaultInput?: string
  notes?: string
  description?: string
  converters: Record<string, (input: string) => string | Promise<string>>
}
