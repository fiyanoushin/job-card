import { useEffect, useRef } from 'react'

/**
 * Box where the customer signs with mouse, finger or stylus.
 * `value` / `onChange` use a PNG data URL ('' when empty).
 */
export default function SignaturePad({ value, onChange }) {
  const canvasRef = useRef(null)
  const drawing = useRef(false)
  const hasInk = useRef(false)

  // Draw a saved signature once, when the box first appears (editing a job card).
  // Later strokes come from the canvas itself, so `value` is not redrawn on change.
  useEffect(() => {
    if (!value) return
    const canvas = canvasRef.current
    const img = new Image()
    img.onload = () => canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
    img.src = value
    hasInk.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function point(event) {
    const rect = canvasRef.current.getBoundingClientRect()
    const scaleX = canvasRef.current.width / rect.width
    const scaleY = canvasRef.current.height / rect.height
    return [(event.clientX - rect.left) * scaleX, (event.clientY - rect.top) * scaleY]
  }

  function start(event) {
    event.preventDefault()
    canvasRef.current.setPointerCapture(event.pointerId)
    const ctx = canvasRef.current.getContext('2d')
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#111'
    ctx.beginPath()
    ctx.moveTo(...point(event))
    drawing.current = true
  }

  function move(event) {
    if (!drawing.current) return
    const ctx = canvasRef.current.getContext('2d')
    ctx.lineTo(...point(event))
    ctx.stroke()
    hasInk.current = true
  }

  function end() {
    if (!drawing.current) return
    drawing.current = false
    if (hasInk.current) onChange(canvasRef.current.toDataURL('image/png'))
  }

  function clear() {
    const canvas = canvasRef.current
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
    hasInk.current = false
    onChange('')
  }

  return (
    <div className="signature">
      <canvas
        ref={canvasRef}
        width={600}
        height={180}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
        aria-label="Customer signature"
      />
      <div className="signature-footer">
        <span className="muted">Sign inside the box</span>
        <button type="button" className="button small" onClick={clear}>Clear</button>
      </div>
    </div>
  )
}
