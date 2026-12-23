"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useReducedMotion } from "framer-motion"

export function LoadingAnimation() {
  const reduceMotion = useReducedMotion()
  const frames = useMemo(
    () => Array.from({ length: 24 }, (_, i) => `/sora/loading/loading${String(i).padStart(2, "0")}.webp`),
    []
  )

  const [idx, setIdx] = useState(0)
  const loaded = useRef(false)

  useEffect(() => {
    // Preload (roda uma vez)
    if (loaded.current) return
    loaded.current = true

    for (const src of frames) {
      const img = new Image()
      img.decoding = "async"
      img.src = src
    }
  }, [frames])

  useEffect(() => {
    // prefers-reduced-motion: hold on a single frame instead of cycling
    if (reduceMotion) return

    // 8 fps = 125ms. 10 fps = 100ms
    const fps = 8
    const interval = Math.round(1000 / fps)

    const t = window.setInterval(() => {
      setIdx((v) => (v + 1) % frames.length)
    }, interval)

    return () => window.clearInterval(t)
  }, [frames.length, reduceMotion])

  // The sprite alone: the page it is on has its own background.
  return (
    <img
      src={frames[idx]}
      alt=""
      width={200}
      height={200}
      draggable={false}
      className="h-[200px] w-[200px] [image-rendering:pixelated]"
    />
  )
}
