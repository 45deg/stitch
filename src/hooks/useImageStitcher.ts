import { useEffect, useMemo, useRef, useState } from 'react'
import {
  defaultSettings,
  type ProgressState,
  type StitchResultData,
  type StitchSettings,
} from '../stitcher'
import type { CanvasBackground, LoadedImage, StitchResult } from '../types/app'
import { fileToLoadedImage, revokeLoadedImages } from '../utils/imageFiles'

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

type ActiveStitchRun = {
  reject: (reason?: unknown) => void
  resolve: (result: StitchResultData) => void
}

type ActiveExportRun = {
  reject: (reason?: unknown) => void
  resolve: (blob: Blob) => void
}

const stitchCancelledMessage = 'Stitching cancelled.'
const scheduleCleanup = (cleanup: () => void) => {
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(cleanup, { timeout: 500 })
    return
  }

  globalThis.setTimeout(cleanup, 0)
}

export function useImageStitcher() {
  const [images, setImages] = useState<LoadedImage[]>([])
  const [settings, setSettings] = useState<StitchSettings>(defaultSettings)
  const [result, setResult] = useState<StitchResult | null>(null)
  const [progress, setProgress] = useState<ProgressState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const workerRef = useRef<Worker | null>(null)
  const activeRunRef = useRef<ActiveStitchRun | null>(null)
  const activeExportRef = useRef<ActiveExportRun | null>(null)

  const canStitch = images.length >= 2 && !progress
  const progressRatio = useMemo(() => {
    if (!progress || progress.total === 0) return 0
    return Math.round((progress.done / progress.total) * 100)
  }, [progress])

  function getWorker() {
    if (workerRef.current) return workerRef.current

    const worker = new Worker(new URL('../stitcherWorker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<StitchWorkerResponse>) => {
      if (event.data.type === 'progress') {
        setProgress(event.data.progress)
        return
      }

      if (event.data.type === 'complete') {
        const activeRun = activeRunRef.current
        if (!activeRun) return
        activeRunRef.current = null
        activeRun.resolve(event.data.result)
        return
      }

      if (event.data.type === 'exportComplete') {
        activeExportRef.current?.resolve(event.data.blob)
        activeExportRef.current = null
        return
      }

      const activeRun = activeRunRef.current
      activeRunRef.current = null
      activeExportRef.current?.reject(new Error(event.data.message))
      activeExportRef.current = null
      activeRun?.reject(new Error(event.data.message))
    }
    worker.onerror = () => {
      activeRunRef.current?.reject(new Error('Stitching worker failed.'))
      activeRunRef.current = null
      activeExportRef.current?.reject(new Error('Stitching worker failed.'))
      activeExportRef.current = null
    }
    workerRef.current = worker

    return worker
  }

  function stopWorker() {
    activeRunRef.current?.reject(new Error(stitchCancelledMessage))
    activeRunRef.current = null
    activeExportRef.current?.reject(new Error(stitchCancelledMessage))
    activeExportRef.current = null
    workerRef.current?.terminate()
    workerRef.current = null
  }

  async function addFiles(fileList: FileList | File[]) {
    setError(null)
    const files = [...fileList].filter((file) => file.type.startsWith('image/'))
    if (files.length === 0) return

    try {
      const loaded = await Promise.all(files.map(fileToLoadedImage))
      const transfer = loaded.map((image) => image.data.buffer as ArrayBuffer)
      getWorker().postMessage({ type: 'cacheImages', images: loaded }, transfer)
      setImages((current) => [...current, ...loaded])
      setResult(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load images.')
    }
  }

  async function runStitch() {
    if (!canStitch) return

    setError(null)
    setProgress({
      label: 'Preparing image pairs',
      done: 0,
      total: (images.length * (images.length - 1)) / 2,
    })

    const worker = getWorker()

    try {
      const nextResult = await new Promise<StitchResultData>((resolve, reject) => {
        activeRunRef.current = { reject, resolve }
        worker.postMessage({ type: 'stitch', imageIds: images.map((image) => image.id), settings })
      })
      setResult(nextResult)
    } catch (caught) {
      if (!(caught instanceof Error) || caught.message !== stitchCancelledMessage) {
        setResult(null)
        setError(caught instanceof Error ? caught.message : 'Stitching failed.')
      }
    } finally {
      if (activeRunRef.current) activeRunRef.current = null
      setProgress(null)
    }
  }

  async function exportResult(background: CanvasBackground) {
    if (!result) throw new Error('No stitched result is available.')

    const worker = getWorker()

    return new Promise<Blob>((resolve, reject) => {
      activeExportRef.current = { reject, resolve }
      worker.postMessage({
        type: 'export',
        background,
        imageIds: images.map((image) => image.id),
        placements: result.placements,
        settings: result.settings,
      })
    })
  }

  function removeImage(image: LoadedImage) {
    getWorker().postMessage({ type: 'removeImages', ids: [image.id] })
    setImages((current) => current.filter((item) => item.id !== image.id))
    setResult(null)
    URL.revokeObjectURL(image.url)
  }

  function clearImages() {
    const imagesToRevoke = images
    const workerToStop = workerRef.current

    activeRunRef.current?.reject(new Error(stitchCancelledMessage))
    activeRunRef.current = null
    activeExportRef.current?.reject(new Error(stitchCancelledMessage))
    activeExportRef.current = null
    workerRef.current = null

    setImages([])
    setResult(null)
    setError(null)
    setProgress(null)

    scheduleCleanup(() => {
      workerToStop?.terminate()
      revokeLoadedImages(imagesToRevoke)
    })
  }

  useEffect(() => stopWorker, [])

  return {
    addFiles,
    canStitch,
    clearImages,
    error,
    exportResult,
    images,
    progress,
    progressRatio,
    removeImage,
    result,
    runStitch,
    setError,
    setSettings,
    settings,
  }
}
