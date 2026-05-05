import { useEffect, useMemo, useRef, useState } from 'react'
import type { LoadedImage, NormalizedPlacement, StitchResult } from '../types/app'

export function useCanvasPreview(result: StitchResult | null, images: LoadedImage[]) {
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 })
  const canvasRef = useRef<HTMLDivElement | null>(null)

  const normalizedPlacements: NormalizedPlacement[] = useMemo(() => {
    if (!result) return []

    const minX = Math.min(...result.placements.map((placement) => placement.x))
    const minY = Math.min(...result.placements.map((placement) => placement.y))

    return result.placements.map((placement, index) => ({
      image: images[index],
      x: placement.x - minX,
      y: placement.y - minY,
    }))
  }, [images, result])

  const canvasScale = useMemo(() => {
    if (!result || canvasSize.width === 0 || canvasSize.height === 0) return 0.35

    const availableWidth = Math.max(1, canvasSize.width - 32)
    const availableHeight = Math.max(1, canvasSize.height - 32)

    return Math.max(0.05, Math.min(0.72, availableWidth / result.width, availableHeight / result.height))
  }, [canvasSize, result])

  const renderedCanvasSize = result
    ? {
        width: result.width * canvasScale,
        height: result.height * canvasScale,
      }
    : { width: 0, height: 0 }

  useEffect(() => {
    const element = canvasRef.current
    if (!element) return

    const observer = new ResizeObserver(([entry]) => {
      setCanvasSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      })
    })

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return {
    canvasRef,
    canvasScale,
    normalizedPlacements,
    renderedCanvasSize,
  }
}
