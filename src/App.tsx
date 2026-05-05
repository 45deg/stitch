import { useRef, useState } from 'react'
import { AppHeader } from './components/AppHeader'
import { CanvasPanel } from './components/CanvasPanel'
import { ImagePanel } from './components/ImagePanel'
import { SettingsPanel } from './components/SettingsPanel'
import { WarningsPanel } from './components/WarningsPanel'
import { useCanvasPreview } from './hooks/useCanvasPreview'
import { useImageStitcher } from './hooks/useImageStitcher'
import type { CanvasBackground } from './types/app'
import { resultToBlob } from './utils/canvas'

export default function App() {
  const [hoveredImageId, setHoveredImageId] = useState<string | null>(null)
  const [canvasBackground, setCanvasBackground] = useState<CanvasBackground>('transparent')
  const inputRef = useRef<HTMLInputElement | null>(null)
  const {
    addFiles,
    canStitch,
    clearImages,
    error,
    images,
    progress,
    progressRatio,
    removeImage,
    result,
    runStitch,
    setSettings,
    settings,
  } = useImageStitcher()
  const { canvasRef, canvasScale, normalizedPlacements, renderedCanvasSize } = useCanvasPreview(result, images)

  function openFilePicker() {
    inputRef.current?.click()
  }

  function handleClearImages() {
    clearImages()
    setHoveredImageId(null)
  }

  async function downloadResult() {
    if (!result) return

    const blob = await resultToBlob(result, canvasBackground)
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.download = 'stitched.png'
    anchor.href = url
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  return (
    <main
      className="min-h-screen bg-[#f6f4ee] text-[#252525] lg:h-screen lg:overflow-hidden"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        void addFiles(event.dataTransfer.files)
      }}
    >
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:h-full lg:min-h-0 lg:px-8">
        <AppHeader />

        <input
          ref={inputRef}
          accept="image/*"
          className="hidden"
          multiple
          onChange={(event) => {
            if (event.currentTarget.files) void addFiles(event.currentTarget.files)
            event.currentTarget.value = ''
          }}
          type="file"
        />

        <section className="grid min-h-0 flex-1 gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="flex min-h-0 flex-col gap-4 lg:overflow-auto lg:pr-1">
            <ImagePanel
              canStitch={canStitch}
              images={images}
              progress={progress}
              onAddImages={openFilePicker}
              onClear={handleClearImages}
              onRemoveImage={removeImage}
              onRunStitch={runStitch}
            />
            <WarningsPanel warnings={result?.warnings ?? []} />
            <SettingsPanel settings={settings} onChange={setSettings} />
          </aside>

          <CanvasPanel
            background={canvasBackground}
            canvasRef={canvasRef}
            canvasScale={canvasScale}
            error={error}
            hoveredImageId={hoveredImageId}
            normalizedPlacements={normalizedPlacements}
            progress={progress}
            progressRatio={progressRatio}
            renderedCanvasSize={renderedCanvasSize}
            result={result}
            onBackgroundChange={setCanvasBackground}
            onDownload={downloadResult}
            onHoveredImageChange={setHoveredImageId}
          />
        </section>
      </div>
    </main>
  )
}
