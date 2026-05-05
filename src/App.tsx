import { useMemo, useRef, useState } from 'react'
import {
  Download,
  ImagePlus,
  Layers,
  Loader2,
  RotateCcw,
  Settings2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import {
  defaultSettings,
  stitchImages,
  type ProgressState,
  type StitchImage,
  type StitchResultData,
  type StitchSettings,
} from './stitcher'

type LoadedImage = StitchImage & {
  id: string
  url: string
}

type StitchResult = StitchResultData & {
  dataUrl: string
}

const yieldToBrowser = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0))

const exampleSets = {
  a: [
    { name: 'target_a.png', url: new URL('../examples/target_a.png', import.meta.url).href },
    { name: 'target_a1.png', url: new URL('../examples/target_a1.png', import.meta.url).href },
    { name: 'target_a2.png', url: new URL('../examples/target_a2.png', import.meta.url).href },
  ],
  b: [
    { name: 'target_b1.png', url: new URL('../examples/target_b1.png', import.meta.url).href },
    { name: 'target_b2.png', url: new URL('../examples/target_b2.png', import.meta.url).href },
  ],
}

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

async function fileToLoadedImage(file: File): Promise<LoadedImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const context = canvas.getContext('2d', { willReadFrequently: true })

  if (!context) {
    throw new Error('Canvas 2D context is unavailable.')
  }

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, bitmap.width, bitmap.height)
  context.drawImage(bitmap, 0, 0)
  bitmap.close()

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
  return {
    id: makeId(),
    name: file.name,
    width: canvas.width,
    height: canvas.height,
    data: imageData.data,
    url: URL.createObjectURL(file),
  }
}

