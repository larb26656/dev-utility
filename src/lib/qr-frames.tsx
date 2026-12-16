import type { ComponentType, ReactNode } from 'react'

export interface QrFrameProps {
  children: ReactNode
  foreground: string
  background: string
}

export interface QrFrame {
  id: string
  name: string
  component: ComponentType<QrFrameProps>
}

function Plain({ children, background }: QrFrameProps) {
  return <div style={{ background }}>{children}</div>
}

function Bordered({ children, foreground, background }: QrFrameProps) {
  return (
    <div
      className="border-[3px] p-[3px]"
      style={{ borderColor: foreground, background }}
    >
      {children}
    </div>
  )
}

function Label({ foreground, background }: Omit<QrFrameProps, 'children'>) {
  return (
    <div
      className="flex h-[27px] items-center justify-center text-xs font-bold"
      style={{ color: background, background: foreground }}
    >
      SCAN ME
    </div>
  )
}

function BottomLabel(props: QrFrameProps) {
  return (
    <div>
      <Bordered {...props} />
      <Label {...props} />
    </div>
  )
}

function TopLabel(props: QrFrameProps) {
  return (
    <div>
      <Label {...props} />
      <Bordered {...props} />
    </div>
  )
}

function Caption(props: QrFrameProps) {
  return (
    <div style={{ background: props.background }}>
      <Bordered {...props} />
      <div
        className="flex h-[27px] items-center justify-center text-xs font-bold"
        style={{ color: props.foreground }}
      >
        SCAN ME
      </div>
    </div>
  )
}

export const qrFrames = [
  { id: 'none', name: 'None', component: Plain },
  { id: 'border', name: 'Border', component: Bordered },
  { id: 'label', name: 'Bottom label', component: BottomLabel },
  { id: 'top-label', name: 'Top label', component: TopLabel },
  { id: 'caption', name: 'Caption', component: Caption },
] satisfies ReadonlyArray<QrFrame>

export type QrFrameId = (typeof qrFrames)[number]['id']
