import { createFreeStyleTool } from '@/lib/tools/freestyle'
import { HtmlRenderConsole } from '@/components/tool/console/HtmlRenderConsole'

export const htmlRenderTool = createFreeStyleTool({
  id: 'html-render',
  name: 'HTML Render',
  description: 'Write HTML and preview the rendered page live',
  category: 'Converter',
  component: HtmlRenderConsole,
})
