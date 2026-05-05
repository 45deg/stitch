import { Download, Loader2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import type { ProgressState } from '../stitcher'
import type { CanvasBackground, NormalizedPlacement, StitchResult } from '../types/app'
import { canvasBackgrounds } from '../utils/canvas'

type CanvasPanelProps = {
  background: CanvasBackground
  canvasRef: RefObject<HTMLDivElement | null>
  canvasScale: number
  error: string | null
  hoveredImageId: string | null
  normalizedPlacements: NormalizedPlacement[]
  progress: ProgressState | null
  progressRatio: number
  renderedCanvasSize: { width: number; height: number }
  result: StitchResult | null
  onBackgroundChange: (background: CanvasBackground) => void
  onDownload: () => void
  onHoveredImageChange: (imageId: string | null) => void
}

export function CanvasPanel({
  background,
  canvasRef,
  canvasScale,
  error,
  hoveredImageId,
  normalizedPlacements,
  progress,
  progressRatio,
  renderedCanvasSize,
  result,
  onBackgroundChange,
  onDownload,
  onHoveredImageChange,
}: CanvasPanelProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const previewBackground =
    background === 'transparent' ? 'transparent' : background === 'white' ? '#ffffff' : '#000000'
  const previewWidth = Math.max(1, Math.round(renderedCanvasSize.width))
  const previewHeight = Math.max(1, Math.round(renderedCanvasSize.height))

  useEffect(() => {
    const canvas = previewCanvasRef.current
    if (!canvas || !result) return

    let cancelled = false
    const context = canvas.getContext('2d')
    if (!context) return
    const previewContext = context

    previewContext.clearRect(0, 0, canvas.width, canvas.height)
    if (background !== 'transparent') {
      previewContext.fillStyle = previewBackground
      previewContext.fillRect(0, 0, canvas.width, canvas.height)
    }

    async function drawPreview() {
      for (const { image, x, y } of normalizedPlacements) {
        const previewImage = new Image()
        previewImage.src = image.url
        await previewImage.decode()
        if (cancelled) return

        previewContext.drawImage(
          previewImage,
          x * canvasScale,
          y * canvasScale,
          image.width * canvasScale,
          image.height * canvasScale,
        )
      }
    }

    void drawPreview()

    return () => {
      cancelled = true
    }
  }, [background, canvasScale, normalizedPlacements, previewBackground, previewHeight, previewWidth, result])

  return (
    <section className="flex min-h-[520px] min-w-0 flex-col overflow-hidden rounded-lg border border-[#d8d2c7] bg-white lg:min-h-0">
      <div className="flex items-center justify-between border-b border-[#e2ddd3] px-4 py-3">
        <h2 className="text-sm font-semibold">Canvas</h2>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="flex h-9 overflow-hidden rounded-md border border-[#cfc7b9] bg-white">
            {canvasBackgrounds.map((option) => (
              <button
                className={`px-3 text-xs font-semibold transition ${
                  background === option.value ? 'bg-[#252525] text-white' : 'text-[#5f594f] hover:bg-[#ebe6dc]'
                }`}
                key={option.value}
                onClick={() => onBackgroundChange(option.value)}
                type="button"
              >
                {option.label}
              </button>
            ))}
          </div>
          {result ? (
            <button
              className="inline-flex h-9 items-center gap-2 rounded-md bg-[#252525] px-3 text-sm font-semibold text-white transition hover:bg-[#111]"
              onClick={onDownload}
              type="button"
            >
              <Download size={16} />
              PNG
            </button>
          ) : null}
        </div>
      </div>

      <div ref={canvasRef} className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#f1eee7] p-4">
        {progress ? (
          <div className="w-full max-w-md rounded-lg border border-[#d8d2c7] bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-3">
              <Loader2 className="animate-spin text-[#1d6154]" size={22} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{progress.label}</p>
                <p className="text-xs text-[#6a6258]">
                  {progress.done} / {progress.total}
                </p>
              </div>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#e3ded3]">
              <div className="h-full rounded-full bg-[#1d6154]" style={{ width: `${progressRatio}%` }} />
            </div>
          </div>
        ) : result ? (
          <div
            className="relative shrink-0 overflow-hidden rounded-sm shadow-[0_12px_40px_rgba(0,0,0,0.18)]"
            style={{
              backgroundColor: previewBackground,
              width: renderedCanvasSize.width,
              height: renderedCanvasSize.height,
            }}
          >
            <canvas
              aria-label="Stitched output"
              className="absolute inset-0 h-full w-full"
              height={previewHeight}
              ref={previewCanvasRef}
              width={previewWidth}
            />
            {normalizedPlacements.map(({ image, x, y }) => (
              <div
                className="group/image absolute border border-transparent transition hover:border-[#1d6154] hover:bg-[#1d6154]/10"
                key={image.id}
                onMouseEnter={() => onHoveredImageChange(image.id)}
                onMouseLeave={() => onHoveredImageChange(null)}
                style={{
                  left: x * canvasScale,
                  top: y * canvasScale,
                  width: image.width * canvasScale,
                  height: image.height * canvasScale,
                }}
              />
            ))}
            {normalizedPlacements.map(({ image, x, y }) => (
              <div
                className="pointer-events-none absolute z-20 w-[240px] -translate-x-1/2 -translate-y-1/2 rounded-md bg-[#181818]/90 px-2 py-1 text-xs font-medium text-white shadow transition"
                key={`${image.id}-label`}
                style={{
                  left:
                    renderedCanvasSize.width < 248
                      ? '50%'
                      : `clamp(124px, ${(x + image.width / 2) * canvasScale}px, calc(100% - 124px))`,
                  top:
                    renderedCanvasSize.height < 56
                      ? '50%'
                      : `clamp(28px, ${(y + image.height / 2) * canvasScale}px, calc(100% - 28px))`,
                  opacity: hoveredImageId === image.id ? 1 : 0,
                }}
              >
                <p className="truncate">{image.name}</p>
                <p className="text-white/70">
                  {image.width} x {image.height}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-sm text-[#6a6258]">
            <p className="font-medium text-[#35312c]">Add at least 2 screenshots.</p>
          </div>
        )}
      </div>

      {error ? <div className="border-t border-[#e2ddd3] bg-[#fff6f2] px-4 py-3 text-sm text-[#9b341e]">{error}</div> : null}

      {result ? (
        <div className="grid gap-0 border-t border-[#e2ddd3] md:grid-cols-2">
          <div className="border-b border-[#e2ddd3] p-4 md:border-b-0 md:border-r">
            <p className="text-xs font-medium uppercase text-[#6a6258]">Output</p>
            <p className="mt-1 text-lg font-semibold">
              {result.width} x {result.height}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium uppercase text-[#6a6258]">Canvas scale</p>
            <p className="mt-1 text-lg font-semibold">{Math.round(canvasScale * 100)}%</p>
          </div>
        </div>
      ) : null}
    </section>
  )
}
