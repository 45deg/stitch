import { RotateCcw, Upload } from 'lucide-react'

type AppHeaderProps = {
  imageCount: number
  onAddImages: () => void
  onClear: () => void
}

export function AppHeader({ imageCount, onAddImages, onClear }: AppHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-[#d8d2c7] pb-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h1 className="text-3xl font-semibold tracking-normal text-[#151515] sm:text-4xl">Image Stitcher</h1>
        <p className="mt-1 text-sm text-[#6a6258]">Combine overlapping screenshots into a single canvas.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          className="inline-flex h-10 items-center justify-center rounded-md border border-[#bdb5a7] bg-white px-3 text-sm font-medium transition hover:bg-[#ebe6dc]"
          onClick={onAddImages}
          title="Add images"
          type="button"
        >
          <Upload size={18} />
        </button>
        <button
          className="inline-flex h-10 items-center justify-center rounded-md border border-[#bdb5a7] bg-white px-3 text-sm font-medium transition hover:bg-[#ebe6dc]"
          disabled={imageCount === 0}
          onClick={onClear}
          title="Clear"
          type="button"
        >
          <RotateCcw size={18} />
        </button>
      </div>
    </header>
  )
}
