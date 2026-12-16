/** Frame artwork is drawn outside the QR canvas, which retains its own quiet zone. */
export interface QrFrame {
  id: string
  name: string
  inset: number
  top: number
  bottom: number
  draw: (
    context: CanvasRenderingContext2D,
    foreground: string,
    background: string,
  ) => void
}

const size = 512

function border(context: CanvasRenderingContext2D, color: string, top = 0) {
  context.strokeStyle = color
  context.lineWidth = 6
  context.strokeRect(3, top + 3, size - 6, size - 6)
}

function banner(
  context: CanvasRenderingContext2D,
  foreground: string,
  background: string,
  y: number,
) {
  context.fillStyle = foreground
  context.fillRect(0, y, size, 54)
  context.fillStyle = background
  context.font = 'bold 24px sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText('SCAN ME', size / 2, y + 27)
}

// Add a preset here: its geometry and artwork are shared by preview and PNG export.
export const qrFrames = [
  { id: 'none', name: 'None', inset: 0, top: 0, bottom: 0, draw: () => {} },
  {
    id: 'border',
    name: 'Border',
    inset: 12,
    top: 0,
    bottom: 0,
    draw: (ctx, fg) => border(ctx, fg),
  },
  {
    id: 'label',
    name: 'Bottom label',
    inset: 12,
    top: 0,
    bottom: 54,
    draw: (ctx, fg, bg) => {
      border(ctx, fg)
      banner(ctx, fg, bg, size)
    },
  },
  {
    id: 'top-label',
    name: 'Top label',
    inset: 12,
    top: 54,
    bottom: 0,
    draw: (ctx, fg, bg) => {
      banner(ctx, fg, bg, 0)
      border(ctx, fg, 54)
    },
  },
  {
    id: 'caption',
    name: 'Caption',
    inset: 12,
    top: 0,
    bottom: 54,
    draw: (ctx, fg) => {
      border(ctx, fg)
      ctx.fillStyle = fg
      ctx.font = 'bold 24px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('SCAN ME', size / 2, size + 27)
    },
  },
] satisfies ReadonlyArray<QrFrame>

export type QrFrameId = (typeof qrFrames)[number]['id']
