import { useEffect, useRef, useState } from 'react'

export const prefersStill = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Measures an element so the scene can be drawn in real pixels at any size. */
export function useSize() {
  const ref = useRef(null)
  const [size, setSize] = useState(null)
  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    watcher.observe(ref.current)
    return () => watcher.disconnect()
  }, [])
  return [ref, size]
}

/** Rolls a displayed number towards its new value. */
export function useRolling(target, ms = 1200) {
  const [shown, setShown] = useState(target)
  const current = useRef(target)
  useEffect(() => {
    const from = current.current
    if (from === target) return
    const length = prefersStill() ? 0 : ms
    let frame
    let start
    const tick = (time) => {
      start ??= time
      const t = length ? Math.min(1, (time - start) / length) : 1
      current.current = t === 1 ? target : from + (target - from) * (1 - (1 - t) ** 3)
      setShown(current.current)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, ms])
  return shown
}
