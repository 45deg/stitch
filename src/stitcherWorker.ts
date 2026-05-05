import { stitchImages, type ProgressState, type StitchImage, type StitchResultData, type StitchSettings } from './stitcher'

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
      type: 'error'
      message: string
    }

type StitchWorkerScope = {
  postMessage(message: StitchWorkerResponse, transfer?: Transferable[]): void
  onmessage: ((event: MessageEvent<StitchWorkerRequest>) => void) | null
}

const workerScope = self as unknown as StitchWorkerScope
const imageCache = new Map<string, StitchImage>()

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

    const images = event.data.imageIds.map((id) => {
      const image = imageCache.get(id)
      if (!image) throw new Error('Cached image data is unavailable. Add the images again.')
      return image
    })

    const result = await stitchImages(
      images,
      event.data.settings,
      (progress) => workerScope.postMessage({ type: 'progress', progress }),
      async () => {},
    )

    workerScope.postMessage({ type: 'complete', result }, [result.data.buffer])
  } catch (caught) {
    workerScope.postMessage({
      type: 'error',
      message: caught instanceof Error ? caught.message : 'Stitching failed.',
    })
  }
}
