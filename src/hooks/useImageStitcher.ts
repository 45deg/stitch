import { useMemo, useState } from 'react'
import {
  defaultSettings,
  stitchImages,
  type ProgressState,
  type StitchSettings,
} from '../stitcher'
import type { LoadedImage, StitchResult } from '../types/app'
import { fileToLoadedImage, revokeLoadedImages } from '../utils/imageFiles'

const yieldToBrowser = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0))

export function useImageStitcher() {
  const [images, setImages] = useState<LoadedImage[]>([])
  const [settings, setSettings] = useState<StitchSettings>(defaultSettings)
  const [result, setResult] = useState<StitchResult | null>(null)
  const [progress, setProgress] = useState<ProgressState | null>(null)
  const [error, setError] = useState<string | null>(null)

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

  async function runStitch() {
    if (!canStitch) return

    setError(null)
    setResult(null)
    setProgress({
      label: 'Preparing image pairs',
      done: 0,
      total: (images.length * (images.length - 1)) / 2,
    })

    try {
      const nextResult = await stitchImages(images, settings, setProgress, yieldToBrowser)
      setResult(nextResult)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Stitching failed.')
    } finally {
      setProgress(null)
    }
  }

  function removeImage(image: LoadedImage) {
    setImages((current) => current.filter((item) => item.id !== image.id))
    setResult(null)
    URL.revokeObjectURL(image.url)
  }

  function clearImages() {
    revokeLoadedImages(images)
    setImages([])
    setResult(null)
    setError(null)
  }

  return {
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
    setError,
    setSettings,
    settings,
  }
}
