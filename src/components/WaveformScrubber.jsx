import { useRef, useEffect, useState, useCallback } from "react"

function fmt(sec) {
  const s = Math.max(0, Math.floor(sec || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

export default function WaveformScrubber({
  peaks = [],
  currentTime = 0,
  duration = 0,
  accent = "#ffffff",
  onSeek,
  compact = false,
  disabled = false,
}) {
  const canvasRef = useRef(null)
  const [hoverRatio, setHoverRatio] = useState(null)
  const draggingRef = useRef(false)

  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return

    const dpr = window.devicePixelRatio || 1
    const w = Math.floor(rect.width * dpr)
    const h = Math.floor(rect.height * dpr)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }

    const ctx = canvas.getContext("2d")
    ctx.clearRect(0, 0, w, h)

    const source = peaks.length > 0 ? peaks : Array.from({ length: 64 }, () => 0.35)
    const count = compact ? Math.min(44, source.length) : Math.min(84, source.length)
    const step = source.length / count
    const gap = (compact ? 2.5 : 3) * dpr
    const barW = Math.max(2 * dpr, (w - gap * (count - 1)) / count)
    const midY = h / 2

    for (let i = 0; i < count; i++) {
      const amp = source[Math.floor(i * step)] ?? 0.35
      const ratio = i / count
      const barH = Math.max(4 * dpr, amp * h * (compact ? 0.78 : 0.84))
      const x = i * (barW + gap)
      const y = midY - barH / 2

      if (!disabled && ratio <= progress) {
        ctx.fillStyle = compact ? "rgba(255,255,255,0.92)" : "#ffffff"
      } else if (!disabled && hoverRatio !== null && ratio <= hoverRatio) {
        ctx.fillStyle = "rgba(255,255,255,0.46)"
      } else {
        ctx.fillStyle = disabled ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.18)"
      }

      const r = barW / 2
      ctx.beginPath()
      ctx.roundRect(x, y, barW, barH, r)
      ctx.fill()
    }

    if (!compact && !disabled) {
      const px = progress * w
      ctx.fillStyle = accent
      ctx.fillRect(Math.max(0, px - 1 * dpr), 2 * dpr, 2 * dpr, h - 4 * dpr)
    }
  }, [peaks, progress, hoverRatio, accent, compact, disabled])

  useEffect(() => {
    draw()
  }, [draw])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(() => draw())
    ro.observe(canvas)
    return () => ro.disconnect()
  }, [draw])

  const ratioFromClientX = (clientX) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0) return 0
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
  }

  const handlePointerDown = (e) => {
    if (disabled || duration <= 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    draggingRef.current = true
    const r = ratioFromClientX(e.clientX)
    setHoverRatio(r)
    onSeek?.(r * duration)
  }

  const handlePointerMove = (e) => {
    if (disabled || duration <= 0) return
    const r = ratioFromClientX(e.clientX)
    setHoverRatio(r)
    if (draggingRef.current) {
      onSeek?.(r * duration)
    }
  }

  const handlePointerUp = () => {
    draggingRef.current = false
  }

  const handlePointerLeave = () => {
    if (!draggingRef.current) setHoverRatio(null)
  }

  return (
    <div className={`relative w-full ${compact ? "h-7" : "h-10"} flex items-center select-none touch-none`}>
      <canvas
        ref={canvasRef}
        className={`w-full h-full ${disabled ? "cursor-default" : "cursor-pointer"}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
      />
      {!compact && !disabled && hoverRatio !== null && duration > 0 && (
        <div
          className="pointer-events-none absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-white text-black font-mono-num text-[10px] font-semibold shadow-lg"
          style={{ left: `${hoverRatio * 100}%` }}
        >
          {fmt(hoverRatio * duration)}
        </div>
      )}
    </div>
  )
}
