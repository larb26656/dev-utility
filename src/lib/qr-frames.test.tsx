import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { qrFrames } from './qr-frames'

afterEach(cleanup)
describe('QR frames', () => {
  it.each(qrFrames)(
    'renders children and colors for $name',
    ({ component: Frame }) => {
      const { container } = render(
        <Frame foreground="#112244" background="#ffffff">
          <span>QR content</span>
        </Frame>,
      )
      expect(screen.getByText('QR content')).toBeTruthy()
      expect(container.innerHTML).toContain('background')
    },
  )
})