async function urlToLoadedImage(url: string, name: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to load ${name}.`)

  const blob = await response.blob()
  return fileToLoadedImage(new File([blob], name, { type: blob.type || 'image/png' }))
}

function resultToDataUrl(result: StitchResultData) {
  const canvas = document.createElement('canvas')
  canvas.width = result.width
  canvas.height = result.height
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Canvas 2D context is unavailable.')
  }

  const pixels = new Uint8ClampedArray(result.data.length)
  pixels.set(result.data)
  context.putImageData(new ImageData(pixels, result.width, result.height), 0, 0)
  return canvas.toDataURL('image/png')
}

function formatScore(score: number) {
  return `${(score * 100).toFixed(2)}%`
}

export default function App() {
  const [images, setImages] = useState<LoadedImage[]>([])
  const [settings, setSettings] = useState<StitchSettings>(defaultSettings)
  const [result, setResult] = useState<StitchResult | null>(null)
  const [progress, setProgress] = useState<ProgressState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const canStitch = images.length >= 2 && !progress
  const progressRatio = useMemo(() => {
    if (!progress || progress.total === 0) return 0
    return Math.round((progress.done / progress.total) * 100)
  }, [progress])

  async function addFiles(fileList: FileList | File[]) {
    setError(null)
    const files = [...fileList].filter((file) => file.type.startsWith('image/'))
    if (files.length === 0) return

    try {
      const loaded = await Promise.all(files.map(fileToLoadedImage))
      setImages((current) => [...current, ...loaded])
      setResult(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load images.')
    }
  }

  async function loadExamples(kind: 'a' | 'b') {
    setError(null)
    setResult(null)

    try {
      const loaded = await Promise.all(exampleSets[kind].map((example) => urlToLoadedImage(example.url, example.name)))
      setImages((current) => {
        for (const image of current) URL.revokeObjectURL(image.url)
        return loaded
      })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load examples.')
    }
  }

  async function runStitch() {
    if (!canStitch) return

    setError(null)
    setResult(null)
    setProgress({ label: 'Preparing image pairs', done: 0, total: (images.length * (images.length - 1)) / 2 })

    try {
      const nextResult = await stitchImages(images, settings, setProgress, yieldToBrowser)
      setResult({ ...nextResult, dataUrl: resultToDataUrl(nextResult) })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Stitching failed.')
    } finally {
      setProgress(null)
    }
  }

  function clearImages() {
    for (const image of images) URL.revokeObjectURL(image.url)
    setImages([])
    setResult(null)
    setError(null)
  }

  return (
    <main
      className="min-h-screen bg-[#f6f4ee] text-[#252525]"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        void addFiles(event.dataTransfer.files)
      }}
    >
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-[#d8d2c7] pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-2 flex items-center gap-2 text-sm font-medium text-[#5d6654]">
              <Layers size={16} />
              Translation-only screenshot stitching
            </p>
            <h1 className="text-3xl font-semibold tracking-normal text-[#151515] sm:text-4xl">Stich</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1d6154] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#184f45] disabled:cursor-not-allowed disabled:bg-[#9eaaa5]"
              disabled={!canStitch}
              onClick={runStitch}
              type="button"
            >
              {progress ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
              Stitch
            </button>
            <button
              className="inline-flex h-10 items-center justify-center rounded-md border border-[#bdb5a7] bg-white px-3 text-sm font-medium transition hover:bg-[#ebe6dc]"
              onClick={() => inputRef.current?.click()}
              title="Add images"
              type="button"
            >
              <Upload size={18} />
            </button>
            <button
              className="inline-flex h-10 items-center justify-center rounded-md border border-[#bdb5a7] bg-white px-3 text-sm font-medium transition hover:bg-[#ebe6dc]"
              disabled={images.length === 0}
              onClick={clearImages}
              title="Clear"
              type="button"
            >
              <RotateCcw size={18} />
            </button>
          </div>
        </header>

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

        <section className="grid flex-1 gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-4">
            <div className="rounded-lg border border-[#d8d2c7] bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#151515]">Images</h2>
                <span className="text-xs font-medium text-[#6a6258]">{images.length} loaded</span>
              </div>

              <button
                className="flex min-h-36 w-full flex-col items-center justify-center gap-3 rounded-md border border-dashed border-[#aaa091] bg-[#fbfaf7] px-4 text-center transition hover:border-[#1d6154] hover:bg-[#f1f6f3]"
                onClick={() => inputRef.current?.click()}
                type="button"
              >
                <ImagePlus className="text-[#1d6154]" size={30} />
                <span className="text-sm font-medium">Drop screenshots or click to add</span>
              </button>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  className="h-9 rounded-md border border-[#bdb5a7] bg-white px-3 text-sm font-medium transition hover:bg-[#ebe6dc]"
                  onClick={() => void loadExamples('a')}
                  type="button"
                >
                  Example A
                </button>
                <button
                  className="h-9 rounded-md border border-[#bdb5a7] bg-white px-3 text-sm font-medium transition hover:bg-[#ebe6dc]"
                  onClick={() => void loadExamples('b')}
                  type="button"
                >
                  Example B
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                {images.map((image) => (
                  <div className="group relative overflow-hidden rounded-md border border-[#d8d2c7] bg-[#f8f6f0]" key={image.id}>
                    <img alt="" className="h-24 w-full object-cover" src={image.url} />
                    <button
                      className="absolute right-1 top-1 inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/90 text-[#35312c] opacity-0 shadow transition group-hover:opacity-100"
                      onClick={() => {
                        setImages((current) => current.filter((item) => item.id !== image.id))
                        setResult(null)
                        URL.revokeObjectURL(image.url)
                      }}
                      title="Remove"
                      type="button"
                    >
                      <X size={15} />
                    </button>
                    <div className="px-2 py-2">
                      <p className="truncate text-xs font-semibold">{image.name}</p>
                      <p className="text-xs text-[#6a6258]">
                        {image.width} x {image.height}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-[#d8d2c7] bg-white p-4">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#151515]">
                <Settings2 size={16} />
                Matching
              </h2>

              <label className="mb-4 block text-sm">
                <span className="mb-1 flex justify-between text-xs font-medium text-[#5f594f]">
                  Tolerance <strong>{settings.tolerance}</strong>
                </span>
                <input
                  className="w-full accent-[#1d6154]"
                  max={48}
                  min={0}
                  onChange={(event) => setSettings({ ...settings, tolerance: Number(event.target.value) })}
                  type="range"
                  value={settings.tolerance}
                />
              </label>

              <label className="mb-4 block text-sm">
                <span className="mb-1 flex justify-between text-xs font-medium text-[#5f594f]">
                  Score threshold <strong>{formatScore(settings.threshold)}</strong>
                </span>
                <input
                  className="w-full accent-[#1d6154]"
                  max={1}
                  min={0.9}
                  onChange={(event) => setSettings({ ...settings, threshold: Number(event.target.value) })}
                  step={0.001}
                  type="range"
                  value={settings.threshold}
                />
              </label>

              <label className="mb-4 block text-sm">
                <span className="mb-1 flex justify-between text-xs font-medium text-[#5f594f]">
                  Minimum overlap <strong>{settings.minOverlap.toLocaleString()} px</strong>
                </span>
                <input
                  className="w-full accent-[#1d6154]"
                  max={80000}
                  min={1000}
                  onChange={(event) => setSettings({ ...settings, minOverlap: Number(event.target.value) })}
                  step={1000}
                  type="range"
                  value={settings.minOverlap}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-medium text-[#5f594f]">
                  Feature strength
                  <input
                    className="mt-1 h-10 w-full rounded-md border border-[#cfc7b9] px-3 text-sm"
                    max={96}
                    min={8}
                    onChange={(event) => setSettings({ ...settings, blockSize: Number(event.target.value) })}
                    type="number"
                    value={settings.blockSize}
                  />
                </label>
                <label className="text-xs font-medium text-[#5f594f]">
                  Feature stride
                  <input
                    className="mt-1 h-10 w-full rounded-md border border-[#cfc7b9] px-3 text-sm"
                    max={24}
                    min={1}
                    onChange={(event) => setSettings({ ...settings, blockStep: Number(event.target.value) })}
                    type="number"
                    value={settings.blockStep}
                  />
                </label>
              </div>
            </div>
          </aside>

          <section className="flex min-h-[620px] flex-col overflow-hidden rounded-lg border border-[#d8d2c7] bg-white">
            <div className="flex items-center justify-between border-b border-[#e2ddd3] px-4 py-3">
              <h2 className="text-sm font-semibold">Canvas</h2>
              {result ? (
                <a
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-[#252525] px-3 text-sm font-semibold text-white transition hover:bg-[#111]"
                  download="stitched.png"
                  href={result.dataUrl}
                >
                  <Download size={16} />
                  PNG
                </a>
              ) : null}
            </div>

            <div className="flex flex-1 items-center justify-center overflow-auto bg-[#f1eee7] p-4">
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
                <img
                  alt="Stitched output"
                  className="max-h-none max-w-none rounded-sm shadow-[0_12px_40px_rgba(0,0,0,0.18)]"
                  src={result.dataUrl}
                  style={{
                    width: result.width > 1300 ? 1300 : result.width,
                    height: 'auto',
                  }}
                />
              ) : (
                <div className="text-center text-sm text-[#6a6258]">
                  <p className="font-medium text-[#35312c]">Add at least 2 screenshots.</p>
                  <p>Matching uses translation only, so order and axis can be unknown.</p>
                </div>
              )}
            </div>

            {error ? <div className="border-t border-[#e2ddd3] bg-[#fff6f2] px-4 py-3 text-sm text-[#9b341e]">{error}</div> : null}

            {result ? (
              <div className="grid gap-0 border-t border-[#e2ddd3] md:grid-cols-3">
                <div className="border-b border-[#e2ddd3] p-4 md:border-b-0 md:border-r">
                  <p className="text-xs font-medium uppercase text-[#6a6258]">Output</p>
                  <p className="mt-1 text-lg font-semibold">
                    {result.width} x {result.height}
                  </p>
                </div>
                <div className="border-b border-[#e2ddd3] p-4 md:border-b-0 md:border-r">
                  <p className="text-xs font-medium uppercase text-[#6a6258]">Accepted edges</p>
                  <p className="mt-1 text-lg font-semibold">
                    {result.selectedEdges.length} / {Math.max(0, images.length - 1)}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs font-medium uppercase text-[#6a6258]">Pair candidates</p>
                  <p className="mt-1 text-lg font-semibold">{result.edges.length}</p>
                </div>
              </div>
            ) : null}
          </section>
        </section>

        {result ? (
          <section className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-lg border border-[#d8d2c7] bg-white p-4">
              <h2 className="mb-3 text-sm font-semibold">Graph edges</h2>
              <div className="max-h-52 overflow-auto">
                {result.selectedEdges.map((edge) => (
                  <div className="grid grid-cols-[1fr_auto] gap-3 border-t border-[#ece7de] py-2 text-sm first:border-t-0" key={`${edge.from}-${edge.to}`}>
                    <span className="min-w-0 truncate">
                      {images[edge.from].name} {'->'} {images[edge.to].name}
                    </span>
                    <span className="font-mono text-xs text-[#5f594f]">
                      ({edge.dx}, {edge.dy}) {formatScore(edge.score)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-[#d8d2c7] bg-white p-4">
              <h2 className="mb-3 text-sm font-semibold">Warnings</h2>
              {result.warnings.length > 0 ? (
                <div className="space-y-2">
                  {result.warnings.map((warning) => (
                    <p className="rounded-md bg-[#fff6f2] px-3 py-2 text-sm text-[#9b341e]" key={warning}>
                      {warning}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#5f594f]">All images were connected into one placement graph.</p>
              )}
            </div>
          </section>
        ) : null}
      </div>
    </main>
  )
}
