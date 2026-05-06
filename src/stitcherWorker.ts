import {
  composeImages,
  stitchImages,
  type Placement,
  type ProgressState,
  type StitchImage,
  type StitchResultData,
  type StitchSettings,
} from './stitcher'

type CachedStitchImage = StitchImage & {
  id: string
}

type StitchWorkerRequest =
  | {
      type: 'cacheImages'
      images: CachedStitchImage[]
    }
  | {
      type: 'removeImages'
      ids: string[]
    }
  | {
      type: 'stitch'
      imageIds: string[]
      settings: StitchSettings
    }
  | {
      type: 'export'
      background: 'transparent' | 'white' | 'black'
      imageIds: string[]
      placements: Placement[]
      settings: StitchSettings
    }

type StitchWorkerResponse =
  | {
      type: 'progress'
      progress: ProgressState
    }
  | {
      type: 'complete'
      result: StitchResultData
    }
  | {
      type: 'exportComplete'
      blob: Blob
    }
  | {
      type: 'error'
      message: string
    }

type StitchWorkerScope = {
  postMessage(message: StitchWorkerResponse, transfer?: Transferable[]): void
  onmessage: ((event: MessageEvent<StitchWorkerRequest>) => void) | null
}

const workerScope = self as unknown as StitchWorkerScope
const imageCache = new Map<string, StitchImage>()

function resolveImages(imageIds: string[]) {
  return imageIds.map((id) => {
    const image = imageCache.get(id)
    if (!image) throw new Error('Cached image data is unavailable. Add the images again.')
    return image
  })
}

async function exportStitchedBlob(
  images: StitchImage[],
  placements: Placement[],
  settings: StitchSettings,
  background: 'transparent' | 'white' | 'black',
) {
  const result = composeImages(images, placements, settings)
  const canvas = new OffscreenCanvas(result.width, result.height)
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Canvas 2D context is unavailable.')
  }

  const pixels = new Uint8ClampedArray(result.data.length)
  pixels.set(result.data)
  const imageData = new ImageData(pixels, result.width, result.height)

  if (background === 'transparent') {
    context.putImageData(imageData, 0, 0)
    return canvas.convertToBlob({ type: 'image/png' })
  }

  const imageCanvas = new OffscreenCanvas(result.width, result.height)
  const imageContext = imageCanvas.getContext('2d')

  if (!imageContext) {
    throw new Error('Canvas 2D context is unavailable.')
  }

  context.fillStyle = background === 'white' ? '#ffffff' : '#000000'
  context.fillRect(0, 0, result.width, result.height)
  imageContext.putImageData(imageData, 0, 0)
  context.drawImage(imageCanvas, 0, 0)

  return canvas.convertToBlob({ type: 'image/png' })
}

workerScope.onmessage = async (event) => {
  try {
    if (event.data.type === 'cacheImages') {
      for (const image of event.data.images) {
        imageCache.set(image.id, {
          name: image.name,
          width: image.width,
          height: image.height,
          data: image.data,
        })
      }
      return
    }

    if (event.data.type === 'removeImages') {
      for (const id of event.data.ids) imageCache.delete(id)
      return
    }

    if (event.data.type === 'export') {
      const images = resolveImages(event.data.imageIds)
      const blob = await exportStitchedBlob(images, event.data.placements, event.data.settings, event.data.background)
      workerScope.postMessage({ type: 'exportComplete', blob })
      return
    }

    const images = resolveImages(event.data.imageIds)

    const result = await stitchImages(
      images,
      event.data.settings,
      (progress) => workerScope.postMessage({ type: 'progress', progress }),
      async () => {},
    )

    workerScope.postMessage({ type: 'complete', result })
  } catch (caught) {
    workerScope.postMessage({
      type: 'error',
      message: caught instanceof Error ? caught.message : 'Stitching failed.',
    })
  }
}
