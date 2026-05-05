import { ImagePlus, Loader2, RotateCcw, Sparkles, X } from 'lucide-react'
import type { ProgressState } from '../stitcher'
import type { LoadedImage } from '../types/app'

type ImagePanelProps = {
  canStitch: boolean
  images: LoadedImage[]
  progress: ProgressState | null
  onAddImages: () => void
  onClear: () => void
  onRemoveImage: (image: LoadedImage) => void
  onRunStitch: () => void
}

export function ImagePanel({
  canStitch,
  images,
  progress,
  onAddImages,
  onClear,
  onRemoveImage,
  onRunStitch,
}: ImagePanelProps) {
  return (
    <div className="rounded-lg border border-[#d8d2c7] bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#151515]">Images</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#6a6258]">{images.length} loaded</span>
          <button
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#bdb5a7] bg-white text-[#5f594f] transition hover:bg-[#ebe6dc] disabled:cursor-not-allowed disabled:opacity-45"
            disabled={images.length === 0}
            onClick={onClear}
            title="Clear images"
            type="button"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>

      <button
        className="flex min-h-36 w-full flex-col items-center justify-center gap-3 rounded-md border border-dashed border-[#aaa091] bg-[#fbfaf7] px-4 text-center transition hover:border-[#1d6154] hover:bg-[#f1f6f3]"
        onClick={onAddImages}
        type="button"
      >
        <ImagePlus className="text-[#1d6154]" size={30} />
        <span className="text-sm font-medium">Drop screenshots or click to add</span>
      </button>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {images.map((image) => (
          <div className="group relative overflow-hidden rounded-md border border-[#d8d2c7] bg-[#f8f6f0]" key={image.id}>
            <img alt="" className="h-24 w-full object-cover" src={image.url} />
            <button
              className="absolute right-1 top-1 inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/90 text-[#35312c] opacity-0 shadow transition group-hover:opacity-100"
              onClick={() => onRemoveImage(image)}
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

      <button
        className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#1d6154] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#184f45] disabled:cursor-not-allowed disabled:bg-[#9eaaa5]"
        disabled={!canStitch}
        onClick={onRunStitch}
        type="button"
      >
        {progress ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
        Stitch
      </button>
    </div>
  )
}
