import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { useEffect } from 'react'
import type {
  NWayTransformerInstance,
  OneToManyTransformerInstance,
} from '@/lib/tools/transformer'
import { GeneratorConsole } from '@/components/tool/console/GeneratorConsole'
import { TransformerConsole } from '@/components/tool/console/TransformerConsole'
import { SnippetConsole } from '@/components/tool/console/SnippetConsole'
import { registry } from '@/lib/extensions/tools/register'
import { createGeneratorInstance } from '@/lib/tools/generator'
import { createTransformerInstance } from '@/lib/tools/transformer'
import { createSnippetInstance } from '@/lib/tools/snippet'
import { OneToManyTransformerConsole } from '@/components/tool/console/OneToManyTransformerConsole'
import { NWayTransformerConsole } from '@/components/tool/console/NWayTransformerConsole'
import { useRecentToolsStore } from '@/stores/recentToolsStore'

const toolSearchSchema = z.object({
  inputFormat: z.string().optional(),
  outputFormat: z.string().optional(),
})

export const Route = createFileRoute('/_appLayout/tool/$toolId')({
  component: RouteComponent,
  loader: ({ params }) => {
    const tool = registry.get(params.toolId)

    if (!tool) {
      throw new Error('Conversion not found')
    }

    return { tool, crumb: tool.name }
  },
  validateSearch: toolSearchSchema,
})

function RouteComponent() {
  const { tool } = Route.useLoaderData()
  const { toolId } = Route.useParams()
  const search = Route.useSearch()
  const addRecentTool = useRecentToolsStore((s) => s.addRecentTool)

  useEffect(() => {
    addRecentTool({ id: tool.id, name: tool.name, category: tool.category })
  }, [tool.id, tool.name, tool.category, addRecentTool])

  if (tool.type === 'freestyle') {
    const FreeStyleConsole = tool.component
    return <FreeStyleConsole key={toolId} tool={tool} />
  } else if (tool.type === 'generator') {
    const instance = createGeneratorInstance(tool)
    return <GeneratorConsole key={toolId} tool={tool} instance={instance} />
  } else if (tool.type === 'snippet') {
    const instance = createSnippetInstance(tool)
    return <SnippetConsole key={toolId} tool={tool} instance={instance} />
  }

  const instance = createTransformerInstance(tool)
  if (tool.transformType === 'one-to-many') {
    return (
      <OneToManyTransformerConsole
        key={toolId}
        tool={tool}
        instance={instance as OneToManyTransformerInstance}
      />
    )
  }
  if (tool.transformType === 'n-way') {
    return (
      <NWayTransformerConsole
        key={toolId}
        tool={tool}
        instance={instance as NWayTransformerInstance}
        defaultInputFormat={search.inputFormat}
        defaultOutputFormat={search.outputFormat}
      />
    )
  }

  return <TransformerConsole key={toolId} tool={tool} instance={instance} />
}
