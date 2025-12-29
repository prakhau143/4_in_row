import { useEffect, useMemo, useState } from 'react'

export default function useCursorEffect() {
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight })

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const onMove = (e) => {
      setPos({ x: e.clientX, y: e.clientY })
    }

    const onTouch = (e) => {
      if (!e.touches || e.touches.length === 0) return
      const t = e.touches[0]
      setPos({ x: t.clientX, y: t.clientY })
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('touchstart', onTouch, { passive: true })
    window.addEventListener('touchmove', onTouch, { passive: true })

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('touchstart', onTouch)
      window.removeEventListener('touchmove', onTouch)
    }
  }, [])

  const normalized = useMemo(() => {
    const nx = viewport.w ? (pos.x / viewport.w) * 2 - 1 : 0
    const ny = viewport.h ? (pos.y / viewport.h) * 2 - 1 : 0
    return { nx, ny }
  }, [pos.x, pos.y, viewport.w, viewport.h])

  return { pos, viewport, normalized }
}
