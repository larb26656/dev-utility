import { createFreeStyleTool } from '@/lib/tools/freestyle'
import { TextDiffConsole } from '@/components/tool/console/TextDiffConsole'

export const textDiffTool = createFreeStyleTool({
  id: 'text-diff',
  name: 'Text Diff',
  description: 'Compare two texts line by line in your browser',
  category: 'Converter',
  component: TextDiffConsole,
})
